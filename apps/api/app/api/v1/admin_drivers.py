from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import require_roles
from app.models.drivers import DriverNotification, DriverProfile, TeamMembershipRequest
from app.models.users import AdminAuditLog, User
from app.schemas.driver_portal import (
    AdminDriverReviewRequest,
    AdminTeamRequestDecision,
    DriverProfileSelfOut,
    TeamMembershipRequestOut,
)

router = APIRouter(prefix="/admin", tags=["Admin Driver & Team Governance"])


@router.get("/drivers")
async def admin_list_drivers(
    approval_status: str | None = Query(default=None),
    onboarding_status: str | None = Query(default=None),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("owner", "admin", "steward")),
):
    query = select(DriverProfile).options(selectinload(DriverProfile.simulators))
    if approval_status:
        query = query.where(DriverProfile.approval_status == approval_status)
    if onboarding_status:
        query = query.where(DriverProfile.onboarding_status == onboarding_status)
    rows = (
        await db.execute(
            query.order_by(DriverProfile.created_at.desc()).offset(offset).limit(limit)
        )
    ).scalars().all()
    return [DriverProfileSelfOut.model_validate(d).model_dump(mode="json") for d in rows]


@router.patch("/drivers/{driver_id}/review", response_model=DriverProfileSelfOut)
async def admin_review_driver(
    driver_id: str,
    payload: AdminDriverReviewRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin", "steward")),
):
    driver = (
        await db.execute(select(DriverProfile).where(DriverProfile.id == driver_id))
    ).scalar_one_or_none()
    if driver is None:
        raise HTTPException(status_code=404, detail="Driver profile not found.")

    now = datetime.now(timezone.utc)
    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(driver, field, value)

    if payload.approval_status == "approved":
        driver.approved_by_user_id = current_user.id
        driver.approved_at = now
        db.add(
            DriverNotification(
                driver_id=driver.id,
                category="admin",
                title="ASRT Driver Profile Approved",
                message=payload.approval_notes or "Your ASRT driver profile has been approved by staff.",
                link_href="/drivers/portal",
            )
        )
    elif payload.approval_status in ("changes_requested", "rejected"):
        driver.is_public = False
        driver.is_featured = False
        db.add(
            DriverNotification(
                driver_id=driver.id,
                category="admin",
                title=f"Profile Review Update: {payload.approval_status.replace('_', ' ').title()}",
                message=payload.approval_notes or "Please review your profile details and resubmit.",
                link_href="/drivers/portal",
            )
        )

    db.add(
        AdminAuditLog(
            actor_user_id=current_user.id,
            action="admin.driver.review",
            resource_type="driver_profile",
            resource_id=driver.id,
            metadata_json={"changes": list(changes.keys()), "approval_status": driver.approval_status},
            ip_address=request.client.host if request.client else None,
        )
    )
    await db.commit()
    await db.refresh(driver)
    return DriverProfileSelfOut.model_validate(driver)


@router.get("/team-requests", response_model=list[TeamMembershipRequestOut])
async def admin_list_team_requests(
    status_filter: str | None = Query(default=None, alias="status"),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("owner", "admin", "steward")),
):
    query = select(TeamMembershipRequest)
    if status_filter:
        query = query.where(TeamMembershipRequest.status == status_filter)
    rows = (
        await db.execute(query.order_by(TeamMembershipRequest.created_at.desc()).limit(100))
    ).scalars().all()
    return [TeamMembershipRequestOut.model_validate(r) for r in rows]


@router.patch("/team-requests/{request_id}", response_model=TeamMembershipRequestOut)
async def admin_decide_team_request(
    request_id: str,
    payload: AdminTeamRequestDecision,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    req = (
        await db.execute(select(TeamMembershipRequest).where(TeamMembershipRequest.id == request_id))
    ).scalar_one_or_none()
    if req is None:
        raise HTTPException(status_code=404, detail="Team membership request not found.")

    driver = (
        await db.execute(select(DriverProfile).where(DriverProfile.id == req.driver_id))
    ).scalar_one_or_none()

    now = datetime.now(timezone.utc)
    req.status = payload.status
    req.review_notes = payload.review_notes
    req.reviewed_by_user_id = current_user.id
    req.reviewed_at = now

    if driver is not None:
        if payload.status == "approved":
            driver.is_sim_shepherd = True
            driver.sim_shepherd_role = payload.sim_shepherd_role or req.preferred_role
        db.add(
            DriverNotification(
                driver_id=driver.id,
                category="team",
                title=f"{req.team_name} Application {payload.status.title()}",
                message=payload.review_notes
                or f"Your {req.team_name} membership application was {payload.status}.",
                link_href="/drivers/portal#team",
            )
        )

    db.add(
        AdminAuditLog(
            actor_user_id=current_user.id,
            action=f"admin.team_request.{payload.status}",
            resource_type="team_membership_request",
            resource_id=req.id,
            metadata_json={"driver_id": req.driver_id, "team_name": req.team_name},
            ip_address=request.client.host if request.client else None,
        )
    )
    await db.commit()
    await db.refresh(req)
    return TeamMembershipRequestOut.model_validate(req)


@router.get("/audit-logs")
async def admin_list_audit_logs(
    limit: int = Query(default=50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(require_roles("owner", "admin")),
):
    rows = (
        await db.execute(
            select(AdminAuditLog).order_by(AdminAuditLog.created_at.desc()).limit(limit)
        )
    ).scalars().all()
    return [
        {
            "id": log.id,
            "actor_user_id": log.actor_user_id,
            "action": log.action,
            "resource_type": log.resource_type,
            "resource_id": log.resource_id,
            "metadata": log.metadata_json,
            "created_at": log.created_at.isoformat(),
        }
        for log in rows
    ]
