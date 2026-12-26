"""Deterministic fixtures used when MOCK_MODE=true.

Same input always gives the same output, so judges can run the app
without an API key or hitting rate limits. Everything here is labelled
sample data: the repo "demo/pixel-notes" does not exist.
"""

import base64
import io
import math
import re
import struct
import wave

from app.schemas import Fact, IngestResponse, RepoInfo, Stats

MOCK_CHAT_REPLIES: dict[str, str] = {
    "Say hello in Hindi and English in one short sentence.": (
        "नमस्ते! Hello! (mock reply)"
    ),
}

DEFAULT_MOCK_CHAT_REPLY = "This is a deterministic mock reply (MOCK_MODE=true)."


def mock_chat_reply(prompt: str) -> str:
    return MOCK_CHAT_REPLIES.get(prompt, DEFAULT_MOCK_CHAT_REPLY)


# --- Sample repo (ingest) ---------------------------------------------------

_BASE_URL = "https://github.com/demo/pixel-notes"

MOCK_INGEST = IngestResponse(
    repo=RepoInfo(
        name="demo/pixel-notes",
        description="Sample repo: a tiny offline-first notes app (mock data).",
        url=_BASE_URL,
    ),
    facts=[
        Fact(id="F1", kind="commit", ref="a1b2c3d", date="2026-12-26T09:12:00Z",
             text="Add offline sync queue for notes", url=f"{_BASE_URL}/commit/a1b2c3d"),
        Fact(id="F2", kind="commit", ref="b2c3d4e", date="2026-12-26T07:40:00Z",
             text="Fix crash when saving a note with an empty title", url=f"{_BASE_URL}/commit/b2c3d4e"),
        Fact(id="F3", kind="commit", ref="c3d4e5f", date="2026-12-25T18:05:00Z",
             text="Add dark mode toggle with system preference detection", url=f"{_BASE_URL}/commit/c3d4e5f"),
        Fact(id="F4", kind="commit", ref="d4e5f6a", date="2026-12-25T11:30:00Z",
             text="Switch search to SQLite FTS5 for faster lookups", url=f"{_BASE_URL}/commit/d4e5f6a"),
        Fact(id="F5", kind="commit", ref="e5f6a7b", date="2026-12-24T16:20:00Z",
             text="Add export to Markdown", url=f"{_BASE_URL}/commit/e5f6a7b"),
        Fact(id="F6", kind="commit", ref="f6a7b8c", date="2026-12-24T10:00:00Z",
             text="Refactor storage layer into repository classes", url=f"{_BASE_URL}/commit/f6a7b8c"),
        Fact(id="F7", kind="commit", ref="a7b8c9d", date="2026-12-23T14:45:00Z",
             text="Add GitHub Actions CI that runs tests on every push", url=f"{_BASE_URL}/commit/a7b8c9d"),
        Fact(id="F8", kind="pr", ref="#12", date="2026-12-26T09:30:00Z",
             text="Offline sync queue: queues edits while offline and replays them on reconnect.",
             url=f"{_BASE_URL}/pull/12"),
        Fact(id="F9", kind="pr", ref="#14", date="2026-12-26T08:00:00Z",
             text="Fix empty title crash: notes with an empty title no longer crash the editor.",
             url=f"{_BASE_URL}/pull/14"),
    ],
    stats=Stats(
        commits=7,
        prs=2,
        additions=642,
        deletions=187,
        active_days=4,
        files_changed=23,
        languages=["Python", "TypeScript"],
    ),
)

# --- Generated posts (note "14 commits": the stats say 7, so it is contradicted) --

MOCK_POST_LINKEDIN = {
    "post": (
        "This week on Pixel Notes: I shipped an offline sync queue, so edits made without "
        "a connection replay as soon as you reconnect. I also fixed a crash when saving a "
        "note with an empty title and moved search to SQLite FTS5.\n\n"
        "14 commits over 4 days, and CI now runs on every push. Small steps, steady progress.\n\n"
        "#buildinpublic"
    ),
    "claims": [
        {"id": "C1", "text": "Offline sync queue replays edits on reconnect", "type": "feature",
         "fact_ids": ["F1", "F8"], "metric_name": "none", "metric_value": 0},
        {"id": "C2", "text": "Fixed a crash when saving a note with an empty title", "type": "fix",
         "fact_ids": ["F2", "F9"], "metric_name": "none", "metric_value": 0},
        {"id": "C3", "text": "Moved search to SQLite FTS5", "type": "tech",
         "fact_ids": ["F4"], "metric_name": "none", "metric_value": 0},
        {"id": "C4", "text": "14 commits", "type": "metric",
         "fact_ids": [], "metric_name": "commits", "metric_value": 14},
        {"id": "C5", "text": "4 active days", "type": "metric",
         "fact_ids": [], "metric_name": "active_days", "metric_value": 4},
        {"id": "C6", "text": "CI runs on every push", "type": "tech",
         "fact_ids": ["F7"], "metric_name": "none", "metric_value": 0},
    ],
    "card": {
        "title": "Pixel Notes",
        "tagline": "Notes that work offline",
        "highlights": [
            {"text": "Offline sync queue replays edits", "claim_id": "C1"},
            {"text": "Fixed the empty-title crash", "claim_id": "C2"},
            {"text": "Search moved to SQLite FTS5", "claim_id": "C3"},
        ],
        "tags": ["sqlite", "offline", "buildinpublic"],
    },
}

