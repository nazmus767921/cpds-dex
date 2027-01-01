"use client";

import * as React from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ICON_MORPH_VARIANTS, SPRING_SMOOTH } from "@/lib/motion";
import { cn } from "@/lib/utils";

interface MorphIconProps {
  iconKey: string;
  className?: string;
  children: React.ReactNode;
}

export function MorphIcon({ iconKey, className, children }: MorphIconProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return (
      <span className={cn("inline-flex items-center justify-center", className)}>
        {children}
      </span>
    );
  }

  return (
    <AnimatePresence initial={false} mode="popLayout">
      <motion.span
        key={iconKey}
        variants={ICON_MORPH_VARIANTS}
        initial="initial"
        animate="animate"
        exit="exit"
        transition={SPRING_SMOOTH}
        className={cn("inline-flex items-center justify-center", className)}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}
