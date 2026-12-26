"""Pydantic request/response models for the /api routes."""

from typing import Literal

from pydantic import BaseModel, Field

Platform = Literal["linkedin", "x"]
Story = Literal[
    "todays_progress",
    "feature_built",
    "problem_solved",
    "learned",
    "hackathon_update",
    "milestone",
]
ClaimType = Literal["metric", "feature", "fix", "tech", "other"]
ClaimStatus = Literal["verified", "partial", "contradicted", "unsupported", "user_stated"]
MetricName = Literal["commits", "prs", "additions", "deletions", "active_days", "files_changed"]


class Fact(BaseModel):
    id: str
    kind: Literal["commit", "pr", "user"]
    text: str
    url: str | None = None
    date: str | None = None
    ref: str | None = None  # short sha or "#12"


class Stats(BaseModel):
    commits: int = 0
    prs: int = 0
    additions: int | None = None
    deletions: int | None = None
    active_days: int = 0
    files_changed: int | None = None
    languages: list[str] = []


class RepoInfo(BaseModel):
    name: str
    description: str | None = None
    url: str


class IngestRequest(BaseModel):
    repo: str = Field(min_length=3, max_length=200)
    days: int = Field(default=7, ge=1, le=90)


class IngestResponse(BaseModel):
    repo: RepoInfo
    facts: list[Fact]
    stats: Stats


class MetricClaim(BaseModel):
    name: MetricName
    value: float


class Claim(BaseModel):
    id: str
    text: str
    type: ClaimType
    fact_ids: list[str] = []
    metric: MetricClaim | None = None
    status: ClaimStatus | None = None
    confidence: float | None = None
    detail: str | None = None


class GenerateRequest(BaseModel):
    facts: list[Fact]
    stats: Stats
    story: Story
    platform: Platform
    tone: str | None = Field(default=None, max_length=60)
    user_context: str | None = Field(default=None, max_length=1000)
    repo_name: str | None = Field(default=None, max_length=200)


class CardContent(BaseModel):
    """Text for the social card, written alongside the post. Highlights only come from verified claims."""

    title: str
    tagline: str
    highlights: list[str]
    tags: list[str]


class GenerateResponse(BaseModel):
    post: str
    claims: list[Claim]
    facts: list[Fact]  # request facts plus the user_context fact, if any
    card: CardContent


class VerifyRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    facts: list[Fact]
    stats: Stats


class VerifyResponse(BaseModel):
    claims: list[Claim]


class TransformRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    action: Literal["shorten", "expand", "tone"]
    tone: str | None = Field(default=None, max_length=60)


class TextResponse(BaseModel):
    text: str


class TranscribeResponse(BaseModel):
    transcript: str
    language_code: str | None = None


class TranslateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=4000)
    target_language_code: str = Field(min_length=2, max_length=10)  # e.g. "hi-IN"
    mode: Literal["modern-colloquial", "code-mixed"] = "modern-colloquial"


class TranslateResponse(BaseModel):
    text: str
    numbers_preserved: bool  # every number in the source appears in the translation


class NarrateRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2500)
    language_code: str = Field(min_length=2, max_length=10)


class NarrateResponse(BaseModel):
    audio_base64: str
    mime: str


class LanguageOption(BaseModel):
    code: str
    name: str


class ConfigResponse(BaseModel):
    mock_mode: bool
    languages: list[LanguageOption]
    platforms: list[Platform]
    stories: list[dict[str, str]]
