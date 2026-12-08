from datetime import datetime, timezone

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from app.core.database import AsyncSessionLocal
from app.core.security import create_access_token
from app.main import app
from app.models.drivers import DriverProfile
from app.models.social import DirectMessage
from app.models.users import AdminAuditLog, User


async def _make_driver(name: str, slug: str) -> tuple[str, str, str]:
    """Returns (user_id, driver_id, jwt_token)."""
    async with AsyncSessionLocal() as db:
        u = User(display_name=name, role="driver", is_active=True)
        db.add(u)
        await db.flush()
        d = DriverProfile(
            user_id=u.id,
            slug=slug,
            racing_name=name,
            is_public=True,
            profile_display_consent=True,
            onboarding_status="completed",
            approval_status="approved",
            steam_verified_at=datetime.now(timezone.utc),
        )
        db.add(d)
        await db.commit()
        return u.id, d.id, create_access_token(subject=u.id, role="driver")


async def _make_owner_token() -> str:
    async with AsyncSessionLocal() as db:
        owner = User(display_name="Social QA Owner", role="owner", is_active=True)
        db.add(owner)
        await db.commit()
        return create_access_token(subject=owner.id, role="owner")


@pytest.mark.asyncio
async def test_friends_private_chat_isolation_blocks_reports_and_deletion():
    _, drv_a, tok_a = await _make_driver("Driver Alpha", "social-alpha")
    _, drv_b, tok_b = await _make_driver("Driver Bravo", "social-bravo")
    _, drv_c, tok_c = await _make_driver("Driver Charlie", "social-charlie")
    owner_tok = await _make_owner_token()

    hdr_a = {"Authorization": f"Bearer {tok_a}"}
    hdr_b = {"Authorization": f"Bearer {tok_b}"}
    hdr_c = {"Authorization": f"Bearer {tok_c}"}
    hdr_owner = {"Authorization": f"Bearer {owner_tok}"}

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Self friend request rejected
        r_self = await client.post(f"/api/v1/social/friends/request/{drv_a}", headers=hdr_a)
        assert r_self.status_code == 400

        # 2. Non-friends cannot open private chat
        r_no_chat = await client.post(f"/api/v1/social/conversations/with/{drv_b}", headers=hdr_a)
        assert r_no_chat.status_code == 403

        # 3. Driver A sends friend request to Driver B
        r_req = await client.post(f"/api/v1/social/friends/request/{drv_b}", headers=hdr_a)
        assert r_req.status_code == 201
        fr_id = r_req.json()["friendship_id"]

        # 4. Duplicate friend request (same or reverse direction) rejected -> 409
        r_dup1 = await client.post(f"/api/v1/social/friends/request/{drv_b}", headers=hdr_a)
        assert r_dup1.status_code == 409
        r_dup2 = await client.post(f"/api/v1/social/friends/request/{drv_a}", headers=hdr_b)
        assert r_dup2.status_code == 409

        # 5. Driver B accepts -> both see each other in accepted friends
        r_acc = await client.post(f"/api/v1/social/friends/{fr_id}/accept", headers=hdr_b)
        assert r_acc.status_code == 200
        fa = (await client.get("/api/v1/social/friends", headers=hdr_a)).json()
        fb = (await client.get("/api/v1/social/friends", headers=hdr_b)).json()
        assert fa["counts"]["friends"] == 1
        assert fb["counts"]["friends"] == 1

        # 6. Open private 1-to-1 conversation & send message from A to B
        r_conv = await client.post(f"/api/v1/social/conversations/with/{drv_b}", headers=hdr_a)
        assert r_conv.status_code == 200
        conv_id = r_conv.json()["conversation_id"]

        r_msg1 = await client.post(
            f"/api/v1/social/conversations/{conv_id}/messages",
            headers=hdr_a,
            json={"body": "Hey Bravo, ready for Monza GT3? <script>alert(1)</script>"},
        )
        assert r_msg1.status_code == 201
        msg1_id = r_msg1.json()["id"]
        # HTML tags escaped
        assert "<script>" not in r_msg1.json()["body"]

        # 7. Unrelated 3rd driver (Charlie) STRICTLY blocked (403) from reading OR sending!
        r_c_read = await client.get(
            f"/api/v1/social/conversations/{conv_id}/messages", headers=hdr_c
        )
        assert r_c_read.status_code == 403
        r_c_send = await client.post(
            f"/api/v1/social/conversations/{conv_id}/messages",
            headers=hdr_c,
            json={"body": "Snooping!"},
        )
        assert r_c_send.status_code == 403

        # 8. Unread count for Driver B is 1, then clears to 0 after reading
        r_b_convs = await client.get("/api/v1/social/conversations", headers=hdr_b)
        assert r_b_convs.json()["total_unread"] == 1
        r_b_msgs = await client.get(
            f"/api/v1/social/conversations/{conv_id}/messages?mark_read=true", headers=hdr_b
        )
        assert r_b_msgs.status_code == 200
        assert len(r_b_msgs.json()["messages"]) == 1
        r_b_convs_after = await client.get("/api/v1/social/conversations", headers=hdr_b)
        assert r_b_convs_after.json()["total_unread"] == 0

        # 9. Driver B reports message -> Admin inspects reported message (audit logged!)
        r_rep = await client.post(
            "/api/v1/social/reports",
            headers=hdr_b,
            json={
                "reported_driver_id": drv_a,
                "message_id": msg1_id,
                "category": "message_abuse",
                "details": "Testing audited moderation inspection flow.",
            },
        )
        assert r_rep.status_code == 201
        report_id = r_rep.json()["report_id"]

        r_inspect = await client.get(
            f"/api/v1/admin/social/reports/{report_id}/reported-message",
            headers=hdr_owner,
        )
        assert r_inspect.status_code == 200
        assert "Monza GT3" in r_inspect.json()["body"]

        async with AsyncSessionLocal() as db:
            audit_row = (
                await db.execute(
                    select(AdminAuditLog).where(
                        AdminAuditLog.action == "admin.social.inspect_reported_message",
                        AdminAuditLog.resource_id == msg1_id,
                    )
                )
            ).scalar_one_or_none()
            assert audit_row is not None

        # 10. Sender deletes own message -> body scrubbed in DB
        r_del = await client.delete(f"/api/v1/social/messages/{msg1_id}", headers=hdr_a)
        assert r_del.status_code == 200
        async with AsyncSessionLocal() as db:
            msg_row = (
                await db.execute(select(DirectMessage).where(DirectMessage.id == msg1_id))
            ).scalar_one()
            assert msg_row.is_deleted is True
            assert msg_row.body == ""

        # 11. Decline & Cancel flows with Charlie
        r_ac_req = await client.post(f"/api/v1/social/friends/request/{drv_c}", headers=hdr_a)
        assert r_ac_req.status_code == 201
        ac_fr_id = r_ac_req.json()["friendship_id"]
        assert (
            await client.post(f"/api/v1/social/friends/{ac_fr_id}/cancel", headers=hdr_a)
        ).status_code == 200

        r_ac_req2 = await client.post(f"/api/v1/social/friends/request/{drv_c}", headers=hdr_a)
        assert r_ac_req2.status_code == 201
        ac_fr_id2 = r_ac_req2.json()["friendship_id"]
        assert (
            await client.post(f"/api/v1/social/friends/{ac_fr_id2}/decline", headers=hdr_c)
        ).status_code == 200

        # 12. Blocking severs friendship and blocks further contact & messaging
        r_blk = await client.post(
            f"/api/v1/social/blocks/{drv_a}",
            headers=hdr_b,
            json={"reason": "No further contact"},
        )
        assert r_blk.status_code == 201

        assert (
            await client.post(f"/api/v1/social/friends/request/{drv_b}", headers=hdr_a)
        ).status_code == 403
        assert (
            await client.post(
                f"/api/v1/social/conversations/{conv_id}/messages",
                headers=hdr_a,
                json={"body": "Should be blocked"},
            )
        ).status_code == 403
