"""Privacy-friendly usage counts: no cookies, no raw IPs (visitors are hashed per day, in memory)."""

import hashlib
import json
from collections import Counter
from datetime import datetime, timezone

BOT_WORDS = ("bot", "crawl", "spider", "probe", "health", "monitor", "curl", "python-requests")


class Analytics:
    def __init__(self) -> None:
        self.started = datetime.now(timezone.utc).isoformat(timespec="seconds")
        self.days: dict[str, dict] = {}

    def _day(self) -> dict:
        today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
        return self.days.setdefault(today, {"visits": 0, "visitors": set(), "events": Counter(), "referrers": Counter()})

    def visit(self, ip: str, user_agent: str, referrer: str) -> None:
        if any(w in user_agent.lower() for w in BOT_WORDS):
            return
        day = self._day()
        visitor = hashlib.sha256(f"{datetime.now(timezone.utc):%Y-%m-%d}:{ip}".encode()).hexdigest()[:12]
        day["visits"] += 1
        day["visitors"].add(visitor)
        host = referrer.split("/")[2] if referrer.count("/") >= 2 else "direct"
        day["referrers"][host] += 1
        print(json.dumps({"analytics": "visit", "visitor": visitor, "referrer": host}), flush=True)

    def event(self, name: str) -> None:
        self._day()["events"][name] += 1
        print(json.dumps({"analytics": "event", "name": name}), flush=True)

    def summary(self) -> dict:
        return {
            "since": self.started,
            "days": {
                d: {
                    "visits": v["visits"],
                    "unique_visitors": len(v["visitors"]),
                    "events": dict(v["events"]),
                    "referrers": dict(v["referrers"]),
                }
                for d, v in sorted(self.days.items())
            },
        }
