"""Post generation and quick text edits (shorten / expand / tone)."""

import json
import re

from app.errors import ApiError
from app.schemas import (
    CardContent,
    Claim,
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
        "card": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "tagline": {"type": "string"},
                "highlights": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": {"text": {"type": "string"}, "claim_id": {"type": "string"}},
                        "required": ["text", "claim_id"],
                        "additionalProperties": False,
                    },
                },
                "tags": {"type": "array", "items": {"type": "string"}},
            },
            "required": ["title", "tagline", "highlights", "tags"],
            "additionalProperties": False,
        },
    },
    "required": ["post", "claims", "card"],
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
    "the post, and type to metric; otherwise metric_name is \"none\" and metric_value 0.\n"
    "Also return `card`, the text for a square image card about the same work. `title` is the "
    "project name (at most 40 characters). `tagline` is a hook of at most 8 words with no "
    "numbers and no claims. `highlights` has up to 3 items, each a short rewording (at most 80 "
    "characters, same numbers) of one of your claims, with `claim_id` set to that claim's id. "
    "`tags` has up to 4 lowercase topic or technology words that appear in the facts."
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
    card = build_card(data.get("card"), claims, request)
    return GenerateResponse(post=post, claims=claims, facts=facts, card=card)


CARD_TITLE_MAX = 40
CARD_TAGLINE_MAX = 70
CARD_HIGHLIGHT_MAX = 90


def _numbers(text: str) -> set[str]:
    return set(re.findall(r"\d[\d,.]*", text))


def build_card(raw: object, claims: list[Claim], request: GenerateRequest) -> CardContent:
    """Clean up the model's card text. Only claims that passed the check may become highlights."""
    raw = raw if isinstance(raw, dict) else {}
    by_id = {c.id: c for c in claims}
    ok = ("verified", "user_stated")

    highlights: list[str] = []
    for item in raw.get("highlights") or []:
        claim = by_id.get(str(item.get("claim_id", ""))) if isinstance(item, dict) else None
        if claim is None or claim.status not in ok:
            continue
        text = str(item.get("text", "")).strip()
        # A reworded highlight may not introduce a number the claim doesn't contain.
        if not text or not _numbers(text) <= _numbers(claim.text):
            text = claim.text
        text = text[:CARD_HIGHLIGHT_MAX]
        if text not in highlights:
            highlights.append(text)
    if not highlights:  # fall back to checked claims, never to invented text
        highlights = [c.text[:CARD_HIGHLIGHT_MAX] for c in claims if c.status in ok and not c.metric][:3]

    name = (request.repo_name or "").split("/")[-1].replace("-", " ").replace("_", " ").title()
    title = str(raw.get("title", "")).strip() or name or "My project"
    tagline = str(raw.get("tagline", "")).strip()
    if not tagline or re.search(r"\d", tagline):
        tagline = STORIES[request.story]

    tags: list[str] = []
    for tag in raw.get("tags") or []:
        tag = re.sub(r"[^a-z0-9+.-]", "", str(tag).lower().lstrip("#"))
        if tag and tag not in tags:
            tags.append(tag)
    if not tags:
        tags = [lang.lower() for lang in request.stats.languages[:2]] + ["buildinpublic"]

    return CardContent(
        title=title[:CARD_TITLE_MAX], tagline=tagline[:CARD_TAGLINE_MAX], highlights=highlights[:3], tags=tags[:4]
    )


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
