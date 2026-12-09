"""
Structural Platform Seed — ZERO fabricated real people, partners, sponsors, or race results.

Seeds & non-destructively enriches structural brand tokens, navigation, and homepage CMS sections
so the entire homepage is editable via the Owner Control Centre without modifying source code.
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
from app.models.email_system import EmailSenderConfig
from app.models.integrations import DiscordIntegrationState, DiscordRoleMapping
from app.models.users import User

CANONICAL_ASRT_DISCORD_INVITE = "https://discord.gg/PqNvPMYnZ"

DEFAULT_DISCORD_ROLE_MAPPINGS = [
    {
        "role_key": "asrt_member",
        "display_name": "ASRT Member",
        "assignment_mode": "automatic",
        "auto_assign_on_verify": True,
        "description": "Approved automatic role assigned once ASRT Discord server membership is verified.",
        "sort_order": 1,
    },
    {
        "role_key": "driver",
        "display_name": "Driver",
        "assignment_mode": "automatic",
        "auto_assign_on_verify": True,
        "description": "Approved automatic role for Steam-verified ASRT drivers who join the official Discord server.",
        "sort_order": 2,
    },
    {
        "role_key": "sim_shepherd",
        "display_name": "Sim Shepherd",
        "assignment_mode": "approval_required",
        "auto_assign_on_verify": False,
        "description": "Competitive division role — granted only after explicit Owner/Team Principal approval.",
        "sort_order": 3,
    },
    {
        "role_key": "partner",
        "display_name": "Partner",
        "assignment_mode": "approval_required",
        "auto_assign_on_verify": False,
        "description": "Official ASRT business partner role — requires Owner approval.",
        "sort_order": 4,
    },
    {
        "role_key": "collaborator",
        "display_name": "Collaborator",
        "assignment_mode": "approval_required",
        "auto_assign_on_verify": False,
        "description": "Approved community creator/collaborator role — requires Owner approval.",
        "sort_order": 5,
    },
    {
        "role_key": "sponsor",
        "display_name": "Sponsor",
        "assignment_mode": "approval_required",
        "auto_assign_on_verify": False,
        "description": "Official sponsor representative role — requires Owner approval.",
        "sort_order": 6,
    },
    {
        "role_key": "moderator",
        "display_name": "Moderator",
        "assignment_mode": "staff_only",
        "auto_assign_on_verify": False,
        "description": "Staff-only moderation role — NEVER eligible for automatic assignment.",
        "sort_order": 7,
    },
    {
        "role_key": "administrator",
        "display_name": "Administrator",
        "assignment_mode": "staff_only",
        "auto_assign_on_verify": False,
        "description": "Staff-only administrative role — NEVER eligible for automatic assignment.",
        "sort_order": 8,
    },
]

DEFAULT_HEADER_NAV = [
    {"label": "Home", "href": "/", "sort_order": 1},
    {"label": "Sim Shepherds", "href": "/sim-shepherds", "sort_order": 2},
    {"label": "Drivers", "href": "/drivers", "sort_order": 3},
    {"label": "Partners", "href": "/partners", "sort_order": 4},
    {"label": "Collaborators", "href": "/collaborators", "sort_order": 5},
    {"label": "Sponsors", "href": "/sponsors", "sort_order": 6},
    {"label": "Racing", "href": "/racing", "sort_order": 7},
    {"label": "ASRT Pit Stop", "href": "/pit-stop", "sort_order": 8},
    {"label": "News", "href": "/news", "sort_order": 9},
    {"label": "Get in Touch", "href": "/contact", "sort_order": 10},
]

DEFAULT_HOME_SECTIONS = [
    {
        "section_key": "hero",
        "section_type": "cinematic_hero",
        "title": "Cinematic Hero",
        "sort_order": 1,
        "content_json": {
            "eyebrow": "ASRT.co · ASRT DRIVER NETWORK",
            "headline": "ONE TEAM, ONE TERRITORY",
            "headline_accent": "",
            "subheadline": "Engineered for the grid. Built for the racers.",
            "primary_cta": {"label": "Explore ASRT", "href": "#asrt-intro"},
            "secondary_cta": {"label": "Join Our Discord", "href": "/contact#discord"},
            "hero_media_type": "telemetry",  # telemetry | image | video
            "hero_image_url": "",
            "hero_mobile_image_url": "",
            "hero_video_url": "",
            "hero_video_poster_url": "",
            "simulators": [
                {"code": "ACC", "name": "Assetto Corsa Competizione"},
                {"code": "LMU", "name": "Le Mans Ultimate"},
                {"code": "iR", "name": "iRacing"},
            ],
            "placeholder_media_notice": "Temporary Hero Visual — Replaceable with ASRT Photo or Video in Owner Media Library",
        },
        "style_json": {"theme": "obsidian", "enable_telemetry_canvas": True},
        "animation_json": {"preset": "precision_reveal", "duration_ms": 650},
    },
    {
        "section_key": "asrt_intro",
        "section_type": "asrt_introduction",
        "title": "Introduction to ASRT",
        "sort_order": 2,
        "content_json": {
            "eyebrow": "THE ORGANISATION",
            "heading": "Where Indian Sim Racing Meets International Standards.",
            "lead": (
                "ASRT is a sim-racing organisation and community connecting drivers, competitive "
                "teams, partners, and motorsport enthusiasts across India and around the world."
            ),
            "body": (
                "Built for clean wheel-to-wheel competition and long-term community growth, ASRT "
                "provides a structured digital home for verified driver profiles, Sim Shepherds "
                "team operations, organised championships, and honest Indian hardware guidance."
            ),
            "mission": (
                "Raise the standard of sim racing across India and international grids through "
                "disciplined racing etiquette, verified driver identity, and welcoming teamwork."
            ),
            "vision": (
                "Build a sustainable, globally respected motorsport organisation where emerging "
                "and experienced sim racers progress together without barriers or hype."
            ),
            "supporting_image_url": "",
            "supporting_image_caption": "Temporary Visual Slot — Upload Official ASRT Photography via Media Library",
            "core_values": [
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
                    "title": "Verified Platform Integrity",
                    "description": "Real Steam ownership verification, transparent sourcing, and zero fabricated statistics.",
                },
            ],
            "show_verified_stats_when_available": True,
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "sim_shepherds",
        "section_type": "sim_shepherds_intro",
        "title": "Sim Shepherds Feature",
        "sort_order": 3,
        "content_json": {
            "eyebrow": "COMPETITIVE DIVISION",
            "heading": "SIM SHEPHERDS",
            "tagline": "ASRT's dedicated competitive racing team across premier motorsport simulators.",
            "description": (
                "Sim Shepherds represents ASRT on track with disciplined endurance preparation, "
                "shared telemetry engineering, and multi-simulator versatility. Drivers may "
                "compete across multiple simulator divisions."
            ),
            "team_visual_url": "",
            "team_visual_caption": "Temporary Sim Shepherds Visual Slot — Replaceable in Owner Media Library",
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
                {
                    "key": "ac",
                    "name": "Assetto Corsa",
                    "discipline": "Track Days, Open Wheel & No Hesi Community",
                    "summary": "Versatile physics platform covering historic GT, open-wheel leagues, and No Hesi community drives.",
                },
            ],
            "cta": {"label": "Explore Sim Shepherds", "href": "/sim-shepherds"},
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
                "Published driver profiles connected directly to the ASRT Drivers database, "
                "respecting privacy controls and separating verified credentials from self-declared entries."
            ),
            "empty_state_title": "Driver Roster Onboarding Open",
            "empty_state_copy": (
                "No public featured driver profiles have been published yet. ASRT never invents "
                "drivers or statistics — approved driver cards will appear here in admin-configured "
                "order as drivers verify via Steam and opt in to public listing."
            ),
            "cta": {"label": "View All Drivers", "href": "/drivers"},
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "racing_highlights",
        "section_type": "racing_highlights",
        "title": "Racing & Championship Highlights",
        "sort_order": 5,
        "content_json": {
            "eyebrow": "TRACK OPERATIONS",
            "heading": "Racing & Championship Highlights",
            "description": (
                "Upcoming ASRT events, active championships, live registration status, race "
                "categories, and verified post-race highlights."
            ),
            "empty_state_title": "Upcoming Racing Calendar Preparing for Launch",
            "empty_state_copy": (
                "Upcoming ASRT events, championships, registration links, and verified race results "
                "will appear here automatically once published by authorised administrators."
            ),
            "cta": {"label": "Go to Racing Centre", "href": "/racing"},
        },
        "style_json": {"theme": "obsidian"},
        "animation_json": {"preset": "precision_reveal"},
    },
    {
        "section_key": "partners_sponsors",
        "section_type": "partners_and_sponsors",
        "title": "Partners, Collaborators & Sponsors",
        "sort_order": 6,
        "content_json": {
            "eyebrow": "ECOSYSTEM & SUPPORT",
            "heading": "Partners, Collaborators & Sponsors",
            "description": (
                "ASRT maintains three independently managed directories — Official Partners, "
                "Collaborators, and Sponsors — displaying only approved relationships."
            ),
            "partners_empty_copy": "Approved official business partners will appear here once published.",
            "collaborators_empty_copy": "Approved creators, communities, and collaborating teams will appear here once published.",
            "sponsors_empty_copy": "Approved official sponsors and campaign partners will appear here once published.",
            "partner_cta": {"label": "Official Partners", "href": "/partners"},
            "collaborator_cta": {"label": "Collaborators", "href": "/collaborators"},
            "sponsor_cta": {"label": "Sponsors", "href": "/sponsors"},
            "explore_all_cta": {"label": "Explore All Partnerships", "href": "/partners"},
            "enquiry_cta": {"label": "Partnership Enquiries", "href": "/contact?type=partnership"},
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "precision_reveal"},
    },
    {
        "section_key": "pit_stop_preview",
        "section_type": "pit_stop_preview",
        "title": "ASRT.co Pit Shop Preview",
        "sort_order": 7,
        "content_json": {
            "eyebrow": "INDIA SIM-RACING MARKETPLACE",
            "heading": "ASRT.co PIT SHOP",
            "description": (
                "India-focused sim-racing hardware comparison and deals destination — showing "
                "verified INR pricing across participating Indian retailers, availability, and "
                "last-checked timestamps exclusively from authorised feeds or approved listings."
            ),
            "categories": [
                "Wheelbases",
                "Steering Wheels",
                "Pedals",
                "Cockpits & Wheel Stands",
                "Seats",
                "Shifters & Handbrakes",
                "Monitors",
                "Accessories",
                "Other Sim Gear",
            ],
            "empty_state_title": "Verified Indian Sim-Racing Listings Launching Soon",
            "empty_state_copy": (
                "No approved hardware listings have been published yet. ASRT.co Pit Shop never "
                "fabricates prices, stock, or affiliate offers — verified Indian retailer offers "
                "appear here once onboarded and approved."
            ),
            "cta": {"label": "Visit ASRT.co Pit Shop", "href": "/pit-shop"},
        },
        "style_json": {"theme": "obsidian"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "latest_news",
        "section_type": "latest_news",
        "title": "Latest News & Announcements",
        "sort_order": 8,
        "content_json": {
            "eyebrow": "PADDOCK BRIEFING",
            "heading": "Latest News & Announcements",
            "description": (
                "Official dispatches, community updates, Sim Shepherds briefings, partner "
                "announcements, and championship notices."
            ),
            "categories": [
                "ASRT Announcements",
                "Community Updates",
                "Sim Shepherds",
                "Partner Announcements",
                "Racing and Championships",
                "Media and Highlights",
                "Important Updates",
            ],
            "empty_state_title": "Newsroom Ready for First Published Dispatch",
            "empty_state_copy": (
                "No published articles yet. Only published articles appear publicly — drafts and "
                "scheduled dispatches remain private in the Owner Control Centre until publication."
            ),
            "cta": {"label": "View All News", "href": "/news"},
        },
        "style_json": {"theme": "charcoal"},
        "animation_json": {"preset": "stagger_fade"},
    },
    {
        "section_key": "community_invitation",
        "section_type": "community_invitation",
        "title": "Community & Discord Invitation",
        "sort_order": 9,
        "content_json": {
            "eyebrow": "ENTER THE PADDOCK",
            "heading": "Join the ASRT Sim-Racing Community",
            "description": (
                "Connect with Indian and international sim racers, find endurance teammates, "
                "follow race briefings, and stay plugged into ASRT announcements — with a "
                "platform designed to operate reliably and independently."
            ),
            "community_visual_url": "",
            "community_visual_caption": "Temporary Community Visual Slot — Replaceable in Owner Media Library",
            "primary_cta": {"label": "Join Our Discord", "href": "/contact#discord"},
            "secondary_cta": {"label": "Get in Touch", "href": "/contact"},
            "unavailable_discord_notice": (
                "Official Discord invite URL has not been configured in the Owner Control Centre yet."
            ),
        },
        "style_json": {"theme": "crimson_band"},
        "animation_json": {"preset": "precision_reveal"},
    },
]


async def ensure_structural_seed(db: AsyncSession) -> None:
    """Idempotently creates or safely enriches structural brand tokens, nav, and homepage CMS layout."""
    # 1. Brand Settings
    brand_result = await db.execute(
        select(BrandSettings).where(BrandSettings.singleton_key == "primary")
    )
    brand = brand_result.scalar_one_or_none()
    if brand is None:
        brand = BrandSettings(
            singleton_key="primary",
            organization_name="ASRT",
            full_name="ASRT Driver Network",
            tagline="International sim-racing driver network uniting Indian and global racers.",
            logo_url="",
            discord_invite_url=CANONICAL_ASRT_DISCORD_INVITE,
            copyright_text="ASRT.co Driver Network. All logos, media & styling configurable via Owner Control Centre.",
            social_links_json=[
                {
                    "platform": "Discord",
                    "label": "ASRT Discord",
                    "url": CANONICAL_ASRT_DISCORD_INVITE,
                    "is_configured": True,
                },
                {"platform": "Instagram", "label": "Instagram", "url": "", "is_configured": False},
                {"platform": "YouTube", "label": "YouTube", "url": "", "is_configured": False},
            ],
            public_contact_json={
                "approved_public_email": "",
                "approved_location": "India & International Online Grid",
            },
        )
        db.add(brand)
    else:
        # Non-destructively set canonical ASRT Discord invite when unset & strip deprecated Twitter/X
        cleaned_socials = []
        socials_changed = False
        for s in list(brand.social_links_json or []):
            plat = str(s.get("platform", "")).strip().lower()
            lbl = str(s.get("label", "")).strip().lower()
            if plat in ("x", "twitter", "tiktok") or "twitter" in lbl:
                socials_changed = True
                continue
            if plat == "discord" and not (s.get("url") or "").strip():
                cleaned_socials.append(
                    {**s, "url": CANONICAL_ASRT_DISCORD_INVITE, "is_configured": True}
                )
                socials_changed = True
            else:
                cleaned_socials.append(s)
        if not (brand.discord_invite_url or "").strip():
            brand.discord_invite_url = CANONICAL_ASRT_DISCORD_INVITE
        if socials_changed:
            brand.social_links_json = cleaned_socials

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
    else:
        # Non-destructively enrich existing seeded sections with newly added default keys
        existing_secs = (
            await db.execute(select(PageSection).where(PageSection.page_id == home_page.id))
        ).scalars().all()
        by_key = {s.section_key: s for s in existing_secs}
        for section_def in DEFAULT_HOME_SECTIONS:
            sec = by_key.get(section_def["section_key"])
            if sec is None:
                continue
            merged = dict(sec.content_json or {})
            changed = False
            for k, v in section_def["content_json"].items():
                if k not in merged:
                    merged[k] = v
                    changed = True
            # Ensure Hero uses the approved ONE TEAM, ONE TERRITORY slogan hierarchy if still on prior default
            if section_def["section_key"] == "hero":
                if merged.get("primary_cta", {}).get("label") == "Join ASRT Discord":
                    merged["primary_cta"] = section_def["content_json"]["primary_cta"]
                    merged["secondary_cta"] = section_def["content_json"]["secondary_cta"]
                    changed = True
                if merged.get("headline") in ("ENGINEERED FOR THE GRID.", None):
                    merged["eyebrow"] = section_def["content_json"]["eyebrow"]
                    merged["headline"] = section_def["content_json"]["headline"]
                    merged["headline_accent"] = section_def["content_json"]["headline_accent"]
                    merged["subheadline"] = section_def["content_json"]["subheadline"]
                    changed = True
            # Ensure Pit Shop section reflects ASRT.co Pit Shop branding if still on legacy copy
            if section_def["section_key"] == "pit_stop_preview":
                if merged.get("heading") in ("ASRT PIT STOP", "ASRT Pit Stop", None):
                    merged["heading"] = section_def["content_json"]["heading"]
                    merged["eyebrow"] = section_def["content_json"]["eyebrow"]
                    merged["cta"] = section_def["content_json"]["cta"]
                    merged["categories"] = section_def["content_json"]["categories"]
                    changed = True
            # Ensure Sim Shepherds section includes all 4 official simulators (ACC, LMU, iRacing, AC)
            if section_def["section_key"] == "sim_shepherds":
                sims = merged.get("simulators") or []
                existing_sim_keys = {str(s.get("key", "")).lower() for s in sims}
                if "ac" not in existing_sim_keys:
                    merged["simulators"] = section_def["content_json"]["simulators"]
                    changed = True
                else:
                    for item in sims:
                        if str(item.get("name", "")).strip().lower() == "original assetto corsa":
                            item["name"] = "Assetto Corsa"
                            changed = True
            if changed:
                sec.content_json = merged

    # 3b. Seed two genuinely separate Email Sender Identities (unconfigured until Owner configures & tests)
    default_senders = [
        {
            "sender_key": "pit_shop",
            "display_name": "ASRT.co Pit Shop",
            "provider_type": "unconfigured",
        },
        {
            "sender_key": "community_events",
            "display_name": "ASRT / Discord & Events",
            "provider_type": "unconfigured",
        },
    ]
    for sdef in default_senders:
        existing_sender = (
            await db.execute(
                select(EmailSenderConfig).where(
                    EmailSenderConfig.sender_key == sdef["sender_key"]
                )
            )
        ).scalar_one_or_none()
        if existing_sender is None:
            db.add(EmailSenderConfig(**sdef))

    # 3c. Seed centrally managed Discord Role Mappings & Integration State
    for rdef in DEFAULT_DISCORD_ROLE_MAPPINGS:
        existing_role = (
            await db.execute(
                select(DiscordRoleMapping).where(DiscordRoleMapping.role_key == rdef["role_key"])
            )
        ).scalar_one_or_none()
        if existing_role is None:
            db.add(DiscordRoleMapping(**rdef))

    existing_disc_state = (
        await db.execute(
            select(DiscordIntegrationState).where(
                DiscordIntegrationState.singleton_key == "primary"
            )
        )
    ).scalar_one_or_none()
    if existing_disc_state is None:
        cfg_now = get_settings()
        db.add(
            DiscordIntegrationState(
                singleton_key="primary",
                guild_id=cfg_now.discord_guild_id.strip(),
                status=(
                    "unconfigured"
                    if not (cfg_now.discord_bot_token and cfg_now.discord_guild_id)
                    else "degraded"
                ),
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
