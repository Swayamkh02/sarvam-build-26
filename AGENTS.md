# AGENTS.md

Guide for AI agents and humans working in this repo. Keep it accurate and short.

## Project

Solo entry for the **Sarvam AI Year-End Hackathon 2026**. Topic/track: **TBD** — fill in once chosen.
Scoring favors real use of multiple Sarvam products, a working live link or demo, a clear README, and regular commits.

## Rules

1. **Docs live in `/docs`.** All plans, design notes and other markdown go there. Only `README.md` and `AGENTS.md` stay at the repo root. `/docs` is git-ignored (local only, never pushed).
2. **Keep this file current.** Update AGENTS.md in the same change whenever the architecture changes or a feature is added/removed. Keep entries brief and factual.
3. **No secrets in code or git.** `SARVAM_API_KEY` comes from the environment (`.env`, git-ignored). Never print or log it.
4. **Credits are limited.** Test live Sarvam calls sparingly: prefer `MOCK_MODE=true`, use short prompts and small `max_tokens`, and make the minimum number of live calls needed to verify something.
5. **Minimal changes.** No extra dependencies or scaffolding beyond what a feature needs. Update `requirements.txt` and the README env table when you add config.
6. **Don't invent API details.** Check https://docs.sarvam.ai before writing against an endpoint.

## Stack

Not fixed yet. It will be decided once the topic is chosen. The current scaffold (Python, FastAPI, httpx, pydantic, python-dotenv, uvicorn) is a provisional starting point and can be changed or replaced.

## Layout

| Path | Purpose |
|---|---|
| `app/main.py` | FastAPI app: `/health`, `/api/smoke-test`, `SarvamError` → JSON handler |
| `app/config.py` | `Settings` loaded from env (key, base URL, model, mock flag, timeout) |
| `app/services/sarvam_client.py` | `SarvamClient`: chat implemented; Document AI, Prism, Saaras (STT), Bulbul (TTS) are `NotImplementedError` stubs |
| `app/services/mock_fixtures.py` | Deterministic replies used when `MOCK_MODE=true` |
| `app/cli.py` | CLI runner: `python -m app.cli "prompt"` |
| `docs/` | Plans and documentation |

## Sarvam API facts (verified from docs)

- Base URL `https://api.sarvam.ai`; chat: `POST /v1/chat/completions`.
- Auth header: `api-subscription-key: <key>`.
- Chat models: `sarvam-105b` (128K ctx, reasoning), `sarvam-105b-conversations` (32K ctx, conversational).

## Current status

- Provisional scaffold done; chat call + mock mode implemented.
- Project idea and stack: not chosen yet.

## Changelog

- Initial scaffold (FastAPI app, Sarvam client wrapper, mock mode, CLI).
