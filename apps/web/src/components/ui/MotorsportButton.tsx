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
  const variants = {
    primary: "asrt-button--primary",
    gold: "asrt-button--secondary",
    secondary: "asrt-button--secondary",
    ghost: "asrt-button--quiet",
  };

  const classes = `asrt-button group ${variants[variant]} ${className}`;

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
