# ASRT Platform — Steam Authentication, Onboarding & Driver Portal Status

**Last Updated:** 2026-12-09  
**Audit Baseline:** [DRIVER_PORTAL_AUDIT.md](../AUDITS/DRIVER_PORTAL_AUDIT.md)  
**Routes:** `/drivers`, `/drivers/onboarding`, `/drivers/portal`  
**Status:** **Implemented, Backend-Tested (21/21), and Browser-Verified Locally — Ready for Your Hands-On Local Testing**

---

## 1. Completed Functionality

### A. Official Steam OpenID 2.0 Authentication & Steam Web API Import
- `GET /api/v1/auth/steam/login`: Generates a cryptographically signed CSRF state nonce stored in an `HttpOnly` cookie (`asrt_steam_state`) and redirects the browser directly to `https://steamcommunity.com/openid/login` (`openid.mode=checkid_setup`).
- `GET /api/v1/auth/steam/callback`:
  - Validates the CSRF `state` nonce against the signed cookie.
  - Gracefully handles cancelled sign-in (`openid.mode=cancel`), invalid payloads, and network errors with clean redirects back to `/drivers?auth_status=...#steam-login`.
  - Performs genuine server-to-server `POST https://steamcommunity.com/openid/login` (`openid.mode=check_authentication`) verifying `is_valid:true` and strict 17-digit SteamID64 format.
  - Imports permitted public Steam profile info (`personaname`, `avatarfull`, `profileurl`, `loccountrycode`) via official `ISteamUser/GetPlayerSummaries/v2` when `STEAM_WEB_API_KEY` is configured in `.env`, or records honest `steam_openid` provenance when no key is set.
  - Automatically creates a `User` + `DriverProfile` on first login and recognises existing accounts on subsequent logins (duplicate SteamID prevention).
  - Never requests or stores Steam passwords.
  - Issues `HttpOnly`, `SameSite=Lax` session cookie (`asrt_session`) and routes first-time/incomplete drivers to `/drivers/onboarding` and completed drivers to `/drivers/portal`.
- `GET /api/v1/auth/me` & `POST /api/v1/auth/logout`: Live session introspection and clean logout.
- **Clearly Labelled Local Dev QA Mode (`POST /api/v1/auth/dev/simulated-driver-session`):** Strictly disabled (`HTTP 404`) in production; explicitly badged `SIMULATED LOCAL TEST ACCOUNT — NOT REAL STEAM AUTH` for local automated/manual UI testing without ever claiming real Steam verification.

### B. 5-Step Driver Onboarding Wizard (`/drivers/onboarding`)
- Step 1: Identity, car number, optional real name & country, bio, and real PNG/JPEG/WebP photo upload (`POST /api/v1/driver/avatar`, magic-byte validated, original preserved untouched).
- Step 2: Simulator selection (`ACC`, `Le Mans Ultimate`, `iRacing`, plus custom future simulators), in-game names, primary classes, experience level, preferred racing classes.
- Step 3: Discord handle & optional social links (sanitized `http://`/`https://` URLs).
- Step 4: Optional racing achievements & history (strictly tagged `self_declared`).
- Step 5: Explicit Profile Display Consent, Statistics Display Consent, and public/private visibility toggles.
- **Save & Finish Later** persists progress at any step (`onboarding_step`, `onboarding_status`).

### C. Complete 13-Module Driver Portal (`/drivers/portal`)
1. **Dashboard** — Real counts only (simulators, active event entries, verified races, unread alerts), provenance overview, quick actions.
2. **Editable Profile** — Update all profile fields & upload replacement photo.
3. **Connected Accounts** — Verified Steam details & import source + Discord link/unlink controls.
4. **Simulator Management** — Add, update, and delete ACC/LMU/iRacing/custom simulators (strictly separating `Verified` vs `Self-Declared`).
5. **Stats & Achievements** — Real verified ASRT race totals (honest empty state when 0) + editable self-declared achievements.
6. **Team Membership** — Apply to Sim Shepherds, track status (`pending`/`approved`/`rejected`), and withdraw pending applications.
7. **Event Discovery & Registration** — Browse live/upcoming events, register (respecting `registration_open`, capacity caps, and duplicate prevention), and withdraw entries.
8. **Race Results & History** — Official verified race history table (honest empty state when 0).
9. **Notifications** — Unread badge, mark individual read, mark all read.
10. **Privacy & Visibility** — Live toggles with strict consent invariants (revoking display consent immediately hides public listing).
11. **Account Security** — Passwordless Steam OpenID details, HttpOnly cookie expiry, last login timestamp, Sign Out.
12. **Data Export** — One-click download of portable `asrt-driver-data-<slug>.json`.
13. **Account Deletion** — Confirmed `DELETE MY ACCOUNT` phrase deactivates account, anonymizes personal fields, hides public listing, and clears session cookie.

