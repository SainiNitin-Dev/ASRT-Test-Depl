# ASRT Platform — Project Status

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Current Phase:** Milestone 1 — Foundation, Architecture & Homepage Visual Design Preview (Awaiting Owner Approval)

---

## 1. Completed Tasks

- **Windows Environment Inspection & Tooling Setup:**
  - Verified existing `Python 3.12.10`, `pip`, `Git 2.56.1`, `winget`, and `E:\` availability.
  - Installed `Node.js LTS (v26.14.0)` via `winget` with user approval.
  - Confirmed `Docker` and `PostgreSQL` are not yet installed locally; established PostgreSQL 16 schema + `docker-compose.yml` alongside a zero-install local SQLite development fallback as approved.
- **Monorepo Structure & Git Initialization (`E:\ASRT-Platform`):**
  - Initialized Git repository on `main` with clean `.gitignore` (no secrets, DB files, or build artifacts tracked).
  - Created `.env.example`, `docker-compose.yml`, `README.md`, `scripts/dev.ps1`, and service placeholders (`services/arc-bot/`, `services/ai-services/`).
  - Authored `docs/ARCHITECTURE.md`, `docs/DATABASE_SCHEMA.md`, `docs/DESIGN_SYSTEM.md`, and `docs/ROADMAP.md`.
- **FastAPI Backend & Database Architecture (`apps/api`):**
  - Built FastAPI 0.115 application with structured logging, CORS, global error handling, and Swagger/ReDoc documentation (`/api/docs`).
  - Modeled all **21 PostgreSQL-compatible SQLAlchemy 2.0 tables**:
    - Identity & RBAC: `users`, `admin_audit_logs`, `api_service_tokens`
    - Owner CMS & Versioning: `brand_settings`, `navigation_items`, `media_assets`, `site_pages`, `page_sections`, `page_versions`
    - Drivers & AI Portraits: `driver_profiles`, `driver_simulator_profiles` (explicit `verified` vs `self_declared` vs `unavailable`), `driver_portrait_jobs` (preserves original upload, requires explicit driver approval)
    - Independent Directories: `partners`, `collaborators`, `sponsors` (3 separate tables)
    - Racing System: `racing_events`, `event_entries`, `race_results`, `championship_standings`
    - Content & Pit Stop: `news_articles`, `newsletter_subscribers` (explicit consent + unsubscribe token), `contact_enquiries`, `pit_stop_deals` (INR, retailer, source provenance, `last_checked_at`)
    - ARC & Automation Hooks: `webhook_endpoints`, `webhook_deliveries`
  - Generated and applied initial Alembic migration (`apps/api/alembic/versions/0d7c1842b220_initial_asrt_schema.py`).
  - Implemented structural-only CMS seed (`seed.py`) — **zero** fabricated drivers, team members, partners, sponsors, race results, or Pit Stop prices.
  - Implemented modular AI Driver Portrait provider abstraction (`portrait_provider.py`, safely `disabled` by default — zero silent paid APIs).
- **Next.js Frontend & Motorsport Design System (`apps/web`):**
  - Built Next.js 15 + React 19 + TypeScript + Tailwind CSS + Framer Motion + Three.js application.
  - Hydrates live CSS brand variables (`--asrt-bg`, `--asrt-surface`, `--asrt-accent`, etc.) from `/api/v1/public/home` so colors, copy, links, and section order are owner-manageable without editing code.
  - Implemented subtle Three.js **Telemetry Hero Horizon** (`TelemetryHeroCanvas.tsx`) with automatic `prefers-reduced-motion` static fallback and WebGL guard.
  - Built all **9 CMS-driven Homepage sections**: Cinematic Hero, ASRT Introduction + Join Discord CTA (no separate About page), Sim Shepherds interactive simulator selector (ACC / LMU / iRacing), Featured Drivers, Racing Highlights, ASRT Pit Stop preview, independent Partners & Sponsors + Collaborators strip, Latest News + working explicit-consent email subscription, Community Invitation, plus Navbar & Footer.
  - Created zero-404 route shells for all remaining platform pages (`/sim-shepherds`, `/drivers`, `/partners`, `/collaborators`, `/sponsors`, `/racing`, `/news`, `/pit-stop`, `/contact` with working enquiry form, `/admin`).

---

## 2. In-Progress Tasks

- **Homepage Visual Design Approval (Page 1 of Page-by-Page Process):**
  - Homepage visual preview artifact prepared and local servers running at `http://127.0.0.1:3000` (Web) and `http://127.0.0.1:8000` (API) for Owner review.
  - Awaiting Owner feedback or approval before locking the Homepage design and advancing to Page 2 (**Sim Shepherds**).

---

## 3. Pending Tasks

