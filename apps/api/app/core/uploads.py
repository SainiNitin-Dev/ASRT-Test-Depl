"""
Secure media upload validation (MIME allowlist, magic-byte signature verification,
size enforcement, and safe UUID filename generation).
Original uploads are always preserved untouched.
"""

from pathlib import Path
import struct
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


def extract_image_dimensions(content: bytes, mime_type: str) -> tuple[int, int] | None:
    """Pure-Python header parser for PNG, JPEG, and WebP dimensions (zero external dependencies)."""
    mime = (mime_type or "").lower().strip()
    try:
        if mime == "image/png" and len(content) >= 24 and content[:8] == b"\x89PNG\r\n\x1a\n":
            w, h = struct.unpack(">II", content[16:24])
            return int(w), int(h)
        if mime == "image/jpeg" and len(content) >= 4 and content[:2] == b"\xff\xd8":
            i = 2
            n = len(content)
            while i + 4 <= n:
                if content[i] != 0xFF:
                    i += 1
                    continue
                while i < n and content[i] == 0xFF:
                    i += 1
                if i >= n:
                    break
                marker = content[i]
                i += 1
                if marker in (0xD8, 0xD9, 0x01) or (0xD0 <= marker <= 0xD7):
                    continue
                if i + 2 > n:
                    break
                seg_len = struct.unpack(">H", content[i : i + 2])[0]
                if seg_len < 2 or i + seg_len > n:
                    break
                if marker in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
                    if seg_len >= 7:
                        h, w = struct.unpack(">HH", content[i + 3 : i + 7])
                        return int(w), int(h)
                i += seg_len
        if mime == "image/webp" and len(content) >= 30 and content[:4] == b"RIFF" and content[8:12] == b"WEBP":
            chunk = content[12:16]
            if chunk == b"VP8X" and len(content) >= 30:
                w = 1 + int.from_bytes(content[24:27], "little")
                h = 1 + int.from_bytes(content[27:30], "little")
                return w, h
            if chunk == b"VP8 " and len(content) >= 30:
                w = struct.unpack("<H", content[26:28])[0] & 0x3FFF
                h = struct.unpack("<H", content[28:30])[0] & 0x3FFF
                return int(w), int(h)
            if chunk == b"VP8L" and len(content) >= 25:
                bits = struct.unpack("<I", content[21:25])[0]
                w = (bits & 0x3FFF) + 1
                h = ((bits >> 14) & 0x3FFF) + 1
                return int(w), int(h)
    except Exception:
        return None
    return None


def validate_banner_image_dimensions(
    content: bytes,
    mime_type: str,
    *,
    min_width: int = 640,
    min_height: int = 240,
    max_width: int = 8192,
    max_height: int = 8192,
) -> tuple[int, int]:
    dims = extract_image_dimensions(content, mime_type)
    if dims is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unable to read image dimensions. Upload a valid PNG, JPEG, or WebP banner image.",
        )
    w, h = dims
    if w < min_width or h < min_height:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Banner image is too small ({w}x{h}px). Minimum required size is {min_width}x{min_height}px.",
        )
    if w > max_width or h > max_height:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Banner image exceeds maximum dimensions ({max_width}x{max_height}px).",
        )
    return w, h
