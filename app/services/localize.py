"""Voice note -> text (Saaras), post -> Indian languages (Mayura), post -> audio (Bulbul)."""

import asyncio
import re
import unicodedata

from app.errors import ApiError
from app.languages import LANGUAGES
from app.schemas import (
    NarrateRequest,
    NarrateResponse,
    TranscribeResponse,
    TranslateRequest,
    TranslateResponse,
)
from app.services.sarvam_client import SarvamClient

MAX_AUDIO_BYTES = 5 * 1024 * 1024
TRANSLATE_CHUNK_CHARS = 1000  # Mayura limit per request
_LANGUAGE_CODES = {code for code, _ in LANGUAGES}


def _require_language(code: str) -> None:
    if code not in _LANGUAGE_CODES:
        raise ApiError(f"Unsupported language: {code}", 422, "unsupported_language")


async def transcribe_voice(client: SarvamClient, audio: bytes, content_type: str) -> TranscribeResponse:
    if not audio:
        raise ApiError("The recording is empty.", 422, "empty_audio")
    if len(audio) > MAX_AUDIO_BYTES:
        raise ApiError("The recording is too large (5 MB max).", 413, "audio_too_large")

    mime = content_type.split(";")[0].strip() or "audio/webm"  # drop ";codecs=opus"
    transcript, language_code = await client.speech_to_text(
        audio, f"voice-note.{mime.split('/')[-1]}", mime
    )
    return TranscribeResponse(transcript=transcript.strip(), language_code=language_code)


async def translate_post(client: SarvamClient, request: TranslateRequest) -> TranslateResponse:
    _require_language(request.target_language_code)
    if request.target_language_code == "en-IN":
        return TranslateResponse(text=request.text, numbers_preserved=True)

    lines = request.text.split("\n")
    # Translate line by line so paragraph structure survives; leave hashtag-only lines alone.
    chunks = [
        _split_for_mayura(line) if line.strip() and not _is_hashtag_line(line) else []
        for line in lines
    ]
    flat = [piece for pieces in chunks for piece in pieces]
    translated = iter(
        await asyncio.gather(
            *(client.translate(p, request.target_language_code, request.mode) for p in flat)
        )
    )
    out = [
        " ".join(next(translated) for _ in pieces) if pieces else line
        for line, pieces in zip(lines, chunks)
    ]
    text = "\n".join(out)
    return TranslateResponse(text=text, numbers_preserved=_numbers_preserved(request.text, text))


async def narrate_text(client: SarvamClient, request: NarrateRequest) -> NarrateResponse:
    _require_language(request.language_code)
    audio, mime = await client.text_to_speech(request.text, request.language_code)
    return NarrateResponse(audio_base64=audio, mime=mime)


def _numbers_preserved(source: str, translated: str) -> bool:
    """Every number in the source must appear in the translation (native numerals allowed)."""
    ascii_translated = "".join(
        str(unicodedata.decimal(ch)) if unicodedata.decimal(ch, None) is not None else ch
        for ch in translated
    )
    numbers = re.findall(r"\d[\d,.]*\d|\d", source)
    return all(n.replace(",", "") in ascii_translated.replace(",", "") for n in numbers)


def _is_hashtag_line(line: str) -> bool:
    return all(word.startswith("#") for word in line.split())


def _split_for_mayura(line: str) -> list[str]:
    """Pack sentences into pieces of at most TRANSLATE_CHUNK_CHARS characters."""
    pieces: list[str] = []
    current = ""
    for sentence in re.split(r"(?<=[.!?])\s+", line.strip()):
        while len(sentence) > TRANSLATE_CHUNK_CHARS:  # a single sentence over the limit
            if current:
                pieces.append(current)
                current = ""
            pieces.append(sentence[:TRANSLATE_CHUNK_CHARS])
            sentence = sentence[TRANSLATE_CHUNK_CHARS:]
        if current and len(current) + 1 + len(sentence) > TRANSLATE_CHUNK_CHARS:
            pieces.append(current)
            current = sentence
        else:
            current = f"{current} {sentence}".strip()
    if current:
        pieces.append(current)
    return pieces
