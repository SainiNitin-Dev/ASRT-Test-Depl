"""
Dual-Sender Email System Models:
Two genuinely separate sender identities/configurations:
  1. pit_shop          -> ASRT.co Pit Shop (India marketplace products, deals & updates)
  2. community_events  -> ASRT / Discord & Events (worldwide races, Discord & community news)

Email is strictly for optional verified subscriptions and owner-approved announcements —
NEVER used for website registration or login.
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class EmailSenderConfig(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "email_sender_configs"

    # Strictly two separate sender identities: pit_shop | community_events
    sender_key: Mapped[str] = mapped_column(String(48), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(140), nullable=False)
    from_email: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    reply_to_email: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    # unconfigured | smtp | self_hosted_relay
    provider_type: Mapped[str] = mapped_column(String(48), default="unconfigured", nullable=False)
    smtp_host: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    smtp_port: Mapped[int] = mapped_column(Integer, default=587, nullable=False)
    smtp_username: Mapped[str] = mapped_column(String(255), default="", nullable=False)
    # Fernet-encrypted SMTP password / app secret; NEVER returned in plaintext
    encrypted_smtp_password: Mapped[str] = mapped_column(Text, default="", nullable=False)
    use_tls: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    # never | success | error
    last_test_status: Mapped[str] = mapped_column(String(32), default="never", nullable=False)
    last_test_error: Mapped[str] = mapped_column(Text, default="", nullable=False)
    last_tested_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class EmailCampaign(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Owner-approved email broadcasts & digests (never triggered automatically by routine feed syncs)."""

    __tablename__ = "email_campaigns"

    # pit_shop | community_events
    sender_key: Mapped[str] = mapped_column(String(48), nullable=False, index=True)
    subject: Mapped[str] = mapped_column(String(220), nullable=False)
    preview_text: Mapped[str] = mapped_column(String(260), default="", nullable=False)
    body_html: Mapped[str] = mapped_column(Text, default="", nullable=False)
    body_text: Mapped[str] = mapped_column(Text, default="", nullable=False)
    # instant_approved | digest | monthly
    cadence_type: Mapped[str] = mapped_column(String(32), default="instant_approved", nullable=False)
    # pit_shop_verified | community_verified | all_verified
    audience_filter: Mapped[str] = mapped_column(String(48), default="community_verified", nullable=False)
    # draft | approved | scheduled | sending | sent | failed | cancelled
    status: Mapped[str] = mapped_column(String(32), default="draft", nullable=False, index=True)
    scheduled_for: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    approved_by_user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    approved_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    total_recipients: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    sent_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    failed_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_by_user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )


class EmailDeliveryLog(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Per-recipient delivery & retry audit trail for email campaigns."""

    __tablename__ = "email_delivery_logs"

    campaign_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("email_campaigns.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subscriber_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("newsletter_subscribers.id", ondelete="SET NULL"), nullable=True
    )
    recipient_email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    sender_key: Mapped[str] = mapped_column(String(48), nullable=False)
    # queued | sent | failed | skipped_unsubscribed
    status: Mapped[str] = mapped_column(String(32), default="queued", nullable=False, index=True)
    error_message: Mapped[str] = mapped_column(Text, default="", nullable=False)
    attempt_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
