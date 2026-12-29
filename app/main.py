from pathlib import Path
from typing import Literal

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from app.config import SERVICES, load_settings
from app.errors import ApiError
from app.languages import LANGUAGES
from app.ratelimit import UsageLimiter
from app.schemas import (
    CardDesign,
    CardDesignRequest,
    ConfigResponse,
    GenerateRequest,
    GenerateResponse,
    IngestRequest,
    IngestResponse,
    LanguageOption,
    NarrateRequest,
    NarrateResponse,
    TextResponse,
    TranscribeResponse,
    TransformRequest,
    TranslateRequest,
    TranslateResponse,
    VerifyRequest,
    VerifyResponse,
)
from app.services.cards import design_card
from app.services.claims import verify_text
from app.services.drops import STORIES, generate_drop, transform_text
from app.services.github_service import ingest_repo
from app.services.localize import narrate_text, transcribe_voice, translate_post
from app.services.sarvam_client import SarvamClient

SMOKE_PROMPT = "Say hello in Hindi and English in one short sentence."

settings = load_settings()
client = SarvamClient(settings)
app = FastAPI(title="DevDrop")


class SmokeTestResponse(BaseModel):
    mode: Literal["mock", "live"]
    model: str
    reply: str


limiter = UsageLimiter(settings.limit_per_ip_per_hour, settings.limit_per_day)


@app.middleware("http")
async def limit_usage(request: Request, call_next):
    # Only the API calls that can spend credits count; the page and /health are free.
    if request.method == "POST" and request.url.path.startswith("/api/"):
        forwarded = request.headers.get("x-forwarded-for", "")
        ip = forwarded.split(",")[0].strip() or (request.client.host if request.client else "unknown")
        message = limiter.check(ip)
        if message:
            return JSONResponse({"detail": message, "code": "rate_limited"}, status_code=429)
    return await call_next(request)


@app.exception_handler(ApiError)
async def api_error_handler(_: Request, exc: ApiError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message, "code": exc.code},
    )


@app.exception_handler(RequestValidationError)
async def validation_error_handler(_: Request, exc: RequestValidationError) -> JSONResponse:
    first = exc.errors()[0]
    where = ".".join(str(p) for p in first["loc"] if p != "body")
    return JSONResponse(
        status_code=422,
        content={"detail": f"{where}: {first['msg']}", "code": "invalid_request"},
    )


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/config", response_model=ConfigResponse)
async def get_config() -> ConfigResponse:
    return ConfigResponse(
        mock_mode=any(settings.is_mock(s) for s in SERVICES),
        live_services=[s for s in SERVICES if not settings.is_mock(s)],
        languages=[LanguageOption(code=c, name=n) for c, n in LANGUAGES],
        platforms=["linkedin", "x", "threads", "bluesky", "reddit"],
        stories=[{"id": k, "label": v} for k, v in STORIES.items()],
    )


@app.post("/api/ingest", response_model=IngestResponse)
async def ingest(request: IngestRequest) -> IngestResponse:
    return await ingest_repo(settings, request.repo, request.days)


@app.post("/api/drops/generate", response_model=GenerateResponse)
async def generate(request: GenerateRequest) -> GenerateResponse:
    return await generate_drop(client, request)


@app.post("/api/claims/verify", response_model=VerifyResponse)
async def verify(request: VerifyRequest) -> VerifyResponse:
    return VerifyResponse(
        claims=await verify_text(client, request.text, request.facts, request.stats)
    )


@app.post("/api/drops/transform", response_model=TextResponse)
async def transform(request: TransformRequest) -> TextResponse:
    return await transform_text(client, request)


@app.post("/api/cards/design", response_model=CardDesign)
async def card_design(request: CardDesignRequest) -> CardDesign:
    return await design_card(client, request)


@app.post("/api/voice-notes", response_model=TranscribeResponse)
async def transcribe(request: Request) -> TranscribeResponse:
    """Body is the raw audio recording; its Content-Type names the format."""
    return await transcribe_voice(
        client, await request.body(), request.headers.get("content-type", "")
    )


@app.post("/api/translate", response_model=TranslateResponse)
async def translate(request: TranslateRequest) -> TranslateResponse:
    return await translate_post(client, request)


@app.post("/api/narrate", response_model=NarrateResponse)
async def narrate(request: NarrateRequest) -> NarrateResponse:
    return await narrate_text(client, request)


@app.get("/api/smoke-test", response_model=SmokeTestResponse)
async def smoke_test() -> SmokeTestResponse:
    reply = await client.chat([{"role": "user", "content": SMOKE_PROMPT}])
    return SmokeTestResponse(
        mode="mock" if settings.is_mock("chat") else "live",
        model=settings.chat_model,
        reply=reply,
    )


# Serve the built frontend (one service, one link). Mounted last so /api routes win.
FRONTEND_DIST = Path(__file__).resolve().parent.parent / "frontend" / "dist"
if FRONTEND_DIST.is_dir():
    app.mount("/", StaticFiles(directory=FRONTEND_DIST, html=True), name="frontend")
