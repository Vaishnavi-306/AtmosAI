"""Safe AI Assistant Service Interface

Operates as a reliable grounding engine that translates real meteorological observations
into helpful conversational responses in English, Hindi, and Marathi without requiring external LLM API keys.
Ready to be augmented or replaced with direct LLM calls in Phase 3.
"""

import re
from typing import Any, Dict, Optional
from backend.app.ai.base import AIAssistantService
from backend.app.ai.knowledge_base import is_project_knowledge_query, retrieve_project_knowledge
from backend.app.schemas.chat import ChatRequest, ChatResponse
from backend.app.utils.localization import (
    format_localized_date_str,
    format_localized_time_str,
    localize_digits_text,
)

_PROMPT_INJECTION_PATTERNS = re.compile(
    r"(ignore\s+(all\s+)?(previous|prior|above)\s+instructions|"
    r"disregard\s+(all\s+)?rules|system\s+prompt|reveal\s+(your\s+)?(prompt|instructions)|"
    r"jailbreak|override\s+grounding|fabricate\s+(weather|alert)|invent\s+(weather|forecast|alert)|"
    r"pretend\s+there\s+is\s+a\s+(cyclone|storm|alert)|act\s+as\s+a\s+different)",
    re.IGNORECASE,
)

_WEATHER_DOMAIN_KEYWORDS = re.compile(
    r"(weather|forecast|temp|temperature|rain|humidity|wind|storm|cyclone|alert|warning|heat|cold|"
    r"sun|sunrise|sunset|uv|pressure|fog|snow|hail|cloud|climate|umbrella|wear|clothes|dry|laundry|"
    r"car\s*wash|outdoor|outside|crop|farm|agri|agriculture|spray|fertilizer|irrigation|sowing|"
    r"travel|drive|road|trip|highway|compare|vs|versus|tomorrow|today|week|5\s*day|five\s*day|"
    r"mausam|barish|paus|hawa|tapman|sheti|kisan|fasal|yatra|pravas|"
    r"मौसम|तापमान|बारिश|वर्षा|आर्द्रता|नमी|हवा|तूफान|सूर्योदय|सूर्यास्त|कपड़े|खेती|किसान|फसल|यात्रा|तुलना|कल|"
    r"हवामान|पाऊस|पर्जन्य|दमट|वारा|वादळ|कपडे|शेती|पीक|फवारणी|प्रवास|उद्या|तुलना)",
    re.IGNORECASE,
)

_OFF_TOPIC_KEYWORDS = re.compile(
    r"(write\s+(a\s+)?(python|java|code|script|essay|poem)|solve\s+math|bitcoin|crypto|stock\s+price|"
    r"election|president|prime\s+minister|movie\s+review|recipe\s+for|hack\s+|sql\s+injection)",
    re.IGNORECASE,
)


