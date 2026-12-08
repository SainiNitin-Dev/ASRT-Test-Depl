from datetime import datetime
from typing import Any, Optional

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class RacingEvent(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "racing_events"

    slug: Mapped[str] = mapped_column(String(140), unique=True, nullable=False, index=True)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    championship_name: Mapped[Optional[str]] = mapped_column(String(160), nullable=True, index=True)
    # acc | lmu | iracing | multi
    simulator: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    track_name: Mapped[str] = mapped_column(String(160), default="", nullable=False)
    car_class: Mapped[str] = mapped_column(String(120), default="", nullable=False)
    # draft | upcoming | registration_open | live | completed | cancelled
    status: Mapped[str] = mapped_column(String(32), default="draft", nullable=False, index=True)

    starts_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True, index=True)
    ends_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    registration_opens_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    registration_closes_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    max_entries: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    briefing_markdown: Mapped[str] = mapped_column(Text, default="", nullable=False)
    schedule_json: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    banner_media_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)

    entries: Mapped[list["EventEntry"]] = relationship(back_populates="event", cascade="all, delete-orphan")
    results: Mapped[list["RaceResult"]] = relationship(back_populates="event", cascade="all, delete-orphan")


class EventEntry(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "event_entries"

    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("racing_events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    car_number: Mapped[Optional[str]] = mapped_column(String(16), nullable=True)
    car_model: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    team_name: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    # registered | confirmed | waitlist | withdrawn
    status: Mapped[str] = mapped_column(String(32), default="registered", nullable=False)

    event: Mapped[RacingEvent] = relationship(back_populates="entries")


class RaceResult(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "race_results"

    event_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("racing_events.id", ondelete="CASCADE"), nullable=False, index=True
    )
    driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    laps_completed: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    best_lap_ms: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    total_time_ms: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    points_awarded: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # finished | dnf | dsq | dns
    status_flag: Mapped[str] = mapped_column(String(16), default="finished", nullable=False)
    verified_by_user_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )

    event: Mapped[RacingEvent] = relationship(back_populates="results")


class ChampionshipStanding(Base, UUIDPrimaryKeyMixin, TimestampMixin):
    __tablename__ = "championship_standings"

    championship_name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    simulator: Mapped[str] = mapped_column(String(32), nullable=False, index=True)
    season_label: Mapped[str] = mapped_column(String(64), nullable=False)
    driver_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("driver_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    position: Mapped[int] = mapped_column(Integer, nullable=False)
    points: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    races_started: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    wins: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    podiums: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
