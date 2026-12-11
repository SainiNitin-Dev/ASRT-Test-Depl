from collections import defaultdict, deque
import time

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.datastructures import Headers
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from app.core.config import get_settings


NO_STORE_PREFIXES = (
    "/api/v1/auth/",
    "/api/v1/driver/",
    "/api/v1/social/",
    "/api/v1/admin/",
    "/api/v1/cms/",
    "/api/v1/health",
    "/api/v1/public/email/",
    "/api/v1/public/newsletter/",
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
            response.headers.add_vary_header("Cookie, Authorization")
        return response


class RequestSizeLimitMiddleware:
    """Bounds request buffering even when the client streams without a Content-Length."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return

        path = scope["path"]
        settings = get_settings()
        is_upload = any(
            part in path for part in ("/media", "/portrait", "/homepage-banner/upload", "/upload-logo")
        )
        limit = settings.max_upload_body_bytes if is_upload else settings.max_json_body_bytes

        try:
            length = int(Headers(scope=scope).get("content-length", "0"))
            if length < 0:
                raise ValueError
        except ValueError:
            await JSONResponse({"detail": "Invalid Content-Length header."}, status_code=400)(scope, receive, send)
            return

        if length <= limit:
            body = bytearray()
            while True:
                message = await receive()
                if message["type"] == "http.disconnect":
                    return
                chunk = message.get("body", b"")
                if len(chunk) > limit - len(body):
                    break
                body.extend(chunk)
                if not message.get("more_body", False):
                    buffered: Message | None = {"type": "http.request", "body": bytes(body), "more_body": False}
                    del body

                    async def replay_body() -> Message:
                        nonlocal buffered
                        if buffered is None:
                            return await receive()
                        message, buffered = buffered, None
                        return message

                    await self.app(scope, replay_body, send)
                    return

        await JSONResponse(
            {"detail": f"Request payload exceeds maximum allowed size ({limit} bytes)."},
            status_code=413,
        )(scope, receive, send)


class SlidingWindowRateLimiter:
    """In-memory per-IP sliding window rate limiter (60s window)."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._next_cleanup = 0.0

    def clear(self) -> None:
        self._buckets.clear()
        self._next_cleanup = 0.0

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        if now >= self._next_cleanup:
            self._buckets = defaultdict(
                deque, {name: bucket for name, bucket in self._buckets.items() if bucket and bucket[-1] > cutoff}
            )
            self._next_cleanup = now + window_seconds
        bucket = self._buckets[key]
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

        client_ip = request.client.host if request.client else "unknown"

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
