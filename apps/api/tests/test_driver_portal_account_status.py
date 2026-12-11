from datetime import datetime, timedelta, timezone

import pytest
from httpx import ASGITransport, AsyncClient

from app.api.v1 import driver_portal
from app.core import access_policy
from app.core.config import get_settings
from app.core.database import AsyncSessionLocal
from app.core.security import create_access_token
from app.main import app
from app.models.drivers import DriverProfile
from app.models.users import User


VERIFIED_AT = datetime(2026, 12, 10, 8, 30, tzinfo=timezone.utc)


@pytest.fixture
async def portal_account():
    async with AsyncSessionLocal() as db:
        account = User(display_name="Connected Accounts Test Driver", role="driver", is_active=True)
        db.add(account)
        await db.flush()
        driver = DriverProfile(
            user_id=account.id,
            slug="connected-accounts-test-driver",
            racing_name="Connected Accounts Test Driver",
        )
        db.add(driver)
        await db.commit()
        user_id, driver_id = account.id, driver.id

    try:
        token = create_access_token(subject=user_id, role="driver")
        async with AsyncClient(
            transport=ASGITransport(app=app),
            base_url="http://test",
            headers={"Authorization": f"Bearer {token}"},
        ) as client:
            yield client, driver_id
    finally:
        async with AsyncSessionLocal() as db:
            await db.delete(await db.get(DriverProfile, driver_id))
            await db.delete(await db.get(User, user_id))
            await db.commit()


async def update_account(driver_id: str, **fields):
    async with AsyncSessionLocal() as db:
        driver = await db.get(DriverProfile, driver_id)
        for name, value in fields.items():
            setattr(driver, name, value)
        await db.commit()


async def dashboard(client: AsyncClient):
    response = await client.get("/api/v1/driver/dashboard")
    assert response.status_code == 200
    return response.json()


def freeze_account_clock(monkeypatch: pytest.MonkeyPatch, instant: datetime) -> None:
    class FixedClock(datetime):
        @classmethod
        def now(cls, tz=None):
            return instant.astimezone(tz) if tz else instant.replace(tzinfo=None)

    monkeypatch.setattr(access_policy, "datetime", FixedClock)
    monkeypatch.setattr(driver_portal, "datetime", FixedClock)


async def test_dashboard_separates_steam_connection_from_identity_verification(portal_account):
    client, driver_id = portal_account
    await update_account(driver_id, steam_verified_at=VERIFIED_AT, discord_username="display_name_only")
    accounts = (await dashboard(client))["connected_accounts"]
    assert accounts["steam"]["connected"] is False
    assert accounts["steam"]["verified_ownership"] is False
    assert accounts["steam"]["verified_at"] is None
    assert accounts["discord"]["connected"] is False
    assert accounts["discord"]["membership_status"] == "not_connected"
    assert accounts["discord"]["linked_at"] is None
    assert accounts["discord"]["discord_server_member_verified"] is False
    assert accounts["discord"]["verification_expires_at"] is None

    await update_account(driver_id, steam_id_64="76561198010099087", steam_verified_at=None)
    steam = (await dashboard(client))["connected_accounts"]["steam"]
    assert steam["connected"] is True
    assert steam["verified_ownership"] is False
    assert steam["verified_at"] is None

    await update_account(driver_id, steam_verified_at=VERIFIED_AT)
    steam = (await dashboard(client))["connected_accounts"]["steam"]
    assert steam["connected"] is True
    assert steam["verified_ownership"] is True
    verification_time = datetime.fromisoformat(steam["verified_at"])
    assert verification_time == VERIFIED_AT
    assert verification_time.utcoffset() == timedelta(0)

    await update_account(driver_id, steam_import_source="simulated_local_test")
    simulated = (await dashboard(client))["connected_accounts"]["steam"]
    assert simulated["connected"] is True
    assert simulated["verified_ownership"] is False
    assert simulated["verified_at"] is None


async def test_dashboard_discord_verification_expires_at_the_shared_access_cutoff(
    monkeypatch, portal_account
):
    client, driver_id = portal_account
    linked_at = VERIFIED_AT - timedelta(hours=1)
    ttl_hours = max(1, get_settings().discord_membership_verification_ttl_hours)
    expires_at = VERIFIED_AT + timedelta(hours=ttl_hours)
    freeze_account_clock(monkeypatch, expires_at - timedelta(microseconds=1))

    await update_account(
        driver_id,
        steam_id_64="76561198010099088",
        steam_verified_at=linked_at,
        discord_user_id="999100222333444555",
        discord_username="linked_test_driver",
        discord_linked_at=linked_at,
    )

    # Linking alone, incomplete verification, and a revoked flag with an old timestamp
    # must each show that a membership check is needed.
    for persisted_flag, persisted_timestamp in ((False, None), (True, None), (False, VERIFIED_AT)):
        await update_account(
            driver_id,
            discord_server_member_verified=persisted_flag,
            discord_server_verified_at=persisted_timestamp,
        )
        result = await dashboard(client)
        discord = result["connected_accounts"]["discord"]
        assert discord["connected"] is True
        assert datetime.fromisoformat(discord["linked_at"]) == linked_at
        assert discord["membership_status"] == "verification_required"
        assert discord["discord_server_member_verified"] is False
        assert discord["verification_expires_at"] is None
        assert result["social_access"] is False

    await update_account(
        driver_id,
        discord_server_member_verified=True,
        discord_server_verified_at=VERIFIED_AT,
    )
    before_expiry = await dashboard(client)
    discord = before_expiry["connected_accounts"]["discord"]
    assert discord["membership_status"] == "verified"
    assert discord["discord_server_member_verified"] is True
    assert datetime.fromisoformat(discord["verified_at"]) == VERIFIED_AT
    assert datetime.fromisoformat(discord["verification_expires_at"]) == expires_at
    assert before_expiry["social_access"] is True
    assert (await client.get("/api/v1/social/friends")).status_code == 200

    await update_account(driver_id, steam_verified_at=None)
    discord_only = await dashboard(client)
    assert discord_only["connected_accounts"]["discord"]["membership_status"] == "verified"
    assert discord_only["social_access"] is False
    await update_account(driver_id, steam_verified_at=linked_at)

    freeze_account_clock(monkeypatch, expires_at)
    at_expiry = await dashboard(client)
    discord = at_expiry["connected_accounts"]["discord"]
    assert discord["connected"] is True
    assert discord["membership_status"] == "expired"
    assert discord["discord_server_member_verified"] is False
    assert datetime.fromisoformat(discord["verified_at"]) == VERIFIED_AT
    assert datetime.fromisoformat(discord["verification_expires_at"]) == expires_at
    assert at_expiry["social_access"] is False
    session = (await client.get("/api/v1/auth/me")).json()
    assert session["access_state"] == "steam_only"
    assert session["driver"]["discord_server_member_verified"] is False
    assert (await client.get("/api/v1/social/friends")).status_code == 403
