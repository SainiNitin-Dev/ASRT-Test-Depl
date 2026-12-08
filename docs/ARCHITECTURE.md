# ASRT Platform — System Architecture

**Last Updated:** 2026-12-09  
**Target Deployment:** Self-hosted Docker Compose on Oracle Cloud Always Free (Ampere A1 ARM64, target 2 OCPU / 12 GB RAM / ~200 GB boot volume), with **\$0.00 mandatory recurring monthly cost** and 100% portability to any Linux host.

---

## 1. Self-Hosted Network & Service Topology

```text
Internet (HTTPS 443 / HTTP 80 ONLY)
        │
        ▼
┌───────────────────────────────────────────────────────┐
│  asrt-caddy (Caddy 2.9 Alpine — ports 80 & 443 ONLY)  │
│  • Auto Let's Encrypt TLS + HSTS + Security Headers   │
│  • Rotating JSON Access Logs                          │
└──────────────┬───────────────────────────┬────────────┘
               │ (asrt_edge bridge)        │
       /api/*  ▼                           ▼  /*
┌──────────────────────────┐    ┌──────────────────────────┐
│  asrt-api (FastAPI, 2w)  │    │  asrt-web (Next.js 15    │
│  • Non-root UID 1001     │    │  standalone, UID 1001)   │
│  • Rate limit & 1MB/10MB │    │  • SSR + CMS Hydration   │
│  • Fail-fast prod guards │    │  • Zero browser secrets  │
└──────────────┬───────────┘    └──────────────────────────┘
               │
               │ (asrt_data — Docker internal: true, ZERO host ports)
    ┌──────────┼──────────────────┬────────────────────────┐
    ▼          ▼                  ▼                        ▼
┌─────────┐ ┌─────────┐   ┌──────────────┐        ┌─────────────────┐
│postgres │ │ redis 7 │   │ asrt-worker  │        │ Persistent Vols │
│16-alpine│ │256MB cap│   │ (asyncio     │        │ • asrt_pgdata   │
│(25 tbls)│ │pass req │   │  scheduler)  │        │ • asrt_media    │
└─────────┘ └─────────┘   └──────────────┘        │ • asrt_caddy_*  │
                                                  └─────────────────┘
```

### Hard Architectural Boundaries
- **Only Caddy touches public ports `80` and `443`.** PostgreSQL (`5432`), Redis (`6379`), FastAPI (`8000`), and Next.js (`3000`) have **zero** public host port bindings.
- **Database Isolation:** `postgres` and `redis` live solely on Docker network `asrt_data` (`internal: true`).
- **Production Database Enforcement:** FastAPI's `Settings.validate_production_readiness()` refuses startup in `ASRT_ENV=production` if `DATABASE_URL` points to SQLite, if `JWT_SECRET_KEY` is weak/placeholder, if `CORS_ORIGINS` uses wildcards, or if default dev passwords are present. SQLite (`apps/api/asrt_dev.db`) is strictly restricted to local development.
- **Website Independence Guarantee:** The public website (`asrt-web` + `asrt-api` + `asrt-postgres`) continues operating cleanly if `asrt-worker`, future `services/arc-bot`, or future `services/ai-services` are offline.

---

## 2. Database Layer (25 PostgreSQL Tables)

All 25 tables are modeled with SQLAlchemy 2.0 in `apps/api/app/models/` and managed via Alembic (`apps/api/alembic/versions/0d7c1842b220_initial_asrt_schema.py`):
- **Identity, RBAC & Security (3):** `users`, `admin_audit_logs`, `api_service_tokens`
- **Owner CMS & Versioning (6):** `brand_settings`, `navigation_items`, `media_assets`, `site_pages`, `page_sections`, `page_versions`
- **Drivers & Modular AI Portraits (3):** `driver_profiles`, `driver_simulator_profiles`, `driver_portrait_jobs`
- **Independent Directories (3):** `partners`, `collaborators`, `sponsors`
- **Racing Operations (4):** `racing_events`, `event_entries`, `race_results`, `championship_standings`
- **News, Enquiries & ASRT Pit Stop (4):** `news_articles`, `newsletter_subscribers`, `contact_enquiries`, `pit_stop_deals`
- **ARC Bot & Automation Webhooks (2):** `webhook_endpoints`, `webhook_deliveries`

