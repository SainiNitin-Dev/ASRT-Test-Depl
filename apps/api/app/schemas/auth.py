from typing import Optional

from pydantic import BaseModel, EmailStr, Field


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    display_name: str


class AuthCapabilitiesResponse(BaseModel):
    owner_login_enabled: bool
    steam_openid_configured: bool
    steam_web_api_configured: bool
    discord_oauth_configured: bool
    local_dev_auth_helpers_enabled: bool = False
    ai_portrait_provider: str
    arc_service_independent: bool = True
    notes: list[str]


class ServiceTokenCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    service_type: str = Field(default="arc_bot", pattern=r"^(arc_bot|ai_service|automation)$")
    scopes: list[str] = Field(default_factory=lambda: ["drivers:read", "events:read"])


class ServiceTokenCreateResponse(BaseModel):
    id: str
    name: str
    token_prefix: str
    raw_token: str
    scopes: list[str]
    warning: str = "Store this token securely now. It will not be shown again."
