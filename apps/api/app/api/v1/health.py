from datetime import datetime, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("")
async def health_check(db: AsyncSession = Depends(get_db)):
    settings = get_settings()
    db_ok = False
    try:
        await db.execute(text("SELECT 1"))
        db_ok = True
    except Exception:
        db_ok = False

    return {
        "status": "ok" if db_ok else "degraded",
        "service": "asrt-platform-api",
        "environment": settings.asrt_env,
        "database_dialect": "sqlite-dev-fallback" if settings.is_sqlite else "postgresql",
        "database_connected": db_ok,
        "arc_bot_dependency": "independent",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
