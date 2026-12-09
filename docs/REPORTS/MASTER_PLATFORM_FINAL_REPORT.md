# ASRT.co Driver Network — Complete Premium Design Redesign, UX Refinement & End-to-End Verification Report

**Date:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Git Branch:** `main` (Prior verified baseline: `b116449`; Complete Premium Redesign & UX Refinement committed cleanly on `main`)  
**Environment:** Local Windows Full-Stack Preview (`http://127.0.0.1:3000` Next.js 15 production build, `http://127.0.0.1:8000` FastAPI + SQLite local dev DB `apps/api/asrt_dev.db`).  
**Deployment Status:** **Local-only.** Oracle Cloud deployment remains strictly postponed and untouched until explicit Owner approval.

> **Honest Overall Status:** Every testable local design, UX, architecture, security, Banner Studio, Instagram/YouTube social link, API, and multi-viewport browser requirement has **PASSED** (`35/35` backend `pytest`, `0` npm production vulnerabilities, `0` TypeScript errors, `27/27` dynamic Next.js routes, `0` browser console/hydration errors, `0` failed API calls, and `0px` horizontal overflow across all **7** tested viewports: `1920×1080`, `1440×900`, `1366×768`, `768×1024`, `390×844`, `375×812`, `430×932`, verified by real rendered screenshot inspection). External integrations awaiting Owner credentials/public deployment (live real-account Steam Web API sync, live Discord Bot/OAuth/Guild credentials, signed Indian retailer feeds, real smartphone mobile-data testing, and production PostgreSQL 16 + Redis 7 1,000–1,500-user load benchmarking) are honestly marked **`PARTIAL`** or **`BLOCKED`**.

---

## 1. Truthful Requirement-by-Requirement Verification Matrix (`PASS` / `PARTIAL` / `BLOCKED`)

