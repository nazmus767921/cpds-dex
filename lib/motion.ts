import type { Transition, Variants } from "motion/react";

/**
 * Crisp macOS deceleration curve for CSS and Motion tween transitions.
 */
export const MACOS_EASE = [0.2, 0, 0, 1] as const;

/**
 * Critically damped (zero-bounce) spring for shared-layout nav highlights
 * and floating contextual toolbars.
 */
export const SPRING_SNAPPY: Transition = {
  type: "spring",
  visualDuration: 0.25,
  bounce: 0,
};

/**
 * Silky, critically damped (zero-bounce) glide spring for sliding active
 * backgrounds, underlines, and segmented control indicators.
 */
export const SPRING_GLIDE: Transition = {
  type: "spring",
  visualDuration: 0.22,
  bounce: 0,
};

/**
 * Crisp, fast zero-bounce spring for gliding hover ghost backgrounds
 * that track the pointer across nav lists and segmented controls.
 */
export const SPRING_HOVER: Transition = {
  type: "spring",
  visualDuration: 0.14,
  bounce: 0,
};

/**
 * Critically damped (zero-bounce) spring for contextual icon morphs
 * and panel/drawer transitions.
 */
export const SPRING_SMOOTH: Transition = {
  type: "spring",
  visualDuration: 0.3,
  bounce: 0,
};

/**
 * Shorter, softer exit curve so dismissing elements never compete for attention.
 */
export const EXIT_SUBTLE: Transition = {
  duration: 0.15,
  ease: MACOS_EASE,
};

/**
 * Contextual icon morph states (opacity + scale + blur) for state-changing icons.
 */
export const ICON_MORPH_VARIANTS: Variants = {
  initial: {
    opacity: 0,
    scale: 0.25,
    filter: "blur(4px)",
  },
  animate: {
    opacity: 1,
    scale: 1,
    filter: "blur(0px)",
  },
  exit: {
    opacity: 0,
    scale: 0.25,
    filter: "blur(4px)",
  },
};
