from datetime import datetime, timedelta, timezone

from httpx import ASGITransport, AsyncClient

from app.core.database import AsyncSessionLocal
from app.core.security import create_access_token
from app.main import app
from app.models.drivers import DriverProfile
from app.models.racing import RacingEvent
from app.models.users import User


def test_scheduled_race_status_changes_at_configured_times():
    opens_at = datetime(2030, 2, 1, 13, tzinfo=timezone.utc)
    closes_at = opens_at + timedelta(hours=1)
    starts_at = closes_at + timedelta(minutes=30)
    ends_at = starts_at + timedelta(hours=2)
    event = RacingEvent(
        status="scheduled",
        registration_opens_at=opens_at,
        registration_closes_at=closes_at,
        starts_at=starts_at,
        ends_at=ends_at,
    )

    assert event.effective_status_at(opens_at - timedelta(seconds=1)) == "upcoming"
    assert event.effective_status_at(opens_at) == "registration_open"
    assert event.effective_status_at(closes_at) == "upcoming"
    assert event.effective_status_at(starts_at) == "live"
    assert event.effective_status_at(ends_at) == "completed"

    for status in ("draft", "cancelled", "registration_open"):
        event.status = status
        assert event.effective_status_at(ends_at) == status


async def test_owner_can_schedule_race_and_registration_follows_its_window():
    async with AsyncSessionLocal() as db:
        owner = User(display_name="Race Schedule Owner", role="owner", is_active=True)
        driver = User(display_name="Race Schedule Driver", role="driver", is_active=True)
        db.add_all([owner, driver])
        await db.flush()
        db.add(
            DriverProfile(
                user_id=driver.id,
                slug="race-schedule-driver",
                racing_name="Race Schedule Driver",
            )
        )
        await db.commit()
        owner_token = create_access_token(subject=owner.id, role="owner")
        driver_token = create_access_token(subject=driver.id, role="driver")

    owner_headers = {"Authorization": f"Bearer {owner_token}"}
    driver_headers = {"Authorization": f"Bearer {driver_token}"}
    local_tz = timezone(timedelta(hours=5, minutes=30))
    now = datetime.now(local_tz).replace(microsecond=0)
    opens_at = now - timedelta(hours=2)
    closes_at = now + timedelta(hours=1)
    admin_url = "/api/v1/admin/racing/events"
    public_url = "/api/v1/public/racing/events"
    payload = {
        "title": "Scheduled Race API Test",
        "simulator": "acc",
        "status": "scheduled",
        "registration_opens_at": opens_at.isoformat(),
        "registration_closes_at": closes_at.isoformat(),
        "starts_at": (now + timedelta(hours=2)).isoformat(),
        "ends_at": (now + timedelta(hours=3)).isoformat(),
    }

    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        assert (await client.get(admin_url)).status_code == 401
        forbidden = await client.post(admin_url, headers=driver_headers, json=payload)
        assert forbidden.status_code == 403

        without_timezone = await client.post(
            admin_url,
            headers=owner_headers,
            json={**payload, "starts_at": (now + timedelta(hours=2)).replace(tzinfo=None).isoformat()},
        )
        assert without_timezone.status_code == 422

        response = await client.post(admin_url, headers=owner_headers, json=payload)
        assert response.status_code == 201, response.text
        event = response.json()
        event_url = f"{admin_url}/{event['id']}"
        detail_url = f"{public_url}/{event['slug']}"
        registration_url = f"/api/v1/driver/events/{event['id']}/register"

        listed_events = await client.get(admin_url, headers=owner_headers)
        assert listed_events.status_code == 200
        admin_event = next(item for item in listed_events.json() if item["id"] == event["id"])
        assert admin_event["status"] == "scheduled"
        assert admin_event["effective_status"] == "registration_open"
        assert datetime.fromisoformat(admin_event["registration_opens_at"]) == opens_at
        assert datetime.fromisoformat(admin_event["registration_closes_at"]) == closes_at

        detail = await client.get(detail_url)
        assert detail.status_code == 200
        assert detail.json()["status"] == "registration_open"
        calendar = await client.get(public_url)
        public_event = next(item for item in calendar.json() if item["id"] == event["id"])
        assert public_event["status"] == "registration_open"

        registration = await client.post(registration_url, headers=driver_headers, json={})
        assert registration.status_code == 201, registration.text
        assert registration.json()["status"] == "registered"

        invalid_patch = await client.patch(
            event_url, headers=owner_headers, json={"registration_closes_at": opens_at.isoformat()}
        )
        assert invalid_patch.status_code == 422
        assert (await client.get(detail_url)).json()["status"] == "registration_open"

        valid_patch = await client.patch(
            event_url,
            headers=owner_headers,
            json={"registration_closes_at": (now - timedelta(hours=1)).isoformat()},
        )
        assert valid_patch.status_code == 200, valid_patch.text
        assert (await client.get(detail_url)).json()["status"] == "upcoming"
        closed_registration = await client.post(registration_url, headers=driver_headers, json={})
        assert closed_registration.status_code == 400

        dashboard = await client.get("/api/v1/driver/dashboard", headers=driver_headers)
        assert dashboard.status_code == 200
        dashboard_data = dashboard.json()
        entry = next(item for item in dashboard_data["registrations"] if item["event_id"] == event["id"])
        assert entry["event_status"] == "upcoming"
        upcoming_event = next(item for item in dashboard_data["upcoming_events"] if item["id"] == event["id"])
        assert upcoming_event["status"] == "upcoming"
