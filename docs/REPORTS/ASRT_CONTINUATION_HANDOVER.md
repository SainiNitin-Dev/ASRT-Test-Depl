# ASRT Platform — Master Engineering Continuation Handover

**Generated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Git Branch:** `main`  
**Verified Baseline Commit:** `be192f7` (*"Visual rework: original ASRT Split-Apex vector identity, official simulator media & logos, real CC hardware photos, and 5-destination bento"*)  
**Source Code Modified During This Handover:** **NONE** (documentation handover only; working tree preserved cleanly).

---

## 1. Repository, Runtime & Service State

- **Active Local Preview Servers (Keep Running During Dev):**
  - **Next.js 15 Frontend (Production Build):** `http://127.0.0.1:3000` (`28` routes including `/icon.svg`)
  - **FastAPI Backend:** `http://127.0.0.1:8000` (`GET /api/v1/health` -> `status: ok`, `database_dialect: sqlite-dev-fallback`, running with `ENABLE_LOCAL_DEV_AUTH_HELPERS=true` for local loopback QA only)
- **Active Local Database:** SQLite dev fallback at `E:\ASRT-Platform\apps\api\asrt_dev.db` (**DO NOT delete or overwrite**). Production strictly forbids SQLite (`Settings.validate_production_readiness()`).
- **Local Toolchain Verified:** Python `3.12.10` (`apps/api/.venv`), Node.js `v26.14.0`, npm, Git `2.56.1`, OpenSSH `9.5p2`. Docker Desktop, PostgreSQL 16, and `oci` CLI are **not** installed locally.
- **Environment Files Audited (Key Names Only — Zero Secrets Exposed):**
  - `apps/web/.env.local`: `NEXT_PUBLIC_API_URL=SET`, `API_INTERNAL_URL=SET`
  - Root `.env` and `apps/api/.env`: **Not yet created** (backend currently runs on dev defaults from `apps/api/app/core/config.py`). Templates exist at `.env.example` and `.env.production.example`.

---

## 2. Files & Functions Already Audited (Do Not Repeat)

- **Git History & Tree:** `git status`, `git log -8`, full file inventory across `apps/api`, `apps/web`, `infra/`, `docs/`.
- **Backend Core & Config:** `apps/api/app/core/config.py` (L1–169), `apps/api/app/core/access_policy.py` (function map), `apps/api/app/worker.py` (L1–91).
- **Backend Services:** `apps/api/app/services/steam.py` (L1–194), plus function inventories for `auth.py`, `sim_sync.py`, `discord_bot.py`, `email_service.py`, and `marketplace.py`.
- **All 12 API Routers (`apps/api/app/api/v1/`):** `admin_content.py`, `admin_drivers.py`, `admin_platform.py`, `auth.py`, `cms.py`, `driver_portal.py`, `email_system.py`, `health.py`, `integrations.py`, `marketplace.py`, `public.py`, `social.py`.
- **All 45 SQLAlchemy Models across 11 Files (`apps/api/app/models/`):**
  - `cms.py`: `MediaAsset`, `BrandSettings`, `NavigationItem`, `SitePage`, `PageSection`, `PageVersion`
  - `content.py`: `NewsArticle`, `NewsletterSubscriber`, `ContactEnquiry`, `PitStopDeal`
  - `directory.py`: `Partner`, `Collaborator`, `Sponsor`
  - `drivers.py`: `DriverProfile`, `DriverSimulatorProfile`, `DriverProviderSyncJob`, `DriverPortraitJob`, `TeamMembershipRequest`, `DriverNotification`
  - `email_system.py`: `EmailSenderConfig`, `EmailCampaign`, `EmailDeliveryLog`
  - `integrations.py`: `WebhookEndpoint`, `WebhookDelivery`, `DiscordRoleMapping`, `DiscordIntegrationState`
  - `marketplace.py`: `Retailer`, `RetailerIntegration`, `CanonicalProduct`, `RetailerOffer`, `ProductMatchingReview`, `RetailerImportJob`, `AffiliateClickEvent`, `AffiliateCommissionReport`
  - `racing.py`: `RacingEvent`, `EventEntry`, `RaceResult`, `ChampionshipStanding`
  - `social.py`: `Friendship`, `DriverBlock`, `Conversation`, `ConversationParticipant`, `DirectMessage`, `UserReport`
  - `users.py`: `User`, `AdminAuditLog`, `ApiServiceToken`
