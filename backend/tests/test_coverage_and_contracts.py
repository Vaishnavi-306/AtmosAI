"""Additional coverage tests for OpenWeather alerts/error paths, FastAPI handlers, and ChatService."""

from unittest.mock import AsyncMock, MagicMock
import httpx
import pytest
from starlette.testclient import TestClient

from backend.app.config import settings
from backend.app.main import app, rate_limiter
from backend.app.providers.openweather import OpenWeatherProvider
from backend.app.services.chat_service import chat_service
from backend.app.services.location_service import location_service
from backend.app.services.weather_service import weather_service
from backend.app.utils.exceptions import (
    InvalidParameterError,
    LocationNotFoundError,
    WeatherProviderError,
)
from backend.tests.test_chat import MockWeatherProviderForChat


def _ow_resp(status_code: int, payload=None, text: str = ""):
    resp = MagicMock(spec=httpx.Response)
    resp.status_code = status_code
    resp.text = text
    resp.json.return_value = payload if payload is not None else {}
    return resp


@pytest.mark.asyncio
async def test_openweather_alerts_and_condition_translations(monkeypatch):
    monkeypatch.setattr(settings, "WEATHER_API_KEY", "secret_test_key_123456")

    mock_client = AsyncMock(spec=httpx.AsyncClient)
    mock_client.get.return_value = _ow_resp(200, {
        "cod": "200",
        "list": [
            {
                "dt_txt": "2026-12-06 12:00:00",
                "main": {"temp": 43.5},
                "weather": [{"id": 201, "description": "thunderstorm with rain"}],
                "wind": {"speed": 6.0},
                "pop": 0.9,
                "rain": {"3h": 55.0},
            },
            {
                "dt_txt": "2026-12-07 12:00:00",
                "main": {"temp": 30.0},
                "weather": [{"id": 300, "description": "drizzle"}],
                "wind": {"speed": 3.0},
                "pop": 0.3,
                "rain": {},
            },
            {
                "dt_txt": "2026-12-08 12:00:00",
                "main": {"temp": 1.0},
                "weather": [{"id": 601, "description": "snow"}],
                "wind": {"speed": 2.0},
                "pop": 0.4,
                "rain": {},
            },
        ],
        "city": {"coord": {"lat": 18.52, "lon": 73.85}, "timezone": 19800},
    })

    provider = OpenWeatherProvider(client=mock_client)
    alerts_en = await provider.get_alerts(18.52, 73.85, language="en")
    assert len(alerts_en) == 3  # Heavy rain + Thunderstorm + Heatwave
    alerts_hi = await provider.get_alerts(18.52, 73.85, language="hi")
    assert len(alerts_hi) == 3
    alerts_mr = await provider.get_alerts(18.52, 73.85, language="mr")
    assert len(alerts_mr) == 3

    # Verify condition mappings for 7xx / 801 / 802 / 803 / 804
    assert provider._translate_condition(741, "fog", "hi") == "कोहरा / धुंध"
    assert provider._translate_condition(801, "few clouds", "mr") == "हलके ढग"
    assert provider._translate_condition(802, "scattered clouds", "mr") == "अंशतः ढगाळ"
    assert provider._translate_condition(803, "broken clouds", "hi") == "बादलों से घिरा"
    assert provider._translate_condition(804, "overcast clouds", "mr") == "पूर्ण ढगाळ"


@pytest.mark.asyncio
async def test_openweather_error_redaction_and_http_statuses(monkeypatch):
    monkeypatch.setattr(settings, "WEATHER_API_KEY", "SUPER_SECRET_OW_KEY")
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    provider = OpenWeatherProvider(client=mock_client)

    mock_client.get.return_value = _ow_resp(404)
    with pytest.raises(LocationNotFoundError):
        await provider.get_current_weather(18.52, 73.85)

    mock_client.get.return_value = _ow_resp(400, text="bad params")
    with pytest.raises(InvalidParameterError):
        await provider.get_current_weather(18.52, 73.85)

    mock_client.get.side_effect = httpx.ConnectError("connection lost")
    with pytest.raises(WeatherProviderError):
        await provider.get_current_weather(18.52, 73.85)

    mock_client.get.side_effect = RuntimeError("url failed appid=SUPER_SECRET_OW_KEY")
    with pytest.raises(WeatherProviderError) as exc:
        await provider.get_current_weather(18.52, 73.85)
    assert "SUPER_SECRET_OW_KEY" not in exc.value.message
    assert "[REDACTED]" in exc.value.message


def test_lifespan_and_error_handlers():
    rate_limiter.clear()
    with TestClient(app, raise_server_exceptions=False) as tc:
        r_health = tc.get("/api/v1/health")
        assert r_health.status_code == 200

        # 404 StarletteHTTPException envelope
        r_404 = tc.get("/api/v1/nonexistent-endpoint")
        assert r_404.status_code == 404
        assert r_404.json()["success"] is False

        # Trigger unhandled exception handler safely without leaking details
        async def boom():
            raise RuntimeError("sensitive internal trace path C:\\secret\\key")

        app.add_api_route("/api/v1/_test_boom", boom, methods=["GET"])
        r_500 = tc.get("/api/v1/_test_boom")
        assert r_500.status_code == 500
        body = r_500.json()
        assert body["success"] is False
        assert body["error"] == "Internal Server Error"
        assert "C:\\secret\\key" not in str(body)


@pytest.mark.asyncio
async def test_chat_service_extraction_patterns_and_simple_intent(client, monkeypatch):
    mock = MockWeatherProviderForChat()
    monkeypatch.setattr(weather_service, "provider", mock)
    monkeypatch.setattr(location_service, "provider", mock)

    assert chat_service._extract_cities("Pune vs Mumbai") == ["Pune", "Mumbai"]
    assert chat_service._extract_cities("compare with Mumbai", default_location="Pune") == ["Pune", "Mumbai"]
    assert chat_service._extract_cities("पुणे में मौसम") == ["पुणे"]

    # Simple explanation intent in EN/HI/MR + fallback general summary
    for lang, msg in [
        ("en", "Explain today's weather in simple terms"),
        ("hi", "आज का मौसम सरल शब्दों में बताओ"),
        ("mr", "आजचे हवामान सोप्या भाषेत सांगा"),
        ("en", "Tell me about weather in Pune"),
        ("hi", "पुणे का हाल बताएं"),
        ("mr", "पुणे हवामान माहिती द्या"),
    ]:
        resp = await client.post("/api/v1/chat", json={
            "message": msg,
            "language": lang,
            "latitude": 18.52,
            "longitude": 73.85,
            "location_name": "Pune",
        })
        assert resp.status_code == 200
        assert resp.json()["success"] is True
