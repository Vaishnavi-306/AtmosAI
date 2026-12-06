from backend.app.schemas.weather import CurrentWeatherData
from backend.app.schemas.forecast import ForecastData, DailyForecastItem
from backend.app.schemas.location import LocationResult
from backend.app.services.weather_service import weather_service
from backend.app.services.location_service import location_service


class MockWeatherProviderForChat:
    name = "mock-chat-provider"

    async def get_current_weather(self, latitude: float, longitude: float, language: str = "en"):
        desc = "हल्की बारिश" if language == "hi" else "हलका पाऊस" if language == "mr" else "Light rain"
        if abs(latitude - 19.07) < 0.5:
            loc, temp = "Mumbai", 31.0
        elif abs(latitude - 28.61) < 0.5:
            loc, temp = "Delhi", 22.0
        elif abs(latitude - 21.14) < 0.5:
            loc, temp = "Nagpur", 33.0
        else:
            loc, temp = "Pune", 26.0
        return CurrentWeatherData(
            latitude=latitude,
            longitude=longitude,
            location_name=loc,
            observation_time="2026-10-28T12:00:00Z",
            temperature=temp,
            apparent_temperature=temp + 1.0,
            relative_humidity=85.0,
            precipitation=3.2,
            weather_code=61,
            weather_description=desc,
            wind_speed=18.0,
            wind_direction=240.0,
            surface_pressure=1009.0,
            uv_index=3.0,
            provider="mock-chat-provider",
        )

    async def get_forecast(self, latitude: float, longitude: float, days: int = 7, language: str = "en"):
        return ForecastData(
            latitude=latitude,
            longitude=longitude,
            timezone="Asia/Kolkata",
            hourly=[],
            daily=[
                DailyForecastItem(
                    date="2026-10-28",
                    temperature_max=28.0,
                    temperature_min=22.0,
                    precipitation_sum=2.0,
                    precipitation_probability_max=70.0,
                    weather_code=61,
                    weather_description="Rain",
                ),
                DailyForecastItem(
                    date="2026-10-29",
                    temperature_max=29.0,
                    temperature_min=23.0,
                    precipitation_sum=5.0,
                    precipitation_probability_max=80.0,
                    weather_code=61,
                    weather_description="Rain showers",
                ),
            ],
            provider="mock-chat-provider",
        )

    async def search_locations(self, query: str, count: int = 10, language: str = "en"):
        q = query.lower()
        if "pune" in q:
            return [LocationResult(name="Pune", latitude=18.52, longitude=73.85, country="India")]
        if "mumbai" in q:
            return [LocationResult(name="Mumbai", latitude=19.07, longitude=72.87, country="India")]
        if "delhi" in q:
            return [LocationResult(name="Delhi", latitude=28.61, longitude=77.21, country="India")]
        if "nagpur" in q:
            return [LocationResult(name="Nagpur", latitude=21.15, longitude=79.09, country="India")]
        return []

    async def get_alerts(self, latitude: float, longitude: float, language: str = "en"):
        return []