- **All 7 Alembic Migrations (`apps/api/alembic/versions/`):**
  1. `0d7c1842b220_initial_asrt_schema.py`
  2. `37862f986a7d_homepage_cms_enhancements.py`
  3. `51d33c2e83d5_driver_network_social_and_marketplace.py`
  4. `a4f92c1d8e30_dual_email_discord_membership_staff_shipping.py`
  5. `b7e31a9c4d12_add_pit_shop_public_enabled.py`
  6. `c6060179d097_driver_portal_onboarding_and_.py`
  7. `d4a8e2f7c901_discord_bot_roles_and_state.py`
- **All 26 Frontend Page Routes (`apps/web/src/app/`):** `/`, `/admin`, `/collaborators`, `/collaborators/[slug]`, `/contact`, `/drivers`, `/drivers/onboarding`, `/drivers/portal`, `/drivers/[slug]`, `/email/unsubscribe`, `/email/verify`, `/news`, `/news/[slug]`, `/partners`, `/partners/[slug]`, `/pit-shop`, `/pit-shop/[slug]`, `/pit-stop`, `/pit-stop/[slug]`, `/privacy`, `/racing`, `/racing/[slug]`, `/sim-shepherds`, `/sponsors`, `/sponsors/[slug]`, `/terms` (plus `/icon.svg` and `/_not-found`).
- **Infrastructure & Oracle Audit:** `INFRASTRUCTURE_STATUS.md`, `docker-compose.yml`, `docker-compose.dev.yml`, `infra/caddy/Caddyfile`, `infra/systemd/asrt-platform.service`, `infra/scripts/{audit-oracle,backup,deploy-oracle,duckdns-update,restore-verify}.sh`.

---

## 3. Master Implementation Status Matrix (Truthful Audit)

