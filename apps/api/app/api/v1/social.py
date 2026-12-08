"""
Website-Native ASRT Social System API:
- Friend requests (send, accept, decline, cancel, remove)
- Blocks & Abuse Reports (user or specific message)
- Private 1-to-1 Conversations & Direct Messages (strict participant-only isolation)
- Lightweight WebSocket real-time delivery + REST fallback
- Truthful Discord notification opt-in preferences
"""

from collections import defaultdict, deque
from datetime import datetime, timezone
import html
import time
from typing import Any

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Query,
    WebSocket,
    WebSocketDisconnect,
    status,
)
from pydantic import BaseModel, Field
from sqlalchemy import and_, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import AsyncSessionLocal, get_db
from app.core.security import SESSION_COOKIE_NAME, decode_access_token, get_current_user
from app.models.drivers import DriverNotification, DriverProfile
from app.models.social import (
    Conversation,
    ConversationParticipant,
    DirectMessage,
    DriverBlock,
    Friendship,
    UserReport,
)
from app.models.users import User

router = APIRouter(prefix="/social", tags=["ASRT Social & Private Messaging"])


# ---------------------------------------------------------------------------
# Lightweight per-driver anti-spam sliding-window rate limiter
# ---------------------------------------------------------------------------
_ACTION_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def _check_driver_rate_limit(driver_id: str, action: str, max_hits: int, window_sec: int) -> None:
    key = f"{action}:{driver_id}"
    now = time.monotonic()
    bucket = _ACTION_BUCKETS[key]
    while bucket and (now - bucket[0]) > window_sec:
        bucket.popleft()
    if len(bucket) >= max_hits:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Rate limit reached for this social action. Please wait a moment and try again.",
        )
    bucket.append(now)


# ---------------------------------------------------------------------------
# Lightweight in-memory WebSocket connection manager (zero paid infra)
# ---------------------------------------------------------------------------
class SocialConnectionManager:
    def __init__(self) -> None:
        self._connections: dict[str, set[WebSocket]] = defaultdict(set)

    async def connect(self, driver_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        self._connections[driver_id].add(websocket)

    def disconnect(self, driver_id: str, websocket: WebSocket) -> None:
        conns = self._connections.get(driver_id)
        if conns:
            conns.discard(websocket)
            if not conns:
                self._connections.pop(driver_id, None)

    async def send_to_driver(self, driver_id: str, event: dict[str, Any]) -> None:
        conns = list(self._connections.get(driver_id, ()))
        dead: list[WebSocket] = []
        for ws in conns:
            try:
                await ws.send_json(event)
            except Exception:
                dead.append(ws)
        for ws in dead:
            self.disconnect(driver_id, ws)


ws_manager = SocialConnectionManager()


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
def canonical_pair_key(driver_a: str, driver_b: str) -> str:
    lo, hi = sorted([driver_a, driver_b])
    return f"{lo}:{hi}"


def _driver_summary(driver: DriverProfile) -> dict[str, Any]:
    return {
        "driver_id": driver.id,
        "slug": driver.slug,
        "racing_name": driver.racing_name,
        "avatar_url": driver.approved_portrait_url or driver.avatar_url or "",
        "is_sim_shepherd": driver.is_sim_shepherd,
        "steam_verified": driver.steam_verified_at is not None,
        "discord_linked": driver.discord_linked_at is not None,
        "discord_username": driver.discord_username,
    }


async def _get_my_driver(user: User, db: AsyncSession) -> DriverProfile:
    drv = (
        await db.execute(select(DriverProfile).where(DriverProfile.user_id == user.id))
    ).scalar_one_or_none()
    if drv is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="A driver profile is required to use ASRT Friends & Private Messaging.",
        )
    return drv


async def _is_blocked_between(db: AsyncSession, driver_a: str, driver_b: str) -> bool:
    row = (
        await db.execute(
            select(DriverBlock.id).where(
                or_(
                    and_(
                        DriverBlock.blocker_driver_id == driver_a,
                        DriverBlock.blocked_driver_id == driver_b,
                    ),
                    and_(
                        DriverBlock.blocker_driver_id == driver_b,
                        DriverBlock.blocked_driver_id == driver_a,
                    ),
                )
            )
        )
    ).scalar_one_or_none()
    return row is not None


async def _get_friendship(db: AsyncSession, driver_a: str, driver_b: str) -> Friendship | None:
    pkey = canonical_pair_key(driver_a, driver_b)
    return (
        await db.execute(select(Friendship).where(Friendship.pair_key == pkey))
    ).scalar_one_or_none()


