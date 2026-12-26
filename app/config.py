"""Environment-driven settings. No secrets live in code."""

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()

_TRUE_VALUES = {"1", "true", "yes", "on"}


@dataclass(frozen=True)
class Settings:
    api_key: str | None
    base_url: str
    chat_model: str
    mock_mode: bool
    timeout_seconds: float
    github_token: str | None


def load_settings() -> Settings:
    return Settings(
        api_key=os.getenv("SARVAM_API_KEY") or None,
        base_url=(os.getenv("SARVAM_BASE_URL") or "https://api.sarvam.ai").rstrip("/"),
        chat_model=os.getenv("SARVAM_CHAT_MODEL") or "sarvam-105b",
        mock_mode=os.getenv("MOCK_MODE", "false").strip().lower() in _TRUE_VALUES,
        timeout_seconds=float(os.getenv("SARVAM_TIMEOUT_SECONDS") or 30),
        github_token=os.getenv("GITHUB_TOKEN") or None,
    )
