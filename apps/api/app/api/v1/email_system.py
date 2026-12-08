"""
Dual-Sender Email Subscriptions, Double Opt-In Verification, Preferences, Unsubscribe,
Sender Identity Configuration, and Approval-Gated Campaigns API.

Note: Email is NEVER used for website registration or login (Steam is the only website auth).
"""

from datetime import datetime, timezone
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, Request, status
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.crypto import encrypt_secret
from app.core.database import get_db
from app.core.security import get_optional_current_user, require_roles
from app.models.content import NewsletterSubscriber
from app.models.drivers import DriverProfile
from app.models.email_system import EmailCampaign, EmailDeliveryLog, EmailSenderConfig
from app.models.users import AdminAuditLog, User
from app.services.email_service import (
    dispatch_approved_campaign,
    run_sender_test_delivery,
    send_via_sender_config,
)

router = APIRouter(tags=["Dual-Sender Email System"])


def _audit(
    db: AsyncSession,
    *,
    actor: User,
    action: str,
    resource_type: str,
    resource_id: str | None,
    request: Request,
    metadata: dict | None = None,
) -> None:
    db.add(
        AdminAuditLog(
            actor_user_id=actor.id,
            action=action,
            resource_type=resource_type,
            resource_id=resource_id,
            metadata_json=metadata or {},
            ip_address=request.client.host if request.client else None,
        )
    )


# ---------------------------------------------------------------------------
# Public Subscription, Verification, Preferences & Unsubscribe (Not Auth!)
# ---------------------------------------------------------------------------
class DualEmailSubscribeRequest(BaseModel):
    email: EmailStr
    explicit_consent: bool
    subscribed_pit_shop: bool = False
    subscribed_community_events: bool = True
    source_path: str = Field(default="/", max_length=200)


class EmailVerifyRequest(BaseModel):
    token: str = Field(min_length=12, max_length=200)


class EmailPreferencesUpdateRequest(BaseModel):
    subscribed_pit_shop: bool
    subscribed_community_events: bool


