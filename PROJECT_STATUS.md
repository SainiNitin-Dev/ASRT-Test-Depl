# ASRT.co Driver Network — Project Status

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Current Milestone:** Complete Premium Design Redesign, UX Refinement & Functionality Audit — Unified Obsidian Black, Metallic Gold & Controlled Crimson Design System, Centered `ONE TEAM, ONE TERRITORY` Hero, Three-Dot Menu Removed (Single Unified Hamburger Drawer), Refined Private Owner Admin/User Preview Switch, Owner Homepage Banner Studio (Upload/Crop/Preview/Publish/Unpublish/Rollback), Instagram & YouTube-Only Driver Social Links, Reusable Framer Motion System, and 7-Viewport Visual Screenshot Audit (Oracle Deployment Strictly Postponed)  
**Next Milestone:** Owner visual review & local testing with real Steam/Discord credentials (`docs/DISCORD_INTEGRATION_SETUP.md`), followed by explicit Owner approval before any public HTTPS / Oracle deployment (`docs/PRODUCTION_AND_MOBILE_TESTING.md`).

---

## 1. Completed & Verified Locally

- **Unified Luxury Motorsport Visual System:** Deep obsidian (`#07080A`), refined charcoal (`#0E1015`), sparing metallic gold (`#C9A45C` / `#E2C686`), clean white/neutrals, and controlled crimson (`#E10600`) across all 16 public & private platform routes (`globals.css`, `tailwind.config.ts`, `motion.ts`, `PageTransitionWrapper.tsx`).
- **Exact Homepage Slogan & Structure:** Dominant centered **`ONE TEAM, ONE TERRITORY`**, refined supporting line **`Engineered for the grid. Built for the racers.`**, balanced single-row desktop 4-action cluster (`Explore ASRT`, `Know More About Sim Shepherds`, `Join ASRT Discord`, `Account`), horizontal **`Active Members`** paddock strip (real verified DB counts only), and clearly framed **`Explore ASRT`** animated tabbed hub.
- **Unified Single Navigation (Three-Dot Menu Completely Removed):** Zero Three-Dot (`MoreVertical`) menus anywhere; one clean three-line Hamburger Menu across Desktop, Tablet, and Mobile opening an animated slide-over drawer with categorized links and zero duplicated Account actions.
- **Refined Private Owner Mode Switch:** Obsidian & gold `Admin` / `User Preview` (`Public Visitor`, `Registered User`, `Verified Member`) switcher visible strictly to authenticated Owners, syncing instantaneously on sign-in/sign-out without ever bypassing backend RBAC.
- **Owner-Managed Homepage Banner Studio (`/admin` → `Banner Studio` / `Homepage CMS`):** Validated image upload (`PNG/JPEG/WebP`, magic-byte + dimension checks), interactive click-to-focus crop + zoom + readability scrim controls, live Desktop (`16:9`) / Tablet (`4:3`) / Mobile (`9:16`) preview, Draft-only staging (never exposed publicly), Publish Live, Unpublish, and Safe Rollback to prior published banner.
- **Driver Social Links (Instagram & YouTube Only — Zero TikTok):** Genuine aligned `<InstagramLogo />` and `<YouTubeLogo />` links on Driver Profiles, editable in Driver Portal & Onboarding, normalized server-side, with `tiktok` and untrusted domains rejected (`400`).
- **Preserved Platform Foundations:** All 47 DB tables (`d4a8e2f7c901`), Steam OpenID, canonical Discord invite (`https://discord.gg/PqNvPMYnZ`), Discord Bot guild verification & role hierarchy guards, Three-State Access Policy, Friends & 1-to-1 Chat, Sim Shepherds (`ASRT's Official Competitive Division`), and **ASRT.co PIT SHOP** Hidden/Published visibility preserved 100%.
- **Automated & Visual Browser Verification:** **35/35 backend `pytest` passing**, **`0` npm production vulnerabilities**, **`tsc --noEmit` `0` errors**, **`next build` 27/27 routes**, and **7-viewport Browser E2E (`1920×1080`, `1440×900`, `1366×768`, `768×1024`, `390×844`, `375×812`, `430×932`) passing with `0` console/hydration errors, `0` failed requests, `0px` horizontal overflow, and visually inspected desktop & mobile screenshots** (`docs/REPORTS/MASTER_PLATFORM_FINAL_REPORT.md`).

---

## 2. Partial / Blocked External Requirements (Honest Status)
- **PARTIAL (Awaiting Owner Credentials / Approval):** Live real-account Steam OpenID + optional `STEAM_WEB_API_KEY`, live Discord Bot/OAuth credentials + Role Snowflake IDs + ARC bot, signed Indian retailer affiliate feeds, and production PostgreSQL 16 + Redis 7 load benchmarking at 1,000–1,500 simultaneous users (measured local single-worker SQLite serves 25–50 users at 100% 200 OK).
- **BLOCKED:** Real smartphone **mobile-data testing** (awaits approved public HTTPS deployment), direct iRacing OAuth2 (paused by iRacing), LMU public RaceControl API (unavailable; scraping refused), automated Discord human friend requests (disallowed by Discord).

---

## 3. Running Local Preview Services (Oracle Untouched)
- **Website:** `http://127.0.0.1:3000`
- **FastAPI Backend:** `http://127.0.0.1:8000/api/v1/health` & `http://127.0.0.1:8000/api/docs`
- **Exact Monthly Mandatory Cost:** **\$0.00 / month** (zero paid APIs, domains, or hosting introduced).
