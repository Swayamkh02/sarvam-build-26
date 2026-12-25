"""CLI runner: python -m app.cli "your prompt" """

import asyncio
import sys

from app.config import load_settings
from app.services.sarvam_client import SarvamClient, SarvamError


async def run(prompt: str) -> int:
    client = SarvamClient(load_settings())
    try:
        print(await client.chat([{"role": "user", "content": prompt}]))
    except SarvamError as exc:
        print(f"Error: {exc.message}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    text = " ".join(sys.argv[1:]) or "Say hello in Hindi and English in one short sentence."
    raise SystemExit(asyncio.run(run(text)))
