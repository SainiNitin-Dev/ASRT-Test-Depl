#!/usr/bin/env bash
# Zero-cost DuckDNS dynamic DNS update helper (run via cron only if IP is ephemeral).
# Requires DUCKDNS_SUBDOMAIN and DUCKDNS_TOKEN in /etc/asrt-duckdns.env (chmod 600).
set -euo pipefail

ENV_FILE="${DUCKDNS_ENV_FILE:-/etc/asrt-duckdns.env}"
if [[ ! -f "$ENV_FILE" ]]; then
  echo "ERROR: $ENV_FILE not found." >&2
  exit 1
fi

# shellcheck disable=SC1090
source "$ENV_FILE"

RESPONSE="$(curl -fsS "https://www.duckdns.org/update?domains=${DUCKDNS_SUBDOMAIN}&token=${DUCKDNS_TOKEN}&ip=")"
echo "$(date -u +%Y-%m-%dT%H:%M:%SZ) | DuckDNS update (${DUCKDNS_SUBDOMAIN}.duckdns.org): ${RESPONSE}"
