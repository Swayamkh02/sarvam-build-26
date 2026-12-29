# DevDrop

> **Track:** Post More Online — Sarvam AI Year-End Hackathon 2026 (solo build)

*You build it. We make it drop.* DevDrop turns your real GitHub activity into social posts and visual cards in English and Indian languages, and checks every claim against your commits.

## How it works

repo → ingest facts → generate post (each claim cites facts) → verify claims → edit and re-verify → translate → listen → visual card (PNG).

```
React (Vite, MUI)  ──fetch /api──►  FastAPI  ──►  GitHub REST API (public repos)
                                       │
                                       └────────►  Sarvam AI (key stays on the server)
```

| Step | Sarvam product | Endpoint |
|---|---|---|
| Write the post, extract claims, shorten/expand/tone | Sarvam 105B (`sarvam-105b-conversations`) | `POST /v2/chat/completions` |
| Check each claim against commits/PRs | Sarvam Prism | `POST /v2/systemone` |
| Voice note to text | Saaras v4 | `POST /speech-to-text` |
| Translate into 10 Indian languages | Mayura (`mayura:v1`) | `POST /translate` |
| Read the post aloud | Bulbul v4 Flash | `POST /text-to-speech` |

Numeric claims (commit counts, active days…) are checked by code against stats computed from GitHub, not by a model.

With `MOCK_MODE=true` every Sarvam call and the GitHub ingest return deterministic sample data (a made-up repo, `demo/pixel-notes`). No API key or network is needed.

## Setup

Requires Python 3.11+ and Node 18+.

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env        # then set SARVAM_API_KEY in .env
cd frontend && npm install && npm run build && cd ..
```

## Run

```bash
# App (API + built frontend) at http://127.0.0.1:8000
uvicorn app.main:app --reload

# Frontend dev server with hot reload (proxies /api to :8000) at http://localhost:5173
cd frontend && npm run dev

# CLI chat runner
python -m app.cli "Say hello in Tamil"
```

No API key yet? `MOCK_MODE=true uvicorn app.main:app --reload`

## API

All under `/api`. Errors are always `{"detail": str, "code": str|null}`.

| Route | Purpose |
|---|---|
| `GET /api/config` | Mock flag, languages, platforms, stories |
| `POST /api/ingest` | `{repo, days}` → facts + stats from GitHub |
| `POST /api/drops/generate` | facts + story + platform → post + verified claims |
| `POST /api/claims/verify` | Re-check edited text |
| `POST /api/drops/transform` | shorten / expand / tone |
| `POST /api/voice-notes` | Raw audio body (≤30 s) → transcript |
| `POST /api/translate` | Post → Indian language (`numbers_preserved` flag) |
| `POST /api/narrate` | Text → base64 audio |
| `GET /api/smoke-test` | Checks the Sarvam key |

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `SARVAM_API_KEY` | live mode | — | Sarvam API subscription key. Never commit it. |
| `MOCK_MODE` | no | `false` | `true` returns deterministic fixtures, no network. |
| `LIVE_SERVICES` | no | — | With `MOCK_MODE=true`, comma list of services that still run for real: `ingest`, `chat`, `prism`, `translate`, `stt`, `tts`. |
| `LIMIT_PER_IP_PER_HOUR` | no | `40` | Max credit-spending API calls per IP per hour (`0` = off). |
| `LIMIT_PER_DAY` | no | `400` | Max credit-spending API calls per day across all users (`0` = off). Single instance only. |
| `SARVAM_BASE_URL` | no | `https://api.sarvam.ai` | Sarvam API base URL. |
| `SARVAM_CHAT_MODEL` | no | `sarvam-105b-conversations` | Chat model. Reasoning is always off on this one, so strict JSON output works. |
| `GITHUB_TOKEN` | no | — | Raises the GitHub API limit from 60 to 5000 requests/hour. |
| `SARVAM_TIMEOUT_SECONDS` | no | `30` | Per-request timeout (connect timeout is 5s). |
