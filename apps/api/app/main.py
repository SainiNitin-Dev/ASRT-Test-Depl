from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.v1.router import api_router
from app.core.config import get_settings
from app.core.database import AsyncSessionLocal, engine
from app.models import Base
from app.services.seed import ensure_structural_seed

settings = get_settings()

logging.basicConfig(
    level=getattr(logging, settings.asrt_log_level.upper(), logging.INFO),
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("asrt.api")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    logger.info("Starting ASRT Platform API (%s)", settings.asrt_env)
    # In local SQLite dev mode, ensure tables exist if alembic wasn't run manually yet;
    # Alembic remains the authoritative migration tool for PostgreSQL & production.
    if settings.is_sqlite:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)

    async with AsyncSessionLocal() as session:
        await ensure_structural_seed(session)
    logger.info("ASRT structural CMS seed verified.")
    yield
    await engine.dispose()
    logger.info("ASRT Platform API shut down cleanly.")


app = FastAPI(
    title="ASRT Platform API",
    version="0.1.0",
    description=(
        "REST API powering the ASRT Sim Racing Platform, Owner Control Centre, "
        "Driver & Sim Shepherds directories, Racing Operations, ASRT Pit Stop, "
        "and future ARC Discord Bot / AI service integrations."
    ),
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred. Please try again later."},
    )


app.include_router(api_router, prefix="/api/v1")


@app.get("/")
async def root():
    return {
        "name": "ASRT Platform API",
        "version": "0.1.0",
        "docs": "/api/docs",
        "health": "/api/v1/health",
    }
