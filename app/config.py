"""Environment-driven settings. No secrets live in code."""

import os
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()

_TRUE_VALUES = {"1", "true", "yes", "on"}

# Pieces that can be switched from sample data to live one at a time.
SERVICES = ("ingest", "chat", "prism", "translate", "stt", "tts")


@dataclass(frozen=True)
class Settings:
    api_key: str | None
    base_url: str
    chat_model: str
    mock_mode: bool
    timeout_seconds: float
    github_token: str | None
    live_services: frozenset[str] = frozenset()
    limit_per_ip_per_hour: int = 40
    limit_per_day: int = 400
    admin_token: str | None = None

    def is_mock(self, service: str) -> bool:
        """With MOCK_MODE=true everything is sample data except the services in LIVE_SERVICES."""
        return self.mock_mode and service not in self.live_services


def _live_services() -> frozenset[str]:
    names = {n.strip().lower() for n in os.getenv("LIVE_SERVICES", "").split(",") if n.strip()}
    unknown = names - set(SERVICES)
    if unknown:
        raise ValueError(f"Unknown LIVE_SERVICES {sorted(unknown)}. Choose from {list(SERVICES)}.")
    return frozenset(names)


def load_settings() -> Settings:
    return Settings(
        api_key=os.getenv("SARVAM_API_KEY") or None,
        base_url=(os.getenv("SARVAM_BASE_URL") or "https://api.sarvam.ai").rstrip("/"),
        chat_model=os.getenv("SARVAM_CHAT_MODEL") or "sarvam-105b-conversations",
        mock_mode=os.getenv("MOCK_MODE", "false").strip().lower() in _TRUE_VALUES,
        timeout_seconds=float(os.getenv("SARVAM_TIMEOUT_SECONDS") or 30),
        github_token=os.getenv("GITHUB_TOKEN") or None,
        live_services=_live_services(),
        limit_per_ip_per_hour=int(os.getenv("LIMIT_PER_IP_PER_HOUR") or 40),
        limit_per_day=int(os.getenv("LIMIT_PER_DAY") or 400),
        admin_token=os.getenv("ADMIN_TOKEN") or None,
    )
