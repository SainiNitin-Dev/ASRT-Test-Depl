from collections import defaultdict, deque
import time

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_settings


NO_STORE_PREFIXES = (
    "/api/v1/auth/",
    "/api/v1/driver/",
    "/api/v1/social/",
    "/api/v1/admin/",
    "/api/v1/cms/",
    "/api/v1/public/home",
    "/api/v1/public/sim-shepherds",
    "/api/v1/public/drivers",
    "/api/v1/public/pit-stop",
)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Adds baseline security headers and strict no-store caching on access/visibility endpoints."""

    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers.setdefault("X-Content-Type-Options", "nosniff")
        response.headers.setdefault("X-Frame-Options", "DENY")
        response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        response.headers.setdefault(
            "Permissions-Policy", "camera=(), microphone=(), geolocation=()"
        )
        if request.url.path.startswith(NO_STORE_PREFIXES):
            response.headers["Cache-Control"] = "no-store, private, max-age=0"
            response.headers["Pragma"] = "no-cache"
            response.headers["Vary"] = "Cookie, Authorization"
        return response


class RequestSizeLimitMiddleware(BaseHTTPMiddleware):
    """Enforces maximum request payload sizes (1 MB JSON, 10 MB uploads)."""

    async def dispatch(self, request: Request, call_next):
        settings = get_settings()
        is_upload = (
            "/media" in request.url.path
            or "/portrait" in request.url.path
            or "/homepage-banner/upload" in request.url.path
            or "/upload-logo" in request.url.path
        )
        limit = (
            settings.max_upload_body_bytes if is_upload else settings.max_json_body_bytes
        )

        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                if int(content_length) > limit:
                    return JSONResponse(
                        status_code=413,
                        content={
                            "detail": f"Request payload exceeds maximum allowed size ({limit} bytes)."
                        },
                    )
            except ValueError:
                return JSONResponse(
                    status_code=400,
                    content={"detail": "Invalid Content-Length header."},
                )

        body = await request.body()
        if len(body) > limit:
            return JSONResponse(
                status_code=413,
                content={
                    "detail": f"Request payload exceeds maximum allowed size ({limit} bytes)."
                },
            )
        return await call_next(request)


class SlidingWindowRateLimiter:
    """In-memory per-IP sliding window rate limiter (60s window)."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def clear(self) -> None:
        self._buckets.clear()

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        bucket = self._buckets[key]
        cutoff = now - window_seconds
        while bucket and bucket[0] <= cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            retry_after = max(1, int(window_seconds - (now - bucket[0])))
            return False, retry_after
        bucket.append(now)
        return True, 0


rate_limiter = SlidingWindowRateLimiter()


class RateLimitMiddleware(BaseHTTPMiddleware):
    """Applies tiered per-IP rate limits on auth, public write, and general API routes."""

    async def dispatch(self, request: Request, call_next):
        settings = get_settings()
        if not settings.rate_limit_enabled:
            return await call_next(request)

        path = request.url.path
        if path in ("/", "/api/v1/health"):
            return await call_next(request)

        client_ip = (
            request.headers.get("x-forwarded-for", "").split(",")[0].strip()
            or (request.client.host if request.client else "unknown")
        )

        if path.startswith("/api/v1/auth/owner/login"):
            bucket_name = "auth_login"
            limit = settings.rate_limit_auth_per_minute
        elif request.method in ("POST", "PUT", "PATCH", "DELETE") and path.startswith(
            "/api/v1/public/"
        ):
            bucket_name = "public_write"
            limit = settings.rate_limit_public_write_per_minute
        else:
            bucket_name = "general"
            limit = settings.rate_limit_default_per_minute

        allowed, retry_after = rate_limiter.check(f"{bucket_name}:{client_ip}", limit)
        if not allowed:
            return JSONResponse(
                status_code=429,
                headers={"Retry-After": str(retry_after)},
                content={
                    "detail": "Too many requests. Please slow down and try again shortly."
                },
            )
        return await call_next(request)
