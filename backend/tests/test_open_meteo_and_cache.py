"""Unit Tests for Open-Meteo Provider & Alert Hazard Derivation."""

from unittest.mock import AsyncMock, MagicMock
import httpx
import pytest

from backend.app.providers.open_meteo import OpenMeteoProvider
from backend.app.utils.exceptions import (
    InvalidParameterError,
    RateLimitExceededError,
    WeatherProviderError,
)


def _mock_resp(status_code: int, payload=None, text: str = ""):
    resp = MagicMock(spec=httpx.Response)
    resp.status_code = status_code
    resp.text = text
    resp.json.return_value = payload if payload is not None else {}
    return resp


@pytest.mark.asyncio
async def test_open_meteo_current_and_forecast_and_alerts():
    mock_client = AsyncMock(spec=httpx.AsyncClient)

    async def side_effect(url, params=None, timeout=None):
        if "geocoding" in url:
            return _mock_resp(200, {
                "results": [
                    {
                        "id": 1,
                        "name": "Pune",
                        "latitude": 18.5204,
                        "longitude": 73.8567,
                        "elevation": 560.0,
                        "country": "India",
                        "admin1": "Maharashtra",
                        "country_code": "IN",
                    }
                ]
            })
        if "current" in (params or {}):
            return _mock_resp(200, {
                "latitude": 18.5204,
                "longitude": 73.8567,
                "current": {
                    "time": "2026-12-06T09:00",
                    "temperature_2m": 29.4,
                    "apparent_temperature": 30.1,
                    "relative_humidity_2m": 58,
                    "precipitation": 0.0,
                    "weather_code": 2,
                    "surface_pressure": 1012.5,
                    "wind_speed_10m": 11.2,
                    "wind_direction_10m": 210,
                },
                "daily": {
                    "sunrise": ["2026-12-06T06:45"],
                    "sunset": ["2026-12-06T17:55"],
                    "uv_index_max": [6.5],
                },
            })
        return _mock_resp(200, {
            "latitude": 18.5204,
            "longitude": 73.8567,
            "timezone": "Asia/Kolkata",
            "hourly": {
                "time": ["2026-12-06T10:00", "2026-12-06T11:00"],
                "temperature_2m": [28.0, 30.0],
                "precipitation_probability": [20, 60],
                "precipitation": [0.0, 2.5],
                "weather_code": [2, 65],
                "wind_speed_10m": [10.0, 18.0],
            },
            "daily": {
                "time": ["2026-12-06", "2026-12-07", "2026-12-08"],
                "weather_code": [65, 95, 0],
                "temperature_2m_max": [31.0, 33.0, 43.0],
                "temperature_2m_min": [21.0, 22.0, 27.0],
                "precipitation_sum": [55.0, 12.0, 0.0],
                "precipitation_probability_max": [90, 75, 5],
            },
        })

    mock_client.get.side_effect = side_effect
    provider = OpenMeteoProvider(client=mock_client)

    curr = await provider.get_current_weather(18.5204, 73.8567, language="mr")
    assert curr.temperature == 29.4
    assert curr.weather_description == "अंशतः ढगाळ"

    locs = await provider.search_locations("Pune", count=3, language="en")
    assert len(locs) == 1
    assert locs[0].name == "Pune"

    alerts = await provider.get_alerts(18.5204, 73.8567, language="hi")
    assert len(alerts) == 3  # Heavy rain + Thunderstorm + Heatwave (>=42C)
    titles = " ".join(a.title for a in alerts)
    assert "भारी बारिश" in titles
    assert "आकाशीय बिजली" in titles
    assert "लू" in titles


@pytest.mark.asyncio
async def test_open_meteo_error_paths():
    mock_client = AsyncMock(spec=httpx.AsyncClient)
    provider = OpenMeteoProvider(client=mock_client)

    mock_client.get.return_value = _mock_resp(429)
    with pytest.raises(RateLimitExceededError):
        await provider.get_current_weather(18.52, 73.85)

    mock_client.get.return_value = _mock_resp(400, text="Bad latitude")
    with pytest.raises(InvalidParameterError):
        await provider.get_current_weather(18.52, 73.85)

    mock_client.get.return_value = _mock_resp(200, {"error": True, "reason": "Coordinate error"})
    with pytest.raises(WeatherProviderError):
        await provider.get_current_weather(18.52, 73.85)

    mock_client.get.side_effect = httpx.TimeoutException("timeout")
    with pytest.raises(WeatherProviderError):
        await provider.get_current_weather(18.52, 73.85)

    mock_client.get.side_effect = httpx.ConnectError("connect fail")
    with pytest.raises(WeatherProviderError):
        await provider.get_current_weather(18.52, 73.85)
