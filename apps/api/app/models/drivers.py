from datetime import datetime
from typing import Any, Optional

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class DriverProfile(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "driver_profiles"

    user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), unique=True, nullable=True
    )
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    racing_name: Mapped[str] = mapped_column(String(120), nullable=False, index=True)
    real_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    bio: Mapped[str] = mapped_column(Text, default="", nullable=False)
    country_code: Mapped[str] = mapped_column(String(8), default="", nullable=False)
    show_country_publicly: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    car_number: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)

    # Visibility & team membership
    is_public: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    featured_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_sim_shepherd: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    sim_shepherd_role: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)

    # Verified identity links (never fabricated)
    steam_id_64: Mapped[Optional[str]] = mapped_column(String(32), unique=True, nullable=True, index=True)
    steam_verified_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    steam_profile_url: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    discord_user_id: Mapped[Optional[str]] = mapped_column(String(64), unique=True, nullable=True, index=True)
    discord_username: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    discord_linked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Media — original photograph preserved; approved AI portrait shown only after explicit consent
    avatar_media_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    avatar_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    approved_portrait_media_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    approved_portrait_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)

    simulators: Mapped[list["DriverSimulatorProfile"]] = relationship(
        back_populates="driver",
        cascade="all, delete-orphan",
    )
    portrait_jobs: Mapped[list["DriverPortraitJob"]] = relationship(
        back_populates="driver",
        cascade="all, delete-orphan",
    )


class DriverSimulatorProfile(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Explicitly separates verified simulator credentials/stats from self-declared entries."""

    __tablename__ = "driver_simulator_profiles"

    driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    # acc | lmu | iracing
    simulator: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    in_game_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    primary_class: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    # verified | self_declared | unavailable
    verification_status: Mapped[str] = mapped_column(
        String(32), default="self_declared", nullable=False, index=True
    )
    verification_source: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    stats_json: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    last_synced_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    driver: Mapped[DriverProfile] = relationship(back_populates="simulators")


class DriverPortraitJob(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Modular AI driver portrait pipeline with non-destructive original photo preservation and explicit driver approval."""

    __tablename__ = "driver_portrait_jobs"

    driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    original_media_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="RESTRICT"), nullable=False
    )
    generated_media_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    suit_design_key: Mapped[str] = mapped_column(String(80), default="asrt_standard_red", nullable=False)
    provider_name: Mapped[str] = mapped_column(String(80), default="disabled", nullable=False)
    # queued | processing | preview_ready | approved | rejected | failed
    status: Mapped[str] = mapped_column(String(32), default="queued", nullable=False, index=True)
    driver_approved: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    approved_by_driver_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    driver: Mapped[DriverProfile] = relationship(back_populates="portrait_jobs")
