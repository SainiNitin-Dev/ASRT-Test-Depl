from datetime import datetime, timedelta, timezone
import secrets

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import and_, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import get_optional_current_user
from app.models.cms import BrandSettings, NavigationItem, SitePage
from app.models.content import (
    ContactEnquiry,
    NewsArticle,
    NewsletterSubscriber,
    PitStopDeal,
)
from app.models.directory import Collaborator, Partner, Sponsor
from app.models.drivers import DriverProfile, DriverSimulatorProfile
from app.models.marketplace import CanonicalProduct
from app.models.racing import EventEntry, RaceResult, RacingEvent
from app.models.social import DriverBlock, Friendship
from app.models.users import User
from app.services.sim_sync import (
    SUPPORTED_SIMULATOR_CATALOG,
    iracing_adapter,
    is_eligible_for_directory,
)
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
    RecentResultHighlightOut,
    VerifiedPlatformStatsOut,
)

router = APIRouter(prefix="/public", tags=["Public Website"])

PIT_STOP_STALE_DAYS = 14


def _safe_public_url(url: str | None) -> str | None:
    if not url:
        return None
    trimmed = url.strip()
    if trimmed.startswith(("https://", "http://", "/")):
        return trimmed
    return None


def _driver_to_card(driver: DriverProfile) -> DriverCardOut:
    """Maps a public driver profile while strictly enforcing privacy controls."""
    # Never expose unapproved AI portraits; prefer approved portrait, then public avatar
    approved_image = driver.approved_portrait_url or driver.avatar_url or ""
    return DriverCardOut(
        id=driver.id,
        slug=driver.slug,
        racing_name=driver.racing_name,
        country_code=driver.country_code if driver.show_country_publicly else "",
        car_number=driver.car_number,
        bio=driver.bio,
        approved_image_url=approved_image,
        is_featured=driver.is_featured,
        featured_order=driver.featured_order,
        is_sim_shepherd=driver.is_sim_shepherd,
        sim_shepherd_role=driver.sim_shepherd_role if driver.is_sim_shepherd else None,
        steam_verified=driver.steam_verified_at is not None,
        discord_linked=driver.discord_linked_at is not None,
        simulators=[DriverSimulatorOut.model_validate(s) for s in driver.simulators],
    )


