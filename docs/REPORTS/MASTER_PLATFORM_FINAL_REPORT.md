# ASRT Platform — Final Requirements Audit, Access Control Correction & Acceptance Report

**Date:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Git Branch:** `main` (Baseline audited: `d36f103`; acceptance changes committed cleanly on `main`)  
**Environment:** Local Windows Full-Stack Preview (`http://127.0.0.1:3000` Next.js 15, `http://127.0.0.1:8000` FastAPI + SQLite local dev DB `apps/api/asrt_dev.db`).  
**Deployment Status:** **Local-only.** Oracle Cloud deployment remains strictly postponed and untouched pending Owner review and explicit future approval.

> **Honest Overall Status:** All local code, backend access policies, global **ASRT.co PIT SHOP** visibility controls, Discord invite validation, Welcome/Sign-In modal persistence, clean desktop/mobile navigation, automated tests (`27/27` pytest, `0` npm production vulnerabilities, `27/27` compiled Next.js routes), and live Desktop + Mobile browser E2E checks **PASS** locally. Because live external credentials/authorisations (real Steam API sync, live Discord OAuth + ARC bot, real SMTP inbox delivery, real Indian retailer affiliate agreements) and production PostgreSQL/Redis 1,000–1,500 concurrent-user capacity remain **PARTIAL** or **BLOCKED**, this report does **not** claim 100% live production completion.

---

## 1. Requirement Classification Matrix (Honest `PASS` / `PARTIAL` / `FAIL` / `BLOCKED`)

