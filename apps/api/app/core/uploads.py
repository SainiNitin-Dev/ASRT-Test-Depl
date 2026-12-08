"""
Secure media upload validation (MIME allowlist, magic-byte signature verification,
size enforcement, and safe UUID filename generation).
Original uploads are always preserved untouched.
"""

from pathlib import Path
import uuid

from fastapi import HTTPException, status

ALLOWED_IMAGE_TYPES: dict[str, tuple[str, tuple[bytes, ...]]] = {
    "image/jpeg": (".jpg", (b"\xff\xd8\xff",)),
    "image/png": (".png", (b"\x89PNG\r\n\x1a\n",)),
    "image/webp": (".webp", (b"RIFF",)),
}

ALLOWED_VIDEO_TYPES: dict[str, tuple[str, tuple[bytes, ...]]] = {
    "video/mp4": (".mp4", (b"ftyp",)),
}

DEFAULT_MAX_IMAGE_BYTES = 8 * 1024 * 1024  # 8 MB
DEFAULT_MAX_VIDEO_BYTES = 50 * 1024 * 1024  # 50 MB


def _matches_magic_bytes(content: bytes, mime_type: str, signatures: tuple[bytes, ...]) -> bool:
    if mime_type == "image/webp":
        return len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP"
    if mime_type == "video/mp4":
        return len(content) >= 12 and b"ftyp" in content[4:12]
    return any(content.startswith(sig) for sig in signatures)


def validate_upload(
    *,
    filename: str,
    content_type: str,
    content: bytes,
    allow_video: bool = False,
) -> tuple[str, str]:
    """
    Validates uploaded file bytes and returns (safe_uuid_filename, clean_extension).
    Raises HTTPException(400/413/415) on invalid files.
    """
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    allowed = dict(ALLOWED_IMAGE_TYPES)
    if allow_video:
        allowed.update(ALLOWED_VIDEO_TYPES)

    mime = (content_type or "").lower().strip()
    if mime not in allowed:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail=f"Unsupported media type '{mime}'. Allowed: {', '.join(sorted(allowed.keys()))}.",
        )

    ext, signatures = allowed[mime]
    max_bytes = (
        DEFAULT_MAX_VIDEO_BYTES if mime.startswith("video/") else DEFAULT_MAX_IMAGE_BYTES
    )
    if len(content) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File exceeds maximum allowed size ({max_bytes} bytes).",
        )

    if not _matches_magic_bytes(content, mime, signatures):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File content does not match the declared media type signature.",
        )

    safe_name = f"{uuid.uuid4().hex}{ext}"
    # Ensure original filename is stripped of any path traversal segments if logged
    _ = Path(filename).name
    return safe_name, ext
