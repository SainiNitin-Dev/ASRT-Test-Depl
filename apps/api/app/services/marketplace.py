"""
ASRT Pit Stop — Conservative Canonical Product Matching, Feed Adapters & Affiliate URL Resolution.

Rules:
1. Never fabricate retailers, prices, stock, affiliate URLs, or commissions.
2. Conservative matching ONLY:
   - Never merge bundles with standalone products.
   - Never merge different wheelbase models (e.g., R5 vs R9 vs R12), pedal versions (SRP vs SRP-Lite),
     or different product generations (V1 vs V2 vs V3).
   - Uncertain/partial matches MUST go to ProductMatchingReview (admin queue) rather than auto-merging.
3. Clicks are tracked strictly as clicks — never presented as confirmed sales or earned commission.
"""

import csv
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
import io
import json
import re
from typing import Any
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse
import xml.etree.ElementTree as ET

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.marketplace import (
    CanonicalProduct,
    ProductMatchingReview,
    Retailer,
    RetailerImportJob,
    RetailerIntegration,
    RetailerOffer,
)

STALE_OFFER_DAYS = 14

# Indian sim-racing prospect list (STRICTLY prospects, NOT confirmed affiliate partners!)
INDIAN_RETAILER_PROSPECTS = [
    {"slug": "racesims", "name": "RaceSims", "country_code": "IN", "affiliate_status": "prospect"},
    {"slug": "virtual-racing-hub", "name": "Virtual Racing Hub", "country_code": "IN", "affiliate_status": "prospect"},
    {"slug": "simforge", "name": "Simforge", "country_code": "IN", "affiliate_status": "prospect"},
    {"slug": "raceworld", "name": "RaceWorld", "country_code": "IN", "affiliate_status": "prospect"},
    {"slug": "techcure-india", "name": "TechCure India", "country_code": "IN", "affiliate_status": "prospect"},
    {"slug": "logtech-infoway", "name": "Logtech Infoway", "country_code": "IN", "affiliate_status": "prospect"},
    {"slug": "mig-gaming", "name": "MIG Gaming", "country_code": "IN", "affiliate_status": "prospect"},
    {"slug": "india-sim-racing", "name": "India Sim Racing", "country_code": "IN", "affiliate_status": "prospect"},
]

BUNDLE_KEYWORDS = ("bundle", "combo", "kit", "pack", "ready2race", "ready to race")
GENERATION_PATTERN = re.compile(r"\b(v\d+|gen\s*\d+|mk\s*\d+|pro|lite|plus|se|ultra|max)\b", re.I)


