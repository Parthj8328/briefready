from collections import deque
from threading import Lock
import time

from fastapi import HTTPException, status


class InMemoryRateLimiter:
    """Simple per-IP sliding-window rate limiter held in memory."""

    def __init__(self, max_requests: int, window_seconds: int) -> None:
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: dict[str, deque[float]] = {}
        self._lock = Lock()

    def check(self, client_ip: str) -> None:
        now = time.monotonic()
        cutoff = now - self.window_seconds

        with self._lock:
            timestamps = self._requests.setdefault(client_ip, deque())
            while timestamps and timestamps[0] <= cutoff:
                timestamps.popleft()

            if len(timestamps) >= self.max_requests:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a minute and try again.",
                )

            timestamps.append(now)

    def reset(self) -> None:
        with self._lock:
            self._requests.clear()
