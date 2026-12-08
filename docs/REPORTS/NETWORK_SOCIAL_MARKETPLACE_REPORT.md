# ASRT Platform — Driver Network, Multi-Simulator Reflection, Social System & Affiliate Marketplace Completion Report

**Date:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform` (Git branch: `main`)  
**Environment:** Local Windows Development & Full-Stack QA (`127.0.0.1:8000` FastAPI, `127.0.0.1:3000` Next.js 15). Oracle Cloud deployment remains intentionally postponed until full local owner approval.

---

## 1. Existing Work Preserved & Architecture Integrity
- **Zero rebuilds / zero resets:** Preserved all existing Homepage sections & CMS, Steam OpenID 2.0 login & callback flow, 5-step Driver Onboarding Wizard, 13-module Driver Portal, RBAC & audit logging, ARC Discord Bot scoped service tokens & HMAC webhooks, Docker/Caddy infrastructure files, `apps/api/asrt_dev.db`, and full Git history.
- **Website independence maintained:** Every social, simulator directory, Pit Stop marketplace, and admin feature runs 100% natively on FastAPI + Next.js with zero dependency on the future ARC Discord bot.

## 2. Database Schema & Migration (`51d33c2e83d5`)
- **Migration file:** `apps/api/alembic/versions/51d33c2e83d5_driver_network_social_and_marketplace.py` (`c6060179d097 -> 51d33c2e83d5`), applied cleanly to `apps/api/asrt_dev.db` and verified from scratch on an empty DB in pytest.
- **Total verified tables:** **42** (up from 27).
- **New & extended models:**
  - Extended `DriverProfile` (`discord_avatar_url`, `discord_notify_enabled`) and `DriverSimulatorProfile` (`ownership_detected`, `lifetime_minutes`, `recent_2w_minutes`, `last_played_at`, `current_playing`, `activity_tags_json`, `sync_status`, `last_sync_error`, `manually_reviewed_by_user_id`, `manually_reviewed_at`).
  - Added `DriverProviderSyncJob` for auditable Steam/provider library sync history & cooldown enforcement.
  - Added `apps/api/app/models/social.py`: `Friendship` (canonical `pair_key` uniqueness), `DriverBlock`, `Conversation`, `ConversationParticipant`, `DirectMessage`, `UserReport`.
  - Added `apps/api/app/models/marketplace.py`: `Retailer`, `RetailerIntegration` (Fernet-encrypted credentials), `CanonicalProduct`, `RetailerOffer`, `ProductMatchingReview`, `RetailerImportJob`, `AffiliateClickEvent`, `AffiliateCommissionReport`.

## 3. Authorised Multi-Simulator Reflection Engine
- **Validated Official Steam AppIDs (`apps/api/app/services/sim_sync.py`):**
  - Assetto Corsa Competizione (**ACC**): `805550`
  - Assetto Corsa (**AC**, original): `244210`
  - Le Mans Ultimate (**LMU**): `2399420`
  - iRacing (Steam distribution): `266410`
- **No Hesi architecture:** Strictly implemented as an Assetto Corsa community activity tag (`"no_hesi"` inside `activity_tags_json` on simulator `"ac"`). Never treated as a separate Steam game and never mixes hours with ACC, LMU, or iRacing.
- **Honest private & failure handling:** Uses targeted `IPlayerService/GetOwnedGames/v1` with `appids_filter`. If a driver's Steam Game Details are private or unavailable, stores `lifetime_minutes = None` and `sync_status = "private_or_unavailable"` (NEVER fabricates `0` hours). On Steam HTTP/network outages, existing verified hours are preserved intact.
- **Honest iRacing & LMU rules:** `IRacingProviderAdapter` explicitly reports that official iRacing OAuth2 third-party client registration is currently paused by iRacing. Self-declared iRacing entries are NEVER placed in the verified iRacing directory (`verified_only=true`). ASRT never scrapes LMU RaceControl or iRacing private pages.
- **Background & manual sync:** Added staggered refresh (`run_staggered_simulator_sync_pass`) to `apps/api/app/worker.py`, rate-limited driver manual sync (`POST /api/v1/driver/simulators/sync`, 5-minute cooldown -> HTTP `429`), and clean Steam unlinking (`POST /api/v1/driver/providers/steam/unlink`) with optional playtime clearing.

## 4. Deduplicated Simulator Directories & Public Driver Profile
- **Directory Counts API:** `GET /api/v1/public/drivers/directories` returns deduplicated counts of eligible public drivers across `ACC`, `iRacing`, `LMU`, `AC`, and `No Hesi (AC)` using `is_eligible_for_directory`.
- **Drivers Network UI (`/drivers`):** Shows all 6 simulator directory cards with live counts, honest iRacing provider notice, search, `Verified / Detected Only` toggle, and clickable driver cards.
- **Public Driver Profile (`/drivers/[slug]`):** Displays independent per-simulator lifetime/2-week hours & provenance badges, respects driver `show_stats_publicly` privacy, strictly separates **ASRT Member Since & actual ASRT race entries/results** from Steam game playtime, shows verified Steam & Discord badges (copy Discord username, open Discord profile), and renders live **Add Friend / Accept / Cancel / Message / Remove / Block / Report** actions.

## 5. Website-Native ASRT Friends & Private Messaging System
- **Backend API (`apps/api/app/api/v1/social.py`):**
  - Friends: send request, accept, decline, cancel, remove friend; blocks duplicate requests (`409`), self-requests (`400`), and blocked pairs (`403`).
  - Safety: block/unblock driver (blocking immediately severs any friendship and blocks future contact/chat), report user or specific message (`DirectMessage.is_reported = True`).
  - Private 1-to-1 chat: strictly limited to accepted friends; strict participant-only enforcement (`403` for unrelated 3rd drivers); HTML-escaped text; unread counts & mark-read; sender message deletion scrubs `body` to `""`.
  - Real-time delivery: lightweight FastAPI WebSocket (`WS /api/v1/social/ws`) using `asrt_session` HttpOnly cookie with automatic REST fallback — zero paid messaging infrastructure.
  - Truthful Discord integration: verified badge/handle copy + opt-in toggle (`PATCH /api/v1/social/discord-preferences`) for future ARC notifications. No self-bots or fake Discord friend requests.
- **Frontend UI (`/drivers/portal`):** Added dedicated **Friends & Requests** and **Private Chat** tabs (`DriverSocialPanel.tsx`) plus **Simulators & Sync** enhancements (`Sync Steam Library`, `iRacing Provider Status`, `No Hesi` toggle, `Unlink Steam`).

## 6. ASRT Pit Stop — Canonical Product Comparison & Affiliate Marketplace (India)
- **Conservative Matching Engine (`apps/api/app/services/marketplace.py`):**
  - Groups exact matching products from multiple participating Indian retailers into ONE canonical product (`/pit-stop/[slug]`) with independent INR prices, availability, last-synced dates, and stale-price warnings (>14 days).
  - Never auto-merges bundles with standalone items, different wheelbase models (e.g., MOZA R5 vs R9), pedal versions (SR-P vs SR-P Lite), or product generations.
  - Routes uncertain/partial matches to `ProductMatchingReview` for manual Owner Admin review.
- **Public Marketplace UI (`/pit-stop` & `/pit-stop/[slug]`):** Search, category filters, retailer filter, honest sorting (`Lowest Price`, `Highest Price`, `Availability` — `sponsored_label` never secretly distorts price order), affiliate disclosure banner, honest empty state when zero live retailers are published, and central click redirect (`GET /api/v1/public/pit-stop/go/{offer_id}`) logging `AffiliateClickEvent` and issuing HTTP `302`.
- **Indian Retailer Prospects:** Pre-loaded prospect pipeline (`RaceSims`, `Virtual Racing Hub`, `Simforge`, `RaceWorld`, `TechCure India`, `Logtech Infoway`, `MIG Gaming`, `India Sim Racing`) strictly labelled `prospect` with zero fabricated offers.

## 7. Zero-Code Owner Admin Control Centre (`/admin`)
- **Authentication & RBAC:** Real Owner email/password login (`POST /api/v1/auth/owner/login`) plus clearly labelled local-development-only helper (`POST /api/v1/auth/dev/simulated-owner-session`, returns `404` in production). All `/api/v1/admin/*` routes enforce `require_roles("owner", "admin")` and write immutable `AdminAuditLog` records.
- **7 Working Tabs (Zero Inert Controls):**
  1. **Overview & Audit** — live counts + immutable `AdminAuditLog` table.
  2. **Drivers & Sim Sync** — approve/reject drivers, decide Sim Shepherds requests, inspect Steam sync jobs, manual `admin_verified` review (distinct from `provider_verified`).
  3. **Social Moderation** — review open reports, audited single-reported-message inspection (logs `admin.social.inspect_reported_message`; admins cannot browse arbitrary private chats), resolve/dismiss reports, suspend/reactivate users.
  4. **Pit Stop Retailers** — one-click prospect quick-add, add/edit/pause/resume retailers, Fernet-encrypted credentials (never returned in plaintext), JSON/CSV/XML/manual feed adapters, dry-run match preview, execute import, import job history.
  5. **Matching & Offers** — Approve Merge / Create Separate Product / Reject on ambiguous matches; publish/pause/mark broken on offers; stale-only filter.
  6. **Affiliate Analytics** — strictly separates Product Views, Offer Views, Affiliate Clicks, Non-Affiliate Clicks, Reported Conversions, Confirmed Sales, Reported Commission (INR), and Confirmed Paid Commission (INR) + commission report import form.
  7. **Homepage CMS** — edit brand tagline & toggle live Homepage section visibility.

## 8. Security & Credential Protection
- **Encrypted retailer credentials:** `apps/api/app/core/crypto.py` uses Fernet symmetric encryption derived from `CREDENTIALS_ENCRYPTION_KEY` (or `JWT_SECRET_KEY`). Secrets are encrypted at rest and never returned in API responses (`has_credentials: true` only).
- **Zero secrets in Git:** `.env`, `.env.local`, and `.db` files remain ignored and uncommitted.
- **Frontend supply chain:** `npm.cmd audit --omit=dev` reports **0 vulnerabilities**.

## 9. Automated Backend Test Verification (`24/24` Passing)
Executed `pytest -v` in `E:\ASRT-Platform\apps\api` on an isolated test database (leaving `asrt_dev.db` untouched):
- **21/21 existing regression tests PASSED** (Homepage CMS, security headers, production guards, uploads, webhooks, RBAC, rate limiting, Alembic 42-table clean migration + backup/restore drill, Steam OpenID & Driver Portal).
- **`test_driver_network_and_sim_sync.py` PASSED:** Verified ACC-only, AC-only, LMU+ACC, ACC+LMU+AC, private Steam game details (`None`, not `0`), Steam 503 outage preservation, verified iRacing vs self-declared exclusion, No Hesi strictly under AC, independent per-sim hours, deduplicated directory counts, duplicate sync prevention, `429` manual cooldown, privacy hiding, and Steam unlink.
- **`test_social_and_chat.py` PASSED:** Verified self-request rejection, non-friend chat rejection, send/accept/decline/cancel requests, duplicate prevention, 1-to-1 messaging with HTML escaping, strict `403` 3rd-party participant isolation, unread count increment & mark-read, abuse report + audited admin inspection + `AdminAuditLog`, sender message delete body-scrubbing, and blocking enforcement.
- **`test_pit_stop_and_admin.py` PASSED:** Verified RBAC `401/403`, zero-code 3-retailer onboarding, Fernet credential encryption (never leaked in plaintext), JSON/CSV/XML multi-retailer import merging identical MOZA R5 Bundle into 1 canonical product while keeping standalone R5 wheelbase, R9 V2, SR-P, and SR-P Lite separate, dry-run preview & `ProductMatchingReview` queue resolution, re-import price update without duplication, `302` affiliate & non-affiliate click redirects, >14d stale offer detection, commission report import separating clicks vs conversions vs confirmed sales, and pausing a retailer hiding offers while preserving click history.

## 10. Frontend Build & Live Browser E2E QA Results
- **`tsc --noEmit`:** 0 errors.
- **`next build`:** All 17 routes compiled cleanly (`/`, `/drivers`, `/drivers/[slug]`, `/drivers/onboarding`, `/drivers/portal`, `/pit-stop`, `/pit-stop/[slug]`, `/admin`, etc.).
- **Live Browser E2E QA (`http://127.0.0.1:3000`, host-verified):**
  - Desktop `1440×900` `/`, `/drivers` (6 directory cards + honest iRacing notice), `/pit-stop` (disclosure + honest empty state), `/admin` (Local Dev Owner login, all 7 tabs, 8 Indian prospects strictly labelled `Prospect`, separated Affiliate Analytics counters, Social Moderation privacy banner, clean Sign Out): **ALL PASS**, `0` console errors, `0` HTTP 4xx/5xx errors, `0` horizontal overflow.
  - Mobile `390×844` `/drivers` & `/pit-stop`: **ALL PASS**, clean single-column responsive layout, `0` horizontal overflow.

## 11. Honest External Provider Status (Mocked vs Live)
- **Tested with automated mocks / local QA sessions:** Steam `GetOwnedGames` multi-simulator sync, private Steam library response, Steam 503 outage, local QA driver accounts, local Dev Owner session, sample retailer JSON/CSV/XML feeds.
- **Requires real external keys/approvals in `.env` when you are ready:**
  - `STEAM_WEB_API_KEY`: Free key from `https://steamcommunity.com/dev/apikey` enables live Steam display name, avatar, and public game-library sync for real Steam accounts.
  - `IRACING_CLIENT_ID` / `IRACING_CLIENT_SECRET`: Currently paused by iRacing for new third-party applications; adapter is ready once iRacing reopens registration.
  - `DISCORD_CLIENT_ID` / `DISCORD_CLIENT_SECRET`: Optional Discord OAuth2 verification badge; Discord Social SDK friend requests require Discord Developer Portal application review.

## 12. Local Preview Server URLs (Always Running)
- **Website Homepage:** `http://127.0.0.1:3000`
- **Drivers Network & Simulator Directories:** `http://127.0.0.1:3000/drivers`
- **Driver Portal (Sim Sync, Friends & Private Chat):** `http://127.0.0.1:3000/drivers/portal`
- **ASRT Pit Stop Comparison Marketplace:** `http://127.0.0.1:3000/pit-stop`
- **Private Owner Admin Control Centre:** `http://127.0.0.1:3000/admin`
- **FastAPI Backend Health & OpenAPI Docs:** `http://127.0.0.1:8000/api/v1/health` and `http://127.0.0.1:8000/api/docs`

## 13. Non-Programmer Local Testing Checklists

### Checklist A — Testing Steam Login & Simulator Sync
1. Open `http://127.0.0.1:3000/drivers`.
2. Click **Sign in with Steam (Official OpenID)** to test real Steam login (or expand **Local Dev Testing** to test locally without Steam).
3. Complete the 5-step onboarding wizard and enable public profile visibility in Step 4.
4. In `/drivers/portal`, open **Simulators & Sync**:
   - Click **Sync Steam Library** (if `STEAM_WEB_API_KEY` is in `apps/api/.env` and your Steam Game Details are Public, ACC/AC/LMU/iRacing appear automatically with hours).
   - Toggle **No Hesi (Assetto Corsa Community)** to see it attach strictly under `AC`.

### Checklist B — Testing ASRT Friends & Private Chat Locally
1. In one browser window, open `http://127.0.0.1:3000/drivers`, expand **Local Dev Testing**, create `Driver One` (ID `111111`), complete onboarding with **Public Profile** checked.
2. In a second private/incognito window, create `Driver Two` (ID `222222`) and complete onboarding.
3. From `Driver Two`, open `http://127.0.0.1:3000/drivers`, click `Driver One`'s card to open `/drivers/<slug>`, and click **Add Friend**.
4. Switch back to `Driver One`'s `/drivers/portal` -> **Friends & Requests** tab -> click **Accept**.
5. Click **Chat** to open **Private Chat** and exchange live messages between both windows (test deleting a message or reporting a message too!).

### Checklist C — Onboarding a Retailer & Importing a Product Feed (Zero Code)
1. Open `http://127.0.0.1:3000/admin` and click **Start Local Dev Owner Session** (or sign in with your owner email/password).
2. Open the **Pit Stop Retailers** tab:
   - Click any Indian prospect button (e.g., `+ RaceSims (Prospect)`) OR fill in **Add New Retailer** (check **Test** if experimenting!).
   - Click **Approve Affiliate**, optionally paste an affiliate URL template like `{url}?ref=asrt` and a dummy API key, then click **Save Integration & Encrypt Credentials** (notice the key disappears and shows `Stored (Hidden)`).
   - Click **Dry-Run Match Preview** on the prefilled sample JSON to inspect how the matching engine classifies it, then click **Execute Feed Import**.
3. Open `http://127.0.0.1:3000/pit-stop` to see the live product card, click **Compare All Offers**, and click **Visit Store** to test the central click redirect; then check **Affiliate Analytics** in `/admin` to see the view & click counters increment separately from confirmed sales!
4. Remember to click **Pause** on any test retailer afterward so your live Pit Stop stays clean.

## 14. Known Limits & Intentional Non-Goals
- Local development currently uses SQLite (`apps/api/asrt_dev.db`) because Docker/PostgreSQL are not installed locally; PostgreSQL 16 remains mandatory in production.
- WebSocket chat uses lightweight in-process connection state (`SocialConnectionManager`), ideal for single-worker local & Oracle Ampere A1 deployments (easily extensible to Redis pub/sub when scaling horizontally).
- No Oracle Cloud files or remote servers were touched.

## 15. Mandatory Recurring Cost Impact
- **\$0.00 / month** — zero paid APIs, SaaS chat services, search services, or paid hosting dependencies were introduced.

## 16. Ready for Owner Hands-On Review
All code, migrations, tests, and local preview servers are live and verified. Once you finish testing locally and approve, we can proceed to your next planned public page or Oracle deployment when you say the word.
