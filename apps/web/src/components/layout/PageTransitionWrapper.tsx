"use client";

import { motion, useReducedMotion } from "framer-motion";
import { usePathname } from "next/navigation";
import React from "react";

import { pageTransition } from "@/lib/motion";

export function PageTransitionWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      key={pathname}
      initial={reduceMotion ? false : pageTransition.initial}
      animate={pageTransition.animate}
      className="min-h-[calc(100vh-4.5rem)] motion-reduce:!opacity-100"
    >
      {children}
    </motion.div>
  );
}
