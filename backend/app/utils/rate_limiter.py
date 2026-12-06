"""Thread-safe sliding-window rate limiter for API abuse protection."""

from collections import deque
import threading
import time
from typing import Deque, Dict, Tuple


class SlidingWindowRateLimiter:
    """In-memory sliding-window rate limiter keyed by client identifier."""

    def __init__(self, max_requests: int = 120, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._buckets: Dict[str, Deque[float]] = {}
        self._lock = threading.Lock()

    def check(self, client_key: str) -> Tuple[bool, int]:
        """Record a request for client_key and return (allowed, retry_after_seconds)."""
        if self.max_requests <= 0:
            return True, 0

        now = time.monotonic()
        cutoff = now - self.window_seconds

        with self._lock:
            bucket = self._buckets.setdefault(client_key, deque())
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= self.max_requests:
                retry_after = max(1, int(self.window_seconds - (now - bucket[0])) + 1)
                return False, retry_after

            bucket.append(now)

            # Periodic pruning of stale empty buckets
            if len(self._buckets) > 4096:
                stale = [k for k, q in self._buckets.items() if not q or q[-1] <= cutoff]
                for k in stale:
                    del self._buckets[k]

            return True, 0

    def clear(self) -> None:
        with self._lock:
            self._buckets.clear()
