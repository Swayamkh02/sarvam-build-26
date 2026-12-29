"""Ingest recent public GitHub activity into numbered facts plus computed stats."""

import asyncio
import re
import time
from datetime import datetime, timedelta, timezone
from typing import Any

import httpx

from app.config import Settings
from app.errors import ApiError
from app.schemas import Fact, IngestResponse, RepoInfo, Stats
from app.services.mock_fixtures import MOCK_INGEST

GITHUB_API = "https://api.github.com"
MAX_COMMIT_FACTS = 25
MAX_PR_FACTS = 10
CACHE_TTL_SECONDS = 600
_REPO_RE = re.compile(r"^(?:https?://github\.com/)?([\w.-]+)/([\w.-]+?)(?:\.git)?/?$")

_cache: dict[tuple[str, int], tuple[float, IngestResponse]] = {}


def parse_repo(value: str) -> str:
    match = _REPO_RE.match(value.strip())
    if not match:
        raise ApiError("Enter a repo as owner/name.", 422, "invalid_repo")
    return f"{match.group(1)}/{match.group(2)}"


async def ingest_repo(settings: Settings, repo_input: str, days: int) -> IngestResponse:
    if settings.is_mock("ingest"):
        return MOCK_INGEST

    repo = parse_repo(repo_input)
    cached = _cache.get((repo, days))
    if cached and time.monotonic() - cached[0] < CACHE_TTL_SECONDS:
        return cached[1]

    since = datetime.now(timezone.utc) - timedelta(days=days)
    headers = {
        "Accept": "application/vnd.github+json",
        "User-Agent": "devdrop",
    }
    if settings.github_token:
        headers["Authorization"] = f"Bearer {settings.github_token}"

    async with httpx.AsyncClient(
        base_url=GITHUB_API,
        headers=headers,
        timeout=httpx.Timeout(15.0, connect=5.0),
        follow_redirects=True,  # renamed repos answer with a 301
    ) as http:
        info, commits, pulls, languages = await asyncio.gather(
            _get(http, f"/repos/{repo}"),
            _get(http, f"/repos/{repo}/commits", {"since": since.isoformat(), "per_page": 100}),
            _get(
                http,
                f"/repos/{repo}/pulls",
                {"state": "closed", "sort": "updated", "direction": "desc", "per_page": 50},
            ),
            _get(http, f"/repos/{repo}/languages"),
        )
        # Merge commits add noise and no new work of their own.
        real_commits = [c for c in commits if len(c.get("parents", [])) <= 1]
        additions, deletions, files_changed = await _diff_totals(http, repo, commits)

    merged = [p for p in pulls if p.get("merged_at") and _parse_ts(p["merged_at"]) >= since]

    facts: list[Fact] = []
    for commit in real_commits[:MAX_COMMIT_FACTS]:
        facts.append(
            Fact(
                id=f"F{len(facts) + 1}",
                kind="commit",
                text=_commit_text(commit["commit"]["message"]),
                url=commit.get("html_url"),
                date=commit["commit"]["author"]["date"],
                ref=commit["sha"][:7],
            )
        )
    for pr in merged[:MAX_PR_FACTS]:
        facts.append(
            Fact(
                id=f"F{len(facts) + 1}",
                kind="pr",
                text=_truncate(f"{pr['title']}: {pr.get('body') or ''}".rstrip(": "), 300),
                url=pr.get("html_url"),
                date=pr["merged_at"],
                ref=f"#{pr['number']}",
            )
        )

    stats = Stats(
        commits=len(real_commits),
        prs=len(merged),
        additions=additions,
        deletions=deletions,
        active_days=len({c["commit"]["author"]["date"][:10] for c in real_commits}),
        files_changed=files_changed,
        languages=list(languages)[:4],
    )
    result = IngestResponse(
        repo=RepoInfo(
            name=info["full_name"], description=info.get("description"), url=info["html_url"]
        ),
        facts=facts,
        stats=stats,
    )
    _cache[(repo, days)] = (time.monotonic(), result)
    return result


async def _get(http: httpx.AsyncClient, path: str, params: dict[str, Any] | None = None) -> Any:
    try:
        response = await http.get(path, params=params)
    except httpx.TimeoutException as exc:
        raise ApiError("GitHub timed out.", 504, "github_timeout") from exc
    except httpx.HTTPError as exc:
        raise ApiError("Could not reach GitHub.", 502, "github_unreachable") from exc

    if response.status_code == 404:
        raise ApiError("Repository not found (it must be public).", 404, "repo_not_found")
    if response.status_code in (403, 429):
        raise ApiError(
            "GitHub rate limit reached. Set GITHUB_TOKEN or try again later.",
            429,
            "github_rate_limited",
        )
    if response.is_error:
        raise ApiError(f"GitHub returned HTTP {response.status_code}.", 502, "github_error")
    return response.json()


async def _diff_totals(
    http: httpx.AsyncClient, repo: str, commits: list[dict[str, Any]]
) -> tuple[int | None, int | None, int | None]:
    """Lines added/removed and files changed across the window, via one compare call."""
    if not commits:
        return 0, 0, 0
    parents = commits[-1].get("parents") or []
    if not parents:  # window starts at the repo's first commit: no base to compare against
        return None, None, None
    try:
        data = await _get(
            http, f"/repos/{repo}/compare/{parents[0]['sha']}...{commits[0]['sha']}"
        )
    except ApiError:
        return None, None, None
    files = data.get("files", [])
    return (
        sum(f.get("additions", 0) for f in files),
        sum(f.get("deletions", 0) for f in files),
        len(files),
    )


def _commit_text(message: str) -> str:
    subject, _, body = message.strip().partition("\n")
    body = " ".join(
        line for line in body.splitlines() if not line.lower().startswith("co-authored-by")
    )
    body = " ".join(body.split())
    return _truncate(f"{subject}. {body}" if body else subject, 300)


def _truncate(text: str, limit: int) -> str:
    return text if len(text) <= limit else text[: limit - 1].rstrip() + "…"


def _parse_ts(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))
