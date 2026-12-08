# ASRT Platform — Cost and Dependency Audit

**Last Updated:** 2026-12-09  
**Financial Objective:** **\$0.00 mandatory recurring monthly cost** using genuinely free, open-source, self-hosted software on existing Oracle Cloud Always Free resources — with zero free-trial traps, zero silent paid APIs, and full portability if any free tier changes in the future.

---

## 1. Component-by-Component Cost & Risk Matrix

| Component | Purpose | Where It Runs | Open Source? | Self-Hosted? | Mandatory Recurring Cost? | Free-Tier Quotas / Restrictions | External Account Required? | Can Unexpectedly Generate Charges? | What Happens When Free Limits Are Reached? | Self-Hosted / Portable Alternative |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :---: | :---: | :--- | :--- |
| **Oracle Cloud Always Free (Ampere A1)** | Host VM running Docker stack (target: 2 OCPU, 12 GB RAM, ~200 GB boot volume) | Oracle Cloud Infrastructure (OCI) | No (Cloud IaaS) | Runs our self-hosted containers | **\$0/mo** *(Always Free)* | Always Free Ampere A1 pool: up to 4 OCPU / 24 GB RAM & 200 GB total block storage across tenancy; 10 TB/mo outbound transfer. **Idle compute instances may be reclaimed by Oracle.** | Yes (OCI account) | **Low if on Free Tier; YES if upgraded to Pay-As-You-Go and exceeding Always Free limits.** Never upgrade/create billable resources without approval. | Idle instances can be stopped/reclaimed; outbound >10 TB/mo blocked or billed if PAYG. | Any Linux VPS / mini-PC / home server via standard `docker-compose.yml` (100% portable). |
| **Next.js 15 + React 19 + Tailwind + Framer Motion + Three.js** | Public website & Owner Control Centre UI | `asrt-web` container on Oracle | Yes (MIT) | Yes | **\$0/mo** | None (MIT open-source software) | No | No | Bounded only by host CPU/RAM. | Self-hosted already. |
| **Python FastAPI + SQLAlchemy 2.0 + Alembic + Uvicorn** | REST API, RBAC, CMS, auth, webhooks | `asrt-api` & `asrt-worker` containers on Oracle | Yes (MIT / BSD) | Yes | **\$0/mo** | None | No | No | Bounded only by host CPU/RAM. | Self-hosted already. |
| **PostgreSQL 16 (`postgres:16-alpine`)** | Primary production relational database (25 tables) | `asrt-postgres` container on Oracle | Yes (PostgreSQL License) | Yes | **\$0/mo** | Bounded only by container memory cap (1.5 GB) and boot volume disk | No | No | Disk full causes write errors (mitigated by 85% disk backup guard & monitoring). | Self-hosted already; standard `pg_dump` moves anywhere. |
| **Redis 7 (`redis:7-alpine`)** | Internal cache & future job queue | `asrt-redis` container on Oracle | Source-available / OSI-adjacent (RSALv2/SSPLv1; Valkey is pure BSD fallback) | Yes | **\$0/mo** | Capped at `256mb` (`allkeys-lru`) inside container | No | No | Evicts least-recently-used cache keys cleanly without crashing. | **Valkey 8** (100% BSD open-source drop-in replacement) or pure Postgres if desired. |
| **Docker Engine & Docker Compose** | Container isolation, resource limits, restarts | Oracle Linux / Ubuntu host | Yes (Apache 2.0) | Yes | **\$0/mo** | Docker Engine CE on Linux is completely free (Docker Desktop commercial licensing applies only to large enterprises on Windows/Mac desktops, NOT Linux servers). | No | No | N/A | Podman + `podman-compose` (100% Apache 2.0). |
| **Caddy 2 (`caddy:2.9-alpine`)** | Reverse proxy, HTTP->HTTPS redirect, automatic TLS renewal, JSON access logging | `asrt-caddy` container on Oracle | Yes (Apache 2.0) | Yes | **\$0/mo** | None | No | No | N/A | Nginx + Certbot (both open source). |
| **Let's Encrypt (ACME)** | Free, trusted public HTTPS TLS certificates | External CA issuing certs to Caddy | Yes (ISRG nonprofit) | Certs stored locally in `asrt_caddy_data` | **\$0/mo** | Rate limit: 50 certs/registered domain/week; 5 duplicate certs/week | Optional email for expiry notices | **No** (no billing exists) | Temporary ACME rate-limit delay (Caddy caches certs persistently to avoid hitting limits). | ZeroSSL free ACME or BuyPass Go ACME. |
| **DuckDNS** *(Recommended initial free DNS)* | Free subdomain (e.g., `asrt-*.duckdns.org`) for valid Let's Encrypt HTTPS | External free DNS | Free community service | No | **\$0/mo** | Up to 5 free subdomains per account; community-run (occasional brief outages possible; no enterprise SLA) | Yes (GitHub/Google/Reddit login) | **No** (donation-supported, no billing) | Subdomain limit (5) or service downtime if DuckDNS has an outage. | Any free DNS (FreeDNS/Afraid.org) or an owner-purchased custom domain later (optional, not required now). |
| **Self-Hosted Media Volume (`asrt_media`)** | Uploaded logos, banners, photos, driver originals | Persistent Docker volume on Oracle boot disk | Yes | Yes | **\$0/mo** | Shares ~200 GB Oracle boot volume with OS, DB, and local backups | No | No | Disk exhaustion if large unoptimized videos accumulate (mitigated by size limits & disk checks). | Self-hosted MinIO S3 or Oracle Always Free 20 GB Object Storage (optional). |
| **Automated Backups (`backup.sh` + `restore-verify.sh` + `cron`)** | Daily PostgreSQL dumps, media tarballs, SHA-256 verification, weekly restore drill | Oracle host + optional free off-server copy | Yes (Bash/cron/pg_dump) | Yes | **\$0/mo** | Local retention capped (14 daily + 4 weekly); refuses run if disk >= 85% | No (optional free off-server remote via `rclone`) | No | Local backup stops at 85% disk to protect live DB; off-server copy prevents single-disk loss. | Periodic pull via `scp`/`rsync` to owner's Windows `E:\` drive (100% free, zero third-party cloud). |
| **Steam OpenID 2.0** *(Future M2)* | Server-side SteamID64 ownership verification | Steam Community OpenID endpoint | External free protocol | Server-side verification in FastAPI | **\$0/mo** | Standard Steam OpenID check; optional Steam Web API key capped at 100,000 calls/day | Steam account (free) for optional Web API key | **No** | Temporary rate limiting if 100k/day exceeded. | No replacement for Steam identity; gracefully degrades if Steam is down. |
| **Discord OAuth2 & Future ARC Bot** *(Future M2/M7)* | Optional Discord account linking & future independent bot | External Discord API + separate future bot container | External free API | Bot will be self-hosted | **\$0/mo** | Discord API rate limits per route | Free Discord Developer App | **No** | Temporary HTTP 429 retry backoff. Website remains 100% independent if Discord/ARC is offline. | Website functions completely without Discord/ARC. |
| **Modular AI Driver Portrait Service** *(Currently `disabled`)* | Future face-preserving motorsport suit portrait generation | Modular external/local worker (NOT on Oracle 2-OCPU CPU) | Modular interface | Optional self-hosted GPU worker later | **\$0/mo** *(disabled by default)* | Zero cost while disabled; CPU inference on Oracle Ampere A1 is too slow for diffusion models | None right now | **No** (provider is hard-set to `disabled`; zero paid APIs connected) | Feature honestly displays "Provider not yet connected" while preserving original photo. | Owner's local GPU PC / self-hosted ComfyUI worker / explicitly approved API later. |
| **Email / Newsletter Dispatch** *(Currently DB opt-in storage only)* | Stores explicit-consent subscribers & unsubscribe tokens | `newsletter_subscribers` table in PostgreSQL | Yes | Yes | **\$0/mo** | No paid SMTP/ESP connected yet; sending bulk mail directly from Oracle port 25 is blocked by OCI by default | None right now | **No** | Subscriptions recorded safely; outbound mailing activates only when owner connects a chosen SMTP/free-tier relay. | Free-tier transactional SMTP (e.g., Brevo 300/day free, subject to owner approval later) or self-hosted relay. |

