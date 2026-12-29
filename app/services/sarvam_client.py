"""Thin async wrapper over Sarvam AI's HTTP API.

Chat (v2), Prism decisions, Saaras STT, Mayura translate and Bulbul TTS.
Each method returns fixtures when its service is mocked (MOCK_MODE=true, minus LIVE_SERVICES).
"""

from typing import Any, TypedDict

import httpx

from app.config import Settings
from app.errors import ApiError
from app.services.mock_fixtures import (
    MOCK_TRANSCRIPT,
    mock_chat_reply,
    mock_decisions,
    mock_translate,
    mock_tts_audio,
)

# Endpoints verified against https://docs.sarvam.ai/api/ (append .md to any page)
CHAT_PATH = "/v2/chat/completions"  # token-factory/chat-completions
DECISIONS_PATH = "/v2/systemone"  # token-factory/decisions-api
PRISM_MODEL = "sarvam-prism"
STT_PATH = "/speech-to-text"  # api-guides-tutorials/speech-to-text/rest-api
STT_MODEL = "saaras:v4"
TRANSLATE_PATH = "/translate"  # api-guides-tutorials/text-processing/translation
TRANSLATE_MODEL = "mayura:v1"
TTS_PATH = "/text-to-speech"  # api-guides-tutorials/text-to-speech/rest-api
TTS_MODEL = "bulbul:v4-flash"
TTS_SPEAKER = "simran_en_customer"  # voice used in the docs' hi-IN and ta-IN examples
CONNECT_TIMEOUT_SECONDS = 5.0


class ChatMessage(TypedDict):
    role: str
    content: str


class SarvamError(ApiError):
    """Any failure talking to Sarvam. `status_code` is what our API should return."""


class SarvamClient:
    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    # --- Implemented -----------------------------------------------------

    async def chat(
        self,
        messages: list[ChatMessage],
        *,
        model: str | None = None,
        max_tokens: int = 512,
        json_schema: dict[str, Any] | None = None,
        mock_reply: str | None = None,
    ) -> str:
        """Return the assistant's reply text. Pass `json_schema` for structured output.

        The default model (`sarvam-105b-conversations`) never reasons, so `max_tokens`
        is spent on the reply. (On `sarvam-105b`, `reasoning_effort: null` does not turn
        thinking off on /v2: content comes back null.) In mock mode `mock_reply`
        is returned instead of calling Sarvam.
        """
        if self._settings.is_mock("chat"):
            return mock_reply if mock_reply is not None else mock_chat_reply(messages[-1]["content"])

        payload: dict[str, Any] = {
            "model": model or self._settings.chat_model,
            "messages": messages,
            "max_tokens": max_tokens,
        }
        if json_schema is not None:
            payload["response_format"] = {
                "type": "json_schema",
                "json_schema": {"name": "result", "strict": True, "schema": json_schema},
            }
        data = await self._post(CHAT_PATH, payload)
        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError):
            content = None
        if not content:
            raise SarvamError("Sarvam returned an unexpected chat response.", 502)
        return str(content)

    async def decide_yes_no(self, state: str, questions: dict[str, str]) -> dict[str, float]:
        """Sarvam Prism: probability (0-1) that each question's answer is yes.

        `questions` maps a question id to its instructions.
        """
        if self._settings.is_mock("prism"):
            return mock_decisions(state, questions)

        data = await self._post(
            DECISIONS_PATH,
            {
                "model": PRISM_MODEL,
                "state": state,
                "questions": {
                    qid: {"type": "noul", "instructions": text}
                    for qid, text in questions.items()
                },
            },
        )
        try:
            return {qid: float(data["answers"][qid]["noul"]) for qid in questions}
        except (KeyError, TypeError, ValueError):
            raise SarvamError("Sarvam returned an unexpected decisions response.", 502)

    async def speech_to_text(
        self, audio: bytes, filename: str, content_type: str
    ) -> tuple[str, str | None]:
        """Saaras v4: transcript and detected language code for a clip of up to 30 s."""
        if self._settings.is_mock("stt"):
            return MOCK_TRANSCRIPT, "en-IN"

        data = await self._post(
            STT_PATH,
            data={"model": STT_MODEL, "mode": "transcribe"},
            files={"file": (filename, audio, content_type)},
        )
        if not isinstance(data.get("transcript"), str):
            raise SarvamError("Sarvam returned an unexpected transcription response.", 502)
        return data["transcript"], data.get("language_code")

    async def translate(self, text: str, target_language_code: str, mode: str) -> str:
        """Mayura: translate English text (max 1000 characters) into an Indian language."""
        if self._settings.is_mock("translate"):
            return mock_translate(text, target_language_code)

        data = await self._post(
            TRANSLATE_PATH,
            {
                "input": text,
                "source_language_code": "en-IN",
                "target_language_code": target_language_code,
                "model": TRANSLATE_MODEL,
                "mode": mode,
            },
        )
        if not isinstance(data.get("translated_text"), str):
            raise SarvamError("Sarvam returned an unexpected translation response.", 502)
        return data["translated_text"]

    async def text_to_speech(self, text: str, language_code: str) -> tuple[str, str]:
        """Bulbul v4 Flash: (base64 audio, mime type) for up to 2500 characters."""
        if self._settings.is_mock("tts"):
            return mock_tts_audio()

        data = await self._post(
            TTS_PATH,
            {
                "text": text,
                "language_code": language_code,
                "model": TTS_MODEL,
                "speaker": TTS_SPEAKER,
                "output_audio_codec": "mp3",
            },
        )
        try:
            return data["audios"][0], "audio/mpeg"
        except (KeyError, IndexError, TypeError):
            raise SarvamError("Sarvam returned an unexpected speech response.", 502)

    # --- Internals -------------------------------------------------------

    async def _post(
        self,
        path: str,
        payload: dict[str, Any] | None = None,
        *,
        data: dict[str, Any] | None = None,
        files: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        if not self._settings.api_key:
            raise SarvamError(
                "SARVAM_API_KEY is not set. Add it to .env or set MOCK_MODE=true.",
                503,
                "missing_api_key",
            )

        timeout = httpx.Timeout(
            self._settings.timeout_seconds, connect=CONNECT_TIMEOUT_SECONDS
        )
        try:
            async with httpx.AsyncClient(
                base_url=self._settings.base_url, timeout=timeout
            ) as http:
                response = await http.post(
                    path,
                    json=payload,
                    data=data,
                    files=files,
                    headers={"api-subscription-key": self._settings.api_key},
                )
        except httpx.TimeoutException as exc:
            raise SarvamError("Request to Sarvam timed out.", 504, "timeout") from exc
        except httpx.HTTPError as exc:
            raise SarvamError(
                f"Could not reach Sarvam ({type(exc).__name__}).", 502, "network_error"
            ) from exc

        if response.is_error:
            raise self._error_from_response(response)
        try:
            return response.json()
        except ValueError as exc:
            raise SarvamError("Sarvam returned invalid JSON.", 502) from exc

    @staticmethod
    def _error_from_response(response: httpx.Response) -> SarvamError:
        message, code = f"Sarvam returned HTTP {response.status_code}.", None
        try:
            body = response.json()
            error = body.get("error", body)
            message, code = error.get("message", message), error.get("code")
        except (ValueError, TypeError, AttributeError):
            pass
        status = response.status_code if response.status_code < 500 else 502
        return SarvamError(message, status, code)
