import React from "react";

interface AsrtBrandMarkProps {
  className?: string;
  showTemporaryBadge?: boolean;
}

/**
 * Temporary geometric ASRT emblem — fully replaceable via Owner Control Centre Media Library.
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
        aria-label="ASRT Temporary Brand Emblem (Replaceable in Owner Dashboard)"
      >
        <polygon
          points="4,34 15,6 24,6 13,34"
          fill="var(--asrt-text)"
        />
        <polygon
          points="19,34 28,12 36,12 27,34"
          fill="var(--asrt-accent)"
        />
        <rect x="4" y="34" width="32" height="2" fill="var(--asrt-accent)" opacity="0.85" />
      </svg>
      {showTemporaryBadge && (
        <span className="hidden rounded border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-asrt-muted sm:inline-block">
          Temp Mark
        </span>
      )}
    </span>
  );
}
