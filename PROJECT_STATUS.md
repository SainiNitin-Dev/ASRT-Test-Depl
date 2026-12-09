# ASRT.co Driver Network — Project Status

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Current Milestone:** Final Professional Polish, Editorial Typography, Official ASRT Motorsport Crest & Favicon, Bespoke Hero (GT3 Car + Racing Driver), Distinct Destination & Sim Racing Titles Imagery (10 Unique Assets), LMU-Inspired Image Hover Illumination, Live Official Discord Community Counts (`ASRT.co`), Sim Shepherds Discord Roster Sync, Redesigned Floating Access Preview Pill, and Multi-Viewport Live Visual QA (Oracle Deployment Strictly Postponed)  
**Next Milestone:** Owner visual review at `http://127.0.0.1:3000`, followed by Owner feedback/approval and optional credential setup (`STEAM_WEB_API_KEY`, Discord Bot/Guild/Role IDs) before any public deployment.

---

## 1. Completed & Verified Locally
- **Official ASRT Motorsport Crest & Favicon (`AsrtBrandMark.tsx`, `app/icon.svg`):** Chamfered geometric shield emblem + wordmark across Header, Mobile Drawer, Footer, and browser tab favicon, paired with a unified editorial typography scale (`.asrt-eyebrow`, `.asrt-display-hero`, `.asrt-display-section`, `.asrt-lead`).
- **Hero & Distinct Per-Page Motorsport Imagery (10 Bespoke Assets):** Matte-black GT3 race car with racing driver standing beside it (`asrt-hero-driver-gt3.jpg`) behind `ONE TEAM, ONE TERRITORY` + `Engineered for the grid. Built for the racers.`, plus unique imagery for Drivers, Sim Shepherds, Racing & Events, ASRT.co Pit Shop, and all 4 **Sim Racing Titles** (`ACC`, `LMU`, `iRacing`, `AC`), enhanced with subtle LMU-inspired hover illumination and reduced-motion-safe parallax.
- **Live Official Discord Counts & Sim Shepherds Roster Sync:** `GET /api/v1/integrations/discord/community-stats` returns real live ASRT.co Discord server totals (`Total Members` & `Online Now`) via official Discord APIs with zero invented fallback numbers; audited `POST /api/v1/integrations/admin/discord/sync-sim-shepherds` + Admin sync button ready for live use once Owner adds Bot Token, Guild ID, and `sim_shepherd` Role ID.
- **Navigation, Copy & Floating Preview Switcher:** Renamed `"Racing"` → **`"Racing & Events"`**, removed `"Original AC"` / `"Original Assetto Corsa"` and `"International Sim Racing Network"`, replaced the full-width top preview bar with a compact **floating bottom-right glass pill** (`Public Visitor`, `Steam Registered`, `Verified Member`, `Owner / Admin` + `Open Admin Center`).
- **Tests:** **36/36 `pytest` passing**, **`0` npm production vulnerabilities**, **`0` TypeScript errors**, **`28/28` Next.js routes**, **0 console/hydration/network errors**, and **0px overflow** across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) (`docs/REPORTS/MASTER_PLATFORM_FINAL_REPORT.md`).

---

## 2. Running Local Preview Services (Oracle Untouched)
- **Website:** `http://127.0.0.1:3000`
- **FastAPI Backend:** `http://127.0.0.1:8000/api/v1/health`
- **Exact Monthly Mandatory Cost:** **\$0.00 / month**