def _deal_to_card(deal: PitStopDeal) -> PitStopDealCardOut:
    now = datetime.now(timezone.utc)
    checked = deal.last_checked_at
    if checked.tzinfo is None:
        checked = checked.replace(tzinfo=timezone.utc)
    is_stale = (now - checked) > timedelta(days=PIT_STOP_STALE_DAYS)
    return PitStopDealCardOut(
        id=deal.id,
        slug=deal.slug,
        title=deal.title,
        category=deal.category,
        brand=deal.brand,
        retailer_name=deal.retailer_name,
        price_inr=deal.price_inr,
        mrp_inr=deal.mrp_inr,
        availability_status=deal.availability_status,
        product_url=_safe_public_url(deal.product_url) or "#",
        image_url=deal.image_url or "",
        source_type=deal.source_type,
        last_checked_at=deal.last_checked_at,
        is_stale=is_stale,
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
        .where(SitePage.slug == "home", SitePage.status == "published")
    )
    page = page_res.scalar_one_or_none()
    if page is None:
        raise HTTPException(status_code=404, detail="Home page not published.")

    # Featured drivers (admin-ordered, strictly public only)
    featured_drivers_res = await db.execute(
        select(DriverProfile)
        .options(selectinload(DriverProfile.simulators))
        .where(DriverProfile.is_public.is_(True), DriverProfile.is_featured.is_(True))
        .order_by(DriverProfile.featured_order.asc(), DriverProfile.racing_name.asc())
        .limit(6)
    )

    # Featured Sim Shepherds team drivers (strictly public & approved team members)
    sim_shepherds_res = await db.execute(
        select(DriverProfile)
        .options(selectinload(DriverProfile.simulators))
        .where(DriverProfile.is_public.is_(True), DriverProfile.is_sim_shepherd.is_(True))
        .order_by(DriverProfile.featured_order.asc(), DriverProfile.racing_name.asc())
        .limit(6)
    )

    # Independent Directories (Partners, Collaborators, Sponsors)
    partners_res = await db.execute(
        select(Partner)
        .where(Partner.is_published.is_(True), Partner.is_featured.is_(True))
        .order_by(Partner.sort_order.asc(), Partner.name.asc())
        .limit(6)
    )
    collaborators_res = await db.execute(
        select(Collaborator)
        .where(Collaborator.is_published.is_(True), Collaborator.is_featured.is_(True))
        .order_by(Collaborator.sort_order.asc(), Collaborator.name.asc())
        .limit(6)
    )
    sponsors_res = await db.execute(
        select(Sponsor)
        .where(Sponsor.is_published.is_(True), Sponsor.is_featured.is_(True))
        .order_by(Sponsor.sort_order.asc(), Sponsor.name.asc())
        .limit(6)
    )

    # Published News (featured first, then newest)
    news_res = await db.execute(
        select(NewsArticle)
        .where(NewsArticle.status == "published")
        .order_by(
            NewsArticle.is_featured.desc(),
            NewsArticle.featured_order.asc(),
            NewsArticle.published_at.desc(),
        )
        .limit(4)
    )

    # Upcoming & Active Racing Events
    events_res = await db.execute(
        select(RacingEvent)
        .where(RacingEvent.status.in_(["upcoming", "registration_open", "live"]))
        .order_by(RacingEvent.is_featured.desc(), RacingEvent.starts_at.asc())
        .limit(4)
    )

    # Recent Verified Race Results Highlights (completed events with P1 verified result)
    results_res = await db.execute(
        select(RaceResult, RacingEvent, DriverProfile)
        .join(RacingEvent, RaceResult.event_id == RacingEvent.id)
        .join(DriverProfile, RaceResult.driver_id == DriverProfile.id)
        .where(
            RacingEvent.status == "completed",
            RaceResult.position == 1,
            DriverProfile.is_public.is_(True),
        )
        .order_by(RacingEvent.starts_at.desc())
        .limit(3)
    )
    recent_results = [
        RecentResultHighlightOut(
            event_id=evt.id,
            event_slug=evt.slug,
            event_title=evt.title,
            simulator=evt.simulator,
            winner_racing_name=drv.racing_name,
            position=res_row.position,
            points_awarded=res_row.points_awarded,
            completed_at=evt.ends_at or evt.starts_at,
        )
        for res_row, evt, drv in results_res.all()
    ]

    # Featured Approved Pit Stop Deals
    deals_res = await db.execute(
        select(PitStopDeal)
        .where(PitStopDeal.is_published.is_(True), PitStopDeal.is_featured.is_(True))
        .order_by(PitStopDeal.last_checked_at.desc())
        .limit(4)
    )

    # Real Verified Database Counts (NEVER fabricated)
    pub_drivers_count = (
        await db.execute(
            select(func.count(DriverProfile.id)).where(DriverProfile.is_public.is_(True))
        )
    ).scalar_one() or 0
    sim_shepherds_count = (
        await db.execute(
            select(func.count(DriverProfile.id)).where(
                DriverProfile.is_public.is_(True), DriverProfile.is_sim_shepherd.is_(True)
            )
        )
    ).scalar_one() or 0
    active_events_count = (
        await db.execute(
            select(func.count(RacingEvent.id)).where(
                RacingEvent.status.in_(["upcoming", "registration_open", "live"])
            )
        )
    ).scalar_one() or 0
    pub_partners_count = (
        await db.execute(select(func.count(Partner.id)).where(Partner.is_published.is_(True)))
    ).scalar_one() or 0
    pub_collaborators_count = (
        await db.execute(
            select(func.count(Collaborator.id)).where(Collaborator.is_published.is_(True))
        )
    ).scalar_one() or 0
    pub_sponsors_count = (
        await db.execute(select(func.count(Sponsor.id)).where(Sponsor.is_published.is_(True)))
    ).scalar_one() or 0
    pub_news_count = (
        await db.execute(
            select(func.count(NewsArticle.id)).where(NewsArticle.status == "published")
        )
    ).scalar_one() or 0
    pub_deals_count = (
        await db.execute(
            select(func.count(PitStopDeal.id)).where(PitStopDeal.is_published.is_(True))
        )
    ).scalar_one() or 0
    pub_canonical_count = (
        await db.execute(
            select(func.count(CanonicalProduct.id)).where(
                CanonicalProduct.is_published.is_(True),
                CanonicalProduct.is_test_data.is_(False),
            )
        )
    ).scalar_one() or 0
    pub_deals_count += pub_canonical_count

    return HomePagePayload(
        brand=BrandSettingsOut.model_validate(brand),
        navigation=[NavigationItemOut.model_validate(n) for n in nav_res.scalars().all()],
        page=SitePageOut.model_validate(page),
        featured_drivers=[_driver_to_card(d) for d in featured_drivers_res.scalars().all()],
        featured_sim_shepherds=[_driver_to_card(d) for d in sim_shepherds_res.scalars().all()],
        sim_shepherds_count=sim_shepherds_count,
        featured_partners=[
            DirectoryCardOut(
                id=p.id,
                slug=p.slug,
                name=p.name,
                tagline=p.tagline,
                logo_url=p.logo_url or "",
                website_url=_safe_public_url(p.website_url),
                is_featured=p.is_featured,
                category_label=p.partner_category,
            )
            for p in partners_res.scalars().all()
        ],
        featured_collaborators=[
            DirectoryCardOut(
                id=c.id,
                slug=c.slug,
                name=c.name,
                tagline=c.tagline,
                logo_url=c.logo_url or "",
                website_url=_safe_public_url(c.website_url),
                is_featured=c.is_featured,
                category_label=c.collaborator_type,
            )
            for c in collaborators_res.scalars().all()
        ],
        featured_sponsors=[
            DirectoryCardOut(
                id=s.id,
                slug=s.slug,
                name=s.name,
                tagline=s.tagline,
                logo_url=s.logo_url or "",
                website_url=_safe_public_url(s.website_url),
                is_featured=s.is_featured,
                category_label=s.tier,
            )
            for s in sponsors_res.scalars().all()
        ],
        latest_news=[NewsCardOut.model_validate(n) for n in news_res.scalars().all()],
        upcoming_events=[RacingEventCardOut.model_validate(e) for e in events_res.scalars().all()],
        recent_verified_results=recent_results,
        featured_pit_stop_deals=[_deal_to_card(d) for d in deals_res.scalars().all()],
        verified_stats=VerifiedPlatformStatsOut(
            published_drivers=pub_drivers_count,
            published_sim_shepherds=sim_shepherds_count,
            active_events=active_events_count,
            published_partners=pub_partners_count,
            published_collaborators=pub_collaborators_count,
            published_sponsors=pub_sponsors_count,
            published_news=pub_news_count,
            published_pit_stop_deals=pub_deals_count,
        ),
    )


