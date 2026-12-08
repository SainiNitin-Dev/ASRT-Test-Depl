# ASRT Platform — Project Status

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Current Milestone:** Master Platform Completion — All Public Destinations, Distinct **ASRT.co PIT SHOP** Marketplace, Discord OAuth/Add-Friend/Chat & Server-Membership Gate, Dual-Sender Email System, Full 25-Module Owner Admin Control Centre & Concurrency Load Benchmark (Verified Locally; Oracle Deployment Postponed Until Owner Approval)  
**Next Milestone:** Awaiting Owner hands-on local testing (with real Steam account) and explicit approval.

---

## 1. Completed & Verified Work

### Milestone 1 & 1.5 (Preserved Intact)
- Monorepo established at `E:\ASRT-Platform` with clean Git history on `main`.
- Hardened FastAPI backend + Next.js 15 + React 19 + TypeScript + Tailwind CSS + Framer Motion + Three.js motorsport design system.
- Production security hardening: fail-fast PostgreSQL/JWT/CORS startup guards, rate limiting, security headers, 1 MB/10 MB payload caps, magic-byte uploads, RBAC + `admin_audit_logs`, ARC scoped service tokens + HMAC webhooks, hardened Docker/Caddy/backup stack, **`0` npm production vulnerabilities**.

### Page 01 — Complete Homepage (Preserved Intact)
- All 9 CMS-driven sections, sticky Navbar with `Partners` dropdown, multi-mode Hero, `/privacy` & `/terms`, Desktop/Tablet/Mobile QA passing (`docs/PAGES/HOMEPAGE_STATUS.md`).

### Steam OpenID 2.0, 5-Step Onboarding & 13-Module Driver Portal (Preserved Intact)
- Official passwordless Steam OpenID 2.0 login/callback with CSRF state & server-side `check_authentication`, official Steam Web API profile importer, `HttpOnly` cookie sessions, 5-step onboarding wizard (`/drivers/onboarding`), 13-module Driver Portal (`/drivers/portal`), and Admin Driver/Team review APIs (`docs/PAGES/DRIVER_PORTAL_STATUS.md`).

### Driver Network, Multi-Simulator Reflection, Native Social System, ASRT Pit Stop & Owner Admin UI (Latest)
- **Schema expanded to 42 tables** via Alembic migration `51d33c2e83d5_driver_network_social_and_marketplace.py` applied cleanly to `apps/api/asrt_dev.db`.
- **Authorised Multi-Simulator Reflection:** Targeted Steam Web API `GetOwnedGames` sync across ACC (`805550`), AC (`244210`), LMU (`2399420`), and Steam iRacing (`266410`); **No Hesi** strictly tagged under original Assetto Corsa (`ac`); honest `private_or_unavailable` (`None`, never `0` hours); honest iRacing OAuth2 paused adapter; staggered worker sync & 5-minute manual sync cooldown.
- **Simulator Directories & Public Profile:** Live deduplicated directory counts on `/drivers`, full public profile at `/drivers/[slug]` separating ASRT membership/events from simulator hours, with live Add Friend / Message / Block / Report / Discord copy actions.
- **Website-Native Friends & Private Messaging:** Complete friend request workflow, blocks, abuse reports, 1-to-1 private chat with strict participant isolation (`403` for 3rd parties), HTML sanitization, message deletion scrubbing, lightweight WebSocket (`/api/v1/social/ws`) + REST fallback, and audited single-reported-message admin inspection.
- **ASRT Pit Stop Comparison Marketplace (`/pit-stop`, `/pit-stop/[slug]`):** Conservative canonical matching engine (never merges bundles with standalone items or different wheelbases/pedals), JSON/CSV/XML/API/manual feed adapters, dry-run preview, `ProductMatchingReview` queue, Indian retailer prospects strictly labelled `prospect`, central click redirect (`/api/v1/public/pit-stop/go/{offer_id}`), Fernet-encrypted credentials, and separated views/clicks/conversions/confirmed sales/commission analytics.
- **Owner Admin Control Centre (`/admin`):** Full 7-tab non-technical UI managing Overview & Audit Logs, Drivers & Sim Sync, Social Moderation, Pit Stop Retailers & Feeds, Matching & Offers, Affiliate Analytics & Commissions, and Homepage CMS.
- **Verification:** **24/24 backend `pytest` tests passing**, **`0` npm vulnerabilities**, **`tsc --noEmit` + `next build` (17/17 routes) clean**, and **live Desktop (`1440×900`) & Mobile (`390×844`) browser E2E QA passing** (`docs/REPORTS/NETWORK_SOCIAL_MARKETPLACE_REPORT.md`).

---

## 2. Local Preview Services (Running)
- **FastAPI Backend:** `http://127.0.0.1:8000` (`/api/v1/health`, `/api/docs`)
- **Next.js Website:** `http://127.0.0.1:3000` (`/`, `/drivers`, `/drivers/portal`, `/pit-stop`, `/admin`)

---

## 3. Postponed Until Local Approval
- **Oracle Cloud Always Free Deployment:** Intentionally paused by Owner until the complete local platform is reviewed and approved.

---

## 4. Exact Monthly Mandatory Cost
- **\$0.00 / month** (zero paid APIs, subscriptions, or hosting introduced).
