import React from "react";

interface AsrtBrandMarkProps {
  className?: string;
  src?: string;
}

/**
 * Official ASRT Brand Logo.
 * Renders the exact supplied ASRT logo asset with its original proportions,
 * colours, and artwork preserved — with zero accompanying duplicate wordmark
 * or tagline text.
 */
export function AsrtBrandMark({
  className = "h-9 sm:h-10",
  src = "/images/asrt-logo.png",
}: AsrtBrandMarkProps) {
  return (
    <span className="inline-flex shrink-0 items-center">
      <img
        src={src}
        alt="ASRT"
        width={998}
        height={361}
        decoding="async"
        className={`block w-auto shrink-0 rounded-[3px] bg-white object-contain shadow-[0_1px_8px_rgba(0,0,0,0.4)] ${className}`}
      />
    </span>
  );
}
