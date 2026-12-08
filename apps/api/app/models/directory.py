from datetime import datetime
from typing import Any, Optional

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, TimestampMixin, UUIDPrimaryKeyMixin


class _DirectoryEntityMixin:
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(160), nullable=False, index=True)
    tagline: Mapped[str] = mapped_column(String(240), default="", nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    products_services: Mapped[str] = mapped_column(Text, default="", nullable=False)

    logo_media_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )
    logo_url: Mapped[str] = mapped_column(String(512), default="", nullable=False)
    banner_media_id: Mapped[Optional[str]] = mapped_column(
        String(36), ForeignKey("media_assets.id", ondelete="SET NULL"), nullable=True
    )

    website_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    instagram_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    youtube_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    discord_url: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    other_links_json: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)

    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False, index=True)
    sort_order: Mapped[int] = mapped_column(Integer, default=0, nullable=False)


class Partner(_DirectoryEntityMixin, Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Approved business partners — independently managed from Collaborators and Sponsors."""

    __tablename__ = "partners"

    partner_category: Mapped[str] = mapped_column(String(80), default="Business Partner", nullable=False)


class Collaborator(_DirectoryEntityMixin, Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Creators, communities, teams, and organisations collaborating with ASRT."""

    __tablename__ = "collaborators"

    # creator | community | team | organisation
    collaborator_type: Mapped[str] = mapped_column(String(64), default="community", nullable=False)


class Sponsor(_DirectoryEntityMixin, Base, UUIDPrimaryKeyMixin, TimestampMixin):
    """Dedicated sponsor profiles with campaign metadata — independently managed."""

    __tablename__ = "sponsors"

    tier: Mapped[str] = mapped_column(String(64), default="Official Sponsor", nullable=False)
    campaign_title: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    campaign_description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    active_from: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    active_until: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
