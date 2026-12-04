import type { Transition } from "framer-motion";

/**
 * Bloom for Mac Web Motion Design System
 * Grounded in bloom-mac/docs/research/design-spec.md:
 * - Editorial ease: [0.22, 1, 0.36, 1] (digit roll & calm entrance curve)
 * - Hardware springs: width (400/31), height (450/29), detach (360/32), visualizer (600/30/0.5)
 */
export const BLOOM_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const EDITORIAL_TRANSITION: Transition = {
  duration: 0.78,
  ease: BLOOM_EASE,
};

export const FAST_TRANSITION: Transition = {
  duration: 0.38,
  ease: BLOOM_EASE,
};

export const ISLAND_WIDTH_SPRING: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 31,
};

export const ISLAND_HEIGHT_SPRING: Transition = {
  type: "spring",
  stiffness: 450,
  damping: 29,
};

export const LYRICS_DETACH_SPRING: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 30,
  mass: 0.95,
};

export const VISUALIZER_BAR_SPRING: Transition = {
  type: "spring",
  stiffness: 600,
  damping: 30,
  mass: 0.5,
};

export const VIEWPORT_ONCE = {
  once: true,
  amount: 0.2 as const,
};

/** True when the visitor asks the OS for reduced motion. Read at call time, so it follows changes. */
export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}
