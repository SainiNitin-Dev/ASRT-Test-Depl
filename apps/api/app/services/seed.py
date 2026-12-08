"""
Structural Platform Seed — ZERO fabricated real people, partners, sponsors, or race results.

Seeds only:
1. Configurable ASRT brand design tokens (all editable later in Owner Control Centre).
2. Navigation items (strictly without a separate "About ASRT" page — ASRT intro lives on Home).
3. Homepage CMS sections & initial PageVersion snapshot so the visual page editor works out of the box.
4. Optional owner bootstrap account ONLY if BOOTSTRAP_OWNER_EMAIL and BOOTSTRAP_OWNER_PASSWORD are set in env.
"""

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.security import hash_password
from app.models.cms import (
    BrandSettings,
    NavigationItem,
    PageSection,
    PageVersion,
    SitePage,
)
from app.models.users import User

DEFAULT_HEADER_NAV = [
    {"label": "Home", "href": "/", "sort_order": 1},
    {"label": "Sim Shepherds", "href": "/sim-shepherds", "sort_order": 2},
    {"label": "Drivers", "href": "/drivers", "sort_order": 3},
    {"label": "Racing", "href": "/racing", "sort_order": 4},
    {"label": "ASRT Pit Stop", "href": "/pit-stop", "sort_order": 5},
    {"label": "News", "href": "/news", "sort_order": 6},
    {"label": "Partners", "href": "/partners", "sort_order": 7},
    {"label": "Collaborators", "href": "/collaborators", "sort_order": 8},
    {"label": "Sponsors", "href": "/sponsors", "sort_order": 9},
    {"label": "Get in Touch", "href": "/contact", "sort_order": 10},
]

