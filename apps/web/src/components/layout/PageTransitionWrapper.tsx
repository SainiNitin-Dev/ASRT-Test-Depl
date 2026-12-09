"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";
import React from "react";

import { pageTransition } from "@/lib/motion";

export function PageTransitionWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <motion.div
      key={pathname}
      initial={pageTransition.initial}
      animate={pageTransition.animate}
      className="min-h-[calc(100vh-4.5rem)]"
    >
      {children}
    </motion.div>
  );
}
