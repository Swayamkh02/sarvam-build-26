# AGENTS.md

Guide for AI agents and humans working in this repo. Keep it accurate and short.

## Project

**DevDrop** — "You build it. We make it drop." Solo entry for the **Sarvam AI Year-End Hackathon 2026**, track **Post More Online**.

Turns a developer's real GitHub activity (plus an optional voice note) into social posts and a visual card, in English and 10 Indian languages. Every factual claim in a post is checked against the evidence (commits/PRs) and shown as verified / partial / contradicted / unsupported.

Flow: repo → ingest facts → generate post (claims cite facts) → verify claims → edit/re-verify → translate → narrate → visual card (PNG).

Scoring favors real use of multiple Sarvam products, a working live link or demo, a clear README, daily commits and posts. Hackathon ends **12 AM IST Dec 30** (last full day Dec 29).

Detailed plan (local only, git-ignored): `docs/PLAN.md`.

## Rules

1. **Docs live in `/docs`.** All plans, design notes and other markdown go there. Only `README.md`, `AGENTS.md` and the public guides `SETUP.md` and `USER_GUIDE.md` stay at the repo root. `/docs` is git-ignored (local only, never pushed).
2. **Keep this file current.** Update AGENTS.md in the same change whenever the architecture changes or a feature is added/removed. Keep entries brief and factual.
3. **No secrets in code or git.** `SARVAM_API_KEY` (and optional `GITHUB_TOKEN`) come from the environment (`.env`, git-ignored). Never print or log them. All Sarvam calls go through the backend, never the frontend.
4. **Credits are limited (1,000).** Develop in `MOCK_MODE=true`. Make live Sarvam calls sparingly: short prompts, small `max_tokens`, the minimum number of calls to verify something. To go live one service at a time, keep `MOCK_MODE=true` and list services in `LIVE_SERVICES` (`ingest,chat,prism,translate,stt,tts`); `Settings.is_mock(service)` decides per call.
5. **Minimal changes.** No extra dependencies or scaffolding beyond what a feature needs. Update `requirements.txt` and the README env table when you add config.
6. **Sarvam docs first.** Before writing or changing code that calls Sarvam, read https://docs.sarvam.ai/api/developer-tools/build-with-ai.md and look up every endpoint, parameter and model ID in the docs (append `.md` to a page URL). Don't rely on memory. Never use deprecated models (`saaras:v3`, `sarvam-m`, `sarvam-30b`).
7. **Scope discipline.** Build only what `docs/PLAN.md` lists as MVP. Cut list is binding.

## Stack

Chosen for DevDrop (can be revisited if a feature needs it):

- **Backend:** Python 3.11+, FastAPI, httpx (async), pydantic, python-dotenv, uvicorn. Stateless, no database.
- **Frontend (`frontend/`):** Vite + React (JavaScript), MUI v5 custom theme, lucide-react, html-to-image for PNG export, gifenc for GIF export. `fetch` for HTTP.
- **Deploy:** FastAPI serves the built frontend, one service, one live link.
- **Storage:** drafts/saved drops in the browser `localStorage`.

## Layout

