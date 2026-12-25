from typing import Literal

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from app.config import load_settings
from app.services.sarvam_client import SarvamClient, SarvamError

SMOKE_PROMPT = "Say hello in Hindi and English in one short sentence."

settings = load_settings()
client = SarvamClient(settings)
app = FastAPI(title="Sarvam Hackathon 2026")


class SmokeTestResponse(BaseModel):
    mode: Literal["mock", "live"]
    model: str
    reply: str


@app.exception_handler(SarvamError)
async def sarvam_error_handler(_: Request, exc: SarvamError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={"detail": exc.message, "code": exc.code},
    )


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/smoke-test", response_model=SmokeTestResponse)
async def smoke_test() -> SmokeTestResponse:
    reply = await client.chat([{"role": "user", "content": SMOKE_PROMPT}])
    return SmokeTestResponse(
        mode="mock" if settings.mock_mode else "live",
        model=settings.chat_model,
        reply=reply,
    )