| # | Requirement Area | Classification | Concrete Evidence / Reason |
| :-: | :--- | :---: | :--- |
| 1 | **Exact Three-State Access Model (States A, B, C + Revocation)** | **PASS** | Central backend policy (`apps/api/app/core/access_policy.py`) strictly enforces `401` (Guest) and `403` (Steam-only / Discord OAuth-only without verified ASRT server membership) on all 5 simulator directories, driver search, and other drivers' profiles; scrubs member playtime & Discord IDs from `/public/home` and `/public/sim-shepherds`; grants access on ARC server-member verification and revokes immediately (`403`) on revocation. Verified in `pytest` and Browser E2E. |
| 2 | **Global `ASRT.co PIT SHOP` Published / Hidden Visibility Control** | **PASS** | Owner-only `BrandSettings.pit_shop_public_enabled` toggle in `/admin` (separate from per-product publish status). When **Hidden**, all public marketplace APIs (`/products`, `/products/{slug}`, `/retailers`, `/go/{offer_id}`, `/public/pit-stop`) return `403` with zero data leak; nav, homepage preview/deals, footer, and `site-config` hide all Pit Shop links; `/pit-shop` and `/pit-stop` show a clean Temporarily Unavailable screen; Owner/Admin retains full preview (`admin_preview_hidden: true`) and all data remains intact. Verified in `pytest` and live Browser E2E. |
| 3 | **Official ASRT Discord Invite URL & Zero `/contact` Redirects** | **PASS** | Single central `BrandSettings.discord_invite_url` validated server-side (`https://discord.gg/...` or `https://discord.com/invite/...`, `400` on invalid URLs). Owner Admin card shows live **Configured / Not Configured** badge + **Test Invite →**. Removed all prior `/contact#discord` fallback redirects from Navbar and Hero. Truthful unconfigured notice shown when empty. |
| 4 | **Truthful Discord Driver Contact Actions vs ASRT-Native Social** | **PASS** | `DiscordConnectActions.tsx` provides distinct `+` Add Friend & Chat Discord actions with verified handle + User ID copy and honest DM privacy fallbacks, strictly separate from ASRT-native Friends & Private Messages (`test_social_and_chat.py`). **Discord Member** badge gated strictly on `discord_server_member_verified`. |
| 5 | **Welcome / Sign-In Modal Persistence & Clean Navigation** | **PASS** | Auto-opens once for unauthenticated Guests, viewport-centered (`y=226px`, outside sticky header), stays open until user selects **Sign in with Steam**, **Join ASRT Discord**, or **Explore ASRT as Guest** or closes it; remembers session dismissal across reload (`sessionStorage`) and reopens cleanly on clicking **Sign In**. Desktop & Mobile nav have zero duplicate Pit Shop links and zero horizontal overflow (`375px <= 390px`). |
| 6 | **Complete Public Website & Prominent `ASRT.co PIT SHOP` Branding** | **PASS** | All public destinations (`/`, `/sim-shepherds`, `/drivers`, `/partners`, `/collaborators`, `/sponsors`, `/racing`, `/news`, `/contact`, `/pit-shop`, `/privacy`, `/terms`) plus detail routes are live, DB-driven, and contain zero `MilestonePageShell` placeholders or fabricated data. |
| 7 | **Owner Admin Control Centre (25 Modules, Owner Lockout Protection)** | **PASS** | All 12 tabs covering all 25 modules live in `/admin` with zero inert buttons, Pit Shop global visibility & Discord invite control cards on Overview, permanent Owner anti-demotion protection (`403`), granular staff permissions, and immutable `AdminAuditLog`. |
| 8 | **Steam OpenID 2.0 & Multi-Simulator Reflection (Live External Test)** | **PARTIAL** | Cryptographic OpenID 2.0 verification, targeted `GetOwnedGames` (`ACC`, `AC`, `LMU`, `iRacing`), No Hesi under AC, private profile `None` handling, and sync cooldown all **PASS** in `pytest` with mocked transport. Live real-account Steam sign-in and optional free `STEAM_WEB_API_KEY` sync await Owner execution locally. |
| 9 | **Discord OAuth2 Linking & ARC Server-Membership Sync (Live External)** | **PARTIAL** | OAuth2 routes (`/auth/discord/login`, `/callback`), ARC webhook (`POST /integrations/arc/discord-membership`), and badge/access gating all **PASS** in `pytest`. Live external OAuth linking and real Discord server verification await Owner `DISCORD_CLIENT_ID`/`SECRET` in `.env` and the standalone ARC bot. |
| 10 | **Dual-Sender Email System (Live External SMTP Inbox Delivery)** | **PARTIAL** | Separate `ASRT.co Pit Shop` and `ASRT / Discord & Events` senders, Fernet-encrypted SMTP passwords, double opt-in (`/email/verify`), preferences/unsubscribe (`/email/unsubscribe`), recurring pop-up, and approval-gated campaigns all **PASS** in `pytest`. Real inbox delivery awaits Owner free/self-hosted SMTP credentials and clicking **Run Real SMTP Test** in `/admin`. |
| 11 | **Indian Retailer Live Feeds & Real Affiliate Links** | **PARTIAL** | Conservative canonical matching, JSON/CSV/XML/API/manual feed ingestion, dry-run review queue, `302` affiliate redirects, and separated analytics all **PASS** in `pytest`. All 8 Indian retailers are honestly labelled `prospect` until real retailer partner agreements/feeds are entered. |
| 12 | **1,000–1,500 Simultaneous Users Performance Target** | **PARTIAL** | Local single-worker SQLite handles `25–50` users at `100%` `200 OK` (`146.1 req/s`), rate-limits `100–500` users with `0` crashes on shared loopback IP, and times out at `1,000–1,500` users. Production PostgreSQL 16 + Redis 7 cache + multi-worker `uvicorn` behind Caddy has not yet been load-tested (postponed until Oracle deployment is approved). |
| 13 | **Official Direct iRacing OAuth2 API** | **BLOCKED** | Genuine external provider limitation: iRacing has paused new third-party OAuth2 client ID registrations. Self-declared iRacing profiles are transparently labelled and excluded from verified directory counts. |
| 14 | **Official LMU Public Telemetry / RaceControl API** | **BLOCKED** | Genuine external provider limitation: no public third-party RaceControl statistics API exists; ASRT refuses to scrape RaceControl and uses only permitted public Steam playtime (`2399420`). |
| 15 | **Automated Discord Human Friend Requests / Bypassing DM Privacy** | **BLOCKED** | Prohibited by Discord platform rules. ASRT uses genuine profile/DM actions plus truthful verified handle + User ID copy fallbacks. |

*(Zero requirements are classified `FAIL`.)*

---

## 2. Actual Source Files and Endpoints Inspected During Audit

