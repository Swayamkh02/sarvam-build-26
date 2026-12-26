"""Shared API error type. Every error response is `{"detail": str, "code": str|null}`."""


class ApiError(Exception):
    """A failure we want to return to the client. `status_code` is the HTTP status."""

    def __init__(self, message: str, status_code: int = 502, code: str | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
