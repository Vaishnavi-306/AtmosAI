"""Conversational Weather Assistant Service

Orchestrates intent parsing, location resolution, meteorological context injection,
and grounded multilingual response generation.
"""

import asyncio
import re
from typing import Any, Dict, List, Optional
from backend.app.ai.base import AIAssistantService
from backend.app.ai.gemini_assistant import GeminiAssistant
from backend.app.ai.groq_assistant import GroqAssistant
from backend.app.ai.mock_assistant import SafeAIAssistant
from backend.app.config import settings
from backend.app.schemas.chat import ChatRequest, ChatResponse
from backend.app.services.alert_service import alert_service
from backend.app.services.weather_service import weather_service
from backend.app.services.location_service import location_service
from backend.app.utils.localization import canonical_city_name, localize_city_name
from backend.app.utils.logger import logger


_NON_LOCATION_WORDS = {
    "the", "this", "that", "my", "our", "your", "a", "an", "and", "or", "with", "from",
    "today", "todays", "tomorrow", "tmrw", "tmmrw", "next", "netx", "day", "days", "week", "month",
    "simple", "easy", "terms", "words", "two", "english", "hindi", "marathi", "language",
    "weather", "whether", "wether", "forecast", "forecasting", "forcasting", "forcast", "climate",
    "temp", "temprature", "tempearture", "temperature", "rain", "raining", "rainy", "rainfall",
    "umbrella", "umrella", "wind", "winds", "breeze", "storm", "cyclone", "alert", "alerts", "warning",
    "humidity", "humdity", "humid", "moisture", "pressure", "uv", "index", "sunrise", "sunset", "sun",
    "outside", "outdoor", "outdoors", "out", "go", "going", "walk", "run", "travel", "trip", "road", "highway",
    "wear", "clothes", "cloth", "clothing", "outfit", "jacket", "dry", "drying", "laundry", "wash", "car",
    "farm", "farming", "farmer", "crop", "crops", "agri", "agriculture", "spray", "spraying", "irrigation",
    "right", "now", "currently", "current", "time", "times", "schedule", "hour", "hours", "when", "why",
    "where", "which", "please", "pls", "plz", "tell", "me", "give", "show",
    "what", "whats", "is", "are", "was", "were", "will", "it", "can", "i", "should", "would", "could",
    "how", "about", "for", "in", "at", "of", "on", "to", "near", "around", "there", "here", "does", "do",
    "atmosai", "weathergpt", "groq", "grok", "gemini", "fastapi", "api", "app", "project", "caching", "cache",
    "architecture", "explain", "overview", "hello", "hi", "hey", "good", "bad", "morning", "evening",
    "night", "afternoon", "any", "condition", "conditions", "status", "details", "info", "information",
    "check", "find", "know", "need", "want", "you", "get", "work", "works", "working", "help", "ok", "thanks",
    "mausam", "barish", "paus", "hawa", "hawaman", "tapman", "sheti", "kisan", "fasal", "yatra", "pravas",
    "aaj", "kal", "udya", "kya", "hai", "hogi", "kaise", "kitna", "kitne", "mein", "madhye", "kasa", "kaay", "aahe",
    "आज", "कल", "परसों", "उद्या", "परवा", "मौसम", "हवामान", "तापमान", "बारिश", "वर्षा", "पाऊस",
    "हवा", "वारा", "नमी", "आर्द्रता", "दमट", "दमटपणा", "सूर्योदय", "सूर्यास्त", "कपड़े", "कपडे",
    "खेती", "किसान", "फसल", "शेती", "शेतकरी", "पीक", "फवारणी", "औषध", "कीटकनाशक", "यात्रा", "सफर", "प्रवास",
    "पूर्वानुमान", "अंदाज", "चेतावनी", "इशारा", "सिंचाई", "छाता", "छत्री", "दिन", "दिनों", "दिवस",
    "दिवसांचा", "अगले", "पुढील", "कितना", "कितनी", "किती", "क्या", "काय", "कैसे", "कसे", "कैसा", "कसा", "कब", "कधी",
    "समय", "बजे", "वेळ", "वाजता", "है", "हैं", "आहे", "आहेत", "हो", "रहा", "रही", "रहे", "होगा", "होगी", "होता", "होती",
    "सकता", "सकती", "सकते", "चाहिए", "पडेल", "पडेगा", "राहील", "येईल", "करावी", "करू", "का", "बताओ", "बताएं", "सांगा", "द्या",
    "करा", "करो", "सरल", "शब्दों", "में", "सोप्या", "भाषेत", "बाहर", "बाहेर", "अभी", "फिलहाल",
    "सध्या", "आजचे", "आजचा", "उद्याचा", "माहिती", "प्रोजेक्ट", "प्रकल्प", "कैश", "एपीआई", "सुखा", "वाळव",
    "कॅश", "बद्दल", "और", "आणि", "तुलना", "बनाम", "विरुद्ध",
    "सूर्यास्ताची", "सूर्योदयाची", "पावसाची", "पावसाचा", "वाऱ्याचा", "वाऱ्याची", "हवेची", "तापमानाची",
}

