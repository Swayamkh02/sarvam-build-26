"""Claim extraction and verification: the core of DevDrop's "every claim is checked" promise.

- Metric claims (numbers) are checked by code against the computed stats.
- Other claims go to Sarvam Prism with the cited commits/PRs as evidence.
- A claim backed only by the user's own voice note is `user_stated`; a claim
  with no evidence is `unsupported`.
"""

import asyncio
import json
from typing import Any

from app.errors import ApiError
from app.schemas import Claim, ClaimStatus, Fact, MetricClaim, Stats
from app.services.mock_fixtures import keywords, mock_extract_claims
from app.services.sarvam_client import SarvamClient

VERIFIED_AT = 0.9  # Prism probability thresholds (from the plan)
PARTIAL_AT = 0.5
MAX_MATCHED_FACTS = 3
MAX_EVIDENCE = 20  # facts handed to Prism when a claim names no specific evidence

CLAIM_TYPES = ["metric", "feature", "fix", "tech", "other"]
METRIC_NAMES = ["commits", "prs", "additions", "deletions", "active_days", "files_changed"]

# Fields shared by claims in both the generation and extraction JSON schemas.
CLAIM_PROPERTIES: dict[str, Any] = {
    "id": {"type": "string"},
    "text": {"type": "string"},
    "type": {"type": "string", "enum": CLAIM_TYPES},
    "metric_name": {"type": "string", "enum": [*METRIC_NAMES, "none"]},
    "metric_value": {"type": "number"},
}

EXTRACT_SCHEMA = {
    "type": "object",
    "properties": {
        "claims": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": CLAIM_PROPERTIES,
                "required": list(CLAIM_PROPERTIES),
                "additionalProperties": False,
            },
        }
    },
    "required": ["claims"],
    "additionalProperties": False,
}

EXTRACT_SYSTEM = (
    "You extract the factual claims from a developer's social post. A claim is a "
    "specific statement that could be true or false: something shipped, fixed, built, "
    "learned, or a number. Skip opinions, feelings, questions, calls to action, greetings and hashtags. Each claim's `text` is "
    "a short, self-contained statement. If a claim states a count that matches one of "
    f"these stats, set metric_name to it ({', '.join(METRIC_NAMES)}) and metric_value to "
    "the number; otherwise metric_name is \"none\" and metric_value is 0. Use type "
    "\"metric\" only for such counts. Reply with JSON only."
)


def parse_json(content: str) -> dict[str, Any]:
    try:
        data = json.loads(content)
    except json.JSONDecodeError as exc:
        raise ApiError("Sarvam returned malformed JSON.", 502, "bad_model_output") from exc
    if not isinstance(data, dict):
        raise ApiError("Sarvam returned an unexpected JSON shape.", 502, "bad_model_output")
    return data


