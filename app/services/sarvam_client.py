"""Thin async wrapper over Sarvam AI's HTTP API.

Only chat completion is implemented. The other products are stubs with
typed signatures; wire them to their endpoints from https://docs.sarvam.ai
when each feature is built.
"""

from typing import Any, TypedDict

import httpx

from app.config import Settings
from app.services.mock_fixtures import mock_chat_reply

CHAT_PATH = "/v1/chat/completions"  # https://docs.sarvam.ai/api-reference-docs/chat/completions
CONNECT_TIMEOUT_SECONDS = 5.0


class ChatMessage(TypedDict):
    role: str
    content: str


class SarvamError(Exception):
    """Any failure talking to Sarvam. `status_code` is what our API should return."""

    def __init__(self, message: str, status_code: int = 502, code: str | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code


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
    ) -> str:
        """Return the assistant's reply text for a chat conversation."""
        if self._settings.mock_mode:
            return mock_chat_reply(messages[-1]["content"])

        data = await self._post_json(
            CHAT_PATH,
            {
                "model": model or self._settings.chat_model,
                "messages": messages,
                "max_tokens": max_tokens,
            },
        )
        try:
            content = data["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError):
            content = None
        if not content:
            raise SarvamError("Sarvam returned an unexpected chat response.", 502)
        return str(content)

    # --- Day 2 stubs: not implemented yet --------------------------------

    async def document_ai(self, file_bytes: bytes, filename: str) -> dict[str, Any]:
        raise NotImplementedError("Sarvam Document AI is not wired up yet.")

    async def prism(self, payload: dict[str, Any]) -> dict[str, Any]:
        raise NotImplementedError("Sarvam Prism is not wired up yet.")

    async def speech_to_text(self, audio_bytes: bytes, language_code: str) -> str:
        """Saaras (STT)."""
        raise NotImplementedError("Saaras speech-to-text is not wired up yet.")

    async def text_to_speech(self, text: str, language_code: str) -> bytes:
        """Bulbul (TTS)."""
        raise NotImplementedError("Bulbul text-to-speech is not wired up yet.")

    # --- Internals -------------------------------------------------------

    async def _post_json(self, path: str, payload: dict[str, Any]) -> dict[str, Any]:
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
            error = response.json()["error"]
            message, code = error.get("message", message), error.get("code")
        except (ValueError, KeyError, TypeError, AttributeError):
            pass
        status = response.status_code if response.status_code < 500 else 502
        return SarvamError(message, status, code)
