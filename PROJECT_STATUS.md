# ASRT.co Driver Network — Project Status

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Current Milestone:** Master Completion, Integration & Design Refinement — Canonical Account/Steam OpenID, Official ASRT Discord Invite (`https://discord.gg/PqNvPMYnZ`), Discord Bot Guild Verification & Role Mappings, One-Screen-First Tabbed Homepage with Active Members, Three-Dot Menu, Private Owner-Only Preview Switch, Sim Shepherds Official Competitive Division, and Full Local E2E Verification (Oracle Deployment Strictly Postponed)  
**Next Milestone:** Owner local testing with real Steam & Discord credentials (`docs/DISCORD_INTEGRATION_SETUP.md`), followed by Owner approval before any public HTTPS / Oracle deployment (`docs/PRODUCTION_AND_MOBILE_TESTING.md`).

---

## 1. Completed & Verified Locally

- **Database Schema Preserved & Extended (47 tables):** Additive Alembic migration `d4a8e2f7c901_discord_bot_roles_and_state.py` (`b7e31a9c4d12` → `d4a8e2f7c901`) applied cleanly to `apps/api/asrt_dev.db` with zero data loss.
- **Official ASRT Discord Integration Foundation:**
  - Canonical server invite **`https://discord.gg/PqNvPMYnZ`** centrally stored in `BrandSettings` and wired across Homepage, Navbar, Three-Dot Menu, Account Modal, Sim Shepherds, Drivers Gate, Footer, and Mobile nav, with live **Check Invite** metadata verification in `/admin`.
  - Official Discord Bot API v10 guild/member verification service (`apps/api/app/services/discord_bot.py`) with safe automatic role assignment, duplicate prevention, hierarchy checks, hard blocking of staff roles (`moderator`/`administrator`, `400`), ARC join/leave/rejoin webhook (`/api/v1/integrations/arc/discord-event`), and standalone companion bot (`services/arc-bot/bot.py`).
- **Cinematic Design & Navigation Refinement:**
  - `ASRT.co` / `ASRT Driver Network` identity with genuine `<SteamLogo />` and `<DiscordLogo />` vector marks.
  - One-screen-first tabbed homepage (`HeroSection` + 5 tabs) with `Explore ASRT`, `Know More About Sim Shepherds`, `Join ASRT Discord`, and `Account`, plus genuine DB-backed **`Active Members`** card replacing the old 3-sim Active Disciplines tiles.
  - Consistent **Three-Dot Menu** on Desktop & Mobile and private **Owner-Only Preview Switch** (Owner / Verified Member / Registered User / Public Visitor — hidden from non-owners, zero backend privilege changes, instant header sync on sign-in/sign-out).
  - **Sim Shepherds** elevated to **`ASRT's Official Competitive Division`** across all 4 official simulators (`ACC`, `LMU`, `iRacing`, `Original Assetto Corsa`; `No Hesi` strictly an AC community mode).
- **Preserved Core Platform Modules:** Strict Three-State Access Policy + fail-closed revocation/TTL/unlink + `Cache-Control: no-store`, Driver Portal & Onboarding, Website-Native Friends & 1-to-1 Private Chat, **ASRT.co PIT SHOP** with global Hidden/Published toggle, 25-module Owner Admin Control Centre with strict local dev owner-session guards (`ENABLE_LOCAL_DEV_AUTH_HELPERS=false` by default).
- **Automated & Browser Verification:** **33/33 backend `pytest` passing**, **`0` npm production vulnerabilities**, **`tsc --noEmit` `0` errors**, **`next build` 27/27 dynamic routes**, and **live Desktop (`1440×900`) & Mobile (`390×844`) Browser E2E passing with `0` console/hydration errors and `0px` horizontal overflow** (`docs/REPORTS/MASTER_PLATFORM_FINAL_REPORT.md`).

---

## 2. Partial / Blocked External Requirements (Honest Status)
- **PARTIAL (Awaiting Owner Credentials / Approval):** Live real-account Steam OpenID + optional `STEAM_WEB_API_KEY`, live Discord Bot/OAuth credentials + Role Snowflake IDs + ARC bot, signed Indian retailer affiliate feeds, and production PostgreSQL 16 + Redis 7 load benchmarking at 1,000–1,500 simultaneous users (measured local single-worker SQLite serves 25–50 users at 100% 200 OK).
- **BLOCKED:** Real smartphone **mobile-data testing** (awaits approved public HTTPS deployment), direct iRacing OAuth2 (paused by iRacing), LMU public RaceControl API (unavailable; scraping refused), automated Discord human friend requests (disallowed by Discord).

---

## 3. Running Local Preview Services (Oracle Untouched)
- **Website:** `http://127.0.0.1:3000`
- **FastAPI Backend:** `http://127.0.0.1:8000/api/v1/health` & `http://127.0.0.1:8000/api/docs`
- **Exact Monthly Mandatory Cost:** **\$0.00 / month** (zero paid APIs, domains, or hosting introduced).
