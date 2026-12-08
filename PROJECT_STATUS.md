# ASRT Platform — Project Status

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Current Milestone:** Local Experience Milestone — Official Steam OpenID, 5-Step Driver Onboarding, 13-Module Driver Portal & Admin Review APIs (Implemented & Verified Locally; Oracle Deployment Postponed Until Full Local Approval)  
**Next Milestone:** Awaiting your hands-on local review of Page 01 Homepage & the new Steam Sign-In / Driver Onboarding / Driver Portal before moving to the next public page or Owner Admin Control Centre UI.

---

## 1. Completed & Verified Work

### Milestone 1 (Preserved Intact)
- Monorepo established at `E:\ASRT-Platform` with clean Git history on `main`.
- FastAPI backend + **25-table** PostgreSQL-compatible SQLAlchemy 2.0 schema + Alembic initial migration (`0d7c1842b220_initial_asrt_schema.py`).
- Next.js 15 + React 19 + TypeScript + Tailwind CSS + Framer Motion + Three.js motorsport design system and 9-section CMS-driven Homepage (zero fabricated drivers, partners, sponsors, results, or deals).

### Milestone 1.5 — Audit Remediation & Free Self-Hosted Foundation
- **Local Audit Completed Honestly:**
  - Verified live local API uses SQLite dev fallback (`apps/api/asrt_dev.db`, preserved untouched).
  - Corrected schema table count from 21 to **25** exact verified tables.
  - Documented earlier `pytest` failure (`ModuleNotFoundError: app` -> fixed via `pythonpath = .`) and `npm.ps1` execution-policy failure (fixed via `npm.cmd`).
- **Frontend Dependency Advisories Resolved:**
  - Inspected 2 transitive `postcss <= 8.5.22` advisories via `npm audit --json`.
  - Upgraded `postcss` to `^8.5.34` with npm `overrides: { "postcss": "$postcss" }` without breaking Next.js 15 -> **`npm audit` now reports `0 vulnerabilities`**.
  - Enabled `output: "standalone"` in `apps/web/next.config.ts`; verified `tsc --noEmit` (0 errors) and `next build` (13/13 routes compiled in 2.6s).
- **Backend Production Security & Scalability Hardening:**
  - Production fail-fast startup validation (`Settings.validate_production_readiness()`): strictly forbids SQLite fallback, missing/placeholder/`<32`-char JWT secrets, wildcard CORS, and weak dev DB passwords in `production`.
  - Added PostgreSQL connection pooling (`pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`, `pool_recycle=1800`) and bounded pagination (`limit`/`offset`) on public listing endpoints.
  - Added `SecurityHeadersMiddleware`, `RequestSizeLimitMiddleware` (1 MB JSON / 10 MB uploads -> `413`), `RateLimitMiddleware` (`429` + `Retry-After`), and magic-byte + MIME file upload validation (`apps/api/app/core/uploads.py`).
  - Expanded independent ARC Discord Bot & AI foundation: SHA-256 scoped `ApiServiceToken` authentication (`require_service_token`), HMAC-SHA256 webhook signing/verification, owner-protected webhook registration with immutable `admin_audit_logs`, and 12 defined integration events.
  - Added lightweight open-source background scheduler (`apps/api/app/worker.py`) for scheduled article/page publishing.
  - **Test Suite Expanded & Verified:** **17/17 `pytest` tests passing** (including clean empty-DB Alembic 25-table migration + isolated SQL dump, SHA-256 checksum, and isolated verification DB restore!).
- **Hardened Self-Hosted Docker, HTTPS & Recovery Stack Created:**
  - Multi-stage ARM64/AMD64 non-root Dockerfiles (`apps/api/Dockerfile`, `apps/web/Dockerfile`) with built-in `HEALTHCHECK`.
  - Hardened `docker-compose.yml`: PostgreSQL 16 and Redis 7 isolated on `internal: true` network `asrt_data` with **zero host ports exposed**; required strong env secrets (zero fallback passwords); resource limits totaling 4.22 GB RAM for 2 OCPU / 12 GB Oracle Ampere A1; log rotation (`10m` x `5`); `restart: unless-stopped`; Caddy 2.9 reverse proxy on ports `80/443` ONLY.
  - Created `infra/caddy/Caddyfile`, `infra/scripts/audit-oracle.sh`, `deploy-oracle.sh`, `backup.sh`, `restore-verify.sh`, `duckdns-update.sh`, `infra/systemd/asrt-platform.service`, `infra/cron/asrt-backup.cron`, `docker-compose.dev.yml`, and `.env.production.example`.
- **All 7 Required Reports Authored:**
  - `INFRASTRUCTURE_STATUS.md`, `COST_AND_DEPENDENCY_AUDIT.md`, `SECURITY_AUDIT.md`, `DEPLOYMENT_GUIDE.md`, `BACKUP_AND_RECOVERY.md`, `docs/ARCHITECTURE.md`, and `PROJECT_STATUS.md`.

---

## 2. Blocked / Pending External Verification

| Item | Status | Exact Reason & Required Owner Action |
| :--- | :--- | :--- |
| **Oracle Always Free Read-Only Audit & Deployment** | **Blocked** | `arv-pas` (`opc@130.210.120.221:22`) timed out on TCP SYN (ports 22, 80, 443, and ICMP all timed out). Local key `C:\Users\PC\Documents\oracle-pas-new-key` exists with clean NTFS ACLs. Owner must verify instance state & IP in OCI Console and allow TCP port 22 from `103.27.51.88/32` (never `0.0.0.0/0`). |
| **Live PostgreSQL 16 Container Migration, Persistence & `pg_restore` Drill** | **Blocked** | Neither Docker nor PostgreSQL is installed locally (not installed without approval), and Oracle SSH is blocked. Will run immediately once Oracle SSH is reachable. |
| **External Public HTTPS (Caddy + Let's Encrypt)** | **Requires Owner Action** | Needs a free DuckDNS subdomain (or existing owned domain) pointed at the Oracle public IP, plus OCI ingress ports `80` and `443` opened when ready. |

---

## 3. Exact Monthly Mandatory Cost

- **\$0.00 / month** (see `COST_AND_DEPENDENCY_AUDIT.md`).

---

## 4. Next Recommended Action

1. Check your Oracle Always Free instance in OCI Console (confirm **Running**, confirm public IP, restrict TCP port 22 to `103.27.51.88/32`).
2. Register a free DuckDNS subdomain (e.g., `asrt-platform.duckdns.org`) pointed at your Oracle IP (or provide an existing domain you own).
3. Reply once SSH is reachable — I will run the **read-only** Oracle audit (`infra/scripts/audit-oracle.sh`) first, show you the exact live hardware & existing services on the box, and proceed with authorised deployment, PostgreSQL verification, backup/restore drill, and live external HTTPS testing.
