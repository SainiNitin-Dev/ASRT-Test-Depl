from fastapi import APIRouter

from app.api.v1 import auth, cms, health, integrations, public

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(cms.router)
api_router.include_router(public.router)
api_router.include_router(auth.router)
api_router.include_router(integrations.router)
