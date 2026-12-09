# ASRT Platform — Final Sign-Off Verification, Access Control & Acceptance Report

**Date:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Git Branch:** `main` (Prior sign-off commit: `eb3e0a2`; final `/admin` hydration fix & State C browser sign-off committed cleanly on `main`)  
**Environment:** Local Windows Full-Stack Preview (`http://127.0.0.1:3000` Next.js 15 production build, `http://127.0.0.1:8000` FastAPI + SQLite local dev DB `apps/api/asrt_dev.db`).  
**Deployment Status:** **Local-only.** Oracle Cloud deployment remains strictly postponed and untouched.

> **Honest Overall Status (No False Production-Readiness Claim):**  
> All local access control policies (States A, B, C), membership revocation & stale/unlink fail-closed rules, strict `Cache-Control: no-store` response headers, Discord contact actions & Snowflake validation, strict local dev owner-session guards, full **ASRT.co PIT SHOP** `Hidden → Published → Hidden` visibility cycle, **31/31 backend automated tests**, **0 npm production vulnerabilities**, **27/27 compiled Next.js routes**, and **live Desktop + Mobile browser E2E checks** **PASS** locally.  
> **Production readiness is NOT claimed** because live external credentials/authorisations (real Steam Web API sync, real Discord OAuth2 + live ARC bot membership verification, real SMTP inbox delivery, signed Indian retailer affiliate feeds) and production PostgreSQL 16 + Redis 7 capacity testing at 1,000–1,500 simultaneous users remain **PARTIAL** or **BLOCKED**.

---

## 1A. Final Admin Hydration Fix & State C Browser Sign-Off (Post-`eb3e0a2`)

### Root Cause & Proper Fix for `/admin` React Hydration Error (`#418`) & Admin Console Errors
No warnings were suppressed and `suppressHydrationWarning` was NOT used. The underlying causes were fixed directly:
1. **Dynamic SSR / Build-Time Prerender Mismatch (`apps/web/src/app/layout.tsx`):** `RootLayout` fetched live CMS/Brand settings via `fetchHomePageData()` without declaring `export const dynamic = "force-dynamic"`, causing `next build` to attempt static prerendering across 20 routes (`Generating static pages (20/20)`) with build-time fallback props that could diverge from live runtime dynamic props during hydration. Adding `export const dynamic = "force-dynamic"` to `RootLayout` reduced build-time static pages cleanly to `(2/2)` (`_not-found` only) so every dynamic route renders fresh per request with matching HTML and RSC payloads.
2. **Environment-Dependent Date/Locale Rendering (`apps/web/src/components/layout/Footer.tsx`, `apps/web/src/components/admin/OwnerAdminClient.tsx`):** Replaced `new Date().getFullYear()` with deterministic `new Date().getUTCFullYear()` in `Footer.tsx`, and replaced environment-dependent `toLocaleString()` calls in `OwnerAdminClient.tsx` (Audit Logs & Sync Jobs) with deterministic `formatUtcTimestamp()` (`YYYY-MM-DD HH:MM:SS UTC`).
3. **Admin Mount Unhandled Rejection & Double-Fetch Burst (`apps/web/src/components/admin/OwnerAdminClient.tsx`):**
   - Added missing `.catch(() => setAdminUser(null))` on `driverApi.getSession()` during mount so transient network/rate-limit errors never trigger an unhandled promise rejection.
   - Removed `selectedRetailerId` and `commRetailerId` from `loadAllAdminData`'s `useCallback` dependency array (using functional state updates instead), cutting initial mount requests in half (eliminating the double 22-request burst that previously tripped the per-IP rate limiter).
   - Wrapped the Pit Shop visibility toggle handler in `try/catch` and called `router.refresh()` so Header/Footer sync immediately after toggling.

