# DevDrop

**You build it. We make it drop.**

DevDrop turns your real GitHub activity (and an optional voice note) into social posts and image cards, in English and 10 Indian languages. Every factual claim in a post is checked against your commits and pull requests before you publish.

- **Live:** https://devdrop.29tcxlwlldou.us-south.codeengine.appdomain.cloud/
- **Code:** https://github.com/Swayamkh02/sarvam-build-26
- **Built for:** Sarvam AI Year-End Hackathon 2026, track *Post More Online* (solo entry)

![DevDrop home](screenshots/01-home.png)

## Why

Developers ship all week and post nothing, or post vague hype that overstates the work. DevDrop writes the post from what actually happened in the repo, in the developer's own voice, and shows which sentences the repo can back up and which it can't.

## What it does

1. **Reads your repo.** Paste a public GitHub repo; DevDrop reads the recent commits and pull requests.
2. **Writes for the platform.** LinkedIn, X, Threads, Bluesky and Reddit each get their own structure and voice. Your own words (typed or recorded) are the main message; commits are supporting detail. Posts never pad themselves with commit or PR counts.
3. **Checks every claim.** Each statement is matched to evidence and marked *verified*, *partly supported*, *contradicted*, *unsupported*, or *your word*. Numbers are checked by code against the real stats; everything else is judged by Sarvam Prism.
4. **Edits stay honest.** Shorten, Expand, Tone, or switch platform: the post is rewritten and re-checked automatically.
5. **Speaks your language.** Translate into 10 Indian languages (natural or code-mixed), with a check that numbers survived, and play it back as narration.
6. **Designs the card.** An AI art director picks the template, theme, format and mascot, and writes the headline, highlights, badge and caption from the checked claims. Export PNG or animated GIF.

| | |
|---|---|
| ![Create](screenshots/02-create.png) | ![Editor](screenshots/03-editor-verified.png) |
| Create: repo, story, platform, and what you want to say | Editor: post, live preview and claim check |
| ![Claims flagged](screenshots/04-claims-flagged.png) | ![Translation](screenshots/05-translate-hindi.png) |
| Claims the repo can't back up are flagged | Hindi and Gujarati translations with narration |

![Card Studio](screenshots/06-card-studio.png)

## Sarvam products used

| Step | Product | Endpoint |
|---|---|---|
| Write the post, extract claims, rewrite, design the card | Sarvam 105B (`sarvam-105b-conversations`) | `POST /v2/chat/completions` |
| Judge each claim against the evidence | Sarvam Prism | `POST /v2/systemone` |
| Voice note to text | Saaras v4 | `POST /speech-to-text` |
| Translate into 10 Indian languages | Mayura (`mayura:v1`) | `POST /translate` |
| Read the post aloud | Bulbul v4 Flash | `POST /text-to-speech` |

All Sarvam calls go through the backend; the API key never reaches the browser.

## How the claim check works

```
repo ─► facts (commits, PRs, your words) ─► post + claims ─► per claim:
                                                  number?  ─► checked by code against real stats
                                                  otherwise ─► Sarvam Prism: "does this evidence support the claim?"
```

Prism returns a probability: 0.9 and up is *verified*, 0.5 to 0.9 is *partial*, below is *unsupported*. A claim backed only by your own words is shown as *your word*, since code can't confirm it. After any edit the post is re-extracted and re-checked against all the evidence, not just the first match.

## Architecture

```
React (Vite, MUI)  ──fetch /api──►  FastAPI  ──►  GitHub REST API (public repos)
                                       │
                                       └────────►  Sarvam AI
```

One container: FastAPI serves the API and the built frontend. It is stateless (drafts live in the browser's `localStorage`) and deployed on IBM Code Engine. A per-IP hourly cap and a daily cap protect the API credits on the public link.

## Run it

See **[SETUP.md](SETUP.md)** for setup, mock mode, Docker and deployment, and **[USER_GUIDE.md](USER_GUIDE.md)** for a walkthrough.

```bash
python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
cp .env.example .env                 # add SARVAM_API_KEY
cd frontend && npm install && npm run build && cd ..
uvicorn app.main:app --reload        # http://127.0.0.1:8000
```

No key yet? `MOCK_MODE=true uvicorn app.main:app --reload` runs everything on sample data.

## API

All under `/api`. Errors are always `{"detail": str, "code": str|null}`.

| Route | Purpose |
|---|---|
| `GET /api/config` | Mock flag, live services, languages, platforms, stories |
| `POST /api/ingest` | `{repo, days}` → facts + stats from GitHub |
| `POST /api/drops/generate` | facts + story + platform → post, verified claims, card text |
| `POST /api/claims/verify` | Re-check edited text |
| `POST /api/drops/transform` | shorten / expand / tone / adapt (rewrite for another platform) |
| `POST /api/cards/design` | Post + checked claims → AI card design |
| `POST /api/voice-notes` | Raw audio body (30 s max) → transcript |
| `POST /api/translate` | Post → Indian language (`numbers_preserved` flag) |
| `POST /api/narrate` | Text → base64 audio |
| `GET /api/stats?token=` | Anonymous usage counts (only when `ADMIN_TOKEN` is set) |

## Configuration

| Variable | Required | Default | Description |
|---|---|---|---|
| `SARVAM_API_KEY` | live mode | — | Sarvam API subscription key. Never commit it. |
| `MOCK_MODE` | no | `false` | `true` returns deterministic sample data, no network. |
| `LIVE_SERVICES` | no | — | With `MOCK_MODE=true`, services that still run for real: `ingest`, `chat`, `prism`, `translate`, `stt`, `tts`. |
| `GITHUB_TOKEN` | no | — | Raises the GitHub limit from 60 to 5000 requests/hour. |
| `LIMIT_PER_IP_PER_HOUR` | no | `40` | Credit-spending API calls per IP per hour (`0` = off). |
| `LIMIT_PER_DAY` | no | `400` | Credit-spending API calls per day, all users (`0` = off). Single instance only. |
| `ADMIN_TOKEN` | no | — | Enables `GET /api/stats?token=…`. |
| `SARVAM_CHAT_MODEL` | no | `sarvam-105b-conversations` | Chat model. Reasoning is always off, so strict JSON output works. |
| `SARVAM_BASE_URL` | no | `https://api.sarvam.ai` | Sarvam API base URL. |
| `SARVAM_TIMEOUT_SECONDS` | no | `30` | Per-request timeout. |

## Privacy

Visits are counted anonymously: no cookies, raw IP addresses are not stored (a daily hash is used to count unique visitors), and nothing is sent to third-party analytics. Repos are read through GitHub's public API; nothing is stored on the server.

## What's next

A GitHub Action that drafts a post on every release, a weekly digest, saved voice and tone, and direct posting with OAuth.
