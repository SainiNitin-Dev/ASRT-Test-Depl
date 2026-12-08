import os
from pathlib import Path
import pytest
from httpx import ASGITransport, AsyncClient

# Isolate tests on an independent temporary SQLite database
TEST_DB = Path(__file__).parent / "test_asrt.db"
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{TEST_DB.as_posix()}"
os.environ["DATABASE_URL_SYNC"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["ASRT_ENV"] = "test"

from app.core.database import AsyncSessionLocal, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Base  # noqa: E402
from app.services.seed import ensure_structural_seed  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
async def setup_database():
    if TEST_DB.exists():
        TEST_DB.unlink()
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSessionLocal() as session:
        await ensure_structural_seed(session)
    yield
    await engine.dispose()
    if TEST_DB.exists():
        TEST_DB.unlink()


@pytest.mark.asyncio
async def test_health_endpoint():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database_connected"] is True
    assert body["arc_bot_dependency"] == "independent"


@pytest.mark.asyncio
async def test_homepage_payload_has_no_fabricated_entities():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.get("/api/v1/public/home")
    assert res.status_code == 200
    data = res.json()
    assert data["brand"]["organization_name"] == "ASRT"
    assert data["page"]["slug"] == "home"
    assert len(data["page"]["sections"]) == 9
    # Data integrity: never fabricate drivers, partners, sponsors, events, news, or deals
    assert data["featured_drivers"] == []
    assert data["featured_partners"] == []
    assert data["featured_sponsors"] == []
    assert data["latest_news"] == []
    assert data["upcoming_events"] == []
    assert data["featured_pit_stop_deals"] == []
    # Navigation strictly omits a separate About ASRT page
    nav_labels = [item["label"].lower() for item in data["navigation"]]
    assert "about" not in nav_labels
    assert "about asrt" not in nav_labels


@pytest.mark.asyncio
async def test_admin_cms_requires_authentication():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.patch(
            "/api/v1/cms/admin/brand",
            json={"tagline": "Unauthorized attempt"},
        )
    assert res.status_code == 401


@pytest.mark.asyncio
async def test_newsletter_requires_explicit_consent():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        bad = await client.post(
            "/api/v1/public/newsletter/subscribe",
            json={"email": "driver@example.com", "explicit_consent": False},
        )
        assert bad.status_code == 400

        good = await client.post(
            "/api/v1/public/newsletter/subscribe",
            json={"email": "driver@example.com", "explicit_consent": True},
        )
        assert good.status_code == 201
        assert good.json()["unsubscribe_token_issued"] is True


@pytest.mark.asyncio
async def test_enquiry_validation_and_submission():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        res = await client.post(
            "/api/v1/public/enquiries",
            json={
                "enquiry_type": "partnership",
                "sender_name": "Test Contact",
                "sender_email": "partner@example.com",
                "subject": "ASRT Partnership Inquiry",
                "message": "We would like to explore an official ASRT partnership.",
            },
        )
    assert res.status_code == 201
    assert res.json()["status"] == "received"


@pytest.mark.asyncio
async def test_steam_openid_url_and_capabilities():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        caps = await client.get("/api/v1/auth/capabilities")
        assert caps.status_code == 200
        assert caps.json()["arc_service_independent"] is True

        steam = await client.get("/api/v1/auth/steam/login-url")
        assert steam.status_code == 200
        assert "steamcommunity.com/openid/login" in steam.json()["authorization_url"]
