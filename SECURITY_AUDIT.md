# ASRT Platform — Security Audit Report

**Last Updated:** 2026-12-09  
**Audit Scope:** Local `E:\ASRT-Platform` codebase, dependencies, Docker/Caddy infrastructure configs, database access model, API middleware, authentication/RBAC, and Oracle SSH connectivity.

---

## 1. Findings & Remediations Completed

| ID | Area | Finding (Initial Milestone 1 State) | Severity | Remediation Implemented | Verification Status |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **SEC-01** | API Secrets | `apps/api/app/core/config.py` allowed a default `CHANGE_ME_...` `jwt_secret_key` without blocking production startup. | **Critical** | Added `Settings.validate_production_readiness()` invoked in FastAPI lifespan startup; refuses boot in `production` if `JWT_SECRET_KEY` is missing, contains `CHANGE_ME`, or is `< 32` chars. | **Locally Tested** (`pytest` PASS) |
| **SEC-02** | Production Database Guard | Production could accidentally run against local SQLite fallback if `DATABASE_URL` was omitted or misconfigured. | **High** | `validate_production_readiness()` strictly forbids SQLite URLs and known weak DB passwords when `ASRT_ENV=production`. | **Locally Tested** (`pytest` PASS) |
| **SEC-03** | Public DB & Redis Ports | Initial `docker-compose.yml` mapped `5432:5432` and `6379:6379` on `0.0.0.0` with fallback passwords (`asrt_local_dev_password`). | **Critical** | Removed all host port bindings from `postgres` and `redis`, isolated them on Docker `internal: true` network `asrt_data`, required `${POSTGRES_PASSWORD:?}` and `${REDIS_PASSWORD:?}`, and enabled Redis `--requirepass`. | **Implemented** *(Oracle runtime verification pending SSH)* |
| **SEC-04** | Frontend npm Advisories | `npm audit` reported 2 advisories (1 moderate, 1 high) in transitive `postcss <= 8.5.22` bundled under `next`. | **High (Build-time)** | Upgraded `postcss` to `^8.5.34` with npm `overrides: { "postcss": "$postcss" }` without breaking Next.js 15. | **Locally Tested** (`npm audit` -> **0 vulnerabilities**, `tsc` & `next build` PASS) |
| **SEC-05** | Rate Limiting & Payload DoS | No rate limiting on login/public write routes; no request payload size cap. | **High** | Added `RateLimitMiddleware` (10 req/min on owner login, 15 req/min on public writes, 120 req/min general; returns `429` + `Retry-After`) and `RequestSizeLimitMiddleware` (1 MB JSON / 10 MB upload -> `413`). | **Locally Tested** (`pytest` verified `429` & `413`) |
| **SEC-06** | Security Headers & OpenAPI Exposure | Baseline HTTP security headers absent; Swagger `/api/docs` remained enabled even in production. | **Medium** | Added `SecurityHeadersMiddleware` (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), Caddy HSTS/header hardening, and disabled `/api/docs` + `/api/openapi.json` when `ASRT_ENV=production`. | **Locally Tested** (`pytest` PASS) |
| **SEC-07** | File Upload Validation | Upload validation rules were not yet enforced in reusable code. | **Medium** | Implemented `apps/api/app/core/uploads.py` validating MIME allowlist, magic-byte signatures (JPEG/PNG/WebP/MP4), max size (8 MB image / 50 MB video), and UUID filename sanitization. | **Locally Tested** (`pytest` PASS) |
| **SEC-08** | Container Privileges | Initial Dockerfiles ran processes as root inside containers. | **Medium** | Updated both `apps/api/Dockerfile` and `apps/web/Dockerfile` to multi-stage builds running as dedicated non-root UID `1001` users (`asrt` / `nextjs`) with `no-new-privileges:true` in Compose. | **Implemented** *(Container runtime check pending Docker/Oracle)* |
| **SEC-09** | CORS Policy | Needed strict verification against wildcard CORS in production. | **Medium** | `validate_production_readiness()` rejects `*` or empty `CORS_ORIGINS` in production; `docker-compose.yml` pins CORS strictly to `https://${ASRT_DOMAIN}`. | **Locally Tested** (`pytest` PASS) |
| **SEC-10** | ARC Bot & Admin Isolation | Needed verified separation between Owner admin endpoints and scoped ARC bot tokens. | **Medium** | Implemented `require_service_token(scope)` using SHA-256 hashed tokens in `api_service_tokens`, HMAC-SHA256 webhook signing (`sign_webhook_payload`), RBAC `401/403` guards, and immutable `admin_audit_logs`. | **Locally Tested** (`pytest` PASS) |

---

## 2. Secret Handling & Git Hygiene Audit

- **Git Tracking Audit (`git ls-files`):** Confirmed ONLY `.env.example`, `.env.production.example`, and `apps/web/.env.example` are tracked. Real `.env`, `.env.local`, and `*.db` files are ignored by `.gitignore`.
- **Private SSH Key Audit (`C:\Users\PC\Documents\oracle-pas-new-key`):** Verified file existence (`399` bytes) and restrictive Windows NTFS ACLs (`Administrators:F`, `SYSTEM:F`, `ARADHYA\PC:M`). Key contents were **never** read, printed, or logged.
- **Password Hashing:** `bcrypt` via `passlib` (`bcrypt==4.2.1`) for user passwords; SHA-256 hashing for high-entropy `asrt_svc_...` API tokens and `whsec_...` webhook secrets (raw tokens returned once at creation and never stored in plaintext).

---

## 3. Exposed Network Ports Policy (Oracle Deployment Target)

| Port | Exposure Policy | Purpose |
| :--- | :--- | :--- |
| `22/tcp` | **Restricted to Owner IP `/32` ONLY** (currently `103.27.51.88/32`) — **NEVER `0.0.0.0/0`** | SSH administration (key-only; disable password SSH login) |
| `80/tcp` | Public (`0.0.0.0/0`) | ACME HTTP-01 challenge + automatic redirect to HTTPS 443 |
| `443/tcp` | Public (`0.0.0.0/0`) | HTTPS public web & `/api/*` via Caddy |
| `5432/tcp` | **CLOSED / INTERNAL ONLY** | PostgreSQL inside Docker `asrt_data` (`internal: true`) |
| `6379/tcp` | **CLOSED / INTERNAL ONLY** | Redis inside Docker `asrt_data` (`internal: true`) |
| `3000/tcp`, `8000/tcp` | **CLOSED / INTERNAL ONLY** | Next.js & FastAPI reachable solely via Caddy on `asrt_edge` |

---

## 4. Remaining Security Items (Pending Oracle SSH Access)

1. **Live Oracle Host Firewall & Open Ports Audit:** Must run `infra/scripts/audit-oracle.sh` once SSH connects to verify no unexpected public ports exist from previous projects.
2. **External HTTPS / TLS Verification:** Must validate real Let's Encrypt certificate chain, HSTS header, and HTTP->HTTPS redirect from outside the server once Caddy is live with DNS.
3. **Host OS Hardening Verification:** Confirm `PasswordAuthentication no` in `/etc/ssh/sshd_config`, unattended security updates (`dnf-automatic` / `unattended-upgrades`), and `fail2ban` status on Oracle without disrupting existing services.
4. **Redis-Backed Distributed Rate Limiting:** Current `RateLimitMiddleware` uses per-worker in-memory sliding windows (sufficient for initial launch with 2 Uvicorn workers; upgrade to Redis-backed counter if scaling horizontally across multiple nodes).