| Path | Purpose |
|---|---|
| `app/main.py` | FastAPI routes (`/api/*`), `ApiError` handler, serves `frontend/dist` |
| `app/config.py` | `Settings` from env (key, base URL, model, mock flag, timeout, `GITHUB_TOKEN`) |
| `app/errors.py` | `ApiError`; every error is `{detail, code}` |
| `app/schemas.py` | Pydantic request/response models |
| `app/languages.py` | Supported language codes/names |
| `app/services/sarvam_client.py` | `SarvamClient`: chat (v2, JSON schema), Prism decisions, STT, translate, TTS. Mock-aware |
| `app/services/github_service.py` | Repo ingest to facts + stats (5 GitHub calls, 10-min in-memory cache) |
| `app/services/claims.py` | Claim extraction + verification (metrics by code, others via Prism) |
| `app/services/cards.py` | `design_card`: one chat call that recommends the card template/theme/format/mascot and writes title, tagline, 3 highlights, badge, speech bubble, metric labels and an Instagram caption from the checked claims. Stat values come from code, bullets may not add numbers |
| `app/services/drops.py` | Post generation, shorten/expand/tone/adapt (rewrite for the other platform). Per-platform style rules (`PLATFORM_RULES`), story angles and a style example drive the prompt; the model returns `paragraphs` + `hashtags` and `assemble_post()` builds the text (so LinkedIn always gets hook, short paragraphs, hashtags; X stays under 280). The same generate call also returns the card text (`CardContent`); `build_card()` keeps only highlights backed by verified/user-stated claims, rejects invented numbers and falls back to checked claims, never filler |
| `app/services/localize.py` | Voice note, translation (chunked ≤1000 chars, number check), narration |
| `app/services/mock_fixtures.py` | Deterministic data when `MOCK_MODE=true` (sample repo `demo/pixel-notes`) |
| `app/analytics.py` | Anonymous visit and event counts (daily hashed visitor, no raw IPs, no cookies); logged as JSON lines and readable at `GET /api/stats?token=` when `ADMIN_TOKEN` is set |
| `app/ratelimit.py` | In-memory per-IP hourly and global daily cap on `POST /api/*` (429 `rate_limited`); needs a single instance |
| `Dockerfile` | Multi-stage: Vite build, then FastAPI serves API + `frontend/dist` on `$PORT` (default 8080). Deployed on IBM Code Engine from GitHub, min and max scale 1 |
| `app/cli.py` | `python -m app.cli "prompt"` |
| `frontend/` | Vite + React + MUI. `src/api` fetch wrappers, `src/features/{create,editor,cards,mascot}`, `theme.js`. Build with `npm run build`; `dist/` is git-ignored |

Create page (`features/create/`): `CreateDrop.jsx` (hero command bar, repo suggestions, validation), `Pickers.jsx` (story/platform tiles, language chips: up to 2 target languages), `ShapeDialog.jsx` (popup holding story, platform, languages and voice note, opened from the summary row under the command bar), `HeroMascot.jsx` (hidden on phones), `GenerationProgress.jsx` (Patch thinking plus real ingest summary), `VoiceRecorder.jsx`. Recent repos are kept in `localStorage` (`storage.js`). Saved drops show as capsule cards at the bottom of the same screen (the hero fills the viewport on desktop). The floating `MascotCompanion` is hidden on the create view.

Pages: Home (`features/home/`, product pitch) → Create (`features/create/`, the form; once a drop exists the same page shows two tabs, "1 · Write the post" (Editor) and "2 · Make the card" (Card Studio)). Mascot Lab is not in the navbar; it opens from the Create page link and the floating companion. Platforms: LinkedIn, X, Threads, Bluesky, Reddit (limits in `POST_LIMITS`, share links in `editor/share.js`). Card Studio has a "Design with AI" button (`/api/cards/design`). Posts never quote commit/PR/file counts; the developer's own words (voice or text) are the main message.
Claim evidence: `verify_claims` gives Prism all commit/PR facts (capped at `MAX_EVIDENCE`) when a claim names none, and `verify_text` (re-verify after edits) never guesses evidence by keywords. Card Studio quick picks come from the real stats.
Editor (`features/editor/`): the platform toggle rewrites the post for that platform (`adapt`); Shorten/Expand/Tone/adapt re-check claims automatically and Undo restores post, platform and claims. Two columns from 1100px (composer + brief `ClaimsPanel` strip | sticky `PreviewPanel`), stacked below. `PreviewPanel` merges translate and listen: language tabs (English, picked languages, "+ Language"), Natural/Code-mixed toggle, platform mock (`PostPreview`: dark X with over-280 highlight, light LinkedIn), flat "Post on X/LinkedIn" button (opens the intent/composer URL and also copies the text), Copy text, and `VoiceNote` (Bulbul narration of the text on screen in that language, with play and Download of the audio file). Clicking Post runs `ShareGate`: if any claim isn't verified (or the post changed since the last check) a popup lists them with Re-verify, Go back and edit, Post anyway.

Mascot & Studio: `features/mascot/engine` contains the pixel art frame matrix sequences, `PixelCanvasRenderer` (crisp Canvas 2D/SVG/sprite-sheet), `useSpriteAnimation` controller, `gsapTimelines`, and `MascotStudio.jsx`. `features/cards/templates` provides 5 card templates (Achievement Drop, Build Spotlight, Dev Diary, Tech Bento, Mascot Drop).

