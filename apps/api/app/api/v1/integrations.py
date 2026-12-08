from fastapi import APIRouter, Depends, Request, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import generate_service_token, require_roles
from app.models.users import AdminAuditLog, ApiServiceToken, User
from app.schemas.auth import ServiceTokenCreateRequest, ServiceTokenCreateResponse

router = APIRouter(prefix="/integrations", tags=["Future ARC Bot & AI Integrations"])


@router.get("/status")
async def integration_status():
    return {
        "website_independent_of_arc": True,
        "arc_bot_integration_ready": True,
        "ai_services_modular_interface_ready": True,
        "supported_webhook_events": [
            "driver.verified",
            "driver.discord_linked",
            "event.published",
            "event.registration_opened",
            "news.published",
            "partner.published",
            "sponsor.published",
        ],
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