def _sanitize_message_body(raw: str) -> str:
    cleaned = raw.strip()
    if not cleaned:
        raise HTTPException(status_code=400, detail="Message body cannot be empty.")
    # Escape raw HTML angle brackets so no script/HTML injection can ever survive
    return html.escape(cleaned, quote=False)


# ---------------------------------------------------------------------------
# Request schemas
# ---------------------------------------------------------------------------
class BlockRequest(BaseModel):
    reason: str = Field(default="", max_length=240)


class ReportCreateRequest(BaseModel):
    reported_driver_id: str = Field(min_length=1, max_length=64)
    message_id: str | None = Field(default=None, max_length=64)
    category: str = Field(
        default="other", pattern=r"^(harassment|spam|impersonation|message_abuse|other)$"
    )
    details: str = Field(min_length=5, max_length=2000)


class DirectMessageCreateRequest(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class DiscordPreferenceUpdateRequest(BaseModel):
    discord_notify_enabled: bool


# ---------------------------------------------------------------------------
# Friends Endpoints
# ---------------------------------------------------------------------------
@router.get("/friends")
async def list_friends_and_requests(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    rows = (
        await db.execute(
            select(Friendship).where(
                or_(
                    Friendship.requester_driver_id == me.id,
                    Friendship.addressee_driver_id == me.id,
                )
            )
        )
    ).scalars().all()

    other_ids: set[str] = set()
    for r in rows:
        other_ids.add(r.addressee_driver_id if r.requester_driver_id == me.id else r.requester_driver_id)

    blocks = (
        await db.execute(
            select(DriverBlock).where(DriverBlock.blocker_driver_id == me.id)
        )
    ).scalars().all()
    for b in blocks:
        other_ids.add(b.blocked_driver_id)

    drivers_map: dict[str, DriverProfile] = {}
    if other_ids:
        drv_rows = (
            await db.execute(select(DriverProfile).where(DriverProfile.id.in_(other_ids)))
        ).scalars().all()
        drivers_map = {d.id: d for d in drv_rows}

    accepted: list[dict[str, Any]] = []
    incoming: list[dict[str, Any]] = []
    outgoing: list[dict[str, Any]] = []

    for r in sorted(rows, key=lambda x: x.updated_at, reverse=True):
        other_id = r.addressee_driver_id if r.requester_driver_id == me.id else r.requester_driver_id
        other = drivers_map.get(other_id)
        if other is None:
            continue
        item = {
            "friendship_id": r.id,
            "status": r.status,
            "created_at": r.created_at.isoformat(),
            "responded_at": r.responded_at.isoformat() if r.responded_at else None,
            "driver": _driver_summary(other),
        }
        if r.status == "accepted":
            accepted.append(item)
        elif r.status == "pending":
            if r.addressee_driver_id == me.id:
                incoming.append(item)
            else:
                outgoing.append(item)

    blocked_list = [
        {
            "block_id": b.id,
            "blocked_at": b.created_at.isoformat(),
            "reason": b.reason,
            "driver": _driver_summary(drivers_map[b.blocked_driver_id]),
        }
        for b in blocks
        if b.blocked_driver_id in drivers_map
    ]

    return {
        "accepted": accepted,
        "incoming": incoming,
        "outgoing": outgoing,
        "blocked": blocked_list,
        "counts": {
            "friends": len(accepted),
            "incoming": len(incoming),
            "outgoing": len(outgoing),
            "blocked": len(blocked_list),
        },
    }


@router.post("/friends/request/{target_driver_id}", status_code=status.HTTP_201_CREATED)
async def send_friend_request(
    target_driver_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    _check_driver_rate_limit(me.id, "friend_request", max_hits=20, window_sec=60)

    if target_driver_id == me.id:
        raise HTTPException(status_code=400, detail="You cannot send a friend request to yourself.")

    target = (
        await db.execute(select(DriverProfile).where(DriverProfile.id == target_driver_id))
    ).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="Target driver not found.")

    if await _is_blocked_between(db, me.id, target.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Friend requests are unavailable because a block is active between these drivers.",
        )

    pkey = canonical_pair_key(me.id, target.id)
    existing = (
        await db.execute(select(Friendship).where(Friendship.pair_key == pkey))
    ).scalar_one_or_none()

    if existing is not None:
        if existing.status == "accepted":
            raise HTTPException(status_code=409, detail="You are already friends with this driver.")
        if existing.status == "pending":
            raise HTTPException(
                status_code=409,
                detail="A pending friend request already exists between you and this driver.",
            )
        # Re-open a previously declined or cancelled pair
        existing.requester_driver_id = me.id
        existing.addressee_driver_id = target.id
        existing.status = "pending"
        existing.responded_at = None
        friendship = existing
    else:
        friendship = Friendship(
            pair_key=pkey,
            requester_driver_id=me.id,
            addressee_driver_id=target.id,
            status="pending",
        )
        db.add(friendship)

    db.add(
        DriverNotification(
            driver_id=target.id,
            category="social",
            title=f"New Friend Request from {me.racing_name}",
            message=f"{me.racing_name} sent you an ASRT friend request.",
            link_href="/drivers/portal#friends",
        )
    )
    await db.commit()
    await db.refresh(friendship)
    await ws_manager.send_to_driver(
        target.id,
        {
            "type": "friend_request",
            "friendship_id": friendship.id,
            "from_driver": _driver_summary(me),
        },
    )
    return {
        "friendship_id": friendship.id,
        "status": friendship.status,
        "target_driver_id": target.id,
    }


@router.post("/friends/{friendship_id}/accept")
async def accept_friend_request(
    friendship_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    fr = (
        await db.execute(select(Friendship).where(Friendship.id == friendship_id))
    ).scalar_one_or_none()
    if fr is None or fr.addressee_driver_id != me.id:
        raise HTTPException(status_code=404, detail="Incoming friend request not found.")
    if fr.status != "pending":
        raise HTTPException(status_code=400, detail=f"Cannot accept request in '{fr.status}' state.")
    if await _is_blocked_between(db, fr.requester_driver_id, me.id):
        raise HTTPException(status_code=403, detail="Cannot accept request while a block is active.")

    fr.status = "accepted"
    fr.responded_at = datetime.now(timezone.utc)
    db.add(
        DriverNotification(
            driver_id=fr.requester_driver_id,
            category="social",
            title=f"{me.racing_name} Accepted Your Friend Request",
            message=f"You and {me.racing_name} are now ASRT friends and can message privately.",
            link_href="/drivers/portal#chat",
        )
    )
    await db.commit()
    await ws_manager.send_to_driver(
        fr.requester_driver_id,
        {"type": "friend_accepted", "friendship_id": fr.id, "by_driver": _driver_summary(me)},
    )
    return {"friendship_id": fr.id, "status": "accepted"}


@router.post("/friends/{friendship_id}/decline")
async def decline_friend_request(
    friendship_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    fr = (
        await db.execute(select(Friendship).where(Friendship.id == friendship_id))
    ).scalar_one_or_none()
    if fr is None or fr.addressee_driver_id != me.id or fr.status != "pending":
        raise HTTPException(status_code=404, detail="Pending incoming friend request not found.")
    fr.status = "declined"
    fr.responded_at = datetime.now(timezone.utc)
    await db.commit()
    return {"friendship_id": fr.id, "status": "declined"}


@router.post("/friends/{friendship_id}/cancel")
async def cancel_friend_request(
    friendship_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    fr = (
        await db.execute(select(Friendship).where(Friendship.id == friendship_id))
    ).scalar_one_or_none()
    if fr is None or fr.requester_driver_id != me.id or fr.status != "pending":
        raise HTTPException(status_code=404, detail="Pending outgoing friend request not found.")
    fr.status = "cancelled"
    fr.responded_at = datetime.now(timezone.utc)
    await db.commit()
    return {"friendship_id": fr.id, "status": "cancelled"}


@router.delete("/friends/{target_driver_id}")
async def remove_friend(
    target_driver_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    fr = await _get_friendship(db, me.id, target_driver_id)
    if fr is None or fr.status != "accepted":
        raise HTTPException(status_code=404, detail="Active friendship not found.")
    await db.delete(fr)
    await db.commit()
    return {"status": "removed", "target_driver_id": target_driver_id}


# ---------------------------------------------------------------------------
# Block & Report Endpoints
# ---------------------------------------------------------------------------
@router.post("/blocks/{target_driver_id}", status_code=status.HTTP_201_CREATED)
async def block_driver(
    target_driver_id: str,
    payload: BlockRequest | None = None,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    if target_driver_id == me.id:
        raise HTTPException(status_code=400, detail="You cannot block yourself.")

    target = (
        await db.execute(select(DriverProfile).where(DriverProfile.id == target_driver_id))
    ).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="Target driver not found.")

    existing = (
        await db.execute(
            select(DriverBlock).where(
                DriverBlock.blocker_driver_id == me.id,
                DriverBlock.blocked_driver_id == target.id,
            )
        )
    ).scalar_one_or_none()
    if existing is None:
        db.add(
            DriverBlock(
                blocker_driver_id=me.id,
                blocked_driver_id=target.id,
                reason=(payload.reason.strip() if payload else ""),
            )
        )

    # Immediately sever any pending or accepted friendship between the pair
    fr = await _get_friendship(db, me.id, target.id)
    if fr is not None:
        await db.delete(fr)

    await db.commit()
    return {"status": "blocked", "target_driver_id": target.id}


@router.delete("/blocks/{target_driver_id}")
async def unblock_driver(
    target_driver_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    blk = (
        await db.execute(
            select(DriverBlock).where(
                DriverBlock.blocker_driver_id == me.id,
                DriverBlock.blocked_driver_id == target_driver_id,
            )
        )
    ).scalar_one_or_none()
    if blk is None:
        raise HTTPException(status_code=404, detail="Block record not found.")
    await db.delete(blk)
    await db.commit()
    return {"status": "unblocked", "target_driver_id": target_driver_id}


@router.post("/reports", status_code=status.HTTP_201_CREATED)
async def submit_user_or_message_report(
    payload: ReportCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    _check_driver_rate_limit(me.id, "report", max_hits=10, window_sec=300)

    if payload.reported_driver_id == me.id:
        raise HTTPException(status_code=400, detail="You cannot report yourself.")

    target = (
        await db.execute(
            select(DriverProfile).where(DriverProfile.id == payload.reported_driver_id)
        )
    ).scalar_one_or_none()
    if target is None:
        raise HTTPException(status_code=404, detail="Reported driver not found.")

    verified_message_id: str | None = None
    if payload.message_id:
        msg = (
            await db.execute(
                select(DirectMessage).where(DirectMessage.id == payload.message_id)
            )
        ).scalar_one_or_none()
        if msg is None:
            raise HTTPException(status_code=404, detail="Reported message not found.")
        # Reporter must be a participant in that conversation
        part = (
            await db.execute(
                select(ConversationParticipant.id).where(
                    ConversationParticipant.conversation_id == msg.conversation_id,
                    ConversationParticipant.driver_id == me.id,
                )
            )
        ).scalar_one_or_none()
        if part is None:
            raise HTTPException(
                status_code=403, detail="You can only report messages in your own conversations."
            )
        msg.is_reported = True
        verified_message_id = msg.id

    report = UserReport(
        reporter_driver_id=me.id,
        reported_driver_id=target.id,
        message_id=verified_message_id,
        category=payload.category,
        details=payload.details.strip(),
        status="open",
    )
    db.add(report)
    await db.commit()
    await db.refresh(report)
    return {
        "report_id": report.id,
        "status": report.status,
        "message": "Your abuse report has been logged for ASRT moderation review.",
    }


# ---------------------------------------------------------------------------
# Private 1-to-1 Conversations & Direct Messages (Strict Participant Isolation)
# ---------------------------------------------------------------------------
async def _require_participant(
    db: AsyncSession, conversation_id: str, driver_id: str
) -> tuple[Conversation, ConversationParticipant, ConversationParticipant]:
    conv = (
        await db.execute(
            select(Conversation)
            .options(selectinload(Conversation.participants))
            .where(Conversation.id == conversation_id)
        )
    ).scalar_one_or_none()
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    my_part = next((p for p in conv.participants if p.driver_id == driver_id), None)
    if my_part is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: you are not a participant in this private conversation.",
        )
    other_part = next((p for p in conv.participants if p.driver_id != driver_id), None)
    if other_part is None:
        raise HTTPException(status_code=404, detail="Conversation counterpart unavailable.")
    return conv, my_part, other_part


@router.get("/conversations")
async def list_conversations(
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    my_parts = (
        await db.execute(
            select(ConversationParticipant).where(ConversationParticipant.driver_id == me.id)
        )
    ).scalars().all()
    if not my_parts:
        return {"conversations": [], "total_unread": 0}

    conv_ids = [p.conversation_id for p in my_parts]
    convs = (
        await db.execute(
            select(Conversation)
            .options(selectinload(Conversation.participants))
            .where(Conversation.id.in_(conv_ids))
            .order_by(Conversation.last_message_at.desc().nullslast(), Conversation.created_at.desc())
        )
    ).scalars().all()

    other_ids = {
        p.driver_id for c in convs for p in c.participants if p.driver_id != me.id
    }
    drivers_map: dict[str, DriverProfile] = {}
    if other_ids:
        rows = (
            await db.execute(select(DriverProfile).where(DriverProfile.id.in_(other_ids)))
        ).scalars().all()
        drivers_map = {d.id: d for d in rows}

    results: list[dict[str, Any]] = []
    total_unread = 0

    for conv in convs:
        my_part = next((p for p in conv.participants if p.driver_id == me.id), None)
        other_part = next((p for p in conv.participants if p.driver_id != me.id), None)
        if my_part is None or other_part is None or other_part.driver_id not in drivers_map:
            continue

        last_msg = (
            await db.execute(
                select(DirectMessage)
                .where(DirectMessage.conversation_id == conv.id)
                .order_by(DirectMessage.created_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()

        unread_query = select(DirectMessage.id).where(
            DirectMessage.conversation_id == conv.id,
            DirectMessage.sender_driver_id != me.id,
            DirectMessage.is_deleted.is_(False),
        )
        if my_part.last_read_at is not None:
            unread_query = unread_query.where(DirectMessage.created_at > my_part.last_read_at)
        unread_count = len((await db.execute(unread_query)).scalars().all())
        total_unread += unread_count

        fr = await _get_friendship(db, me.id, other_part.driver_id)
        blocked = await _is_blocked_between(db, me.id, other_part.driver_id)

        results.append(
            {
                "conversation_id": conv.id,
                "other_driver": _driver_summary(drivers_map[other_part.driver_id]),
                "can_send": bool(fr and fr.status == "accepted" and not blocked),
                "is_blocked": blocked,
                "unread_count": unread_count,
                "last_message_at": conv.last_message_at.isoformat() if conv.last_message_at else None,
                "last_message_preview": (
                    "[Message deleted]"
                    if (last_msg and last_msg.is_deleted)
                    else (last_msg.body[:120] if last_msg else "")
                ),
            }
        )

    return {"conversations": results, "total_unread": total_unread}


@router.post("/conversations/with/{target_driver_id}")
async def open_or_create_conversation(
    target_driver_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    if target_driver_id == me.id:
        raise HTTPException(status_code=400, detail="Cannot start a conversation with yourself.")

    if await _is_blocked_between(db, me.id, target_driver_id):
        raise HTTPException(status_code=403, detail="Messaging is blocked between these drivers.")

    fr = await _get_friendship(db, me.id, target_driver_id)
    if fr is None or fr.status != "accepted":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Private messaging is only available between accepted ASRT friends.",
        )

    pkey = canonical_pair_key(me.id, target_driver_id)
    conv = (
        await db.execute(select(Conversation).where(Conversation.pair_key == pkey))
    ).scalar_one_or_none()
    if conv is None:
        conv = Conversation(pair_key=pkey)
        db.add(conv)
        await db.flush()
        db.add(ConversationParticipant(conversation_id=conv.id, driver_id=me.id))
        db.add(ConversationParticipant(conversation_id=conv.id, driver_id=target_driver_id))
        await db.commit()
        await db.refresh(conv)

    return {"conversation_id": conv.id, "pair_key": conv.pair_key}


@router.get("/conversations/{conversation_id}/messages")
async def list_conversation_messages(
    conversation_id: str,
    limit: int = Query(default=40, ge=1, le=100),
    before_id: str | None = Query(default=None),
    mark_read: bool = Query(default=False),
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    conv, my_part, other_part = await _require_participant(db, conversation_id, me.id)

    query = select(DirectMessage).where(DirectMessage.conversation_id == conv.id)
    if before_id:
        pivot = (
            await db.execute(
                select(DirectMessage.created_at).where(
                    DirectMessage.id == before_id,
                    DirectMessage.conversation_id == conv.id,
                )
            )
        ).scalar_one_or_none()
        if pivot is not None:
            query = query.where(DirectMessage.created_at < pivot)

    rows = (
        await db.execute(query.order_by(DirectMessage.created_at.desc()).limit(limit))
    ).scalars().all()
    rows = list(reversed(rows))

    if mark_read:
        my_part.last_read_at = datetime.now(timezone.utc)
        await db.commit()

    return {
        "conversation_id": conv.id,
        "other_driver_id": other_part.driver_id,
        "messages": [
            {
                "id": m.id,
                "conversation_id": m.conversation_id,
                "sender_driver_id": m.sender_driver_id,
                "is_mine": m.sender_driver_id == me.id,
                "body": "" if m.is_deleted else m.body,
                "is_deleted": m.is_deleted,
                "is_reported": m.is_reported,
                "created_at": m.created_at.isoformat(),
            }
            for m in rows
        ],
    }


@router.post("/conversations/{conversation_id}/messages", status_code=status.HTTP_201_CREATED)
async def send_direct_message(
    conversation_id: str,
    payload: DirectMessageCreateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    _check_driver_rate_limit(me.id, "direct_message", max_hits=30, window_sec=60)

    conv, my_part, other_part = await _require_participant(db, conversation_id, me.id)
    if await _is_blocked_between(db, me.id, other_part.driver_id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot send messages because a block is active.",
        )

    fr = await _get_friendship(db, me.id, other_part.driver_id)
    if fr is None or fr.status != "accepted":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Messaging requires an active accepted friendship.",
        )

    sanitized_body = _sanitize_message_body(payload.body)
    now = datetime.now(timezone.utc)
    msg = DirectMessage(
        conversation_id=conv.id,
        sender_driver_id=me.id,
        body=sanitized_body,
    )
    db.add(msg)
    conv.last_message_at = now
    my_part.last_read_at = now
    await db.commit()
    await db.refresh(msg)

    event_payload = {
        "type": "direct_message",
        "conversation_id": conv.id,
        "message": {
            "id": msg.id,
            "conversation_id": msg.conversation_id,
            "sender_driver_id": msg.sender_driver_id,
            "body": msg.body,
            "is_deleted": False,
            "is_reported": False,
            "created_at": msg.created_at.isoformat(),
        },
    }
    await ws_manager.send_to_driver(other_part.driver_id, event_payload)

    return {
        "id": msg.id,
        "conversation_id": conv.id,
        "sender_driver_id": me.id,
        "is_mine": True,
        "body": msg.body,
        "is_deleted": False,
        "created_at": msg.created_at.isoformat(),
    }


@router.post("/conversations/{conversation_id}/read")
async def mark_conversation_read(
    conversation_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    _conv, my_part, _other = await _require_participant(db, conversation_id, me.id)
    my_part.last_read_at = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "read", "conversation_id": conversation_id}


@router.delete("/messages/{message_id}")
async def delete_own_message(
    message_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    msg = (
        await db.execute(select(DirectMessage).where(DirectMessage.id == message_id))
    ).scalar_one_or_none()
    if msg is None:
        raise HTTPException(status_code=404, detail="Message not found.")
    if msg.sender_driver_id != me.id:
        raise HTTPException(status_code=403, detail="You can only delete your own messages.")

    # Scrub message content cleanly so deleted private text is not retained
    msg.is_deleted = True
    msg.body = ""
    msg.deleted_at = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "deleted", "message_id": msg.id}


@router.patch("/discord-preferences")
async def update_discord_preferences(
    payload: DiscordPreferenceUpdateRequest,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    me = await _get_my_driver(user, db)
    me.discord_notify_enabled = payload.discord_notify_enabled
    await db.commit()
    return {
        "discord_notify_enabled": me.discord_notify_enabled,
        "note": (
            "Opt-in saved for future ARC Discord notifications. "
            "ASRT website messaging works independently without Discord."
        ),
    }


# ---------------------------------------------------------------------------
# Lightweight WebSocket Live Messaging Endpoint (cookie or query token auth)
# ---------------------------------------------------------------------------
@router.websocket("/ws")
async def social_websocket(websocket: WebSocket):
    raw_token = websocket.cookies.get(SESSION_COOKIE_NAME) or websocket.query_params.get("token")
    if not raw_token:
        await websocket.close(code=4401)
        return
    try:
        payload = decode_access_token(raw_token)
        user_id = payload.get("sub")
        if not user_id:
            await websocket.close(code=4401)
            return
    except HTTPException:
        await websocket.close(code=4401)
        return

    async with AsyncSessionLocal() as db:
        driver = (
            await db.execute(select(DriverProfile).where(DriverProfile.user_id == user_id))
        ).scalar_one_or_none()
    if driver is None:
        await websocket.close(code=4403)
        return

    await ws_manager.connect(driver.id, websocket)
    try:
        await websocket.send_json({"type": "connected", "driver_id": driver.id})
        while True:
            # Keep connection alive; clients send pings or simple JSON heartbeats
            data = await websocket.receive_text()
            if data == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        ws_manager.disconnect(driver.id, websocket)
    except Exception:
        ws_manager.disconnect(driver.id, websocket)
