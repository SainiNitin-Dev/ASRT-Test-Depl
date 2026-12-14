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
        <span className="font-display text-lg font-semibold text-asrt-text">
          ASRT.co
        </span>
        <span className="mt-1 text-xs font-medium text-asrt-muted">
          PIT SHOP
        </span>
      </span>
    );
  }

  if (size === "hero") {
    return (
      <div className={`inline-flex flex-col ${className}`}>
        <span className="font-display text-6xl font-semibold leading-none text-asrt-text sm:text-7xl">
          ASRT.co
        </span>
        <span className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-asrt-muted">
          <span>PIT SHOP</span>
          <span aria-hidden="true">/</span>
          <span>India</span>
        </span>
      </div>
    );
  }

  return (
    <div className={`inline-flex flex-col ${className}`}>
      <span className="font-display text-4xl font-semibold leading-none text-asrt-text sm:text-5xl">
        ASRT.co
      </span>
      <span className="mt-2 text-sm font-medium text-asrt-muted">
        <span>PIT SHOP</span>
      </span>
    </div>
  );
}