---

## 2. Exact Monthly Mandatory Cost Summary

| Category | Mandatory Monthly Cost |
| :--- | :---: |
| Compute, RAM, Storage (Existing Oracle Always Free) | **\$0.00** |
| Database (Self-hosted PostgreSQL 16) | **\$0.00** |
| Cache / Queue (Self-hosted Redis 7) | **\$0.00** |
| Reverse Proxy & HTTPS (Caddy + Let's Encrypt + DuckDNS) | **\$0.00** |
| Backups, Monitoring & Logs (Self-hosted scripts + Docker log rotation) | **\$0.00** |
| Application Frameworks & Libraries | **\$0.00** |
| **TOTAL MANDATORY RECURRING COST** | **\$0.00 / month** |

---

## 3. Honest Free-Tier Caveats & Portability Guarantee

1. **No Permanent Provider Guarantees:** Oracle Cloud, DuckDNS, and Let's Encrypt can revise their free-tier rules, idle-instance reclamation policies, or rate limits at any time.
2. **Oracle Idle Reclamation Risk:** Oracle Always Free instances with very low sustained CPU/memory/network utilization can be flagged as idle and reclaimed by Oracle. Keeping regular lightweight real traffic/backups active and keeping **off-server backups** (e.g., synced to your Windows `E:\` drive) protects all ASRT data even in a worst-case reclamation event.
3. **Finite Hardware Capacity:** A 2 OCPU / 12 GB RAM / 200 GB VM is well-suited for launching and scaling ASRT to thousands of registered drivers and modest concurrent web traffic, **not** unlimited video hosting, 20,000+ simultaneous live visitors, or CPU-based generative AI rendering.
4. **100% Portability:** Because the entire platform runs on standard `docker-compose.yml`, standard `pg_dump` PostgreSQL dumps, standard filesystem media, and open-source frameworks, migrating off Oracle to any other Linux server takes under 30 minutes with zero vendor lock-in.
