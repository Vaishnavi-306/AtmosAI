import re
from typing import Any, Dict, List, Optional
from pydantic import BaseModel, Field, field_validator

_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")


class ChatMessage(BaseModel):
    role: str = Field(..., description="'user', 'assistant', or 'system'")
    content: str = Field(..., min_length=1, max_length=2000)

    @field_validator("content")
    @classmethod
    def sanitize_content(cls, v: str) -> str:
        return _CONTROL_CHARS_RE.sub("", v).strip()


class ChatRequest(BaseModel):
    """User conversational inquiry."""
    message: str = Field(..., min_length=1, max_length=1000, description="User's query")
    language: str = Field(default="en", description="Target response language ('en', 'hi', 'mr')")
    latitude: Optional[float] = Field(None, ge=-90.0, le=90.0)
    longitude: Optional[float] = Field(None, ge=-180.0, le=180.0)
    location_name: Optional[str] = Field(None, max_length=120)
    history: Optional[List[ChatMessage]] = Field(default_factory=list, max_length=20)

    @field_validator("message")
    @classmethod
    def sanitize_message(cls, v: str) -> str:
        cleaned = _CONTROL_CHARS_RE.sub("", v).strip()
        if not cleaned:
            raise ValueError("Message cannot be empty or whitespace only.")
        return cleaned

    @field_validator("location_name")
    @classmethod
    def sanitize_location_name(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = _CONTROL_CHARS_RE.sub("", v).strip()
        return cleaned or None


class ChatResponse(BaseModel):
    """Grounded assistant response."""
    reply: str
    language: str
    model: str = "AtmosAI-SafeService"
    grounded_facts: Optional[Dict[str, Any]] = Field(None, description="Meteorological facts used to ground answer")
    suggestions: List[str] = Field(default_factory=list, description="Follow-up prompt suggestions")