MOCK_POST_X = {
    "post": (
        "Pixel Notes update: offline sync queue shipped, empty-title crash fixed, "
        "search now on SQLite FTS5. 7 commits in 4 days. #buildinpublic"
    ),
    "claims": [
        {"id": "C1", "text": "Offline sync queue shipped", "type": "feature",
         "fact_ids": ["F1", "F8"], "metric_name": "none", "metric_value": 0},
        {"id": "C2", "text": "Empty-title crash fixed", "type": "fix",
         "fact_ids": ["F2", "F9"], "metric_name": "none", "metric_value": 0},
        {"id": "C3", "text": "Search now on SQLite FTS5", "type": "tech",
         "fact_ids": ["F4"], "metric_name": "none", "metric_value": 0},
        {"id": "C4", "text": "7 commits", "type": "metric",
         "fact_ids": [], "metric_name": "commits", "metric_value": 7},
        {"id": "C5", "text": "4 active days", "type": "metric",
         "fact_ids": [], "metric_name": "active_days", "metric_value": 4},
    ],
    "card": {
        "title": "Pixel Notes",
        "tagline": "Notes that work offline",
        "highlights": [
            {"text": "Offline sync queue shipped", "claim_id": "C1"},
            {"text": "Empty-title crash fixed", "claim_id": "C2"},
            {"text": "Search now on SQLite FTS5", "claim_id": "C3"},
        ],
        "tags": ["sqlite", "offline", "buildinpublic"],
    },
}


# --- Claim extraction from edited text -------------------------------------

_METRIC_PATTERNS: list[tuple[str, re.Pattern[str]]] = [
    ("commits", re.compile(r"(\d[\d,]*)\s+commits?", re.I)),
    ("prs", re.compile(r"(\d[\d,]*)\s+(?:merged\s+)?(?:pull requests?|PRs?)\b", re.I)),
    ("active_days", re.compile(r"(\d[\d,]*)\s+(?:active\s+)?days?\b", re.I)),
    ("additions", re.compile(r"(\d[\d,]*)\s+(?:lines?\s+)?(?:added|additions)", re.I)),
    ("deletions", re.compile(r"(\d[\d,]*)\s+(?:lines?\s+)?(?:removed|deleted|deletions)", re.I)),
]


def mock_extract_claims(text: str) -> dict:
    """Heuristic stand-in for the chat model: one claim per sentence, metrics by regex."""
    claims: list[dict] = []
    for sentence in re.split(r"(?<=[.!?])\s+|\n+", text):
        sentence = sentence.strip()
        if len(sentence) < 12 or all(w.startswith("#") for w in sentence.split()):
            continue
        metric_name, metric_value = "none", 0.0
        for name, pattern in _METRIC_PATTERNS:
            match = pattern.search(sentence)
            if match:
                metric_name, metric_value = name, float(match.group(1).replace(",", ""))
                break
        claims.append(
            {
                "id": f"C{len(claims) + 1}",
                "text": sentence.rstrip(".!?"),
                "type": "metric" if metric_name != "none" else "other",
                "metric_name": metric_name,
                "metric_value": metric_value,
            }
        )
    return {"claims": claims}


# --- Prism stand-in --------------------------------------------------------

_STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "into", "have", "has", "was",
    "were", "are", "its", "our", "your", "you", "not", "but", "all", "any", "can",
    "now", "also", "when", "while", "then", "than", "them", "they", "will", "just",
}


def keywords(text: str) -> set[str]:
    return {w for w in re.findall(r"[a-z0-9]+", text.lower()) if len(w) > 2 and w not in _STOPWORDS}


def mock_decisions(state: str, questions: dict[str, str]) -> dict[str, float]:
    """Keyword overlap between each claim and the evidence, mapped to a fake probability."""
    evidence = keywords(state)
    result: dict[str, float] = {}
    for qid, instructions in questions.items():
        claim = keywords(instructions.split("Claim:", 1)[-1])
        overlap = len(claim & evidence) / len(claim) if claim else 0.0
        result[qid] = 0.95 if overlap >= 0.5 else 0.7 if overlap >= 0.25 else 0.2
    return result


# --- Transform -------------------------------------------------------------

def mock_transform(action: str, text: str, tone: str | None) -> str:
    if action == "shorten":
        sentences = re.split(r"(?<=[.!?])\s+", text.strip())
        return " ".join(sentences[: max(1, len(sentences) // 2)])
    if action == "expand":
        return f"{text.strip()}\n\nMore soon. Follow along if you like building in public."
    return f"({tone or 'casual'} tone, mock) {text.strip()}"


# --- Voice, translate, narrate ---------------------------------------------

MOCK_TRANSCRIPT = (
    "I spent most of the weekend making notes work offline. The hardest part was "
    "replaying edits in the right order after reconnecting."
)


def mock_translate(text: str, language_code: str) -> str:
    return f"[mock {language_code}] {text}"


def mock_tts_audio() -> tuple[str, str]:
    """A short soft beep as base64 WAV, so the audio player has something to play."""
    rate = 16000
    buffer = io.BytesIO()
    with wave.open(buffer, "wb") as wav:
        wav.setnchannels(1)
        wav.setsampwidth(2)
        wav.setframerate(rate)
        wav.writeframes(
            b"".join(
                struct.pack("<h", int(6000 * math.sin(2 * math.pi * 440 * i / rate)))
                for i in range(rate // 2)
            )
        )
    return base64.b64encode(buffer.getvalue()).decode(), "audio/wav"
