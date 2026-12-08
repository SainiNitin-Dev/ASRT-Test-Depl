from datetime import datetime
from typing import Any, Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.schemas.cms import BrandSettingsOut, NavigationItemOut, SitePageOut


class DriverSimulatorOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    simulator: str
    in_game_name: Optional[str]
    primary_class: Optional[str]
    verification_status: str
    verification_source: Optional[str]
    stats_json: dict[str, Any]


class DriverCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    racing_name: str
    country_code: str
    car_number: Optional[str]
    bio: str
    is_featured: bool
    is_sim_shepherd: bool
    sim_shepherd_role: Optional[str]
    steam_verified: bool = False
    discord_linked: bool = False
    simulators: list[DriverSimulatorOut] = []


class DirectoryCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    name: str
    tagline: str
    website_url: Optional[str]
    is_featured: bool
    category_label: str = ""


class NewsCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    title: str
    excerpt: str
    category: str
    published_at: Optional[datetime]


class RacingEventCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    title: str
    championship_name: Optional[str]
    simulator: str
    track_name: str
    car_class: str
    status: str
    starts_at: Optional[datetime]


class PitStopDealCardOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    slug: str
    title: str
    category: str
    brand: str
    retailer_name: str
    price_inr: int
    mrp_inr: Optional[int]
    availability_status: str
    product_url: str
    source_type: str
    last_checked_at: datetime


class HomePagePayload(BaseModel):
    brand: BrandSettingsOut
    navigation: list[NavigationItemOut]
    page: SitePageOut
    featured_drivers: list[DriverCardOut]
    sim_shepherds_count: int
    featured_partners: list[DirectoryCardOut]
    featured_sponsors: list[DirectoryCardOut]
    latest_news: list[NewsCardOut]
    upcoming_events: list[RacingEventCardOut]
    featured_pit_stop_deals: list[PitStopDealCardOut]


class ContactEnquiryCreate(BaseModel):
    enquiry_type: str = Field(pattern=r"^(general|partnership|collaboration|team)$")
    sender_name: str = Field(min_length=2, max_length=120)
    sender_email: EmailStr
    organization: Optional[str] = Field(default=None, max_length=160)
    discord_handle: Optional[str] = Field(default=None, max_length=120)
    subject: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=10, max_length=5000)


class NewsletterSubscribeRequest(BaseModel):
    email: EmailStr
    explicit_consent: bool = Field(
        description="Must be explicitly true to record newsletter opt-in consent."
    )
