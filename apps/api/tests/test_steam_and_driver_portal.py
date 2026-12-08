from datetime import datetime, timedelta, timezone
from urllib.parse import parse_qs, urlparse

from httpx import ASGITransport, AsyncClient, Request, Response
import pytest
from sqlalchemy import delete, select

from app.api.v1 import auth as auth_module
from app.core.database import AsyncSessionLocal
from app.core.middleware import rate_limiter
from app.core.security import create_access_token, hash_password
from app.main import app
from app.models.drivers import (
    DriverNotification,
    DriverProfile,
    DriverSimulatorProfile,
    TeamMembershipRequest,
)
from app.models.racing import EventEntry, RacingEvent
from app.models.users import AdminAuditLog, User
from app.services.steam import (
    SteamAuthError,
    SteamPublicProfile,
    verify_steam_openid_callback,
)


@pytest.mark.asyncio
async def test_steam_openid_cryptographic_verification_unit():
    # 1. Valid Steam check_authentication response -> extracts 17-digit SteamID64
    async def mock_valid_transport(request: Request) -> Response:
        assert request.method == "POST"
        assert b"openid.mode=check_authentication" in request.content
        return Response(200, text="ns:http://specs.openid.net/auth/2.0\nis_valid:true\n")

    from httpx import MockTransport

    async with AsyncClient(transport=MockTransport(mock_valid_transport)) as client:
        steam_id = await verify_steam_openid_callback(
            {
                "openid.mode": "id_res",
                "openid.claimed_id": "https://steamcommunity.com/openid/id/76561198012345678",
                "openid.sig": "mock-sig",
            },
            http_client=client,
        )
    assert steam_id == "76561198012345678"

    # 2. Forged signature -> Steam returns is_valid:false -> rejected
    async def mock_invalid_transport(_request: Request) -> Response:
        return Response(200, text="ns:http://specs.openid.net/auth/2.0\nis_valid:false\n")

    async with AsyncClient(transport=MockTransport(mock_invalid_transport)) as client:
        with pytest.raises(SteamAuthError) as exc_info:
            await verify_steam_openid_callback(
                {
                    "openid.mode": "id_res",
                    "openid.claimed_id": "https://steamcommunity.com/openid/id/76561198012345678",
                },
                http_client=client,
            )
    assert exc_info.value.code == "invalid_signature"

    # 3. Cancelled by user -> clean cancelled error
    with pytest.raises(SteamAuthError) as cancel_exc:
        await verify_steam_openid_callback({"openid.mode": "cancel"})
    assert cancel_exc.value.code == "cancelled"