### Final Production-Build Browser Sign-Off Results (`http://127.0.0.1:3000`, Host-Verified)
**State C Test Type:** **SIMULATED** (clearly labelled local ARC-verified test fixtures seeded temporarily for QA and removed afterward; **no real Discord bot or real external Steam account was tested**).

#### Part A — `/admin` Hydration & Zero Console Errors (Production Build)
| Check | Viewport | Result | ConsoleErrors | Notes |
| :--- | :--- | :---: | :---: | :--- |
| Fresh `/admin` load (Guest) | `1440×900` | **PASS** | **0** | `0` React `#418` hydration errors; `ASRT Owner Sign In` rendered cleanly. |
| Start Local Dev Owner Session | `1440×900` | **PASS** | **0** | Owner Dashboard loaded cleanly; Audit Log rendered deterministic UTC timestamps (`2026-12-08 18:29:18 UTC`). |
| Reload `/admin` while authenticated | `1440×900` | **PASS** | **0** | `0` hydration errors; authenticated session & Audit Log persisted cleanly. |
| Navigate away (`/`) → Footer `Owner Dashboard` → `/admin` | `1440×900` | **PASS** | **0** | Clean client navigation back to Owner Dashboard with `0` hydration or console errors. |
| Cycle Owner Dashboard tabs + Pit Shop Hide → Publish toggle | `1440×900` | **PASS** | **0** | Verified 7 tabs (`Drivers & Sim Sync`, `Social Moderation`, `ASRT.co Pit Shop Retailers`, `Dual Email System`, `Homepage CMS`, `Staff, ARC & Health`, `Overview & Audit`) and Pit Shop toggle cleanly. |
| Fresh Mobile `/admin` reload while authenticated + Sign Out | `390×844` | **PASS** | **0** | `0` hydration errors, `0` console errors, `0` horizontal overflow (`375px <= 375px` innerWidth); Sign Out restored login form cleanly. |

#### Part B — Complete State C Member Experience (**Simulated Local ARC-Verified Fixtures**)
| Check | Viewport | Result | ConsoleErrors | Notes |
| :--- | :--- | :---: | :---: | :--- |
| Guest State A gate on `/drivers` & `/drivers/sim-grid-rival` | `1440×900` | **PASS** | **0** | Blocked by State A gate; neither `Private Legal Name Hidden` nor `222333444555666777` appeared anywhere. |
| Simulated State C sign-in (`Simulated State C Viewer`, `880001`) | `1440×900` | **PASS** | **0** | Authenticated simulated ARC-verified member session (`SteamID64 76561199999880001`). |
| Member simulator directories & filtered routes (`/drivers`, `?sim=acc`, `?sim=no_hesi`) | `1440×900` | **PASS** | **0** | All 5 directories visible (`ACC: 3`, `iRacing: 1`, `LMU: 2`, `AC: 2`, `No Hesi: 2`); eligible driver cards & filters matched accurately. |
| Member profile & distinct Discord identity actions (`/drivers/sim-grid-rival`) | `1440×900` | **PASS** | **0** | Open Discord Profile (`+`) → `https://discord.com/users/222333444555666777`; Open Discord Chat → `discord://-/users/222333444555666777`; `Discord Member (ASRT Server Verified)` badge; separate ASRT-native `Add Friend`; `Private Legal Name Hidden` strictly excluded. |
| Unsupported Discord destination fallback (`/drivers/sim-handle-only`) | `1440×900` | **PASS** | **0** | Visible honest fallback `"Direct Discord profile & DM links are unavailable for this account"`, `@sim_handle_no_id` copy button, `0` broken `discord.com/users/` links, `Private Handle Name Hidden` strictly excluded. |
| Mobile State C directories, cards & profile (`/drivers`, `/drivers/sim-grid-rival`) | `390×844` | **PASS** | **0** | `0` console errors and `0` horizontal overflow (`375px <= 390px`) across both views. |
| Sign Out on `/drivers` | `390×844` | **PASS** | **0** | Immediately reverted to Guest State A (`State A · Guest Access — Verified ASRT Members Only`). |