@router.post("/public/email/subscribe", status_code=status.HTTP_201_CREATED)
async def subscribe_email_updates(
    payload: DualEmailSubscribeRequest,
    viewer_user: User | None = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not payload.explicit_consent:
        raise HTTPException(
            status_code=400,
            detail="Explicit opt-in consent is required to subscribe to email updates.",
        )
    if not payload.subscribed_pit_shop and not payload.subscribed_community_events:
        raise HTTPException(
            status_code=400,
            detail="Please select at least one category (ASRT.co Pit Shop or ASRT / Discord & Events).",
        )

    email_norm = payload.email.lower().strip()
    now = datetime.now(timezone.utc)
    linked_driver_id: str | None = None
    if viewer_user is not None:
        drv = (
            await db.execute(select(DriverProfile.id).where(DriverProfile.user_id == viewer_user.id))
        ).scalar_one_or_none()
        linked_driver_id = drv

    existing = (
        await db.execute(
            select(NewsletterSubscriber).where(NewsletterSubscriber.email == email_norm)
        )
    ).scalar_one_or_none()

    if existing is not None:
        if existing.is_verified and existing.unsubscribed_at is None:
            # Update categories cleanly without creating a duplicate row
            existing.subscribed_pit_shop = payload.subscribed_pit_shop
            existing.subscribed_community_events = payload.subscribed_community_events
            if linked_driver_id:
                existing.linked_driver_id = linked_driver_id
            await db.commit()
            return {
                "status": "already_verified",
                "is_verified": True,
                "subscribed_pit_shop": existing.subscribed_pit_shop,
                "subscribed_community_events": existing.subscribed_community_events,
                "message": "Your email is already verified. Category preferences have been updated.",
            }
        # Re-subscribing or awaiting verification
        existing.consent_given = True
        existing.consent_timestamp = now
        existing.unsubscribed_at = None
        existing.subscribed_pit_shop = payload.subscribed_pit_shop
        existing.subscribed_community_events = payload.subscribed_community_events
        existing.verification_token = existing.verification_token or secrets.token_urlsafe(32)
        if linked_driver_id:
            existing.linked_driver_id = linked_driver_id
        sub = existing
    else:
        sub = NewsletterSubscriber(
            email=email_norm,
            consent_given=True,
            consent_timestamp=now,
            is_verified=False,
            verification_token=secrets.token_urlsafe(32),
            subscribed_pit_shop=payload.subscribed_pit_shop,
            subscribed_community_events=payload.subscribed_community_events,
            source_path=payload.source_path[:200],
            linked_driver_id=linked_driver_id,
            unsubscribe_token=secrets.token_urlsafe(32),
        )
        db.add(sub)

    await db.commit()
    await db.refresh(sub)

    # Attempt real verification email using appropriate verified active sender
    settings = get_settings()
    verify_url = f"{settings.frontend_url.rstrip('/')}/email/verify?token={sub.verification_token}"
    preferred_key = "pit_shop" if (sub.subscribed_pit_shop and not sub.subscribed_community_events) else "community_events"
    sender = (
        await db.execute(
            select(EmailSenderConfig).where(
                EmailSenderConfig.sender_key == preferred_key,
                EmailSenderConfig.is_active.is_(True),
                EmailSenderConfig.is_verified.is_(True),
            )
        )
    ).scalar_one_or_none()

    verification_email_sent = False
    delivery_note = (
        "Verification pending: SMTP sender is not yet configured/verified in Owner Admin, "
        "so no external email was sent."
    )
    if sender is not None:
        ok, err = await send_via_sender_config(
            sender,
            to_email=sub.email,
            subject=f"[{sender.display_name}] Confirm Your Email Subscription",
            body_text=f"Confirm your ASRT email subscription here: {verify_url}",
            body_html=f"<p>Confirm your subscription to <strong>{sender.display_name}</strong>: <a href='{verify_url}'>{verify_url}</a></p>",
        )
        verification_email_sent = ok
        delivery_note = (
            f"Verification email sent via {sender.display_name}."
            if ok
            else f"Could not send verification email via SMTP: {err}"
        )

    resp = {
        "status": "verification_pending",
        "is_verified": False,
        "verification_email_sent": verification_email_sent,
        "subscribed_pit_shop": sub.subscribed_pit_shop,
        "subscribed_community_events": sub.subscribed_community_events,
        "message": delivery_note,
    }
    if not settings.is_production:
        resp["dev_verification_url"] = verify_url
        resp["dev_verification_token"] = sub.verification_token
        resp["dev_unsubscribe_token"] = sub.unsubscribe_token
    return resp


@router.post("/public/email/verify")
async def verify_email_subscription(
    payload: EmailVerifyRequest,
    db: AsyncSession = Depends(get_db),
):
    sub = (
        await db.execute(
            select(NewsletterSubscriber).where(
                NewsletterSubscriber.verification_token == payload.token.strip()
            )
        )
    ).scalar_one_or_none()
    if sub is None:
        raise HTTPException(status_code=404, detail="Invalid or expired verification token.")

    sub.is_verified = True
    sub.verified_at = datetime.now(timezone.utc)
    sub.unsubscribed_at = None
    await db.commit()
    return {
        "status": "verified",
        "email": sub.email,
        "subscribed_pit_shop": sub.subscribed_pit_shop,
        "subscribed_community_events": sub.subscribed_community_events,
        "unsubscribe_token": sub.unsubscribe_token,
        "message": "Your email subscription is now verified.",
    }


@router.get("/public/email/preferences/{unsubscribe_token}")
async def get_email_preferences(
    unsubscribe_token: str,
    db: AsyncSession = Depends(get_db),
):
    sub = (
        await db.execute(
            select(NewsletterSubscriber).where(
                NewsletterSubscriber.unsubscribe_token == unsubscribe_token
            )
        )
    ).scalar_one_or_none()
    if sub is None:
        raise HTTPException(status_code=404, detail="Subscription record not found.")
    return {
        "email": sub.email,
        "is_verified": sub.is_verified,
        "is_unsubscribed": sub.unsubscribed_at is not None,
        "subscribed_pit_shop": sub.subscribed_pit_shop,
        "subscribed_community_events": sub.subscribed_community_events,
    }


@router.patch("/public/email/preferences/{unsubscribe_token}")
async def update_email_preferences(
    unsubscribe_token: str,
    payload: EmailPreferencesUpdateRequest,
    db: AsyncSession = Depends(get_db),
):
    sub = (
        await db.execute(
            select(NewsletterSubscriber).where(
                NewsletterSubscriber.unsubscribe_token == unsubscribe_token
            )
        )
    ).scalar_one_or_none()
    if sub is None:
        raise HTTPException(status_code=404, detail="Subscription record not found.")
    sub.subscribed_pit_shop = payload.subscribed_pit_shop
    sub.subscribed_community_events = payload.subscribed_community_events
    if payload.subscribed_pit_shop or payload.subscribed_community_events:
        sub.unsubscribed_at = None
    else:
        sub.unsubscribed_at = datetime.now(timezone.utc)
    await db.commit()
    return {
        "status": "updated",
        "subscribed_pit_shop": sub.subscribed_pit_shop,
        "subscribed_community_events": sub.subscribed_community_events,
        "is_unsubscribed": sub.unsubscribed_at is not None,
    }


@router.post("/public/email/unsubscribe/{unsubscribe_token}")
async def unsubscribe_email_updates(
    unsubscribe_token: str,
    db: AsyncSession = Depends(get_db),
):
    sub = (
        await db.execute(
            select(NewsletterSubscriber).where(
                NewsletterSubscriber.unsubscribe_token == unsubscribe_token
            )
        )
    ).scalar_one_or_none()
    if sub is None:
        raise HTTPException(status_code=404, detail="Unsubscribe link not found.")
    sub.unsubscribed_at = datetime.now(timezone.utc)
    sub.subscribed_pit_shop = False
    sub.subscribed_community_events = False
    await db.commit()
    return {
        "status": "unsubscribed",
        "email": sub.email,
        "message": "You have been unsubscribed from all ASRT email lists.",
    }


# ---------------------------------------------------------------------------
# Owner Admin Dual-Sender Configuration, Subscribers & Approval-Gated Campaigns
# ---------------------------------------------------------------------------
class SenderConfigUpdateRequest(BaseModel):
    display_name: str = Field(min_length=2, max_length=140)
    from_email: str = Field(default="", max_length=255)
    reply_to_email: str = Field(default="", max_length=255)
    provider_type: str = Field(default="smtp", pattern=r"^(unconfigured|smtp|self_hosted_relay)$")
    smtp_host: str = Field(default="", max_length=255)
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_username: str = Field(default="", max_length=255)
    smtp_password: str | None = Field(default=None, max_length=512)
    clear_password: bool = False
    use_tls: bool = True
    is_active: bool = False


class SenderTestRequest(BaseModel):
    to_email: EmailStr


class CampaignCreateRequest(BaseModel):
    sender_key: str = Field(pattern=r"^(pit_shop|community_events)$")
    subject: str = Field(min_length=3, max_length=220)
    preview_text: str = Field(default="", max_length=260)
    body_html: str = Field(default="", max_length=100_000)
    body_text: str = Field(min_length=5, max_length=50_000)
    cadence_type: str = Field(default="instant_approved", pattern=r"^(instant_approved|digest|monthly)$")
    audience_filter: str = Field(
        default="community_verified",
        pattern=r"^(pit_shop_verified|community_verified|all_verified)$",
    )
    scheduled_for: datetime | None = None


def _serialize_sender(s: EmailSenderConfig) -> dict:
    return {
        "id": s.id,
        "sender_key": s.sender_key,
        "display_name": s.display_name,
        "from_email": s.from_email,
        "reply_to_email": s.reply_to_email,
        "provider_type": s.provider_type,
        "smtp_host": s.smtp_host,
        "smtp_port": s.smtp_port,
        "smtp_username": s.smtp_username,
        "has_smtp_password": bool(s.encrypted_smtp_password),
        "use_tls": s.use_tls,
        "is_verified": s.is_verified,
        "verified_at": s.verified_at.isoformat() if s.verified_at else None,
        "is_active": s.is_active,
        "last_test_status": s.last_test_status,
        "last_test_error": s.last_test_error,
        "last_tested_at": s.last_tested_at.isoformat() if s.last_tested_at else None,
    }


@router.get("/admin/email/senders")
async def admin_list_email_senders(
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("owner", "admin")),
):
    rows = (
        await db.execute(select(EmailSenderConfig).order_by(EmailSenderConfig.sender_key.asc()))
    ).scalars().all()
    return {
        "deliverability_note": (
            "Two genuinely separate sender identities are maintained (ASRT.co Pit Shop and "
            "ASRT / Discord & Events). Use free/self-hosted SMTP (Zoho Free SMTP, Brevo Free "
            "300/day, or a self-hosted relay with SPF/DKIM/DMARC DNS records). Never marked "
            "verified until a real SMTP test succeeds."
        ),
        "senders": [_serialize_sender(s) for s in rows],
    }


