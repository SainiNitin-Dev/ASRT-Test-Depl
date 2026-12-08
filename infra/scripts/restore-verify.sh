#!/usr/bin/env bash
# Automated Disaster-Recovery Restore Verification Drill.
# Verifies SHA-256 checksums, restores the latest backup into an ISOLATED test database
# (asrt_restore_verify), asserts all 25 tables & core CMS rows exist, then cleans up.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/asrt-platform}"
BACKUP_ROOT="${BACKUP_ROOT:-/var/backups/asrt-platform}"
VERIFY_DB="asrt_restore_verify"

LATEST_DIR="${1:-$(find "$BACKUP_ROOT" -mindepth 2 -maxdepth 2 -type d | sort | tail -n 1)}"
if [[ -z "$LATEST_DIR" || ! -d "$LATEST_DIR" ]]; then
  echo "ERROR: No backup directory found under $BACKUP_ROOT" >&2
  exit 1
fi

echo "[1/5] Verifying SHA-256 integrity for $LATEST_DIR..."
(cd "$LATEST_DIR" && sha256sum -c SHA256SUMS)

DUMP_FILE="$(ls "$LATEST_DIR"/postgres_*.dump | head -n 1)"
cd "$APP_DIR"
POSTGRES_USER="$(grep -E '^POSTGRES_USER=' .env | cut -d= -f2- || echo asrt_app)"

echo "[2/5] Creating isolated verification database ($VERIFY_DB)..."
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS ${VERIFY_DB};"
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 -c "CREATE DATABASE ${VERIFY_DB};"

echo "[3/5] Restoring dump into $VERIFY_DB..."
docker compose exec -T postgres pg_restore -U "$POSTGRES_USER" -d "$VERIFY_DB" --no-owner --no-privileges < "$DUMP_FILE"

echo "[4/5] Verifying restored schema (expecting >= 25 tables) and structural CMS rows..."
TABLE_COUNT="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$VERIFY_DB" -tAc "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' AND table_name <> 'alembic_version';")"
BRAND_ROWS="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$VERIFY_DB" -tAc "SELECT count(*) FROM brand_settings;")"
SECTION_ROWS="$(docker compose exec -T postgres psql -U "$POSTGRES_USER" -d "$VERIFY_DB" -tAc "SELECT count(*) FROM page_sections;")"

echo "  Restored tables:        $TABLE_COUNT (expected: 25)"
echo "  brand_settings rows:    $BRAND_ROWS (expected: >= 1)"
echo "  page_sections rows:     $SECTION_ROWS (expected: >= 9)"

echo "[5/5] Dropping temporary verification database ($VERIFY_DB)..."
docker compose exec -T postgres psql -U "$POSTGRES_USER" -d postgres -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS ${VERIFY_DB};"

if [[ "$TABLE_COUNT" -lt 25 || "$BRAND_ROWS" -lt 1 || "$SECTION_ROWS" -lt 9 ]]; then
  echo "FAIL: Restore verification assertions did not pass!" >&2
  exit 1
fi

echo "PASS: Backup checksum verified and isolated PostgreSQL restore drill succeeded!"
