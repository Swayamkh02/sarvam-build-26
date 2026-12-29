"""AI art director for Card Studio: picks a look and writes the card's text from the checked post."""

import json
import re

from app.schemas import CardDesign, CardDesignRequest, CardMetric
from app.services.claims import parse_json
from app.services.sarvam_client import SarvamClient

TEMPLATES = ["achievement", "spotlight", "diary", "bento", "mascot_drop"]
THEMES = ["cyber_neon", "midnight_nebula", "sunset_ember", "emerald_matrix", "monochrome_glass", "sakura_vapor"]
FORMATS = ["square", "portrait", "story", "landscape"]
MASCOTS = ["byte", "patch", "shield", "stack"]
ANIMATIONS = ["idle", "wave", "jump", "backflip", "celebrate", "dance", "thinking", "warning"]
STAT_NAMES = ["commits", "prs", "active_days", "additions", "deletions", "files_changed"]

DESIGN_SCHEMA = {
    "type": "object",
    "properties": {
        "template": {"type": "string", "enum": TEMPLATES},
        "theme": {"type": "string", "enum": THEMES},
        "format": {"type": "string", "enum": FORMATS},
        "mascot": {"type": "string", "enum": MASCOTS},
        "animation": {"type": "string", "enum": ANIMATIONS},
        "why": {"type": "string"},
        "title": {"type": "string"},
        "tagline": {"type": "string"},
        "bullets": {"type": "array", "items": {"type": "string"}},
        "tags": {"type": "array", "items": {"type": "string"}},
        "badge": {"type": "string"},
        "speech_bubble": {"type": "string"},
        "metrics": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {"name": {"type": "string", "enum": STAT_NAMES}, "label": {"type": "string"}},
                "required": ["name", "label"],
                "additionalProperties": False,
            },
        },
        "caption": {"type": "string"},
    },
    "required": [
        "template", "theme", "format", "mascot", "animation", "why", "title", "tagline",
        "bullets", "tags", "badge", "speech_bubble", "metrics", "caption",
    ],
    "additionalProperties": False,
}

DESIGN_SYSTEM = (
    "You are the art director for a developer's social image card. You are given the "
    "developer's finished post and the checked claims behind it. Design the card so it "
    "says the post's main point at a glance, in the same voice.\n"
    "Pick the look:\n"
    "- template: achievement (big stat tiles, a win or a milestone), spotlight (terminal / git "
    "style, a technical fix or a feature), diary (editorial journal, a lesson or a story), "
    "bento (tech stack and several small facts), mascot_drop (playful, character first, a "
    "light-hearted or hackathon post).\n"
    "- theme: cyber_neon (energetic), midnight_nebula (calm, deep), sunset_ember (warm, "
    "personal), emerald_matrix (hacker, backend), monochrome_glass (clean, professional), "
    "sakura_vapor (soft, playful).\n"
    "- format: landscape for X and Bluesky, square for LinkedIn and Threads and Reddit, "
    "portrait or story only for Instagram-style sharing.\n"
    "- mascot: byte (general), patch (bugs and fixes), shield (checks, security, reliability), "
    "stack (architecture and stack). animation: idle, wave, jump, backflip, celebrate, dance, "
    "thinking or warning, matching the feeling of the post.\n"
    "- why: ONE short sentence on why this look fits this post.\n"
    "Write the text:\n"
    "- title: the project or the one thing built, at most 36 characters.\n"
    "- tagline: at most 8 words, a human hook that states the main point. No numbers.\n"
    "- bullets: exactly 3 lines, at most 70 characters each. Concrete and specific, naming "
    "real things (functions, files, behaviours) taken ONLY from the checked claims. Not "
    "generic ('improved performance'), no stat counts.\n"
    "- badge: at most 28 characters, uppercase, a true label for this post such as "
    "'SHIPPED: OFFLINE SYNC'. Never claim awards, trends or version numbers that aren't given.\n"
    "- speech_bubble: at most 60 characters, what the mascot says, in the developer's voice. A reaction or a joke, never a new fact or a confession.\n"
    "- tags: 4 lowercase topic or technology words that appear in the claims.\n"
    "- metrics: 1 to 3 stat names that are actually meaningful for this story (skip zero or "
    "dull ones), each with a short human label of at most 18 characters, like 'Days of work' "
    "or 'Lines added'. Do not output values.\n"
    "- caption: an Instagram caption of at most 500 characters in the post's voice, a hook "
    "line, 2 or 3 short lines, then 6 to 8 hashtags. Add no facts that aren't in the claims.\n"
    "Never invent facts, numbers, results, awards or users."
)