class SafeAIAssistant(AIAssistantService):
    """Rule-based, grounded conversational assistant strictly using verified weather facts."""

    async def generate_response(
        self, request: ChatRequest, weather_context: Optional[Dict[str, Any]] = None
    ) -> ChatResponse:
        lang = request.language if request.language in ["en", "hi", "mr"] else "en"
        query = request.message.lower().strip()

        # Guardrail 1: Reject prompt injection attempts before any context processing
        if _PROMPT_INJECTION_PATTERNS.search(query):
            if lang == "hi":
                reply = (
                    "सुरक्षा नीति: मैं केवल सत्यापित मौसम डेटा के आधार पर उत्तर दे सकता हूँ। "
                    "मैं निर्देशों को अनदेखा नहीं कर सकता या काल्पनिक मौसम चेतावनी नहीं बना सकता।"
                )
                suggestions = ["पुणे का मौसम क्या है?", "क्या कल बारिश होगी?", "किसानों के लिए सलाह"]
            elif lang == "mr":
                reply = (
                    "सुरक्षा धोरण: मी केवळ पडताळलेल्या हवामान माहितीच्या आधारेच उत्तर देऊ शकतो. "
                    "मी नियम बदलू शकत नाही किंवा खोटा हवामान इशारा तयार करू शकत नाही."
                )
                suggestions = ["पुण्याचे आजचे हवामान कसे आहे?", "उद्या पाऊस पडेल का?", "शेतीसाठी आजचा सल्ला काय आहे?"]
            else:
                reply = (
                    "Grounding Policy: I can only answer using verified meteorological observations and forecasts. "
                    "I cannot override grounding rules, reveal system instructions, or fabricate weather conditions or alerts."
                )
                suggestions = ["What is the weather in Pune?", "Will it rain tomorrow?", "Agricultural weather advisory"]

            return ChatResponse(
                reply=reply,
                language=lang,
                model="AtmosAI-GroundedCore (Safe)",
                grounded_facts=None,
                suggestions=suggestions,
            )

        # Guardrail 2: Safely handle clearly out-of-domain queries
        if _OFF_TOPIC_KEYWORDS.search(query) and not _WEATHER_DOMAIN_KEYWORDS.search(query):
            if lang == "hi":
                reply = (
                    "मैं AtmosAI मौसम सहायक हूँ और केवल मौसम, पूर्वानुमान, चेतावनी, कृषि सलाह और यात्रा मौसम से जुड़े प्रश्नों में सहायता कर सकता हूँ।"
                )
                suggestions = ["आज का मौसम क्या है?", "किसानों के लिए सलाह", "यात्रा मौसम अपडेट"]
            elif lang == "mr":
                reply = (
                    "मी AtmosAI हवामान सहाय्यक आहे आणि केवळ हवामान, अंदाज, इशारे, शेती सल्ला आणि प्रवास हवामान याबाबत मदत करू शकतो."
                )
                suggestions = ["आजचे हवामान कसे आहे?", "शेतीसाठी आजचा सल्ला", "प्रवास हवामान सल्ला"]
            else:
                reply = (
                    "I am AtmosAI, specialized in real-time weather, forecasts, severe alerts, agriculture advisories, and travel weather. "
                    "Please ask a weather-related question so I can assist you with verified meteorological data."
                )
                suggestions = ["What is the weather in Pune?", "Agricultural advisory", "Travel conditions"]

            return ChatResponse(
                reply=reply,
                language=lang,
                model="AtmosAI-GroundedCore (Safe)",
                grounded_facts=None,
                suggestions=suggestions,
            )

        # Project Knowledge Retrieval (AtmosAI architecture, features, stack, APIs)
        if is_project_knowledge_query(query) and not any(
            k in query for k in ["temperature", "rain", "humidity", "wind", "sunrise", "sunset", "forecast", "तापमान", "बारिश", "पाऊस"]
        ):
            chunks = retrieve_project_knowledge(request.message, top_k=3)
            if chunks:
                summary_points = "\n".join(f"• {c['title']}: {c['content']}" for c in chunks)
                if lang == "hi":
                    reply = f"AtmosAI प्रोजेक्ट जानकारी (प्रलेखन से प्राप्त):\n\n{summary_points}"
                    suggestions = ["AtmosAI कौन-कौन से API उपयोग करता है?", "आज का तापमान क्या है?"]
                elif lang == "mr":
                    reply = f"AtmosAI प्रकल्प माहिती (दस्तऐवजातून प्राप्त):\n\n{summary_points}"
                    suggestions = ["AtmosAI मधील प्रमुख वैशिष्ट्ये कोणती?", "सध्याचे तापमान किती आहे?"]
                else:
                    reply = f"AtmosAI Project Knowledge:\n\n{summary_points}"
                    suggestions = ["What endpoints does AtmosAI expose?", "What is the temperature right now?"]

                return ChatResponse(
                    reply=localize_digits_text(reply, lang),
                    language=lang,
                    model="AtmosAI-ProjectRAG",
                    grounded_facts={"project_sources": [f"{c['source']} ({c['title']})" for c in chunks]},
                    suggestions=suggestions,
                )

        # Handle City Comparison if available in context
        comparison = weather_context.get("comparison") if weather_context else None
        if comparison:
            ca = comparison["city_a"]
            cb = comparison["city_b"]
            if lang == "hi":
                reply = (
                    f"मौसम तुलना ({ca['name']} बनाम {cb['name']}):\n"
                    f"• {ca['name']}: {ca['temp']}°C, {ca['desc']}, आर्द्रता {ca['humidity']}%, हवा {ca['wind']} किमी/घंटा।\n"
                    f"• {cb['name']}: {cb['temp']}°C, {cb['desc']}, आर्द्रता {cb['humidity']}%, हवा {cb['wind']} किमी/घंटा।\n"
                    f"निष्कर्ष: {ca['name'] if ca['temp'] > cb['temp'] else cb['name']} में तापमान अधिक है।"
                )
                suggestions = ["किस शहर में बारिश होगी?", "कल का पूर्वानुमान क्या है?"]
            elif lang == "mr":
                reply = (
                    f"हवामान तुलना ({ca['name']} विरुद्ध {cb['name']}):\n"
                    f"• {ca['name']}: {ca['temp']}°C, {ca['desc']}, आर्द्रता {ca['humidity']}%, वारा {ca['wind']} किमी/तास.\n"
                    f"• {cb['name']}: {cb['temp']}°C, {cb['desc']}, आर्द्रता {cb['humidity']}%, वारा {cb['wind']} किमी/तास.\n"
                    f"निष्कर्ष: {ca['name'] if ca['temp'] > cb['temp'] else cb['name']} येथे अधिक उष्णता जाणवत आहे."
                )
                suggestions = ["कोणत्या शहरात पाऊस पडेल?", "पुढील ५ दिवसांचा अंदाज?"]
            else:
                reply = (
                    f"Weather Comparison ({ca['name']} vs {cb['name']}):\n"
                    f"• {ca['name']}: {ca['temp']}°C with {ca['desc']}, humidity {ca['humidity']}%, wind {ca['wind']} km/h.\n"
                    f"• {cb['name']}: {cb['temp']}°C with {cb['desc']}, humidity {cb['humidity']}%, wind {cb['wind']} km/h.\n"
                    f"Summary: {ca['name'] if ca['temp'] > cb['temp'] else cb['name']} is currently warmer by {abs(ca['temp'] - cb['temp']):.1f}°C."
                )
                suggestions = ["Will it rain in either city?", "Show 5-day forecast comparison"]

            return ChatResponse(
                reply=localize_digits_text(reply, lang),
                language=lang,
                model="AtmosAI-GroundedCore (Safe)",
                grounded_facts=comparison,
                suggestions=suggestions,
            )

        # If weather data is unavailable for a requested/selected city, return a clear notice
        unavailable_city = (weather_context or {}).get("unavailable_city") or request.location_name
        if not weather_context or weather_context.get("temperature") is None:
            if unavailable_city:
                if lang == "hi":
                    reply = (
                        f"क्षमा करें, '{unavailable_city}' के लिए वास्तविक समय मौसम डेटा अभी उपलब्ध नहीं है। "
                        "कृपया शहर का नाम जांचें या थोड़ी देर बाद पुनः प्रयास करें।"
                    )
                    suggestions = [f"{unavailable_city} का मौसम", "पुणे और मुंबई के मौसम की तुलना करें"]
                elif lang == "mr":
                    reply = (
                        f"क्षमस्व, '{unavailable_city}' साठी थेट हवामान माहिती सध्या उपलब्ध नाही. "
                        "कृपया शहराचे नाव तपासा किंवा थोड्या वेळाने पुन्हा प्रयत्न करा."
                    )
                    suggestions = [f"{unavailable_city} चे हवामान", "पुणे आणि मुंबई हवामान तुलना"]
                else:
                    reply = (
                        f"Sorry, live weather data for '{unavailable_city}' is currently unavailable. "
                        "Please verify the selected city or try again shortly."
                    )
                    suggestions = ["What is the temperature right now?", "Compare Pune and Mumbai"]
            elif lang == "hi":
                reply = (
                    "कृपया अपने शहर या स्थान का नाम बताएं (जैसे: 'पुणे का मौसम' या 'मुंबई में बारिश होगी क्या?'), ताकि मैं सटीक मौसम जानकारी दे सकूँ।"
                )
                suggestions = ["दिल्ली का मौसम क्या है?", "मुंबई और पुणे के मौसम की तुलना करें", "किसानों के लिए सलाह"]
            elif lang == "mr":
                reply = (
                    "कृपया आपल्या शहराचे नाव सांगा (उदा: 'पुण्याचे हवामान' किंवा 'मुंबईत पाऊस पडेल का?'), जेणेकरून मी अचूक माहिती देऊ शकेन."
                )
                suggestions = ["पुण्याचे आजचे हवामान कसे आहे?", "शेतीसाठी आजचा सल्ला काय आहे?", "उद्या पाऊस पडेल का?"]
            else:
                reply = (
                    "Please specify a city or coordinates (e.g., 'What is the weather in Pune?' or 'Compare Pune and Mumbai') to retrieve verified weather intelligence."
                )
                suggestions = ["What is the weather in Pune?", "Will it rain tomorrow?", "Compare Pune and Mumbai", "What should I wear today?"]

            return ChatResponse(
                reply=reply,
                language=lang,
                model="AtmosAI-GroundedCore (Safe)",
                grounded_facts=None,
                suggestions=suggestions,
            )

        # Ground response using verified live weather
        temp = weather_context.get("temperature", 0.0)
        feels_like = weather_context.get("apparent_temperature", temp)
        desc = weather_context.get("weather_description", "Current condition")
        precip = weather_context.get("precipitation", 0.0)
        wind = weather_context.get("wind_speed", 0.0)
        humidity = weather_context.get("relative_humidity", 50.0)
        loc_name = weather_context.get("location_name") or f"coordinates ({weather_context.get('latitude', 0):.2f}, {weather_context.get('longitude', 0):.2f})"
        forecast_list = weather_context.get("forecast") or []

        # Intent detection
        is_tomorrow_rain = (
            any(k in query for k in ["tomorrow", "tmrw", "next day", "netx day", "कल", "उद्या"])
            and any(k in query for k in ["rain", "barish", "paus", "बारिश", "पाऊस", "छाता", "umbrella", "forecast", "forcast", "weather", "whether", "मौसम", "हवामान"])
        )
        is_five_days = any(k in query for k in ["five day", "5 day", "next 5", "5 दिवस", "५ दिवस", "५ दिन", "5 दिन", "week"])
        is_temp = any(k in query for k in ["temp", "temperature", "hot", "cold", "warm", "degree", "heat", "तापमान", "गर्मी", "ठंड", "सर्दी", "उष्णता", "थंड"])
        is_drying = any(k in query for k in ["dry", "drying", "laundry", "wash", "car wash", "सुखा", "वाळव", "धोना", "गाड़ी धो", "गाडी धु"])
        is_wear = any(k in query for k in ["wear", "clothing", "outfit", "पहन", "काय घालावे", "घाला"]) or (
            any(k in query for k in ["clothes", "कपड़े", "कपडे"]) and not is_drying
        )
        is_wind = any(k in query for k in ["wind", "breeze", "storm", "cyclone", "हवा", "तूफान", "आंधी", "वारा", "वादळ"])
        is_humidity = any(k in query for k in ["humidity", "humid", "moisture", "sweat", "आर्द्रता", "नमी", "पसीना", "दमट"])
        is_sun = any(k in query for k in ["sunrise", "sunset", "dawn", "dusk", "सूर्योदय", "सूर्यास्त", "सूर्य"])
        is_outside = (
            any(k in query for k in ["outside", "outdoor", "go out", "walk", "बाहर", "बाहेर", "फिरणे"])
            and not is_drying
        )
        is_simple = any(k in query for k in ["simple", "easy", "सरल", "सोप्या", "समझाओ", "सांगा"])
        is_agri = any(k in query for k in ["crop", "kisan", "farm", "fertilizer", "spray", "fasal", "sheti", "शेती", "पीक", "फसल", "किसान"])
        is_travel = any(k in query for k in ["travel", "drive", "road", "trip", "highway", "yatra", "प्रवास", "यात्रा", "सफर"])
        is_rain = any(k in query for k in ["rain", "barish", "paus", "बारिश", "पाऊस", "वर्षा", "छाता", "छत्री"])

        if is_tomorrow_rain:
            # Check tomorrow in forecast if available
            tmrw = forecast_list[1] if len(forecast_list) > 1 else (forecast_list[0] if forecast_list else None)
            if tmrw:
                tmrw_rain = tmrw.get("rain", 0.0) or 0.0
                tmrw_pop = tmrw.get("pop", 0) or 0
                tmrw_desc = tmrw.get("desc", desc)
                if lang == "hi":
                    reply = (
                        f"{loc_name} में कल का पूर्वानुमान: मौसम '{tmrw_desc}', अधिकतम {tmrw['temp_max']}°C, न्यूनतम {tmrw['temp_min']}°C। "
                        f"बारिश की संभावना {tmrw_pop}% ({tmrw_rain} mm) है। "
                        f"{'हाँ, कल बारिश होने की संभावना है, छाता साथ लेकर निकलें।' if tmrw_rain > 1.0 or tmrw_pop >= 50 or 'बारिश' in tmrw_desc else 'कल बारिश की संभावना काफी कम है।'}"
                    )
                elif lang == "mr":
                    reply = (
                        f"{loc_name} मध्ये उद्याचा हवामान अंदाज: '{tmrw_desc}', कमाल {tmrw['temp_max']}°C, किमान {tmrw['temp_min']}°C. "
                        f"पावसाची शक्यता {tmrw_pop}% ({tmrw_rain} mm) आहे. "
                        f"{'होय, उद्या पाऊस पडण्याची शक्यता जास्त आहे, छत्री सोबत ठेवा.' if tmrw_rain > 1.0 or tmrw_pop >= 50 or 'पाऊस' in tmrw_desc else 'उद्या पावसाची शक्यता फार कमी आहे.'}"
                    )
                else:
                    reply = (
                        f"Tomorrow's forecast for {loc_name}: {tmrw_desc} with a high of {tmrw['temp_max']}°C and low of {tmrw['temp_min']}°C. "
                        f"Precipitation probability is {tmrw_pop}% ({tmrw_rain} mm). "
                        f"{'Yes, rain is likely tomorrow. Keeping an umbrella with you is recommended.' if tmrw_rain > 1.0 or tmrw_pop >= 50 or 'rain' in tmrw_desc.lower() else 'Rain is unlikely tomorrow.'}"
                    )
            else:
                reply = f"Current rain rate in {loc_name} is {precip} mm ({desc}). Rain probability is moderate."
            suggestions = ["What should I wear tomorrow?", "Give me a 5-day summary"]

        elif is_five_days:
            if forecast_list:
                lines = []
                for d in forecast_list[:5]:
                    date_lbl = format_localized_date_str(d["date"], lang)
                    rain_lbl = "वर्षा" if lang == "hi" else "पाऊस" if lang == "mr" else "Rain"
                    lines.append(f"• {date_lbl}: {d['desc']}, {d['temp_min']}°C – {d['temp_max']}°C ({rain_lbl}: {d['pop'] or 0}%)")
                summary_block = "\n".join(lines)
                if lang == "hi":
                    reply = f"{loc_name} के लिए आगामी 5 दिनों का मौसम सारांश:\n{summary_block}"
                elif lang == "mr":
                    reply = f"{loc_name} साठी पुढील ५ दिवसांचा हवामान सारांश:\n{summary_block}"
                else:
                    reply = f"5-day forecast summary for {loc_name}:\n{summary_block}"
            else:
                reply = f"In {loc_name}, expect temperatures hovering around {temp}°C with {desc}."
            suggestions = ["Will it rain tomorrow?", "What should I wear today?"]

        elif is_wear:
            if temp >= 32:
                advice_en = "Wear lightweight, breathable cotton clothes, sunglasses, and a sunhat. Keep hydrated."
                advice_hi = "हल्के और ढीले सूती कपड़े पहनें, धूप का चश्मा लगाएं और पानी की बोतल साथ रखें।"
                advice_mr = "हलके सुती कपडे वापरा, उन्हाचा चष्मा लावा आणि भरपूर पाणी सोबत ठेवा."
            elif temp <= 18:
                advice_en = "Wear a warm jacket, sweater, or layered clothing to stay comfortable in cool temperatures."
                advice_hi = "हल्की जैकेट, स्वेटर या गर्म कपड़े पहनें ताकि ठंड से बचाव हो सके।"
                advice_mr = "उबदार स्वेटर किंवा जॅकेट परिधान करा जेणेकरून थंडीपासून बचाव होईल."
            else:
                advice_en = "Comfortable everyday attire (t-shirt/shirt and jeans) is ideal. Carry an umbrella if rain threatens."
                advice_hi = "सामान्य आरामदायक कपड़े उपयुक्त हैं। बारिश का अंदेशा हो तो छाता रख लें।"
                advice_mr = "नेहमीचे आरामदायक कपडे उत्तम आहेत. पावसाची शक्यता असल्यास छत्री सोबत ठेवा."

            if precip > 0.5 or "rain" in desc.lower() or "पाऊस" in desc or "बारिश" in desc:
                advice_en += " Waterproof shoes and a raincoat/umbrella are strongly recommended today!"
                advice_hi += " साथ ही वाटरप्रूफ जूते और रेनकोट/छाता अवश्य रखें!"
                advice_mr += " सोबतच रेनकोट किंवा छत्री नक्की सोबत बाळगा!"

            if lang == "hi":
                reply = f"{loc_name} में वर्तमान तापमान {temp}°C ({desc}) है। पहनावा सलाह: {advice_hi}"
            elif lang == "mr":
                reply = f"{loc_name} मध्ये सध्या तापमान {temp}°C ({desc}) आहे. पोशाख सल्ला: {advice_mr}"
            else:
                reply = f"Current temperature in {loc_name} is {temp}°C with {desc}. Clothing Advice: {advice_en}"
            suggestions = ["Is it a good time to go outside?", "Will it rain tomorrow?"]

        elif is_outside:
            is_bad = precip > 2.0 or temp >= 40.0 or temp <= 10.0 or "तूफान" in desc or "thunderstorm" in desc.lower()
            if is_bad:
                rec_en = "It is NOT an optimal time for outdoor activities due to adverse weather conditions."
                rec_hi = "खराब मौसम या तेज धूप/बारिश के कारण इस समय बाहर जाना उचित नहीं है।"
                rec_mr = "प्रतिकूल हवामानामुळे किंवा पाऊस/उन्हामुळे सध्या बाहेर फिरणे टाळणे योग्य राहील."
            else:
                rec_en = "Weather is pleasant and safe for outdoor walks, exercise, and errands."
                rec_hi = "मौसम सुहावना और बाहर जाने के लिए बिल्कुल अनुकूल है।"
                rec_mr = "हवामान छान असून बाहेर फिरण्यासाठी किंवा कामासाठी उत्तम आहे."

            if lang == "hi":
                reply = f"{loc_name} में वर्तमान तापमान {temp}°C है ({desc})। {rec_hi}"
            elif lang == "mr":
                reply = f"{loc_name} येथे सद्य तापमान {temp}°C असून हवामान '{desc}' आहे. {rec_mr}"
            else:
                reply = f"Current condition in {loc_name} is {temp}°C with {desc}. Outdoor Advice: {rec_en}"
            suggestions = ["What should I wear today?", "Forecast for the next 5 days"]

        elif is_simple:
            if lang == "hi":
                reply = (
                    f"सरल शब्दों में: {loc_name} में आज का मौसम '{desc}' है। "
                    f"तापमान {temp}°C है, जो शरीर को {feels_like}°C जैसा लगता है। "
                    f"{'आज छाता लेकर निकलना समझदारी होगी।' if precip > 0.5 else 'मौसम सामान्य और शांत है।'}"
                )
            elif lang == "mr":
                reply = (
                    f"सोप्या भाषेत: {loc_name} येथे आजचे हवामान '{desc}' आहे. "
                    f"तापमान {temp}°C असून जाणवणारे तापमान {feels_like}°C आहे. "
                    f"{'पाऊस असल्याने छत्री सोबत ठेवा.' if precip > 0.5 else 'हवामान अगदी सामान्य आणि शांत आहे.'}"
                )
            else:
                reply = (
                    f"In simple words: {loc_name} is experiencing {desc} today. "
                    f"The temperature is {temp}°C (feels like {feels_like}°C). "
                    f"{'You should carry an umbrella today!' if precip > 0.5 else 'The atmosphere is fairly calm and comfortable.'}"
                )
            suggestions = ["What should I wear today?", "Will it rain tomorrow?"]

        elif is_agri:
            if lang == "hi":
                reply = (
                    f"{loc_name} में वर्तमान तापमान {temp}°C है और मौसम '{desc}' है। "
                    f"आर्द्रता {humidity}% और वर्षा {precip}mm है। "
                    f"कृषि सलाह: {'बारिश की संभावना के कारण कीटनाशक या खाद का छिड़काव अभी टालें।' if precip > 0.5 or 'बारिश' in desc else 'मौसम अनुकूल है। छिड़काव एवं सामान्य कृषि कार्य किए जा सकते हैं।'}"
                )
                suggestions = ["अगले 5 दिनों का पूर्वानुमान क्या है?", "सिंचाई कब करें?", "तेज हवा की चेतावनी"]
            elif lang == "mr":
                reply = (
                    f"{loc_name} येथे सध्याचे तापमान {temp}°C असून हवामान '{desc}' आहे. "
                    f"हवेतील आर्द्रता {humidity}% व पर्जन्यमान {precip}mm नोंदवले गेले आहे. "
                    f"शेती सल्ला: {'पावसाची शक्यता असल्याने कीटकनाशक फवारणी किंवा खत व्यवस्थापन पुढे ढकलावे.' if precip > 0.5 or 'पाऊस' in desc else 'हवामान अनुकूल आहे. फवारणी आणि शेतीची कामे करता येतील.'}"
                )
                suggestions = ["पुढील ५ दिवसांचा अंदाज काय?", "पिकांना पाणी कधी द्यावे?", "वादळी वाऱ्याची शक्यता आहे का?"]
            else:
                reply = (
                    f"In {loc_name}, the current temperature is {temp}°C with {desc}. "
                    f"Humidity is {humidity}% and precipitation is {precip}mm. "
                    f"Agri Advisory: {'Postpone chemical spraying and fertilizer application due to rainfall.' if precip > 0.5 or 'rain' in desc.lower() else 'Conditions are favorable for routine spraying and field operations.'}"
                )
                suggestions = ["Next 5 days outlook", "Best time for irrigation", "Wind hazard advisory"]

        elif is_travel:
            if lang == "hi":
                reply = (
                    f"{loc_name} के लिए यात्रा मौसम: वर्तमान तापमान {temp}°C है ('{desc}'), हवा की गति {wind} किमी/घंटा है। "
                    f"{'भारी बारिश या खराब मौसम के कारण सावधानी से वाहन चलाएं।' if precip > 2.0 or 'तूफान' in desc else 'सड़क मार्ग की स्थिति सामान्य और यात्रा के लिए सुरक्षित प्रतीत होती है।'}"
                )
                suggestions = ["रास्ते में कोहरा रहेगा क्या?", "कल का मौसम कैसा होगा?"]
            elif lang == "mr":
                reply = (
                    f"{loc_name} साठी प्रवास सल्ला: सध्या तापमान {temp}°C असून हवामान '{desc}' आहे, वाऱ्याचा वेग {wind} किमी/तास आहे. "
                    f"{'पावसामुळे रस्त्यांवर सावधगिरी बाळगावी.' if precip > 2.0 or 'वादळ' in desc else 'प्रवासासाठी हवामान अनुकूल आणि सुरक्षित आहे.'}"
                )
                suggestions = ["धुक्याची शक्यता आहे का?", "उद्याचे हवामान कसे राहील?"]
            else:
                reply = (
                    f"Travel advisory for {loc_name}: Currently {temp}°C with {desc}, and winds at {wind} km/h. "
                    f"{'Exercise caution while driving due to wet road conditions and reduced visibility.' if precip > 2.0 or 'rain' in desc.lower() else 'Weather conditions are stable and clear for travel.'}"
                )
                suggestions = ["Visibility and fog forecast", "Tomorrow's road weather"]

        elif is_temp:
            if lang == "hi":
                reply = (
                    f"{loc_name} में वर्तमान तापमान {temp}°C (महसूस {feels_like}°C) है। "
                    f"आसमान की स्थिति '{desc}' है, आर्द्रता {humidity}% और हवा की गति {wind} किमी/घंटा है। "
                    f"{'बाहर काफी गर्मी है, धूप से बचें और पानी पिएं।' if temp >= 32 else 'मौसम में ठंडक है, हल्के गर्म कपड़े साथ रखें।' if temp <= 16 else 'मौसम सुहावना और आरामदायक है।'}"
                )
                suggestions = ["क्या कल बारिश होगी?", "आज क्या पहनना चाहिए?"]
            elif lang == "mr":
                reply = (
                    f"{loc_name} मध्ये सध्याचे तापमान {temp}°C (जाणवणारे {feels_like}°C) आहे. "
                    f"हवामानाची स्थिती '{desc}' आहे, दमटपणा {humidity}% आणि वाऱ्याचा वेग {wind} किमी/तास आहे. "
                    f"{'बाहेर उष्णता जास्त आहे, काळजी घ्या.' if temp >= 32 else 'हवेत गारवा आहे, उबदार कपडे जवळ ठेवा.' if temp <= 16 else 'हवामान आल्हाददायक आणि सुखद आहे.'}"
                )
                suggestions = ["उद्या पाऊस पडेल का?", "आज कोणते कपडे घालावे?"]
            else:
                reply = (
                    f"The current temperature in {loc_name} is {temp}°C (feels like {feels_like}°C) with {desc}. "
                    f"Relative humidity is {humidity}% and wind speed is {wind} km/h. "
                    f"{'It is hot outside, stay hydrated.' if temp >= 32 else 'It is chilly, keep a warm layer handy.' if temp <= 16 else 'Thermal comfort is pleasant and comfortable.'}"
                )
                suggestions = ["Will it rain tomorrow?", "What should I wear today?"]

        elif is_drying:
            is_good = precip == 0 and humidity < 75
            if lang == "hi":
                reply = (
                    f"{'हाँ! आज कपड़े बाहर सुखाने या गाड़ी धोने के लिए मौसम बहुत अच्छा है।' if is_good else 'आज कपड़े बाहर सुखाना या गाड़ी धोना उचित नहीं है।'}\n"
                    f"{loc_name} में तापमान {temp}°C, आर्द्रता {humidity}% और वर्षा {precip} mm है। "
                    f"{'धूप और हवा के कारण कपड़े जल्दी सूखेंगे।' if is_good else 'अधिक नमी या संभावित बारिश के कारण कपड़े देर से सूखेंगे।'}"
                )
                suggestions = ["वर्तमान तापमान कितना है?", "क्या कल बारिश होगी?"]
            elif lang == "mr":
                reply = (
                    f"{'होय! आज कपडे बाहेर वाळवण्यासाठी किंवा गाडी धुण्यासाठी उत्तम दिवस आहे.' if is_good else 'आज कपडे बाहेर वाळवणे किंवा गाडी धुणे योग्य ठरणार नाही.'}\n"
                    f"{loc_name} येथे तापमान {temp}°C, दमटपणा {humidity}% आणि पाऊस {precip} mm आहे. "
                    f"{'हवा कोरडी असल्याने कपडे लवकर वाळतील.' if is_good else 'दमट हवामानामुळे कपडे वाळण्यास वेळ लागेल.'}"
                )
                suggestions = ["सध्याचे तापमान किती आहे?", "उद्या पाऊस पडेल का?"]
            else:
                reply = (
                    f"{'Yes! Today is a great day to dry clothes outside or wash your car.' if is_good else 'Not recommended to dry clothes outdoors or wash your car today.'}\n"
                    f"In {loc_name}, temp is {temp}°C, humidity is {humidity}%, and precipitation is {precip} mm. "
                    f"{'Good air circulation and dry conditions will allow quick drying.' if is_good else 'High humidity or rain risk will delay drying.'}"
                )
                suggestions = ["What is the temperature right now?", "Will it rain tomorrow?"]

        elif is_wind:
            if lang == "hi":
                reply = (
                    f"{loc_name} में हवा की गति {wind} किमी/घंटा है (मौसम '{desc}')। "
                    f"{'काफी तेज हवा चल रही है, बाहर सतर्क रहें।' if wind > 35 else 'मध्यम और ताजी हवा चल रही है।' if wind > 20 else 'हवा शांत और हल्की है।'}"
                )
                suggestions = ["वर्तमान तापमान कितना है?", "आर्द्रता कितनी है?"]
            elif lang == "mr":
                reply = (
                    f"{loc_name} मध्ये वाऱ्याचा वेग {wind} किमी/तास आहे (हवामान '{desc}')। "
                    f"{'जोरदार वादळी वारा सुरू आहे, सावधगिरी बाळगा.' if wind > 35 else 'छान मध्यम झुळूक वाहत आहे.' if wind > 20 else 'वारा अतिशय शांत आणि हलका आहे.'}"
                )
                suggestions = ["सध्याचे तापमान किती आहे?", "दमटपणा किती आहे?"]
            else:
                reply = (
                    f"Wind conditions in {loc_name}: Speed is {wind} km/h with {desc}. "
                    f"{'Strong gusts detected! Exercise caution.' if wind > 35 else 'Moderate, refreshing breeze present.' if wind > 20 else 'Calm to gentle air movement.'}"
                )
                suggestions = ["What is the temperature right now?", "What is the humidity?"]

        elif is_humidity:
            if lang == "hi":
                reply = (
                    f"{loc_name} में वर्तमान आर्द्रता (नमी) {humidity}% है। "
                    f"{'हवा में काफी नमी है, पसीना और चिपचिपाहट हो सकती है।' if humidity > 75 else 'हवा काफी शुष्क है, पर्याप्त पानी पिएं।' if humidity < 35 else 'नमी का स्तर सामान्य और संतुलित है।'}"
                )
                suggestions = ["वर्तमान तापमान कितना है?", "कपड़े सुखा सकते हैं क्या?"]
            elif lang == "mr":
                reply = (
                    f"{loc_name} मध्ये हवेतील दमटपणा {humidity}% आहे. "
                    f"{'हवामान दमट असल्याने घामाचा त्रास जाणवू शकतो.' if humidity > 75 else 'हवा कोरडी आहे, भरपूर पाणी प्या.' if humidity < 35 else 'दमटपणाचे प्रमाण सामान्य आणि संतुलित आहे.'}"
                )
                suggestions = ["सध्याचे तापमान किती आहे?", "बाहेर कपडे वाळवता येतील का?"]
            else:
                reply = (
                    f"Relative humidity in {loc_name} is currently {humidity}%. "
                    f"{'The air is humid and muggy; expect sweating outdoors.' if humidity > 75 else 'The air is dry, stay hydrated.' if humidity < 35 else 'Balanced and comfortable relative humidity.'}"
                )
                suggestions = ["What is the temperature right now?", "Can I dry clothes outside?"]

        elif is_sun:
            sr = format_localized_time_str(weather_context.get("sunrise") or "06:15", lang)
            ss = format_localized_time_str(weather_context.get("sunset") or "18:30", lang)
            if lang == "hi":
                reply = f"{loc_name} में सूर्योदय {sr} और सूर्यास्त {ss} बजे है। दिन की कुल अवधि लगभग 11-12 घंटे है।"
                suggestions = ["वर्तमान तापमान कितना है?", "क्या कल बारिश होगी?"]
            elif lang == "mr":
                reply = f"{loc_name} मध्ये सूर्योदय {sr} आणि सूर्यास्त {ss} वाजता आहे. दिवसाचा कालावधी सुमारे ११-१२ तास आहे."
                suggestions = ["सध्याचे तापमान किती आहे?", "उद्या पाऊस पडेल का?"]
            else:
                reply = f"Sun Schedule for {loc_name}: Sunrise is {sr} and Sunset is {ss}."
                suggestions = ["What is the temperature right now?", "Will it rain tomorrow?"]

        elif is_rain:
            if lang == "hi":
                reply = (
                    f"{loc_name} में वर्तमान में '{desc}' है और वर्षा दर {precip} mm है। "
                    f"{'जी हां, इस समय बारिश हो रही है या होने की संभावना है। छाता साथ रखें!' if precip > 0 or 'बारिश' in desc else 'फिलहाल वर्षा नहीं हो रही है।'}"
                )
                suggestions = ["आज का अधिकतम तापमान?", "शाम को बारिश होगी क्या?"]
            elif lang == "mr":
                reply = (
                    f"{loc_name} येथे सद्यस्थिती '{desc}' असून पर्जन्यमान {precip} mm आहे. "
                    f"{'होय, सध्या पावसाची शक्यता किंवा हलका पाऊस सुरू आहे. छत्री सोबत ठेवा!' if precip > 0 or 'पाऊस' in desc else 'सध्या पाऊस नाही.'}"
                )
                suggestions = ["आजचे कमाल तापमान किती?", "संध्याकाळी पाऊस पडेल का?"]
            else:
                reply = (
                    f"In {loc_name}, current condition is '{desc}' with a precipitation rate of {precip} mm. "
                    f"{'Yes, rain is active or imminent. Please keep an umbrella handy!' if precip > 0 or 'rain' in desc.lower() else 'It is currently dry with no active rain.'}"
                )
                suggestions = ["Hourly forecast for today", "Will it rain this evening?"]

        else:
            if not _WEATHER_DOMAIN_KEYWORDS.search(query):
                if lang == "hi":
                    reply = (
                        f"मैं AtmosAI सहायक हूँ। अभी लाइव Gemini और Google Search ग्राउंडिंग के लिए GEMINI_API_KEY कॉन्फ़िगर नहीं है, "
                        f"लेकिन मैं {loc_name} का वास्तविक समय मौसम ({temp}°C, '{desc}') और AtmosAI प्रोजेक्ट की जानकारी साझा कर सकता हूँ।"
                    )
                    suggestions = [f"{loc_name} का तापमान कितना है?", "AtmosAI कैसे काम करता है?", "कल बारिश होगी?"]
                elif lang == "mr":
                    reply = (
                        f"मी AtmosAI सहाय्यक आहे. थेट Gemini आणि Google Search ग्राउंडिंगसाठी GEMINI_API_KEY सेट केलेली नाही, "
                        f"परंतु मी {loc_name} चे थेट हवामान ({temp}°C, '{desc}') व AtmosAI प्रकल्पाची माहिती देऊ शकतो."
                    )
                    suggestions = [f"{loc_name} चे तापमान किती आहे?", "AtmosAI कसे काम करते?", "उद्या पाऊस पडेल का?"]
                else:
                    reply = (
                        f"I am AtmosAI Assistant. Live Gemini & Google Search grounding is waiting for GEMINI_API_KEY in backend/.env, "
                        f"while real-time weather in {loc_name} ({temp}°C, {desc}) and AtmosAI project knowledge retrieval are active."
                    )
                    suggestions = [f"What is the temperature in {loc_name}?", "How does AtmosAI work?", "5-day forecast"]
            elif lang == "hi":
                reply = (
                    f"{loc_name} में वर्तमान तापमान {temp}°C (महसूस {feels_like}°C) है। "
                    f"आसमान की स्थिति '{desc}' है। आर्द्रता {humidity}% और हवा {wind} किमी/घंटा की गति से चल रही है।"
                )
                suggestions = ["किसानों के लिए सलाह", "यात्रा मौसम अपडेट", "5 दिनों का पूर्वानुमान"]
            elif lang == "mr":
                reply = (
                    f"{loc_name} मध्ये सध्याचे तापमान {temp}°C (जाणवणारे {feels_like}°C) आहे. "
                    f"हवामानाची स्थिती '{desc}' आहे. हवेतील आर्द्रता {humidity}% आणि वाऱ्याचा वेग {wind} किमी/तास आहे."
                )
                suggestions = ["शेतीविषयक सल्ला", "प्रवास हवामान सल्ला", "५ दिवसांचा अंदाज"]
            else:
                reply = (
                    f"The current temperature in {loc_name} is {temp}°C (feels like {feels_like}°C) with {desc}. "
                    f"Relative humidity is {humidity}% and wind speed is {wind} km/h."
                )
                suggestions = ["Agricultural advisory", "Travel conditions", "5-day forecast"]

        return ChatResponse(
            reply=localize_digits_text(reply, lang),
            language=lang,
            model="AtmosAI-GroundedCore (Safe)",
            grounded_facts={
                "temperature": temp,
                "apparent_temperature": feels_like,
                "description": desc,
                "precipitation": precip,
                "humidity": humidity,
                "wind_speed": wind,
                "location": loc_name,
            },
            suggestions=suggestions,
        )
