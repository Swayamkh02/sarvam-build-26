"""Deterministic fixtures used when MOCK_MODE=true.

Same input always gives the same output, so judges can run the app
without an API key or hitting rate limits.
"""

MOCK_CHAT_REPLIES: dict[str, str] = {
    "Say hello in Hindi and English in one short sentence.": (
        "नमस्ते! Hello! (mock reply)"
    ),
}

DEFAULT_MOCK_CHAT_REPLY = "This is a deterministic mock reply (MOCK_MODE=true)."


def mock_chat_reply(prompt: str) -> str:
    return MOCK_CHAT_REPLIES.get(prompt, DEFAULT_MOCK_CHAT_REPLY)
