"""Thread-safe in-memory sliding-window rate limiter."""

from __future__ import annotations

import threading
import time
from collections import deque

from app.services.errors import RateLimitExceededError


class SlidingWindowRateLimiter:
    """Enforces a maximum number of requests per rolling 60-second window per key."""

    def __init__(self, limit_per_minute: int = 30, window_seconds: float = 60.0) -> None:
        self._limit = limit_per_minute
        self._window = window_seconds
        self._lock = threading.Lock()
        self._buckets: dict[str, deque[float]] = {}

    def check(self, key: str) -> None:
        """Record a request for `key` or raise RateLimitExceededError."""
        now = time.monotonic()
        cutoff = now - self._window
        with self._lock:
            bucket = self._buckets.setdefault(key, deque())
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= self._limit:
                retry_after = max(1, int(self._window - (now - bucket[0])) + 1)
                raise RateLimitExceededError(retry_after_seconds=retry_after)
            bucket.append(now)

    def reset(self) -> None:
        """Reset all rate-limit buckets (used in tests)."""
        with self._lock:
            self._buckets.clear()
