from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.core.database import get_db
from app.core.security import require_roles
from app.models.cms import BrandSettings, NavigationItem, PageSection, PageVersion, SitePage
from app.models.users import AdminAuditLog, User
from app.schemas.cms import (
    BrandSettingsOut,
    BrandSettingsUpdate,
    NavigationItemOut,
    PageSectionOut,
    PageSectionUpdate,
    SiteConfigOut,
    SitePageOut,
)

router = APIRouter(prefix="/cms", tags=["CMS & Owner Visual Control"])


@router.get("/site-config", response_model=SiteConfigOut)
async def get_site_config(db: AsyncSession = Depends(get_db)):
    brand_res = await db.execute(
        select(BrandSettings).where(BrandSettings.singleton_key == "primary")
    )
    brand = brand_res.scalar_one_or_none()
    if brand is None:
        raise HTTPException(status_code=500, detail="Brand settings not initialized.")

    nav_res = await db.execute(
        select(NavigationItem)
        .where(NavigationItem.is_visible.is_(True))
        .order_by(NavigationItem.sort_order.asc())
    )
    return SiteConfigOut(
        brand=BrandSettingsOut.model_validate(brand),
        navigation=[NavigationItemOut.model_validate(n) for n in nav_res.scalars().all()],
    )


@router.get("/pages/{slug}", response_model=SitePageOut)
async def get_public_page(slug: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(SitePage)
        .options(selectinload(SitePage.sections))
        .where(SitePage.slug == slug, SitePage.status == "published")
    )
    page = result.scalar_one_or_none()
    if page is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Page not found.")
    return SitePageOut.model_validate(page)


@router.patch("/admin/brand", response_model=BrandSettingsOut)
async def update_brand_settings(
    payload: BrandSettingsUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin")),
):
    brand_res = await db.execute(
        select(BrandSettings).where(BrandSettings.singleton_key == "primary")
    )
    brand = brand_res.scalar_one_or_none()
    if brand is None:
        raise HTTPException(status_code=404, detail="Brand settings not found.")

    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(brand, field, value)

    db.add(
        AdminAuditLog(
            actor_user_id=current_user.id,
            action="brand.update",
            resource_type="brand_settings",
            resource_id=brand.id,
            metadata_json={"updated_fields": list(changes.keys())},
            ip_address=request.client.host if request.client else None,
        )
    )
    await db.commit()
    await db.refresh(brand)
    return BrandSettingsOut.model_validate(brand)


@router.patch("/admin/sections/{section_id}", response_model=PageSectionOut)
async def update_page_section(
    section_id: str,
    payload: PageSectionUpdate,
    request: Request,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_roles("owner", "admin", "editor")),
):
    sec_res = await db.execute(select(PageSection).where(PageSection.id == section_id))
    section = sec_res.scalar_one_or_none()
    if section is None:
        raise HTTPException(status_code=404, detail="Page section not found.")

    changes = payload.model_dump(exclude_unset=True)
    for field, value in changes.items():
        setattr(section, field, value)

    # Create a new version snapshot for version history & rollback support
    versions_res = await db.execute(
        select(PageVersion)
        .where(PageVersion.page_id == section.page_id)
        .order_by(PageVersion.version_number.desc())
        .limit(1)
    )
    latest = versions_res.scalar_one_or_none()
    next_version = (latest.version_number + 1) if latest else 1

    all_sections_res = await db.execute(
        select(PageSection)
        .where(PageSection.page_id == section.page_id)
        .order_by(PageSection.sort_order.asc())
    )
    snapshot_sections = [
        {
            "section_key": s.section_key,
            "section_type": s.section_type,
            "title": s.title,
            "sort_order": s.sort_order,
            "is_visible": s.is_visible,
            "content_json": s.content_json,
            "style_json": s.style_json,
            "animation_json": s.animation_json,
        }
        for s in all_sections_res.scalars().all()
    ]

    db.add(
        PageVersion(
            page_id=section.page_id,
            version_number=next_version,
            status="published",
            change_summary=f"Updated section '{section.section_key}'",
            snapshot_json={"sections": snapshot_sections},
            created_by_user_id=current_user.id,
        )
    )
    db.add(
        AdminAuditLog(
            actor_user_id=current_user.id,
            action="cms.section.update",
            resource_type="page_section",
            resource_id=section.id,
            metadata_json={"section_key": section.section_key, "version": next_version},
            ip_address=request.client.host if request.client else None,
        )
    )
    await db.commit()
    await db.refresh(section)
    return PageSectionOut.model_validate(section)
