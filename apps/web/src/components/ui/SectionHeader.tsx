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
  eyebrow,
  heading,
  description,
  align = "left",
  action,
}: SectionHeaderProps) {
  const isCentered = align === "center";

  return (
    <div
      className={`mb-8 flex flex-col gap-4 sm:mb-10 ${
        isCentered
          ? "items-center text-center"
          : "lg:flex-row lg:items-end lg:justify-between"
      }`}
    >
      <div className={isCentered ? "max-w-3xl" : "max-w-2xl"}>
        <p className="asrt-eyebrow mb-3">{eyebrow}</p>
        <h2 className="asrt-display-section text-3xl sm:text-5xl">
          {heading}
        </h2>

        {description && (
          <p className="mt-3 text-sm leading-relaxed text-asrt-muted sm:text-base">
            {description}
          </p>
        )}
      </div>

      {action && !isCentered && <div className="max-w-full lg:shrink-0">{action}</div>}
    </div>
  );
}
