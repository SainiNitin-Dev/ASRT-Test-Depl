#!/usr/bin/env bash
# Safe ASRT Platform production deployment & verification script for Oracle Always Free.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/asrt-platform}"
cd "$APP_DIR"

if [[ ! -f ".env" ]]; then
  echo "ERROR: $APP_DIR/.env not found. Copy .env.production.example to .env, populate strong secrets, and chmod 600 .env." >&2
  exit 1
fi

# Enforce private permissions on .env
chmod 600 .env

echo "[1/5] Validating Docker Compose configuration..."
docker compose config --quiet

echo "[2/5] Building and starting services (PostgreSQL, Redis, API, Worker, Web, Caddy)..."
docker compose up -d --build --remove-orphans

echo "[3/5] Waiting for API & Web health checks..."
for i in $(seq 1 30); do
  if docker compose exec -T api curl -fsS http://127.0.0.1:8000/api/v1/health >/dev/null 2>&1; then
    echo "API health check passed."
    break
  fi
  sleep 2
done

echo "[4/5] Verifying live API health payload & PostgreSQL dialect..."
docker compose exec -T api curl -fsS http://127.0.0.1:8000/api/v1/health
echo ""

echo "[5/5] Container status & exposed ports check:"
docker compose ps
echo "Deployment complete. Run infra/scripts/backup.sh and infra/scripts/restore-verify.sh to verify disaster recovery."
