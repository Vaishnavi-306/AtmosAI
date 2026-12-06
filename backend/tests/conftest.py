import pytest
from httpx import AsyncClient, ASGITransport
from backend.app.config import settings
from backend.app.main import app
from backend.app.database.cache import weather_cache


@pytest.fixture(autouse=True)
def isolate_env_and_cache(request, monkeypatch):
    """Clear in-memory cache and disable live external LLM keys in offline unit tests."""
    if not request.node.name.startswith("test_live"):
        monkeypatch.setattr(settings, "AI_PROVIDER", "mock")
        monkeypatch.setattr(settings, "GROQ_API_KEY", "")
        monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    weather_cache.clear()
    yield
    weather_cache.clear()


@pytest.fixture
async def client():
    """Asynchronous HTTPX test client using ASGITransport."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as ac:
        yield ac