@router.get("/sim-shepherds", response_model=list[DriverCardOut])
async def list_sim_shepherds(
    simulator: str | None = Query(default=None, max_length=32),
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
            DriverSimulatorProfile.simulator == simulator.lower()
        )
    res = await db.execute(query.offset(offset).limit(limit))
    return [_driver_to_card(d) for d in res.scalars().unique().all()]


@router.get("/drivers/directories")
async def get_driver_simulator_directories(db: AsyncSession = Depends(get_db)):
    """
    Returns ASRT's supported simulator directories with exact deduplicated counts
    of eligible public drivers (never counting self-declared unverified entries
    or duplicating a driver within a directory).
    """
    public_drivers = (
        await db.execute(
            select(DriverProfile)
            .options(selectinload(DriverProfile.simulators))
            .where(DriverProfile.is_public.is_(True))
        )
    ).scalars().unique().all()

    directories = []
    for meta in SUPPORTED_SIMULATOR_CATALOG:
        key = meta["key"]
        eligible_ids = {
            d.id
            for d in public_drivers
            if any(is_eligible_for_directory(s, key) for s in d.simulators)
        }
        directories.append(
            {
                **meta,
                "eligible_driver_count": len(eligible_ids),
            }
        )

    return {
        "total_public_drivers": len(public_drivers),
        "iracing_provider_status": iracing_adapter.get_status(),
        "directories": directories,
    }


