"""
Website-Native ASRT Social System:
- Friendships (with canonical pair uniqueness & strict state transitions)
- Blocks & User/Message Abuse Reports
- One-to-One Private Conversations & Direct Messages (strict participant isolation)
"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class Friendship(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "friendships"

    # Canonical sorted driver ID pair "min_id:max_id" prevents duplicate reverse requests
    pair_key: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    requester_driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    addressee_driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # pending | accepted | declined | cancelled
    status: Mapped[str] = mapped_column(String(24), default="pending", nullable=False, index=True)
    responded_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)


class DriverBlock(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "driver_blocks"
    __table_args__ = (
        UniqueConstraint("blocker_driver_id", "blocked_driver_id", name="uq_driver_block_pair"),
    )

    blocker_driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    blocked_driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reason: Mapped[str] = mapped_column(String(240), default="", nullable=False)


class Conversation(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "conversations"

    pair_key: Mapped[str] = mapped_column(String(80), unique=True, nullable=False, index=True)
    last_message_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True, index=True
    )

    participants: Mapped[list["ConversationParticipant"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan"
    )
    messages: Mapped[list["DirectMessage"]] = relationship(
        back_populates="conversation", cascade="all, delete-orphan"
    )


class ConversationParticipant(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "conversation_participants"
    __table_args__ = (
        UniqueConstraint("conversation_id", "driver_id", name="uq_conversation_participant"),
    )

    conversation_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    last_read_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    notifications_muted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    conversation: Mapped[Conversation] = relationship(back_populates="participants")


class DirectMessage(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "direct_messages"

    conversation_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("conversations.id", ondelete="CASCADE"), nullable=False, index=True
    )
    sender_driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    body: Mapped[str] = mapped_column(Text, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    deleted_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    is_reported: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    conversation: Mapped[Conversation] = relationship(back_populates="messages")


class UserReport(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "user_reports"

    reporter_driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    reported_driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    message_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("direct_messages.id", ondelete="SET NULL"), nullable=True
    )
    # harassment | spam | impersonation | message_abuse | other
    category: Mapped[str] = mapped_column(String(48), default="other", nullable=False, index=True)
    details: Mapped[str] = mapped_column(Text, default="", nullable=False)
    # open | under_review | resolved | dismissed
    status: Mapped[str] = mapped_column(String(32), default="open", nullable=False, index=True)
    reviewed_by_user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    resolution_notes: Mapped[str] = mapped_column(Text, default="", nullable=False)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
