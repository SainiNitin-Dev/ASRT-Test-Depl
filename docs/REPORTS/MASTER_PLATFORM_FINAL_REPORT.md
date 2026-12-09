# ASRT — Final Visual Rework Acceptance Report

**Date:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Git Branch:** `main` (Prior baseline: `d6d0090`; Visual Rework committed cleanly on `main`)  
**Environment:** Local Windows Full-Stack Preview (`http://127.0.0.1:3000` Next.js 15 production build, `http://127.0.0.1:8000` FastAPI + SQLite local dev DB `apps/api/asrt_dev.db`).  
**Deployment Status:** **Local-only.** Oracle Cloud remains untouched; mandatory monthly cost remains **\$0.00 / month**.

---

## 1. Honest Stage-by-Stage Visual Rework Status

| Stage / Requirement | Status | Exact Implementation & Honest Notes |
| :--- | :---: | :--- |
| **1. New Original ASRT Brand Identity & Favicon** | **COMPLETE & LIVE** | Evaluated 3 original Swiss/endurance-motorsport vector concepts (`Concept A`, `Concept B`, `Concept C`). Removed previous generated crest and unsuccessful JPEG logo completely. Implemented **Refined Concept A**: standalone 16° architectural **Split-Apex `A` Monogram** (`#F5F6F8` + single disciplined `#E10600` crimson apex kerb, zero shields, zero wings, zero speed lines, zero gradients, zero `"Driver Network"` subtitle, zero `.co` duplication) paired with a custom-drawn geometric vector `ASRT` wordmark (`AsrtBrandMark.tsx`, dark & light variants) + matching crisp `app/icon.svg` favicon. Retained **`ONE TEAM, ONE TERRITORY`** / **`Engineered for the grid. Built for the racers.`** |
| **2. Homepage Hero (Ferrari 296 GT3 + Closed-Helmet Driver, ASRT Livery)** | **BLOCKED BY IMAGE-GENERATOR QUOTA** | Removed the previous unhelmeted visible-face render (`asrt-hero-driver-gt3.jpg`) so zero visible human faces remain. Set clean zero-face night GT3 photography (`asrt-hero-gt3.jpg`) as interim background. Generating the bespoke Ferrari 296 GT3 with fictional ASRT livery + closed-helmet driver failed with `HTTP 429 RESOURCE_EXHAUSTED` (*image-generation model quota exhausted; resets in ~3h 36m*). Ready to generate and hot-swap immediately after quota reset. |
| **3. Drivers Page — Exact 5-Driver Closed-Helmet V-Formation** | **BLOCKED BY IMAGE-GENERATOR QUOTA** | Removed previous 2-unhelmeted-faces image (`asrt-drivers-network.jpg`). Currently displays verified real CC BY-SA 4.0 multi-rig sim-racing photography (`asrt-network-esports.jpg`, zero visible faces) as a clean interim header. Generating the exact 5-driver closed-helmet V-formation (`Driver 1, 2 | Driver 3 center forward | Driver 4, 5`) requires `image-generator` once the ~3h 36m quota resets. |
| **4. Sim Shepherds Competitive Team Visual** | **PARTIAL (QUOTA-PENDING UPGRADE)** | Preserved clean zero-face night endurance garage visual (`asrt-sim-shepherds.jpg`) with zero fake WEC/team branding and zero visible faces. Upgrading to include live race engineering screens, pit equipment, and helmeted crew is queued alongside Stages 2 & 3 once `image-generator` quota resets. |
| **5. Racing & Events Preservation & Polish** | **COMPLETE & LIVE** | Preserved the approved Racing & Events visual direction (`asrt-racing-grid.jpg`), clean typography, filter tabs, and honest zero-fabrication empty state. |
| **6. ASRT.co Pit Shop — Real Sim-Racing Hardware** | **COMPLETE & LIVE** | Replaced artificial AI hardware image (`asrt-pitshop-rig.jpg`) with verified **100% real CC BY-SA 4.0** sim-racing wheel macro photography (`pitshop-hardware-real.jpg`). Rebuilt the empty catalog state into an authentic 8-category real-equipment architecture (Direct-Drive Wheelbases, GT & Formula Wheels, Load-Cell & Hydraulic Pedals, Aluminium Profile Rigs, Racing Bucket Seats, Shifters & Handbrakes, Triples & Ultrawide Displays, Telemetry & Accessories) with zero invented products, models, prices, or brands. |
| **7. Official Simulator Titles Artwork & Official Logos (ACC, LMU, iRacing, AC)** | **COMPLETE & LIVE** | Replaced all 4 AI-generated discipline substitutes with genuine official 1920×1080 publisher screenshots from Steam Store CDN and official transparent developer logos from `assettocorsa.gg`, `lemansultimate.com`, and Steam CDN (`iracing-logo.png` trimmed of 220px dead top alpha padding so all 4 logos align at matching optical height). Transparently attributed to Kunos Simulazioni, Studio 397 / Motorsport Games, and iRacing.com. |
| **8. Homepage 5-Destination Bento, Typography & LMU-Inspired Motion** | **COMPLETE & LIVE** | Reworked **Explore ASRT** into a 5-destination editorial bento grid (**Drivers**, **ASRT Network**, **Sim Shepherds**, **Racing & Events**, **ASRT.co Pit Shop** — automatically hiding Pit Shop when Owner disables public visibility) where all 5 tiles have distinct non-duplicated visuals. Refined `.asrt-media-img` brightness (`0.90` → `1.09`), `1.048×` depth zoom, golden border hover highlight, and preserved reduced-motion safety. |

