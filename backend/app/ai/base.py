from abc import ABC, abstractmethod
import re
from typing import Any, Dict, Optional
from backend.app.schemas.chat import ChatRequest, ChatResponse

EMOJI_STRIP_RE = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]")
UNSAFE_ABUSE_RE = re.compile(r"(\bhack\b|sql\s+injection|exploit\s+|malware)", re.IGNORECASE)
_KEY_REDACT_RE = re.compile(
    r"(gsk_[A-Za-z0-9]+|AIza[0-9A-Za-z\-_]+|(?i:bearer)\s+[^\s]+|(?i:appid|api_key|key|token)=[^&\s]+)"
)


def strip_emojis(text: str) -> str:
    """Remove emojis and collapse redundant inline spaces while preserving newlines."""
    return re.sub(r"[ \t]{2,}", " ", EMOJI_STRIP_RE.sub("", text)).strip()


def redact_secrets(text: str, *raw_secrets: str) -> str:
    """Mask raw API keys or bearer tokens from logs and error strings."""
    cleaned = text
    for secret in raw_secrets:
        if secret and secret in cleaned:
            cleaned = cleaned.replace(secret, "[REDACTED]")
    return _KEY_REDACT_RE.sub(
        lambda m: f"{m.group(0).split('=', 1)[0]}=[REDACTED]" if "=" in m.group(0) else "[REDACTED]",
        cleaned,
    )


class AIAssistantService(ABC):
    """Abstract interface for grounded multilingual conversational assistant."""

    @abstractmethod
    async def generate_response(
        self, request: ChatRequest, weather_context: Optional[Dict[str, Any]] = None
    ) -> ChatResponse:
        """Synthesize assistant response grounded strictly in retrieved weather facts."""
        pass
