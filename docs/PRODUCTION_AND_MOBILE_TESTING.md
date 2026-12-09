# ASRT.co Driver Network — Production Readiness, Free HTTPS & Mobile-Data Testing Guide

**Important:** Oracle Cloud deployment remains **strictly postponed** until the Owner approves local verification and real external integrations. Zero paid services, domains, or cloud upgrades have been purchased or activated.

---

## 1. Free Public HTTPS & Domain Options (Zero Mandatory Recurring Cost)

| Option | Recurring Cost | Valid Public HTTPS? | Honest Notes / Limitations |
| :--- | :--- | :---: | :--- |
| **DuckDNS + Caddy + Let's Encrypt** *(Recommended initial zero-cost)* | **\$0 / month** | Yes (Automatic Let's Encrypt) | Free subdomain (e.g. `asrt-network.duckdns.org`) pointing to Oracle Always Free public IP; Caddy auto-provisions & renews TLS certificates on ports 80/443. |
| **Cloudflare Tunnel (`cloudflared`)** | **\$0 / month** (free tier) | Yes | Avoids exposing server ports directly; quick temporary URLs (`trycloudflare.com`) change on restart unless bound to a custom domain. |
| **Custom Branded `asrt.co` Domain** | **Paid annual renewal** (typically ~\$20–\$35/yr registrar fee) | Yes (via Caddy + Let's Encrypt) | **Honest Cost Notice:** A custom `.co` domain is NOT free forever — requires registrar purchase and annual renewal. Only purchase if/when explicitly approved by the Owner. |

---

## 2. Production Environment Checklist (Before Any Future Public Deployment)

Verify ALL of these before ever setting `ASRT_ENV=production`:
- [ ] `DATABASE_URL` & `DATABASE_URL_SYNC` point to **PostgreSQL 16** with a strong unique password (production startup fails fast on SQLite or weak passwords).
- [ ] `JWT_SECRET_KEY` is a 64-character random hex secret (`python -c "import secrets; print(secrets.token_hex(32))"`).
- [ ] `ENABLE_LOCAL_DEV_AUTH_HELPERS=false` (production startup fails fast if `true`).
- [ ] `CORS_ORIGINS`, `FRONTEND_URL`, `BACKEND_URL`, `NEXT_PUBLIC_API_URL`, `STEAM_OPENID_REALM`, `STEAM_OPENID_RETURN_URL`, and `DISCORD_REDIRECT_URI` all use the exact public **`https://`** domain (zero `127.0.0.1` or `localhost` references).
- [ ] `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID`, `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`, and optional `STEAM_WEB_API_KEY` are stored strictly in server environment variables outside Git.
- [ ] PostgreSQL 16 (`5432`) and Redis 7 (`6379`) remain bound ONLY to the internal Docker network (never exposed publicly).
- [ ] Production load test executed against **PostgreSQL 16 + Redis 7 + multi-worker `uvicorn` behind Caddy** across 25, 50, 100, 250, 500, 1,000, 1,250, and 1,500 concurrent users before claiming 1,500-user capacity.

---

## 3. Real Mobile-Data Verification Checklist (Execute ONLY After Approved Public HTTPS Deployment)

*Status today: **BLOCKED / NOT YET EXECUTED** because the platform is intentionally running locally on `127.0.0.1` until Owner approval.*

Once deployed to public HTTPS:
1. Take a real smartphone, **disable Wi-Fi**, and connect strictly over **4G/5G mobile data**.
2. Open the public `https://...` URL and confirm valid padlock HTTPS certificate and zero mixed-content errors.
3. Open **Account** / three-dot menu → complete real **Steam OpenID** sign-in and verify callback returns cleanly on mobile browser.
4. Link real **Discord OAuth2** identity from Driver Portal on mobile data.
5. Click **Join ASRT Discord** → verify `https://discord.gg/PqNvPMYnZ` opens Discord app/web cleanly on mobile.
6. Complete Discord server onboarding → return to mobile browser → verify **State C** unlocks all 4 simulator directories (`ACC`, `LMU`, `iRacing`, `Original Assetto Corsa` + `No Hesi` mode).
7. Leave Discord server → verify immediate revocation back to State B on mobile; rejoin → verify immediate restoration to State C.
8. Confirm zero horizontal overflow, clean touch targets, and responsive speed across Home, Sim Shepherds, Drivers, Driver Profile, and Pit Shop.