- **Audit & Status Documents Read:**
  - `docs/AUDITS/MASTER_PLATFORM_GAP_MATRIX.md`, `docs/REPORTS/MASTER_PLATFORM_FINAL_REPORT.md`, `PROJECT_STATUS.md`.
- **Backend Files & Endpoints Inspected:**
  - `apps/api/app/models/cms.py`, `apps/api/app/schemas/cms.py`, `apps/api/app/api/v1/cms.py` (`/api/v1/cms/site-config`, `PATCH /api/v1/cms/admin/brand`)
  - `apps/api/app/api/v1/auth.py` (`/api/v1/auth/me`, Steam OpenID, Discord OAuth)
  - `apps/api/app/api/v1/public.py` (`/api/v1/public/home`, `/api/v1/public/sim-shepherds`, `/api/v1/public/drivers/directories`, `/api/v1/public/drivers`, `/api/v1/public/drivers/{slug}`, `/api/v1/public/pit-stop`)
  - `apps/api/app/api/v1/marketplace.py` (`/api/v1/public/pit-stop/products`, `/products/{slug}`, `/retailers`, `/go/{offer_id}`)
  - `apps/api/app/api/v1/integrations.py` (`POST /api/v1/integrations/arc/discord-membership`)
  - `apps/api/tests/test_homepage_cms.py`, `apps/api/tests/test_driver_network_and_sim_sync.py`, `apps/api/tests/test_master_acceptance_suite.py`
- **Frontend Files Inspected:**
  - `apps/web/src/components/layout/Navbar.tsx`, `Footer.tsx`, `PublicSignInModal.tsx`, `EmailSubscribePopup.tsx`
  - `apps/web/src/components/home/HeroSection.tsx`, `HomePageRenderer.tsx`, `CommunityInvitationSection.tsx`
  - `apps/web/src/components/drivers/DriversHubClient.tsx`, `DriverPublicProfileClient.tsx`, `DiscordConnectActions.tsx`
  - `apps/web/src/components/pit-stop/PitStopMarketplaceClient.tsx`, `PitStopProductClient.tsx`
  - `apps/web/src/components/admin/OwnerAdminClient.tsx`
  - `apps/web/src/lib/driver-api.ts`, `apps/web/src/lib/marketplace-api.ts`, `apps/web/src/types/platform.ts`

**Five Real Gaps Identified in `d36f103` (All Fixed Below):**
1. `/api/v1/public/drivers/directories`, `/api/v1/public/drivers`, and `/api/v1/public/drivers/{slug}` were publicly open instead of enforcing the three-state access policy (`401` Guest, `403` Steam-only / Discord OAuth-only unverified).
2. `/api/v1/public/home` and `/api/v1/public/sim-shepherds` leaked member simulator playtime & Discord user IDs to unauthenticated Guests.
3. `BrandSettings` lacked a global `pit_shop_public_enabled` Published/Hidden control enforced across all marketplace APIs, homepage, navigation, footer, and Owner preview.
4. `Navbar.tsx` and `HeroSection.tsx` redirected unconfigured Discord buttons to `/contact#discord` (Get in Touch), and `cms.py` did not validate Discord invite URLs server-side.
5. `PublicSignInModal.tsx` did not auto-open once for Guests with `sessionStorage` dismissal persistence and the exact three choices (`Sign in with Steam`, `Join ASRT Discord`, `Explore ASRT as Guest`).

---

## 3. Specific Changes Made

