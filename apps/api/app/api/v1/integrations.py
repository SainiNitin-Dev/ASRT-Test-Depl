from datetime import datetime, timezone
import hashlib
import hmac
import secrets
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field, HttpUrl
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import (
    bearer_scheme,
    generate_service_token,
    hash_service_token,
    require_roles,
)
from app.models.integrations import WebhookEndpoint
from app.models.racing import RacingEvent
from app.models.users import AdminAuditLog, ApiServiceToken, User
from app.schemas.auth import ServiceTokenCreateRequest, ServiceTokenCreateResponse

router = APIRouter(prefix="/integrations", tags=["Future ARC Bot & AI Integrations"])

SUPPORTED_WEBHOOK_EVENTS = [
    "driver.approved",
    "driver.verified",
    "driver.discord_linked",
    "event.announced",
    "event.registration_opened",
    "event.registration_confirmed",
    "event.reminder",
    "results.published",
    "news.published",
    "partner.published",
    "sponsor.published",
    "staff.notified",
]


def sign_webhook_payload(secret: str, body_bytes: bytes) -> str:
    """Computes HMAC-SHA256 signature for outbound ARC/AI webhook verification."""
    digest = hmac.new(secret.encode("utf-8"), body_bytes, hashlib.sha256).hexdigest()
    return f"sha256={digest}"


def verify_webhook_signature(secret: str, body_bytes: bytes, signature_header: str) -> bool:
    expected = sign_webhook_payload(secret, body_bytes)
    return hmac.compare_digest(expected, signature_header)


def require_service_token(required_scope: str):
    """Authenticates independent services (ARC bot, AI services) using scoped SHA-256 tokens."""

    async def _guard(
        credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
        db: AsyncSession = Depends(get_db),
    ) -> ApiServiceToken:
        if credentials is None or credentials.scheme.lower() != "bearer":
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Service token required.",
            )
        token_hash = hash_service_token(credentials.credentials)
        result = await db.execute(
            select(ApiServiceToken).where(
                ApiServiceToken.token_hash == token_hash,
                ApiServiceToken.is_active.is_(True),
            )
        )
        record = result.scalar_one_or_none()
        if record is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or revoked service token.",
            )
        if record.expires_at and record.expires_at < datetime.now(timezone.utc):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Service token has expired.",
            )
        if required_scope not in (record.scopes_json or []):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Service token missing required scope '{required_scope}'.",
            )
        record.last_used_at = datetime.now(timezone.utc)
        await db.commit()
        return record

    return _guard


class WebhookEndpointCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    target_url: HttpUrl
    subscribed_events: list[str] = Field(min_length=1)


@router.get("/status")
async def integration_status():
    return {
        "website_independent_of_arc": True,
        "arc_bot_integration_ready": True,
        "ai_services_modular_interface_ready": True,
        "supported_webhook_events": SUPPORTED_WEBHOOK_EVENTS,
    }


