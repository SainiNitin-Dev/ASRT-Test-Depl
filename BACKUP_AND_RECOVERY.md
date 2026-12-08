# ASRT Platform — Backup and Disaster Recovery Guide

**Last Updated:** 2026-12-09  
**Backup Scripts:** `infra/scripts/backup.sh`, `infra/scripts/restore-verify.sh`  
**Schedule:** `infra/cron/asrt-backup.cron`

---

## 1. What Is Backed Up

Each timestamped backup bundle (`/var/backups/asrt-platform/<daily|weekly>/<YYYYMMDDTHHMMSSZ>/`) captures:

1. **PostgreSQL Database (`postgres_<db>.dump`):** Consistent custom-format binary dump (`pg_dump --format=custom --no-owner --no-privileges`) covering all 25 tables, indexes, constraints, JSON payloads, and Alembic version state.
2. **Uploaded Media (`media_uploads.tar.gz`):** Complete archive of `/app/storage/uploads` (brand logos, banners, news media, preserved original driver face photos, and approved portraits).
3. **Non-Secret Deployment Configuration (`config_nonsecret.tar.gz`):** `docker-compose.yml`, `infra/caddy/Caddyfile`, and `.env.production.example`. *(Real `.env` secrets are intentionally NOT bundled in unencrypted plaintext archives; store `.env` securely in your personal password manager or an encrypted offline copy.)*
4. **Integrity Manifest (`SHA256SUMS`):** Cryptographic SHA-256 hashes of every file in the backup bundle.

---

## 2. Schedule, Retention & Disk-Space Protection

- **Daily Backups:** `02:30 UTC` daily, retained for **14 days** (`RETENTION_DAILY_DAYS=14`).
- **Weekly Backups:** Sunday `02:30 UTC` snapshots, retained for **28 days / 4 weeks** (`RETENTION_WEEKLY_DAYS=28`).
- **Weekly Automated Restore Drill:** Sunday `03:30 UTC` (`infra/scripts/restore-verify.sh`).
- **Disk-Space Safety Guard:** `backup.sh` checks free disk space before running and **aborts cleanly if disk utilization reaches 85%** (`MAX_DISK_USAGE_PCT=85`), preventing backups from ever crashing PostgreSQL due to a full disk.
- **Disk Sizing Honesty:** The intended ~200 GB Oracle boot volume is NOT unlimited. Plan for:
  - OS + Docker images + logs: ~12–20 GB
  - PostgreSQL database (thousands of drivers + CMS + events): ~0.5–5 GB
  - Media uploads: depends strictly on image/video policies (8 MB image / 50 MB video upload caps enforced; compress banners/videos before upload)
  - 14 daily + 4 weekly backups: reserve at least `2x–3x` the combined size of DB + media; monitor weekly via `df -h`.

---

## 3. Off-Server Backup Strategy (Zero Mandatory Cost)

Never rely exclusively on backups stored on the same Oracle boot volume as the live database (in case of volume failure or Oracle Always Free idle reclamation).

### Recommended Free Off-Server Options (Zero Recurring Cost)
1. **Direct Encrypted Pull to Owner's Local Windows `E:\` Drive (Recommended — Zero Third-Party Cloud Needed):**
   Run weekly from PowerShell on your Windows PC:
   ```powershell
   mkdir E:\ASRT-Backups -Force
   scp -r arv-pas:/var/backups/asrt-platform/weekly/* E:\ASRT-Backups\
   ```
2. **Optional `rclone` Sync Hook (Built into `backup.sh`):**
   If you configure `RCLONE_REMOTE` (for example, pointing to Oracle Always Free's 20 GB Object Storage Standard bucket or a personal free cloud drive encrypted via `rclone crypt`), `backup.sh` automatically syncs checksum-verified bundles off-server at zero cost.

---

## 4. Restoration Verification Results (Honest Current Status)

| Drill Type | Environment | Status | Verified Result |
| :--- | :--- | :---: | :--- |
| **Isolated Schema + Data Dump, SHA-256 & Restore Drill** | Local Windows (`pytest`: `test_clean_alembic_migration_all_25_tables_and_isolated_backup_restore`) | **PASS (SQLite)** | Fresh empty DB migrated via Alembic -> verified all 25 tables -> inserted marker row -> full SQL dump + SHA-256 verified -> restored into brand-new isolated DB -> asserted all 25 tables and exact marker row survived. |
| **PostgreSQL `pg_dump` -> `pg_restore` Isolated Drill** | Oracle Always Free (`infra/scripts/restore-verify.sh`) | **BLOCKED (Not Yet Tested Live)** | Script authored and ready; awaiting Oracle SSH access (`130.210.120.221:22` timeout) to execute and verify against live PostgreSQL 16. **Production disaster recovery is NOT marked verified until this live PostgreSQL restore drill passes.** |

---

## 5. Emergency Full Recovery Procedure (Oracle or Fresh Replacement Server)

If the live PostgreSQL database or entire Oracle server is lost:

1. Provision or access target Linux server with Docker + Docker Compose installed.
2. Clone `ASRT-Platform` to `/opt/asrt-platform`, recreate `.env` (`chmod 600 .env`) from your secure offline secret record.
3. Verify backup integrity BEFORE restoring:
   ```bash
   cd /path/to/backup-bundle
   sha256sum -c SHA256SUMS
   ```
4. Start only PostgreSQL first:
   ```bash
   cd /opt/asrt-platform
   docker compose up -d postgres
   ```
5. Restore PostgreSQL database:
   ```bash
   docker compose exec -T postgres pg_restore \
     -U asrt_app -d asrt_platform --clean --if-exists --no-owner --no-privileges \
     < /path/to/backup-bundle/postgres_asrt_platform.dump
   ```
6. Restore uploaded media files:
   ```bash
   docker compose up -d api
   docker compose exec -T api tar -xzf - -C /app/storage < /path/to/backup-bundle/media_uploads.tar.gz
   ```
7. Bring up the full stack and verify health:
   ```bash
   docker compose up -d
   docker compose exec -T api curl -fsS http://127.0.0.1:8000/api/v1/health
   ```
8. Verify row counts across key tables (`brand_settings`, `site_pages`, `page_sections`, `driver_profiles`) and check live HTTPS site rendering.