*(All 3 temporary simulated State C QA fixtures were cleanly removed from `apps/api/asrt_dev.db` immediately after verification.)*

---

## 1. Genuine Defects Found in `280a9e4` & Fixed During Final Sign-Off

1. **Local Dev Owner-Session Security Hardening** (`apps/api/app/core/config.py`, `apps/api/app/api/v1/auth.py`, `apps/api/app/schemas/auth.py`, `OwnerAdminClient.tsx`, `DriversHubClient.tsx`, `.env.example`):
   - Added explicit opt-in flag `ENABLE_LOCAL_DEV_AUTH_HELPERS` (**default `false`** everywhere).
   - Added production startup fail-fast guard in `Settings.validate_production_readiness()` rejecting `ENABLE_LOCAL_DEV_AUTH_HELPERS=true` in production.
   - Restricted `/api/v1/auth/dev/simulated-owner-session` and `/api/v1/auth/dev/simulated-driver-session` to **non-production + explicit opt-in (`404` otherwise) + direct loopback host only (`403` on remote `X-Forwarded-For`)**.
   - Blocked already-authenticated ordinary non-owner users (e.g. a signed-in `driver`) from calling `/dev/simulated-owner-session` to escalate privileges (**`403 Forbidden`**).
   - Gated the UI helper buttons in `OwnerAdminClient.tsx` and `DriversHubClient.tsx` on `GET /api/v1/auth/capabilities` (`local_dev_auth_helpers_enabled === true`) so they do not even render in production or default configurations.
   - Confirmed **zero default or shared production owner credentials** exist (`BOOTSTRAP_OWNER_EMAIL` and `BOOTSTRAP_OWNER_PASSWORD` default to `""`).
2. **Fail-Closed Membership Revocation, Stale Verification TTL & Discord Unlink** (`apps/api/app/core/access_policy.py`, `apps/api/app/api/v1/driver_portal.py`, `apps/api/app/api/v1/auth.py`):
   - Hardened `resolve_access_context()` to fail closed to `steam_only` if `discord_user_id` is empty/unlinked, `discord_server_verified_at` is missing (`None`), or verification age exceeds `DISCORD_MEMBERSHIP_VERIFICATION_TTL_HOURS` (default `168` hours / 7 days).
   - Fixed `POST /api/v1/driver/connected-accounts/discord/unlink` (and `delete_driver_account`) to immediately clear `discord_server_member_verified = False` and `discord_server_verified_at = None`.
3. **Strict No-Store Caching on Access & Visibility Endpoints** (`apps/api/app/core/middleware.py`, `SimShepherdsClient.tsx`):
   - Added `Cache-Control: no-store, private, max-age=0`, `Pragma: no-cache`, and `Vary: Cookie, Authorization` in `SecurityHeadersMiddleware` for `/api/v1/auth/`, `/api/v1/driver/`, `/api/v1/social/`, `/api/v1/admin/`, `/api/v1/cms/`, `/api/v1/public/home`, `/api/v1/public/sim-shepherds`, `/api/v1/public/drivers`, and `/api/v1/public/pit-stop`.
4. **Discord Contact Actions Snowflake Validation & Unsupported Destination Fallback** (`apps/web/src/components/drivers/DiscordConnectActions.tsx`, `DriverPublicProfileClient.tsx`, `apps/api/app/api/v1/public.py`):
   - Enforced numeric Discord Snowflake validation (`/^\d{17,20}$/`) both server-side and client-side so malformed/missing IDs never generate broken `discord.com/users/...` links.
   - Added an always-visible honest fallback banner when a driver has an unsupported Discord destination (missing/invalid Snowflake ID), offering handle copy + ASRT-native Friends & Private Messages without falsely claiming any friend request or message was sent.
   - Removed duplicate unvalidated inline Discord buttons from `DriverPublicProfileClient.tsx` header so `<DiscordConnectActions />` is the single truthful contact surface.
