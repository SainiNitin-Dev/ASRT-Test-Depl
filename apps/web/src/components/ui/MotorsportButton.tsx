import Link from "next/link";
import React from "react";

interface MotorsportButtonProps {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary" | "ghost";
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
    "group inline-flex items-center justify-center gap-2.5 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.16em] transition-all duration-200";

  const variants: Record<string, string> = {
    primary:
      "asrt-panel-chamfer bg-asrt-accent text-white hover:bg-asrt-accentHover shadow-[0_0_30px_rgba(225,6,0,0.28)] hover:shadow-[0_0_40px_rgba(225,6,0,0.45)]",
    secondary:
      "border border-white/15 bg-white/[0.03] text-asrt-text hover:border-white/35 hover:bg-white/[0.08]",
    ghost:
      "px-0 py-1 text-asrt-text hover:text-asrt-accent",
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