def normalize_token(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", (text or "").lower()).strip()


def make_slug(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", (text or "").lower()).strip("-")[:160] or "product"


def is_bundle_text(title: str, variant: str = "") -> bool:
    combined = f"{title} {variant}".lower()
    return any(k in combined for k in BUNDLE_KEYWORDS)


def extract_variant_markers(text: str) -> set[str]:
    return {m.group(1).lower().replace(" ", "") for m in GENERATION_PATTERN.finditer(text or "")}


def build_canonical_key(brand: str, model: str, variant: str, bundle_flag: bool) -> str:
    b = normalize_token(brand)
    m = normalize_token(model)
    v = normalize_token(variant or "standard")
    kind = "bundle" if bundle_flag else "single"
    return f"{b}::{m}::{v}::{kind}"


def safe_http_url(url: str | None) -> str:
    if not url:
        return ""
    u = url.strip()
    if u.startswith(("https://", "http://")):
        return u
    return ""


def build_offer_affiliate_url(
    retailer_product_url: str,
    explicit_affiliate_url: str,
    retailer: Retailer,
    integration: RetailerIntegration | None,
) -> tuple[str, bool]:
    """
    Resolves the approved affiliate URL without EVER fabricating an unapproved tracking link.
    Returns (resolved_affiliate_url, is_affiliate_approved).
    """
    base_url = safe_http_url(retailer_product_url)
    direct_aff = safe_http_url(explicit_affiliate_url)

    if retailer.affiliate_status != "approved":
        return "", False

    if direct_aff:
        return direct_aff, True

    if integration and integration.affiliate_url_template and base_url:
        template = integration.affiliate_url_template.strip()
        resolved = template.replace("{url}", base_url)
        if safe_http_url(resolved):
            return resolved, True

    if integration and integration.affiliate_params_json and base_url:
        parsed = urlparse(base_url)
        q = dict(parse_qsl(parsed.query, keep_blank_values=True))
        for k, v in integration.affiliate_params_json.items():
            if k and v:
                q[str(k)] = str(v)
        updated = urlunparse(parsed._replace(query=urlencode(q)))
        return updated, True

    return "", False


def is_offer_stale(last_synced_at: datetime) -> bool:
    now = datetime.now(timezone.utc)
    ts = last_synced_at
    if ts.tzinfo is None:
        ts = ts.replace(tzinfo=timezone.utc)
    return (now - ts) > timedelta(days=STALE_OFFER_DAYS)


@dataclass
class NormalizedFeedItem:
    external_product_id: str
    retailer_title: str
    brand: str
    model: str
    variant: str
    category: str
    price_inr: int
    mrp_inr: int | None
    availability_status: str
    shipping_info: str
    retailer_product_url: str
    affiliate_url: str
    sku: str
    gtin: str
    image_url: str


def _map_row(row: dict[str, Any], mapping: dict[str, str]) -> NormalizedFeedItem:
    def pick(field: str, *fallbacks: str, default: Any = "") -> Any:
        mapped_key = mapping.get(field)
        if mapped_key and mapped_key in row and row[mapped_key] not in (None, ""):
            return row[mapped_key]
        for key in (field, *fallbacks):
            if key in row and row[key] not in (None, ""):
                return row[key]
        return default

    title = str(pick("retailer_title", "title", "name")).strip()
    brand = str(pick("brand", default="")).strip()
    model = str(pick("model", "model_code", default=title)).strip()
    variant = str(pick("variant", default="Standard")).strip() or "Standard"
    category = str(pick("category", default="accessory")).strip().lower() or "accessory"
    price_raw = pick("price_inr", "price", default=0)
    price_inr = int(round(float(str(price_raw).replace(",", "").strip())))
    mrp_raw = pick("mrp_inr", "mrp", default=None)
    mrp_inr = (
        int(round(float(str(mrp_raw).replace(",", "").strip())))
        if mrp_raw not in (None, "")
        else None
    )
    availability = str(pick("availability_status", "availability", "stock", default="check_retailer")).strip().lower()
    if availability in ("instock", "in stock", "available", "true", "yes"):
        availability = "in_stock"
    elif availability in ("outofstock", "out of stock", "unavailable", "false", "no"):
        availability = "out_of_stock"
    elif availability in ("low stock", "limited"):
        availability = "low_stock"
    elif availability not in ("in_stock", "low_stock", "preorder", "out_of_stock", "check_retailer"):
        availability = "check_retailer"

    ext_id = str(pick("external_product_id", "id", "sku", default=make_slug(title))).strip()
    product_url = safe_http_url(str(pick("retailer_product_url", "url", "product_url", default="")))
    aff_url = safe_http_url(str(pick("affiliate_url", default="")))
    image_url = safe_http_url(str(pick("image_url", "image", default="")))

    if not title or price_inr <= 0 or not product_url:
        raise ValueError(
            f"Feed row '{ext_id or title}' missing required title, positive INR price, or valid URL."
        )

    return NormalizedFeedItem(
        external_product_id=ext_id[:160],
        retailer_title=title[:260],
        brand=brand[:100],
        model=model[:140],
        variant=variant[:140],
        category=category[:48],
        price_inr=price_inr,
        mrp_inr=mrp_inr,
        availability_status=availability,
        shipping_info=str(pick("shipping_info", "shipping", default="")).strip()[:240],
        retailer_product_url=product_url[:512],
        affiliate_url=aff_url[:512],
        sku=str(pick("sku", default="")).strip()[:120],
        gtin=str(pick("gtin", "ean", "upc", default="")).strip()[:64],
        image_url=image_url[:512],
    )


def parse_feed_payload(
    *,
    adapter_type: str,
    raw_content: str,
    field_mapping: dict[str, str] | None = None,
) -> list[NormalizedFeedItem]:
    mapping = field_mapping or {}
    rows: list[dict[str, Any]] = []

    if adapter_type in ("json_feed", "authorized_api", "manual"):
        parsed = json.loads(raw_content)
        if isinstance(parsed, dict):
            parsed = parsed.get("items") or parsed.get("products") or []
        if not isinstance(parsed, list):
            raise ValueError("JSON feed must be a list of product objects or contain an 'items' list.")
        rows = [r for r in parsed if isinstance(r, dict)]
    elif adapter_type == "csv_feed":
        reader = csv.DictReader(io.StringIO(raw_content.strip()))
        rows = [dict(r) for r in reader]
    elif adapter_type == "xml_feed":
        root = ET.fromstring(raw_content.strip())
        for elem in root.findall(".//product") or root.findall(".//item") or list(root):
            row_dict = {child.tag: (child.text or "").strip() for child in elem}
            if row_dict:
                rows.append(row_dict)
    else:
        raise ValueError(f"Unsupported feed adapter_type '{adapter_type}'.")

    return [_map_row(r, mapping) for r in rows]


async def evaluate_conservative_match(
    db: AsyncSession,
    item: NormalizedFeedItem,
    *,
    is_test_data: bool = False,
) -> tuple[str, CanonicalProduct | None, float, str]:
    """
    Conservative product matching engine:
    Returns (decision, canonical_product_or_none, confidence, reason)
    decision in:
      - "exact_match": safe to attach offer directly to canonical_product
      - "ambiguous_review": MUST be queued for admin review (e.g. similar brand/model, different variant/bundle)
      - "create_new": clearly distinct product, safe to create new canonical product (draft until approved/published)
    """
    item_bundle = is_bundle_text(item.retailer_title, item.variant)
    item_markers = extract_variant_markers(f"{item.retailer_title} {item.variant}")

    # 1. Exact GTIN / canonical_identifier match (highest confidence)
    if item.gtin:
        by_gtin = (
            await db.execute(
                select(CanonicalProduct).where(
                    CanonicalProduct.canonical_identifier == item.gtin,
                    CanonicalProduct.is_test_data.is_(is_test_data),
                )
            )
        ).scalar_one_or_none()
        if by_gtin is not None:
            return "exact_match", by_gtin, 1.0, f"Exact GTIN match ({item.gtin})."

    # 2. Exact normalized (brand, model, variant, bundle) canonical_key match
    ckey = build_canonical_key(item.brand, item.model, item.variant, item_bundle)
    by_key = (
        await db.execute(
            select(CanonicalProduct).where(
                CanonicalProduct.canonical_key == ckey,
                CanonicalProduct.is_test_data.is_(is_test_data),
            )
        )
    ).scalar_one_or_none()
    if by_key is not None:
        return "exact_match", by_key, 0.96, "Exact normalized brand + model + variant + bundle match."

    # 3. Check for conservative conflict / ambiguity among same-brand products
    same_brand = (
        await db.execute(
            select(CanonicalProduct).where(
                CanonicalProduct.is_test_data.is_(is_test_data),
            )
        )
    ).scalars().all()

    norm_brand = normalize_token(item.brand)
    norm_model = normalize_token(item.model)
    norm_title = normalize_token(item.retailer_title)

    for cand in same_brand:
        if normalize_token(cand.brand) != norm_brand or not norm_brand:
            continue
        cand_model = normalize_token(cand.model)
        cand_bundle = is_bundle_text(cand.name, cand.variant)
        cand_markers = extract_variant_markers(f"{cand.name} {cand.variant}")

        # NEVER merge bundles with standalone items — treat as clearly separate products!
        if item_bundle != cand_bundle:
            continue

        # NEVER auto-merge different explicit generation/edition markers (e.g. Lite vs Pro, V1 vs V2)
        if item_markers != cand_markers and (item_markers or cand_markers):
            continue

        # Exact same model tokens but different/uncertain variant phrasing -> route to Admin Review Queue!
        if cand_model == norm_model and normalize_token(cand.variant) != normalize_token(item.variant):
            return (
                "ambiguous_review",
                cand,
                0.72,
                (
                    f"Same brand & model ({cand.brand} {cand.model}) but variant differs "
                    f"('{item.variant}' vs '{cand.variant}'). Routed to admin review."
                ),
            )

        # Partial title token overlap without exact model match -> route to Admin Review Queue!
        item_tokens = set(norm_title.split())
        cand_tokens = set(normalize_token(cand.name).split())
        if item_tokens and cand_tokens:
            overlap = len(item_tokens & cand_tokens) / max(len(item_tokens), len(cand_tokens))
            if 0.65 <= overlap < 1.0 and cand_model != norm_model:
                # Guard against distinct numeric model numbers (e.g. R5 vs R9 vs R12)
                item_nums = set(re.findall(r"\d+", norm_model or norm_title))
                cand_nums = set(re.findall(r"\d+", cand_model or cand.name))
                if item_nums == cand_nums:
                    return (
                        "ambiguous_review",
                        cand,
                        round(overlap, 2),
                        (
                            f"Partial title similarity ({int(overlap * 100)}%) with '{cand.name}'. "
                            "Conservative matching requires admin confirmation."
                        ),
                    )

    return "create_new", None, 0.0, "Distinct canonical product."


async def import_retailer_feed_items(
    db: AsyncSession,
    *,
    retailer: Retailer,
    integration: RetailerIntegration | None,
    items: list[NormalizedFeedItem],
    adapter_type: str,
    auto_publish: bool = False,
    is_test_data: bool = False,
) -> RetailerImportJob:
    """
    Imports normalized feed items for a retailer, updating existing offers on price/stock changes,
    conservatively matching exact products, and queuing ambiguous matches for admin review.
    """
    now = datetime.now(timezone.utc)
    created = 0
    updated = 0
    queued = 0

    for item in items:
        existing_offer = (
            await db.execute(
                select(RetailerOffer).where(
                    RetailerOffer.retailer_id == retailer.id,
                    RetailerOffer.external_product_id == item.external_product_id,
                )
            )
        ).scalar_one_or_none()

        aff_url, aff_ok = build_offer_affiliate_url(
            item.retailer_product_url, item.affiliate_url, retailer, integration
        )

        if existing_offer is not None:
            existing_offer.retailer_title = item.retailer_title
            existing_offer.price_inr = item.price_inr
            existing_offer.mrp_inr = item.mrp_inr
            existing_offer.availability_status = item.availability_status
            existing_offer.shipping_info = item.shipping_info
            existing_offer.retailer_product_url = item.retailer_product_url
            existing_offer.affiliate_url = aff_url
            existing_offer.is_affiliate_approved = aff_ok
            existing_offer.image_url = item.image_url or existing_offer.image_url
            existing_offer.last_synced_at = now
            if existing_offer.offer_status == "expired":
                existing_offer.offer_status = "published" if auto_publish else "pending_review"
            updated += 1
            continue

        decision, matched_product, confidence, reason = await evaluate_conservative_match(
            db, item, is_test_data=is_test_data
        )
        item_bundle = is_bundle_text(item.retailer_title, item.variant)

        canonical_id: str | None = None
        offer_status = "pending_review"

        if decision == "exact_match" and matched_product is not None:
            canonical_id = matched_product.id
            offer_status = "published" if (auto_publish and retailer.is_active) else "pending_review"
        elif decision == "create_new":
            ckey = build_canonical_key(item.brand, item.model, item.variant, item_bundle)
            slug_base = make_slug(f"{item.brand} {item.model} {item.variant}")
            existing_slug = (
                await db.execute(
                    select(CanonicalProduct.id).where(CanonicalProduct.slug == slug_base)
                )
            ).scalar_one_or_none()
            slug = f"{slug_base}-{now.strftime('%H%M%S')}" if existing_slug else slug_base
            new_cp = CanonicalProduct(
                slug=slug,
                brand=item.brand or "Unbranded",
                name=item.retailer_title,
                model=item.model,
                variant=item.variant,
                category=item.category,
                canonical_key=ckey,
                canonical_identifier=item.gtin or None,
                image_url=item.image_url,
                is_published=auto_publish,
                is_test_data=is_test_data,
            )
            db.add(new_cp)
            await db.flush()
            canonical_id = new_cp.id
            offer_status = "published" if (auto_publish and retailer.is_active) else "pending_review"

        offer = RetailerOffer(
            canonical_product_id=canonical_id,
            retailer_id=retailer.id,
            external_product_id=item.external_product_id,
            sku=item.sku,
            gtin=item.gtin,
            model_code=item.model,
            retailer_title=item.retailer_title,
            brand_raw=item.brand,
            variant_raw=item.variant,
            category_raw=item.category,
            price_inr=item.price_inr,
            mrp_inr=item.mrp_inr,
            availability_status=item.availability_status,
            shipping_info=item.shipping_info,
            retailer_product_url=item.retailer_product_url,
            affiliate_url=aff_url,
            is_affiliate_approved=aff_ok,
            image_url=item.image_url,
            image_provenance=f"{retailer.name} feed" if item.image_url else "",
            source_type=adapter_type,
            offer_status=offer_status,
            last_synced_at=now,
            is_test_data=is_test_data,
        )
        db.add(offer)
        await db.flush()
        created += 1

        if decision == "ambiguous_review":
            db.add(
                ProductMatchingReview(
                    offer_id=offer.id,
                    suggested_canonical_product_id=matched_product.id if matched_product else None,
                    confidence_score=confidence,
                    match_reason=reason,
                    status="pending",
                )
            )
            queued += 1

    if integration is not None:
        integration.last_synced_at = now
        integration.last_sync_status = "success"
        integration.last_sync_error = ""

    job = RetailerImportJob(
        retailer_id=retailer.id,
        adapter_type=adapter_type,
        status="success",
        items_processed=len(items),
        offers_created=created,
        offers_updated=updated,
        queued_for_review=queued,
        completed_at=now,
    )
    db.add(job)
    await db.commit()
    await db.refresh(job)
    return job
