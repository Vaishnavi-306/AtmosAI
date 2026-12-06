"""Lightweight local RAG knowledge retriever for AtmosAI project documentation.

Reads documentation sections from README.md and docs/*.md on demand and retrieves
the most relevant passages for user questions about AtmosAI's architecture, features,
API endpoints, caching, security, or supported platforms.
"""

from functools import lru_cache
from pathlib import Path
import re
from typing import Dict, List

_REPO_ROOT = Path(__file__).resolve().parents[3]
_DOC_PATHS = [
    _REPO_ROOT / "README.md",
    _REPO_ROOT / "docs" / "project_overview.md",
    _REPO_ROOT / "docs" / "system_architecture.md",
    _REPO_ROOT / "docs" / "requirements.md",
]

_STOPWORDS = {
    "the", "is", "are", "was", "were", "a", "an", "of", "in", "on", "at", "for",
    "to", "and", "or", "with", "how", "what", "does", "do", "this", "that", "it",
    "about", "tell", "me", "explain", "can", "you", "your", "use", "used",
    "क्या", "है", "कैसे", "में", "के", "का", "की", "और", "बताओ", "बताएं",
    "काय", "आहे", "कसे", "मध्ये", "बद्दल", "सांगा", "माहिती",
}

_PROJECT_QUERY_RE = re.compile(
    r"(atmosai|weathergpt|this\s+(app|project|system|website|backend|api)|"
    r"architecture|tech\s*stack|endpoint|fastapi|jetpack\s+compose|open-?meteo|"
    r"openweather|sqlite|lru\s*cache|rate\s*limit|gemini|search\s+grounding|"
    r"how\s+does\s+(it|the\s+app|caching|localization)\s+work|"
    r"प्रोजेक्ट|आर्किटेक्चर|एंडपॉइंट|ऐप|अॅप|प्रणाली|रचना|फीचर)",
    re.IGNORECASE,
)

# Cross-lingual hints so Hindi/Marathi project questions match English documentation chunks
_CROSS_LINGUAL_TERMS = {
    "प्रोजेक्ट": "atmosai project overview features",
    "ऐप": "atmosai website android app features",
    "अॅप": "atmosai website android app features",
    "आर्किटेक्चर": "architecture fastapi react android",
    "रचना": "architecture fastapi react android",
    "एंडपॉइंट": "api endpoint weather forecast chat alerts locations",
    "एपीआई": "api endpoint fastapi rest",
    "मौसम": "weather open-meteo openweather provider",
    "हवामान": "weather open-meteo openweather provider",
    "कैश": "cache sqlite lru ttl",
    "सुरक्षा": "security cors rate limit sanitization",
    "भाषा": "multilingual english hindi marathi localization",
}

_FALLBACK_CHUNKS: List[Dict[str, str]] = [
    {
        "source": "AtmosAI Overview",
        "title": "Platform & Architecture",
        "content": (
            "AtmosAI is a cross-platform multilingual weather intelligence assistant combining "
            "a React 18 + Vite + Tailwind CSS website, a Kotlin + Jetpack Compose + Material 3 Android app, "
            "and a shared FastAPI backend."
        ),
    },
    {
        "source": "AtmosAI Backend",
        "title": "APIs, Caching & Providers",
        "content": (
            "The FastAPI backend exposes /api/v1/weather/current, /api/v1/weather/forecast, "
            "/api/v1/locations/search, /api/v1/alerts, /api/v1/chat, and /api/v1/health. "
            "It integrates Open-Meteo and OpenWeather providers with bounded L1 LRU + SQLite L2 caching, "
            "rate limiting, and security headers."
        ),
    },
    {
        "source": "AtmosAI Capabilities",
        "title": "Multilingual & Grounded AI",
        "content": (
            "AtmosAI supports English, Hindi, and Marathi localization including EN/HI/MR voice input and TTS, "
            "7-day forecasts, city comparison, agriculture & travel advisories, and grounded AI Q&A."
        ),
    },
]


def _tokenize(text: str) -> List[str]:
    cleaned = re.sub(r"[^a-z0-9\u0900-\u097F]+", " ", text.lower())
    return [t for t in cleaned.split() if len(t) >= 2 and t not in _STOPWORDS]


def _split_markdown_sections(text: str, source_name: str) -> List[Dict[str, str]]:
    chunks: List[Dict[str, str]] = []
    current_title = "Overview"
    buffer: List[str] = []

    for line in text.splitlines():
        heading = re.match(r"^\s{0,3}#{1,3}\s+(.+)$", line)
        if heading:
            body = "\n".join(buffer).strip()
            if len(body) >= 40:
                chunks.append({
                    "source": source_name,
                    "title": current_title,
                    "content": re.sub(r"\s+", " ", body)[:700],
                })
            current_title = heading.group(1).strip()
            buffer = []
        else:
            stripped = line.strip()
            if stripped and not stripped.startswith("```") and not stripped.startswith("[!["):
                buffer.append(stripped)

    tail = "\n".join(buffer).strip()
    if len(tail) >= 40:
        chunks.append({
            "source": source_name,
            "title": current_title,
            "content": re.sub(r"\s+", " ", tail)[:700],
        })
    return chunks


@lru_cache(maxsize=1)
def _load_chunks() -> List[Dict[str, str]]:
    all_chunks: List[Dict[str, str]] = []
    for path in _DOC_PATHS:
        if path.exists():
            try:
                text = path.read_text(encoding="utf-8")
                all_chunks.extend(_split_markdown_sections(text, path.name))
            except OSError:
                continue
    return all_chunks or list(_FALLBACK_CHUNKS)


def is_project_knowledge_query(query: str) -> bool:
    """Return True if the prompt asks about AtmosAI's codebase, docs, architecture, or features."""
    return bool(_PROJECT_QUERY_RE.search(query or ""))


def retrieve_project_knowledge(query: str, top_k: int = 3) -> List[Dict[str, str]]:
    """Retrieve top AtmosAI documentation chunks relevant to the query."""
    if not query or not query.strip():
        return []

    expanded_parts = [query]
    for src_term, eng_hint in _CROSS_LINGUAL_TERMS.items():
        if src_term in query:
            expanded_parts.append(eng_hint)
    q_tokens = set(_tokenize(" ".join(expanded_parts)))
    if not q_tokens:
        return []

    scored = []
    for chunk in _load_chunks():
        title_tokens = set(_tokenize(chunk["title"]))
        body_tokens = set(_tokenize(chunk["content"]))
        overlap = len(q_tokens & body_tokens) + (2 * len(q_tokens & title_tokens))
        if "atmosai" in q_tokens and chunk["source"] == "README.md":
            overlap += 1
        if overlap > 0:
            scored.append((overlap, chunk))

    scored.sort(key=lambda item: item[0], reverse=True)
    return [chunk for _, chunk in scored[:top_k]]