_WEATHER_HINT_RE = re.compile(
    r"(weather|whether|wether|forecast|forcast|forcasting|temp|temprature|tempearture|temperature|"
    r"rain|umbrella|umrella|wind|humidity|humdity|uv|sunrise|sunset|alert|storm|cyclone|climate|"
    r"farm|crop|travel|wear|clothes|dry|laundry|mausam|barish|paus|hawa|tapman|sheti|kisan|"
    r"मौसम|तापमान|बारिश|वर्षा|आर्द्रता|नमी|हवा|तूफान|सूर्योदय|सूर्यास्त|कपड़े|खेती|किसान|यात्रा|"
    r"हवामान|पाऊस|दमट|वारा|वादळ|कपडे|शेती|प्रवास|अंदाज|पूर्वानुमान)",
    re.IGNORECASE,
)


class ChatService:
    def __init__(self, ai_assistant: Optional[AIAssistantService] = None):
        self._explicit_assistant = ai_assistant
        self.safe_assistant = ai_assistant or SafeAIAssistant()
        self.gemini_assistant = GeminiAssistant(fallback=self.safe_assistant)
        self.groq_assistant = GroqAssistant(fallback=self.gemini_assistant)

    @property
    def assistant(self) -> AIAssistantService:
        if self._explicit_assistant is not None:
            return self._explicit_assistant
        provider = (settings.AI_PROVIDER or "mock").lower()
        if settings.GROQ_API_KEY.strip() and provider in ("groq", "auto", "mock"):
            return self.groq_assistant
        if settings.GEMINI_API_KEY.strip() and provider != "mock_only":
            return self.gemini_assistant
        return self.safe_assistant

    def _clean_place_candidate(self, phrase: str) -> str:
        tokens = [t.strip("?.!,;:()\"'") for t in phrase.split() if t.strip("?.!,;:()\"'")]
        while tokens and tokens[-1].lower() in _NON_LOCATION_WORDS:
            tokens.pop()
        while tokens and tokens[0].lower() in _NON_LOCATION_WORDS:
            tokens.pop(0)
        return " ".join(tokens).strip()

    def _extract_cities(self, text: str, default_location: Optional[str] = None) -> List[str]:
        """Extract city or region names from user chat text across flexible/misspelled phrasing."""
        cities, _ = self._extract_cities_with_mode(text, default_location)
        return cities

    def _extract_cities_with_mode(
        self, text: str, default_location: Optional[str] = None
    ) -> tuple[List[str], bool]:
        """Return (cities, is_positional_only) so explicit preposition mentions never fall back to dashboard."""
        cleaned = re.sub(r"['’]s\b", "", text.strip())

        # Check if comparison intent is present (including typos like comapre, compair)
        is_comp = bool(re.search(r"compare|comapre|compair|comparison|versus|\bvs\b|तुलना|बनाम|विरुद्ध|फरक", cleaned, re.IGNORECASE))
        if is_comp:
            stripped = re.sub(
                r"\b(compare|comapre|compair|comparison|weather|whether|forecast|forcast|hawa|mausam|हवामान|मौसम|temperature|tempearture|temp|like|between|cities|city|ceties|of|the|in|at|and|or|versus|vs|with|to|बनाम|तुलना|विरुद्ध|तथा|और|आणि|करा|करो)\b",
                " ",
                cleaned,
                flags=re.IGNORECASE,
            )
            stripped = re.sub(r"[?,.!:;()]", " ", stripped)
            tokens = [
                t.strip() for t in stripped.split()
                if len(t.strip()) >= 2 and t.lower() not in {"is", "it", "me", "my", "two", "ka", "ke", "ki", "che", "cha", "la", "madhye", "mein"}
            ]
            if len(tokens) >= 2:
                return [tokens[0], tokens[1]], False
            elif len(tokens) == 1 and default_location:
                return [default_location, tokens[0]], False

        # Check standard comparison pattern: "compare X and Y", "X vs Y"
        comp_match = re.search(r"compare\s+([A-Za-z\u0900-\u097F]+)\s+(?:and|vs|with|to)\s+([A-Za-z\u0900-\u097F]+)", cleaned, re.IGNORECASE)
        if comp_match:
            return [comp_match.group(1).strip(), comp_match.group(2).strip()], False

        vs_match = re.search(r"([A-Za-z\u0900-\u097F]+)\s+vs\.?\s+([A-Za-z\u0900-\u097F]+)", cleaned, re.IGNORECASE)
        if vs_match:
            return [vs_match.group(1).strip(), vs_match.group(2).strip()], False

        # Explicit English prepositions: "temperature in pune", "weather in new delhi tomorrow"
        in_matches = re.findall(
            r"\b(?:in|for|at|around|near|of)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+){0,2})",
            cleaned,
            re.IGNORECASE,
        )
        for raw_cand in reversed(in_matches):
            cand_clean = self._clean_place_candidate(raw_cand)
            if len(cand_clean) >= 2 and cand_clean.lower() not in _NON_LOCATION_WORDS:
                return [cand_clean], False

        # Hindi / Marathi patterns: "पुणे में", "मुंबई का", "नाशिकमध्ये"
        hi_match = re.search(r"([A-Za-z\u0900-\u097F]{2,})\s*(?:मध्ये|में|का|की|चे|ची|चा)\b", cleaned)
        if hi_match:
            cand_clean = self._clean_place_candidate(hi_match.group(1))
            if len(cand_clean) >= 2 and cand_clean.lower() not in _NON_LOCATION_WORDS:
                return [cand_clean], False

        hi_short = re.search(r"([A-Za-z\u0900-\u097F]{2,})\s+(?:त|ला)\b", cleaned)
        if hi_short:
            cand_clean = self._clean_place_candidate(hi_short.group(1))
            if len(cand_clean) >= 2 and cand_clean.lower() not in _NON_LOCATION_WORDS:
                return [cand_clean], False

        # Direct positional weather mention without prepositions (e.g., "pune temperature", "manali rain?", "पुणे तापमान")
        positional = self._extract_positional_city(cleaned)
        if positional:
            return [positional], True

        return [], False

    def _extract_positional_city(self, cleaned: str) -> Optional[str]:
        if _WEATHER_HINT_RE.search(cleaned):
            raw_words = re.findall(r"[A-Za-z\u0900-\u097F]+", cleaned)
            place_tokens = []
            for w in raw_words:
                base_w = re.sub(r"(?:मध्ये|तील)$", "", w)
                if len(base_w) >= 2 and w.lower() not in _NON_LOCATION_WORDS and base_w.lower() not in _NON_LOCATION_WORDS:
                    place_tokens.append(base_w)
            if 1 <= len(place_tokens) <= 3:
                return " ".join(place_tokens)
        return None

    async def chat(self, request: ChatRequest) -> ChatResponse:
        weather_context: Optional[Dict[str, Any]] = None
        comparison_context: Optional[Dict[str, Any]] = None

        extracted_cities, is_positional_only = self._extract_cities_with_mode(request.message, request.location_name)

        # Check if city comparison intent
        if len(extracted_cities) >= 2:
            city_a, city_b = extracted_cities[0], extracted_cities[1]
            try:
                res_a, res_b = await asyncio.gather(
                    location_service.search_locations(city_a, count=1, language=request.language),
                    location_service.search_locations(city_b, count=1, language=request.language),
                )
                if res_a.results and res_b.results:
                    loc_a = res_a.results[0]
                    loc_b = res_b.results[0]
                    w_a, w_b = await asyncio.gather(
                        weather_service.get_current_weather(loc_a.latitude, loc_a.longitude, language=request.language),
                        weather_service.get_current_weather(loc_b.latitude, loc_b.longitude, language=request.language),
                    )
                    comparison_context = {
                        "city_a": {
                            "name": loc_a.name,
                            "temp": w_a.temperature,
                            "desc": w_a.weather_description,
                            "humidity": w_a.relative_humidity,
                            "wind": w_a.wind_speed,
                            "precip": w_a.precipitation,
                        },
                        "city_b": {
                            "name": loc_b.name,
                            "temp": w_b.temperature,
                            "desc": w_b.weather_description,
                            "humidity": w_b.relative_humidity,
                            "wind": w_b.wind_speed,
                            "precip": w_b.precipitation,
                        },
                    }
            except Exception as e:
                logger.warning(f"City comparison fetch failed: {str(e)}")

        # Single city / region resolution:
        # Any city or region explicitly mentioned in chat MUST override dashboard location_name/coords!
        chat_mentioned_city = extracted_cities[0] if len(extracted_cities) == 1 else None
        is_comparison_only = len(extracted_cities) >= 2

        if is_comparison_only:
            resolved_lat = None
            resolved_lon = None
            resolved_name = None
        elif chat_mentioned_city:
            resolved_lat = None
            resolved_lon = None
            resolved_name = chat_mentioned_city
        else:
            resolved_lat = request.latitude
            resolved_lon = request.longitude
            resolved_name = request.location_name

        unavailable_city: Optional[str] = None

        if not is_comparison_only and (resolved_lat is None or resolved_lon is None):
            candidate = resolved_name
            if candidate:
                lookup_query = canonical_city_name(candidate)
                try:
                    geo = await location_service.search_locations(lookup_query, count=1, language=request.language)
                    if geo.results:
                        match = geo.results[0]
                        resolved_lat = match.latitude
                        resolved_lon = match.longitude
                        resolved_name = match.name if chat_mentioned_city else (resolved_name or match.name)
                    elif is_positional_only and (request.latitude is not None or request.location_name):
                        # Positional word wasn't a real city (e.g. inflected non-English word): keep dashboard context
                        resolved_lat = request.latitude
                        resolved_lon = request.longitude
                        resolved_name = request.location_name
                        if resolved_lat is None and resolved_lon is None and resolved_name:
                            fallback_geo = await location_service.search_locations(
                                canonical_city_name(resolved_name), count=1, language=request.language
                            )
                            if fallback_geo.results:
                                m = fallback_geo.results[0]
                                resolved_lat, resolved_lon, resolved_name = m.latitude, m.longitude, m.name
                            else:
                                unavailable_city = resolved_name
                    else:
                        unavailable_city = candidate
                except Exception as e:
                    logger.warning(f"Could not resolve city '{candidate}': {str(e)}")
                    unavailable_city = candidate

        if resolved_lat is not None and resolved_lon is not None:
            try:
                raw_name = resolved_name
                localized_preview = localize_city_name(raw_name, request.language) if raw_name else None
                active_assistant = self.assistant
                needs_full_context = active_assistant is not self.safe_assistant
                query_lower = request.message.lower()
                needs_forecast = needs_full_context or any(
                    k in query_lower
                    for k in [
                        "tomorrow", "tmrw", "next day", "netx day", "forecast", "forcast", "forcasting",
                        "कल", "उद्या", "5 day", "five day", "week", "पुढील", "अगले",
                    ]
                )

                tasks = [
                    weather_service.get_current_weather(resolved_lat, resolved_lon, language=request.language),
                ]
                if needs_forecast:
                    tasks.append(
                        weather_service.get_forecast(resolved_lat, resolved_lon, days=7, language=request.language)
                    )
                if needs_full_context:
                    tasks.append(
                        alert_service.get_alerts(
                            resolved_lat,
                            resolved_lon,
                            location=localized_preview or raw_name,
                            language=request.language,
                        )
                    )

                results = await asyncio.gather(*tasks, return_exceptions=True)
                current_res = results[0]
                forecast_res = results[1] if needs_forecast else None
                alerts_res = results[-1] if needs_full_context else None

                if isinstance(current_res, Exception):
                    raise current_res
                current = current_res

                forecast_data = None
                hourly_data = None
                if not isinstance(forecast_res, Exception) and forecast_res is not None:
                    forecast_data = [
                        {
                            "date": d.date,
                            "temp_max": d.temperature_max,
                            "temp_min": d.temperature_min,
                            "desc": d.weather_description,
                            "rain": d.precipitation_sum,
                            "pop": d.precipitation_probability_max,
                            "wind_max": getattr(d, "wind_speed_max", None),
                        }
                        for d in (forecast_res.daily or [])
                    ]
                    hourly_data = [
                        {
                            "time": h.time,
                            "temp": h.temperature,
                            "desc": h.weather_description,
                            "pop": h.precipitation_probability,
                            "wind": h.wind_speed,
                        }
                        for h in (forecast_res.hourly or [])[:24]
                    ]

                alerts_data = None
                if not isinstance(alerts_res, Exception) and alerts_res is not None and getattr(alerts_res, "alerts", None):
                    alerts_data = [
                        {
                            "severity": a.severity,
                            "title": a.title,
                            "description": a.description,
                            "instruction": a.instruction,
                            "source": a.source,
                        }
                        for a in alerts_res.alerts
                    ]

                raw_name = resolved_name or current.location_name
                localized_name = localize_city_name(raw_name, request.language) if raw_name else None

                weather_context = {
                    "latitude": current.latitude,
                    "longitude": current.longitude,
                    "location_name": localized_name,
                    "observation_time": current.observation_time,
                    "temperature": current.temperature,
                    "apparent_temperature": current.apparent_temperature,
                    "weather_description": current.weather_description,
                    "precipitation": current.precipitation or 0.0,
                    "relative_humidity": current.relative_humidity or 50.0,
                    "wind_speed": current.wind_speed or 0.0,
                    "wind_direction": current.wind_direction,
                    "surface_pressure": current.surface_pressure,
                    "uv_index": current.uv_index,
                    "sunrise": current.sunrise,
                    "sunset": current.sunset,
                    "provider": current.provider,
                    "forecast": forecast_data,
                    "hourly_forecast": hourly_data,
                    "alerts": alerts_data,
                    "comparison": comparison_context,
                }
            except Exception as e:
                logger.warning(f"Could not fetch weather context for chat: {str(e)}")
                weather_context = {
                    "unavailable_city": resolved_name or f"({resolved_lat:.2f}, {resolved_lon:.2f})",
                    "comparison": comparison_context,
                }

        elif comparison_context or unavailable_city:
            weather_context = {
                "comparison": comparison_context,
                "unavailable_city": unavailable_city,
            }

        return await self.assistant.generate_response(request, weather_context=weather_context)


chat_service = ChatService()
