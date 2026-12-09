import React from "react";

interface AsrtBrandMarkProps {
  className?: string;
  variant?: "dark" | "light";
  iconOnly?: boolean;
  src?: string;
}

/**
 * Official ASRT Brand Identity — Architectural Split-Apex Monogram + Custom Vector Wordmark.
 * - Selected after evaluating 3 original Swiss/endurance-motorsport concepts.
 * - Zero shields, zero wings, zero speed lines, zero gradients, zero stacked taglines.
 * - Works natively transparent on dark obsidian ("dark") and light ("light") surfaces,
 *   and scales down to a crisp standalone Split-Apex symbol for favicons and compact badges.
 */
export function AsrtBrandMark({
  className = "h-8",
  variant = "dark",
  iconOnly = false,
  src,
}: AsrtBrandMarkProps) {
  if (src) {
    return (
      <span className="inline-flex shrink-0 items-center">
        <img
          src={src}
          alt="ASRT"
          decoding="async"
          className={`block w-auto shrink-0 object-contain ${className}`}
        />
      </span>
    );
  }

  const ink = variant === "light" ? "#0B0D12" : "#F5F6F8";
  const dividerColor = variant === "light" ? "#0B0D12" : "#FFFFFF";
  const apexCrimson = "#E10600";

  if (iconOnly) {
    return (
      <span className="inline-flex shrink-0 items-center">
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`w-auto shrink-0 ${className}`}
          role="img"
          aria-label="ASRT"
        >
          <path d="M1.5 32.5L13.5 3.5H21.8L9.8 32.5H1.5Z" fill={ink} />
          <path d="M19.8 18.8L23.5 9.8L34.5 32.5H26L19.8 18.8Z" fill={ink} />
          <path d="M13.8 25.2H24.2L22.1 30.2H11.7L13.8 25.2Z" fill={apexCrimson} />
        </svg>
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center">
      <svg
        viewBox="0 0 184 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`w-auto shrink-0 ${className}`}
        role="img"
        aria-label="ASRT"
      >
        {/* Standalone Architectural Split-Apex Symbol (16deg Motorsport Inclination) */}
        <path d="M1.5 32.5L13.5 3.5H21.8L9.8 32.5H1.5Z" fill={ink} />
        <path d="M19.8 18.8L23.5 9.8L34.5 32.5H26L19.8 18.8Z" fill={ink} />
        <path d="M13.8 25.2H24.2L22.1 30.2H11.7L13.8 25.2Z" fill={apexCrimson} />

        {/* Subtle Optical Divider */}
        <rect x="44.5" y="7.5" width="1.25" height="21" fill={dividerColor} fillOpacity="0.18" />

        {/* Custom-Crafted Geometric ASRT Vector Wordmark */}
        <path
          d="M55 30L66.8 6H73.6L83.2 30H76.6L74.5 24.4H64.1L61.5 30H55ZM66.4 19.4H72.6L69.8 11.9L66.4 19.4Z"
          fill={ink}
        />
        <path
          d="M89.8 22.8H96.1C96.5 24.7 98 25.6 101 25.6C103.6 25.6 105.1 24.7 105.4 23.2C105.7 21.8 104.5 21.1 101.4 20.5L98.1 19.9C92.8 18.9 90.4 16.6 91.2 12.6C92 8.1 96.3 5.5 102.9 5.5C109.1 5.5 113 8.2 113.2 12.6H106.9C106.6 10.9 105.2 10.1 102.4 10.1C100 10.1 98.4 10.9 98.1 12.3C97.8 13.6 98.9 14.3 101.8 14.8L105.2 15.4C110.9 16.4 113.3 18.8 112.5 23.1C111.6 27.9 107.2 30.5 100.4 30.5C93.7 30.5 89.8 27.6 89.8 22.8Z"
          fill={ink}
        />
        <path
          d="M120.2 30L125 6H140.4C146.4 6 149.5 8.7 148.6 13.5C147.9 16.9 145.7 19.2 142 20.2L146.4 30H139.3L135.4 21.1H128.6L126.8 30H120.2ZM129.7 16.1H138.2C140.5 16.1 141.8 15.1 142.1 13.4C142.4 11.7 141.4 10.8 139.1 10.8H130.8L129.7 16.1Z"
          fill={ink}
        />
        <path
          d="M160 30L163.7 11.3H155L156.1 6H180.3L179.2 11.3H170.5L166.8 30H160Z"
          fill={ink}
        />
      </svg>
    </span>
  );
}