| # | Area | Status | What Genuinely Exists & Works | What Is Incomplete, Missing, or Blocked |
| :-: | :--- | :---: | :--- | :--- |
| 1 | **Auth, Registration, Steam OpenID & Linking** (`auth.py`, `steam.py`, `driver_portal.py`) | **PARTIAL** | Server-side Steam OpenID 2.0 (`check_authentication`), regex SteamID64 validation, `/auth/steam/login`, `/auth/steam/callback`, `/driver/providers/steam/unlink`, `fetch_steam_public_profile()`, loopback-only dev session guard (`_enforce_local_dev_helper_guard`), JWT cookies, logout. Covered by mocked `pytest`. | No `STEAM_WEB_API_KEY` in `.env` yet (no live Steam browser login test yet). Steam and Discord are still coupled (Discord OAuth requires an existing Steam session; a user cannot yet connect Discord independently without Steam or cleanly unlink/reconnect Steam without losing login). Add explicit OpenID CSRF/nonce state validation on return URL. |
| 2 | **Discord OAuth, Bot, Guild Verification & Roles** (`auth.py`, `discord_bot.py`, `integrations.py`, `access_policy.py`) | **PARTIAL** | Canonical invite `https://discord.gg/PqNvPMYnZ` centrally stored & validated; **live** public Discord Invite API stats (`GET /integrations/discord/community-stats` returns live `ASRT.co` counts: `38` members, `6–7` online); strict server-side Three-State Access Policy (`guest`, `steam_only`, `verified_member`) with TTL fail-closed (`168h`) & revocation; role-hierarchy & anti-staff-elevation checks; Sim Shepherds Discord role sync endpoint. | **Blocked on Owner credentials:** `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, and `sim_shepherd` Role Snowflake ID are not set in `.env`. Live guild verification, live OAuth link/unlink, and live role assignment have only been tested with mocks. Decouple Discord connection from requiring Steam first. |
| 3 | **Automatic Simulator Detection & Driver Profiles** (`sim_sync.py`, `driver_portal.py`, `public.py`, `OnboardingWizardClient.tsx`, `DriverPublicProfileClient.tsx`) | **PARTIAL** | Supports ACC (`805550`), LMU (`2399420`), iRacing (`266410` + `IRacingProviderAdapter` stub), AC (`244210`), and No Hesi under AC; stores ownership, lifetime/recent playtime, last-played, source provenance, and honest unavailable/private states; never scrapes LMU RaceControl. | `OnboardingWizardClient.tsx` still exposes manual simulator selection (`PUT /driver/simulators`), which must be removed per spec (detect automatically from permitted connected sources only). Public profile needs dedicated per-simulator detail view/panel showing explicit field statuses (`Verified`, `Member provided`, `Not connected`, `Unavailable`, `Temporarily unavailable`, `Not permitted`) + short-lived live-reflection cache TTL & graceful stale-vs-outage separation. |
| 4 | **Central Notification Engine & Email** (`worker.py`, `email_service.py`, `email_system.py`, `DriverNotification`) | **PARTIAL** | Dual-sender Email system (`pit_shop` & `community_events`) with subscribe/verify/preferences/unsubscribe, campaign approval, delivery logs (`EmailDeliveryLog`), and scheduled dispatch in `worker.py`; basic in-app `DriverNotification` table. | **Missing Central Notification Engine (§8):** Need unified persistent notification job/delivery tables + service with independent Discord & Email channels, per-simulator opt-in targeting (`ACC`, `LMU`, `iRacing`, `AC/No Hesi`), event-registrant/team/Pit Shop audiences, idempotency keys, exponential-backoff bounded retries, dead-letter handling, channel isolation (email outage never blocks Discord and vice versa), blocked-DM tracking, and Owner delivery analytics UI. |
| 5 | **Events, Registration & Automatic Reminders** (`racing.py`, `admin_content.py`, `driver_portal.py`, `RacingHubClient.tsx`) | **PARTIAL** | `RacingEvent`, `EventEntry`, `RaceResult`, `ChampionshipStanding` models + Admin create/update/results + Driver register/unregister APIs exist. | Missing automatic pre-race reminder scheduling targeting actual registrants, event update/cancellation notification workflows, duplicate-reminder idempotency, registration-window & seat-cap enforcement polish, and explicit timezone handling. |
| 6 | **Pit Shop & Affiliate Workflows** (`marketplace.py`, `admin_platform.py`, `PitStopMarketplaceClient.tsx`) | **PASS (Core) / PARTIAL (Live)** | Global Published/Hidden switch verified end-to-end; conservative product matching, feed test/preview/import, `/go/{offer_id}` affiliate redirect & click logging, `is_offer_stale()`, real CC BY-SA 4.0 hardware photography + 8-category honest empty state. | Needs scheduled offer-expiry/re-sync pass in `worker.py`, Pit Shop promotional opt-in wired into Central Notification Engine, and real approved Indian retailer affiliate feeds (awaiting Owner partnerships). |
| 7 | **Owner Studio & Three-Stage Previews** (`OwnerAdminClient.tsx`, `AdminExtendedModules.tsx`, `HomepageBannerManager.tsx`) | **PARTIAL** | RBAC dashboard, immutable `admin_audit_logs`, Banner Studio with Desktop/Tablet/Mobile previews + focal point/zoom/overlay/rollback, CMS section edit + page versions/rollback, Partners/Collaborators/Sponsors logo upload & brand wall, Discord & Pit Shop controls, Dual Email admin. | Extend Desktop/Tablet/Mobile responsive draft preview beyond Banner Studio to all Owner Studio content editors; add dedicated Notification Engine, Steam health, and system-log panels inside Owner Studio. |
| 8 | **Security, Privacy, Migrations & Config** (`config.py`, `security.py`, `middleware.py`, `uploads.py`, `crypto.py`) | **PASS (Local) / PARTIAL (Scale)** | Production fail-fast startup guards, JWT auth, Fernet credential encryption, security headers, 1 MB/10 MB body limits, magic-byte upload checks, HMAC webhooks, 7 Alembic migrations, account export & deletion. | Rate limiter in `middleware.py` is in-memory per process — upgrade to Redis-backed shared rate limiting + per-provider circuit breakers/timeouts for multi-worker concurrency. Verify all 7 migrations on real PostgreSQL 16 (currently SQLite-tested only). |
| 9 | **Frontend Pages & Visual Rework (`be192f7`)** (`apps/web`) | **PASS** | New architectural Split-Apex `ASRT` vector logo & `/icon.svg`, official ACC/LMU/iRacing/AC screenshots & logos, real CC hardware & esports photos, 5-destination homepage bento, `0` TS errors, `0` npm vulns, `28/28` routes, `0` browser console/hydration/network errors, `0px` overflow (Desktop/Tablet/Mobile). | 3 bespoke scenes intentionally kept on clean zero-face interim images (`asrt-hero-gt3.jpg`, `asrt-network-esports.jpg`, `asrt-sim-shepherds.jpg`) because Gemini image-generation quota was exhausted. **Do NOT use Gemini or paid image APIs.** |
| 10 | **Load Testing (1,500 Concurrent) & Oracle Staging** (`infra/`, `docker-compose.yml`, `tests/`) | **NOT STARTED (Load) / BLOCKED (Oracle)** | **36/36 `pytest` passing** (`12.41s`); SQLite isolated backup & restore verified; hardened `docker-compose.yml`, `Caddyfile`, `backup.sh`, `restore-verify.sh`, `audit-oracle.sh`, `asrt-platform.service` authored. | **Load tests** (`25 → 50 → 100 → 250 → 500 → 1,000 → 1,250 → 1,500` concurrent users) NOT yet written/run. **Oracle SSH (`130.210.120.221:22`)** times out — blocked until Owner updates OCI VCN/NSG ingress for their `/32` IP, verifies instance state, and approves free DuckDNS staging subdomain. |

---

## 4. Known Bugs, Security Risks & Gaps to Address First

1. **In-Memory Rate Limiter (`apps/api/app/core/middleware.py`):** Per-process memory dictionary will not coordinate across multiple Uvicorn workers or survive restarts under 1,500 concurrent users -> move to Redis-backed sliding window with graceful fallback if Redis is down.
2. **Steam ↔ Discord Coupling (`apps/api/app/api/v1/auth.py`):** `discord_oauth_link_start` requires an active Steam-created session; independent connect/disconnect/reconnect and non-destructive unlinking must be supported without trapping the user out of their account.
3. **Manual Simulator Selection Still Present (`apps/web/src/components/drivers/OnboardingWizardClient.tsx`):** Remove manual simulator checkboxes from onboarding so simulators are reflected exclusively from permitted connected providers.
4. **No Unified Central Notification Engine:** Currently `email_service.py` and `DriverNotification` are separate and there is no persistent Discord/Email notification queue with idempotency, retries, dead-letter handling, or per-simulator opt-in targeting.
5. **Local `.env` Not Created Yet:** Create `apps/api/.env` locally (gitignored) when Owner supplies `STEAM_WEB_API_KEY`, `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, and `CREDENTIALS_ENCRYPTION_KEY`. Never commit secrets.