### D. Admin Governance APIs (`apps/api/app/api/v1/admin_drivers.py`)
- `GET /api/v1/admin/drivers` & `PATCH /api/v1/admin/drivers/{id}/review` (approve/reject/request changes, manage visibility/featured/Sim Shepherds, notify driver, write `AdminAuditLog`).
- `GET /api/v1/admin/team-requests` & `PATCH /api/v1/admin/team-requests/{id}` (approve/reject Sim Shepherds membership, auto-grant team flag + notify + audit log).
- `GET /api/v1/admin/audit-logs` (immutable audit trail).

---

## 2. Database Migration Applied
- **`c6060179d097_driver_portal_onboarding_and_.py`** (revises `37862f986a7d`):
  - Created tables `driver_notifications` and `team_membership_requests` (**27 total tables** across the platform).
  - Added onboarding, Steam import provenance, privacy/consent, and admin approval columns to `driver_profiles`.
  - Applied cleanly to `apps/api/asrt_dev.db` preserving all existing CMS and structural records.

---

## 3. Exact Test Results

| Check | Scope | Result |
| :--- | :--- | :---: |
| **Alembic Upgrade** | `37862f986a7d -> c6060179d097` on existing `asrt_dev.db` + clean empty DB 27-table test | **PASS** |
| **Backend `pytest`** | 21 tests across `test_api.py`, `test_homepage_cms.py`, `test_security_and_recovery.py`, `test_steam_and_driver_portal.py` | **21/21 PASSED** (`5.18s`) |
| **Live Steam OpenID 302 Check** | `GET http://127.0.0.1:8000/api/v1/auth/steam/login` | **PASS** (`HTTP 302` to `https://steamcommunity.com/openid/login?...` + `HttpOnly` `asrt_steam_state` cookie) |
| **Frontend `npm audit` & `tsc`** | Security advisories & TypeScript strict check | **PASS** (`0` vulnerabilities, `0` errors) |
| **Frontend Production Build** | `npm.cmd run build` | **PASS** (`17/17` routes compiled in `5.3s`) |
| **Live Browser E2E QA (Desktop `1440x900` & Mobile `390x844`)** | `/drivers` -> Simulated QA Login -> 5-step Onboarding -> `/drivers/portal` (all tabs, Simulators add/remove, Sim Shepherds apply/withdraw, Mark All Read, Privacy, Security, Mobile 0-overflow check, `DELETE MY ACCOUNT` clean teardown) | **PASS** (`0` console errors, `0` failed API calls, `0` horizontal overflow on mobile) |

---

## 4. External Credentials / Next Local Milestones
- **Real Steam Login Ready Right Now:** Clicking **Sign in with Steam (Official OpenID)** on `http://127.0.0.1:3000/drivers#steam-login` redirects to the real Steam Community login page and returns to `http://127.0.0.1:8000/api/v1/auth/steam/callback`!
  - *Optional enhancement:* Adding your free `STEAM_WEB_API_KEY` (from https://steamcommunity.com/dev/apikey) to `.env` activates automatic Steam display name & avatar import via `ISteamUser/GetPlayerSummaries/v2`.
- **Discord OAuth2:** Requires `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET` in `.env` when you want live OAuth linking (self-declared handle & unlink work already).
- **Remaining Local Platform Pages (Next Milestones After Your Review):**
  - Owner Admin Control Centre UI (`/admin`) wired to the tested CMS & Admin Driver/Team review APIs.
  - Full public pages for Sim Shepherds, Partners/Collaborators/Sponsors, Racing, News, and ASRT Pit Stop.
  - Optional local PostgreSQL testing (preserving `asrt_dev.db`) before any Oracle deployment.
