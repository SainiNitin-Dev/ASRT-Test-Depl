import type { ReactNode } from "react";
import { formatInr, type PitStopProductDetail } from "@/lib/marketplace-api";

type Header = Pick<PitStopProductDetail, "brand" | "category_label" | "image_url" | "name" | "variant" |
  "description" | "model" | "sponsored_label" | "min_price_inr">;

export function ProductHeader({ product, children }: { product: Header; children?: ReactNode }) {
  return (
    <section className="asrt-panel mt-6 p-5 sm:p-8">
      <div className="flex flex-wrap items-start gap-6 [overflow-wrap:anywhere]">
        {/^https?:\/\//i.test(product.image_url) && <img src={product.image_url} alt={product.name}
          loading="lazy" referrerPolicy="no-referrer" className="aspect-square w-full max-w-52 rounded-lg bg-asrt-bg object-contain p-2" />}
        <div className="min-w-0 flex-[1_1_280px]">
          <span className="asrt-meta">
            {product.brand} · {product.category_label}
          </span>
          <h1 className="asrt-display-section mt-2 text-4xl">
            {product.name}
          </h1>
          <p className="mt-2 text-xs text-asrt-muted">{product.model} · {product.variant}</p>
          {product.description && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-asrt-muted">{product.description}</p>}
          {product.sponsored_label && (
            <span className="mt-3 inline-block border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-300">
              {product.sponsored_label}
            </span>
          )}
        </div>
        {product.min_price_inr !== null && (
          <div className="asrt-panel-subtle px-4 py-3 sm:text-right">
            <p className="text-xs text-asrt-muted">Lowest listed price</p>
            <p className="asrt-display-section mt-1 text-4xl tabular-nums">{formatInr(product.min_price_inr)}</p>
          </div>
        )}
      </div>
      {children}
    </section>
  );
}