def parse_claims(raw: list[dict[str, Any]]) -> list[Claim]:
    claims: list[Claim] = []
    for item in raw:
        try:
            name = item.get("metric_name", "none")
            claims.append(
                Claim(
                    id=str(item["id"]),
                    text=str(item["text"]).strip(),
                    type=item["type"],
                    fact_ids=[str(i) for i in item.get("fact_ids", [])],
                    metric=(
                        MetricClaim(name=name, value=float(item["metric_value"]))
                        if name != "none"
                        else None
                    ),
                )
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise ApiError("Sarvam returned an invalid claim.", 502, "bad_model_output") from exc
    return claims


async def extract_claims(client: SarvamClient, text: str) -> list[Claim]:
    messages = [
        {"role": "system", "content": EXTRACT_SYSTEM},
        {"role": "user", "content": text},
    ]
    data: dict[str, Any] = {}
    # The model sometimes runs on whitespace until max_tokens, truncating the JSON: retry once.
    for attempt in range(2):
        content = await client.chat(
            messages,
            max_tokens=800,
            json_schema=EXTRACT_SCHEMA,
            mock_reply=json.dumps(mock_extract_claims(text)),
        )
        try:
            data = parse_json(content)
            break
        except ApiError:
            if attempt == 1:
                raise
    claims = parse_claims(data.get("claims", []))
    for n, claim in enumerate(claims, 1):  # model-chosen ids are unreliable
        claim.id = f"C{n}"
    return claims


def match_facts(claim_text: str, facts: list[Fact]) -> list[str]:
    """Rank facts by keyword overlap with the claim; return the best few ids."""
    wanted = keywords(claim_text)
    scored = [(len(wanted & keywords(f.text)), f.id) for f in facts]
    scored.sort(key=lambda s: -s[0])
    return [fid for score, fid in scored[:MAX_MATCHED_FACTS] if score > 0]


async def verify_text(
    client: SarvamClient, text: str, facts: list[Fact], stats: Stats
) -> list[Claim]:
    """Re-verify free text (e.g. after an edit): extract claims, then check each against all the evidence.

    Wording changes after an edit, so evidence is not guessed by keyword; Prism sees the commits and PRs.
    A claim the code can't back, but that matches the developer's own words, is `user_stated`.
    """
    claims = await extract_claims(client, text)
    claims = await verify_claims(client, claims, facts, stats)
    user_facts = [f for f in facts if f.kind == "user"]
    for claim in claims:
        if claim.status in ("unsupported", "partial") and not claim.metric and match_facts(claim.text, user_facts):
            claim.status, claim.detail = "user_stated", "Stated by you; not checkable against code."
    return claims


async def verify_claims(
    client: SarvamClient, claims: list[Claim], facts: list[Fact], stats: Stats
) -> list[Claim]:
    by_id = {f.id: f for f in facts}
    all_code = [f.id for f in facts if f.kind != "user"][:MAX_EVIDENCE]
    needs_prism: list[tuple[Claim, list[Fact]]] = []

    for claim in claims:
        claim.fact_ids = [i for i in claim.fact_ids if i in by_id]
        if not claim.fact_ids and not claim.metric:
            claim.fact_ids = all_code  # the model named no evidence: let Prism judge against everything
        if claim.metric:
            _check_metric(claim, stats)
            continue
        evidence = [by_id[i] for i in claim.fact_ids]
        code_evidence = [f for f in evidence if f.kind != "user"]
        if code_evidence:
            needs_prism.append((claim, code_evidence))
        elif evidence:
            claim.status, claim.detail = "user_stated", "Stated by you; not checkable against code."
        else:
            claim.status, claim.detail = "unsupported", "No commit or PR supports this."

    probabilities = await asyncio.gather(*(_ask_prism(client, c, ev) for c, ev in needs_prism))
    for (claim, _), p in zip(needs_prism, probabilities):
        claim.confidence = round(p, 3)
        claim.status = _status_from_probability(p)
    return claims


def _check_metric(claim: Claim, stats: Stats) -> None:
    assert claim.metric
    actual = getattr(stats, claim.metric.name)
    if actual is None:
        claim.status, claim.detail = "unsupported", "This number is not available for the repo."
    elif abs(claim.metric.value - actual) < 0.5:
        claim.status, claim.detail = "verified", f"Actual {claim.metric.name}: {actual}."
    else:
        claim.status = "contradicted"
        claim.detail = f"Claimed {claim.metric.value:g}, actual {claim.metric.name}: {actual}."


async def _ask_prism(client: SarvamClient, claim: Claim, evidence: list[Fact]) -> float:
    state = "\n".join(f"- {f.text}" for f in evidence)
    answers = await client.decide_yes_no(
        state, {"claim": f"Does the evidence support the claim? Claim: {claim.text}"}
    )
    return answers["claim"]


def _status_from_probability(p: float) -> ClaimStatus:
    if p >= VERIFIED_AT:
        return "verified"
    if p >= PARTIAL_AT:
        return "partial"
    return "unsupported"
