# ASRT Platform — Page 01: Homepage Status & Delivery Report

**Last Updated:** 2026-12-09  
**Page Route:** `/` (`E:\ASRT-Platform\apps\web\src\app\page.tsx`)  
**Status:** **Implemented, Backend-Connected, and Browser-Verified (Desktop, Tablet, Mobile) — Ready for Owner Review**

---

## 1. What Existed Before This Implementation

- A Milestone 1 structural homepage with 9 CMS-driven sections, Three.js telemetry hero canvas, basic `Navbar` (`Ecosystem` dropdown), `Footer`, and `GET /api/v1/public/home` returning brand tokens, nav, page sections, featured drivers, partners, sponsors, news, upcoming events, and Pit Stop deals.
- Missing capabilities identified during audit against the full Page 01 specification:
  - Navbar did not label the partnership dropdown `Partners` (`Partners`, `Collaborators`, `Sponsors`), lacked a `Driver Sign In` (Steam) entry point, lacked compact sticky scroll state, and lacked keyboard `Escape` dismissal.
  - Hero primary CTA was `Join ASRT Discord` instead of `Explore ASRT` + `Join Our Discord`, and Hero did not yet support CMS-driven background video (with poster & reduced-motion fallback) or responsive desktop/mobile images.
  - ASRT Introduction lacked dedicated CMS-editable `Mission`, `Vision`, `Supporting Imagery` slot, and real-only `Verified Statistics`.
  - `/api/v1/public/home` did not yet return `featured_collaborators`, `featured_sim_shepherds`, `recent_verified_results`, or `verified_stats`; `driver_profiles` lacked `featured_order`, `show_country_publicly`, and approved image URLs; `pit_stop_deals` lacked automatic stale detection (`> 14 days`) and the 10th category (`3D-Printed Products`); `news_articles` lacked `is_featured`/`featured_order` and the 7 official categories.
  - Footer lacked working `/privacy` and `/terms` routes and editable `copyright_text`.
  - CMS admin APIs lacked atomic section reordering (`PUT /api/v1/cms/admin/pages/{slug}/sections/reorder`), owner preview mode (`GET /api/v1/cms/admin/pages/{slug}/preview`), and navigation bulk management (`PUT /api/v1/cms/admin/navigation`).

---

## 2. What Was Improved

- **Global Navigation (`Navbar.tsx`):**
  - Exact main nav structure (`Home`, `Sim Shepherds`, `Drivers`, `Partners` dropdown -> `Partners`, `Collaborators`, `Sponsors`, `Racing`, `News`, `Get in Touch`) with **no** separate `About` page.
  - Added `Driver Sign In` (`/drivers#steam-login`), `Join Discord`, and Owner Control Centre icon.
  - Added compact sticky scroll transition (`h-20` -> `h-16` with elevated blur), `aria-current="page"`, keyboard `Escape` + outside-click closing, and clean click toggle (fixed hover/click collision caught during QA).
  - Supports custom CMS `brand.logo_url` with clearly labelled temporary ASRT emblem fallback.
- **Section Layout & Dynamic Telemetry Numbering (`SectionHeader.tsx`, `HomePageRenderer.tsx`):**
  - Switched section header horizontal breakpoint from `md:` to `lg:` so dual CTA rows wrap cleanly on `768px` tablets with zero overflow (fixed clipping caught during QA).
  - Sector badges (`SEC 01` – `SEC 07`) now compute dynamically from live CMS `sort_order`, staying strictly sequential whenever sections are reordered in the admin dashboard.
- **Performance & Accessibility:**
  - Added `loading="lazy"` on below-the-fold media, `apps/web/src/app/loading.tsx` loading state, `apps/web/src/app/error.tsx` recovery boundary, and full `prefers-reduced-motion` support across Framer Motion, Three.js canvas, and Hero video fallback.

---

## 3. What New Functionality Was Implemented

