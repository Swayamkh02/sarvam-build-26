# Setup

Requires Python 3.11+ and Node 18+. You need a [Sarvam API key](https://dashboard.sarvam.ai) for live mode; mock mode needs nothing.

## 1. Install

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
cd frontend && npm install && npm run build && cd ..
```

## 2. Configure `.env`

```bash
SARVAM_API_KEY=your-key        # live mode
GITHUB_TOKEN=                  # optional; without it GitHub allows 60 requests/hour
MOCK_MODE=false
```

Secrets stay in `.env`, which is git-ignored. All Sarvam calls go through the backend.

## 3. Run

```bash
uvicorn app.main:app --reload        # app + built frontend at http://127.0.0.1:8000
```

Frontend with hot reload (proxies `/api` to port 8000):

```bash
cd frontend && npm run dev           # http://localhost:5173
```

## Modes

| Mode | How | Use it for |
|---|---|---|
| Mock | `MOCK_MODE=true` | UI work, no key or network. Uses a sample repo, `demo/pixel-notes`. |
| Partly live | `MOCK_MODE=true LIVE_SERVICES=ingest,chat` | Turn on one Sarvam product at a time to save credits. |
| Live | `MOCK_MODE=false` | Everything real. |

## Test repos

Two public repos exist for trying the live flow: `Swayamkh02/devdrop-test-notes` (a Python CLI with 2 merged PRs) and `Swayamkh02/devdrop-test-weather` (a JS CLI).

## Container

```bash
podman build -t devdrop .            # or docker build
podman run -p 8080:8080 -e MOCK_MODE=true devdrop
```

The image builds the React app, then FastAPI serves the API and the frontend on `$PORT` (default 8080).

## Deploy on IBM Code Engine

Create an application from source: this GitHub repo, branch `main`, build strategy **Dockerfile**.

| Setting | Value |
|---|---|
| Port | `8080` |
| Min / max instances | `1` / `1` (the rate limiter is in memory) |
| Size | 0.5 vCPU, 1 GB |
| Env vars | `SARVAM_API_KEY` (secret), `GITHUB_TOKEN` (secret), `MOCK_MODE=false`, optional `LIMIT_PER_IP_PER_HOUR`, `LIMIT_PER_DAY`, `ADMIN_TOKEN` |

Push to `main`, then rebuild the app to deploy.

## Troubleshooting

| Symptom | Cause |
|---|---|
| "You've hit the hourly limit" / "daily demo budget is used up" | The usage limiter. Raise `LIMIT_PER_IP_PER_HOUR` or `LIMIT_PER_DAY`. |
| GitHub "rate limit" error | Set `GITHUB_TOKEN`. |
| Error with code `402` from Sarvam | Out of Sarvam credits. |
| Mic button does nothing | The browser needs microphone permission and HTTPS (or localhost). |
