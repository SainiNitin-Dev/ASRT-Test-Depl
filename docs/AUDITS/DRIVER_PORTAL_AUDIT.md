# ASRT Platform — Driver Portal & Steam Authentication Audit

**Audit Date:** 2026-12-09  
**Scope:** Existing `E:\ASRT-Platform` homepage, navigation, `/drivers` route, backend auth routes, database models, schemas, security layer, and tests.  
**Rule:** Functionality is classified strictly by verified working code and tests — never by the mere existence of a database table or placeholder button.

---

## 1. Strict Capability Matrix

| Capability | Classification | Exact Observed Evidence in Repository |
| :--- | :--- | :--- |
| **Database Models (`DriverProfile`, `DriverSimulatorProfile`, `DriverPortraitJob`, `EventEntry`, `RaceResult`, `User`, `AdminAuditLog`)** | **Fully implemented and tested (Schema/Migration)** | Present in `apps/api/app/models/drivers.py`, `users.py`, `racing.py`; migrated across `0d7c1842b220` + `37862f986a7d` and verified in `pytest` (19/19). |
| **Public Driver Listing & Privacy Filtering (`GET /api/v1/public/home`, `GET /api/v1/public/drivers`, `GET /api/v1/public/sim-shepherds`)** | **Fully implemented and tested** | Enforces `is_public=True`, `show_country_publicly`, `featured_order`, approved image URLs only, multi-simulator filtering, and excludes `real_name` & `steam_id_64`. Tested in `test_homepage_cms.py`. |
| **Owner Email/Password Login & RBAC (`POST /api/v1/auth/owner/login`, `require_roles`)** | **Fully implemented and tested** | `bcrypt` password verification, JWT issuance, RBAC 401/403 guards, rate limiting (`429`), and `admin_audit_logs`. Tested in `test_security_and_recovery.py`. |
| **Auth Capabilities Introspection (`GET /api/v1/auth/capabilities`)** | **Fully implemented and tested** | Transparently reports configured Steam OpenID / Steam Web API / Discord OAuth / AI portrait provider status without fabricating capabilities. |
| **Steam OpenID Login Redirect URL Generator (`GET /api/v1/auth/steam/login-url`)** | **Partially implemented** | Only builds an unsigned `steamcommunity.com/openid/login` URL string. Missing: signed CSRF/state cookie protection, direct browser redirect route, server-side `check_authentication` callback validation, duplicate-account prevention, automatic `User` + `DriverProfile` creation/login, and session cookie issuance. |
| **Steam Web API Public Profile Import (`ISteamUser/GetPlayerSummaries/v2`)** | **Completely missing** | No server-side HTTP call to Steam Web API; no `steam_display_name`, `steam_avatar_url`, `steam_profile_imported_at`, or provenance metadata fields stored on `DriverProfile`. |
| **Secure Driver Browser Sessions (`HttpOnly` Cookie, `/auth/me`, `/auth/logout`, CSRF Guard)** | **Completely missing** | `app/core/security.py` currently reads only `Authorization: Bearer` headers; no `HttpOnly` cookie session, no `/api/v1/auth/me`, no `/api/v1/auth/logout`. |
| **Driver Onboarding Wizard (Save Progress & Resume Later)** | **Completely missing** | Missing onboarding fields on `DriverProfile` (`onboarding_status`, `onboarding_step`, `experience_level`, `preferred_classes_json`, `social_links_json`, `achievements_json`, `profile_display_consent`, `stats_display_consent`, `show_real_name_publicly`, `approval_status`) and no API or UI wizard exists. |
| **Driver Portal Backend & UI (Dashboard, Profile Editor, Connected Accounts, Simulators, Stats/Achievements, Team Requests, Event Registration, Race Results, Notifications, Privacy, Account Security, Visibility, Data Export & Account Deletion)** | **Completely missing** | No `/api/v1/driver/*` endpoints exist; missing `team_membership_requests` and `driver_notifications` tables; no Driver Portal frontend components exist. |
| **Frontend `/drivers` Page (`apps/web/src/app/drivers/page.tsx`)** | **Placeholder only** | Currently renders `MilestonePageShell` informational card. Navbar `Driver Sign In` (`/drivers#steam-login`) and Homepage `Sign In With Steam` / `View All Drivers` link here, with no `#steam-login` anchor, no Steam Sign-In button, no driver directory search UI, and no Driver Portal. |
| **Admin Driver & Team Application Review APIs** | **Completely missing** | RBAC + `AdminAuditLog` infrastructure is reusable, but admin routes to list driver profiles/applications, approve/reject profiles, approve/reject Sim Shepherds team requests, toggle publication/featured status, and query audit logs do not exist yet. |