DEFAULT_HOME_SECTIONS = [
    {
        "section_key": "hero",
        "section_type": "cinematic_hero",
        "title": "Cinematic Hero",
        "sort_order": 1,
        "content_json": {
            "eyebrow": "INDIA & INTERNATIONAL SIM RACING",
            "headline": "ENGINEERED FOR THE GRID.",
            "headline_accent": "BUILT FOR RACERS.",
            "subheadline": (
                "ASRT brings Indian and international sim racers together across endurance, "
                "GT, and open-wheel competition — uniting clean racing standards, competitive "
                "teams, and a serious motorsport community."
            ),
            "primary_cta": {"label": "Join ASRT Discord", "href": "/contact#discord"},
            "secondary_cta": {"label": "Explore Sim Shepherds", "href": "/sim-shepherds"},
            "simulators": [
                {"code": "ACC", "name": "Assetto Corsa Competizione"},
                {"code": "LMU", "name": "Le Mans Ultimate"},
                {"code": "iR", "name": "iRacing"},
            ],
            "placeholder_media_notice": "Temporary Hero Visual — Replaceable in Owner Control Centre",
        },
        "style_json": {"theme": "obsidian", "enable_telemetry_canvas": True},
        "animation_json": {"preset": "precision_reveal", "duration_ms": 650},
    },
    {
        "section_key": "asrt_intro",
        "section_type": "asrt_introduction",
        "title": "ASRT Introduction",
        "sort_order": 2,
        "content_json": {
            "eyebrow": "THE ORGANISATION",
            "heading": "Where Indian Sim Racing Meets International Standards.",
            "lead": (
                "ASRT is a dedicated sim-racing community built to connect drivers from India "
                "and across the globe in structured, respectful, high-calibre competition."
            ),
            "body": (
                "Whether you are preparing for your first endurance stint or competing at the "
                "front of international splits, ASRT provides a structured home for driver "
                "development, team racing, verified driver profiles, and transparent hardware guidance."
            ),
            "pillars": [
                {
                    "code": "01",
                    "title": "Clean Motorsport Ethos",
                    "description": "Structured grids, clear race briefings, and respectful wheel-to-wheel driving standards.",
                },
                {
                    "code": "02",
                    "title": "India to the World",
                    "description": "Bridging India's growing sim-racing talent with international endurance and championship grids.",
                },
                {
                    "code": "03",
                    "title": "Verified Platform Identity",
                    "description": "Steam-verified driver profiles, honest data provenance, and zero fabricated statistics.",
                },
            ],
            "discord_cta_heading": "Enter the Paddock",
            "discord_cta_copy": "Connect with drivers, engineers, race organisers, and community teammates on the official ASRT Discord.",
            "discord_cta_label": "Join Discord Community",
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "sim_shepherds",
        "section_type": "sim_shepherds_intro",
        "title": "Sim Shepherds Introduction",
        "sort_order": 3,
        "content_json": {
            "eyebrow": "COMPETITIVE DIVISION",
            "heading": "SIM SHEPHERDS",
            "tagline": "ASRT's dedicated competitive racing team across three premier simulators.",
            "description": (
                "Sim Shepherds represents ASRT on track with disciplined preparation, "
                "endurance teamwork, and multi-simulator versatility. Explore our active "
                "simulators and team roster."
            ),
            "simulators": [
                {
                    "key": "acc",
                    "name": "Assetto Corsa Competizione",
                    "discipline": "GT3 & GT4 Endurance",
                    "summary": "Precision GT sprint and endurance racing built around tyre strategy and consistency.",
                },
                {
                    "key": "lmu",
                    "name": "Le Mans Ultimate",
                    "discipline": "Hypercar, LMP2 & LMGT3",
                    "summary": "Official multi-class FIA WEC endurance racing with traffic mastery and stint engineering.",
                },
                {
                    "key": "iracing",
                    "name": "iRacing",
                    "discipline": "Special Events & Road Championships",
                    "summary": "Global split competition across premier endurance classics and seasonal leagues.",
                },
            ],
            "cta": {"label": "View Sim Shepherds Directory", "href": "/sim-shepherds"},
        },
        "style_json": {"theme": "obsidian_accent"},
        "animation_json": {"preset": "precision_reveal"},
    },
    {
        "section_key": "featured_drivers",
        "section_type": "featured_drivers",
        "title": "Featured Drivers",
        "sort_order": 4,
        "content_json": {
            "eyebrow": "THE GRID",
            "heading": "Featured ASRT Drivers",
            "description": (
                "Every driver profile on ASRT is backed by real Steam ownership verification, "
                "explicitly separating verified credentials from self-declared simulator information."
            ),
            "empty_state_title": "Driver Roster Onboarding Open",
            "empty_state_copy": (
                "No real driver profiles have been published yet. ASRT never displays invented "
                "drivers or fabricated statistics — authentic profiles will appear here once drivers "
                "verify their Steam accounts and opt in to public listing."
            ),
            "cta": {"label": "Open Drivers Portal", "href": "/drivers"},
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "racing_highlights",
        "section_type": "racing_highlights",
        "title": "Racing Highlights",
        "sort_order": 5,
        "content_json": {
            "eyebrow": "TRACK OPERATIONS",
            "heading": "Racing Events & Highlights",
            "description": (
                "Championship calendars, official entry lists, race briefings, verified standings, "
                "and endurance event recaps."
            ),
            "empty_state_title": "Season Calendar Preparing for Launch",
            "empty_state_copy": (
                "No official ASRT events or verified race results are published yet. Upcoming "
                "championships, schedules, and registration links will appear automatically once "
                "published from the Owner Control Centre."
            ),
            "cta": {"label": "Go to Racing Centre", "href": "/racing"},
        },
        "style_json": {"theme": "obsidian"},
        "animation_json": {"preset": "precision_reveal"},
    },
    {
        "section_key": "pit_stop_preview",
        "section_type": "pit_stop_preview",
        "title": "ASRT Pit Stop Preview",
        "sort_order": 6,
        "content_json": {
            "eyebrow": "INDIA SIM-RACING HARDWARE",
            "heading": "ASRT PIT STOP",
            "description": (
                "Curated Indian sim-racing hardware listings — direct-drive wheelbases, pedals, "
                "cockpits, seats, and accessories in INR from authorised feeds and approved listings, "
                "always showing retailer, availability, and last-checked timestamp."
            ),
            "categories": [
                "Direct-Drive Wheelbases",
                "Steering Wheels",
                "Load-Cell Pedals",
                "Cockpits & Seats",
                "Shifters & Handbrakes",
                "Monitors & Accessories",
            ],
            "empty_state_title": "Authorised Indian Hardware Listings Coming Soon",
            "empty_state_copy": (
                "No hardware listings have been published yet. ASRT Pit Stop only publishes verified "
                "partner feeds, affiliate feeds, or owner-approved manual listings with transparent "
                "INR pricing and last-checked times."
            ),
            "cta": {"label": "Explore ASRT Pit Stop", "href": "/pit-stop"},
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "partners_sponsors",
        "section_type": "partners_and_sponsors",
        "title": "Featured Partners & Sponsors",
        "sort_order": 7,
        "content_json": {
            "eyebrow": "ECOSYSTEM & SUPPORT",
            "heading": "Partners, Sponsors & Collaborators",
            "description": (
                "ASRT maintains separate, independently managed directories for approved Business "
                "Partners, Sponsors, and Community Collaborators."
            ),
            "partners_empty_copy": "Approved business partners will appear here once onboarded via the Owner Control Centre.",
            "sponsors_empty_copy": "Official campaign sponsors will be showcased here as sponsorships are announced.",
            "partner_cta": {"label": "Partners Directory", "href": "/partners"},
            "sponsor_cta": {"label": "Sponsors Directory", "href": "/sponsors"},
            "enquiry_cta": {"label": "Partnership Enquiries", "href": "/contact?type=partnership"},
        },
        "style_json": {"theme": "obsidian"},
        "animation_json": {"preset": "precision_reveal"},
    },
    {
        "section_key": "latest_news",
        "section_type": "latest_news",
        "title": "Latest News",
        "sort_order": 8,
        "content_json": {
            "eyebrow": "PADDOCK BRIEFING",
            "heading": "Latest News & Announcements",
            "description": (
                "Official community updates, championship regulations, team announcements, "
                "and technical briefings."
            ),
            "empty_state_title": "Newsroom Ready for First Dispatch",
            "empty_state_copy": (
                "No published articles yet. Draft, schedule, and publish official ASRT news "
                "articles directly from the Owner Control Centre."
            ),
            "cta": {"label": "Visit Newsroom", "href": "/news"},
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "community_invitation",
        "section_type": "community_invitation",
        "title": "Community Invitation",
        "sort_order": 9,
        "content_json": {
            "eyebrow": "TAKE YOUR PLACE ON THE GRID",
            "heading": "Ready to Race With ASRT?",
            "description": (
                "Join drivers across India and around the world building a disciplined, welcoming, "
                "high-standard sim-racing organisation."
            ),
            "primary_cta": {"label": "Join ASRT Discord", "href": "/contact#discord"},
            "secondary_cta": {"label": "Get in Touch", "href": "/contact"},
        },
        "style_json": {"theme": "crimson_band"},
        "animation_json": {"preset": "precision_reveal"},
    },
]


async def ensure_structural_seed(db: AsyncSession) -> None:
    """Idempotently creates structural brand tokens, navigation, and homepage CMS layout."""
    # 1. Brand Settings
    brand_result = await db.execute(
        select(BrandSettings).where(BrandSettings.singleton_key == "primary")
    )
    brand = brand_result.scalar_one_or_none()
    if brand is None:
        brand = BrandSettings(
            singleton_key="primary",
            organization_name="ASRT",
            full_name="ASRT Sim Racing Community",
            tagline="Bringing Indian and international sim racers together.",
            discord_invite_url="",
            social_links_json=[
                {"platform": "Discord", "label": "ASRT Discord", "url": "", "is_configured": False},
                {"platform": "YouTube", "label": "YouTube", "url": "", "is_configured": False},
                {"platform": "Instagram", "label": "Instagram", "url": "", "is_configured": False},
                {"platform": "X", "label": "X / Twitter", "url": "", "is_configured": False},
            ],
            public_contact_json={
                "general_email_display": "Configurable in Owner Dashboard",
                "discord_channel_label": "Official ASRT Discord Server (Configure Invite Link)",
            },
        )
        db.add(brand)

    # 2. Header Navigation
    nav_result = await db.execute(select(NavigationItem).limit(1))
    if nav_result.scalar_one_or_none() is None:
        for item in DEFAULT_HEADER_NAV:
            db.add(
                NavigationItem(
                    location="header",
                    label=item["label"],
                    href=item["href"],
                    sort_order=item["sort_order"],
                    is_visible=True,
                    open_in_new_tab=False,
                )
            )

    # 3. Homepage CMS Page + Sections + Initial Version Snapshot
    home_result = await db.execute(select(SitePage).where(SitePage.slug == "home"))
    home_page = home_result.scalar_one_or_none()
    if home_page is None:
        now = datetime.now(timezone.utc)
        home_page = SitePage(
            slug="home",
            title="ASRT — Indian & International Sim Racing Community",
            meta_description=(
                "ASRT brings Indian and international sim racers together across ACC, "
                "Le Mans Ultimate, and iRacing."
            ),
            status="published",
            published_at=now,
        )
        db.add(home_page)
        await db.flush()

        for section_def in DEFAULT_HOME_SECTIONS:
            db.add(
                PageSection(
                    page_id=home_page.id,
                    section_key=section_def["section_key"],
                    section_type=section_def["section_type"],
                    title=section_def["title"],
                    sort_order=section_def["sort_order"],
                    is_visible=True,
                    content_json=section_def["content_json"],
                    style_json=section_def["style_json"],
                    animation_json=section_def["animation_json"],
                    responsive_json={"desktop": "full", "tablet": "adaptive", "mobile": "stacked"},
                )
            )

        db.add(
            PageVersion(
                page_id=home_page.id,
                version_number=1,
                status="published",
                change_summary="Initial ASRT homepage structural foundation.",
                snapshot_json={"sections": DEFAULT_HOME_SECTIONS},
                published_at=now,
            )
        )

    # 4. Optional Owner Bootstrap (ONLY if explicitly configured in environment)
    settings = get_settings()
    if settings.bootstrap_owner_email and settings.bootstrap_owner_password:
        owner_result = await db.execute(
            select(User).where(User.email == settings.bootstrap_owner_email.lower())
        )
        if owner_result.scalar_one_or_none() is None:
            db.add(
                User(
                    email=settings.bootstrap_owner_email.lower(),
                    password_hash=hash_password(settings.bootstrap_owner_password),
                    display_name="ASRT Owner",
                    role="owner",
                    is_active=True,
                )
            )

    await db.commit()