---

## 2. Complete Image Provenance, Licensing & Usage Inventory

### A. Official Publisher Game Media (Nominative / Editorial Identification — Copyright Belongs to Publishers)
| Local Asset | Source URL | Copyright Holder | Intended Use & Note |
| :--- | :--- | :--- | :--- |
| `apps/web/public/images/sims/acc-screenshot.jpg` | Steam Store Official CDN (`AppID 805550`, `ss_6f21e352...1920x1080.jpg`) | Kunos Simulazioni / 505 Games | ACC card in Homepage Sim Racing Titles. Publisher copyright applies; verify press/editorial permission prior to commercial launch. |
| `apps/web/public/images/sims/acc-logo.svg` | `https://assettocorsa.gg/wp-content/uploads/ACC-logo.svg` | Kunos Simulazioni | Official ACC logo overlay on ACC simulator card. |
| `apps/web/public/images/asrt-drivers-pack.jpg` | Steam Store Official CDN (`AppID 805550`, `ss_b6f40ede...1920x1080.jpg`) | Kunos Simulazioni / 505 Games | Homepage Destination `01 · Drivers` interim visual (until 5-driver closed-helmet V-formation renders after quota reset). |
| `apps/web/public/images/sims/lmu-screenshot.jpg` | Steam Store Official CDN (`AppID 2399420`, `ss_7cc5ec08...1920x1080.jpg`) | Studio 397 / Motorsport Games | LMU card in Homepage Sim Racing Titles. Publisher copyright applies. |
| `apps/web/public/images/sims/lmu-logo.svg` | `https://lemansultimate.com/wp-content/uploads/2024/02/LeMans-Logo.svg` | Studio 397 / Motorsport Games | Official LMU vector logo overlay on LMU simulator card. |
| `apps/web/public/images/sims/iracing-screenshot.jpg` | Steam Store Official CDN (`AppID 266410`, `ss_9c899ec7...1920x1080.jpg`) | iRacing.com Motorsport Simulations | iRacing card in Homepage Sim Racing Titles. Publisher copyright applies. |
| `apps/web/public/images/sims/iracing-logo.png` | Steam Store Official CDN (`AppID 266410`, `logo.png`, trimmed dead transparent padding only) | iRacing.com Motorsport Simulations | Official iRacing transparent logo overlay on iRacing simulator card. |
| `apps/web/public/images/sims/ac-screenshot.jpg` | Steam Store Official CDN (`AppID 244210`, `ss_13196360...1920x1080.jpg`) | Kunos Simulazioni | AC card in Homepage Sim Racing Titles. Publisher copyright applies. |
| `apps/web/public/images/sims/ac-logo.svg` | `https://assettocorsa.gg/wp-content/uploads/AC-logo-b.svg` | Kunos Simulazioni | Official AC vector logo overlay on AC simulator card. |

### B. Genuine Real-World Creative Commons Photography (Wikimedia Commons)
| Local Asset | Original File & Photographer | License | Intended Use |
| :--- | :--- | :--- | :--- |
| `apps/web/public/images/pitshop-hardware-real.jpg` | `File:Thrustmaster TX Racing Wheel Leather edition - closeup2.jpg` (Wikimedia Commons) | **CC BY-SA 4.0** | Real brushed anodized metal & stitched leather sim-racing wheel macro for `/pit-shop` hero & Homepage `05 · ASRT.co Pit Shop` destination card. |
| `apps/web/public/images/asrt-network-esports.jpg` | `File:DTM esports, EMS 2024, Essen (P1031995).jpg` by Matti Blume (Wikimedia Commons) | **CC BY-SA 4.0** | Real multi-rig esports sim-racing arena (backs turned, zero visible faces) for Homepage `02 · ASRT Network` & interim `/drivers` hero banner. |

