# Project Title TBD

> **Track:** TBD — Sarvam AI Year-End Hackathon 2026 (solo build)

One-line pitch goes here once the idea is locked.

## Architecture

```
Client (curl / CLI)
      │
      ▼
FastAPI app  ── app/main.py        routes: /health, /api/smoke-test
      │
      ▼
SarvamClient ── app/services/sarvam_client.py   async httpx wrapper, timeouts, typed errors
      │                 │
      │                 └── MOCK_MODE=true → app/services/mock_fixtures.py (deterministic replies)
      ▼
Sarvam AI HTTPS API (https://api.sarvam.ai)
```

- **Implemented:** chat completion (`POST /v1/chat/completions`).
- **Stubbed (Day 2):** Document AI, Sarvam Prism, Saaras (STT), Bulbul (TTS).
- **Mock mode:** with `MOCK_MODE=true` no network call is made and no API key is needed.

## Setup

Requires Python 3.11+.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then set SARVAM_API_KEY in .env
```

## Run

```bash
# API server
uvicorn app.main:app --reload

# or the CLI runner
python -m app.cli "Say hello in Tamil"
```

No API key yet? Run in mock mode: `MOCK_MODE=true uvicorn app.main:app --reload`

## Smoke test

```bash
curl http://127.0.0.1:8000/api/smoke-test
```

Expected shape:

```json
{"mode": "live", "model": "sarvam-105b-conversations", "reply": "..."}
```

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SARVAM_API_KEY` | live mode | — | Sarvam API subscription key. Never commit it. |
| `MOCK_MODE` | no | `false` | `true` returns deterministic fixtures, no network. |
| `SARVAM_BASE_URL` | no | `https://api.sarvam.ai` | Sarvam API base URL. |
| `SARVAM_CHAT_MODEL` | no | `sarvam-105b-conversations` | Chat model (`sarvam-105b` or `sarvam-105b-conversations`). |
| `SARVAM_TIMEOUT_SECONDS` | no | `30` | Per-request timeout (connect timeout is 5s). |