### Backend & Database
- **Additive Migration:** `apps/api/alembic/versions/b7e31a9c4d12_add_pit_shop_public_enabled.py` (`a4f92c1d8e30 -> b7e31a9c4d12`), adding `brand_settings.pit_shop_public_enabled` (`BOOLEAN NOT NULL DEFAULT 1`). Applied cleanly to `apps/api/asrt_dev.db` without losing any tables or records.
- **Central Access & Visibility Policy:** Created `apps/api/app/core/access_policy.py` defining `AccessState` (`guest`, `steam_unverified_discord`, `verified_member`), `resolve_access_context`, `get_access_context`, `require_verified_member_access`, `get_pit_shop_visibility`, and `require_pit_shop_access`.
- **Brand Settings & Discord Invite Validation:** Updated `apps/api/app/models/cms.py`, `apps/api/app/schemas/cms.py`, and `apps/api/app/api/v1/cms.py` to persist `pit_shop_public_enabled`, suppress Pit Shop nav items in `/api/v1/cms/site-config` when hidden, and strictly validate `discord_invite_url` against `^https://(discord\.gg/[A-Za-z0-9-]+|discord\.com/invite/[A-Za-z0-9-]+)$` (`HTTP 400` on invalid URLs).
- **Server-Authoritative Auth Context:** Updated `apps/api/app/api/v1/auth.py` (`GET /api/v1/auth/me`) to return `access_state`, `discord_invite_url`, `pit_shop_public_enabled`, `driver.discord_linked`, and `driver.discord_server_member_verified`.
- **Directory, Profile, Homepage & Marketplace Enforcement:**
  - `apps/api/app/api/v1/public.py`: gated `/public/drivers/directories`, `/public/drivers`, `/public/drivers/{slug}` (verified members or own profile only), and legacy `/public/pit-stop`; scrubbed member playtime & Discord IDs from `/public/home` and `/public/sim-shepherds` for non-members; stripped `pit_stop_preview` section and Pit Shop deals from `/public/home` when Pit Shop is Hidden.
  - `apps/api/app/api/v1/marketplace.py`: added `GET /api/v1/public/pit-stop/status` and gated `/products`, `/products/{slug}`, `/retailers`, and `/go/{offer_id}` with `require_pit_shop_access` (`403` for non-admin public callers when hidden; full preview with `admin_preview_hidden: True` for Owner/Admin).

### Frontend & Owner Admin UI
- **Types & API Clients:** Updated `apps/web/src/types/platform.ts`, `apps/web/src/lib/driver-api.ts`, and `apps/web/src/lib/marketplace-api.ts` (structured `{ code, message }` error unpacking + `getStatus()`).
- **Welcome / Sign-In Modal & Navigation:** Updated `apps/web/src/components/layout/PublicSignInModal.tsx`, `Navbar.tsx`, `Footer.tsx`, `EmailSubscribePopup.tsx`, `apps/web/src/components/home/HeroSection.tsx`, and `HomePageRenderer.tsx`:
  - Auto-opens Welcome Modal once per session for unauthenticated Guests (`sessionStorage` key `asrt_welcome_dismissed_session`), viewport-centered outside `<header>`, exact 3 choices, zero auto-dismiss, reopens on **Sign In** click.
  - Removed all `/contact#discord` fallback redirects; unconfigured Discord actions display an honest Not Configured notice.
  - Dynamically hides every Pit Shop link and homepage preview section when `pit_shop_public_enabled === false`; ensures single canonical Pit Shop link in desktop and mobile menus when Published.
- **Access Gate Screens:** Updated `apps/web/src/components/drivers/DriversHubClient.tsx` and `DriverPublicProfileClient.tsx` with distinct **State A · Guest Access** and **State B · Discord Membership Required** screens explaining the difference between Discord OAuth linking and verified ASRT Discord server membership.
- **Pit Shop Unavailable & Owner Preview Views:** Updated `apps/web/src/components/pit-stop/PitStopMarketplaceClient.tsx` and `PitStopProductClient.tsx` to show a clean **Temporarily Unavailable · Launching Soon** screen for public visitors when Hidden, and an unmistakable **Owner / Admin Preview** banner for signed-in Owners/Admins.
- **Owner Admin Control Cards:** Updated `apps/web/src/components/admin/OwnerAdminClient.tsx` Overview tab with two dedicated cards:
  1. **ASRT.co PIT SHOP Global Public Visibility** (`Published / Hidden` badge, one-click toggle, Owner Preview link).
  2. **Official ASRT Discord Invite URL** (`Configured / Not Configured` badge, live format validation, Save button, **Test Invite →** link).

### Tests Added / Updated
- Added `apps/api/tests/test_three_state_access_and_pit_shop_visibility.py` (2 comprehensive end-to-end acceptance tests).
- Updated `apps/api/tests/test_driver_network_and_sim_sync.py` and `apps/api/tests/test_master_acceptance_suite.py` to authenticate directory queries as verified State C members (zero assertions weakened or removed).