def _numbers(text: str) -> set[str]:
    return set(re.findall(r"\d[\d,.]*", text))


def _stat_values(request: CardDesignRequest) -> dict[str, int]:
    stats = request.stats
    values = {
        "commits": stats.commits,
        "prs": stats.prs,
        "active_days": stats.active_days,
        "additions": stats.additions,
        "deletions": stats.deletions,
        "files_changed": stats.files_changed,
    }
    return {k: v for k, v in values.items() if v}  # drop None and zero


def _pick(value: object, allowed: list[str], default: str) -> str:
    return value if isinstance(value, str) and value in allowed else default


def _prompt(request: CardDesignRequest, checked: list[str], stats: dict[str, int]) -> str:
    return "\n".join(
        [
            f"Project: {request.repo_name or 'my project'}",
            f"Platform: {request.platform}",
            f"Post:\n{request.post}",
            "",
            "Checked claims (the only facts the card may use):",
            *[f"- {c}" for c in checked],
            "",
            "Stats you may choose metrics from: " + (", ".join(f"{k}={v}" for k, v in stats.items()) or "none"),
        ]
    )


def _mock_design(request: CardDesignRequest, checked: list[str], stats: dict[str, int]) -> dict:
    name = (request.repo_name or "My project").split("/")[-1].replace("-", " ").replace("_", " ").title()
    return {
        "template": "diary" if request.story in ("learned", "problem_solved") else "spotlight",
        "theme": "midnight_nebula",
        "format": "landscape" if request.platform in ("x", "bluesky") else "square",
        "mascot": "patch" if request.story == "problem_solved" else "byte",
        "animation": "thinking" if request.story == "problem_solved" else "celebrate",
        "why": "A calm technical look suits a post about one concrete change.",
        "title": name[:36],
        "tagline": "One change, explained properly",
        "bullets": [c[:70] for c in checked[:3]],
        "tags": ["buildinpublic"],
        "badge": "SHIPPED THIS WEEK",
        "speech_bubble": "Small fix, big relief.",
        "metrics": [{"name": n, "label": n.replace("_", " ").title()} for n in list(stats)[:3]],
        "caption": request.post[:300] + "\n\n#buildinpublic #devlog",
    }


async def design_card(client: SarvamClient, request: CardDesignRequest) -> CardDesign:
    checked = [c.text for c in request.claims if c.status in ("verified", "user_stated") and not c.metric]
    stats = _stat_values(request)
    content = await client.chat(
        [
            {"role": "system", "content": DESIGN_SYSTEM},
            {"role": "user", "content": _prompt(request, checked, stats)},
        ],
        max_tokens=1100,
        json_schema=DESIGN_SCHEMA,
        mock_reply=json.dumps(_mock_design(request, checked, stats)),
    )
    data = parse_json(content)

    # A bullet may not carry a number that the post and checked claims don't contain.
    allowed = _numbers(request.post) | {n for c in checked for n in _numbers(c)}
    bullets = [str(b).strip()[:80] for b in data.get("bullets") or [] if str(b).strip()]
    bullets = [b for b in bullets if _numbers(b) <= allowed] or [c[:80] for c in checked]

    metrics: list[CardMetric] = []
    for m in data.get("metrics") or []:
        name = m.get("name") if isinstance(m, dict) else None
        if name in stats and name not in [x.name for x in metrics]:
            metrics.append(CardMetric(name=name, value=str(stats[name]), label=str(m.get("label", "")).strip()[:20] or name))

    tags: list[str] = []
    for tag in data.get("tags") or []:
        tag = re.sub(r"[^a-z0-9+.-]", "", str(tag).lower().lstrip("#"))
        if tag and tag not in tags:
            tags.append(tag)

    tagline = str(data.get("tagline", "")).strip()
    return CardDesign(
        template=_pick(data.get("template"), TEMPLATES, "spotlight"),
        theme=_pick(data.get("theme"), THEMES, "midnight_nebula"),
        format=_pick(data.get("format"), FORMATS, "square"),
        mascot=_pick(data.get("mascot"), MASCOTS, "byte"),
        animation=_pick(data.get("animation"), ANIMATIONS, "celebrate"),
        why=str(data.get("why", "")).strip()[:200],
        title=str(data.get("title", "")).strip()[:40] or (request.repo_name or "My project").split("/")[-1],
        tagline="" if re.search(r"\d", tagline) else tagline[:70],
        bullets=bullets[:3],
        tags=tags[:4],
        badge=str(data.get("badge", "")).strip().upper()[:30],
        speech_bubble=str(data.get("speech_bubble", "")).strip()[:70],
        metrics=metrics[:3],
        caption=str(data.get("caption", "")).strip()[:900],
    )