5. **Direct Simulator Directory & Featured Driver URL Consistency** (`DriversHubClient.tsx`, `FeaturedDriversSection.tsx`):
   - Synced `simFilter` with URL query parameter `?sim=` changes on `/drivers` so all 5 direct simulator routes (`/drivers?sim=acc`, `/drivers?sim=lmu`, `/drivers?sim=iracing`, `/drivers?sim=ac`, `/drivers?sim=no_hesi`) track accurately.
   - Fixed homepage `FeaturedDriversSection.tsx` profile link from `/drivers?slug=...` to `/drivers/${driver.slug}`.

---

## 2. Automated Test-Client Results vs Live Browser E2E Results (Explicitly Separated)

> **Important Distinction:** Automated `pytest` tests use FastAPI ASGI `httpx.AsyncClient` with independent database test identities and mocked external transports (Steam/Discord/ARC tokens). Live browser E2E tests operate a real browser against `http://127.0.0.1:3000` + `http://127.0.0.1:8000` using Guest sessions and explicitly enabled local loopback dev sessions. **No real external Steam account, live Discord OAuth app, or live ARC Discord bot was tested** because those external credentials/services are not yet configured locally.

### A. Backend Automated Suite (`pytest -v` in `E:\ASRT-Platform\apps\api`)
**Result: `31 passed in 10.99s` (0 failed, 0 skipped, 0 removed or weakened)**

1. `tests/test_api.py::test_health_endpoint` — **PASS**
2. `tests/test_api.py::test_homepage_payload_has_no_fabricated_entities` — **PASS**
3. `tests/test_api.py::test_admin_cms_requires_authentication` — **PASS**
4. `tests/test_api.py::test_newsletter_requires_explicit_consent` — **PASS**
5. `tests/test_api.py::test_enquiry_validation_and_submission` — **PASS**
6. `tests/test_api.py::test_steam_openid_url_and_capabilities` — **PASS**
7. `tests/test_driver_network_and_sim_sync.py::test_driver_network_multi_sim_reflection_privacy_no_hesi_and_directories` — **PASS**
8. `tests/test_final_signoff_verification.py::test_signoff_three_state_all_five_sim_routes_caching_and_stale_revocation` — **PASS**
9. `tests/test_final_signoff_verification.py::test_signoff_discord_distinct_identities_and_no_guest_privacy_leak` — **PASS**
10. `tests/test_final_signoff_verification.py::test_signoff_local_dev_owner_session_strict_security_guards` — **PASS**
11. `tests/test_final_signoff_verification.py::test_signoff_pit_shop_full_hidden_published_hidden_cycle` — **PASS**
12. `tests/test_homepage_cms.py::test_homepage_published_filtering_privacy_ordering_and_stale_deals` — **PASS**
13. `tests/test_homepage_cms.py::test_cms_section_edit_visibility_reorder_and_preview` — **PASS**
14. `tests/test_master_acceptance_suite.py::test_discord_membership_gate_dual_email_composable_filters_owner_protection_and_directories` — **PASS**
15. `tests/test_pit_stop_and_admin.py::test_pit_stop_canonical_matching_affiliate_redirects_analytics_and_admin_rbac` — **PASS**
16. `tests/test_security_and_recovery.py::test_production_rejects_sqlite_fallback` — **PASS**
17. `tests/test_security_and_recovery.py::test_production_rejects_placeholder_or_weak_jwt_secret` — **PASS**
18. `tests/test_security_and_recovery.py::test_production_rejects_wildcard_cors_and_default_db_password` — **PASS**
19. `tests/test_security_and_recovery.py::test_production_accepts_hardened_configuration` — **PASS**
20. `tests/test_security_and_recovery.py::test_upload_validation_magic_bytes_and_limits` — **PASS**
21. `tests/test_security_and_recovery.py::test_webhook_hmac_signing_and_verification` — **PASS**
22. `tests/test_security_and_recovery.py::test_security_headers_and_oversized_body_rejection` — **PASS**
23. `tests/test_security_and_recovery.py::test_rbac_audit_log_and_scoped_arc_service_token` — **PASS**
24. `tests/test_security_and_recovery.py::test_rate_limiting_triggers_429_on_auth_burst` — **PASS**
25. `tests/test_security_and_recovery.py::test_scheduled_publish_worker_publishes_due_articles` — **PASS**
26. `tests/test_security_and_recovery.py::test_clean_alembic_migration_all_25_tables_and_isolated_backup_restore` — **PASS**
27. `tests/test_social_and_chat.py::test_friends_private_chat_isolation_blocks_reports_and_deletion` — **PASS**
28. `tests/test_steam_and_driver_portal.py::test_steam_openid_cryptographic_verification_unit` — **PASS**
29. `tests/test_steam_and_driver_portal.py::test_steam_login_callback_duplicate_prevention_onboarding_portal_and_admin_review` — **PASS**
30. `tests/test_three_state_access_and_pit_shop_visibility.py::test_three_state_access_model_and_membership_revocation` — **PASS**
31. `tests/test_three_state_access_and_pit_shop_visibility.py::test_pit_shop_global_hidden_published_visibility_and_discord_invite_validation` — **PASS**

