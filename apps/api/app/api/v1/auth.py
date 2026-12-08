from datetime import datetime, timezone
from urllib.parse import urlencode

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import create_access_token, verify_password
from app.models.users import User
from app.schemas.auth import AuthCapabilitiesResponse, LoginRequest, TokenResponse

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.get("/capabilities", response_model=AuthCapabilitiesResponse)
async def get_auth_capabilities():
    """Transparently reports which external authentication credentials are configured."""
    settings = get_settings()
    notes: list[str] = [
        "Steam OpenID verifies SteamID64 ownership only; it does not grant unrestricted game library access.",
        "Website and API operate independently of the future ARC Discord bot.",
    ]
    if not settings.discord_client_id:
        notes.append("Discord OAuth2 credentials (DISCORD_CLIENT_ID/SECRET) not yet configured in .env.")
    if not settings.steam_web_api_key:
        notes.append("STEAM_WEB_API_KEY not set; server-side Steam OpenID identity check can still verify SteamID64 ownership.")

    return AuthCapabilitiesResponse(
        owner_login_enabled=True,
        steam_openid_configured=bool(settings.steam_openid_return_url),
        steam_web_api_configured=bool(settings.steam_web_api_key),
        discord_oauth_configured=bool(settings.discord_client_id and settings.discord_client_secret),
        ai_portrait_provider=settings.ai_portrait_provider,
        notes=notes,
    )


@router.post("/owner/login", response_model=TokenResponse)
async def owner_login(payload: LoginRequest, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == payload.email.lower()))
    user = result.scalar_one_or_none()
    if (
        user is None
        or not user.password_hash
        or not verify_password(payload.password, user.password_hash)
        or not user.is_active
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    await db.commit()

    token = create_access_token(subject=user.id, role=user.role)
    return TokenResponse(
        access_token=token,
        role=user.role,
        display_name=user.display_name,
    )


@router.get("/steam/login-url")
async def get_steam_openid_url():
    """Returns a spec-compliant Steam OpenID 2.0 redirect URL for server-side verification."""
    settings = get_settings()
    params = {
        "openid.ns": "http://specs.openid.net/auth/2.0",
        "openid.mode": "checkid_setup",
        "openid.return_to": settings.steam_openid_return_url,
        "openid.realm": settings.steam_openid_realm,
        "openid.identity": "http://specs.openid.net/auth/2.0/identifier_select",
        "openid.claimed_id": "http://specs.openid.net/auth/2.0/identifier_select",
    }
    return {
        "authorization_url": f"https://steamcommunity.com/openid/login?{urlencode(params)}",
        "verification_scope": "SteamID64 account ownership via server-side check_authentication",
    }
