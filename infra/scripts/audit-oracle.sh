#!/usr/bin/env bash
# Strictly READ-ONLY audit script for the existing Oracle Always Free instance.
# Makes ZERO modifications, installs nothing, stops nothing.
set -euo pipefail

echo "================ ASRT ORACLE READ-ONLY AUDIT ================"
date -u +"UTC Time: %Y-%m-%dT%H:%M:%SZ"
echo "--- OS & Kernel ---"
uname -a
cat /etc/os-release | head -n 8

echo "--- CPU & Architecture ---"
lscpu | grep -E "Architecture|Model name|CPU\(s\)|Thread|Core" || nproc

echo "--- Memory ---"
free -h

echo "--- Disk & Block Volumes ---"
df -hT
lsblk -o NAME,SIZE,TYPE,FSTYPE,MOUNTPOINT

echo "--- Installed Runtimes & Tools ---"
for cmd in docker podman nginx caddy certbot psql python3 node npm git fail2ban-client ufw firewall-cmd rclone; do
  if command -v "$cmd" >/dev/null 2>&1; then
    echo "  [OK] $cmd -> $(command -v "$cmd")"
  else
    echo "  [--] $cmd not installed"
  fi
done
docker compose version 2>/dev/null || true

echo "--- Listening Network Ports ---"
sudo ss -tulnp 2>/dev/null || ss -tulnp 2>/dev/null || true

echo "--- Firewall Rules ---"
sudo firewall-cmd --list-all 2>/dev/null || sudo iptables -L INPUT -n --line-numbers 2>/dev/null | head -n 35 || true

echo "--- Existing Docker Containers & Volumes ---"
sudo docker ps -a 2>/dev/null || docker ps -a 2>/dev/null || echo "Docker not running"
sudo docker volume ls 2>/dev/null || docker volume ls 2>/dev/null || true

echo "--- Existing Application Directories ---"
ls -la /home/opc /opt /srv 2>/dev/null || true

echo "--- Running System Services (Filtered) ---"
systemctl list-units --type=service --state=running | grep -iE "docker|nginx|caddy|postgres|redis|python|node|bot|arc|pas|pm2|uvicorn|cloudflared" || true
echo "================ END READ-ONLY AUDIT ================"