1. **Multi-Mode Cinematic Hero (`HeroSection.tsx`):** Supports CMS-controlled `"video"` (muted, loop, playsInline, poster fallback, automatic static fallback on `prefers-reduced-motion`), `"image"` (responsive desktop + mobile `<picture>`), and `"telemetry"` (Three.js horizon fallback), paired with `Explore ASRT` and `Join Our Discord` CTAs.
2. **Introduction to ASRT (`AsrtIntroSection.tsx`):** CMS-editable Organisation intro, Mission, Vision, 3 Core Values, replaceable 16:10 supporting imagery slot, and optional real verified statistics rendered strictly when non-zero DB records exist.
3. **Sim Shepherds Feature (`SimShepherdsSection.tsx`):** Dynamic CMS simulator categories (ACC, LMU, iRacing + any admin-added simulators), team visual slot, live featured Sim Shepherds driver cards filtered per simulator (supporting multi-simulator membership), and honest empty state.
4. **Featured Drivers (`FeaturedDriversSection.tsx`):** Connected to `driver_profiles` respecting `is_public`, `featured_order`, `show_country_publicly` privacy toggle, approved profile portraits only (never unapproved AI portraits), Steam Verified badge, verified vs. self-declared simulator labels, and `View All Drivers` CTA.
5. **Racing & Championship Highlights (`RacingHighlightsSection.tsx`):** Displays upcoming/active events (registration status, simulator, championship, track/class, dates) plus published verified race result highlights (`recent_verified_results`), with honest stand-by empty state when empty.
6. **Three Independent Partnership Directories (`PartnersSponsorsSection.tsx`):** Distinct 3-column presentation for **Official Partners**, **Collaborators**, and **Sponsors**, with logo slots, category labels, internal profile links, sanitized safe external website links, `Explore All Partnerships`, and `Partnership Enquiries`.
7. **ASRT Pit Stop Preview (`PitStopPreviewSection.tsx`):** All **10** Indian hardware categories including `3D-Printed Products`, INR pricing cards, retailer attribution, availability, last-checked date, and automatic **Stale · Verify Price** warning badges when `last_checked_at > 14 days`.
8. **Latest News & Announcements (`LatestNewsSection.tsx`):** Featured article spotlight + secondary article grid, all **7** supported news categories, published-only filtering, `View All News`, plus working explicit-consent email dispatch subscription.
9. **Community & Discord Invitation (`CommunityInvitationSection.tsx`):** Honest unavailable state (`Discord Invite Pending`) when `discord_invite_url` is unconfigured (never invents an invite link), replaceable community visual slot, and approved-only social channels.
10. **Complete Footer & Legal Routes (`Footer.tsx`, `/privacy`, `/terms`):** Configurable logo, copyright text, approved-only public contact email, configurable social channels, and live **Privacy Policy** (`/privacy`) and **Terms of Service** (`/terms`) pages.

---

## 4. APIs Created or Updated

| Method & Endpoint | Change | Purpose |
| :--- | :---: | :--- |
| `GET /api/v1/public/home` | **Updated** | Now returns `featured_sim_shepherds`, `featured_collaborators`, `recent_verified_results`, `verified_stats`, admin-ordered `featured_drivers` with privacy filtering (`show_country_publicly`, approved images only), sanitized external URLs, and Pit Stop `is_stale` flags. |
| `GET /api/v1/public/sim-shepherds` | **Updated** | Supports arbitrary admin-added simulator keys (no longer hardcoded to 3 strings). |
| `GET /api/v1/public/drivers` | **Updated** | Ordered by `featured_order ASC`, enforces privacy controls and arbitrary simulator keys. |
| `PATCH /api/v1/cms/admin/brand` | **Updated** | Now supports `logo_url` and `copyright_text` in addition to colors, fonts, Discord URL, socials, and public contact JSON. |
| `PUT /api/v1/cms/admin/pages/{slug}/sections/reorder` | **Created** | Atomic drag-and-drop section reordering with automatic `PageVersion` snapshot and `AdminAuditLog` entry. |
| `GET /api/v1/cms/admin/pages/{slug}/preview` | **Created** | Protected Owner/Admin/Editor preview mode for inspecting draft/scheduled/unpublished page edits before publishing. |
| `PUT /api/v1/cms/admin/navigation` | **Created** | Protected Owner/Admin management of navigation labels, links, visibility, and ordering with audit logging. |

---

## 5. Database Changes (Alembic Migration)

- Created and applied safe forward/backward migration **`37862f986a7d_homepage_cms_enhancements.py`** (revises `0d7c1842b220`) with explicit `server_default` values for populated SQLite and PostgreSQL compatibility:
  - `brand_settings`: `logo_url`, `copyright_text`
  - `driver_profiles`: `show_country_publicly`, `featured_order`, `avatar_url`, `approved_portrait_url`
  - `news_articles`: `cover_image_url`, `is_featured` (indexed), `featured_order`
  - `racing_events`: `is_featured` (indexed)
  - `partners`, `collaborators`, `sponsors`: `logo_url`
  - `pit_stop_deals`: `image_url`

---

## 6. Working CMS Capabilities

All tested via authenticated Owner API calls with automatic `PageVersion` snapshots and `AdminAuditLog` recording:
- Edit brand colors, typography, logo URL, Discord invite URL, social links, approved public contact info, and copyright text.
- Edit any section's headings, descriptions, media URLs (image/video/poster), CTA labels/URLs, simulator lists, and news/Pit Stop categories.
- Toggle section visibility (`is_visible: true/false`).
- Reorder sections atomically (`sort_order`), with live automatic `SEC 01..07` renumbering on the homepage.
- Preview page changes before publishing via `/api/v1/cms/admin/pages/home/preview`.
- Replace global navigation items (`label`, `href`, `sort_order`, `is_visible`).
- Control featured ordering of drivers, partners, collaborators, sponsors, events, and news strictly in the database.