---

## 2. Reusable Existing Foundation (Preserved Untouched)

1. `apps/api/app/models/drivers.py` (`DriverProfile`, `DriverSimulatorProfile`, `DriverPortraitJob`) — extend cleanly via additive Alembic migration rather than replacing.
2. `apps/api/app/models/racing.py` (`RacingEvent`, `EventEntry`, `RaceResult`) — directly reusable for Driver Portal event discovery, registration, and race results history.
3. `apps/api/app/core/security.py` — extend `get_current_user` to accept BOTH `HttpOnly` session cookie (`asrt_session`) and `Authorization: Bearer` header cleanly.
4. `apps/api/app/core/middleware.py` — security headers, rate limiting, and size limits already protect auth and API routes.
5. `apps/api/app/core/uploads.py` — MIME + magic-byte validation ready for driver profile image uploads.
6. `apps/web/src/components/layout/Navbar.tsx`, `Footer.tsx`, and Homepage sections — preserve intact; enhance Navbar to show signed-in driver status when a session is active while keeping the Homepage design untouched.

---

## 3. Implementation Sequence (Local-First Milestones, Zero Oracle Changes)

1. **Milestone A — Schema Migration & Real Steam OpenID + Steam Profile Import:**
   - Additive Alembic migration adding onboarding, provenance, approval, privacy, `team_membership_requests`, and `driver_notifications` tables/columns (preserving `asrt_dev.db`).
   - Full server-side Steam OpenID 2.0 (`GET /api/v1/auth/steam/login`, `GET /api/v1/auth/steam/callback` with signed CSRF `state` cookie, `openid.mode=check_authentication` verification, automatic account creation/recognition, duplicate SteamID prevention, graceful cancel/error redirects).
   - Server-side official Steam Web API profile importer (`ISteamUser/GetPlayerSummaries/v2` when `STEAM_WEB_API_KEY` is set; clean honest fallback storing verified `steam_id_64` + `steam_profile_url` when no key is set).
   - Secure `HttpOnly` cookie sessions + `GET /api/v1/auth/me` + `POST /api/v1/auth/logout` + `GET /api/v1/auth/sessions` security overview.
2. **Milestone B — Driver Onboarding, Full Driver Portal APIs & Admin Review APIs:**
   - `/api/v1/driver/*` endpoints covering all 13 portal modules: dashboard summary, onboarding save/complete, editable profile, connected accounts (Steam verified status + Discord link status/unlink), simulator CRUD (ACC, LMU, iRacing + custom simulators), achievements/stats, Sim Shepherds team membership requests, event discovery & live registration/withdrawal, race history, notifications (read/mark-read), privacy & consent controls, JSON data export download, and confirmed account deletion/deactivation.
   - `/api/v1/admin/drivers/*` endpoints for reviewing driver applications, approving/rejecting profiles, reviewing team membership requests, managing visibility/featured ordering, and reading audit logs.
   - Clearly labelled local test-scenario helper (STRICTLY `ASRT_ENV=development` only, never active in production, explicitly marked `SIMULATED TEST ACCOUNT — NOT REAL STEAM AUTH`) documented for automated local testing without ever pretending to be real Steam authentication.
3. **Milestone C — Driver Portal, Onboarding Wizard & Public Drivers Directory UI:**
   - Complete `/drivers` page: Public Drivers Directory (search, simulator filter, verified vs. self-declared badges) + prominent `#steam-login` **Sign in with Steam** card + seamless link into `/drivers/portal` and `/drivers/onboarding`.
   - Complete multi-step **Driver Onboarding Wizard** (`/drivers/onboarding`) with save-progress-and-finish-later and explicit provenance badges (`Steam Verified`, `Admin Approved`, `Self-Declared`).
   - Complete responsive **Driver Portal** (`/drivers/portal`) with all 13 functional sections — zero decorative buttons, zero fabricated stats.
   - Live session awareness in `Navbar` (`Driver Portal` / `Sign Out` when logged in; `Driver Sign In` when signed out).
4. **Milestone D — Full Verification & Local Acceptance Testing:**
   - Pytest unit & integration suite covering Steam OpenID signature verification (mocking Steam HTTP check cleanly), cancel/error handling, duplicate prevention, onboarding save/resume, all 13 portal actions, data export, deletion, and admin review + audit logs.
   - Frontend typecheck, `npm audit`, production build, and real interactive Desktop + Mobile browser E2E testing.
