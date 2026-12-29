"""Protects Sarvam credits on a public link: a per-IP hourly cap and a global daily cap.

In-memory, so it assumes a single instance (set the platform's max scale to 1).
"""

import time
from collections import defaultdict, deque
from datetime import datetime, timezone

HOUR = 3600


class UsageLimiter:
    def __init__(self, per_ip_per_hour: int, per_day: int) -> None:
        self.per_ip_per_hour = per_ip_per_hour
        self.per_day = per_day
        self._ip_hits: dict[str, deque[float]] = defaultdict(deque)
        self._day = ""
        self._day_count = 0

    def check(self, ip: str) -> str | None:
        """Count one request. Returns a message when it must be refused, else None."""
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        if today != self._day:
            self._day, self._day_count = today, 0
        if self.per_day and self._day_count >= self.per_day:
            return "DevDrop's daily demo budget is used up. Try again tomorrow."

        now = time.monotonic()
        hits = self._ip_hits[ip]
        while hits and now - hits[0] > HOUR:
            hits.popleft()
        if self.per_ip_per_hour and len(hits) >= self.per_ip_per_hour:
            return "You've hit the hourly limit for this demo. Try again in a while."

        hits.append(now)
        self._day_count += 1
        return None