---

## 4. Exact Test Names and Real Test Results

### Backend Test Suite (`pytest -v`, executed in `E:\ASRT-Platform\apps\api`)
**Result: `27 passed in 10.61s` (0 failed, 0 skipped)**

1. `tests/test_api.py::test_health_endpoint` — **PASS**
2. `tests/test_api.py::test_homepage_payload_has_no_fabricated_entities` — **PASS**
3. `tests/test_api.py::test_admin_cms_requires_authentication` — **PASS**
4. `tests/test_api.py::test_newsletter_requires_explicit_consent` — **PASS**
5. `tests/test_api.py::test_enquiry_validation_and_submission` — **PASS**
6. `tests/test_api.py::test_steam_openid_url_and_capabilities` — **PASS**
7. `tests/test_driver_network_and_sim_sync.py::test_driver_network_multi_sim_reflection_privacy_no_hesi_and_directories` — **PASS**
8. `tests/test_homepage_cms.py::test_homepage_published_filtering_privacy_ordering_and_stale_deals` — **PASS**
9. `tests/test_homepage_cms.py::test_cms_section_edit_visibility_reorder_and_preview` — **PASS**
10. `tests/test_master_acceptance_suite.py::test_discord_membership_gate_dual_email_composable_filters_owner_protection_and_directories` — **PASS**
11. `tests/test_pit_stop_and_admin.py::test_pit_stop_canonical_matching_affiliate_redirects_analytics_and_admin_rbac` — **PASS**
12. `tests/test_security_and_recovery.py::test_production_rejects_sqlite_fallback` — **PASS**
13. `tests/test_security_and_recovery.py::test_production_rejects_placeholder_or_weak_jwt_secret` — **PASS**
14. `tests/test_security_and_recovery.py::test_production_rejects_wildcard_cors_and_default_db_password` — **PASS**
15. `tests/test_security_and_recovery.py::test_production_accepts_hardened_configuration` — **PASS**
16. `tests/test_security_and_recovery.py::test_upload_validation_magic_bytes_and_limits` — **PASS**
17. `tests/test_security_and_recovery.py::test_webhook_hmac_signing_and_verification` — **PASS**
18. `tests/test_security_and_recovery.py::test_security_headers_and_oversized_body_rejection` — **PASS**
19. `tests/test_security_and_recovery.py::test_rbac_audit_log_and_scoped_arc_service_token` — **PASS**
20. `tests/test_security_and_recovery.py::test_rate_limiting_triggers_429_on_auth_burst` — **PASS**
21. `tests/test_security_and_recovery.py::test_scheduled_publish_worker_publishes_due_articles` — **PASS**
22. `tests/test_security_and_recovery.py::test_clean_alembic_migration_all_25_tables_and_isolated_backup_restore` — **PASS** *(verifies full clean migration chain to `b7e31a9c4d12`, all 45 tables, and isolated backup/restore)*
23. `tests/test_social_and_chat.py::test_friends_private_chat_isolation_blocks_reports_and_deletion` — **PASS**
24. `tests/test_steam_and_driver_portal.py::test_steam_openid_cryptographic_verification_unit` — **PASS**
25. `tests/test_steam_and_driver_portal.py::test_steam_login_callback_duplicate_prevention_onboarding_portal_and_admin_review` — **PASS**
26. `tests/test_three_state_access_and_pit_shop_visibility.py::test_three_state_access_model_and_membership_revocation` — **PASS**
27. `tests/test_three_state_access_and_pit_shop_visibility.py::test_pit_shop_global_hidden_published_visibility_and_discord_invite_validation` — **PASS**

### Frontend Security, Typecheck & Build (`E:\ASRT-Platform\apps\web`)
- `npm.cmd audit --omit=dev`: **0 vulnerabilities**
- `npx tsc --noEmit`: **0 errors**
- `npm.cmd run build`: **PASS — all 27 Next.js routes compiled cleanly**

---

## 5. Desktop (`1440×900`) and Mobile (`390×844`) Browser E2E Evidence

