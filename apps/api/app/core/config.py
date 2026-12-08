from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    asrt_env: str = "development"
    asrt_log_level: str = "INFO"

    # Database: PostgreSQL 16 in production/Docker; SQLite dev fallback locally
    database_url: str = "sqlite+aiosqlite:///./asrt_dev.db"
    database_url_sync: str = "sqlite:///./asrt_dev.db"

    # Redis / ARQ Queue
    redis_url: str = "redis://localhost:6379/0"

    # Security
    jwt_secret_key: str = "CHANGE_ME_LOCAL_DEV_ONLY_REPLACE_IN_PRODUCTION"
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    bootstrap_owner_email: str = ""
    bootstrap_owner_password: str = ""

    # URLs & CORS
    frontend_url: str = "http://127.0.0.1:3000"
    backend_url: str = "http://127.0.0.1:8000"
    cors_origins: str = "http://127.0.0.1:3000,http://localhost:3000"

    # Steam OpenID (Server-Side)
    steam_openid_realm: str = "http://127.0.0.1:8000"
    steam_openid_return_url: str = "http://127.0.0.1:8000/api/v1/auth/steam/callback"
    steam_web_api_key: str = ""

    # Discord OAuth2
    discord_client_id: str = ""
    discord_client_secret: str = ""
    discord_redirect_uri: str = "http://127.0.0.1:8000/api/v1/auth/discord/callback"

    # Future ARC Bot & AI Services
    arc_webhook_signing_secret: str = ""
    ai_portrait_provider: str = "disabled"
    ai_portrait_endpoint: str = ""
    ai_portrait_api_key: str = ""

    # Media Storage
    media_storage_backend: str = "local"
    media_local_root: str = "./storage/uploads"

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    return Settings()
