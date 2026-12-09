# ASRT.co Driver Network — Final Polish, Typography, Brand Identity, Imagery, Live Discord & Motion Verification Report

**Date:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Git Branch:** `main` (Prior baseline: `d2c9811`; Final Professional Polish, Brand Crest, Hero Driver+GT3 Visual, Sim Racing Titles, Live Official Discord Counts, Sim Shepherds Sync & Floating Access Preview Switcher committed cleanly on `main`)  
**Environment:** Local Windows Full-Stack Preview (`http://127.0.0.1:3000` Next.js 15 production build, `http://127.0.0.1:8000` FastAPI + SQLite local dev DB `apps/api/asrt_dev.db`).  
**Deployment Status:** **Local-only.** Oracle Cloud remains untouched until explicit Owner approval.

---

## 1. Finishing Pass Audit & Verification Matrix

| Area | What Was Delivered & Verified | Truthful Status |
| :--- | :--- | :---: |
| **Typography & Layout (`globals.css`, all pages)** | Established a consistent motorsport editorial scale (`.asrt-eyebrow`, `.asrt-display-hero`, `.asrt-display-section`, `.asrt-lead`), clean line heights, balanced paragraph widths, and consistent spacing across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) with **`0px` horizontal overflow**. | **PASS** |
| **Official ASRT Brand Crest & Favicon (`AsrtBrandMark.tsx`, `app/icon.svg`)** | Replaced styled-text placeholder with a custom chamfered geometric motorsport shield crest + twin-apex chevron + metallic gold crossbar (`dark` and `light` variants) wired across Header, Mobile Drawer, Footer, and browser Favicon (`/icon.svg`, `200 OK`). | **PASS** |
| **Homepage Hero — GT3 Car + Racing Driver (`HeroSection.tsx`, `asrt-hero-driver-gt3.jpg`)** | Retained **`ONE TEAM, ONE TERRITORY`** + **`Engineered for the grid. Built for the racers.`** over bespoke watermark-free motorsport photography featuring BOTH a matte-black GT3 race car AND a racing driver visibly standing beside it holding a helmet, with controlled scroll-linked depth parallax (`useScroll`/`useTransform`, reduced-motion safe). | **PASS** |
| **Distinct Destination & Sim Racing Titles Imagery (10 Unique Assets)** | Added unique bespoke imagery per destination — **Hero** (`asrt-hero-driver-gt3.jpg`), **Drivers** (`asrt-drivers-network.jpg`), **Sim Shepherds** (`asrt-sim-shepherds.jpg`), **Racing & Events** (`asrt-racing-grid.jpg`), **ASRT.co Pit Shop** (`asrt-pitshop-rig.jpg`), plus dedicated **"Sim Racing Titles"** homepage section with 4 distinct visuals (**ACC** `asrt-sim-acc.jpg`, **LMU** `asrt-sim-lmu.jpg`, **iRacing** `asrt-sim-iracing.jpg`, **AC** `asrt-sim-ac.jpg`). Transparently labelled as original ASRT editorial artwork (never falsely claimed as official publisher game art). | **PASS** |
| **LMU-Inspired Image Illumination & Motion (`globals.css`, `HomePageRenderer.tsx`)** | Added `.asrt-media-card` / `.asrt-media-img` subtle hover illumination (brightness/contrast lift + `1.045×` scale depth) and refined section transitions while preserving existing Framer Motion navigation/tab animations and respecting `prefers-reduced-motion`. | **PASS** |
| **Copy Polish & Navigation Naming (`Navbar.tsx`, `Footer.tsx`, `RacingHubClient.tsx`, `SimShepherdsClient.tsx`, `seed.py`)** | Renamed **"Racing"** → **"Racing & Events"** across Header, Drawer, Footer, and Racing page. Removed **"Original AC"** / **"Original Assetto Corsa"** and unexplained **"International Sim Racing Network"** across all public UI and backend seed/sync metadata (`0` public occurrences). Confirmed zero Three-Dot menu, zero Twitter/X, zero TikTok. | **PASS** |
| **Live Real Discord Community Counts (`discord_bot.py`, `integrations.py`, `HeroSection.tsx`)** | Built `GET /api/v1/integrations/discord/community-stats` (5-min cache; prefers Bot Guild API `/guilds/{id}?with_counts=true`, falls back to official Discord Invite API `/invites/{code}?with_counts=true`, fails honestly as `available: false` when unreachable). **Live verification against official `https://discord.gg/PqNvPMYnZ` (`ASRT.co`) returned live server counts (`Discord Members: 38`, `Online Now: 5–7`)** with zero fabricated numbers and zero bot-token exposure. | **PASS** |
| **Sim Shepherds Discord Roster Sync (`discord_bot.py`, `integrations.py`, `DiscordIntegrationPanel.tsx`)** | Added audited `POST /api/v1/integrations/admin/discord/sync-sim-shepherds` + **"Sync Sim Shepherds Roster"** control in `/admin` (`Staff, ARC & Health`). Verified via automated test with mocked Discord Guild Members API (grants/revokes `SimShepherd` strictly by configured `sim_shepherd` role ID, fails closed when unconfigured). **Live production guild sync awaits Owner `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, and `sim_shepherd` Role Snowflake ID.** | **PASS** (Code & Mocked Test) / **BLOCKED** (Live Bot Sync awaits Owner credentials) |
| **Redesigned Floating Access Preview Switcher (`OwnerPreviewContext.tsx`, `Navbar.tsx`)** | Replaced the full-width top horizontal preview bar with an unobtrusive **floating bottom-right glass pill** (`Previewing: ...` + `Exit Preview`, verified at `x=1086, y=838, 319×42px` on `1440×900`) and a clean 4-mode Header dropdown (`Public Visitor`, `Steam Registered`, `Verified Member`, `Owner / Admin`) + **`Open Admin Center`** link. Hidden completely for non-owners; backend authorization remains strictly enforced. | **PASS** |
| **Hero Visual Studio & Partner Brand Wall (`HomepageBannerManager.tsx`, `AdminExtendedModules.tsx`)** | Preserved full Desktop + Mobile Hero upload, crop/focal-point, overlay, Draft/Publish/Unpublish/Rollback studio (default updated to `asrt-hero-driver-gt3.jpg`) and Partners/Collaborators/Sponsors logo upload & public Brand Logo Wall. | **PASS** |

---

## 2. Automated Tests, Static Checks & Live Browser Verification

- **Backend `pytest` Suite (`apps/api`):** **36 / 36 PASSED** in `10.95s` (`0` failed, `0` skipped, `0` weakened) — including new `test_discord_community_stats_and_sim_shepherds_sync`.
- **Frontend TypeScript Check (`npx tsc --noEmit`):** **0 errors**.
- **Frontend Production Security Audit (`npm audit --omit=dev`):** **0 vulnerabilities**.
- **Frontend Production Build (`npm run build`):** **PASS — 28 / 28 routes compiled cleanly** (including `/icon.svg`, `/` First Load JS `168 kB`).
- **Live Multi-Viewport Visual & Functional Browser Audit (`http://127.0.0.1:3000`):**
  - **Console / React Hydration Errors:** `0`
  - **Failed Network Requests (`>=400`):** `0`
  - **Horizontal Overflow:** `0px` across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`)
  - **All 10 bespoke images** verified HTTP `200` and visually inspected in captured desktop & mobile screenshots.
  - **Copy regression caught & fixed during browser audit:** Removed final `"Original Assetto Corsa"` occurrence from `SimShepherdsClient.tsx`, `seed.py`, and `sim_sync.py`, rebuilt production Next.js, and re-verified `36/36` pytest + `0` TS errors + clean build.

---

## 3. External Items Honestly Pending Owner Credentials / Approval

1. **Live Discord Bot Guild Sync & Sim Shepherds Role Sync:** Requires Owner-supplied `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, OAuth Client ID/Secret, and `sim_shepherd` Role Snowflake ID (see `docs/DISCORD_INTEGRATION_SETUP.md`). Official public Discord Invite API live server counts (`total_members` / `online_members`) already work today.
2. **Real-Account Steam OpenID & Steam Library Playtime Sync:** Server-side Steam OpenID 2.0 is active; full game-library playtime sync requires a free Owner `STEAM_WEB_API_KEY` in `.env` and a real Steam sign-in test.
3. **ASRT.co Pit Shop Indian Retailer Feeds:** Awaiting signed affiliate agreements / approved retailer product feeds (zero fabricated products or prices).
4. **Production Deployment & Load Testing:** Oracle Cloud Always Free (2 OCPU / 12 GB RAM) deployment, live HTTPS, real smartphone testing, and PostgreSQL 16 + Redis 7 load benchmarking remain intentionally postponed until Owner sign-off.
5. **Exact Monthly Mandatory Cost:** **\$0.00 / month**.