Card Studio (`features/cards/CardStudio.jsx`): fields start from `drop.card` (generated with the post, no extra AI call); older drops fall back to checked claims only. Layout: 5 live template thumbnails (radiogroup), sticky large preview, tabs for content and mascot, a "Share it" panel (`editor/share.js`: branded Post on X and Post on LinkedIn buttons; when claims are unverified/stale it lists them with "Review claims in the editor" and a muted "Post anyway: X / LinkedIn"; Copy post text). Downloads: PNG (1080²) and GIF (540², one mascot loop: each frame rendered with `html-to-image`, encoded with `gifenc`). "Refresh highlights from checked claims" is local, no AI. Studio state is stored on `drop.studio` so Editor → Card → Editor loses nothing.

## Sarvam usage (verified from docs, Dec 26)

| Product | Model | Endpoint | Used for | Key limit |
|---|---|---|---|---|
| Sarvam 105B chat | `sarvam-105b-conversations` | `POST /v2/chat/completions` (v1 is legacy; this variant has reasoning always off. On plain `sarvam-105b`, `reasoning_effort: null` does not disable thinking and strict `json_schema` returns placeholders) | Post generation, claim extraction, shorten/expand/tone | 32K ctx |
| Saaras v4 STT | `saaras:v4` | `POST /speech-to-text` (multipart) | Voice note → context | 30 s per request |
| Mayura translate | `mayura:v1` | `POST /translate` | Post → Indian languages (`modern-colloquial` / `code-mixed`) | 1000 chars per request |
| Bulbul v4 Flash TTS | `bulbul:v4-flash` | `POST /text-to-speech` (base64 in `audios[0]`) | Audio narration | 2500 chars; always pass `speaker` |
| Sarvam Prism | `sarvam-prism` | `POST /v2/systemone` | Claim verification (yes/no probability) | Text only; verify in English |

- Base URL `https://api.sarvam.ai`; auth header `api-subscription-key`; `402` = out of credits (don't retry).
- Languages: `hi-IN bn-IN ta-IN te-IN gu-IN kn-IN ml-IN mr-IN pa-IN od-IN en-IN`.

## Current status

- Backend MVP and frontend (Create, Editor, Card Studio) work end to end in mock mode, verified with a headless-browser run and PNG export.
- Live-verified: GitHub ingest, chat (generate, transform, claim extraction, card design), Prism, translate (hi-IN, ta-IN), TTS (`simran_en_customer`, mp3, en-IN and hi-IN) and STT (`saaras:v4`, TTS audio round-trips exactly in en-IN and hi-IN). Not yet tested: the browser mic recorder (webm). Test repos: `Swayamkh02/devdrop-test-notes`, `devdrop-test-weather`.
- Not done: deploy, public-link credit protection, voice recorder check in a real browser, Spotlight/Bento cards.

## Changelog

- Initial scaffold (FastAPI app, Sarvam client wrapper, mock mode, CLI).
- Project locked: DevDrop (Post More Online). Stack decided: FastAPI + Vite/React/MUI. Plan in `docs/PLAN.md`.
- Dec 26: ingest, generate, verify, transform, voice-notes, translate, narrate routes; React UI (Create, Editor, Card Studio); Byte mascot hook and placeholder.
- Dec 26: Pixel Mascot Animation Engine (Byte, Patch, Shield, Stack; Idle, Wave, Jump, Backflip, Celebrate, Dance) with crisp rendering, GSAP motion timelines, event orchestrator, Mascot Studio playground, and 5 Social Card templates with PNG export.
- Dec 26: Create page redesign (command bar hero, story/platform/language pickers, generation progress, recent repos, "Last 24 hours" look-back). Options moved into a "Shape your drop" popup with a visible summary row; up to 2 languages, shown as quick-switch chips in the editor's Translate panel.
- Dec 26: Editor redesign: realistic X and LinkedIn previews, translation and voice note (downloadable audio) merged into the preview, one-click share to X/LinkedIn behind a claim check popup, claims reduced to a brief strip.
- Dec 26: Card text is generated with the post (`CardContent`, `build_card`) and Card Studio reworked: live template thumbnails, sticky preview, share panel, state kept across Editor and Card. Removed hardcoded filler highlights.
- Dec 26: Card Studio: Download GIF (mascot loop), both X and LinkedIn share buttons, and the unverified-claims warning now lists the claims.
