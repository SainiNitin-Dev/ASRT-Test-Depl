from datetime import datetime, timezone
import json

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import delete, select

from app.core.database import AsyncSessionLocal
from app.core.security import create_access_token
from app.main import app
from app.models.content import NewsArticle, NewsletterSubscriber
from app.models.directory import Collaborator, Partner, Sponsor
from app.models.drivers import DriverProfile
from app.models.email_system import EmailCampaign, EmailSenderConfig
from app.models.marketplace import CanonicalProduct, Retailer
from app.models.racing import RacingEvent
from app.models.users import User


async def _make_owner_and_admin() -> tuple[str, str, str]:
    """Returns (owner_id, owner_token, admin_token)."""
    async with AsyncSessionLocal() as db:
        owner = User(display_name="Master Owner", role="owner", is_active=True)
        admin = User(display_name="Staff Admin", role="admin", is_active=True)
        db.add(owner)
        db.add(admin)
        await db.commit()
        return (
            owner.id,
            create_access_token(subject=owner.id, role="owner"),
            create_access_token(subject=admin.id, role="admin"),
        )


@pytest.mark.asyncio
async def test_discord_membership_gate_dual_email_composable_filters_owner_protection_and_directories():
    owner_id, owner_tok, admin_tok = await _make_owner_and_admin()
    hdr_owner = {"Authorization": f"Bearer {owner_tok}"}
    hdr_admin = {"Authorization": f"Bearer {admin_tok}"}

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # -----------------------------------------------------------------
        # 1. Owner Lock-Out Protection & Granular Staff Permissions
        # -----------------------------------------------------------------
        r_protect = await client.patch(
            f"/api/v1/admin/staff/{owner_id}",
            headers=hdr_admin,
            json={"role": "driver", "is_active": False},
        )
        assert r_protect.status_code == 403

        r_invite = await client.post(
            "/api/v1/admin/staff/invite",
            headers=hdr_owner,
            json={
                "email": "steward.qa@asrt.co",
                "display_name": "QA Steward",
                "password": "SuperStrongPassword123!",
                "role": "steward",
                "permissions": ["racing:manage", "drivers:moderate"],
            },
        )
        assert r_invite.status_code == 201
        staff_id = r_invite.json()["id"]
        assert r_invite.json()["permissions"] == ["racing:manage", "drivers:moderate"]

        # Staff admin can invite? NO — owner only!
        r_forbid_inv = await client.post(
            "/api/v1/admin/staff/invite",
            headers=hdr_admin,
            json={
                "email": "unauth.staff@asrt.co",
                "display_name": "Nope",
                "password": "SuperStrongPassword123!",
                "role": "editor",
                "permissions": [],
            },
        )
        assert r_forbid_inv.status_code == 403

        # -----------------------------------------------------------------
        # 2. Discord Linking vs Authorised Server Member Badge Verification
        # -----------------------------------------------------------------
        async with AsyncSessionLocal() as db:
            u = User(display_name="Discord QA Driver", role="driver", is_active=True)
            db.add(u)
            await db.flush()
            drv = DriverProfile(
                user_id=u.id,
                slug="discord-qa-driver",
                racing_name="Discord QA Driver",
                is_public=True,
                profile_display_consent=True,
                onboarding_status="completed",
                approval_status="approved",
                discord_user_id="123456789012345678",
                discord_username="asrt_tester",
                discord_linked_at=datetime.now(timezone.utc),
                discord_server_member_verified=False,
            )
            db.add(drv)
            await db.commit()

        # Before ARC verification: linked=True, server_member_verified=False!
        r_prof_before = await client.get(
            "/api/v1/public/drivers/discord-qa-driver", headers=hdr_owner
        )
        assert r_prof_before.status_code == 200
        assert r_prof_before.json()["driver"]["discord_linked"] is True
        assert r_prof_before.json()["driver"]["discord_server_member_verified"] is False

        # Owner generates scoped ARC service token with drivers:verify
        r_tok = await client.post(
            "/api/v1/integrations/admin/service-tokens",
            headers=hdr_owner,
            json={"name": "ARC Verify Test", "service_type": "arc_bot", "scopes": ["drivers:verify"]},
        )
        assert r_tok.status_code == 201
        arc_raw = r_tok.json()["raw_token"]

        # ARC confirms genuine ASRT Discord server membership
        r_ver = await client.post(
            "/api/v1/integrations/arc/discord-membership",
            headers={"Authorization": f"Bearer {arc_raw}"},
            json={"discord_user_id": "123456789012345678", "is_server_member": True},
        )
        assert r_ver.status_code == 200
        assert r_ver.json()["discord_server_member_verified"] is True

        r_prof_after = await client.get(
            "/api/v1/public/drivers/discord-qa-driver", headers=hdr_owner
        )
        assert r_prof_after.json()["driver"]["discord_server_member_verified"] is True

        # -----------------------------------------------------------------
        # 3. ASRT.co Pit Shop Composable Category × Retailer Filters (All 4 Cases)
        # -----------------------------------------------------------------
        ret_a = (
            await client.post(
                "/api/v1/admin/pit-stop/retailers",
                headers=hdr_owner,
                json={"name": "Filter Retailer A", "affiliate_status": "approved", "is_active": True},
            )
        ).json()
        ret_b = (
            await client.post(
                "/api/v1/admin/pit-stop/retailers",
                headers=hdr_owner,
                json={"name": "Filter Retailer B", "affiliate_status": "approved", "is_active": True},
            )
        ).json()

        await client.post(
            f"/api/v1/admin/pit-stop/retailers/{ret_a['id']}/import",
            headers=hdr_owner,
            json={
                "adapter_type": "json_feed",
                "auto_publish": True,
                "raw_content": json.dumps(
                    [
                        {
                            "external_product_id": "FA-WB-1",
                            "retailer_title": "Simagic Alpha Mini Wheelbase",
                            "brand": "Simagic",
                            "model": "Alpha Mini",
                            "variant": "10Nm",
                            "category": "wheelbase",
                            "price_inr": 59999,
                            "availability_status": "in_stock",
                            "shipping_info": "Free shipping across India",
                            "retailer_product_url": "https://retailera.in/alpha-mini",
                        },
                        {
                            "external_product_id": "FA-PED-1",
                            "retailer_title": "Simforge Mark-1 Pedals",
                            "brand": "Simforge",
                            "model": "Mark-1",
                            "variant": "3 Pedal Set",
                            "category": "pedals",
                            "price_inr": 24999,
                            "availability_status": "in_stock",
                            "shipping_info": "Ships from Bengaluru in 2 days",
                            "retailer_product_url": "https://retailera.in/mark1",
                        },
                    ]
                ),
            },
        )
        await client.post(
            f"/api/v1/admin/pit-stop/retailers/{ret_b['id']}/import",
            headers=hdr_owner,
            json={
                "adapter_type": "json_feed",
                "auto_publish": True,
                "raw_content": json.dumps(
                    [
                        {
                            "external_product_id": "FB-WB-2",
                            "retailer_title": "Fanatec CSL DD 8Nm",
                            "brand": "Fanatec",
                            "model": "CSL DD",
                            "variant": "8Nm",
                            "category": "wheelbase",
                            "price_inr": 64999,
                            "availability_status": "in_stock",
                            "retailer_product_url": "https://retailerb.in/csl-dd",
                        }
                    ]
                ),
            },
        )

        # Case 1: All + All -> includes all 3 newly imported products
        q_all = (await client.get("/api/v1/public/pit-stop/products")).json()["products"]
        slugs_all = {p["brand"] for p in q_all}
        assert {"Simagic", "Simforge", "Fanatec"}.issubset(slugs_all)

        # Case 2: Wheelbases + All -> includes Simagic & Fanatec, excludes Simforge pedals
        q_wb = (await client.get("/api/v1/public/pit-stop/products?category=wheelbase")).json()["products"]
        assert all(p["category"] == "wheelbase" for p in q_wb)
        assert {"Simagic", "Fanatec"}.issubset({p["brand"] for p in q_wb})

        # Case 3: All + Retailer A -> ONLY Retailer A's 2 products
        q_ra = (
            await client.get(f"/api/v1/public/pit-stop/products?retailer={ret_a['slug']}")
        ).json()["products"]
        assert {p["brand"] for p in q_ra} == {"Simagic", "Simforge"}

        # Case 4: Pedals + Retailer A -> ONLY Retailer A's Simforge Mark-1 Pedals (with shipping_info!)
        q_ra_ped = (
            await client.get(
                f"/api/v1/public/pit-stop/products?category=pedals&retailer={ret_a['slug']}"
            )
        ).json()["products"]
        assert len(q_ra_ped) == 1
        assert q_ra_ped[0]["brand"] == "Simforge"
        assert q_ra_ped[0]["offers"][0]["shipping_info"] == "Ships from Bengaluru in 2 days"

        # -----------------------------------------------------------------
        # 4. Dual-Sender Email System (Separate Identities, Double Opt-In, Approval Gate)
        # -----------------------------------------------------------------
        r_senders = await client.get("/api/v1/admin/email/senders", headers=hdr_owner)
        assert r_senders.status_code == 200
        sender_keys = {s["sender_key"] for s in r_senders.json()["senders"]}
        assert sender_keys == {"pit_shop", "community_events"}

        # Configure pit_shop with Fernet-encrypted password -> NEVER returned in plaintext!
        r_cfg = await client.put(
            "/api/v1/admin/email/senders/pit_shop",
            headers=hdr_owner,
            json={
                "display_name": "ASRT.co Pit Shop",
                "from_email": "deals@asrt.co",
                "provider_type": "smtp",
                "smtp_host": "",
                "smtp_port": 587,
                "smtp_username": "deals@asrt.co",
                "smtp_password": "secret-smtp-password-xyz",
                "is_active": True,
            },
        )
        assert r_cfg.status_code == 200
        assert "secret-smtp-password-xyz" not in r_cfg.text
        assert r_cfg.json()["has_smtp_password"] is True
        # Cannot be marked active/verified without passing a real SMTP test!
        assert r_cfg.json()["is_verified"] is False
        assert r_cfg.json()["is_active"] is False

        # Unconfigured SMTP test honestly returns success=False
        r_test = await client.post(
            "/api/v1/admin/email/senders/pit_shop/test",
            headers=hdr_owner,
            json={"to_email": "owner@asrt.co"},
        )
        assert r_test.status_code == 200
        assert r_test.json()["success"] is False

        # Subscribe -> verify token -> update preferences -> unsubscribe
        r_sub = await client.post(
            "/api/v1/public/email/subscribe",
            json={
                "email": "racer.updates@example.com",
                "explicit_consent": True,
                "subscribed_pit_shop": True,
                "subscribed_community_events": False,
                "source_path": "/pit-shop",
            },
        )
        assert r_sub.status_code == 201
        v_tok = r_sub.json()["dev_verification_token"]
        u_tok = r_sub.json()["dev_unsubscribe_token"]

        r_v = await client.post("/api/v1/public/email/verify", json={"token": v_tok})
        assert r_v.status_code == 200
        assert r_v.json()["status"] == "verified"

        r_pref = await client.patch(
            f"/api/v1/public/email/preferences/{u_tok}",
            json={"subscribed_pit_shop": True, "subscribed_community_events": True},
        )
        assert r_pref.status_code == 200
        assert r_pref.json()["subscribed_community_events"] is True

        r_unsub = await client.post(f"/api/v1/public/email/unsubscribe/{u_tok}")
        assert r_unsub.status_code == 200
        assert r_unsub.json()["status"] == "unsubscribed"

        # Routine feed import MUST NOT create any EmailCampaigns
        async with AsyncSessionLocal() as db:
            camps = (await db.execute(select(EmailCampaign))).scalars().all()
            assert len(camps) == 0

        # Draft campaign cannot be sent before Owner approval!
        r_camp = await client.post(
            "/api/v1/admin/email/campaigns",
            headers=hdr_owner,
            json={
                "sender_key": "community_events",
                "subject": "Season 1 Launch Announcement",
                "body_text": "Official ASRT Season 1 registration is now live!",
                "audience_filter": "community_verified",
            },
        )
        assert r_camp.status_code == 201
        camp_id = r_camp.json()["id"]
        assert (
            await client.post(f"/api/v1/admin/email/campaigns/{camp_id}/send", headers=hdr_owner)
        ).status_code == 400
        assert (
            await client.post(f"/api/v1/admin/email/campaigns/{camp_id}/approve", headers=hdr_owner)
        ).status_code == 200

        # -----------------------------------------------------------------
        # 5. Public Directories, Racing & News CRUD -> Public Detail Verification
        # -----------------------------------------------------------------
        p_res = await client.post(
            "/api/v1/admin/partners",
            headers=hdr_owner,
            json={"name": "Apex Hardware India", "tagline": "Official Hardware Partner", "is_published": True},
        )
        assert p_res.status_code == 201
        assert (await client.get(f"/api/v1/public/partners/{p_res.json()['slug']}")).status_code == 200

        e_res = await client.post(
            "/api/v1/admin/racing/events",
            headers=hdr_owner,
            json={"title": "ASRT Spa 3H Endurance", "simulator": "acc", "track_name": "Spa", "status": "registration_open"},
        )
        assert e_res.status_code == 201
        assert (await client.get(f"/api/v1/public/racing/events/{e_res.json()['slug']}")).status_code == 200

        n_res = await client.post(
            "/api/v1/admin/news",
            headers=hdr_owner,
            json={"title": "ASRT 2026 Calendar", "body_markdown": "Full schedule details.", "status": "published"},
        )
        assert n_res.status_code == 201
        assert (await client.get(f"/api/v1/public/news/{n_res.json()['slug']}")).status_code == 200

    # Clean up test-inserted public records so other test files remain 100% isolated
    async with AsyncSessionLocal() as db:
        await db.execute(delete(DriverProfile).where(DriverProfile.slug == "discord-qa-driver"))
        await db.execute(delete(Partner).where(Partner.slug == "apex-hardware-india"))
        await db.execute(delete(RacingEvent).where(RacingEvent.slug == "asrt-spa-3h-endurance"))
        await db.execute(delete(NewsArticle).where(NewsArticle.slug == "asrt-2026-calendar"))
        await db.execute(delete(NewsletterSubscriber).where(NewsletterSubscriber.email == "racer.updates@example.com"))
        await db.execute(delete(Retailer).where(Retailer.slug.in_([ret_a["slug"], ret_b["slug"]])))
        await db.execute(delete(CanonicalProduct).where(CanonicalProduct.brand.in_(["Simagic", "Simforge", "Fanatec"])))
        await db.execute(delete(User).where(User.id == staff_id))
        await db.commit()
