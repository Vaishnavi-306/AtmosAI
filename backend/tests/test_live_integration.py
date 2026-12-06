import pytest


@pytest.mark.asyncio
async def test_live_open_meteo_current_weather(client):
    """Integration test verifying live meteorological data from Open-Meteo for Pune, India."""
    # Coordinates for Pune: 18.5204° N, 73.8567° E
    response = await client.get("/api/v1/weather/current?latitude=18.5204&longitude=73.8567&language=hi")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["provider"] in ["open-meteo", "openweather"]
    assert isinstance(data["data"]["temperature"], (int, float))
    assert -50 <= data["data"]["temperature"] <= 60  # Physically realistic temperature
    assert len(data["data"]["weather_description"]) > 0


@pytest.mark.asyncio
async def test_live_open_meteo_forecast(client):
    """Integration test verifying live multi-day and hourly forecast from Open-Meteo."""
    response = await client.get("/api/v1/weather/forecast?latitude=28.6139&longitude=77.2090&days=3&language=en")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert len(data["data"]["hourly"]) > 0
    assert len(data["data"]["daily"]) == 3


@pytest.mark.asyncio
async def test_live_open_meteo_geocoding(client):
    """Integration test verifying live geocoding search for 'Mumbai'."""
    response = await client.get("/api/v1/locations/search?q=Mumbai&count=3&language=en")
    assert response.status_code == 200
    data = response.json()
    assert data["success"] is True
    assert data["data"]["count"] > 0
    first_result = data["data"]["results"][0]
    assert "mumbai" in first_result["name"].lower()
    assert first_result["country"] in ["India", "IN"]


@pytest.mark.asyncio
async def test_live_groq_chat_with_incomplete_and_typo_question(client):
    """Live integration test verifying Groq AI answers misspelled/incomplete queries with live Pune weather."""
    from backend.app.config import settings

    if not settings.GROQ_API_KEY.strip():
        pytest.skip("GROQ_API_KEY not configured")

    response = await client.post(
        "/api/v1/chat",
        json={
            "message": "netx day whether forcasting?",
            "language": "en",
            "latitude": 18.5204,
            "longitude": 73.8567,
            "location_name": "Pune",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert "Groq" in body["data"]["model"]
    assert "pune" in body["data"]["reply"].lower()
    assert len(body["data"]["reply"]) > 20


@pytest.mark.asyncio
async def test_live_groq_chat_ignores_dashboard_city_when_chat_mentions_other_city(client):
    """Verify asking about Pune while dashboard is on Ahmedabad answers about Pune (no Ahmedabad)."""
    from backend.app.config import settings

    if not settings.GROQ_API_KEY.strip():
        pytest.skip("GROQ_API_KEY not configured")

    response = await client.post(
        "/api/v1/chat",
        json={
            "message": "tempearture in pune",
            "language": "en",
            "latitude": 23.0225,
            "longitude": 72.5714,
            "location_name": "Ahmedabad",
        },
    )
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert "Groq" in body["data"]["model"]
    reply_lower = body["data"]["reply"].lower()
    assert "pune" in reply_lower
    assert "ahmedabad" not in reply_lower
