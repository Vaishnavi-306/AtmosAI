"""General-purpose Gemini AI Assistant with Google Search grounding and AtmosAI RAG.

Uses `settings.AI_MODEL_NAME` and `settings.GEMINI_API_KEY` (via `x-goog-api-key`
header, never query parameters). Injects real-time meteorological observations
plus retrieved AtmosAI project documentation chunks and attaches Google Search
grounding metadata when available. Falls back cleanly to SafeAIAssistant if the
API key is absent or an upstream error occurs.
"""

import asyncio
import json
import re
from typing import Any, Dict, List, Optional
import weakref

import httpx

from backend.app.ai.base import AIAssistantService
from backend.app.ai.knowledge_base import retrieve_project_knowledge
from backend.app.ai.mock_assistant import SafeAIAssistant, _PROMPT_INJECTION_PATTERNS
from backend.app.config import settings
from backend.app.schemas.chat import ChatRequest, ChatResponse
from backend.app.utils.localization import format_localized_date_str, format_localized_time_str, localize_digits_text
from backend.app.utils.logger import logger

_GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models"
_EMOJI_STRIP_RE = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]")
_UNSAFE_ABUSE_RE = re.compile(r"(\bhack\b|sql\s+injection|exploit\s+|malware)", re.IGNORECASE)
_LANGUAGE_NAMES = {
    "en": "English (en-IN; use Western digits 0-9 and AM/PM)",
    "hi": "Hindi (hi-IN; respond strictly in Devanagari Hindi, use Devanagari digits ०-९ and पूर्वाह्न/अपराह्न)",
    "mr": "Marathi (mr-IN; respond strictly in Marathi, use Devanagari digits ०-९ and म.पू./म.उ.)",
}


def _strip_emojis(text: str) -> str:
    return re.sub(r"[ \t]{2,}", " ", _EMOJI_STRIP_RE.sub("", text)).strip()


def _redact_key(msg: str, api_key: str) -> str:
    cleaned = msg
    if api_key and api_key in cleaned:
        cleaned = cleaned.replace(api_key, "[REDACTED]")
    cleaned = re.sub(r"(?i)(key|api_key)=[^&\s]+", r"\1=[REDACTED]", cleaned)
    return cleaned


