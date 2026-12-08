# ASRT Platform — Infrastructure Status Report

**Last Updated:** 2026-12-09  
**Project Root:** `E:\ASRT-Platform`  
**Target Host:** Oracle Cloud Always Free (Ampere A1 target: 2 OCPU, 12 GB RAM, ~200 GB Boot Volume — **pending live verification once SSH is reachable**)

---

## 1. Status Verification Matrix (Strict Truthfulness)

| Component / Capability | Implemented | Locally Tested | Oracle Deployed | Externally Verified | Production Verified | Status / Blocker |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Hardened Docker Compose (`asrt_data` internal network, zero public DB/Redis ports, required strong secrets, resource caps, log rotation) | Yes | No *(Docker not installed locally)* | No | No | No | **Blocked:** Oracle SSH timeout (`130.210.120.221:22`) |
| Multi-stage ARM64/AMD64 Non-Root Dockerfiles (`apps/api`, `apps/web` standalone) | Yes | Partial *(local Next standalone build & Python venv tested; Docker build pending)* | No | No | No | **Blocked:** Oracle SSH / Docker runtime |
| PostgreSQL 16 Production Configuration & Connection Pooling (`pool_size=10`, `max_overflow=20`, `pool_pre_ping=True`) | Yes | Code & guard tested *(SQLite forbidden in production)* | No | No | No | **Blocked:** PostgreSQL runtime not installed locally & Oracle SSH timeout |
| 25-Table Alembic Migration (`0d7c1842b220_initial_asrt_schema.py`) | Yes | **Yes** *(clean empty SQLite DB -> 25 tables)* | No | No | No | **Pending:** Live PostgreSQL migration run on Oracle |
| Active Local Dev Database (`apps/api/asrt_dev.db`) | Yes | **Yes** *(SQLite dev fallback; preserved untouched)* | N/A | N/A | N/A | Local dev only (forbidden in `ASRT_ENV=production`) |
| Production Startup Fail-Fast Guards (blocks SQLite, weak JWT, wildcard CORS, default DB passwords) | Yes | **Yes** *(4 pytest unit tests passed)* | No | No | No | Ready for Oracle deployment |
| API Security Middleware (security headers, 1 MB/10 MB size limits, tiered rate limiting, upload magic-byte check) | Yes | **Yes** *(pytest suite: 17/17 passed)* | No | No | No | Ready for Oracle deployment |
| RBAC + Immutable `admin_audit_logs` + Scoped ARC Service Tokens + HMAC Webhooks | Yes | **Yes** *(pytest verified 401/403/201 + audit DB rows)* | No | No | No | Ready for Oracle deployment |
| Lightweight Background Scheduler Worker (`apps/api/app/worker.py`) | Yes | **Yes** *(pytest verified due scheduled article published)* | No | No | No | Ready for Oracle deployment |
| Frontend Dependency Audit (`npm audit`) & Standalone Build | Yes | **Yes** *(0 vulnerabilities, 0 TS errors, standalone build passed)* | No | No | No | Ready for Oracle deployment |
| Caddy Reverse Proxy + Free Let's Encrypt HTTPS (`infra/caddy/Caddyfile`) | Yes | Config authored *(live ACME issuance requires public DNS + Oracle port 80/443)* | No | No | No | **Requires Approval/Action:** Free DuckDNS subdomain + Oracle SSH & port 80/443 check |
| Automated Backup & Isolated Restore Verification (`infra/scripts/backup.sh`, `restore-verify.sh`) | Yes | **Yes (SQLite isolated dump + SHA-256 + restore verified)** | No *(PostgreSQL `pg_dump`/`pg_restore` pending Oracle)* | No | No | **Blocked:** Live PostgreSQL restore test awaits Oracle SSH |
| Reboot Persistence (`infra/systemd/asrt-platform.service`, `restart: unless-stopped`) | Yes | Authored | No | No | No | **Blocked:** Oracle SSH |
| Oracle Always Free Live Server Audit (`infra/scripts/audit-oracle.sh`) | Yes | N/A | **Blocked** | No | No | **Blocked:** `130.210.120.221:22` TCP timeout |

---

## 2. Actual Local vs. Target Environment Findings

### Local Machine (Verified)
- **OS:** Windows (`E:\ASRT-Platform`)
- **Installed:** Python `3.12.10`, Node.js `v26.14.0`, npm, Git `2.56.1`, OpenSSH `9.5p2`
- **Not Installed Locally (Not installed without explicit approval):** Docker Desktop, PostgreSQL 16, Oracle `oci` CLI
- **Actual Local Database in Use:** SQLite dev fallback at `E:\ASRT-Platform\apps\api\asrt_dev.db` (`540,672` bytes), verified via `GET http://127.0.0.1:8000/api/v1/health` (`"database_dialect": "sqlite-dev-fallback"`). Preserved untouched.
- **Actual Table Count Verified:** **25 tables** (corrected from earlier 21-table estimate in initial docs).

