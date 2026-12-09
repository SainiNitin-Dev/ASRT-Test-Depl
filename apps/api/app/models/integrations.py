from datetime import datetime
from typing import Any, Optional

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class WebhookEndpoint(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Outbound webhook subscriptions for ARC Discord bot and future automation services."""

    __tablename__ = "webhook_endpoints"

    name: Mapped[str] = mapped_column(String(120), nullable=False)
    target_url: Mapped[str] = mapped_column(String(512), nullable=False)
    secret_hash: Mapped[str] = mapped_column(String(128), nullable=False)
    subscribed_events_json: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    last_triggered_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class WebhookDelivery(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "webhook_deliveries"

    endpoint_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("webhook_endpoints.id", ondelete="CASCADE"), nullable=False, index=True
    )
    event_type: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    payload_json: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    http_status: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    attempt_count: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    # queued | delivered | failed
    status: Mapped[str] = mapped_column(String(32), default="queued", nullable=False, index=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class DiscordRoleMapping(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """
    Centrally managed Discord role mappings separating:
    - automatic: approved automatic assignment on verified membership (e.g. ASRT Member, Driver)
    - approval_required: granted only after explicit Owner/Admin approval (e.g. Sim Shepherd, Partner)
    - staff_only: NEVER eligible for automatic assignment (e.g. Moderator, Administrator)
    """

    __tablename__ = "discord_role_mappings"

    role_key: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    display_name: Mapped[str] = mapped_column(String(120), nullable=False)
    discord_role_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    # automatic | approval_required | staff_only
    assignment_mode: Mapped[str] = mapped_column(String(32), default="approval_required", nullable=False)
    auto_assign_on_verify: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    description: Mapped[str] = mapped_column(String(320), default="", nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class DiscordIntegrationState(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Tracks truthful Discord Bot & Guild verification health, timestamps, and recoverable errors."""

    __tablename__ = "discord_integration_state"

    singleton_key: Mapped[str] = mapped_column(String(32), unique=True, default="primary", nullable=False)
    guild_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    guild_name: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    bot_user_id: Mapped[str] = mapped_column(String(64), default="", nullable=False)
    bot_username: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    bot_top_role_position: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # unconfigured | healthy | degraded | error
    status: Mapped[str] = mapped_column(String(32), default="unconfigured", nullable=False)
    last_verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_sync_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    last_error: Mapped[str] = mapped_column(Text, default="", nullable=False)
    consecutive_failures: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
