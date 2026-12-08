#!/usr/bin/env bash
# Automated timestamped backup for ASRT Platform (PostgreSQL + Media + Non-Secret Config).
# Features:
#  - Disk-space safety guard (aborts if root volume >= 85% full)
#  - PostgreSQL custom-format dump (pg_dump -Fc)
#  - Compressed media tarball
#  - SHA-256 integrity manifest
#  - 14-day daily / 4-week weekly retention pruning
#  - Optional off-server sync via rclone if RCLONE_REMOTE is configured
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/asrt-platform}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/asrt-platform}"
RETENTION_DAILY_DAYS="${RETENTION_DAILY_DAYS:-14}"
RETENTION_WEEKLY_DAYS="${RETENTION_WEEKLY_DAYS:-28}"
MAX_DISK_USAGE_PCT="${MAX_DISK_USAGE_PCT:-85}"

TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
DAY_OF_WEEK="$(date -u +%u)" # 7 = Sunday
TIER="daily"
if [[ "$DAY_OF_WEEK" == "7" ]]; then
  TIER="weekly"
fi

DEST_DIR="$BACKUP_ROOT/$TIER/$TIMESTAMP"

# 1. Disk space guard
USAGE_PCT="$(df -P "$BACKUP_ROOT" 2>/dev/null | awk 'NR==2 {gsub("%",""); print $5}' || df -P / | awk 'NR==2 {gsub("%",""); print $5}')"
if [[ "${USAGE_PCT:-0}" -ge "$MAX_DISK_USAGE_PCT" ]]; then
  echo "ERROR: Disk usage is ${USAGE_PCT}% (>= ${MAX_DISK_USAGE_PCT}%). Aborting backup to protect live database!" >&2
  exit 1
fi

mkdir -p "$DEST_DIR"
chmod 700 "$BACKUP_ROOT" "$DEST_DIR"

cd "$APP_DIR"
# Load POSTGRES_DB and POSTGRES_USER without printing secrets
POSTGRES_DB="$(grep -E '^POSTGRES_DB=' .env | cut -d= -f2- || echo asrt_platform)"
POSTGRES_USER="$(grep -E '^POSTGRES_USER=' .env | cut -d= -f2- || echo asrt_app)"

echo "[1/4] Dumping PostgreSQL database ($POSTGRES_DB)..."
docker compose exec -T postgres pg_dump -U "$POSTGRES_USER" -d "$POSTGRES_DB" --format=custom --no-owner --no-privileges > "$DEST_DIR/postgres_${POSTGRES_DB}.dump"

echo "[2/4] Archiving uploaded media volume..."
docker compose exec -T api tar -czf - -C /app/storage uploads > "$DEST_DIR/media_uploads.tar.gz"

echo "[3/4] Backing up deployment configuration (excluding secrets)..."
tar -czf "$DEST_DIR/config_nonsecret.tar.gz" docker-compose.yml infra/caddy/Caddyfile .env.production.example

echo "[4/4] Generating SHA-256 checksums..."
(cd "$DEST_DIR" && sha256sum postgres_*.dump media_uploads.tar.gz config_nonsecret.tar.gz > SHA256SUMS)
chmod 600 "$DEST_DIR"/*

echo "Pruning expired backups..."
find "$BACKUP_ROOT/daily" -mindepth 1 -maxdepth 1 -type d -mtime +"$RETENTION_DAILY_DAYS" -exec rm -rf {} + 2>/dev/null || true
find "$BACKUP_ROOT/weekly" -mindepth 1 -maxdepth 1 -type d -mtime +"$RETENTION_WEEKLY_DAYS" -exec rm -rf {} + 2>/dev/null || true

# Optional free off-server copy via rclone (e.g. Oracle Always Free 20GB Object Storage or personal drive)
if [[ -n "${RCLONE_REMOTE:-}" ]] && command -v rclone >/dev/null 2>&1; then
  echo "Syncing backup bundle to off-server remote: $RCLONE_REMOTE"
  rclone copy "$DEST_DIR" "${RCLONE_REMOTE}/asrt-platform/${TIER}/${TIMESTAMP}" --checksum
fi

echo "Backup completed cleanly at: $DEST_DIR"
