# ASRT Platform — Project Status

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Current Milestone:** Final Requirements Audit, Three-State Access Control Enforcement, Global **ASRT.co PIT SHOP** Hidden/Published Visibility Control, Central Discord Invite Validation & Welcome Modal Persistence (Verified Locally; Oracle Deployment Strictly Postponed)  
**Next Milestone:** Owner hands-on local testing and external credential configuration (Discord invite URL, Steam login/key, Discord OAuth/ARC bot, SMTP senders, Indian retailer partner feeds).

---

## 1. Completed & Verified Locally

### Milestone 1, 1.5, Page 01 & Driver Portal (Preserved Intact)
- Hardened FastAPI + Next.js 15 monorepo on `main`, security middleware, fail-fast production guards, Docker/Caddy/backup stack, 9-section CMS Homepage, passwordless Steam OpenID 2.0, 5-step onboarding wizard, 13-module Driver Portal, and **`0` npm production vulnerabilities**.

### Driver Network, Native Social, ASRT.co PIT SHOP, Dual-Sender Email & 25-Module Owner Admin (Preserved Intact)
- Authorised multi-simulator reflection (`ACC`, `AC`, `LMU`, `iRacing`, No Hesi strictly under AC, honest `None` on private profiles).
- Website-native Friends & 1-to-1 Private Messaging (`403` non-participant isolation, blocks, reports, WebSocket + REST fallback), kept strictly separate from Discord actions.
- **ASRT.co PIT SHOP** comparison marketplace (10 composable category filters × retailer filters, conservative canonical matching, JSON/CSV/XML/API/manual feeds, Fernet-encrypted credentials, `302` affiliate redirects, separated analytics).
- Dual-sender email system (`ASRT.co Pit Shop` & `ASRT / Discord & Events`, double opt-in, unsubscribe, recurring dismissible pop-up, approval-gated campaigns).
- All 10 public destinations + detail routes live with zero `MilestonePageShell` placeholders and all 12 Owner Admin tabs (25 modules) operational.

### Final Requirements Audit & Access Control Corrections (Latest)
- **Database Schema Preserved & Extended (45 tables):** Additive Alembic migration `b7e31a9c4d12_add_pit_shop_public_enabled.py` (`a4f92c1d8e30 -> b7e31a9c4d12`) applied cleanly to `apps/api/asrt_dev.db` with zero data loss.
- **Exact Three-State Access Policy (`apps/api/app/core/access_policy.py`):**
  - **State A (Guest):** Public pages only; `401` on all 5 simulator directories, driver search, and driver profiles; member playtime & Discord IDs scrubbed from `/public/home` and `/public/sim-shepherds`.
  - **State B (Steam Authenticated, Discord Server Membership Unverified — incl. Discord OAuth linked only):** Public pages + own Driver Portal & own profile; `403` on all 5 simulator directories, driver search, and other drivers' profiles.
  - **State C (Steam + Authorised ASRT Discord Server Member Verified via ARC, or staff):** Full eligible directory & member profile access; immediate `403` revocation when membership is revoked.
- **Global `ASRT.co PIT SHOP` Published / Hidden Control:** Owner-only toggle in `/admin` Overview; when Hidden, all public marketplace APIs return `403`, nav/homepage/footer hide Pit Shop links, `/pit-shop` and `/pit-stop` show Temporarily Unavailable, Owner retains full preview, and all catalog/retailer/history data stays intact.
- **Central Official ASRT Discord Invite URL:** Server-side format validation (`400` on invalid URLs), live Configured/Not Configured status + Test Invite link in `/admin`, and zero `/contact` fallback redirects anywhere.
- **Welcome / Sign-In Modal & Clean Navigation:** Viewport-centered auto-open for unauthenticated Guests with session persistence and Sign-In reopen; zero duplicate Pit Shop links and zero horizontal overflow on Desktop (`1440×900`) and Mobile (`390×844`).
- **Verification:** **31/31 backend `pytest` tests passing** (including strict local dev owner-session guards, stale/unlink fail-closed revocation, distinct Discord Snowflake targeting, `Cache-Control: no-store` headers, and full Pit Shop `Hidden → Published → Hidden` cycle), **`0` npm production vulnerabilities**, **`tsc --noEmit` + `next build` (27/27 routes) clean**, and **live Desktop & Mobile Browser E2E passing**. Full sign-off report: `docs/REPORTS/MASTER_PLATFORM_FINAL_REPORT.md`.

---

## 2. Partial / Blocked External Items (Honest Status)
- **PARTIAL (Awaiting Owner Local Setup / Credentials):** Live real-account Steam API sync (`STEAM_WEB_API_KEY`), live Discord OAuth2 + standalone ARC bot membership sync, live external SMTP inbox delivery test, live signed Indian retailer affiliate feeds, and production PostgreSQL/Redis load testing at 1,000–1,500 simultaneous users (measured local SQLite handles 25–50 users at 100% 200 OK).
- **BLOCKED (External Provider Policies):** Direct iRacing OAuth2 (new client IDs paused by iRacing), LMU public RaceControl API (unavailable; scraping refused), automated Discord human friend requests (prohibited by Discord).

---

## 3. Local Preview Services (Running)
- **FastAPI Backend:** `http://127.0.0.1:8000` (`/api/v1/health`, `/api/docs`)
- **Next.js Website:** `http://127.0.0.1:3000` (`/`, `/sim-shepherds`, `/drivers`, `/drivers/portal`, `/pit-shop`, `/admin`)

---

## 4. Postponed
- **Oracle Cloud Always Free Deployment:** Strictly postponed; untouched.

---

## 5. Exact Monthly Mandatory Cost
- **\$0.00 / month** (zero paid APIs, subscriptions, or hosting introduced).
