import Link from "next/link";
import React from "react";

interface MotorsportButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "gold" | "ghost";
  external?: boolean;
  className?: string;
}

export function MotorsportButton({
  href,
  children,
  variant = "primary",
  external = false,
  className = "",
}: MotorsportButtonProps) {
  const base =
    "group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] transition-all duration-200 active:scale-[0.985]";

  const variants: Record<string, string> = {
    primary:
      "asrt-panel-chamfer bg-asrt-accent text-white hover:bg-asrt-accentHover shadow-[0_10px_28px_-10px_rgba(225,6,0,0.65)]",
    gold:
      "border border-asrt-gold/55 bg-asrt-gold/12 text-asrt-goldLight hover:border-asrt-gold hover:bg-asrt-gold/20",
    secondary:
      "border border-white/14 bg-white/[0.03] text-asrt-text hover:border-asrt-gold/45 hover:bg-white/[0.07]",
    ghost:
      "px-0 py-1 text-asrt-text hover:text-asrt-goldLight",
  };

  const classes = `${base} ${variants[variant]} ${className}`;

  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={classes}>
        {children}
      </a>
    );
  }

  return (
    <Link href={href} className={classes}>
      {children}
    </Link>
  );
}