### B. Frontend Security Audit, Typecheck & Production Build (`E:\ASRT-Platform\apps\web`)
- `npm.cmd audit --omit=dev`: **0 vulnerabilities**
- `npx.cmd tsc --noEmit`: **0 errors**
- `npm.cmd run build`: **PASS — all 27/27 routes compiled cleanly**

---

## 3. Separate State A, State B, and State C Verification Results

| Access State | Automated API Test Result (`test_signoff_three_state_...` & `test_three_state_...`) | Live Browser Verification Result (`http://127.0.0.1:3000`) |
| :--- | :--- | :--- |
| **State A — Guest** *(unauthenticated)* | `401 Unauthorized` on `/public/drivers/directories`, all 5 simulator queries (`acc`, `lmu`, `iracing`, `ac`, `no_hesi`), driver search (`?q=`), and `/public/drivers/{slug}`. `200 OK` on `/public/home` and `/public/sim-shepherds` with `discord_user_id`, `discord_username`, `lifetime_minutes`, `recent_2w_minutes`, and `last_played_at` all strictly `None`. `Cache-Control: no-store, private, max-age=0` + `Vary: Cookie, Authorization` verified. | **PASS (Desktop 1440×900 & Mobile 390×844):** `/`, `/sim-shepherds` (`0` Discord Snowflake IDs), and all 6 direct routes (`/drivers`, `/drivers?sim=acc`, `/drivers?sim=lmu`, `/drivers?sim=iracing`, `/drivers?sim=ac`, `/drivers?sim=no_hesi`) rendered `"State A · Guest Access — Verified ASRT Members Only"` with `0` directory cards, `0` member driver cards, `0` public-route console errors, and `0` horizontal overflow. |
| **State B — Steam Authenticated, Discord Server Membership Unverified** *(tested BOTH without Discord linked AND with Discord OAuth linked only)* | `200 OK` on `/auth/me` (`access_state: "steam_only"`), own `/driver/dashboard`, and own `/public/drivers/{own_slug}`. **`403 Forbidden`** (`code: "discord_membership_required"`) on `/public/drivers/directories`, all 5 simulator queries (`acc`, `lmu`, `iracing`, `ac`, `no_hesi`), driver search, and other drivers' profiles — including when Discord OAuth linking was completed (`discord_linked_at` set, `discord_server_member_verified=False`). | **PASS (Local Dev Simulated Driver `"Signoff QA B"`):** `/drivers/portal` accessible (`HTTP 200`); `/drivers` and `/drivers?sim=acc` both rendered `"State B · Steam Authenticated — Discord Server Verification Required"` (`Steam Sign-In: Verified`, `Discord OAuth Link: Not Linked`, `ASRT Discord Server Member: Not Verified Yet`) with `0` directory cards and `0` other-driver profiles. |
| **State C — Steam + Authorised ASRT Discord Server Member Verified (ARC)** | Promoted via scoped ARC token `POST /api/v1/integrations/arc/discord-membership` (`is_server_member: true`). `200 OK` on `/auth/me` (`access_state: "verified_member"`), `/public/drivers/directories` (exact counts across all 5 sims), all 5 simulator queries, search, and other drivers' profiles. | **PASS (Simulated Local ARC-Verified Fixtures, Desktop `1440×900` & Mobile `390×844`):** All 5 directories (`ACC`, `LMU`, `iRacing`, `AC`, `No Hesi`), eligible driver cards, `/drivers/[slug]` profiles, distinct Discord Profile/Chat URLs, unsupported destination fallback, and private-field exclusion verified with `0` console errors and `0` horizontal overflow (see Section 1A). Real external Discord bot testing remains pending live ARC deployment. |

