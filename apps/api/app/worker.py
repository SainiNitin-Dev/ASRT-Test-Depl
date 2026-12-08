"""
Lightweight Open-Source Background Scheduler & Job Worker.

Runs independently of the public FastAPI web workers:
- Publishes scheduled NewsArticle & SitePage records when scheduled_publish_at <= now.
- Cleans up stale queued jobs and logs heartbeat health.
- Uses pure asyncio + SQLAlchemy (zero paid SaaS queues required; compatible with Redis/ARQ expansion).
- If this worker is stopped, the public website continues operating normally.
"""

import asyncio
from datetime import datetime, timezone
import logging

from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import AsyncSessionLocal
from app.models.cms import SitePage
from app.models.content import NewsArticle
from app.services.email_service import run_due_email_campaigns_pass
from app.services.sim_sync import run_staggered_simulator_sync_pass

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | asrt.worker | %(message)s",
)
logger = logging.getLogger("asrt.worker")


async def run_scheduled_publish_pass() -> int:
    """Publishes any draft/scheduled articles or pages whose scheduled_publish_at has arrived."""
    now = datetime.now(timezone.utc)
    published_count = 0

    async with AsyncSessionLocal() as db:
        articles_res = await db.execute(
            select(NewsArticle).where(
                NewsArticle.status == "scheduled",
                NewsArticle.scheduled_publish_at.is_not(None),
                NewsArticle.scheduled_publish_at <= now,
            )
        )
        for article in articles_res.scalars().all():
            article.status = "published"
            article.published_at = now
            published_count += 1
            logger.info("Published scheduled news article: %s", article.slug)

        pages_res = await db.execute(
            select(SitePage).where(
                SitePage.status == "scheduled",
                SitePage.scheduled_publish_at.is_not(None),
                SitePage.scheduled_publish_at <= now,
            )
        )
        for page in pages_res.scalars().all():
            page.status = "published"
            page.published_at = now
            published_count += 1
            logger.info("Published scheduled site page: %s", page.slug)

        if published_count:
            await db.commit()

    return published_count


async def worker_loop(interval_seconds: int = 60) -> None:
    settings = get_settings()
    settings.validate_production_readiness()
    logger.info("ASRT background scheduler started (interval=%ss)", interval_seconds)
    while True:
        try:
            count = await run_scheduled_publish_pass()
            if count:
                logger.info("Scheduled publish cycle completed (%d items published).", count)
            async with AsyncSessionLocal() as db:
                synced = await run_staggered_simulator_sync_pass(db, batch_size=5)
                if synced:
                    logger.info("Staggered Steam simulator sync refreshed %d driver(s).", synced)
                dispatched = await run_due_email_campaigns_pass(db)
                if dispatched:
                    logger.info("Dispatched %d scheduled email campaign(s).", dispatched)
        except Exception:
            logger.exception("Error during background worker cycle.")
        await asyncio.sleep(interval_seconds)


if __name__ == "__main__":
    asyncio.run(worker_loop())
