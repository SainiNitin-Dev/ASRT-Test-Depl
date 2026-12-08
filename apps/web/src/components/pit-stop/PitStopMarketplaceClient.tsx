"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Info,
  Package,
  Search,
  ShoppingBag,
  Store,
} from "lucide-react";

import {
  formatInr,
  marketplaceApi,
  resolveOfferRedirectUrl,
  type PitStopProductCard,
  type PublicRetailerItem,
} from "@/lib/marketplace-api";

const CATEGORIES = [
  { key: "all", label: "All Hardware" },
  { key: "bundle", label: "Bundles" },
  { key: "wheelbase", label: "Wheelbases" },
  { key: "steering_wheel", label: "Steering Wheels" },
  { key: "pedals", label: "Pedals" },
  { key: "cockpit", label: "Cockpits & Rigs" },
  { key: "seat", label: "Seats" },
  { key: "shifter", label: "Shifters" },
  { key: "handbrake", label: "Handbrakes" },
  { key: "monitor", label: "Monitors" },
  { key: "accessory", label: "Accessories" },
];

export function PitStopMarketplaceClient() {
  const [products, setProducts] = useState<PitStopProductCard[]>([]);
  const [retailers, setRetailers] = useState<PublicRetailerItem[]>([]);
  const [disclosure, setDisclosure] = useState("");
  const [loading, setLoading] = useState(true);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [retailer, setRetailer] = useState("all");
  const [sort, setSort] = useState<"price_asc" | "price_desc" | "availability">("price_asc");

  useEffect(() => {
    marketplaceApi.listRetailers().then(setRetailers).catch(() => setRetailers([]));
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    marketplaceApi
      .listProducts({
        q: query.trim() || undefined,
        category,
        retailer,
        sort,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.products);
        setDisclosure(res.disclosure);
      })
      .catch(() => {
        if (active) setProducts([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [query, category, retailer, sort]);

  return (
    <div className="min-h-screen bg-asrt-bg">
      {/* Header Hero */}
      <section className="relative border-b border-white/[0.08] py-14 lg:py-18">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-telemetry-grid opacity-20"
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-4 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-asrt-muted">
            <span className="text-asrt-accent">SEC 05</span>
            <span className="h-px w-6 bg-white/15" />
            <span>INDIA SIM-RACING HARDWARE COMPARISON</span>
          </div>
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="font-display text-5xl font-extrabold uppercase leading-[0.94] tracking-tight text-white sm:text-6xl">
                ASRT Pit Stop
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-asrt-muted">
                Compare exact sim-racing products across participating Indian retailers in INR. Each
                product groups verified retailer offers cleanly on one page — never mixing bundles
                with standalone wheelbases or fabricating live stock.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Link
                href="/admin"
                className="border border-white/15 bg-asrt-surface px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-asrt-muted hover:border-asrt-accent hover:text-white"
              >
                Manage Retailers (Admin)
              </Link>
            </div>
          </div>

          {disclosure && (
            <div className="mt-6 flex items-start gap-3 border border-white/10 bg-black/40 px-4 py-3 text-xs text-asrt-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-asrt-accent" />
              <p>{disclosure}</p>
            </div>
          )}
        </div>
      </section>

      {/* Filters & Controls */}
      <section className="border-b border-white/[0.08] bg-asrt-surface/50 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative md:col-span-5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-asrt-muted" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search MOZA R5, Simagic, pedals, cockpit..."
                aria-label="Search sim racing products"
                className="w-full border border-white/15 bg-black/50 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-asrt-muted"
              />
            </div>
            <select
              value={retailer}
              onChange={(e) => setRetailer(e.target.value)}
              aria-label="Filter by Indian retailer"
              className="border border-white/15 bg-black/60 px-3 py-2.5 text-sm text-white md:col-span-4"
            >
              <option value="all">All Participating Retailers ({retailers.length})</option>
              {retailers.map((r) => (
                <option key={r.id} value={r.slug}>
                  {r.name} ({r.affiliate_status})
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) =>
                setSort(e.target.value as "price_asc" | "price_desc" | "availability")
              }
              aria-label="Sort products"
              className="border border-white/15 bg-black/60 px-3 py-2.5 text-sm text-white md:col-span-3"
            >
              <option value="price_asc">Lowest Price (INR)</option>
              <option value="price_desc">Highest Price (INR)</option>
              <option value="availability">Availability First</option>
            </select>
          </div>

          <div className="mt-4 flex flex-wrap gap-1.5">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider transition-colors ${
                  category === c.key
                    ? "border-asrt-accent bg-asrt-accent/20 text-white"
                    : "border-white/10 bg-black/40 text-asrt-muted hover:text-white"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Canonical Product Grid */}
      <section className="py-12 lg:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {loading ? (
            <p className="font-mono text-xs uppercase tracking-widest text-asrt-muted">
              Loading verified Pit Stop offers...
            </p>
          ) : products.length > 0 ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {products.map((product) => (
                <article
                  key={product.id}
                  className="asrt-panel asrt-panel-chamfer flex flex-col justify-between p-6"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-widest text-asrt-accent">
                        {product.brand} · {product.category.replace("_", " ")}
                      </span>
                      {product.sponsored_label && (
                        <span className="border border-amber-400/40 bg-amber-500/10 px-2 py-0.5 font-mono text-[10px] uppercase text-amber-300">
                          {product.sponsored_label}
                        </span>
                      )}
                    </div>

                    <Link href={`/pit-stop/${product.slug}`} className="group block">
                      <h2 className="mt-2 font-display text-2xl font-bold uppercase text-white group-hover:text-asrt-accent">
                        {product.name}
                      </h2>
                    </Link>
                    <p className="mt-1 font-mono text-xs text-asrt-muted">
                      Model: {product.model} · Variant: {product.variant}
                    </p>

                    <div className="mt-5 border-y border-white/[0.08] py-4">
                      <div className="flex items-baseline justify-between">
                        <span className="font-mono text-[10px] uppercase text-asrt-muted">
                          Best Verified Price
                        </span>
                        <span className="font-display text-3xl font-extrabold text-white">
                          {formatInr(product.min_price_inr)}
                        </span>
                      </div>
                      <p className="mt-1 flex items-center justify-between font-mono text-[11px] text-asrt-muted">
                        <span className="inline-flex items-center gap-1">
                          <Store className="h-3.5 w-3.5 text-asrt-accent" />
                          {product.offer_count} Indian retailer
                          {product.offer_count === 1 ? "" : "s"}
                        </span>
                        <span className="uppercase text-emerald-400">
                          {product.best_availability.replace("_", " ")}
                        </span>
                      </p>
                      {product.has_stale_offer && (
                        <p className="mt-2 inline-flex items-center gap-1 text-[11px] text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          One or more retailer prices are over 14 days old
                        </p>
                      )}
                    </div>

                    {/* Top 3 Retailer Offers Preview */}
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
                            <p className="font-mono text-[10px] uppercase text-asrt-muted">
                              {offer.availability_status.replace("_", " ")}
                              {offer.is_affiliate_approved ? " · Affiliate" : ""}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white">
                              {formatInr(offer.price_inr)}
                            </span>
                            <a
                              href={resolveOfferRedirectUrl(offer.redirect_url)}
                              target="_blank"
                              rel="noopener noreferrer sponsored"
                              title={`Visit ${offer.retailer_name}`}
                              className="border border-white/15 p-1 text-asrt-accent hover:border-asrt-accent"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Link
                    href={`/pit-stop/${product.slug}`}
                    className="mt-5 inline-flex items-center justify-between border border-white/15 bg-white/[0.03] px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-white hover:border-asrt-accent"
                  >
                    <span>Compare All Offers</span>
                    <ArrowRight className="h-4 w-4 text-asrt-accent" />
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <div className="asrt-panel p-10 text-center">
              <ShoppingBag className="mx-auto h-10 w-10 text-asrt-accent/70" />
              <h2 className="mt-4 font-display text-3xl font-bold uppercase text-white">
                No Live Retailer Offers Published Yet
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm text-asrt-muted">
                ASRT Pit Stop never fabricates prices, stock, or affiliate links. Once Indian
                sim-racing retailers are onboarded and approved feeds are imported through the Owner
                Admin Control Centre, verified product comparisons appear here automatically.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/admin"
                  className="asrt-panel-chamfer inline-flex items-center gap-2 bg-asrt-accent px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-white hover:bg-asrt-accentHover"
                >
                  <Package className="h-4 w-4" />
                  <span>Onboard Retailers in Owner Admin</span>
                </Link>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
