from datetime import datetime, timezone
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.models.cms import BrandSettings, NavigationItem, SitePage
from app.models.content import (
    ContactEnquiry,
    NewsArticle,
    NewsletterSubscriber,
    PitStopDeal,
)
from app.models.directory import Collaborator, Partner, Sponsor
from app.models.drivers import DriverProfile, DriverSimulatorProfile
from app.models.racing import RacingEvent
from app.schemas.cms import BrandSettingsOut, NavigationItemOut, SitePageOut
from app.schemas.platform import (
    ContactEnquiryCreate,
    DirectoryCardOut,
    DriverCardOut,
    DriverSimulatorOut,
    HomePagePayload,
    NewsCardOut,
    NewsletterSubscribeRequest,
    PitStopDealCardOut,
    RacingEventCardOut,
)

router = APIRouter(prefix="/public", tags=["Public Website"])


def _driver_to_card(driver: DriverProfile) -> DriverCardOut:
    return DriverCardOut(
        id=driver.id,
        slug=driver.slug,
        racing_name=driver.racing_name,
        country_code=driver.country_code,
        car_number=driver.car_number,
        bio=driver.bio,
        is_featured=driver.is_featured,
        is_sim_shepherd=driver.is_sim_shepherd,
        sim_shepherd_role=driver.sim_shepherd_role,
        steam_verified=driver.steam_verified_at is not None,
        discord_linked=driver.discord_linked_at is not None,
        simulators=[DriverSimulatorOut.model_validate(s) for s in driver.simulators],
    )


@router.get("/home", response_model=HomePagePayload)
async def get_homepage_payload(db: AsyncSession = Depends(get_db)):
    brand_res = await db.execute(
        select(BrandSettings).where(BrandSettings.singleton_key == "primary")
    )
    brand = brand_res.scalar_one_or_none()
    if brand is None:
        raise HTTPException(status_code=500, detail="Brand settings missing.")

    nav_res = await db.execute(
        select(NavigationItem)
        .where(NavigationItem.is_visible.is_(True))
        .order_by(NavigationItem.sort_order.asc())
    )
    page_res = await db.execute(
        select(SitePage)
        .options(selectinload(SitePage.sections))
        .where(SitePage.slug == "home")
    )
    page = page_res.scalar_one_or_none()
    if page is None:
        raise HTTPException(status_code=404, detail="Home page not initialized.")

    featured_drivers_res = await db.execute(
        select(DriverProfile)
        .options(selectinload(DriverProfile.simulators))
        .where(DriverProfile.is_public.is_(True), DriverProfile.is_featured.is_(True))
        .limit(6)
    )
    sim_shepherds_count_res = await db.execute(
        select(func.count(DriverProfile.id)).where(
            DriverProfile.is_public.is_(True), DriverProfile.is_sim_shepherd.is_(True)
        )
    )
    partners_res = await db.execute(
        select(Partner)
        .where(Partner.is_published.is_(True), Partner.is_featured.is_(True))
        .order_by(Partner.sort_order.asc())
        .limit(6)
    )
    sponsors_res = await db.execute(
        select(Sponsor)
        .where(Sponsor.is_published.is_(True), Sponsor.is_featured.is_(True))
        .order_by(Sponsor.sort_order.asc())
        .limit(6)
    )
    news_res = await db.execute(
        select(NewsArticle)
        .where(NewsArticle.status == "published")
        .order_by(NewsArticle.published_at.desc())
        .limit(3)
    )
    events_res = await db.execute(
        select(RacingEvent)
        .where(RacingEvent.status.in_(["upcoming", "registration_open", "live"]))
        .order_by(RacingEvent.starts_at.asc())
        .limit(3)
    )
    deals_res = await db.execute(
        select(PitStopDeal)
        .where(PitStopDeal.is_published.is_(True), PitStopDeal.is_featured.is_(True))
        .order_by(PitStopDeal.last_checked_at.desc())
        .limit(4)
    )

    return HomePagePayload(
        brand=BrandSettingsOut.model_validate(brand),
        navigation=[NavigationItemOut.model_validate(n) for n in nav_res.scalars().all()],
        page=SitePageOut.model_validate(page),
        featured_drivers=[_driver_to_card(d) for d in featured_drivers_res.scalars().all()],
        sim_shepherds_count=sim_shepherds_count_res.scalar_one() or 0,
        featured_partners=[
            DirectoryCardOut(
                id=p.id,
                slug=p.slug,
                name=p.name,
                tagline=p.tagline,
                website_url=p.website_url,
                is_featured=p.is_featured,
                category_label=p.partner_category,
            )
            for p in partners_res.scalars().all()
        ],
        featured_sponsors=[
            DirectoryCardOut(
                id=s.id,
                slug=s.slug,
                name=s.name,
                tagline=s.tagline,
                website_url=s.website_url,
                is_featured=s.is_featured,
                category_label=s.tier,
            )
            for s in sponsors_res.scalars().all()
        ],
        latest_news=[NewsCardOut.model_validate(n) for n in news_res.scalars().all()],
        upcoming_events=[RacingEventCardOut.model_validate(e) for e in events_res.scalars().all()],
        featured_pit_stop_deals=[
            PitStopDealCardOut.model_validate(d) for d in deals_res.scalars().all()
        ],
    )