---

## 4. Membership Revocation & Fail-Closed Results

All four revocation / fail-closed paths verified independently in `test_signoff_three_state_all_five_sim_routes_caching_and_stale_revocation`:
1. **Explicit ARC Revocation (`is_server_member: false`):** Existing verified JWT session is immediately denied (`403`) on `/public/drivers/directories`, `/public/drivers?simulator=acc`, and `/public/drivers/{target}`, and `/auth/me` immediately drops to `access_state: "steam_only"`.
2. **Stale Verification Timestamp (> 168h TTL):** Even if `discord_server_member_verified` remains `True` in DB with a 200-hour-old timestamp, `resolve_access_context` **fails closed** (`403`, `discord_verification_stale: true`) and `/auth/me` reports `access_state: "steam_only"` and `discord_server_member_verified: false`.
3. **Missing Verification Timestamp (`discord_server_verified_at = None`):** **Fails closed** (`403`) on all directory endpoints.
4. **Discord Unlink (`POST /api/v1/driver/connected-accounts/discord/unlink`):** Immediately clears `discord_server_member_verified = False` and `discord_server_verified_at = None`; existing session immediately receives `403`.
5. **No Cached Stale Data:** All auth, directory, profile, homepage, and Pit Shop API endpoints return `Cache-Control: no-store, private, max-age=0` + `Vary: Cookie, Authorization`, and Next.js SSR (`apps/web/src/app/page.tsx`) uses `export const dynamic = "force-dynamic"` + `cache: "no-store"`.

---

## 5. Discord Driver Contact Actions Results

Verified in `DiscordConnectActions.tsx`, `public.py`, and `test_signoff_discord_distinct_identities_and_no_guest_privacy_leak`:
- **Two Distinct Linked Discord Test Identities:**
  - `Alpha Discord Racer` (`discord_user_id: "111222333444555666"`, `@alpha_sim`) → Add Friend (`+`) targets `https://discord.com/users/111222333444555666`, Chat targets `discord://-/users/111222333444555666`.
  - `Beta Discord Racer` (`discord_user_id: "222333444555666777"`, `@beta_sim`) → Add Friend (`+`) targets `https://discord.com/users/222333444555666777`, Chat targets `discord://-/users/222333444555666777`.
- **Unsupported Destination (`not-a-snowflake` / username-only):** Server returns `discord_profile_url: None` (never emits a broken URL), and `DiscordConnectActions.tsx` renders an immediately visible honest fallback notice explaining direct Discord deep-links are unavailable, offering one-click `@handle` copy and ASRT-native Friends & Private Messages.
- **Zero False Claims:** Labels explicitly state **"Open Discord Profile (@handle)"** and **"Open Discord Chat (@handle)"**, with privacy note confirming ASRT never sends automated Discord friend requests or DMs.
- **Zero Guest / State B Privacy Leaks:** Neither Guests nor State B users receive any driver's `discord_user_id`, `discord_username`, or `discord_profile_url` via `/public/home`, `/public/sim-shepherds`, `/public/drivers`, or `/public/drivers/{slug}`.
- **Strict Separation:** ASRT-native Friends & Private Messaging (`test_social_and_chat.py`) remain completely independent from Discord.

