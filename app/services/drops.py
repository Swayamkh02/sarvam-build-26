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

# Hard limits of the single-post platforms, and the length the model aims for (a little under).
POST_LIMITS = {"x": 280, "bluesky": 300, "threads": 500}
TARGET_CHARS = {"x": 250, "bluesky": 270, "threads": 450}
MAX_HASHTAGS = {"linkedin": 3, "x": 1, "bluesky": 1, "threads": 1, "reddit": 0}

STORIES: dict[str, str] = {
    "todays_progress": "Today's progress",
    "feature_built": "A feature I built",
    "problem_solved": "A problem I solved",
    "learned": "Something I learned",
    "hackathon_update": "Hackathon update",
    "milestone": "A milestone",
}

# How to tell each kind of story. The facts decide what is said; this decides the angle.
STORY_ANGLES = {
    "todays_progress": "A short build log: what moved forward and what is next, if the facts show it.",
    "feature_built": "Lead with what the feature lets someone do now, then one concrete detail of how it works.",
    "problem_solved": "Problem first (what was breaking or annoying), then what fixed it, then how things behave now.",
    "learned": "The lesson is the point. State it plainly, then the concrete thing in the work that taught it.",
    "hackathon_update": "A progress report from the middle of a sprint: what exists now, said with energy but no hype.",
    "milestone": "Mark what was reached and why it matters to the project, grounded in what was actually built.",
}

PLATFORM_RULES = {
    "linkedin": (
        "LinkedIn post, 700-1100 characters. Open with a one-line hook of at most 12 words that "
        "stands alone (a concrete result, a problem, or a surprising detail; never a generic opener). "
        "Then 3 to 5 short paragraphs of 1-2 sentences each: what the project does or what was "
        "missing (as the facts show it), what you built or fixed and the specific technical choice "
        "behind it, and what behaves differently now. End with one closing line that invites a "
        "reply (a real question about the problem, not 'thoughts?'). 2 or 3 relevant hashtags. "
        "No emojis, no bullet lists."
    ),
    "x": (
        f"X post, one post of at most {TARGET_CHARS['x']} characters in total. Write it like a "
        "developer talking to other developers, not like release notes. Pick the ONE most "
        "interesting thing and say it with a specific detail, a small surprise, or a feeling "
        "(annoyed, relieved, proud). Short sentences, plain words, casual lowercase is fine. "
        "Never a list of changes joined by periods. One or two lines. At most one hashtag at the "
        "end, and at most one emoji only if it really fits. No 'excited to announce', no thread."
    ),
    "threads": (
        f"Threads post, at most {TARGET_CHARS['threads']} characters. Conversational and warm, "
        "like telling a friend what you just got working. One main thing, one specific detail, "
        "and an easy way to reply. Line breaks are fine. At most one hashtag. No corporate tone."
    ),
    "bluesky": (
        f"Bluesky post, at most {TARGET_CHARS['bluesky']} characters. Dry, friendly and "
        "specific, the way developers talk there. One concrete thing and a small observation. "
        "No hashtags unless one is truly useful, no emojis, no hype."
    ),
    "reddit": (
        "Reddit post for a community like r/SideProject. The FIRST paragraph is the title: "
        "at most 90 characters, plain and descriptive (what it is or what happened), no hype or "
        "clickbait. Then 2 to 4 short paragraphs of body: what it does, one interesting "
        "technical detail, and a specific thing you would like feedback on. Honest tone, never "
        "salesy. No hashtags, no emojis."
    ),
}

STYLE_EXAMPLES = {
    "linkedin": (
        "Our markdown linter used to choke on nested lists.\n\n"
        "Every rule re-parsed the whole file, so long docs took 3 seconds.\n\n"
        "I switched to a single parse pass that every rule reads from. It now finishes before "
        "the editor repaints.\n\n"
        "Where have you found a hidden repeated parse in your own tools?\n\n"
        "#python #devtools"
    ),
    "x": (
        "my markdown linter was re-parsing the whole file for every single rule. one shared "
        "parse pass and it now runs on every save. kind of embarrassing how long that took me"
    ),
    "threads": (
        "got my markdown linter running on every save today.\n"
        "turns out every rule was re-parsing the whole file. one shared parse and it's instant. "
        "anyone else find a dumb repeated step like that in their tools?"
    ),
    "bluesky": (
        "fixed my markdown linter's slowness: every rule re-parsed the whole file. one shared "
        "parse pass, runs on save now."
    ),
    "reddit": (
        "I made a markdown linter that runs on every save\n\n"
        "It checks headings, links and nested lists as you type. Each rule used to re-parse the "
        "whole file; they now share one parse pass.\n\n"
        "I'd like feedback on the rule config format: is a single YAML file too much?"
    ),
}