| Area | Requirement | Truthful Status | Concrete Evidence / Remaining Requirement |
| :--- | :--- | :---: | :--- |
| **Visual Identity** | Unified Obsidian Black (`#07080A`), Charcoal (`#0E1015`), Metallic Gold (`#C9A45C` / `#E2C686`, used sparingly), Clean White, and Controlled Crimson (`#E10600`) across all pages | **PASS** | Central tokens in `apps/web/src/app/globals.css` & `tailwind.config.ts`; `.asrt-panel`, `.asrt-card-hover`, `.asrt-gold-hairline`, `.asrt-input`, `<MotorsportButton />`, `<SectionHeader />`, `<AsrtBrandMark />`, and `<PitShopBrandMark />` applied cohesively across all 16 website areas. Visually verified via Desktop (`1440×900`) and Mobile (`390×844`) rendered screenshots. |
| **Homepage Slogan & Hierarchy** | Dominant centered **`ONE TEAM, ONE TERRITORY`** + smaller **`Engineered for the grid. Built for the racers.`** + 4 actions + Active Members + logical Explore ASRT | **PASS** | `HeroSection.tsx`, `HomePageRenderer.tsx`, `cms-defaults.ts`, and `seed.py` updated. Verified in live browser screenshots: dominant centered H1 (`92.8px` tall) above crisp subtitle (`28px`), all 4 actions (`Explore ASRT`, `Know More About Sim Shepherds`, `Join ASRT Discord`, `Account`) balanced on a single desktop row (`y = 559–560px`) and clean mobile stack, refined horizontal `Active Members` paddock strip using genuine DB counts (`verified_active_members`), and framed `Explore ASRT` tabbed hub with smooth `AnimatePresence` transitions. |
| **Navigation Correction** | **COMPLETELY REMOVE Three-Dot Menu**; retain ONE single three-line Hamburger Menu on Desktop, Tablet & Mobile | **PASS** | `MoreVertical` / Three-Dot Menu completely deleted (`Select-String` returned `0` matches across `apps/web/src`). Unified single three-line Hamburger trigger (`aria-label="Open navigation menu"`) opens an animated Framer Motion slide-over drawer (`Platform`, `Ecosystem`, `Account & Community`) with zero duplicate Account links, Escape & backdrop dismissal, and ARIA states. Verified across Desktop, Tablet, and Mobile. |
| **Private Owner Mode Switch** | Obvious, classy Owner-only Admin / User Preview Switch (`Admin`, `Public Visitor`, `Registered User`, `Verified Member`); strictly hidden for non-owners | **PASS** | Refined Obsidian & Gold `ADMIN v` / `USER PREVIEW v` switch in `Navbar.tsx` + animated gold `User Preview Active` top status bar in `OwnerPreviewContext.tsx`. Verified: `count = 0` for Guests; appears immediately on Owner sign-in without reload; switches cleanly between Admin and User Preview; disappears immediately (`count = 0`) on Sign Out. Never alters backend JWT/RBAC. |
| **Owner Homepage Banner Studio** | Upload (validated MIME/magic-bytes/size/dimensions) → Draft Preview (Desktop/Tablet/Mobile) → Crop & Focal Position + Scrim → Publish → Unpublish → Safe Rollback | **PASS** | Backend (`uploads.py`, `admin_content.py`, `public.py` stripping `banner_draft` from public payload, `middleware.py` allowing upload size on `/homepage-banner/upload`) verified in `test_banner_and_social_links.py`. Frontend `HomepageBannerManager.tsx` wired into `/admin` (`Banner Studio` shortcut & `Homepage CMS` tab). Browser E2E caught & resolved an initial `/api/` media origin 404 via `resolveMediaUrl()`; re-verified live upload (`1280×720` PNG) → Desktop/Tablet/Mobile viewport preview → focal crop save (`65%, 50%`) → Publish Live → verified rendered behind `ONE TEAM, ONE TERRITORY` on `/` with `HTTP 200` (`0` failed requests) → Unpublish cleanly reverted to telemetry canvas. |
| **Driver Social Links** | Support ONLY **Instagram** and **YouTube** with genuine aligned logos; **strictly NO TikTok** | **PASS** | Added genuine `<InstagramLogo />` and `<YouTubeLogo />` in `BrandLogos.tsx`. Backend `_clean_social_links()` in `driver_portal.py` normalizes `@handle` or official HTTPS URLs for Instagram/YouTube and rejects `tiktok` & untrusted domains with HTTP `400` (`test_driver_social_links_allow_instagram_youtube_and_reject_tiktok` PASS). `public.py` strips any unsupported keys. `DriverPublicProfileClient.tsx`, `DriverPortalClient.tsx`, and `OnboardingWizardClient.tsx` display ONLY Instagram & YouTube (`0` TikTok occurrences anywhere in frontend). Verified live save in Driver Portal (`@asrt_test_racer` → `https://www.instagram.com/asrt_test_racer/`, `@asrt_channel` → `https://www.youtube.com/@asrt_channel`). |
| **Coherent Animation System** | Reusable Framer Motion presets (`motion.ts`), subtle route transitions, reduced-motion safe | **PASS** | Expanded `apps/web/src/lib/motion.ts` (`pageTransition`, `tabPanelTransition`, `drawerOverlayTransition`, `drawerPanelTransition`, `modalOverlayTransition`, `modalContentTransition`, `dropdownTransition`, `sectionReveal`, `staggerContainer`, `staggerItem`) + `PageTransitionWrapper.tsx` in `layout.tsx`, wrapped in global `MotionConfig reducedMotion="user"`. |
| **Complete Page-by-Page Redesign** | All 16 areas unified (Home, Drivers, Driver Profiles, Sim Shepherds, Racing, Partners, Collaborators, Sponsors, News, Contact, Pit Shop, Account Modal, Driver Portal, Onboarding, Owner Admin, Footer) | **PASS** | All routes audited & refined under the single Obsidian + Metallic Gold + Controlled Crimson design system; every public route verified HTTP `200`, `0` console/hydration errors, `0px` horizontal overflow. |
| **Three-State Access, Discord Bot & Pit Shop** | Strict States A/B/C, fail-closed revocation, canonical `https://discord.gg/PqNvPMYnZ`, Pit Shop Hidden/Published cycle | **PASS** (Local) / **PARTIAL** (Live External) | All 33 prior backend tests continue passing (`35/35` total) with zero weakening. Live real-account Steam Web API sync (`STEAM_WEB_API_KEY`) and live Discord Bot/OAuth/Role Snowflakes remain **PARTIAL** awaiting Owner credentials (`docs/DISCORD_INTEGRATION_SETUP.md`). |
| **Mobile-Data & 1,000–1,500 Load Target** | Real smartphone mobile-data testing & production PostgreSQL 16 + Redis 7 concurrency | **BLOCKED** / **PARTIAL** | Real mobile-data testing is **BLOCKED** until Owner approves public HTTPS deployment. Local single-worker SQLite handles 25–50 concurrent users cleanly (`100% 200 OK`); 1,000–1,500 concurrency remains unverified until production PostgreSQL 16 + Redis 7 benchmarking after approval. |

---

## 2. Exact Test Commands & Actual Results