---

## 6. Local Dev Owner-Session Security Audit Results

Verified in `test_signoff_local_dev_owner_session_strict_security_guards` and Live Browser E2E:
- **Disabled by Default:** `Settings.enable_local_dev_auth_helpers` defaults to `False`; `/api/v1/auth/dev/simulated-owner-session` and `/dev/simulated-driver-session` return **`404 Not Found`** unless explicitly opted in; `GET /api/v1/auth/capabilities` reports `local_dev_auth_helpers_enabled: false` and hides the UI buttons.
- **Cannot Be Activated in Production:** `validate_production_readiness()` raises `RuntimeError` on startup if `ENABLE_LOCAL_DEV_AUTH_HELPERS=true` in production, and the endpoint itself returns **`404`** in `asrt_env="production"` even if forced.
- **Loopback-Only Enforcement:** Remote proxied requests (`X-Forwarded-For: 203.0.113.42`) are rejected with **`403 Forbidden`**.
- **Blocked for Ordinary Users (Automated + Live Browser E2E):** An authenticated ordinary driver calling `/api/v1/auth/dev/simulated-owner-session` (and clicking `"Start Local Dev Owner Session"` on `/admin` in live Browser E2E) is rejected with **`403 Forbidden`** (`"Ordinary authenticated accounts cannot start a local development owner session."`) and never receives Owner access.
- **Zero Default/Shared Production Owner Credentials:** Confirmed `BOOTSTRAP_OWNER_EMAIL == ""` and `BOOTSTRAP_OWNER_PASSWORD == ""` by default, with 12-character minimum enforced in production if configured.

---

## 7. Pit Shop Full `Hidden → Published → Hidden` Cycle Results

Verified in BOTH automated test `test_signoff_pit_shop_full_hidden_published_hidden_cycle` AND Live Browser E2E (`http://127.0.0.1:3000`, host-verified origin `http://127.0.0.1:3000`, `blocked_origins: none`):
- **Hide #1:** All public APIs (`/products`, `/products/{slug}`, `/retailers`, `/go/{offer_id}`, `/public/pit-stop`) returned `403`; Desktop Navbar (`0`), Homepage (`0`), and Footer (`0`) contained zero Pit Shop links; `/pit-shop` and `/pit-stop` displayed `"Temporarily Unavailable · Launching Soon / ASRT.co Pit Shop Is Currently Hidden"`; Owner Preview at `/pit-shop` showed `"Owner / Admin Preview — ASRT.co PIT SHOP is currently HIDDEN from public visitors"` with all stored product & offer data intact.
- **Publish:** Public APIs returned `200`, affiliate redirect returned `302`, Navbar (`1`), Homepage (`1`), and Footer (`1`) restored Pit Shop links cleanly, `/pit-shop` rendered full INR marketplace, and Mobile (`390×844`) menu showed exactly `1` Pit Shop link (`/pit-shop`, `0` `/pit-stop` duplicates) with `0` horizontal overflow (`375px <= 390px`).
- **Hide #2:** Public APIs & affiliate redirect immediately returned `403` again, Guest `/pit-shop` immediately rendered the hidden screen again (confirming zero stale caching), and Owner Preview confirmed all stored products/offers survived intact. (Preview left cleanly in **Published** state afterward.)
- **Zero Console Errors Confirmed Across Public & Admin Routes (Post-`eb3e0a2` Fix):** After adding `export const dynamic = "force-dynamic"` to `RootLayout`, deterministic UTC timestamps, missing `.catch()`, and fixing the `loadAllAdminData` double-fetch bug, re-running all 13 Desktop (`1440×900`) and Mobile (`390×844`) production-build checks produced **0 console errors**, **0 React `#418` hydration errors**, and **0 horizontal overflow**.