GENERATE_SCHEMA = {
    "type": "object",
    "properties": {
        "paragraphs": {"type": "array", "items": {"type": "string"}},
        "hashtags": {"type": "array", "items": {"type": "string"}},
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
    "required": ["paragraphs", "hashtags", "claims", "card"],
    "additionalProperties": False,
}

GENERATE_SYSTEM = (
    "You are a developer writing a build-in-public post about your own work, in first person. "
    "Sound like a real engineer, not a marketer: specific, direct, a little personality, "
    "short sentences. Say what the code actually does, using the names of real things from "
    "the facts (functions, files, flags, libraries). Banned: 'excited to share', 'thrilled', "
    "'game-changer', 'journey', 'leverage', 'unlock', 'dive into', 'stay tuned', "
    "and any hype or buzzwords. Never start with 'I'm excited' or 'Just'.\n"
    "Follow the platform instructions exactly; each platform's posts must read differently. "
    "Use the story angle and the tone you are given.\n"
    "A post is about ONE main thing, the way a person would tell it, not a summary of the "
    "repo. If a fact is marked 'from the developer', those are the developer's own words and "
    "they are the main message: build the post around them and use commits only as supporting "
    "detail. Otherwise pick the single most interesting change and tell that.\n"
    "NEVER put commit, pull request, file, line-count or active-day numbers in the post "
    "(nobody wants to read 'N commits across N days'). Use a number only when it is part of "
    "the work itself, like a 5 second timeout or 3 retries.\n"
    "Use ONLY the numbered facts and the stats provided. Never invent features, numbers, "
    "results, users, motivations or lessons. Do not say why you did something or what you "
    "learned unless a fact (or the developer's own words) says so; describe what changed "
    "instead. Every sentence that states something about the work must match a claim. "
    "If a fact is unclear, leave it out. Do not copy anything "
    "from the style example; it only shows the voice and shape.\n"
    "Return JSON. `paragraphs` is the post body as a list of strings, one per paragraph, in "
    "reading order (for LinkedIn the first item is the hook; for Reddit the first item is the title; for X, Threads and Bluesky use one or two items). "
    "Never put hashtags or numbering in `paragraphs`. `hashtags` is a list of words without "
    "the # sign, as many as the platform instructions allow.\n"
    "`claims` lists every factual statement the post "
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
        mock_reply=json.dumps(_mock_post(request.platform)),
    )
    data = parse_json(content)
    post = assemble_post(data, request.platform)
    if len(post.strip(". ")) < 20:  # empty, or a placeholder such as "..."
        raise ApiError("The AI didn't write a usable post. Try again.", 502, "bad_model_output")

    claims = await verify_claims(client, parse_claims(data.get("claims", [])), facts, request.stats)
    card = build_card(data.get("card"), claims, request)
    return GenerateResponse(post=post, claims=claims, facts=facts, card=card)


def _mock_post(platform: str) -> dict:
    return MOCK_POST_LINKEDIN if platform in ("linkedin", "reddit") else MOCK_POST_X


def assemble_post(data: dict, platform: str) -> str:
    """Join the model's paragraphs and hashtags into the post text."""
    # Hashtags belong in `hashtags`; the model sometimes repeats them inside a paragraph.
    paragraphs = [re.sub(r"\s*#\w+", "", str(p)).strip() for p in data.get("paragraphs") or []]
    words = {str(t).lstrip("#").lower() for t in data.get("hashtags") or []}
    paragraphs = [p for p in paragraphs if p and p.lower() not in words]  # a bare hashtag word is not a paragraph
    if not paragraphs:  # older replies and mock fixtures carry a ready-made `post`
        return str(data.get("post", "")).strip()
    tags: list[str] = []
    for tag in data.get("hashtags") or []:
        tag = "#" + re.sub(r"[^\w]", "", str(tag))
        if len(tag) > 1 and tag.lower() not in [t.lower() for t in tags]:
            tags.append(tag)
    tags = tags[: MAX_HASHTAGS[platform]]
    single_line = platform in ("x", "bluesky")
    body = ("\n" if single_line else "\n\n").join(paragraphs)
    if platform in POST_LIMITS:
        # Hashtags only fit if the post stays under the limit.
        post = f"{body} {' '.join(tags)}" if tags else body
        return post if len(post) <= POST_LIMITS[platform] else body
    return f"{body}\n\n{' '.join(tags)}" if tags else body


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
        f"Story to tell: {STORIES[request.story]}. {STORY_ANGLES[request.story]}",
        f"Platform: {PLATFORM_RULES[request.platform]}",
        f"Tone: {request.tone or 'authentic, specific, friendly'}",
        *(
            [f"Main message, in the developer's own words (the post is about this): {request.user_context}"]
            if request.user_context
            else []
        ),
        "",
        f"Style example for {request.platform} (a different project; shows voice and shape only):",
        STYLE_EXAMPLES[request.platform],
        "",
        "Stats (background only; do not put these in the post): " + _stats_line(request.stats),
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
    "adapt": (
        "Rewrite this post for another platform. Keep every fact exactly the same and add "
        "none. Change only the structure and voice to fit this: {rules}"
    ),
}


async def transform_text(client: SarvamClient, request: TransformRequest) -> TextResponse:
    if request.action == "tone" and not request.tone:
        raise ApiError("A tone is required for the tone action.", 422, "missing_tone")
    if request.action == "adapt" and not request.platform:
        raise ApiError("A platform is required for the adapt action.", 422, "missing_platform")

    instruction = TRANSFORM_PROMPTS[request.action].format(
        tone=request.tone, rules=PLATFORM_RULES.get(request.platform or "", "")
    )
    if request.platform and request.action != "adapt":
        instruction += f" It is a post for this platform, so keep to it: {PLATFORM_RULES[request.platform]}"
    mock = (
        _mock_post(request.platform or "linkedin")["post"]
        if request.action == "adapt"
        else mock_transform(request.action, request.text, request.tone)
    )
    content = await client.chat(
        [
            {
                "role": "system",
                "content": f"{instruction} Reply with the rewritten post only, no preamble.",
            },
            {"role": "user", "content": request.text},
        ],
        max_tokens=1000,
        mock_reply=mock,
    )
    return TextResponse(text=content.strip())