### Backend (`cd E:\ASRT-Platform\apps\api; .\.venv\Scripts\pytest.exe -v`)
- **Result: `35 passed in 11.45s` (`0` failed, `0` skipped, `0` weakened)**
- New tests added in `apps/api/tests/test_banner_and_social_links.py`:
  1. `test_owner_homepage_banner_upload_crop_preview_publish_unpublish_rollback` — **PASS** (verifies invalid MIME rejection `400`, too-small dimension rejection `400`, valid upload staged strictly as draft without leaking to `GET /api/v1/public/home`, draft focal/zoom/scrim patch, publish live, replacement retaining rollback snapshot, unpublish reverting public hero, and rollback restoring prior published banner).
  2. `test_driver_social_links_allow_instagram_youtube_and_reject_tiktok` — **PASS** (verifies `@handle` normalization for Instagram & YouTube and strict HTTP `400` rejection of `tiktok` and untrusted domains).
- Supporting fix: `apps/api/app/core/middleware.py` now recognizes `/homepage-banner/upload` under upload payload limits, and `apps/api/tests/conftest.py` resets the in-memory sliding-window rate-limit bucket between isolated test functions without weakening `test_rate_limiting_triggers_429_on_auth_burst`.

### Frontend Static, Security & Production Build (`E:\ASRT-Platform\apps\web`)
- `Select-String "MoreVertical|three-dot|tiktok"` across `apps/web/src`: **0 matches**
- `npm.cmd audit --omit=dev`: **found 0 vulnerabilities**
- `npx.cmd tsc --noEmit`: **0 errors**
- `npm.cmd run build`: **PASS — 27/27 dynamic routes compiled cleanly in `4.4s`**

### Multi-Viewport Live Browser E2E & Visual Screenshot Inspection (`http://127.0.0.1:3000`, Host-Verified)
- **Console Errors:** **0** | **React Hydration Warnings (`#418`/`#425`):** **0** | **Page Errors:** **0** | **Failed Requests (`>= 400`) after banner URL fix:** **0**
- **Horizontal Overflow Audit Across All 7 Viewports (`scrollWidth <= innerWidth`):**
  - Desktop `1920×1080`: **PASS** (`1905 <= 1920`)
  - Desktop `1440×900`: **PASS** (`1425 <= 1440`)
  - Laptop `1366×768`: **PASS** (`1351 <= 1366`)
  - Tablet `768×1024`: **PASS** (`753 <= 768`)
  - Mobile `390×844`: **PASS** (`375 <= 390`)
  - Mobile `375×812`: **PASS** (`360 <= 375`)
  - Mobile `430×932`: **PASS** (`415 <= 430`)
- **Defects Caught & Fixed During Real Browser & Screenshot Inspection:**
  1. **Banner Media URL `404` on `:3000`:** `resolveMediaUrl()` initially only prefixed `/uploads/`, missing `/api/v1/public/media/...`. Fixed in `apps/web/src/lib/api.ts`, rebuilt, and re-verified **HTTP 200** (`0` failed requests) in both `/admin` Banner Studio and live `/` hero (`step_70_shot_1.png`).
  2. **Desktop Hero 4-Button Wrapping & Mobile Eyebrow Wrapping:** Real screenshot inspection revealed the 4th desktop button (`Account`) wrapping to a 2nd row and the mobile `390px` eyebrow pill wrapping onto 2 lines. Fixed in `HeroSection.tsx` (`max-w-5xl` button row + single-line `whitespace-nowrap` mobile pill), rebuilt, and visually verified via fresh screenshots (`step_58_shot_1.png` desktop single-row `y = 559–560px`, `step_64_shot_1.png` crisp single-line mobile pill).

---

## 3. Local Preview Services Running (Oracle Strictly Untouched)
- **Website:** `http://127.0.0.1:3000` (`/`, `/sim-shepherds`, `/drivers`, `/drivers/portal`, `/partners`, `/collaborators`, `/sponsors`, `/racing`, `/news`, `/contact`, `/pit-shop`, `/admin`)
- **FastAPI Backend:** `http://127.0.0.1:8000/api/v1/health` & `http://127.0.0.1:8000/api/docs`
- **Database Preserved:** `apps/api/asrt_dev.db` and all **47 tables** (`0d7c1842b220` → `d4a8e2f7c901`) preserved intact with zero data loss.
- **Exact Monthly Mandatory Cost:** **\$0.00 / month** (zero paid APIs, subscriptions, domains, or hosting introduced; Oracle untouched).
