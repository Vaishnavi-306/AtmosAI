"""Lightweight bounded TTL + SQLite-indexed caching layer for weather and geocoding responses.

Provides sub-millisecond L1 in-memory LRU+TTL caching backed by an indexed SQLite L2 store
to avoid redundant external network requests and respect provider rate limits.
"""

from collections import OrderedDict
import importlib
import json
import sqlite3
import threading
import time
from typing import Any, Optional

from backend.app.config import settings


class CacheEntry:
    def __init__(self, value: Any, expires_at: float):
        self.value = value
        self.expires_at = expires_at

    def is_expired(self) -> bool:
        return time.time() > self.expires_at


class WeatherCache:
    """Thread-safe bounded L1 LRU cache with optional indexed SQLite L2 persistence."""

    def __init__(
        self,
        max_entries: int = settings.CACHE_MAX_ENTRIES,
        sqlite_enabled: bool = settings.CACHE_SQLITE_ENABLED,
        db_path: str = settings.CACHE_DB_PATH,
    ):
        self._store: OrderedDict[str, CacheEntry] = OrderedDict()
        self._lock = threading.Lock()
        self._max_entries = max(16, max_entries)
        self._sqlite_enabled = sqlite_enabled
        self._db_path = db_path
        if self._sqlite_enabled:
            self._init_sqlite()

    def _connect(self) -> sqlite3.Connection:
        return sqlite3.connect(self._db_path, check_same_thread=False, timeout=5.0)

    def _init_sqlite(self) -> None:
        try:
            with self._connect() as conn:
                conn.execute(
                    """
                    CREATE TABLE IF NOT EXISTS weather_cache (
                        cache_key TEXT PRIMARY KEY,
                        payload_json TEXT NOT NULL,
                        model_path TEXT,
                        expires_at REAL NOT NULL
                    )
                    """
                )
                conn.execute(
                    "CREATE INDEX IF NOT EXISTS idx_weather_cache_expires ON weather_cache(expires_at)"
                )
                conn.commit()
        except sqlite3.Error:
            # Fall back gracefully to in-memory cache if filesystem is read-only
            self._sqlite_enabled = False

    @staticmethod
    def _serialize(value: Any) -> tuple[str, Optional[str]]:
        if hasattr(value, "model_dump_json"):
            cls = type(value)
            return value.model_dump_json(), f"{cls.__module__}.{cls.__qualname__}"
        return json.dumps(value), None

    @staticmethod
    def _deserialize(payload_json: str, model_path: Optional[str]) -> Any:
        if model_path:
            mod_name, _, cls_name = model_path.rpartition(".")
            mod = importlib.import_module(mod_name)
            cls = getattr(mod, cls_name)
            return cls.model_validate_json(payload_json)
        return json.loads(payload_json)

    def get(self, key: str) -> Optional[Any]:
        now = time.time()
        with self._lock:
            entry = self._store.get(key)
            if entry is not None:
                if entry.is_expired():
                    del self._store[key]
                else:
                    self._store.move_to_end(key)
                    return entry.value

            if self._sqlite_enabled:
                try:
                    with self._connect() as conn:
                        row = conn.execute(
                            "SELECT payload_json, model_path, expires_at FROM weather_cache WHERE cache_key = ?",
                            (key,),
                        ).fetchone()
                        if row:
                            payload_json, model_path, expires_at = row
                            if expires_at > now:
                                value = self._deserialize(payload_json, model_path)
                                self._put_l1(key, value, expires_at)
                                return value
                            conn.execute("DELETE FROM weather_cache WHERE cache_key = ?", (key,))
                            conn.commit()
                except (sqlite3.Error, Exception):
                    pass
            return None

    def _put_l1(self, key: str, value: Any, expires_at: float) -> None:
        self._store[key] = CacheEntry(value, expires_at)
        self._store.move_to_end(key)
        while len(self._store) > self._max_entries:
            self._store.popitem(last=False)

    def set(self, key: str, value: Any, ttl_seconds: int = 900) -> None:
        expires_at = time.time() + ttl_seconds
        with self._lock:
            self._put_l1(key, value, expires_at)
            if self._sqlite_enabled:
                try:
                    payload_json, model_path = self._serialize(value)
                    with self._connect() as conn:
                        conn.execute(
                            """
                            INSERT INTO weather_cache (cache_key, payload_json, model_path, expires_at)
                            VALUES (?, ?, ?, ?)
                            ON CONFLICT(cache_key) DO UPDATE SET
                                payload_json = excluded.payload_json,
                                model_path = excluded.model_path,
                                expires_at = excluded.expires_at
                            """,
                            (key, payload_json, model_path, expires_at),
                        )
                        conn.commit()
                except (sqlite3.Error, TypeError, ValueError):
                    pass

    def delete(self, key: str) -> None:
        with self._lock:
            self._store.pop(key, None)
            if self._sqlite_enabled:
                try:
                    with self._connect() as conn:
                        conn.execute("DELETE FROM weather_cache WHERE cache_key = ?", (key,))
                        conn.commit()
                except sqlite3.Error:
                    pass

    def clear(self) -> None:
        with self._lock:
            self._store.clear()
            if self._sqlite_enabled:
                try:
                    with self._connect() as conn:
                        conn.execute("DELETE FROM weather_cache")
                        conn.commit()
                except sqlite3.Error:
                    pass

    def size(self) -> int:
        with self._lock:
            now = time.time()
            expired_keys = [k for k, v in self._store.items() if v.expires_at <= now]
            for k in expired_keys:
                del self._store[k]
            if self._sqlite_enabled:
                try:
                    with self._connect() as conn:
                        conn.execute("DELETE FROM weather_cache WHERE expires_at <= ?", (now,))
                        conn.commit()
                except sqlite3.Error:
                    pass
            return len(self._store)


# Global singleton instance
weather_cache = WeatherCache()
