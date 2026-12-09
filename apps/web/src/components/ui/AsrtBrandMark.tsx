import React from "react";

interface AsrtBrandMarkProps {
  className?: string;
  variant?: "dark" | "light";
  showWordmark?: boolean;
  subtitle?: string;
  showTemporaryBadge?: boolean;
}

/**
 * Official ASRT Precision Motorsport Crest & Optional Wordmark:
 * - Architectural chamfered shield + twin-apex racing chevron geometry.
 * - Engineered for crisp legibility from 16px favicons up to hero & admin banners.
 * - Works cleanly on both dark obsidian ("dark") and light ("light") backgrounds.
 */
export function AsrtBrandMark({
  className = "h-8 w-8",
  variant = "dark",
  showWordmark = false,
  subtitle = "Driver Network",
}: AsrtBrandMarkProps) {
  const isLight = variant === "light";
  const shieldFill = isLight ? "#F3F4F6" : "#0D1016";
  const bladePrimary = isLight ? "#0B0D12" : "#F5F6F8";
  const goldStroke = isLight ? "#A67F38" : "#C9A45C";
  const crimsonAccent = "#E10600";

  const crest = (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="ASRT Official Motorsport Crest"
    >
      {/* Chamfered Motorsport Shield */}
      <path
        d="M32 5.5L55 15.8V36.4C55 47.9 45.4 55.4 32 59C18.6 55.4 9 47.9 9 36.4V15.8L32 5.5Z"
        fill={shieldFill}
        stroke={goldStroke}
        strokeWidth="2.2"
      />
      {/* Subtle Inner Apex Bevel */}
      <path
        d="M32 10.5L50.5 18.8V36C50.5 45.2 42.8 51.4 32 54.4C21.2 51.4 13.5 45.2 13.5 36V18.8L32 10.5Z"
        stroke={bladePrimary}
        strokeOpacity="0.1"
        strokeWidth="1"
      />
      {/* Left Primary Apex Blade (A Left Leg) */}
      <path d="M17.2 44.5L28.8 18H35.4L23.8 44.5H17.2Z" fill={bladePrimary} />
      {/* Right Racing Red Apex Blade (A Right Leg) */}
      <path d="M31.6 31.5L36.2 21.4L46.8 44.5H39.8L31.6 31.5Z" fill={crimsonAccent} />
      {/* Metallic Gold Speed Crossbar */}
      <path d="M26.2 38.2H37.8L35.8 42H24.2L26.2 38.2Z" fill={goldStroke} />
    </svg>
  );

  if (!showWordmark) {
    return <span className="inline-flex shrink-0 items-center">{crest}</span>;
  }

  return (
    <span className="inline-flex shrink-0 items-center gap-3">
      {crest}
      <span className="flex flex-col">
        <span
          className={`font-display text-[22px] font-extrabold leading-none tracking-[0.06em] ${
            isLight ? "text-[#0B0D12]" : "text-white"
          }`}
        >
          ASRT<span className="text-asrt-gold">.co</span>
        </span>
        {subtitle && (
          <span
            className={`mt-0.5 text-[9px] font-semibold uppercase tracking-[0.26em] ${
              isLight ? "text-[#4B5563]" : "text-white/55"
            }`}
          >
            {subtitle}
          </span>
        )}
      </span>
    </span>
  );
}
