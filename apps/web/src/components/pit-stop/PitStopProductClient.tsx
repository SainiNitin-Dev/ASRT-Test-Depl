"use client";

import Link from "next/link";
import React, { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ExternalLink,
  Info,
  Store,
} from "lucide-react";

import { Skeleton, StatePanel } from "@/components/ui/Feedback";
import { PitShopBrandMark } from "@/components/ui/PitShopBrandMark";
import { ProductHeader } from "./ProductHeader";
import {
  formatInr,
  marketplaceApi,
  resolveOfferRedirectUrl,
  type PitStopProductDetail,
} from "@/lib/marketplace-api";

export function PitStopProductClient({ slug }: { slug: string }) {
  const [product, setProduct] = useState<PitStopProductDetail | null>(null);
  const [disclosure, setDisclosure] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isHidden, setIsHidden] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setIsHidden(false);
    setNotFound(false);
    setProduct(null);
    marketplaceApi
      .getProductDetail(slug)
      .then((res) => {
        if (!active) return;
        setProduct(res.product);
        setDisclosure(res.disclosure);
      })
      .catch((err) => {
        if (!active) return;
        const e = err as Error & { code?: string; status?: number };
        if (e.code === "pit_shop_hidden") setIsHidden(true);
        else if (e.status === 404) setNotFound(true);
        setError(e.message || "Product not found.");
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, attempt]);

  if (loading) {
    return <Skeleton label="Loading product comparison" className="mx-auto min-h-[60vh] max-w-5xl px-4 py-12 sm:px-8" />;
  }

  if (error || !product) {
    return (
      <div className="mx-auto min-h-[60vh] max-w-3xl px-4 py-12 sm:px-8">
        <StatePanel heading="h1" tone={isHidden ? "warning" : notFound ? "neutral" : "error"}
          title={isHidden ? "Pit Shop is temporarily unavailable" : notFound ? "Product not found" : "Product could not load"}
          action={
            <>
              {!isHidden && !notFound && <button type="button" className="asrt-button asrt-button--primary"
                onClick={() => setAttempt((value) => value + 1)}>Try again</button>}
              <Link href={isHidden ? "/" : "/pit-shop"} className="asrt-button asrt-button--secondary">
                <ArrowLeft aria-hidden="true" className="size-4" /> {isHidden ? "Back to ASRT" : "Back to Pit Shop"}
              </Link>
            </>
          }>
          {error}
        </StatePanel>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-asrt-bg py-12 lg:py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/pit-shop"
            className="asrt-button asrt-button--quiet"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to ASRT.co Pit Shop</span>
          </Link>
          <PitShopBrandMark size="nav" />
        </div>

        <ProductHeader product={product}>
          {disclosure && (
            <div className="mt-6 flex items-start gap-2.5 border border-white/10 bg-asrt-bg px-4 py-3 text-xs text-asrt-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-asrt-muted" />
              <p>{disclosure}</p>
            </div>
          )}
        </ProductHeader>

        {/* Independent Retailer Offers Comparison Table */}
        <section className="mt-8">
          <h2 className="asrt-display-section text-3xl">
            Compare Participating Indian Retailers
          </h2>
          <p className="mt-1 text-xs text-asrt-muted">
            Prices are sorted lowest first. Check final stock and shipping directly with the retailer.
          </p>

          {product.offers.length === 0 ? (
            <StatePanel title="No current retailer offers" className="mt-5">
              Approved offers will appear here when they are available.
            </StatePanel>
          ) : (
            <div role="region" aria-label="Retailer comparison table" tabIndex={0}
              className="asrt-panel asrt-table-scroll mt-5">
              <table className="asrt-table min-w-[680px] text-sm">
                <thead className="border-b border-white/10 bg-asrt-bg text-xs text-asrt-muted">
                  <tr>
                    <th scope="col" className="px-5 py-3.5">Retailer</th>
                    <th scope="col" className="px-5 py-3.5">Price (INR)</th>
                    <th scope="col" className="px-5 py-3.5">Availability &amp; Shipping</th>
                    <th scope="col" className="px-5 py-3.5">Last Synced</th>
                    <th scope="col" className="px-5 py-3.5">Link Disclosure</th>
                    <th scope="col" className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {product.offers.map((offer, idx) => (
                    <tr key={offer.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Store className="h-4 w-4 text-asrt-muted" />
                          <div>
                            <p className="font-semibold text-white">
                              {offer.retailer_name}
                              {idx === 0 && !offer.is_stale && (
                                <span className="ml-2 border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-xs text-emerald-300">
                                  Best Price
                                </span>
                              )}
                            </p>
                            <p className="text-xs text-asrt-muted">{offer.retailer_title}</p>
                            <p className="text-xs text-asrt-muted">{offer.retailer_domain}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <p className="asrt-display-section text-2xl">
                          {formatInr(offer.price_inr)}
                        </p>
                        {offer.mrp_inr && offer.price_inr !== null && offer.mrp_inr > offer.price_inr && (
                          <p className="text-xs text-asrt-muted line-through">
                            MRP {formatInr(offer.mrp_inr)}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span className="inline-flex items-center gap-1 text-xs text-white">
                          {offer.availability_status.replaceAll("_", " ")}
                        </span>
                        {offer.shipping_info && (
                          <p className="mt-1 text-xs text-asrt-muted">{offer.shipping_info}</p>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-asrt-muted">
                        <span>{new Date(offer.last_synced_at).toLocaleString()}</span>
                        <p className="mt-1">{offer.source_type.replaceAll("_", " ")}</p>
                        {offer.is_stale && (
                          <span className="mt-1 flex items-center gap-1 text-xs text-amber-300">
                            <AlertTriangle className="h-3 w-3" />
                            Feed unavailable or over 14 days old
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-xs text-asrt-muted">
                        {offer.link_disclosure}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <a
                          href={resolveOfferRedirectUrl(offer.redirect_url)}
                          target="_blank"
                          rel="noopener noreferrer sponsored"
                          className="asrt-button asrt-button--primary"
                        >
                          <span>Visit store</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
