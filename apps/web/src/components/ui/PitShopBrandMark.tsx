import React from "react";

interface PitShopBrandMarkProps {
  size?: "nav" | "section" | "hero";
  className?: string;
}

/**
 * Mandatory ASRT.co PIT SHOP brand identity:
 * - "ASRT.co" is always the large, prominent primary brand mark.
 * - "PIT SHOP" is visibly smaller secondary typography beneath or alongside it.
 * Visually distinct from the main ASRT community identity.
 */
export function PitShopBrandMark({ size = "section", className = "" }: PitShopBrandMarkProps) {
  if (size === "nav") {
    return (
      <span className={`inline-flex flex-col leading-none ${className}`}>
        <span className="font-display text-base font-extrabold tracking-[0.06em] text-white">
          ASRT<span className="text-asrt-accent">.co</span>
        </span>
        <span className="mt-0.5 font-mono text-[8px] font-semibold uppercase tracking-[0.28em] text-asrt-muted">
          PIT SHOP
        </span>
      </span>
    );
  }

  if (size === "hero") {
    return (
      <div className={`inline-flex flex-col ${className}`}>
        <span className="font-display text-6xl font-extrabold leading-[0.88] tracking-[0.04em] text-white sm:text-7xl">
          ASRT<span className="text-asrt-accent">.co</span>
        </span>
        <span className="mt-2 inline-flex items-center gap-3 font-mono text-xs font-semibold uppercase tracking-[0.38em] text-asrt-muted sm:text-sm">
          <span className="h-px w-8 bg-asrt-accent" />
          <span>PIT SHOP</span>
          <span className="h-px w-8 bg-white/20" />
          <span className="tracking-[0.2em] text-white/70">INDIA</span>
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col ${className}`}>
      <span className="font-display text-4xl font-extrabold leading-[0.9] tracking-[0.04em] text-white sm:text-5xl">
        ASRT<span className="text-asrt-accent">.co</span>
      </span>
      <span className="mt-1.5 inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-[0.32em] text-asrt-muted">
        <span className="h-px w-5 bg-asrt-accent" />
        <span>PIT SHOP</span>
      </span>
    </div>
  );
}
