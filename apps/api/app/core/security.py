from datetime import datetime, timedelta, timezone
import hashlib
import secrets
from typing import Any, Optional

import jwt
from fastapi import Depends, HTTPException, Request, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jwt.exceptions import PyJWTError
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_db

SESSION_COOKIE_NAME = "asrt_session"
STEAM_STATE_COOKIE_NAME = "asrt_steam_state"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    return pwd_context.verify(plain_password, password_hash)


def hash_service_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_service_token() -> tuple[str, str, str]:
    """Returns (raw_token, prefix, sha256_hash)."""
    raw = f"asrt_svc_{secrets.token_urlsafe(32)}"
    return raw, raw[:14], hash_service_token(raw)


def create_access_token(
    subject: str,
    role: str,
    expires_delta: Optional[timedelta] = None,
) -> str:
    settings = get_settings()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=settings.jwt_access_token_expire_minutes)
    )
    payload: dict[str, Any] = {
        "sub": subject,
        "role": role,
        "type": "session",
        "exp": expire,
        "iat": datetime.now(timezone.utc),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def create_signed_state_token(purpose: str, ttl_seconds: int = 600) -> tuple[str, str]:
    """Returns (nonce, signed_jwt) for CSRF/OpenID state verification."""
    settings = get_settings()
    nonce = secrets.token_urlsafe(24)
    expire = datetime.now(timezone.utc) + timedelta(seconds=ttl_seconds)
    signed = jwt.encode(
        {
            "nonce": nonce,
            "purpose": purpose,
            "exp": expire,
            "iat": datetime.now(timezone.utc),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    return nonce, signed


def verify_signed_state_token(
    signed_token: str | None,
    expected_nonce: str | None,
    expected_purpose: str,
) -> bool:
    if not signed_token or not expected_nonce:
        return False
    settings = get_settings()
    try:
        payload = jwt.decode(
            signed_token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
        return (
            payload.get("purpose") == expected_purpose
            and secrets.compare_digest(str(payload.get("nonce", "")), expected_nonce)
        )
    except PyJWTError:
        return False


def decode_access_token(token: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        return jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
        )
    except PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        ) from exc


def set_session_cookie(response: Response, token: str, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    max_age = cfg.jwt_access_token_expire_minutes * 60
    response.set_cookie(
        key=SESSION_COOKIE_NAME,
        value=token,
        httponly=True,
        secure=cfg.is_production,
        samesite="lax",
        max_age=max_age,
        path="/",
    )


def clear_session_cookie(response: Response, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    response.delete_cookie(
        key=SESSION_COOKIE_NAME,
        path="/",
        httponly=True,
        secure=cfg.is_production,
        samesite="lax",
    )


def _extract_raw_token(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials],
) -> Optional[str]:
    if credentials is not None and credentials.scheme.lower() == "bearer":
        return credentials.credentials
    return request.cookies.get(SESSION_COOKIE_NAME)


async def get_optional_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
):
    from app.models.users import User

    raw_token = _extract_raw_token(request, credentials)
    if not raw_token:
        return None
    try:
        payload = decode_access_token(raw_token)
    except HTTPException:
        return None
    user_id = payload.get("sub")
    if not user_id:
        return None
    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None or not user.is_active:
        return None
    return user


async def get_current_user(
    request: Request,
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
):
    from app.models.users import User

    raw_token = _extract_raw_token(request, credentials)
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )

    payload = decode_access_token(raw_token)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed token payload.",
        )

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account unavailable or deactivated.",
        )
    return user


def require_roles(*allowed_roles: str):
    async def _guard(user=Depends(get_current_user)):
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this administrative operation.",
            )
        return user

    return _guard