### C. Original ASRT Vector & Generated Assets
| Local Asset | Type | Intended Use |
| :--- | :--- | :--- |
| `apps/web/src/components/ui/AsrtBrandMark.tsx` & `apps/web/src/app/icon.svg` | Original hand-crafted architectural SVG vector | Authoritative ASRT brand logo & favicon across Header, Mobile Drawer, Footer, Sign-In screens, Admin Center, and browser tab. |
| `apps/web/public/images/asrt-hero-gt3.jpg` | Original AI-generated artwork (prior session) | Clean zero-face night GT3 interim hero background until bespoke Ferrari 296 GT3 + closed-helmet driver renders after `image-generator` quota reset. |
| `apps/web/public/images/asrt-sim-shepherds.jpg` | Original AI-generated artwork (prior session) | Clean zero-face night GT3 garage interim visual until upgraded engineering-screens & helmeted-crew visual renders after quota reset. |
| `apps/web/public/images/asrt-racing-grid.jpg` | Original AI-generated artwork (prior session) | Approved wet endurance starting grid for `/racing` & Homepage `04 · Racing & Events` (explicitly approved for preservation by Owner). |

*(Removed obsolete/rejected assets: `asrt-logo.png`, `asrt-logo-source.jpg`, `icon.png`, `asrt-hero-driver-gt3.jpg`, `asrt-drivers-network.jpg`, `asrt-pitshop-rig.jpg`, `asrt-sim-acc.jpg`, `asrt-sim-lmu.jpg`, `asrt-sim-iracing.jpg`, `asrt-sim-ac.jpg`.)*

---

## 3. Automated Tests & Multi-Viewport Live Verification Results

- **Backend `pytest` Suite (`apps/api`):** **36 / 36 PASSED** in `12.41s` (`0` failed, `0` skipped, `0` weakened).
- **Frontend Static & Production Build (`apps/web`):**
  - `npx tsc --noEmit`: **0 errors**
  - `npm audit --omit=dev`: **0 vulnerabilities**
  - `npm run build`: **PASS — 28 / 28 routes built** (including `/icon.svg`, `/` First Load JS `169 kB`).
- **Live Browser Verification (`http://127.0.0.1:3000`):**
  - **Console / Hydration Errors:** `0`
  - **Failed Network Requests (`>=400`):** `0`
  - **Horizontal Overflow:** `0px` across **Desktop (`1440×900`)**, **Tablet (`768×1024`)**, and **Mobile (`390×844`)**
  - **All 14 live media assets** verified HTTP `200` with positive natural dimensions and visually inspected pixel-by-pixel (catching and fixing `iracing-logo.png` transparent top padding from `640×360` to crisp `634×118`).

---

## 4. Outstanding Limitations (Honest Disclosure)

1. **Three Custom Bespoke Renders Blocked by `image-generator` Quota (`HTTP 429 RESOURCE_EXHAUSTED`, ~3h 36m reset):**
   - Homepage Hero: Ferrari 296 GT3 (fictional ASRT livery) + standing closed-helmet racing driver (no visible face).
   - Drivers Page: Exact 5-driver closed-helmet V-formation (`2 left | 1 center forward | 2 right`, no visible faces).
   - Sim Shepherds Page: Upgraded endurance engineering garage with race car, telemetry screens, pit equipment, and closed-helmet crew.
   - *Once quota resets, all 3 images can be generated, inspected, and dropped straight into `apps/web/public/images/` with zero structural rework.*
2. **External Credentials & Retailer Feeds Still Pending Owner Input:**
   - Live Discord Bot Guild & Sim Shepherds Role Sync (`DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `sim_shepherd` Role ID) — live public Discord server counts (`38` total / `6–7` online) already work today.
   - Steam Game-Library Playtime Sync (`STEAM_WEB_API_KEY`).
   - Approved Indian retailer affiliate feeds for ASRT.co Pit Shop (zero fabricated offers).
   - Official publisher media permission check for commercial launch of Steam screenshots/logos.
3. **Deployment:** Oracle Cloud remains untouched (**\$0.00 / month**).