@router.get("/drivers", response_model=list[DriverCardOut])
async def list_drivers(
    q: str | None = Query(default=None, max_length=80),
    simulator: str | None = Query(default=None, max_length=32),
    verified_only: bool = Query(default=True),
    limit: int = Query(default=24, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    query = (
        select(DriverProfile)
        .options(selectinload(DriverProfile.simulators))
        .where(DriverProfile.is_public.is_(True))
        .order_by(DriverProfile.featured_order.asc(), DriverProfile.racing_name.asc())
    )
    if q:
        query = query.where(DriverProfile.racing_name.ilike(f"%{q}%"))
    all_rows = (await db.execute(query)).scalars().unique().all()

    if simulator:
        sim_key = simulator.lower().strip()
        filtered: list[DriverProfile] = []
        for drv in all_rows:
            if verified_only:
                if any(is_eligible_for_directory(s, sim_key) for s in drv.simulators):
                    filtered.append(drv)
            else:
                if sim_key == "no_hesi":
                    if any(
                        s.simulator.lower() == "ac"
                        and "no_hesi" in [str(t).lower() for t in (s.activity_tags_json or [])]
                        for s in drv.simulators
                    ):
                        filtered.append(drv)
                elif any(s.simulator.lower() == sim_key for s in drv.simulators):
                    filtered.append(drv)
        all_rows = filtered

    page_rows = all_rows[offset : offset + limit]
    return [_driver_to_card(d) for d in page_rows]


@router.get("/drivers/{slug}")
async def get_public_driver_profile(
    slug: str,
    viewer_user: User | None = Depends(get_optional_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Full public driver profile showing independent per-simulator playtime/status,
    clearly separated from ASRT membership date & actual ASRT race participation,
    plus live friendship/block relationship state for signed-in viewers.
    """
    driver = (
        await db.execute(
            select(DriverProfile)
            .options(selectinload(DriverProfile.simulators))
            .where(DriverProfile.slug == slug, DriverProfile.is_public.is_(True))
        )
    ).scalar_one_or_none()
    if driver is None:
        raise HTTPException(status_code=404, detail="Public driver profile not found.")

    # Actual ASRT event participation & verified results (strictly separate from Steam game hours)
    entries_count = (
        await db.execute(
            select(func.count(EventEntry.id)).where(
                EventEntry.driver_id == driver.id,
                EventEntry.status != "withdrawn",
            )
        )
    ).scalar_one() or 0
    results_rows = (
        await db.execute(
            select(RaceResult, RacingEvent)
            .join(RacingEvent, RaceResult.event_id == RacingEvent.id)
            .where(RaceResult.driver_id == driver.id)
            .order_by(RacingEvent.starts_at.desc())
            .limit(10)
        )
    ).all()

    # Determine signed-in viewer's relationship with this driver
    relationship_state = {
        "viewer_authenticated": False,
        "status": "anonymous",
        "friendship_id": None,
        "can_message": False,
    }
    if viewer_user is not None:
        viewer_driver = (
            await db.execute(select(DriverProfile).where(DriverProfile.user_id == viewer_user.id))
        ).scalar_one_or_none()
        if viewer_driver is not None:
            relationship_state["viewer_authenticated"] = True
            if viewer_driver.id == driver.id:
                relationship_state["status"] = "self"
            else:
                blocked = (
                    await db.execute(
                        select(DriverBlock.id).where(
                            or_(
                                and_(
                                    DriverBlock.blocker_driver_id == viewer_driver.id,
                                    DriverBlock.blocked_driver_id == driver.id,
                                ),
                                and_(
                                    DriverBlock.blocker_driver_id == driver.id,
                                    DriverBlock.blocked_driver_id == viewer_driver.id,
                                ),
                            )
                        )
                    )
                ).scalar_one_or_none()
                if blocked is not None:
                    relationship_state["status"] = "blocked"
                else:
                    lo, hi = sorted([viewer_driver.id, driver.id])
                    fr = (
                        await db.execute(
                            select(Friendship).where(Friendship.pair_key == f"{lo}:{hi}")
                        )
                    ).scalar_one_or_none()
                    if fr is None or fr.status in ("declined", "cancelled"):
                        relationship_state["status"] = "none"
                    elif fr.status == "accepted":
                        relationship_state["status"] = "friends"
                        relationship_state["friendship_id"] = fr.id
                        relationship_state["can_message"] = True
                    elif fr.status == "pending":
                        relationship_state["friendship_id"] = fr.id
                        relationship_state["status"] = (
                            "pending_outgoing"
                            if fr.requester_driver_id == viewer_driver.id
                            else "pending_incoming"
                        )

    simulators_out = []
    for s in driver.simulators:
        # Respect driver's public stats privacy setting while still showing simulator membership
        show_hours = bool(driver.show_stats_publicly and driver.stats_display_consent)
        simulators_out.append(
            {
                "simulator": s.simulator,
                "in_game_name": s.in_game_name,
                "primary_class": s.primary_class,
                "verification_status": s.verification_status,
                "verification_source": s.verification_source,
                "ownership_detected": s.ownership_detected,
                "eligible_for_directory": is_eligible_for_directory(s, s.simulator),
                "lifetime_minutes": s.lifetime_minutes if show_hours else None,
                "recent_2w_minutes": s.recent_2w_minutes if show_hours else None,
                "last_played_at": (
                    s.last_played_at.isoformat() if (show_hours and s.last_played_at) else None
                ),
                "last_synced_at": s.last_synced_at.isoformat() if s.last_synced_at else None,
                "activity_tags": s.activity_tags_json or [],
                "sync_status": s.sync_status,
                "hours_hidden_by_privacy": not show_hours,
            }
        )

    return {
        "driver": {
            "id": driver.id,
            "slug": driver.slug,
            "racing_name": driver.racing_name,
            "real_name": driver.real_name if driver.show_real_name_publicly else None,
            "country_code": driver.country_code if driver.show_country_publicly else "",
            "car_number": driver.car_number,
            "bio": driver.bio,
            "experience_level": driver.experience_level,
            "preferred_classes": driver.preferred_classes_json or [],
            "approved_image_url": driver.approved_portrait_url or driver.avatar_url or "",
            "is_sim_shepherd": driver.is_sim_shepherd,
            "sim_shepherd_role": driver.sim_shepherd_role if driver.is_sim_shepherd else None,
            "steam_verified": driver.steam_verified_at is not None,
            "steam_profile_url": _safe_public_url(driver.steam_profile_url),
            "discord_linked": driver.discord_linked_at is not None,
            "discord_username": driver.discord_username,
            "discord_profile_url": (
                f"https://discord.com/users/{driver.discord_user_id}"
                if driver.discord_user_id
                else None
            ),
            "social_links": driver.social_links_json or {},
            "achievements": driver.achievements_json or [],
            "asrt_member_since": driver.created_at.isoformat(),
            "asrt_participation": {
                "registered_events_count": int(entries_count),
                "verified_results_count": len(results_rows),
                "recent_results": [
                    {
                        "event_title": evt.title,
                        "simulator": evt.simulator,
                        "track_name": evt.track_name,
                        "position": r.position,
                        "points_awarded": r.points_awarded,
                        "date": evt.starts_at.isoformat() if evt.starts_at else None,
                    }
                    for r, evt in results_rows
                ],
            },
            "simulators": simulators_out,
        },
        "relationship": relationship_state,
    }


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
            logo_url=p.logo_url or "",
            website_url=_safe_public_url(p.website_url),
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
            logo_url=c.logo_url or "",
            website_url=_safe_public_url(c.website_url),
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
            logo_url=s.logo_url or "",
            website_url=_safe_public_url(s.website_url),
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
    return [_deal_to_card(d) for d in res.scalars().all()]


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