@router.put("/admin/email/senders/{sender_key}")
async def admin_update_email_sender(
    sender_key: str,
    payload: SenderConfigUpdateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    if sender_key not in ("pit_shop", "community_events"):
        raise HTTPException(status_code=400, detail="sender_key must be 'pit_shop' or 'community_events'.")

    sender = (
        await db.execute(
            select(EmailSenderConfig).where(EmailSenderConfig.sender_key == sender_key)
        )
    ).scalar_one_or_none()
    if sender is None:
        sender = EmailSenderConfig(sender_key=sender_key, display_name=payload.display_name)
        db.add(sender)

    # Changing host/from_email resets verification until re-tested honestly
    if sender.smtp_host != payload.smtp_host.strip() or sender.from_email != payload.from_email.strip():
        sender.is_verified = False
        sender.verified_at = None

    sender.display_name = payload.display_name.strip()
    sender.from_email = payload.from_email.strip()
    sender.reply_to_email = payload.reply_to_email.strip()
    sender.provider_type = payload.provider_type
    sender.smtp_host = payload.smtp_host.strip()
    sender.smtp_port = payload.smtp_port
    sender.smtp_username = payload.smtp_username.strip()
    sender.use_tls = payload.use_tls
    # Only allow active=True if already verified or stay False until tested
    sender.is_active = bool(payload.is_active and sender.is_verified)

    if payload.clear_password:
        sender.encrypted_smtp_password = ""
    elif payload.smtp_password:
        sender.encrypted_smtp_password = encrypt_secret(payload.smtp_password)

    _audit(
        db,
        actor=current_user,
        action="admin.email.sender.update",
        resource_type="email_sender_config",
        resource_id=sender_key,
        request=request,
        metadata={"provider_type": sender.provider_type, "from_email": sender.from_email},
    )
    await db.commit()
    await db.refresh(sender)
    return _serialize_sender(sender)


@router.post("/admin/email/senders/{sender_key}/test")
async def admin_test_email_sender(
    sender_key: str,
    payload: SenderTestRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    sender = (
        await db.execute(
            select(EmailSenderConfig).where(EmailSenderConfig.sender_key == sender_key)
        )
    ).scalar_one_or_none()
    if sender is None:
        raise HTTPException(status_code=404, detail="Email sender configuration not found.")

    ok, err = await run_sender_test_delivery(db, sender, payload.to_email)
    _audit(
        db,
        actor=current_user,
        action="admin.email.sender.test",
        resource_type="email_sender_config",
        resource_id=sender_key,
        request=request,
        metadata={"to_email": payload.to_email, "success": ok},
    )
    await db.commit()
    return {
        "sender_key": sender_key,
        "success": ok,
        "error": err,
        "is_verified": sender.is_verified,
    }


@router.get("/admin/email/subscribers")
async def admin_list_email_subscribers(
    category: str | None = Query(default=None),
    verified_only: bool = Query(default=False),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("owner", "admin")),
):
    query = select(NewsletterSubscriber).order_by(NewsletterSubscriber.created_at.desc())
    if verified_only:
        query = query.where(NewsletterSubscriber.is_verified.is_(True))
    if category == "pit_shop":
        query = query.where(NewsletterSubscriber.subscribed_pit_shop.is_(True))
    elif category == "community_events":
        query = query.where(NewsletterSubscriber.subscribed_community_events.is_(True))

    rows = (await db.execute(query.limit(200))).scalars().all()
    return {
        "counts": {
            "total": len(rows),
            "verified_active": sum(1 for r in rows if r.is_verified and r.unsubscribed_at is None),
            "pit_shop_verified": sum(
                1
                for r in rows
                if r.is_verified and r.unsubscribed_at is None and r.subscribed_pit_shop
            ),
            "community_verified": sum(
                1
                for r in rows
                if r.is_verified and r.unsubscribed_at is None and r.subscribed_community_events
            ),
        },
        "subscribers": [
            {
                "id": r.id,
                "email": r.email,
                "is_verified": r.is_verified,
                "verified_at": r.verified_at.isoformat() if r.verified_at else None,
                "subscribed_pit_shop": r.subscribed_pit_shop,
                "subscribed_community_events": r.subscribed_community_events,
                "is_unsubscribed": r.unsubscribed_at is not None,
                "source_path": r.source_path,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ],
    }


@router.get("/admin/email/campaigns")
async def admin_list_email_campaigns(
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("owner", "admin")),
):
    rows = (
        await db.execute(select(EmailCampaign).order_by(EmailCampaign.created_at.desc()).limit(100))
    ).scalars().all()
    return [
        {
            "id": c.id,
            "sender_key": c.sender_key,
            "subject": c.subject,
            "preview_text": c.preview_text,
            "cadence_type": c.cadence_type,
            "audience_filter": c.audience_filter,
            "status": c.status,
            "approved_at": c.approved_at.isoformat() if c.approved_at else None,
            "scheduled_for": c.scheduled_for.isoformat() if c.scheduled_for else None,
            "sent_at": c.sent_at.isoformat() if c.sent_at else None,
            "total_recipients": c.total_recipients,
            "sent_count": c.sent_count,
            "failed_count": c.failed_count,
            "created_at": c.created_at.isoformat(),
        }
        for c in rows
    ]


@router.post("/admin/email/campaigns", status_code=status.HTTP_201_CREATED)
async def admin_create_email_campaign(
    payload: CampaignCreateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    camp = EmailCampaign(
        sender_key=payload.sender_key,
        subject=payload.subject.strip(),
        preview_text=payload.preview_text.strip(),
        body_html=payload.body_html,
        body_text=payload.body_text.strip(),
        cadence_type=payload.cadence_type,
        audience_filter=payload.audience_filter,
        status="draft",
        scheduled_for=payload.scheduled_for,
        created_by_user_id=current_user.id,
    )
    db.add(camp)
    await db.flush()
    _audit(
        db,
        actor=current_user,
        action="admin.email.campaign.create",
        resource_type="email_campaign",
        resource_id=camp.id,
        request=request,
        metadata={"sender_key": camp.sender_key, "subject": camp.subject},
    )
    await db.commit()
    return {"id": camp.id, "status": camp.status}


@router.post("/admin/email/campaigns/{campaign_id}/approve")
async def admin_approve_email_campaign(
    campaign_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    camp = (
        await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    ).scalar_one_or_none()
    if camp is None:
        raise HTTPException(status_code=404, detail="Campaign not found.")
    if camp.status not in ("draft", "approved"):
        raise HTTPException(status_code=400, detail=f"Cannot approve campaign in '{camp.status}' state.")

    camp.approved_by_user_id = current_user.id
    camp.approved_at = datetime.now(timezone.utc)
    camp.status = "scheduled" if camp.scheduled_for else "approved"
    _audit(
        db,
        actor=current_user,
        action="admin.email.campaign.approve",
        resource_type="email_campaign",
        resource_id=camp.id,
        request=request,
        metadata={"status": camp.status},
    )
    await db.commit()
    return {"id": camp.id, "status": camp.status}


@router.post("/admin/email/campaigns/{campaign_id}/send")
async def admin_send_email_campaign(
    campaign_id: str,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    camp = (
        await db.execute(select(EmailCampaign).where(EmailCampaign.id == campaign_id))
    ).scalar_one_or_none()
    if camp is None:
        raise HTTPException(status_code=404, detail="Campaign not found.")

    try:
        updated = await dispatch_approved_campaign(db, camp)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    _audit(
        db,
        actor=current_user,
        action="admin.email.campaign.send",
        resource_type="email_campaign",
        resource_id=camp.id,
        request=request,
        metadata={"sent_count": updated.sent_count, "failed_count": updated.failed_count},
    )
    await db.commit()
    return {
        "id": updated.id,
        "status": updated.status,
        "total_recipients": updated.total_recipients,
        "sent_count": updated.sent_count,
        "failed_count": updated.failed_count,
    }


@router.get("/admin/email/campaigns/{campaign_id}/logs")
async def admin_list_campaign_delivery_logs(
    campaign_id: str,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("owner", "admin")),
):
    rows = (
        await db.execute(
            select(EmailDeliveryLog)
            .where(EmailDeliveryLog.campaign_id == campaign_id)
            .order_by(EmailDeliveryLog.created_at.desc())
            .limit(200)
        )
    ).scalars().all()
    return [
        {
            "id": l.id,
            "recipient_email": l.recipient_email,
            "sender_key": l.sender_key,
            "status": l.status,
            "error_message": l.error_message,
            "attempt_count": l.attempt_count,
            "sent_at": l.sent_at.isoformat() if l.sent_at else None,
        }
        for l in rows
    ]
