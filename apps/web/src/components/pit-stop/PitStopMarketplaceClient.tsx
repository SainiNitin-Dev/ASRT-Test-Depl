"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Info,
  Search,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";

import { FieldError, Notice, Skeleton, StatePanel } from "@/components/ui/Feedback";
import { PitShopBrandMark } from "@/components/ui/PitShopBrandMark";
import {
  formatInr,
  marketplaceApi,
  resolveOfferRedirectUrl,
  type PitStopProductCard,
  type PublicRetailerItem,
  type ShopCategory,
} from "@/lib/marketplace-api";

const PRICE_FILTER_LIMIT = 2_147_483_647;

export function PitStopMarketplaceClient() {
  const [products, setProducts] = useState<PitStopProductCard[]>([]);
  const [retailers, setRetailers] = useState<PublicRetailerItem[]>([]);
  const [availableBrands, setAvailableBrands] = useState<string[]>([]);
  const [canFilterByPrice, setCanFilterByPrice] = useState(false);
  const [disclosure, setDisclosure] = useState("");
  const [loading, setLoading] = useState(true);
  const [isHiddenFromPublic, setIsHiddenFromPublic] = useState(false);
  const [adminPreviewMode, setAdminPreviewMode] = useState(false);
  const [categories, setCategories] = useState<ShopCategory[]>([]);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [page, setPage] = useState({ filters: "", offset: 0 });
  const [total, setTotal] = useState(0);
  const [compare, setCompare] = useState<string[]>([]);
  const selected = products.filter(p => compare.includes(p.id));

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [retailer, setRetailer] = useState("all");
  const [brand, setBrand] = useState("");
  const [minimum, setMinimum] = useState("");
  const [maximum, setMaximum] = useState("");
  const [sort, setSort] = useState<"price_asc" | "price_desc" | "availability">("price_asc");
  const filters = JSON.stringify([query, category, retailer, brand, minimum, maximum, sort]);
  const offset = filters === page.filters ? page.offset : 0;
  const minPriceInr = minimum ? Number(minimum) : undefined;
  const maxPriceInr = maximum ? Number(maximum) : undefined;
  const invalidPrice = [minPriceInr, maxPriceInr].some(
    (price) => price !== undefined && (!Number.isInteger(price) || price < 1 || price > PRICE_FILTER_LIMIT),
  );
  const priceError = invalidPrice
    ? "Enter a valid price in whole rupees."
    : minPriceInr !== undefined && maxPriceInr !== undefined && minPriceInr > maxPriceInr
      ? "Minimum price must be less than or equal to maximum price."
      : "";

  useEffect(() => {
    let active = true;
    marketplaceApi
      .getStatus()
      .then((st) => {
        if (!active) return;
        if (!st.pit_shop_public_enabled && !st.can_admin_preview) {
          setIsHiddenFromPublic(true);
          setLoading(false);
          return;
        }
        setAdminPreviewMode(!st.pit_shop_public_enabled && st.can_admin_preview);
        marketplaceApi.listRetailers().then((r) => active && setRetailers(r)).catch(() => null);
      })
      .catch(() => null);
    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    if (isHiddenFromPublic || priceError) return;
    let active = true;
    setLoading(true);
    setError("");
    const delay = setTimeout(() => marketplaceApi
      .listProducts({
        offset,
        q: query.trim() || undefined,
        category,
        retailer,
        brand,
        minPriceInr,
        maxPriceInr,
        sort,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setCategories(res.categories);
        setTotal(res.total);
        setCompare(ids => ids.filter(id => res.products.some(p => p.id === id)));
        setAvailableBrands(res.available_brands ?? []);
        setCanFilterByPrice(res.price_filter_available ?? false);
        setDisclosure(res.disclosure);
        if (res.admin_preview_hidden) setAdminPreviewMode(true);
      })
      .catch((err) => {
        if (!active) return;
        const e = err as Error & { code?: string };
        if (e.code === "pit_shop_hidden") {
          setIsHiddenFromPublic(true);
        }
        setError("We couldn’t load the catalogue. Please try again shortly.");
        setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      }), 180);
    return () => {
      clearTimeout(delay);
      active = false;
    };
  }, [query, category, retailer, brand, minPriceInr, maxPriceInr, sort, isHiddenFromPublic, priceError, offset, attempt]);

  const hasActiveFilters =
    category !== "all" || retailer !== "all" || Boolean(query.trim() || brand || minimum || maximum);

  if (isHiddenFromPublic) {
    return (
      <div className="min-h-screen bg-asrt-bg py-20">
        <div className="mx-auto max-w-2xl px-4 text-center">
          <div className="asrt-panel p-10">
            <div className="flex justify-center">
              <PitShopBrandMark size="section" />
            </div>
            <p className="mt-6 text-xs text-asrt-goldLight">
              Temporarily unavailable
            </p>
            <h1 className="asrt-display-section mt-2 text-4xl">
              ASRT.co Pit Shop Is Currently Hidden
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-asrt-muted">
              Our Indian sim-racing hardware comparison marketplace is temporarily unavailable to
              public visitors while inventory and retailer integrations are being prepared.
            </p>
            <div className="mt-8 flex justify-center">
              <Link
                href="/"
                className="asrt-button asrt-button--primary"
              >
                Return to ASRT Community
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-asrt-bg">
      {adminPreviewMode && (
        <Notice tone="warning" className="mx-auto my-4 w-[calc(100%-2rem)] max-w-7xl">
          Owner preview. Pit Shop is hidden from public visitors.
        </Notice>
      )}
      <section className="border-b border-white/10 py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-8">
          <div className="grid items-center gap-6 md:grid-cols-[5fr_7fr] md:gap-8">
            <div className="min-w-0">
              <p className="asrt-meta mb-3">Indian sim-racing hardware</p>
              <h1><PitShopBrandMark size="hero" /></h1>
              <p className="asrt-lead mt-4">
                Compare prices, stock and shipping in INR for the same hardware across
                participating Indian retailers. Purchases happen directly with each retailer.
              </p>
              <Link href="/" className="asrt-button asrt-button--secondary mt-5">Back to ASRT</Link>
            </div>
            <img src="/images/pitshop-hardware-real.jpg" alt="" className="aspect-[2/1] w-full rounded-xl object-cover" />
          </div>

          {disclosure && (
            <div className="mt-6 flex items-start gap-3 border border-white/10 bg-asrt-bg px-4 py-3 text-xs text-asrt-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-asrt-muted" />
              <p>{disclosure}</p>
            </div>
          )}
        </div>
      </section>

      <section className="border-b border-white/[0.08] bg-asrt-surface/60 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-asrt-muted" />
              <input
                type="search"
                maxLength={120}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search hardware"
                aria-label="Search sim racing hardware"
                className="asrt-input !pl-9"
              />
            </div>
            <select
              value={retailer}
              onChange={(e) => setRetailer(e.target.value)}
              aria-label="Filter by Indian retailer"
              className="asrt-input md:col-span-4"
            >
              <option value="all">All Participating Indian Retailers ({retailers.length})</option>
              {retailers.map((r) => (
                <option key={r.id} value={r.slug}>
                  {r.name}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "price_asc" | "price_desc" | "availability")
              }
              aria-label="Sort products"
              className="asrt-input md:col-span-3"
            >
              <option value="price_asc">Lowest Price (INR)</option>
              <option value="price_desc">Highest Price (INR)</option>
              <option value="availability">Availability First</option>
            </select>
          </div>

          {(availableBrands.length > 0 || brand || canFilterByPrice || minimum || maximum) && (
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {(availableBrands.length > 0 || brand) && (
                <label className="min-w-0 space-y-1 text-xs text-asrt-muted">
                  <span className="block">Brand</span>
                  <select
                    value={brand}
                    onChange={(e) => setBrand(e.target.value)}
                    className="asrt-input"
                  >
                    <option value="">All brands</option>
                    {brand && !availableBrands.includes(brand) && (
                      <option value={brand}>{brand}</option>
                    )}
                    {availableBrands.map((name) => (
                      <option key={name} value={name}>{name}</option>
                    ))}
                  </select>
                </label>
              )}
              {(canFilterByPrice || minimum || maximum) && (
                <>
                  <label className="min-w-0 space-y-1 text-xs text-asrt-muted">
                    <span className="block">Minimum price (INR)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={PRICE_FILTER_LIMIT}
                      value={minimum}
                      onChange={(e) => setMinimum(e.target.value)}
                      aria-invalid={Boolean(priceError)}
                      aria-describedby={priceError ? "pit-stop-price-error" : undefined}
                      className="asrt-input"
                    />
                  </label>
                  <label className="min-w-0 space-y-1 text-xs text-asrt-muted">
                    <span className="block">Maximum price (INR)</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={PRICE_FILTER_LIMIT}
                      value={maximum}
                      onChange={(e) => setMaximum(e.target.value)}
                      aria-invalid={Boolean(priceError)}
                      aria-describedby={priceError ? "pit-stop-price-error" : undefined}
                      className="asrt-input"
                    />
                  </label>
                </>
              )}
            </div>
          )}

          <div aria-live="polite"><FieldError id="pit-stop-price-error">{priceError}</FieldError></div>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            {[{ key: "all", label: "All categories" }, ...categories].map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                aria-pressed={category === c.key}
                className={"asrt-button asrt-button--secondary" + (category === c.key ? " asrt-current" : "")}
              >
                {c.label}
              </button>
            ))}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  setCategory("all");
                  setRetailer("all");
                  setQuery("");
                  setBrand("");
                  setMinimum("");
                  setMaximum("");
                }}
                className="asrt-button asrt-button--quiet"
              >
                <X className="h-3 w-3" />
                <span>Clear Filters</span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Canonical Product Comparison Grid */}
      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {priceError ? null : error ? (
            <StatePanel title="The hardware catalogue could not load" tone="error"
              action={<button type="button" className="asrt-button asrt-button--primary"
                onClick={() => setAttempt((value) => value + 1)}>Try again</button>}>
              {error}
            </StatePanel>
          ) : loading ? (
            <Skeleton label="Loading Pit Shop offers" />
          ) : products.length > 0 ? (
            <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-asrt-muted">
              <span>{offset + 1}–{offset + products.length} of {total} products</span>
              <span>Select up to three products on this page to compare</span>
            </div>
            {selected.length > 0 && (
              <aside className="asrt-panel space-y-3 p-5">
                <div className="flex items-center justify-between">
                  <h2 className="asrt-display-section text-2xl">Compare hardware</h2>
                  <button type="button" className="asrt-button asrt-button--quiet" onClick={() => setCompare([])}>Clear</button>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {selected.map(item => (
                    <div key={item.id} className="min-w-0 space-y-1 border-l border-asrt-gold pl-4 text-sm text-asrt-muted [overflow-wrap:anywhere]">
                      <Link className="font-semibold text-white underline" href={`/pit-shop/${item.slug}`}>{item.name}</Link>
                      <p>{item.brand} · {item.model} · {item.variant}</p>
                      <p>{item.category_label}</p>
                      <p>{formatInr(item.min_price_inr)} · {item.best_availability.replaceAll("_", " ")}</p>
                      <p>{item.retailers.join(", ")}</p>
                      <p>{item.description}</p>
                    </div>
                  ))}
                </div>
              </aside>
            )}
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="asrt-panel flex min-w-0 flex-col justify-between p-5 [overflow-wrap:anywhere]"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs text-asrt-muted">
                        {product.brand} · {product.category_label}
                      </span>
                      {product.sponsored_label && (
                        <span className="border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 text-xs text-amber-300">
                          {product.sponsored_label}
                        </span>
                      )}
                    </div>

                    <Link href={`/pit-shop/${product.slug}`} className="group block">
                      {product.image_url && <img src={product.image_url} alt={product.name} loading="lazy"
                        referrerPolicy="no-referrer" className="mt-4 h-44 w-full object-contain" />}
                      <h2 className="asrt-display-section mt-2 text-2xl group-hover:text-asrt-text">
                        {product.name}
                      </h2>
                    </Link>
                    <p className="mt-1 text-xs text-asrt-muted">
                      Model: {product.model} · Variant: {product.variant}
                    </p>

                    <div className="mt-5 border-y border-white/[0.08] py-4">
                      <div className="flex flex-wrap items-baseline justify-between">
                        <span className="text-xs text-asrt-muted">
                          Lowest listed price
                        </span>
                        <span className="asrt-display-section text-3xl">
                          {formatInr(product.min_price_inr)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center justify-between text-xs text-asrt-muted">
                        <span className="inline-flex items-center gap-1">
                          <Store className="h-3.5 w-3.5 text-asrt-muted" />
                          {product.offer_count} offer
                          {product.offer_count === 1 ? "" : "s"}
                        </span>
                        <span className="text-white">
                          {product.best_availability.replaceAll("_", " ")}
                        </span>
                      </p>
                      {product.has_stale_offer && (
                        <p className="mt-2 inline-flex items-center gap-1 text-xs text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          A feed is unavailable or over 14 days old. Confirm prices at the store.
                        </p>
                      )}
                    </div>

                    <div className="mt-4 space-y-2">
                      {product.offers.slice(0, 3).map((offer) => (
                        <div
                          key={offer.id}
                          className="flex items-center justify-between gap-2 border border-white/[0.06] bg-black/35 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-white">
                              {offer.retailer_name}
                            </p>
                            <p className="text-xs text-asrt-muted">
                              {offer.availability_status.replaceAll("_", " ")}
                              {offer.is_affiliate_approved ? " · Affiliate" : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white">
                              {formatInr(offer.price_inr)}
                            </span>
                            <a
                              href={resolveOfferRedirectUrl(offer.redirect_url)}
                              target="_blank"
                              rel="noopener noreferrer sponsored"
                              title={`Visit ${offer.retailer_name}`}
                              aria-label={`Visit ${offer.retailer_name}`}
                              className="asrt-button asrt-button--secondary asrt-button--icon"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <label className="mt-3 flex min-h-11 items-center gap-2 text-sm text-asrt-muted">
                    <input type="checkbox" checked={compare.includes(product.id)}
                      disabled={compare.length >= 3 && !compare.includes(product.id)}
                      onChange={event => {
                        const checked = event.target.checked;
                        setCompare(ids => checked ? (ids.length < 3 ? [...ids, product.id] : ids) : ids.filter(id => id !== product.id));
                      }} />
                    Compare product
                  </label>
                  <Link
                    href={`/pit-shop/${product.slug}`}
                    className="asrt-button asrt-button--secondary mt-5"
                  >
                    <span>Compare All Offers</span>
                    <ArrowRight className="h-4 w-4 text-asrt-muted" />
                  </Link>
                </article>
              ))}
            </div>
            {total > 24 && <nav aria-label="Product pages" className="flex justify-between gap-4">
              <button type="button" disabled={!offset} className="asrt-button asrt-button--secondary"
                onClick={() => setPage({ filters, offset: offset - 24 })}>Previous</button>
              <button type="button" disabled={offset + products.length >= total} className="asrt-button asrt-button--secondary"
                onClick={() => setPage({ filters, offset: offset + 24 })}>Next</button>
            </nav>}
            </div>
          ) : (
            <div className="space-y-8">
              <div className="asrt-panel p-8 sm:p-10">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                  <div className="max-w-2xl">
                    <p className="asrt-eyebrow">Sim racing hardware</p>
                    <h2 className="asrt-display-section mt-3 text-3xl sm:text-4xl">
                      {hasActiveFilters
                        ? "No Matching Hardware Offers Found"
                        : "Awaiting Approved Indian Retailer Feeds"}
                    </h2>
                    <p className="mt-3 text-sm leading-relaxed text-asrt-muted">
                      {hasActiveFilters ? "Try another category or clear the filters." : "When retailers publish approved offers, you’ll see their prices, stock and last update here."}
                    </p>
                  </div>
                </div>

                {/* Supported Equipment Domains Ready For Authorised Retailer Feeds */}
                <div className="mt-8 border-t border-white/[0.08] pt-8">
                  <p className="text-xs text-white/50">
                    Supported Sim-Racing Equipment Categories
                  </p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {categories.map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        onClick={() => setCategory(cat.key)}
                        className="asrt-panel-subtle asrt-card-hover group p-4 text-left transition-colors hover:bg-asrt-elevated"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-lg font-semibold text-white group-hover:text-asrt-goldLight">
                            {cat.label}
                          </span>
                          <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-white/35 group-hover:text-asrt-goldLight" />
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-white/55">{cat.note}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