---

## 5. Non-Negotiable Decisions & Constraints (DO NOT VIOLATE)

1. **Preserve Commit `be192f7`:** Keep the Split-Apex `ASRT` vector logo, `/icon.svg`, official ACC/LMU/iRacing/AC screenshots & logos, real CC BY-SA 4.0 hardware/esports photos, 5-destination homepage, and Pit Shop 8-category showcase. Do not redesign or rebuild from scratch.
2. **No Paid Services / No Gemini Image API:** **\$0.00 / month** mandatory cost. Do not call Gemini image generation or any paid API/hosting/domain/tunnel service without explicit Owner approval.
3. **Local-First Development; No Premature Oracle Production Cutover:** Keep Windows PC (`127.0.0.1:3000` & `127.0.0.1:8000`) operational. Oracle may be prepared/staged only after SSH is restored and audited (`audit-oracle.sh`), and **never** cut over to production without explicit Owner approval.
4. **Preserve Existing Data & Tests:** Never delete `apps/api/asrt_dev.db`, never delete migrations, never weaken or remove any of the 36 passing `pytest` tests. Always back up DB before migrations.
5. **Honest External Data Only:** Never fabricate stats, hours, products, prices, sponsors, WEC affiliations, or claim mocked tests are live provider tests. Never scrape LMU RaceControl or retailers. Never ask ordinary members for a Steam Web API key.
6. **Three-State Access Policy & Pit Shop Visibility:** Preserve server-side enforcement of `guest` / `steam_only` / `verified_member` (fail-closed) and global Pit Shop Hidden/Published toggle. Keep website independent of ARC/Discord bot/AI outages.

---

## 6. Exact Next Implementation Sequence (For the Next Coding Agent)

Execute in small, tested, reviewable Git commits — **do not re-audit already inspected files**:

1. **Phase B — Decoupled Steam & Discord Connections:**
   - Inspect `apps/api/app/api/v1/auth.py` (L230–545) and `apps/api/app/api/v1/driver_portal.py` (unlink/connect endpoints).
   - Add explicit CSRF/state nonce to Steam OpenID `return_to`, ensure clean Connect/Disconnect/Reconnect for both Steam and Discord independently (preventing duplicate accounts & takeover), and add real-vs-mocked tests.