async def test_chat_without_location(client):
    # Without coordinates or location
    payload = {"message": "Is it going to rain?", "language": "en"}
    response = await client.post("/api/v1/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "city" in data["data"]["reply"].lower() or "coordinates" in data["data"]["reply"].lower()
    assert len(data["data"]["suggestions"]) > 0


async def test_chat_with_grounded_weather_hindi(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    payload = {
        "message": "क्या अभी बारिश हो रही है?",
        "language": "hi",
        "latitude": 18.52,
        "longitude": 73.85,
        "location_name": "Pune",
    }
    response = await client.post("/api/v1/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["language"] == "hi"
    assert "Pune" in data["data"]["reply"] or "बारिश" in data["data"]["reply"]


async def test_chat_agri_advisory_marathi(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    payload = {
        "message": "शेतीमध्ये आज औषध फवारणी करावी का?",
        "language": "mr",
        "latitude": 18.52,
        "longitude": 73.85,
        "location_name": "Pune",
    }
    response = await client.post("/api/v1/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["language"] == "mr"
    assert "फवारणी" in data["data"]["reply"]


async def test_chat_clothing_advisory(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    payload = {
        "message": "What should I wear today in Pune?",
        "language": "en",
    }
    response = await client.post("/api/v1/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "clothing advice" in data["data"]["reply"].lower() or "umbrella" in data["data"]["reply"].lower() or "wear" in data["data"]["reply"].lower()


async def test_chat_city_comparison(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    payload = {
        "message": "Compare Pune and Mumbai",
        "language": "en",
    }
    response = await client.post("/api/v1/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "pune" in data["data"]["reply"].lower()
    assert "mumbai" in data["data"]["reply"].lower()


async def test_chat_outdoor_advice(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    payload = {
        "message": "Is it a good time to go outside in Pune?",
        "language": "en",
    }
    response = await client.post("/api/v1/chat", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert "outdoor" in data["data"]["reply"].lower() or "pune" in data["data"]["reply"].lower()


async def test_chat_uses_selected_dashboard_city_across_cities(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    cases = [
        ("Pune", 18.52, 73.85, 26.0),
        ("Mumbai", 19.07, 72.87, 31.0),
        ("Delhi", 28.61, 77.21, 22.0),
        ("Nagpur", 21.15, 79.09, 33.0),
    ]
    for city, lat, lon, expected_temp in cases:
        response = await client.post(
            "/api/v1/chat",
            json={
                "message": "What is the temperature right now?",
                "language": "en",
                "latitude": lat,
                "longitude": lon,
                "location_name": city,
            },
        )
        assert response.status_code == 200
        reply = response.json()["data"]["reply"]
        assert city in reply
        assert str(expected_temp) in reply
        assert "Ahmedabad" not in reply

    # Also verify location_name alone (when coords are omitted) resolves Nagpur cleanly
    resp_no_coords = await client.post(
        "/api/v1/chat",
        json={"message": "What is the temperature right now?", "language": "en", "location_name": "Nagpur"},
    )
    assert resp_no_coords.status_code == 200
    assert "Nagpur" in resp_no_coords.json()["data"]["reply"]


async def test_chat_unavailable_city_returns_safe_message(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    response = await client.post(
        "/api/v1/chat",
        json={"message": "What is the temperature right now?", "language": "en", "location_name": "UnknownTown"},
    )
    assert response.status_code == 200
    reply = response.json()["data"]["reply"]
    assert "UnknownTown" in reply
    assert "unavailable" in reply.lower()
    assert "Ahmedabad" not in reply


async def test_chat_atmosai_project_knowledge_retrieval(client):
    for lang, msg in [
        ("en", "How does AtmosAI architecture and caching work?"),
        ("hi", "AtmosAI प्रोजेक्ट और कैश कैसे काम करता है?"),
        ("mr", "AtmosAI प्रकल्प आणि API बद्दल माहिती द्या"),
    ]:
        resp = await client.post("/api/v1/chat", json={"message": msg, "language": lang})
        assert resp.status_code == 200
        body = resp.json()["data"]
        assert body["language"] == lang
        assert body["model"] == "AtmosAI-ProjectRAG"
        assert body["grounded_facts"] and body["grounded_facts"]["project_sources"]
        assert "FastAPI" in body["reply"] or "AtmosAI" in body["reply"]


async def test_gemini_assistant_search_grounding_and_project_rag(client, monkeypatch):
    from unittest.mock import AsyncMock, MagicMock
    import httpx
    from backend.app.config import settings
    from backend.app.services.chat_service import chat_service

    mock_http = AsyncMock(spec=httpx.AsyncClient)
    captured = {}

    async def fake_post(url, json=None, headers=None, timeout=None):
        captured["url"] = url
        captured["json"] = json
        captured["headers"] = headers
        resp = MagicMock(spec=httpx.Response)
        resp.status_code = 200
        resp.json.return_value = {
            "candidates": [
                {
                    "content": {
                        "parts": [
                            {
                                "text": "AtmosAI uses FastAPI and Open-Meteo for live forecasting, and Barometers measure air pressure."
                            }
                        ]
                    },
                    "groundingMetadata": {
                        "webSearchQueries": ["who invented barometer"],
                        "groundingChunks": [
                            {"web": {"title": "Barometer History", "uri": "https://example.org/barometer"}}
                        ],
                    },
                }
            ]
        }
        return resp

    mock_http.post.side_effect = fake_post
    monkeypatch.setattr(settings, "GROQ_API_KEY", "")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test_gemini_key_12345")
    monkeypatch.setattr(chat_service.gemini_assistant, "_external_client", mock_http)

    resp = await client.post(
        "/api/v1/chat",
        json={
            "message": "Who invented the barometer and what tech stack does AtmosAI use?",
            "language": "en",
        },
    )
    assert resp.status_code == 200
    data = resp.json()["data"]
    assert "Barometers measure air pressure" in data["reply"]
    assert "Search Grounded" in data["model"]
    assert data["grounded_facts"]["search_sources"][0]["uri"] == "https://example.org/barometer"
    assert data["grounded_facts"]["project_sources"]
    assert captured["headers"]["x-goog-api-key"] == "test_gemini_key_12345"
    assert "test_gemini_key_12345" not in captured["url"]
    assert captured["json"]["tools"]

    # Also verify graceful fallback to SafeAIAssistant if Gemini fails without leaking key
    mock_http.post.side_effect = RuntimeError("upstream failed key=test_gemini_key_12345")
    fallback_resp = await client.post(
        "/api/v1/chat",
        json={"message": "What are the AtmosAI endpoints?", "language": "hi"},
    )
    assert fallback_resp.status_code == 200
    assert fallback_resp.json()["data"]["model"] == "AtmosAI-ProjectRAG"
    assert "test_gemini_key_12345" not in fallback_resp.json()["data"]["reply"]


async def test_sunrise_sunset_and_digits_localization_in_ai(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    en_res = await client.post("/api/v1/chat", json={"message": "Sunrise and sunset time?", "language": "en", "location_name": "Pune"})
    assert "AM" in en_res.json()["data"]["reply"] and "PM" in en_res.json()["data"]["reply"]

    hi_res = await client.post("/api/v1/chat", json={"message": "सूर्योदय और सूर्यास्त कब है?", "language": "hi", "location_name": "Pune"})
    hi_reply = hi_res.json()["data"]["reply"]
    assert "पूर्वाह्न" in hi_reply and "अपराह्न" in hi_reply
    assert "०६" in hi_reply

    mr_res = await client.post("/api/v1/chat", json={"message": "सूर्योदय आणि सूर्यास्ताची वेळ?", "language": "mr", "location_name": "Pune"})
    mr_reply = mr_res.json()["data"]["reply"]
    assert "म.पू." in mr_reply and "म.उ." in mr_reply
    assert "०६" in mr_reply


async def test_groq_assistant_handles_incomplete_typos_and_full_context(client, monkeypatch):
    from unittest.mock import AsyncMock, MagicMock
    import httpx
    from backend.app.config import settings
    from backend.app.services.chat_service import chat_service

    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    mock_http = AsyncMock(spec=httpx.AsyncClient)
    captured = {}

    async def fake_post(url, json=None, headers=None, timeout=None):
        captured["url"] = url
        captured["json"] = json
        captured["headers"] = headers
        resp = MagicMock(spec=httpx.Response)
        resp.status_code = 200
        resp.json.return_value = {
            "model": "openai/gpt-oss-120b",
            "choices": [
                {
                    "message": {
                        "role": "assistant",
                        "content": "Tomorrow in Pune, expect Rain showers with temperatures from 23°C to 29°C and 80% rain probability.",
                    }
                }
            ],
        }
        return resp

    mock_http.post.side_effect = fake_post
    monkeypatch.setattr(settings, "GROQ_API_KEY", "gsk_test_mock_key_999")
    monkeypatch.setattr(settings, "GROQ_MODEL_NAME", "openai/gpt-oss-120b")
    monkeypatch.setattr(chat_service.groq_assistant, "_external_client", mock_http)

    resp = await client.post(
        "/api/v1/chat",
        json={
            "message": "netx day whether forcasting?",
            "language": "en",
            "latitude": 18.52,
            "longitude": 73.85,
            "location_name": "Pune",
            "history": [{"role": "user", "content": "Pune weather"}],
        },
    )
    assert resp.status_code == 200
    body = resp.json()["data"]
    assert "Groq" in body["model"]
    assert "Pune" in body["reply"]
    assert captured["headers"]["Authorization"] == "Bearer gsk_test_mock_key_999"
    sys_msg = captured["json"]["messages"][0]["content"]
    assert "WEATHER_CONTEXT" in sys_msg
    assert "2026-10-29" in sys_msg
    assert "ATMOSAI_KNOWLEDGE" in sys_msg
    assert captured["json"]["messages"][1]["content"] == "Pune weather"

    # Error path must fall back without leaking API key
    mock_http.post.side_effect = RuntimeError("failed gsk_test_mock_key_999")
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    fb = await client.post(
        "/api/v1/chat",
        json={"message": "temp?", "language": "en", "location_name": "Pune"},
    )
    assert fb.status_code == 200
    assert "gsk_test_mock_key_999" not in fb.json()["data"]["reply"]


async def test_chat_mentioned_city_overrides_dashboard_city(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    # Dashboard is set to Ahmedabad, but user explicitly asks about Pune with a typo
    for query in [
        "tempearture in pune",
        "pune netx day whether forcasting",
        "पुणे में मौसम कैसा है?",
    ]:
        resp = await client.post(
            "/api/v1/chat",
            json={
                "message": query,
                "language": "en",
                "latitude": 23.0225,
                "longitude": 72.5714,
                "location_name": "Ahmedabad",
            },
        )
        assert resp.status_code == 200
        reply = resp.json()["data"]["reply"]
        assert "Pune" in reply
        assert "Ahmedabad" not in reply

    # Unresolvable city mentioned in chat must NOT fall back to dashboard Ahmedabad
    missing_resp = await client.post(
        "/api/v1/chat",
        json={
            "message": "temperature in UnknownFantasyCityXYZ",
            "language": "en",
            "latitude": 23.0225,
            "longitude": 72.5714,
            "location_name": "Ahmedabad",
        },
    )
    assert missing_resp.status_code == 200
    missing_reply = missing_resp.json()["data"]["reply"]
    assert "UnknownFantasyCityXYZ" in missing_reply
    assert "Ahmedabad" not in missing_reply