Verified live against running local servers (`http://127.0.0.1:3000` + `http://127.0.0.1:8000`, host-verified origin `http://127.0.0.1:3000`, `blocked_origins: none`, **0 console errors**, **0 HTTP >= 400 errors**, **0 horizontal overflow**):

1. **Welcome / Sign-In Modal Lifecycle (`1440×900`):**
   - Auto-opened on initial Guest visit, viewport-centered (`y=226px`, completely clear of the `81px` sticky header), displaying all 3 choices (`Sign in with Steam`, `Join ASRT Discord`, `Explore ASRT as Guest`).
   - Clicking `Explore ASRT as Guest` dismissed cleanly and persisted across a full page reload (`sessionStorage`).
   - Clicking `Sign In` in the Navbar reliably reopened the modal.
2. **State A Guest Enforcement on `/drivers` (`1440×900`):**
   - Rendered `State A · Guest Access — Verified ASRT Members Only` with **0** simulator directory cards and **0** member driver cards exposed.
3. **Global Pit Shop Hidden → Published Full Round-Trip (`/admin` -> `/` -> `/pit-shop` -> `/pit-stop` -> `/admin`):**
   - Toggled **Hide Pit Shop From Public** in `/admin`, verified `brand.update` audit log entry, signed out to Guest, and confirmed `pitShopLinksCount: 0` across Desktop Navbar, Homepage, and Footer.
   - Navigated directly to `/pit-shop` and `/pit-stop` as Guest: both displayed `"Temporarily Unavailable · Launching Soon / ASRT.co Pit Shop Is Currently Hidden"` with zero leaked products or retailers.
   - Signed back into `/admin`, restored **Publish Pit Shop**, and signed out cleanly.
4. **Mobile Navigation & Overflow Check (`390×844`):**
   - Opened mobile hamburger menu: confirmed **10** clean links with **exactly 1** Pit Shop entry (`/pit-shop`, zero duplicate legacy `/pit-stop` link) and **0 horizontal overflow** (`375px` body width, max element right edge `359px`).

---

## 6. Three-State Access Model Independent Test Results

Tested independently in `test_three_state_access_model_and_membership_revocation` and live Browser E2E:

| Access State | Public Pages (`Home`, `Sim Shepherds`, `Partners`, `News`, `Racing`, `Contact`) | Own Driver Portal (`/driver/dashboard`) & Own Profile | 5 Simulator Directories (`/public/drivers/directories`) | Driver Search (`/public/drivers`) & Other Drivers' Profiles (`/public/drivers/{other}`) | Member Playtime & Discord IDs on `/public/home` & `/sim-shepherds` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **STATE A — Guest** | `200 OK` | `401 Unauthorized` | **`401 Unauthorized`** | **`401 Unauthorized`** | **Scrubbed (`None`)** |
| **STATE B — Steam Authenticated, Discord Unverified (incl. Discord OAuth linked only)** | `200 OK` | `200 OK` | **`403 Forbidden`** (`DISCORD_MEMBERSHIP_REQUIRED`) | **`403 Forbidden`** (`DISCORD_MEMBERSHIP_REQUIRED`) | **Scrubbed (`None`)** |
| **STATE C — Steam + Authorised ASRT Discord Server Member Verified (via ARC)** | `200 OK` | `200 OK` | **`200 OK`** | **`200 OK`** | **Visible to verified members** |
| **STATE C → Revoked (ARC `is_member: false`)** | `200 OK` | `200 OK` | **`403 Forbidden`** (immediate revocation) | **`403 Forbidden`** (immediate revocation) | **Scrubbed (`None`)** |

---

## 7. ASRT.co PIT SHOP Global Hidden / Published Visibility Test Results