---

## 8. Remaining External Credentials, Authorisation Requirements & Honest Capacity Limits

### Remaining External Requirements (`PARTIAL` / `BLOCKED`)
- **PARTIAL — Awaiting Owner Local Configuration / External Authorisation:**
  1. Official ASRT Discord invite URL entry in `/admin` -> Overview -> **Official ASRT Discord Invite URL**.
  2. Live real-account Steam OpenID sign-in & optional free `STEAM_WEB_API_KEY` in local `apps/api/.env`.
  3. Live Discord OAuth2 (`DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET` in `apps/api/.env`) and standalone ARC Discord bot deployment calling `POST /api/v1/integrations/arc/discord-membership`.
  4. Free/self-hosted SMTP credentials in `/admin` -> **Dual Email System** + clicking **Run Real SMTP Test**.
  5. Signed Indian retailer affiliate agreements & live product feeds (8 prospects remain honestly marked `prospect`).
- **BLOCKED — Genuine External Provider Restrictions:**
  - Direct iRacing OAuth2 (new third-party client IDs paused by iRacing).
  - Official LMU RaceControl public statistics API (unavailable; scraping refused).
  - Automated Discord human friend requests / DM privacy bypass (disallowed by Discord).

### Honest Capacity & Performance Limits (Unedited Local SQLite Benchmark)
Measured via `scripts/load_test_local.py` against single-worker Windows FastAPI + local SQLite (`http://127.0.0.1:8000`):

| Concurrent Users | Wall Time (s) | Throughput (req/s) | p50 (ms) | p95 (ms) | HTTP 200 | HTTP 429 | Timeouts/Err |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **25** | 0.37 | 67.4 | 150.1 | 310.7 | 25 | 0 | 0 |
| **50** | 0.34 | 146.1 | 182.4 | 301.6 | 50 | 0 | 0 |
| **100** | 0.58 | 171.1 | 361.1 | 507.6 | 72 | 28 | 0 |
| **250** | 1.72 | 145.7 | 867.2 | 1481.8 | 36 | 214 | 0 |
| **500** | 4.09 | 122.1 | 2761.2 | 3083.6 | 72 | 428 | 0 |
| **1,000–1,500** | 38.25–124.38 | 26.1–12.1 | 27.3s–89.0s | 37.9s–124.1s | 0 | 0 | 1,000–1,500 |

Local single-worker SQLite reliably handles `25–50` simultaneous users (`100%` `200 OK`) and rate-limits `100–500` bursts without crashing, but saturates at `1,000–1,500` users. Scaling to `1,000–1,500` simultaneous real users requires production **PostgreSQL 16 + Redis 7 response caching + multi-worker `uvicorn` behind Caddy** and re-benchmarking there when deployment is later approved.

---

## 9. Preservation & Local Preview Confirmation
- **Database & Migrations Preserved:** `apps/api/asrt_dev.db` and all **45 tables** + Alembic chain (`0d7c1842b220` → `b7e31a9c4d12`) preserved intact with zero data loss; temporary browser QA driver record (`Signoff QA B`) cleaned up after verification.
- **Permanent Local Preview Services Running:**
  - Website: `http://127.0.0.1:3000` (`/`, `/sim-shepherds`, `/drivers`, `/drivers/portal`, `/pit-shop`, `/admin`)
  - FastAPI Backend: `http://127.0.0.1:8000/api/v1/health` & `http://127.0.0.1:8000/api/docs` (explicitly launched with `ENABLE_LOCAL_DEV_AUTH_HELPERS=true` on loopback `127.0.0.1` only; codebase default is `false`).