---

## 7. Tests Executed & Exact Results

| Test Suite / Verification | Command / Scope | Exact Result |
| :--- | :--- | :---: |
| **Alembic Migration Upgrade** | `alembic upgrade head` on populated `asrt_dev.db` + clean empty DB migration test | **PASS** (`0d7c1842b220 -> 37862f986a7d`) |
| **Backend `pytest` Suite** | `apps/api/.venv/Scripts/pytest.exe -v` (`test_api.py`, `test_homepage_cms.py`, `test_security_and_recovery.py`) | **19/19 PASSED** (`4.19s`) — verified empty states, private driver exclusion, country privacy toggle, featured ordering, multi-sim Sim Shepherds, 3 independent directories, `javascript:` URL sanitization, stale Pit Stop detection, verified P1 results, CMS edits/visibility/reorder/preview, RBAC 401/403, audit logs, rate limits, upload validation, and isolated backup/restore |
| **Frontend Security Audit** | `npm.cmd audit` | **0 vulnerabilities** |
| **Frontend TypeScript Check** | `npm.cmd run typecheck` (`tsc --noEmit`) | **PASS** (`0` errors) |
| **Frontend Production Build** | `npm.cmd run build` | **PASS** (`15/15` routes compiled cleanly in `4.2s`) |
| **Live Browser QA — Desktop (`1440x900`)** | Real interactive browser session on `http://127.0.0.1:3000` | **PASS** — HTTP 200, `CMS LIVE` confirmed, `0` console errors, `0` failed API requests, Partners dropdown direct click + Escape verified, `Explore ASRT` smooth scroll & sticky header verified, Sim Shepherds ACC/LMU/iRacing tabs interactive, newsletter explicit-consent guard verified, sequential `SEC 01`–`SEC 07` verified |
| **Live Browser QA — All 12 Linked Routes** | Direct navigation to `/privacy`, `/terms`, `/sim-shepherds`, `/drivers`, `/partners`, `/collaborators`, `/sponsors`, `/racing`, `/pit-stop`, `/news`, `/contact`, `/admin` | **12/12 PASS** (all HTTP `200`, `0` console errors) |
| **Live Browser QA — Tablet (`768x1024`)** | Viewport overflow & CTA button geometry check | **PASS** (after fixing `SectionHeader` wrap; `0` of `101` visible elements overflow; both Partnership CTAs fit within `570.4px <= 753px`) |
| **Live Browser QA — Mobile (`390x844`)** | Viewport overflow & mobile drawer open/close check | **PASS** (`0` horizontal overflow, drawer opens/closes cleanly with all nav items + Driver Sign In + Join Discord + Owner link) |

---

## 8. Incomplete / Future-Milestone Functionality (Transparently Tracked)

- **Owner Visual Control Centre UI (`/admin`):** Backend CMS edit, reorder, visibility, preview, brand, and navigation APIs are built and tested; the non-technical drag-and-drop web UI for `/admin` is scheduled in Milestone 6.
- **Media Library File Upload UI:** Upload MIME/magic-byte validation (`apps/api/app/core/uploads.py`) is tested; full drag-and-drop media library UI and cropping workflows belong to Milestone 6.
- **Secondary Public Pages:** `/sim-shepherds`, `/drivers`, `/partners`, `/collaborators`, `/sponsors`, `/racing`, `/news`, and `/pit-stop` are currently honest, live milestone shells awaiting their dedicated Page-by-Page visual implementation after Homepage approval.

---

## 9. External Dependencies & Credential Requirements

- **Official Brand Assets (Replaceable Placeholders Currently Shown):** ASRT official logo, hero photography/video, ASRT intro image, Sim Shepherds team image, and community visual.
- **Official Community URLs (Honest `Pending` State Currently Shown):** Official ASRT Discord invite URL and official Instagram, YouTube, and X URLs.
- **External Auth & Deployment (Pending Owner Credentials/Action):**
  - Steam Web API key (optional for basic OpenID ownership verification) & Discord OAuth2 credentials (for Page 03 Drivers Portal).
  - Oracle Always Free SSH access (`130.210.120.221:22` currently timed out) & DuckDNS subdomain for live production PostgreSQL + HTTPS verification.

---

## 10. Remaining Design Limitations

- Real motorsport photography and video are not yet uploaded; the homepage currently renders the subtle Three.js racing-line telemetry horizon and cleanly labelled temporary visual slots so no stock/fake ASRT imagery is falsely presented as authentic.
- When no real drivers, events, partners, collaborators, sponsors, news articles, or Pit Stop listings exist in the database, sections intentionally render designed empty states rather than fabricated entries; real card grids activate automatically the moment approved records are published.