Tested in `test_pit_shop_global_hidden_published_visibility_and_discord_invite_validation` and live Browser E2E:
- **Non-Owner / Regular Driver Attempting Toggle:** `PATCH /api/v1/cms/admin/brand` returns `403 Forbidden`.
- **When Hidden (`pit_shop_public_enabled = false`):**
  - `GET /api/v1/public/pit-stop/status` → `200` with `{"pit_shop_public_enabled": false, "admin_preview": false}`.
  - `GET /api/v1/public/pit-stop/products`, `/products/{slug}`, `/retailers`, `/go/{offer_id}`, and legacy `/api/v1/public/pit-stop` → all return **`403 Forbidden`** (`PIT_SHOP_HIDDEN`) with zero leaked product/retailer data.
  - `GET /api/v1/public/home` → strips `pit_stop_preview` section and returns empty `featured_pit_stop_deals` / `published_pit_stop_deals`.
  - `GET /api/v1/cms/site-config` → sets `pit_shop_public_enabled: false` and removes `/pit-shop` & `/pit-stop` navigation links.
  - Direct browser visits to `/pit-shop` and `/pit-stop` → display clean **Temporarily Unavailable** screen.
  - **Owner / Admin Preview:** Authenticated Owner receives `200 OK` with `admin_preview_hidden: true` and sees all stored products, retailers, and offers intact.
- **When Republished (`pit_shop_public_enabled = true`):**
  - All public marketplace APIs, homepage deals, single desktop/mobile Pit Shop nav links, and affiliate redirects immediately return `200` / `302` with all previously stored retailers, products, offers, and click history preserved intact.

---

## 8. Discord Invite URL Validation & Truthful Driver Contact Actions Results

- **Central Invite Validation (`PATCH /api/v1/cms/admin/brand`):**
  - Rejects invalid URLs (`http://discord.gg/abc`, `https://evil.example.com/invite`, `/contact#discord`, `javascript:alert(1)`) with **`400 Bad Request`**.
  - Accepts official `https://discord.gg/...` and `https://discord.com/invite/...` URLs (or blank string to clear honestly), propagating immediately to `/api/v1/cms/site-config`, `/api/v1/auth/me`, Navbar, Hero, Welcome Modal, Driver Access Gate screens, and Footer.
  - Zero fallback redirects to `/contact` (Get in Touch) remain anywhere in the codebase.
- **Driver Contact Actions (`DiscordConnectActions.tsx`):**
  - Separate from ASRT-native Friends & Private Messaging.
  - Provides genuine Discord **Add Friend (`+`)** & **Chat** links plus verified Discord handle / User ID copy fallbacks with explicit notice that Discord privacy rules prevent websites from sending automated human friend requests.
  - **Discord Member** badge is gated strictly on `discord_server_member_verified` (linking Discord OAuth alone does **not** grant the badge or State C access).

---

## 9. External Integrations Status Breakdown

| Category | Integrations |
| :--- | :--- |
| **Operational Locally Right Now** | FastAPI + SQLite (`asrt_dev.db`), Next.js 15 website, all 12 Owner Admin tabs, local Dev Owner session, ASRT-native Friends & Private Chat + WebSocket, Pit Shop canonical matching/filters/redirects, three-state access enforcement, global Pit Shop visibility toggle, central Discord invite validation, dual-sender email database/workflows/opt-in UI, Alembic migrations, local backup/restore drill. |
| **Implemented — Awaiting Owner Credentials / Authorisation** | Live real-account Steam OpenID sign-in & optional free `STEAM_WEB_API_KEY` library sync; live Discord OAuth2 linking (`DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET`); standalone ARC Discord bot calling `POST /api/v1/integrations/arc/discord-membership`; live external SMTP delivery for `ASRT.co Pit Shop` and `ASRT / Discord & Events` senders; live Indian retailer affiliate agreements & feeds (8 prospects honestly marked `prospect`); official ASRT Discord invite URL entry in `/admin`. |
| **Externally Blocked by Provider Limitations** | Direct iRacing OAuth2 API (iRacing paused new third-party OAuth client IDs); official LMU RaceControl public statistics API (none exists; scraping refused); automated Discord human friend requests / DM privacy bypass (disallowed by Discord platform policy). |

---

## 10. Honest Capacity & Performance Results (Local SQLite vs Production Target)

Genuine unedited measurements from `scripts/load_test_local.py` against single-worker Windows FastAPI + local SQLite (`http://127.0.0.1:8000`, mixed public read endpoints):

