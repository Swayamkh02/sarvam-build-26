"""Post generation and quick text edits (shorten / expand / tone)."""

import json

from app.errors import ApiError
from app.schemas import (
    Fact,
    GenerateRequest,
    GenerateResponse,
    Stats,
    TextResponse,
    TransformRequest,
)
from app.services.claims import CLAIM_PROPERTIES, parse_claims, parse_json, verify_claims
from app.services.mock_fixtures import MOCK_POST_LINKEDIN, MOCK_POST_X, mock_transform
from app.services.sarvam_client import SarvamClient

X_MAX_CHARS = 280

STORIES: dict[str, str] = {
    "todays_progress": "Today's progress",
    "feature_built": "A feature I built",
    "problem_solved": "A problem I solved",
    "learned": "Something I learned",
    "hackathon_update": "Hackathon update",
    "milestone": "A milestone",
}

PLATFORM_RULES = {
    "linkedin": "LinkedIn: 600-1000 characters, short paragraphs, first line is a hook, at most 3 hashtags.",
    "x": f"X (Twitter): a single post of at most {X_MAX_CHARS} characters including hashtags, at most 2 hashtags.",
}

GENERATE_SCHEMA = {
    "type": "object",
    "properties": {
        "post": {"type": "string"},
        "claims": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    **CLAIM_PROPERTIES,
                    "fact_ids": {"type": "array", "items": {"type": "string"}},
                },
                "required": [*CLAIM_PROPERTIES, "fact_ids"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["post", "claims"],
    "additionalProperties": False,
}

GENERATE_SYSTEM = (
    "You write build-in-public social posts for software developers, in first person, "
    "in a natural, specific voice (no hype, no emojis unless the tone asks for them).\n"
    "Use ONLY the numbered facts and the stats provided. Never invent features, numbers, "
    "results or users. If a fact is unclear, leave it out.\n"
    "Return JSON with `post` and `claims`. `claims` lists every factual statement the post "
    "makes. For each claim: `id` (C1, C2, ...), `text` (a short, self-contained statement), "
    "`type` (metric, feature, fix, tech or other), `fact_ids` (the ids of the facts that "
    "support it; empty for a pure number from the stats). If a claim is a count that is one "
    "of the stats, set metric_name to that stat and metric_value to the number written in "
    "the post, and type to metric; otherwise metric_name is \"none\" and metric_value 0."
)


async def generate_drop(client: SarvamClient, request: GenerateRequest) -> GenerateResponse:
    facts = list(request.facts)
    if request.user_context:
        facts.append(Fact(id=f"F{len(facts) + 1}", kind="user", text=request.user_context))
    if not facts:
        raise ApiError("No recent activity to write about.", 422, "no_facts")

    content = await client.chat(
        [
            {"role": "system", "content": GENERATE_SYSTEM},
            {"role": "user", "content": _generate_prompt(request, facts)},
        ],
        max_tokens=1500,
        json_schema=GENERATE_SCHEMA,
        mock_reply=json.dumps(MOCK_POST_X if request.platform == "x" else MOCK_POST_LINKEDIN),
    )
    data = parse_json(content)
    post = str(data.get("post", "")).strip()
    if not post:
        raise ApiError("Sarvam returned an empty post.", 502, "bad_model_output")

    claims = await verify_claims(client, parse_claims(data.get("claims", [])), facts, request.stats)
    return GenerateResponse(post=post, claims=claims, facts=facts)


def _generate_prompt(request: GenerateRequest, facts: list[Fact]) -> str:
    lines = [
        f"Project: {request.repo_name or 'my project'}",
        f"Story to tell: {STORIES[request.story]}",
        f"Platform: {PLATFORM_RULES[request.platform]}",
        f"Tone: {request.tone or 'authentic, specific, friendly'}",
        "",
        "Stats (the only numbers you may state): " + _stats_line(request.stats),
        "",
        "Facts:",
    ]
    for fact in facts:
        label = {"commit": "commit", "pr": "pull request", "user": "from the developer"}[fact.kind]
        ref = f" {fact.ref}" if fact.ref else ""
        lines.append(f"{fact.id} [{label}{ref}] {fact.text}")
    return "\n".join(lines)


def _stats_line(stats: Stats) -> str:
    parts = {
        "commits": stats.commits,
        "prs": stats.prs,
        "active_days": stats.active_days,
        "additions": stats.additions,
        "deletions": stats.deletions,
        "files_changed": stats.files_changed,
    }
    text = ", ".join(f"{k}={v}" for k, v in parts.items() if v is not None)
    return f"{text}; languages: {', '.join(stats.languages) or 'unknown'}"


TRANSFORM_PROMPTS = {
    "shorten": "Shorten this post by about a third. Keep every number and technical term exact.",
    "expand": "Expand this post slightly with connective detail. Add no new facts or numbers.",
    "tone": "Rewrite this post in a {tone} tone. Keep every fact and number exactly the same.",
}


async def transform_text(client: SarvamClient, request: TransformRequest) -> TextResponse:
    if request.action == "tone" and not request.tone:
        raise ApiError("A tone is required for the tone action.", 422, "missing_tone")

    instruction = TRANSFORM_PROMPTS[request.action].format(tone=request.tone)
    content = await client.chat(
        [
            {
                "role": "system",
                "content": f"{instruction} Reply with the rewritten post only, no preamble.",
            },
            {"role": "user", "content": request.text},
        ],
        max_tokens=1000,
        mock_reply=mock_transform(request.action, request.text, request.tone),
    )
    return TextResponse(text=content.strip())