1. **Owner Approval & Revisions on Homepage Visual Design** (adjustments to layout, copy, colors, or motion based on review).
2. **Milestone 2 — Sim Shepherds & Drivers Portal:**
   - Dedicated visual design preview & approval for `/sim-shepherds` and `/drivers`.
   - Complete server-side Steam OpenID callback & Discord OAuth2 linking flows (pending user's Discord OAuth credentials / Steam Web API key if desired).
   - Modular AI Driver Portrait upload, preview, regeneration & explicit driver approval UI.
3. **Milestone 3 — Independent Directories:** Separate visual previews & full profile pages for **Partners**, **Collaborators**, and **Sponsors**.
4. **Milestone 4 — Racing System & Newsroom:** Full events/registration/standings/briefings UI and Newsroom article pages.
5. **Milestone 5 — ASRT Pit Stop & Get in Touch:** Category filtering, INR deal cards, authorised feed/manual management.
6. **Milestone 6 — Private Owner Admin Control Centre (`/admin`):** Full non-technical Visual Page Editor (drag-and-drop sections, live text/color/font/media editing, version rollback, draft/preview/scheduled publish, Media Library, RBAC, audit logs, backups).
7. **Milestone 7 — Independent ARC Discord Bot & Modular AI Services.**

---

## 4. Dependencies & Environment Notes

- **Installed Locally:** Python 3.12.10, Node.js v26.14.0, npm, Git 2.56.1.
- **Not Yet Installed Locally (Optional Until Production / Postgres Testing):**
  - Docker Desktop (for `docker compose up` with PostgreSQL 16 + Redis 7).
  - Local PostgreSQL 16 (currently using Alembic-verified SQLite dev fallback `apps/api/asrt_dev.db`).
- **External Credentials Not Yet Provided (Safely Unconfigured):**
  - Official ASRT Discord Invite URL & social media URLs (marked `Link Pending` until added via Owner Dashboard).
  - Official ASRT Logo, hero photography/video, and racing suit templates (clearly labelled as temporary replaceable assets).
  - `STEAM_WEB_API_KEY` (optional for basic OpenID ownership verification; needed for authorised Steam summary lookups).
  - `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` (needed when enabling Discord account linking).
  - `BOOTSTRAP_OWNER_EMAIL` / `BOOTSTRAP_OWNER_PASSWORD` (set in `.env` when activating Owner Dashboard login).
  - AI Driver Portrait provider choice (free/self-hosted vs explicitly approved paid API).

---

## 5. Known Limitations

- Local development currently runs on the zero-install SQLite fallback; switch `DATABASE_URL` in `.env` to PostgreSQL 16 once Docker or PostgreSQL is installed.
- Background task scheduling (scheduled publishing & webhook retries) is structured for Redis + ARQ in Docker; local minimal dev runs without Redis.
- Secondary pages (`/sim-shepherds`, `/drivers`, `/partners`, `/collaborators`, `/sponsors`, `/racing`, `/news`, `/pit-stop`, `/admin`) are intentionally honest milestone shells pending page-by-page visual design approval.
- Next.js `npm.ps1` wrapper is restricted by default Windows PowerShell execution policy; commands use `npm.cmd` cleanly without modifying system policies.

---

## 6. Testing Results (Verified Live)

| Check | Status | Details |
| :--- | :---: | :--- |
| Alembic Migration (`autogenerate` + `upgrade head`) | **PASS** | Created and applied all 21 tables (`0d7c1842b220_initial_asrt_schema.py`). |
| FastAPI `pytest` Suite (`tests/test_api.py`) | **PASS** | 6/6 tests passed: health check, zero fabricated homepage entities, no separate About nav item, admin RBAC 401 guard, explicit newsletter consent enforcement, contact enquiry submission, Steam OpenID URL generation. |
| Frontend TypeScript (`tsc --noEmit`) | **PASS** | 0 type errors. |
| Frontend Production Build (`next build`) | **PASS** | All 13 routes compiled cleanly (initial + post-polish rebuild). |
| Live Browser QA — Desktop (`1440x900`) | **PASS** | HTTP 200, `CMS LIVE` badge verified (FastAPI connected), 0 console errors, 0 failed API requests, Ecosystem dropdown verified independent Partners/Collaborators/Sponsors, Sim Shepherds ACC/LMU/iRacing tabs interactive, newsletter explicit consent guard verified without unintended POST. |
| Live Browser QA — Mobile (`390x844`) | **PASS** | 0 horizontal overflow across all sections, mobile drawer opens/closes cleanly. |
| Live Browser QA — `/contact` Enquiry Form | **PASS** | HTTP 200, 0 console errors, all 8 form fields & categories verified. |

---

## 7. Next Recommended Action

1. Review the **Homepage Visual Design Preview** (both the visual preview artifact and live at `http://127.0.0.1:3000`).
2. Share any requested design, layout, copy, or visual adjustments for the Homepage — or approve the Homepage design.
3. Once approved, we will proceed to **Page 2: Sim Shepherds** visual design preview and implementation (alongside the Drivers Portal & Owner Control Centre progression).
