"""Groq AI Assistant with full meteorological, alert, forecast, history, and AtmosAI RAG context.

Uses Groq's OpenAI-compatible chat completions API via `httpx.AsyncClient`, reading
`settings.GROQ_API_KEY` from environment variables (never hardcoded). Designed to
understand incomplete questions, phonetic Hinglish/Marathlish typing, and spelling
mistakes while strictly grounding weather answers in verified backend observations,
7-day daily + hourly forecasts, severe weather alerts, and AtmosAI documentation.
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

_GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions"
_SECONDARY_GROQ_MODEL = "openai/gpt-oss-20b"
_EMOJI_STRIP_RE = re.compile(r"[\U0001F300-\U0001FAFF\u2600-\u27BF\uFE0F]")
_UNSAFE_ABUSE_RE = re.compile(r"(\bhack\b|sql\s+injection|exploit\s+|malware)", re.IGNORECASE)
_LANGUAGE_NAMES = {
    "en": "English (en-IN; use Western digits 0-9 and AM/PM)",
    "hi": "Hindi (hi-IN; respond strictly in Devanagari Hindi script, use Devanagari digits ०-९ and पूर्वाह्न/अपराह्न)",
    "mr": "Marathi (mr-IN; respond strictly in Marathi Devanagari script, use Devanagari digits ०-९ and म.पू./म.उ.)",
}


def _strip_emojis(text: str) -> str:
    return re.sub(r"[ \t]{2,}", " ", _EMOJI_STRIP_RE.sub("", text)).strip()


def _redact_key(msg: str, api_key: str) -> str:
    cleaned = msg
    if api_key and api_key in cleaned:
        cleaned = cleaned.replace(api_key, "[REDACTED]")
    cleaned = re.sub(r"(?i)(gsk_[A-Za-z0-9]+|Bearer\s+[^\s]+)", "[REDACTED]", cleaned)
    return cleaned


class GroqAssistant(AIAssistantService):
    """Groq LLM conversational assistant grounded in full live AtmosAI data."""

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
        self.timeout = max(settings.HTTP_TIMEOUT_SECONDS, 20.0)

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
            f"You are AtmosAI Assistant, powered by Groq AI, responding strictly in: {lang_desc}.",
            "CORE CAPABILITIES & RULES:",
            "1. INCOMPLETE OR MISSPELLED QUESTIONS: The user may type fragments ('rain?', 'tmrw', 'and wind?', 'why?'), phonetic Hinglish/Marathlish ('barish hogi kya', 'paus padel ka'), or typos ('whether forcasting', 'temprature', 'umrella', 'sheti'). Infer their exact intent accurately using conversation history and the live data context below—never reject a question just because of spelling mistakes or missing words.",
            "2. STRICT WEATHER GROUNDING: For ANY current weather, temperature, feels-like, humidity, wind, rain, UV, sunrise/sunset, hourly forecast, 7-day forecast, severe alerts, farming advisory, or city comparison question, rely ONLY on WEATHER_CONTEXT below. Never invent or guess meteorological observations or alerts. If `unavailable_city` is set or temperature is missing for a requested city, state clearly that live data for that city is unavailable.",
            "3. GENERAL & ATMOSAI KNOWLEDGE: Answer any general-purpose, science, farming, travel, or AtmosAI app/architecture question helpfully and concisely. Use ATMOSAI_KNOWLEDGE when discussing the AtmosAI project.",
            "4. FORMATTING: Never include emojis anywhere in your response. Keep responses clear, well-structured, and concise. Match numbers, dates, and AM/PM markers to the target language.",
        ]

        if weather_context:
            formatted_ctx = dict(weather_context)
            if formatted_ctx.get("sunrise"):
                formatted_ctx["sunrise_localized"] = format_localized_time_str(formatted_ctx["sunrise"], lang)
            if formatted_ctx.get("sunset"):
                formatted_ctx["sunset_localized"] = format_localized_time_str(formatted_ctx["sunset"], lang)
            if formatted_ctx.get("observation_time"):
                formatted_ctx["observation_time_localized"] = (
                    f"{format_localized_date_str(formatted_ctx['observation_time'], lang)} "
                    f"{format_localized_time_str(formatted_ctx['observation_time'], lang)}"
                )
            if isinstance(formatted_ctx.get("forecast"), list):
                formatted_ctx["forecast"] = [
                    {**d, "date_localized": format_localized_date_str(d.get("date"), lang)}
                    for d in formatted_ctx["forecast"]
                ]
            if isinstance(formatted_ctx.get("hourly_forecast"), list):
                formatted_ctx["hourly_forecast"] = [
                    {**h, "time_localized": format_localized_time_str(h.get("time"), lang)}
                    for h in formatted_ctx["hourly_forecast"]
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

    def _build_messages(
        self,
        request: ChatRequest,
        system_prompt: str,
    ) -> List[Dict[str, str]]:
        messages: List[Dict[str, str]] = [{"role": "system", "content": system_prompt}]
        for msg in (request.history or [])[-10:]:
            role = "assistant" if msg.role == "assistant" else "user"
            messages.append({"role": role, "content": msg.content})
        messages.append({"role": "user", "content": request.message})
        return messages

    async def _call_groq(
        self,
        api_key: str,
        model_name: str,
        messages: List[Dict[str, str]],
    ) -> Dict[str, Any]:
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {api_key}",
        }
        payload = {
            "model": model_name,
            "messages": messages,
            "temperature": 0.3,
            "max_tokens": 1200,
        }
        client = self._external_client or self._get_client()
        resp = await client.post(_GROQ_CHAT_URL, json=payload, headers=headers, timeout=self.timeout)
        if resp.status_code in (404, 429, 503) and model_name != _SECONDARY_GROQ_MODEL:
            fallback_payload = {**payload, "model": _SECONDARY_GROQ_MODEL}
            resp = await client.post(
                _GROQ_CHAT_URL, json=fallback_payload, headers=headers, timeout=self.timeout
            )
        resp.raise_for_status()
        return resp.json()

    async def generate_response(
        self, request: ChatRequest, weather_context: Optional[Dict[str, Any]] = None
    ) -> ChatResponse:
        lang = request.language if request.language in ("en", "hi", "mr") else "en"
        query = (request.message or "").lower().strip()

        # Security guardrails always run before external LLM calls
        if _PROMPT_INJECTION_PATTERNS.search(query) or _UNSAFE_ABUSE_RE.search(query):
            return await self.fallback.generate_response(request, weather_context=weather_context)

        api_key = (settings.GROQ_API_KEY or "").strip()
        if not api_key:
            return await self.fallback.generate_response(request, weather_context=weather_context)

        project_chunks = retrieve_project_knowledge(request.message, top_k=3)
        if not project_chunks:
            project_chunks = retrieve_project_knowledge("AtmosAI features architecture", top_k=2)

        model_name = (settings.GROQ_MODEL_NAME or "openai/gpt-oss-120b").strip()
        system_prompt = self._build_system_instruction(
            lang=lang,
            weather_context=weather_context,
            project_chunks=project_chunks,
        )
        messages = self._build_messages(request, system_prompt)

        try:
            raw = await self._call_groq(api_key=api_key, model_name=model_name, messages=messages)
            choices = raw.get("choices") or []
            if not choices:
                raise ValueError("Groq returned no choices")

            raw_text = str((choices[0].get("message") or {}).get("content") or "").strip()
            reply_text = localize_digits_text(_strip_emojis(raw_text), lang)
            if not reply_text:
                raise ValueError("Groq returned empty assistant content")

            grounded_facts: Dict[str, Any] = {}
            if weather_context and weather_context.get("temperature") is not None:
                grounded_facts.update(
                    {
                        "temperature": weather_context.get("temperature"),
                        "location": weather_context.get("location_name"),
                        "description": weather_context.get("weather_description"),
                    }
                )
            if weather_context and weather_context.get("alerts"):
                grounded_facts["alerts_count"] = len(weather_context["alerts"])
            if project_chunks:
                grounded_facts["project_sources"] = [
                    f"{c['source']} ({c['title']})" for c in project_chunks
                ]

            suggestions = (
                ["आज का तापमान?", "कल बारिश होगी क्या?", "किसानों के लिए सलाह"]
                if lang == "hi"
                else ["सध्याचे तापमान?", "उद्या पाऊस पडेल का?", "शेतीसाठी सल्ला"]
                if lang == "mr"
                else ["What is the temperature right now?", "Tomorrow's forecast?", "Agricultural advisory"]
            )

            used_model = raw.get("model") or model_name
            return ChatResponse(
                reply=reply_text,
                language=lang,
                model=f"Groq ({used_model})",
                grounded_facts=grounded_facts or None,
                suggestions=suggestions,
            )
        except Exception as exc:
            logger.warning(
                f"Groq assistant unavailable, using grounded fallback: {_redact_key(str(exc), api_key)}"
            )
            return await self.fallback.generate_response(request, weather_context=weather_context)
