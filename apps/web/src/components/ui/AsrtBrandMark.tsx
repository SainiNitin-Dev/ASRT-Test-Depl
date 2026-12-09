import React from "react";

interface AsrtBrandMarkProps {
  className?: string;
  showTemporaryBadge?: boolean;
}

/**
 * Geometric ASRT emblem — replaceable via Owner Control Centre Media Library.
 */
export function AsrtBrandMark({
  className = "h-8 w-8",
  showTemporaryBadge = false,
}: AsrtBrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={className}
        role="img"
        aria-label="ASRT Brand Emblem"
      >
        <polygon points="4,33 15,6 23.5,6 12.5,33" fill="var(--asrt-text)" />
        <polygon points="18.5,33 27.5,11 35.5,11 26.5,33" fill="var(--asrt-accent)" />
        <rect x="4" y="34.5" width="31.5" height="1.8" fill="var(--asrt-gold)" />
      </svg>
      {showTemporaryBadge && (
        <span className="hidden rounded border border-asrt-gold/25 bg-asrt-gold/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-asrt-goldLight sm:inline-block">
          Mark
        </span>
      )}
    </span>
  );
}
