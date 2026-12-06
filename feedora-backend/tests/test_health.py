import httpx
import pytest

from app.config.database import db_manager, get_db
from app.main import app


@pytest.mark.asyncio
async def test_health_reports_connected_database(api_client):
    response = await api_client.get("/api/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["database"]["connected"] is True
    assert payload["database"]["name"]


@pytest.mark.asyncio
async def test_health_reports_degraded_when_database_disconnected():
    orig_client = db_manager.client
    orig_db = db_manager.database
    orig_overrides = dict(app.dependency_overrides)
    db_manager.client = None
    db_manager.database = None
    app.dependency_overrides.pop(get_db, None)
    try:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://testserver",
        ) as client:
            response = await client.get("/api/health")
        assert response.status_code == 200
        payload = response.json()
        assert payload["status"] == "degraded"
        assert payload["database"]["connected"] is False
    finally:
        db_manager.client = orig_client
        db_manager.database = orig_db
        app.dependency_overrides.clear()
        app.dependency_overrides.update(orig_overrides)