### Oracle Always Free Server (`arv-pas`) — SSH Diagnostic Results
- **Local SSH Config (`C:\Users\PC\.ssh\config`):** `Host arv-pas`, `HostName 130.210.120.221`, `User opc`, `IdentityFile C:/Users/PC/Documents/oracle-pas-new-key`
- **Private Key Verification (No Contents Exposed):** Key file exists (`399` bytes, Ed25519 size, modified `2026-11-19`) with restrictive Windows ACLs (`Administrators:F`, `SYSTEM:F`, `ARADHYA\PC:M` — no world/Users access).
- **Network Diagnostics:**
  - `TCP 130.210.120.221:22` -> **Timed out** (`ssh -vv` times out at TCP SYN before key exchange).
  - `TCP 130.210.120.221:80` -> **Timed out**.
  - `TCP 130.210.120.221:443` -> **Timed out**.
  - `ICMP Ping 130.210.120.221` -> **Timed out**.
- **Current Local Public IP Detected:** `103.27.51.88`
- **Probable Causes (Cannot be inspected without OCI Console/CLI access):**
  1. OCI VCN Security List / NSG restricts SSH port 22 to an older home ISP `/32` IP address (most common cause).
  2. Instance is currently Stopped or was assigned a new ephemeral public IP after restart.
  3. Host firewall (`firewalld`/`iptables`) or non-standard SSH port is active.
- **Actual Server Hardware / Existing Services / Disk / RAM:** **UNVERIFIED** — will not be assumed until `infra/scripts/audit-oracle.sh` runs over authorised SSH.

---

## 3. Planned Oracle Resource Budget & Capacity Honesty

### Container Memory & CPU Caps (`docker-compose.yml`)
| Service | Memory Limit | CPU Cap | Host Ports Exposed |
| :--- | :---: | :---: | :--- |
| `caddy` | 256 MB | 0.25 | `80/tcp`, `443/tcp` ONLY |
| `web` (Next.js standalone) | 768 MB | 0.50 | None (internal `asrt_edge`) |
| `api` (FastAPI, 2 workers) | 1024 MB | 0.75 | None (internal `asrt_edge` + `asrt_data`) |
| `worker` (Scheduled publisher) | 256 MB | 0.20 | None (internal `asrt_data`) |
| `postgres` (PostgreSQL 16) | 1536 MB | 0.75 | **None** (internal `asrt_data` only) |
| `redis` (Redis 7, 256 MB maxmem) | 384 MB | 0.25 | **None** (internal `asrt_data` only) |
| **Total Container Caps** | **4.22 GB** | *(shared across 2 OCPU)* | **Only 80 & 443 public** |

### Honest Capacity & Growth Distinction
We explicitly distinguish user metrics rather than making unsupported claims:
- **Registered Users:** PostgreSQL 16 on 2 OCPU / 12 GB RAM easily stores **tens of thousands** of registered driver rows (rows are kilobytes; indexed queries stay fast with pagination).
- **Monthly Active Users (MAU):** Realistic early-to-mid growth of several thousand MAU for a sim-racing community reading pages, schedules, news, and Pit Stop listings.
- **Concurrent Active Users:** Unverified until load-tested on Oracle (`k6` / `locust`), estimated conservatively at ~50–150 simultaneous active dynamic requests on 2 OCPU without CDN caching, higher for cached static assets. **We do NOT claim 20,000–30,000 concurrent users.**
- **Simultaneous File Uploads:** Bounded by 8 MB image / 50 MB video limits and disk I/O; media volume growth must be monitored (disk-space guard aborts backups at 85% usage).
- **Background / AI Workloads:** Lightweight scheduled publishing runs in `< 256 MB` RAM. **CPU-heavy AI image generation (e.g., Stable Diffusion / Flux) is NOT scheduled on the 2-OCPU Ampere A1 server**; AI remains modular and disabled until benchmarked or connected to a dedicated self-hosted GPU worker.

---

## 4. Exact Monthly Mandatory Cost

- **Current & Target Mandatory Recurring Monthly Cost:** **\$0.00 / month** (see `COST_AND_DEPENDENCY_AUDIT.md` for full breakdown, free-tier quotas, and risk caveats).

---

## 5. Exact Actions Required From Owner to Unblock Oracle Verification

1. **Oracle Cloud Console Check (Read-Only First):**
   - Confirm instance state is **Running** and confirm its current Public IP address.
   - In the VCN Security List or Network Security Group (NSG), restrict TCP **port 22** strictly to your current IP: `103.27.51.88/32` (**never** `0.0.0.0/0`).
   - Confirm TCP **ports 80 and 443** are permitted when ready for Caddy Let's Encrypt HTTPS.
2. **Free Subdomain Choice for HTTPS:**
   - Register a free DuckDNS subdomain (e.g., `asrt-racing.duckdns.org`) at https://www.duckdns.org pointed to the Oracle public IP (or provide an existing domain you already own).
3. **Authorize Deployment After Read-Only Audit:**
   - Once SSH connects, I will run `infra/scripts/audit-oracle.sh` first, report every existing service/project on the box so nothing unrelated is ever disturbed, and ask your confirmation before deploying the ASRT stack.