| Concurrent Users | Wall Time (s) | Throughput (req/s) | p50 (ms) | p95 (ms) | p99 (ms) | HTTP 200 | HTTP 429 (Rate Limit) | Timeouts/Err |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **25** | 0.37 | 67.4 | 150.1 | 310.7 | 323.3 | 25 | 0 | 0 |
| **50** | 0.34 | 146.1 | 182.4 | 301.6 | 320.5 | 50 | 0 | 0 |
| **100** | 0.58 | 171.1 | 361.1 | 507.6 | 522.4 | 72 | 28 | 0 |
| **250** | 1.72 | 145.7 | 867.2 | 1481.8 | 1517.7 | 36 | 214 | 0 |
| **500** | 4.09 | 122.1 | 2761.2 | 3083.6 | 3246.3 | 72 | 428 | 0 |
| **1,000** | 38.25 | 26.1 | 27332.5 | 37925.1 | 37998.5 | 0 | 0 | 1,000 |
| **1,250** | 73.76 | 16.9 | 52932.1 | 73475.7 | 73535.1 | 0 | 0 | 1,250 |
| **1,500** | 124.38 | 12.1 | 89003.2 | 124060.7 | 124154.3 | 0 | 0 | 1,500 |

**Honest Interpretation:**
- **Measured Locally:** Single-worker Windows SQLite reliably serves `25–50` simultaneous users (`100%` `200 OK`, `p95 ~301 ms`), gracefully rate-limits `100–500` bursts from a single IP without crashing, and saturates/times out at `1,000–1,500` concurrent users.
- **Not Yet Proven:** `1,000–1,500` simultaneous real-user capacity requires running the production **PostgreSQL 16** + **Redis 7** read-through cache + multi-worker `uvicorn` behind **Caddy** (`X-Forwarded-For` real-IP rate limiting) and re-running the load test there once you later approve deployment.

---

## 11. Remaining Owner Actions (Local Testing & Credentials)

1. **Set Official ASRT Discord Invite URL:** Open `http://127.0.0.1:3000/admin` -> **Start Local Dev Owner Session** -> Overview -> **Official ASRT Discord Invite URL**, paste your real `https://discord.gg/...` invite link, click **Save**, and click **Test Invite →**.
2. **Test Pit Shop Hidden / Published Toggle Yourself:** On the same `/admin` Overview screen, toggle **Hide Pit Shop From Public** / **Publish Pit Shop** and verify public vs Owner Preview behavior.
3. **Test Real Steam Sign-In & Optional Free Steam Library Sync:** Click **Sign In** -> **Sign in with Steam** on `http://127.0.0.1:3000`. Optionally add your free `STEAM_WEB_API_KEY` (from `steamcommunity.com/dev/apikey`) into `apps/api/.env` locally (never share secrets in chat).
4. **Configure Live Discord OAuth & ARC Bot (when ready):** Add `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` to `apps/api/.env`, set redirect URI `http://127.0.0.1:8000/api/v1/auth/discord/callback`, and connect the standalone ARC bot using a scoped service token from `/admin` -> **ARC Tokens**.
5. **Configure Free SMTP & Test Real Email Delivery:** Enter your free/self-hosted SMTP details in `/admin` -> **Dual Email System** for `ASRT.co Pit Shop` and `ASRT / Discord & Events`, then click **Run Real SMTP Test**.
6. **Add Approved Indian Retailer Feeds:** Once retailer agreements are signed, update prospect retailers in `/admin` -> **Retailers & Feeds** with official affiliate parameters and live feeds.

---

## 12. Git Commit & Database Preservation Confirmation

- **Database & Data Preserved:** `apps/api/asrt_dev.db` was **never reset or deleted**. All existing records and all **45 tables** remain intact.
- **Alembic Migration Chain Preserved:** `0d7c1842b220 -> 37862f986a7d -> c6060179d097 -> 51d33c2e83d5 -> a4f92c1d8e30 -> b7e31a9c4d12 (head)`.
- **Secrets Hygiene:** Zero `.env`, `.env.local`, `.db`, API keys, or credentials staged or committed in Git.
- **Git Commit:** Recorded on branch `main` immediately following baseline `d36f103` (see latest `git log -n 1` commit hash reported in the handover message).
- **Local Preview Services Running:**
  - Website: `http://127.0.0.1:3000`
  - FastAPI Backend & Docs: `http://127.0.0.1:8000/api/v1/health` & `http://127.0.0.1:8000/api/docs`
