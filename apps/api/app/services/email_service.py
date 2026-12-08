"""
Dual-Sender Email Delivery Service (Zero Paid Dependencies Required).

Supports two genuinely separate sender identities:
1. pit_shop         -> ASRT.co Pit Shop (India marketplace notices)
2. community_events -> ASRT / Discord & Events (worldwide community & racing notices)

Honesty & Safety Rules:
- Never claims email delivery succeeded unless a real SMTP handoff succeeded.
- Routine background product syncs NEVER trigger subscriber emails.
- Only owner-approved EmailCampaign records are dispatched.
- Free/self-hosted SMTP options (e.g. Postfix/Haraka on Oracle VPS, Zoho Mail Free SMTP,
  Brevo Free tier 300/day, or Gmail App Password for low-volume testing) work via standard SMTP
  with SPF/DKIM/DMARC deliverability guidance.
"""

import asyncio
from datetime import datetime, timezone
from email.message import EmailMessage
import logging
import smtplib

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.crypto import decrypt_secret
from app.models.content import NewsletterSubscriber
from app.models.email_system import EmailCampaign, EmailDeliveryLog, EmailSenderConfig

logger = logging.getLogger("asrt.email")


def _send_smtp_sync(
    *,
    host: str,
    port: int,
    username: str,
    password: str,
    use_tls: bool,
    from_header: str,
    reply_to: str,
    to_email: str,
    subject: str,
    body_text: str,
    body_html: str,
) -> tuple[bool, str]:
    msg = EmailMessage()
    msg["From"] = from_header
    msg["To"] = to_email
    if reply_to:
        msg["Reply-To"] = reply_to
    msg["Subject"] = subject
    msg.set_content(body_text or "ASRT Platform Notification")
    if body_html:
        msg.add_alternative(body_html, subtype="html")

    try:
        if port == 465:
            with smtplib.SMTP_SSL(host, port, timeout=12) as server:
                if username and password:
                    server.login(username, password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(host, port, timeout=12) as server:
                server.ehlo()
                if use_tls:
                    server.starttls()
                    server.ehlo()
                if username and password:
                    server.login(username, password)
                server.send_message(msg)
        return True, ""
    except Exception as exc:
        logger.warning("SMTP send failed (%s): %s", type(exc).__name__, exc)
        return False, f"{type(exc).__name__}: {exc}"


async def send_via_sender_config(
    sender: EmailSenderConfig,
    *,
    to_email: str,
    subject: str,
    body_text: str,
    body_html: str = "",
) -> tuple[bool, str]:
    if sender.provider_type == "unconfigured" or not sender.smtp_host or not sender.from_email:
        return (
            False,
            f"Sender '{sender.display_name}' is not configured with an SMTP host and sender address yet.",
        )

    password = ""
    if sender.encrypted_smtp_password:
        try:
            password = decrypt_secret(sender.encrypted_smtp_password)
        except Exception:
            return False, "Stored SMTP password could not be decrypted. Please re-enter credentials."

    from_header = f"{sender.display_name} <{sender.from_email}>"
    return await asyncio.to_thread(
        _send_smtp_sync,
        host=sender.smtp_host,
        port=sender.smtp_port,
        username=sender.smtp_username,
        password=password,
        use_tls=sender.use_tls,
        from_header=from_header,
        reply_to=sender.reply_to_email or sender.from_email,
        to_email=to_email,
        subject=subject,
        body_text=body_text,
        body_html=body_html,
    )


async def run_sender_test_delivery(
    db: AsyncSession,
    sender: EmailSenderConfig,
    to_email: str,
) -> tuple[bool, str]:
    now = datetime.now(timezone.utc)
    brand_title = (
        "ASRT.co PIT SHOP" if sender.sender_key == "pit_shop" else "ASRT / Discord & Events"
    )
    ok, err = await send_via_sender_config(
        sender,
        to_email=to_email,
        subject=f"[{brand_title}] SMTP Verification Test",
        body_text=(
            f"This is a genuine SMTP verification test from {brand_title} "
            f"({sender.from_email}). Your sender configuration is operational."
        ),
        body_html=(
            f"<div style='font-family:sans-serif;background:#090b0f;color:#fff;padding:24px'>"
            f"<h2 style='margin:0 0 8px'>{brand_title}</h2>"
            f"<p style='color:#b8c0cc'>Genuine SMTP verification test succeeded from "
            f"<strong>{sender.from_email}</strong>.</p></div>"
        ),
    )
    sender.last_tested_at = now
    sender.last_test_status = "success" if ok else "error"
    sender.last_test_error = "" if ok else err
    if ok:
        sender.is_verified = True
        sender.verified_at = now
    await db.commit()
    return ok, err


async def dispatch_approved_campaign(db: AsyncSession, campaign: EmailCampaign) -> EmailCampaign:
    """
    Dispatches an owner-approved email campaign strictly using its designated sender identity
    to verified, non-unsubscribed subscribers matching the campaign's audience category.
    """
    if campaign.status not in ("approved", "scheduled"):
        raise ValueError(
            f"Campaign must be owner-approved before sending (current status: '{campaign.status}')."
        )

    sender = (
        await db.execute(
            select(EmailSenderConfig).where(EmailSenderConfig.sender_key == campaign.sender_key)
        )
    ).scalar_one_or_none()
    if sender is None or not sender.is_active or not sender.is_verified:
        raise ValueError(
            f"Sender identity '{campaign.sender_key}' must be verified (via real SMTP test) and active before dispatching campaigns."
        )

    query = select(NewsletterSubscriber).where(
        NewsletterSubscriber.consent_given.is_(True),
        NewsletterSubscriber.is_verified.is_(True),
        NewsletterSubscriber.unsubscribed_at.is_(None),
    )
    if campaign.audience_filter == "pit_shop_verified":
        query = query.where(NewsletterSubscriber.subscribed_pit_shop.is_(True))
    elif campaign.audience_filter == "community_verified":
        query = query.where(NewsletterSubscriber.subscribed_community_events.is_(True))

    subscribers = (await db.execute(query)).scalars().all()
    settings = get_settings()
    frontend_base = settings.frontend_url.rstrip("/")

    campaign.status = "sending"
    campaign.total_recipients = len(subscribers)
    campaign.sent_count = 0
    campaign.failed_count = 0
    await db.flush()

    now = datetime.now(timezone.utc)
    for sub in subscribers:
        unsub_url = f"{frontend_base}/email/unsubscribe?token={sub.unsubscribe_token}"
        footer_text = f"\n\n---\nManage preferences or unsubscribe: {unsub_url}"
        footer_html = (
            f"<hr style='border:0;border-top:1px solid #262a33;margin:24px 0'/>"
            f"<p style='font-size:12px;color:#8e96a4'>"
            f"<a href='{unsub_url}' style='color:#e10600'>Manage Email Preferences / Unsubscribe</a></p>"
        )
        ok, err = await send_via_sender_config(
            sender,
            to_email=sub.email,
            subject=campaign.subject,
            body_text=(campaign.body_text or "") + footer_text,
            body_html=(campaign.body_html or f"<p>{campaign.body_text}</p>") + footer_html,
        )
        db.add(
            EmailDeliveryLog(
                campaign_id=campaign.id,
                subscriber_id=sub.id,
                recipient_email=sub.email,
                sender_key=campaign.sender_key,
                status="sent" if ok else "failed",
                error_message="" if ok else err,
                attempt_count=1,
                sent_at=now if ok else None,
            )
        )
        if ok:
            campaign.sent_count += 1
        else:
            campaign.failed_count += 1

    campaign.sent_at = now
    campaign.status = "sent" if (campaign.failed_count == 0 or campaign.sent_count > 0) else "failed"
    await db.commit()
    await db.refresh(campaign)
    return campaign


async def run_due_email_campaigns_pass(db: AsyncSession) -> int:
    """Background worker pass: dispatches scheduled owner-approved campaigns whose time has arrived."""
    now = datetime.now(timezone.utc)
    due = (
        await db.execute(
            select(EmailCampaign).where(
                EmailCampaign.status == "scheduled",
                EmailCampaign.approved_by_user_id.is_not(None),
                EmailCampaign.scheduled_for.is_not(None),
                EmailCampaign.scheduled_for <= now,
            )
        )
    ).scalars().all()
    dispatched = 0
    for camp in due:
        try:
            await dispatch_approved_campaign(db, camp)
            dispatched += 1
        except Exception as exc:
            logger.warning("Scheduled email campaign %s skipped/failed: %s", camp.id, exc)
    return dispatched