@pytest.mark.asyncio
async def test_steam_login_callback_duplicate_prevention_onboarding_portal_and_admin_review(
    monkeypatch,
):
    rate_limiter.clear()
    test_steam_id = "76561198099887766"

    async def fake_verify(query_params, **_kwargs):
        if query_params.get("openid.mode") == "cancel":
            raise SteamAuthError("cancelled", "User cancelled")
        return test_steam_id

    async def fake_import(steam_id_64, **_kwargs):
        return SteamPublicProfile(
            steam_id_64=steam_id_64,
            profile_url=f"https://steamcommunity.com/profiles/{steam_id_64}",
            display_name="Apex India",
            avatar_url="https://avatars.steamstatic.com/example.jpg",
            country_code="IN",
            import_source="steam_web_api",
            notes="Mocked official Steam Web API response for unit test",
        )

    monkeypatch.setattr(auth_module, "verify_steam_openid_callback", fake_verify)
    monkeypatch.setattr(auth_module, "fetch_steam_public_profile", fake_import)

    # Seed an open racing event and an owner account for full E2E verification
    async with AsyncSessionLocal() as db:
        owner = (
            await db.execute(select(User).where(User.email == "portal-owner@asrt.local"))
        ).scalar_one_or_none()
        if owner is None:
            owner = User(
                email="portal-owner@asrt.local",
                password_hash=hash_password("PortalOwnerPass!2026"),
                display_name="Portal Owner",
                role="owner",
                is_active=True,
            )
            db.add(owner)
        evt = RacingEvent(
            slug="portal-e2e-monza",
            title="ASRT Monza Open Test",
            simulator="acc",
            track_name="Monza",
            car_class="GT3",
            status="registration_open",
            max_entries=30,
            starts_at=datetime.now(timezone.utc) + timedelta(days=5),
        )
        db.add(evt)
        await db.commit()
        owner_id, evt_id = owner.id, evt.id

    owner_jwt = create_access_token(subject=owner_id, role="owner")
    transport = ASGITransport(app=app)
    try:
        async with AsyncClient(
            transport=transport, base_url="http://test", follow_redirects=False
        ) as client:
            # 1. Start Steam OpenID login -> 302 to Steam + sets signed state cookie
            start = await client.get("/api/v1/auth/steam/login")
            assert start.status_code == 302
            loc = start.headers["location"]
            assert loc.startswith("https://steamcommunity.com/openid/login?")
            return_to = parse_qs(urlparse(loc).query)["openid.return_to"][0]
            state_nonce = parse_qs(urlparse(return_to).query)["state"][0]

            # 2. Forged state rejected cleanly
            bad_state = await client.get(
                "/api/v1/auth/steam/callback?state=forged_nonce&openid.mode=id_res"
            )
            assert bad_state.status_code == 302
            assert "reason=invalid_state" in bad_state.headers["location"]

            # 3. Cancelled login handled gracefully
            start2 = await client.get("/api/v1/auth/steam/login")
            nonce2 = parse_qs(
                urlparse(parse_qs(urlparse(start2.headers["location"]).query)["openid.return_to"][0]).query
            )["state"][0]
            cancelled = await client.get(
                f"/api/v1/auth/steam/callback?state={nonce2}&openid.mode=cancel"
            )
            assert cancelled.status_code == 302
            assert "auth_status=cancelled" in cancelled.headers["location"]

            # 4. Successful first-time Steam login -> creates User + DriverProfile + HttpOnly session cookie
            start3 = await client.get("/api/v1/auth/steam/login")
            nonce3 = parse_qs(
                urlparse(parse_qs(urlparse(start3.headers["location"]).query)["openid.return_to"][0]).query
            )["state"][0]
            cb = await client.get(
                f"/api/v1/auth/steam/callback?state={nonce3}&openid.mode=id_res&openid.claimed_id=https://steamcommunity.com/openid/id/{test_steam_id}"
            )
            assert cb.status_code == 302
            assert "/drivers/onboarding?welcome=1" in cb.headers["location"]
            assert "asrt_session" in client.cookies

            # 5. /auth/me reflects active verified Steam session
            me = await client.get("/api/v1/auth/me")
            assert me.status_code == 200
            me_json = me.json()
            assert me_json["authenticated"] is True
            assert me_json["driver"]["steam_verified"] is True
            assert me_json["driver"]["steam_import_source"] == "steam_web_api"
            driver_id = me_json["driver"]["id"]

            # 6. Partial onboarding save (resume later) -> persists progress
            step1 = await client.patch(
                "/api/v1/driver/onboarding",
                json={
                    "step": 2,
                    "complete": False,
                    "racing_name": "Apex India",
                    "car_number": "47",
                    "country_code": "IN",
                    "experience_level": "experienced",
                    "preferred_classes": ["GT3", "LMGT3"],
                    "simulators": [
                        {"simulator": "acc", "in_game_name": "ApexIN", "primary_class": "GT3"},
                        {"simulator": "lmu", "in_game_name": "ApexIN", "primary_class": "LMGT3"},
                    ],
                },
            )
            assert step1.status_code == 200
            assert step1.json()["onboarding_status"] == "in_progress"
            assert step1.json()["onboarding_step"] == 2

            # 7. Finalize onboarding with explicit consent
            finish = await client.patch(
                "/api/v1/driver/onboarding",
                json={
                    "step": 5,
                    "complete": True,
                    "bio": "Endurance GT driver competing across India & EU splits.",
                    "achievements": [
                        {"title": "24H Endurance Finisher", "simulator": "ACC", "year": 2025}
                    ],
                    "profile_display_consent": True,
                    "stats_display_consent": True,
                    "is_public": True,
                    "show_country_publicly": True,
                },
            )
            assert finish.status_code == 200
            assert finish.json()["onboarding_status"] == "completed"
            assert finish.json()["profile"]["achievements_json"][0]["verification_status"] == "self_declared"

            # 8. Second Steam login recognizes existing account (no duplicate!) and routes to /drivers/portal
            start4 = await client.get("/api/v1/auth/steam/login")
            nonce4 = parse_qs(
                urlparse(parse_qs(urlparse(start4.headers["location"]).query)["openid.return_to"][0]).query
            )["state"][0]
            cb2 = await client.get(
                f"/api/v1/auth/steam/callback?state={nonce4}&openid.mode=id_res&openid.claimed_id=https://steamcommunity.com/openid/id/{test_steam_id}"
            )
            assert cb2.status_code == 302
            assert "/drivers/portal" in cb2.headers["location"]

            async with AsyncSessionLocal() as db:
                same_steam = (
                    await db.execute(
                        select(DriverProfile).where(DriverProfile.steam_id_64 == test_steam_id)
                    )
                ).scalars().all()
                assert len(same_steam) == 1

            # 9. Driver Portal actions: Avatar PNG upload, simulator add/delete, team request, event register/withdraw, privacy, export
            valid_png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
            up = await client.post(
                "/api/v1/driver/avatar",
                files={"file": ("face.png", valid_png, "image/png")},
            )
            assert up.status_code == 201
            assert up.json()["original_preserved"] is True

            sim_add = await client.put(
                "/api/v1/driver/simulators",
                json={"simulator": "iracing", "in_game_name": "ApexIR", "primary_class": "GT3"},
            )
            assert sim_add.status_code == 200
            assert sim_add.json()["verification_status"] == "self_declared"

            sim_del = await client.delete("/api/v1/driver/simulators/iracing")
            assert sim_del.status_code == 200

            team_req = await client.post(
                "/api/v1/driver/team-requests",
                json={
                    "team_name": "Sim Shepherds",
                    "requested_simulators": ["acc", "lmu"],
                    "preferred_role": "Endurance Driver",
                    "motivation": "Committed to clean multi-class endurance preparation with ASRT.",
                },
            )
            assert team_req.status_code == 201
            req_id = team_req.json()["id"]

            # Owner approves driver profile & Sim Shepherds request (with audit log!)
            rev = await client.patch(
                f"/api/v1/admin/drivers/{driver_id}/review",
                headers={"Authorization": f"Bearer {owner_jwt}"},
                json={"approval_status": "approved", "approval_notes": "Welcome to the grid."},
            )
            assert rev.status_code == 200
            assert rev.json()["approval_status"] == "approved"

            team_dec = await client.patch(
                f"/api/v1/admin/team-requests/{req_id}",
                headers={"Authorization": f"Bearer {owner_jwt}"},
                json={"status": "approved", "review_notes": "Accepted to Sim Shepherds ACC/LMU."},
            )
            assert team_dec.status_code == 200

            # Event registration & withdrawal
            reg = await client.post(
                f"/api/v1/driver/events/{evt_id}/register",
                json={"car_number": "47", "car_model": "Ferrari 296 GT3"},
            )
            assert reg.status_code == 201
            assert reg.json()["status"] == "registered"

            dup_reg = await client.post(
                f"/api/v1/driver/events/{evt_id}/register",
                json={"car_number": "47"},
            )
            assert dup_reg.status_code == 409

            # Dashboard shows all real persisted state
            dash = await client.get("/api/v1/driver/dashboard")
            assert dash.status_code == 200
            dj = dash.json()
            assert dj["profile"]["is_sim_shepherd"] is True
            assert len(dj["registrations"]) == 1
            assert dj["unread_notifications_count"] >= 3

            # Mark all notifications read
            read_all = await client.post("/api/v1/driver/notifications/read-all")
            assert read_all.status_code == 200

            # Withdraw event registration
            wd = await client.delete(f"/api/v1/driver/events/{evt_id}/register")
            assert wd.status_code == 200

            # Privacy consent revocation hides public visibility automatically
            priv = await client.patch(
                "/api/v1/driver/privacy",
                json={"profile_display_consent": False},
            )
            assert priv.status_code == 200
            assert priv.json()["is_public"] is False

            # Portable JSON data export
            exp = await client.get("/api/v1/driver/export")
            assert exp.status_code == 200
            assert exp.json()["driver_profile"]["steam_id_64"] == test_steam_id

            # Confirmed account deletion workflow
            bad_del = await client.post(
                "/api/v1/driver/account/delete",
                json={"confirm_phrase": "wrong"},
            )
            assert bad_del.status_code == 400

            ok_del = await client.post(
                "/api/v1/driver/account/delete",
                json={"confirm_phrase": "DELETE MY ACCOUNT"},
            )
            assert ok_del.status_code == 200

            # Session is now logged out / deactivated
            me_after = await client.get("/api/v1/auth/me")
            assert me_after.json()["authenticated"] is False

            # Admin audit logs recorded both actions
            logs = await client.get(
                "/api/v1/admin/audit-logs",
                headers={"Authorization": f"Bearer {owner_jwt}"},
            )
            assert logs.status_code == 200
            log_actions = {row["action"] for row in logs.json()}
            assert "admin.driver.review" in log_actions
            assert "admin.team_request.approved" in log_actions
    finally:
        async with AsyncSessionLocal() as db:
            await db.execute(delete(EventEntry).where(EventEntry.event_id == evt_id))
            await db.execute(delete(RacingEvent).where(RacingEvent.id == evt_id))
            await db.execute(delete(TeamMembershipRequest))
            await db.execute(delete(DriverNotification))
            await db.execute(delete(DriverSimulatorProfile))
            await db.execute(delete(DriverProfile))
            await db.commit()