@router.post(
    "/admin/service-tokens",
    response_model=ServiceTokenCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_service_token(
    payload: ServiceTokenCreateRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner")),
):
    raw_token, prefix, token_hash = generate_service_token()
    record = ApiServiceToken(
        name=payload.name,
        service_type=payload.service_type,
        token_prefix=prefix,
        token_hash=token_hash,
        scopes_json=payload.scopes,
        is_active=True,
        created_by_user_id=current_user.id,
    )
    db.add(record)
    await db.flush()

    db.add(
        AdminAuditLog(
            actor_user_id=current_user.id,
            action="integrations.service_token.create",
            resource_type="api_service_token",
            resource_id=record.id,
            metadata_json={"name": payload.name, "service_type": payload.service_type},
            ip_address=request.client.host if request.client else None,
        )
    )
    await db.commit()
    return ServiceTokenCreateResponse(
        id=record.id,
        name=record.name,
        token_prefix=prefix,
        raw_token=raw_token,
        scopes=record.scopes_json,
    )


@router.post("/admin/webhooks", status_code=status.HTTP_201_CREATED)
async def register_webhook_endpoint(
    payload: WebhookEndpointCreate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    invalid_events = [e for e in payload.subscribed_events if e not in SUPPORTED_WEBHOOK_EVENTS]
    if invalid_events:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported webhook events: {', '.join(invalid_events)}",
        )

    signing_secret = f"whsec_{secrets.token_urlsafe(32)}"
    endpoint = WebhookEndpoint(
        name=payload.name,
        target_url=str(payload.target_url),
        secret_hash=hash_service_token(signing_secret),
        subscribed_events_json=payload.subscribed_events,
        is_active=True,
    )
    db.add(endpoint)
    await db.flush()

    db.add(
        AdminAuditLog(
            actor_user_id=current_user.id,
            action="integrations.webhook.create",
            resource_type="webhook_endpoint",
            resource_id=endpoint.id,
            metadata_json={"name": payload.name, "events": payload.subscribed_events},
            ip_address=request.client.host if request.client else None,
        )
    )
    await db.commit()
    return {
        "id": endpoint.id,
        "name": endpoint.name,
        "target_url": endpoint.target_url,
        "subscribed_events": endpoint.subscribed_events_json,
        "signing_secret": signing_secret,
        "warning": "Store this webhook signing secret securely now. It will not be shown again.",
    }


@router.get("/arc/ping")
async def arc_service_ping(
    service: ApiServiceToken = Depends(require_service_token("events:read")),
):
    """Scoped health check verifying independent ARC Discord Bot API connectivity."""
    return {
        "status": "authenticated",
        "service_name": service.name,
        "service_type": service.service_type,
        "website_independent": True,
    }


@router.get("/arc/events")
async def arc_upcoming_events(
    _service: ApiServiceToken = Depends(require_service_token("events:read")),
    db: AsyncSession = Depends(get_db),
):
    """Scoped upcoming events feed for future ARC Discord Bot event announcements & reminders."""
    res = await db.execute(
        select(RacingEvent)
        .where(RacingEvent.status.in_(["upcoming", "registration_open", "live"]))
        .order_by(RacingEvent.starts_at.asc())
        .limit(20)
    )
    events = res.scalars().all()
    return {
        "count": len(events),
        "events": [
            {
                "id": e.id,
                "slug": e.slug,
                "title": e.title,
                "simulator": e.simulator,
                "status": e.status,
                "starts_at": e.starts_at.isoformat() if e.starts_at else None,
            }
            for e in events
        ],
    }


class ArcDiscordMembershipVerifyRequest(BaseModel):
    discord_user_id: str = Field(min_length=10, max_length=64)
    is_server_member: bool


@router.post("/arc/discord-membership")
async def arc_verify_discord_server_membership(
    payload: ArcDiscordMembershipVerifyRequest,
    _service: ApiServiceToken = Depends(require_service_token("drivers:verify")),
    db: AsyncSession = Depends(get_db),
):
    """
    Authorised ARC Discord Bot endpoint to verify whether a driver's linked Discord ID
    is genuinely a member of the official ASRT Discord server.
    """
    from app.models.drivers import DriverProfile

    driver = (
        await db.execute(
            select(DriverProfile).where(
                DriverProfile.discord_user_id == payload.discord_user_id.strip()
            )
        )
    ).scalar_one_or_none()
    if driver is None:
        raise HTTPException(status_code=404, detail="No ASRT driver linked to this Discord user ID.")

    driver.discord_server_member_verified = payload.is_server_member
    driver.discord_server_verified_at = datetime.now(timezone.utc) if payload.is_server_member else None
    await db.commit()
    return {
        "driver_id": driver.id,
        "discord_user_id": driver.discord_user_id,
        "discord_server_member_verified": driver.discord_server_member_verified,
    }