@router.get("/sim-shepherds", response_model=list[DriverCardOut])
async def list_sim_shepherds(
    simulator: str | None = Query(default=None, pattern=r"^(acc|lmu|iracing)$"),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(DriverProfile)
        .options(selectinload(DriverProfile.simulators))
        .where(DriverProfile.is_public.is_(True), DriverProfile.is_sim_shepherd.is_(True))
    )
    if simulator:
        query = query.join(DriverSimulatorProfile).where(
            DriverSimulatorProfile.simulator == simulator
        )
    res = await db.execute(query.offset(offset).limit(limit))
    return [_driver_to_card(d) for d in res.scalars().unique().all()]


@router.get("/drivers", response_model=list[DriverCardOut])
async def list_drivers(
    q: str | None = Query(default=None, max_length=80),
    simulator: str | None = Query(default=None, pattern=r"^(acc|lmu|iracing)$"),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(DriverProfile)
        .options(selectinload(DriverProfile.simulators))
        .where(DriverProfile.is_public.is_(True))
    )
    if q:
        query = query.where(DriverProfile.racing_name.ilike(f"%{q}%"))
    if simulator:
        query = query.join(DriverSimulatorProfile).where(
            DriverSimulatorProfile.simulator == simulator
        )
    res = await db.execute(query.offset(offset).limit(limit))
    return [_driver_to_card(d) for d in res.scalars().unique().all()]


@router.get("/partners", response_model=list[DirectoryCardOut])
async def list_partners(
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Partner)
        .where(Partner.is_published.is_(True))
        .order_by(Partner.sort_order.asc())
        .offset(offset)
        .limit(limit)
    )
    return [
        DirectoryCardOut(
            id=p.id,
            slug=p.slug,
            name=p.name,
            tagline=p.tagline,
            website_url=p.website_url,
            is_featured=p.is_featured,
            category_label=p.partner_category,
        )
        for p in res.scalars().all()
    ]


@router.get("/collaborators", response_model=list[DirectoryCardOut])
async def list_collaborators(
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Collaborator)
        .where(Collaborator.is_published.is_(True))
        .order_by(Collaborator.sort_order.asc())
        .offset(offset)
        .limit(limit)
    )
    return [
        DirectoryCardOut(
            id=c.id,
            slug=c.slug,
            name=c.name,
            tagline=c.tagline,
            website_url=c.website_url,
            is_featured=c.is_featured,
            category_label=c.collaborator_type,
        )
        for c in res.scalars().all()
    ]


@router.get("/sponsors", response_model=list[DirectoryCardOut])
async def list_sponsors(
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Sponsor)
        .where(Sponsor.is_published.is_(True))
        .order_by(Sponsor.sort_order.asc())
        .offset(offset)
        .limit(limit)
    )
    return [
        DirectoryCardOut(
            id=s.id,
            slug=s.slug,
            name=s.name,
            tagline=s.tagline,
            website_url=s.website_url,
            is_featured=s.is_featured,
            category_label=s.tier,
        )
        for s in res.scalars().all()
    ]


@router.get("/racing/events", response_model=list[RacingEventCardOut])
async def list_racing_events(
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(RacingEvent)
        .where(RacingEvent.status != "draft")
        .order_by(RacingEvent.starts_at.desc())
        .offset(offset)
        .limit(limit)
    )
    return [RacingEventCardOut.model_validate(e) for e in res.scalars().all()]


@router.get("/news", response_model=list[NewsCardOut])
async def list_news(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(NewsArticle)
        .where(NewsArticle.status == "published")
        .order_by(NewsArticle.published_at.desc())
        .offset(offset)
        .limit(limit)
    )
    return [NewsCardOut.model_validate(n) for n in res.scalars().all()]


@router.get("/pit-stop", response_model=list[PitStopDealCardOut])
async def list_pit_stop_deals(
    category: str | None = Query(default=None),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    query = select(PitStopDeal).where(PitStopDeal.is_published.is_(True))
    if category:
        query = query.where(PitStopDeal.category == category)
    res = await db.execute(
        query.order_by(PitStopDeal.last_checked_at.desc()).offset(offset).limit(limit)
    )
    return [PitStopDealCardOut.model_validate(d) for d in res.scalars().all()]


@router.post("/enquiries", status_code=status.HTTP_201_CREATED)
async def submit_contact_enquiry(
    payload: ContactEnquiryCreate,
    db: AsyncSession = Depends(get_db),
):
    enquiry = ContactEnquiry(
        enquiry_type=payload.enquiry_type,
        sender_name=payload.sender_name,
        sender_email=payload.sender_email,
        organization=payload.organization,
        discord_handle=payload.discord_handle,
        subject=payload.subject,
        message=payload.message,
        status="new",
    )
    db.add(enquiry)
    await db.commit()
    return {
        "id": enquiry.id,
        "status": "received",
        "message": "Your enquiry has been logged safely for the ASRT team.",
    }


@router.post("/newsletter/subscribe", status_code=status.HTTP_201_CREATED)
async def subscribe_newsletter(
    payload: NewsletterSubscribeRequest,
    db: AsyncSession = Depends(get_db),
):
    if not payload.explicit_consent:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Explicit opt-in consent is required to subscribe to ASRT updates.",
        )

    existing = await db.execute(
        select(NewsletterSubscriber).where(NewsletterSubscriber.email == payload.email.lower())
    )
    sub = existing.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if sub:
        sub.consent_given = True
        sub.consent_timestamp = now
        sub.unsubscribed_at = None
    else:
        sub = NewsletterSubscriber(
            email=payload.email.lower(),
            consent_given=True,
            consent_timestamp=now,
            unsubscribe_token=secrets.token_urlsafe(32),
        )
        db.add(sub)
    await db.commit()
    return {
        "status": "subscribed",
        "unsubscribe_token_issued": True,
        "message": "Subscription confirmed with explicit consent.",
    }
