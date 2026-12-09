"""
Independent ASRT ARC Discord Bot Companion Service (Optional / Standalone).

Design guarantees:
- The ASRT website and FastAPI backend remain 100% operational if this bot is offline.
- Uses ONLY official discord.py gateway events (no self-bots, no scraping, no user tokens).
- Listens to member join, leave, and role update events in the configured ASRT guild and
  notifies the ASRT backend via scoped service token (scope: drivers:verify).
- All secrets come strictly from environment variables (never committed to Git).

Required environment variables:
  DISCORD_BOT_TOKEN      - Official Discord Bot token from Discord Developer Portal
  DISCORD_GUILD_ID       - Official ASRT Discord Server (Guild) numeric ID
  ASRT_API_BASE_URL      - e.g. http://127.0.0.1:8000/api/v1 (or https://your-domain/api/v1)
  ASRT_ARC_SERVICE_TOKEN - Scoped service token created in /admin (scope: drivers:verify)
"""

import logging
import os

import discord
import httpx

logging.basicConfig(level=logging.INFO, format="%(asctime)s | %(levelname)s | arc-bot | %(message)s")
logger = logging.getLogger("asrt.arc_bot")

BOT_TOKEN = os.environ.get("DISCORD_BOT_TOKEN", "").strip()
GUILD_ID = int(os.environ.get("DISCORD_GUILD_ID", "0") or "0")
API_BASE = os.environ.get("ASRT_API_BASE_URL", "http://127.0.0.1:8000/api/v1").rstrip("/")
ARC_TOKEN = os.environ.get("ASRT_ARC_SERVICE_TOKEN", "").strip()

intents = discord.Intents.default()
intents.guilds = True
intents.members = True

client = discord.Client(intents=intents)


async def push_event(event_type: str, member: discord.Member) -> None:
    if not ARC_TOKEN or member.guild.id != GUILD_ID:
        return
    payload = {
        "event_type": event_type,
        "guild_id": str(member.guild.id),
        "discord_user_id": str(member.id),
        "discord_username": member.name,
        "role_ids": [str(r.id) for r in member.roles if not r.is_default()],
    }
    try:
        async with httpx.AsyncClient(timeout=10.0) as http:
            res = await http.post(
                f"{API_BASE}/integrations/arc/discord-event",
                headers={"Authorization": f"Bearer {ARC_TOKEN}"},
                json=payload,
            )
            logger.info("Synced %s for %s -> HTTP %s", event_type, member.id, res.status_code)
    except httpx.HTTPError as exc:
        logger.warning("ASRT backend unreachable during %s for %s: %s", event_type, member.id, exc)


@client.event
async def on_ready():
    logger.info("ARC Bot connected as %s (watching guild %s)", client.user, GUILD_ID)


@client.event
async def on_member_join(member: discord.Member):
    await push_event("member_join", member)


@client.event
async def on_member_remove(member: discord.Member):
    await push_event("member_leave", member)


@client.event
async def on_member_update(before: discord.Member, after: discord.Member):
    if {r.id for r in before.roles} != {r.id for r in after.roles}:
        await push_event("member_role_update", after)


if __name__ == "__main__":
    if not BOT_TOKEN or not GUILD_ID or not ARC_TOKEN:
        raise SystemExit(
            "Missing required environment variables: DISCORD_BOT_TOKEN, DISCORD_GUILD_ID, ASRT_ARC_SERVICE_TOKEN."
        )
    client.run(BOT_TOKEN)