Production SQLAlchemy connection pooling is configured in `apps/api/app/core/database.py` (`pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`, `pool_recycle=1800`) alongside bounded pagination (`limit`/`offset`) on public listing endpoints.

---

## 3. Security & Governance Model

- **Zero secrets in Git:** Enforced via `.gitignore` and verified via `git ls-files`.
- **Fail-Fast Production Startup:** Rejects SQLite fallback, short/placeholder JWT secrets, wildcard CORS, and weak dev DB passwords.
- **Defense-in-Depth Middleware (`apps/api/app/core/middleware.py`):**
  - Security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) plus Caddy HSTS.
  - Payload caps (`1 MB` JSON, `10 MB` upload routes -> HTTP `413`).
  - Tiered rate limiting (`10/min` owner login, `15/min` public writes, `120/min` general -> HTTP `429` + `Retry-After`).
- **Upload Validation (`apps/api/app/core/uploads.py`):** MIME allowlist + magic-byte signature verification (JPEG/PNG/WebP/MP4) + max size enforcement + UUID filename sanitization while preserving originals.
- **RBAC & Immutable Audit Trail:** Owner/Admin/Editor/Steward roles enforced server-side; every admin mutation records an entry in `admin_audit_logs`.
- **Non-Root Containers & Log Rotation:** Both app containers run as UID `1001` with `no-new-privileges:true` and Docker `json-file` log rotation (`10m` x `5`).

---

## 4. Future Independent Services (ARC Discord Bot & Modular AI)

### ARC Discord Bot (`services/arc-bot`, Future Milestone)
- Connects strictly as an independent external/containerized client via:
  - Scoped SHA-256 hashed service tokens (`Authorization: Bearer asrt_svc_...`) enforced by `require_service_token(scope)` (`GET /api/v1/integrations/arc/ping`, `GET /api/v1/integrations/arc/events`).
  - HMAC-SHA256 signed webhooks (`POST /api/v1/integrations/admin/webhooks`, `sign_webhook_payload`) supporting 12 defined events: `driver.approved`, `driver.verified`, `driver.discord_linked`, `event.announced`, `event.registration_opened`, `event.registration_confirmed`, `event.reminder`, `results.published`, `news.published`, `partner.published`, `sponsor.published`, and `staff.notified`.
- Admin endpoints remain strictly protected behind Owner/Admin JWT authentication.

### Modular AI Services (`services/ai-services`, Future Milestone)
- `apps/api/app/services/portrait_provider.py` abstracts portrait generation behind `PortraitGenerationProvider` (`AI_PORTRAIT_PROVIDER=disabled` by default).
- **Resource Protection Rule:** CPU-heavy diffusion inference is **not** run on the Oracle 2-OCPU Ampere A1 VM unless explicit benchmarking proves it will not degrade website availability. Future AI workloads can plug into a self-hosted GPU worker or explicitly approved provider without changing core app code.

---

## 5. Related Operational Documents

- [INFRASTRUCTURE_STATUS.md](../INFRASTRUCTURE_STATUS.md)
- [COST_AND_DEPENDENCY_AUDIT.md](../COST_AND_DEPENDENCY_AUDIT.md)
- [SECURITY_AUDIT.md](../SECURITY_AUDIT.md)
- [DEPLOYMENT_GUIDE.md](../DEPLOYMENT_GUIDE.md)
- [BACKUP_AND_RECOVERY.md](../BACKUP_AND_RECOVERY.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [DESIGN_SYSTEM.md](./DESIGN_SYSTEM.md)