2. **Phase C — Automatic Simulator Reflection & Per-Simulator Detail View:**
   - Remove manual simulator selection from `apps/web/src/components/drivers/OnboardingWizardClient.tsx`.
   - Add short-lived cache TTL + provider outage preservation (`Temporarily unavailable` vs `Unavailable` vs `Not connected` vs `Verified`) in `apps/api/app/services/sim_sync.py`.
   - Add dedicated per-simulator detail panel/view in `apps/web/src/components/drivers/DriverPublicProfileClient.tsx`.
3. **Phase D & E — Central Notification Engine + Event Reminders:**
   - Add new Alembic migration (after backing up `asrt_dev.db`) for `notification_preferences`, `notification_jobs`, `notification_deliveries` (with `idempotency_key`, `channel` = `discord` | `email`, `audience_type`, `simulator_key`, `status`, `retry_count`, `next_retry_at`, `dead_letter_reason`).
   - Implement `apps/api/app/services/notification_engine.py` with strict Discord/Email channel isolation, per-simulator opt-in filtering, event-registrant reminders & change/cancellation triggers, blocked-DM recording, and worker loop integration in `apps/api/app/worker.py`.
   - Add pytest suite proving: ACC-only targeting, email outage with Discord succeeding, Discord outage with email succeeding, restart persistence, duplicate prevention, and dead-letter handling.
4. **Phase F — Pit Shop Scheduled Expiry & Opt-In Notifications:**
   - Add periodic offer staleness/expiry pass in `worker.py` and connect approved Pit Shop offer notifications to the Central Notification Engine (opt-in promotional consent only).
5. **Phase G — Owner Studio 3-Stage Responsive Previews & Notification/Health Panels:**
   - Extend Desktop/Tablet/Mobile live draft preview to CMS & content editors in `OwnerAdminClient.tsx` / `AdminExtendedModules.tsx` and surface Notification Engine delivery stats + dead-letter retry controls.
6. **Phase H — Oracle Staging Preparation (Parallel, No Production Cutover):**
   - Once Owner unblocks SSH (`130.210.120.221:22` -> Owner `/32` IP), run read-only `infra/scripts/audit-oracle.sh`, verify 2 OCPU / 12 GB RAM / 200 GB boot volume, test PostgreSQL 16 + Alembic 7+ migrations + Redis + Caddy free DuckDNS HTTPS on staging, and run mobile-data verification with PC off.
7. **Phase I & J — Resilience, Security & 1,500-Concurrent-User Load Testing:**
   - Move rate limiting to Redis + add per-provider circuit breakers (`sim_sync.py`, `discord_bot.py`, `email_service.py`).
   - Create repeatable load-test harness (`scripts/load_test.py` or `k6`) testing `25, 50, 100, 250, 500, 1,000, 1,250, 1,500` concurrent users; record real p50/p95/p99, error rate, CPU, RAM, DB pool, and queue depth honestly; optimise bottlenecks and re-test.
   - Update `docs/REPORTS/MASTER_PLATFORM_FINAL_REPORT.md` and `PROJECT_STATUS.md` for Owner final sign-off.

---

## 7. External Owner Inputs / Credentials Required for Live Provider Testing

| Provider / Area | Required Owner Action | Currently Tested As |
| :--- | :--- | :--- |
| **Steam Web API** | Add server-side `STEAM_WEB_API_KEY` to `apps/api/.env` + test 1 real Steam browser sign-in | Unit & mocked HTTP tests (`pytest`) |
| **Discord Bot & OAuth** | Add `DISCORD_APPLICATION_ID`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, and `sim_shepherd` Role Snowflake ID to `apps/api/.env` (guide: `docs/DISCORD_INTEGRATION_SETUP.md`) | Live public Invite API stats (`38` members); Bot/OAuth mocked in `pytest` |
| **Email SMTP / Sender** | Configure free SMTP credentials in Owner Admin (`Dual Email System`) for `pit_shop` & `community_events` | Mocked/dry-run delivery in `pytest` |
| **Pit Shop Retailers** | Supply approved Indian retailer affiliate feeds / partner CSVs in Owner Admin | Mocked feed import & matching in `pytest` |
| **Oracle Staging SSH & Free DNS** | Verify OCI instance state, allow TCP `22` strictly from Owner `/32` IP, and pick free DuckDNS subdomain | Scripts & Docker Compose authored; live SSH timed out |
