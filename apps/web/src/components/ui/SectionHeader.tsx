import React from "react";

interface SectionHeaderProps {
  sector: string;
  eyebrow: string;
  heading: string;
  description?: string;
  align?: "left" | "center";
  action?: React.ReactNode;
}

export function SectionHeader({
  sector,
  eyebrow,
  heading,
  description,
  align = "left",
  action,
}: SectionHeaderProps) {
  const isCentered = align === "center";

  return (
    <div
      className={`mb-12 flex flex-col gap-6 ${
        isCentered
          ? "items-center text-center"
          : "lg:flex-row lg:items-end lg:justify-between"
      }`}
    >
      <div className={isCentered ? "max-w-3xl" : "max-w-2xl"}>
        <div
          className={`mb-3 inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.22em] text-asrt-muted ${
            isCentered ? "justify-center" : ""
          }`}
        >
          <span className="inline-flex items-center gap-1.5 text-asrt-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-asrt-accent" />
            SEC {sector}
          </span>
          <span className="h-px w-6 bg-white/15" />
          <span>{eyebrow}</span>
        </div>

        <h2 className="font-display text-4xl font-bold uppercase leading-[0.98] tracking-tight text-asrt-text sm:text-5xl lg:text-[3.4rem]">
          {heading}
        </h2>

        {description && (
          <p className="mt-4 text-base leading-relaxed text-asrt-muted sm:text-lg">
            {description}
          </p>
        )}
      </div>

      {action && !isCentered && <div className="max-w-full lg:shrink-0">{action}</div>}
    </div>
  );
}
