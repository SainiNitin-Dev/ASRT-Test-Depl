# ASRT Platform — System Architecture

## 1. High-Level Topology

ASRT Platform is designed as a decoupled, service-ready monorepo:

- **`apps/web` (Next.js App Router + React + TypeScript + Tailwind CSS + Framer Motion + Three.js)**
  - Public motorsport website (SSR + dynamic CMS hydration).
  - Private Owner Admin Control Centre (`/admin`) for non-technical site, visual, media, and content management.
  - Consumes `apps/api` over typed REST APIs; never embeds secrets in browser code.
- **`apps/api` (Python FastAPI + SQLAlchemy 2.0 + Alembic + Pydantic v2)**
  - Authoritative business logic, RBAC, CMS engine, versioned publishing, audit logging, and Steam/Discord auth endpoints.
  - Exposes versioned REST APIs (`/api/v1/...`) and webhook management for external services.
  - Persistent background job & scheduler layer designed for Redis + ARQ (with clean non-blocking fallback when Redis is absent in minimal local dev).
- **Database (PostgreSQL 16 primary; SQLite dev fallback)**
  - All ORM models and Alembic migrations target PostgreSQL 16 as the production standard.
  - Local development supports SQLite via `DATABASE_URL=sqlite+aiosqlite:///./asrt_dev.db` so contributors without Docker/PostgreSQL can run the full stack immediately.
- **Future `services/arc-bot` (Independent Service)**
  - Communicates strictly through authenticated service tokens (`ApiServiceToken`) and signed webhooks (`WebhookEndpoint`).
  - **Hard Independence Rule:** The website and API never depend on ARC being online.
- **Future `services/ai-services` (Modular AI Providers)**
  - Pluggable provider interface (`PortraitGenerationProvider`) so free/local/open-source or explicitly approved paid providers can be attached later without coupling core application logic.

---

## 2. Security & Governance Boundaries

- **Zero hardcoded secrets:** All secrets live in `.env` (excluded via `.gitignore`).
- **Role-Based Access Control (RBAC):** `owner`, `admin`, `editor`, `steward`, `driver`, and `service_bot` scopes enforced server-side.
- **Audit Logging:** Every owner/staff mutation writes an immutable `admin_audit_logs` record (actor, action, entity type, entity ID, diff metadata, timestamp).
- **Steam OpenID 2.0:** Strictly server-side verification against `https://steamcommunity.com/openid/login`. Establishes SteamID64 ownership only — never fabricates game library ownership or playtime.
- **Discord OAuth2:** Server-side authorization code exchange with CSRF `state` token for linking Discord accounts to verified driver profiles.
- **Privacy by Default:** Private contact channels, unapproved portraits, and unpublished driver fields are never exposed by public APIs.

---

## 3. Data Integrity Rules

1. **No Fabricated Entities:** The platform never invents drivers, Sim Shepherds roster entries, partners, collaborators, sponsors, race results, or Pit Stop prices.
2. **Explicit Provenance:**
   - Driver simulator stats separate `verified`, `self_declared`, and `unavailable` states with source attribution.
   - ASRT Pit Stop listings record `source_type` (`manual_approved`, `partner_feed`, `affiliate_feed`, `retailer_api`), `price_inr`, `availability_status`, `product_url`, and `last_checked_at`.
3. **AI Driver Portrait Safety:**
   - Original uploaded photographs are stored immutably in `media_assets` and never overwritten.
   - Generated portraits remain in `preview_ready` state until explicitly approved by the driver (`approved_by_driver_at`).
4. **No Unauthorized Scraping:** External services such as LMU RaceControl are never scraped in violation of their terms.

---

## 4. Hosting & Cost Transparency

All core platform components are **100% free and open source**:
- Next.js, React, Tailwind CSS, Framer Motion, Three.js
- FastAPI, SQLAlchemy, Alembic, PostgreSQL, Redis, ARQ
- Docker / Docker Compose

**Future optional / external considerations (identified transparently, none activated silently):**
- Production cloud hosting (e.g., VPS/Docker host + managed PostgreSQL + S3-compatible object storage like Cloudflare R2 or MinIO) will have infrastructure hosting costs when deployed publicly.
- Future AI Driver Portrait generation will either require a self-hosted GPU worker (open-source models) or an explicitly user-approved paid image API.
- Transactional email (newsletter/enquiries) will require an SMTP or email provider configured by the owner when enabled.