class GeminiAssistant(AIAssistantService):
    """General-purpose multilingual Gemini assistant with Google Search & AtmosAI RAG."""

    _clients_by_loop: "weakref.WeakKeyDictionary[asyncio.AbstractEventLoop, httpx.AsyncClient]" = (
        weakref.WeakKeyDictionary()
    )

    def __init__(
        self,
        fallback: Optional[AIAssistantService] = None,
        client: Optional[httpx.AsyncClient] = None,
    ):
        self.fallback = fallback or SafeAIAssistant()
        self._external_client = client
        self.timeout = settings.HTTP_TIMEOUT_SECONDS

    def _get_client(self) -> httpx.AsyncClient:
        loop = asyncio.get_running_loop()
        client = self._clients_by_loop.get(loop)
        if client is None or client.is_closed:
            client = httpx.AsyncClient(timeout=self.timeout)
            self._clients_by_loop[loop] = client
        return client

    def _build_system_instruction(
        self,
        lang: str,
        weather_context: Optional[Dict[str, Any]],
        project_chunks: List[Dict[str, str]],
    ) -> str:
        lang_desc = _LANGUAGE_NAMES.get(lang, _LANGUAGE_NAMES["en"])
        sections = [
            f"You are AtmosAI Assistant, a helpful general-purpose AI assistant running in language: {lang_desc}.",
            "Rules:",
            "1. Never include emojis anywhere in your answer.",
            "2. For any weather, temperature, rain, forecast, wind, sunrise/sunset, or alert question, rely ONLY on the verified WEATHER_CONTEXT JSON below. Never fabricate weather observations or alerts. If weather data is unavailable for a city, clearly say so.",
            "3. For questions about AtmosAI's architecture, features, tech stack, or APIs, prioritize the retrieved ATMOSAI_KNOWLEDGE passages below.",
            "4. For general knowledge or up-to-date world topics, use your general reasoning and Google Search grounding results concisely.",
            "5. Always format dates, times (AM/PM or localized equivalents), and numbers naturally for the selected target language.",
        ]

        if weather_context:
            formatted_ctx = dict(weather_context)
            if formatted_ctx.get("sunrise"):
                formatted_ctx["sunrise_localized"] = format_localized_time_str(formatted_ctx["sunrise"], lang)
            if formatted_ctx.get("sunset"):
                formatted_ctx["sunset_localized"] = format_localized_time_str(formatted_ctx["sunset"], lang)
            if isinstance(formatted_ctx.get("forecast"), list):
                formatted_ctx["forecast"] = [
                    {**d, "date_localized": format_localized_date_str(d.get("date"), lang)}
                    for d in formatted_ctx["forecast"]
                ]
            sections.append(f"WEATHER_CONTEXT:\n{json.dumps(formatted_ctx, ensure_ascii=False)}")
        else:
            sections.append("WEATHER_CONTEXT: None provided.")

        if project_chunks:
            kb_text = "\n".join(
                f"- [{c['source']} - {c['title']}]: {c['content']}" for c in project_chunks
            )
            sections.append(f"ATMOSAI_KNOWLEDGE:\n{kb_text}")

        return "\n\n".join(sections)

    def _build_contents(self, request: ChatRequest) -> List[Dict[str, Any]]:
        contents: List[Dict[str, Any]] = []
        for msg in (request.history or [])[-8:]:
            role = "model" if msg.role == "assistant" else "user"
            contents.append({"role": role, "parts": [{"text": msg.content}]})
        contents.append({"role": "user", "parts": [{"text": request.message}]})
        return contents

    def _search_tool_for_model(self, model_name: str) -> Dict[str, Any]:
        if "1.5" in (model_name or ""):
            return {"google_search_retrieval": {}}
        return {"google_search": {}}

    async def _call_gemini(
        self,
        api_key: str,
        model_name: str,
        payload: Dict[str, Any],
    ) -> Dict[str, Any]:
        url = f"{_GEMINI_BASE_URL}/{model_name}:generateContent"
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": api_key,
        }
        client = self._external_client or self._get_client()
        resp = await client.post(url, json=payload, headers=headers, timeout=self.timeout)
        if resp.status_code == 400 and "tools" in payload:
            # Retry once without search tool if a model variant rejects grounding tool syntax
            fallback_payload = {k: v for k, v in payload.items() if k != "tools"}
            resp = await client.post(url, json=fallback_payload, headers=headers, timeout=self.timeout)
        resp.raise_for_status()
        return resp.json()

    async def generate_response(
        self, request: ChatRequest, weather_context: Optional[Dict[str, Any]] = None
    ) -> ChatResponse:
        lang = request.language if request.language in ("en", "hi", "mr") else "en"
        query = (request.message or "").lower().strip()

        # Preserve strict security guardrails before external LLM calls
        if _PROMPT_INJECTION_PATTERNS.search(query) or _UNSAFE_ABUSE_RE.search(query):
            return await self.fallback.generate_response(request, weather_context=weather_context)

        api_key = (settings.GEMINI_API_KEY or "").strip()
        if not api_key:
            return await self.fallback.generate_response(request, weather_context=weather_context)

        project_chunks = retrieve_project_knowledge(request.message, top_k=3)
        model_name = (settings.AI_MODEL_NAME or "gemini-1.5-flash").strip()

        payload: Dict[str, Any] = {
            "system_instruction": {
                "parts": [
                    {
                        "text": self._build_system_instruction(
                            lang=lang,
                            weather_context=weather_context,
                            project_chunks=project_chunks,
                        )
                    }
                ]
            },
            "contents": self._build_contents(request),
            "tools": [self._search_tool_for_model(model_name)],
            "generationConfig": {"temperature": 0.4, "maxOutputTokens": 700},
        }

        try:
            raw = await self._call_gemini(api_key=api_key, model_name=model_name, payload=payload)
            candidates = raw.get("candidates") or []
            if not candidates:
                raise ValueError("Gemini returned no candidates")

            parts = (candidates[0].get("content") or {}).get("parts") or []
            reply_text = "".join(str(p.get("text", "")) for p in parts).strip()
            reply_text = localize_digits_text(_strip_emojis(reply_text), lang)
            if not reply_text:
                raise ValueError("Gemini returned empty response text")

            grounding_meta = candidates[0].get("groundingMetadata") or {}
            search_sources: List[Dict[str, str]] = []
            for chunk in grounding_meta.get("groundingChunks") or []:
                web = chunk.get("web") or {}
                uri = str(web.get("uri") or "").strip()
                title = str(web.get("title") or uri).strip()
                if uri:
                    search_sources.append({"title": title, "uri": uri})

            grounded_facts: Dict[str, Any] = {}
            if weather_context and weather_context.get("temperature") is not None:
                grounded_facts.update(
                    {
                        "temperature": weather_context.get("temperature"),
                        "location": weather_context.get("location_name"),
                        "description": weather_context.get("weather_description"),
                    }
                )
            if project_chunks:
                grounded_facts["project_sources"] = [
                    f"{c['source']} ({c['title']})" for c in project_chunks
                ]
            if search_sources:
                grounded_facts["search_sources"] = search_sources[:5]
                search_queries = grounding_meta.get("webSearchQueries") or []
                if search_queries:
                    grounded_facts["search_queries"] = search_queries[:3]

            suggestions = (
                ["आज का तापमान?", "AtmosAI की विशेषताएँ", "कल बारिश होगी?"]
                if lang == "hi"
                else ["सध्याचे तापमान?", "AtmosAI ची वैशिष्ट्ये", "उद्या पाऊस पडेल का?"]
                if lang == "mr"
                else ["Current temperature?", "How does AtmosAI work?", "Tomorrow's forecast"]
            )

            return ChatResponse(
                reply=reply_text,
                language=lang,
                model=f"{model_name} (Search Grounded)",
                grounded_facts=grounded_facts or None,
                suggestions=suggestions,
            )
        except Exception as exc:
            logger.warning(
                f"Gemini assistant unavailable, using grounded fallback: {_redact_key(str(exc), api_key)}"
            )
            return await self.fallback.generate_response(request, weather_context=weather_context)
