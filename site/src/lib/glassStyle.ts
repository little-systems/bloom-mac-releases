import type { CSSProperties } from "react";
import type { GlassAppearance } from "../types/bloom";

/**
 * Mirrors bloom-mac's IslandGlassAppearance (Sources/BloomIsland/IslandStyle.swift):
 * - style: "black" (hardware-matched #000000) | "glass" (native Liquid Glass)
 * - material: "frosted" (Regular) | "clear" (Dock-like lensed) | "custom" (0..100 frost blend)
 * - darkness: 0..100 (even tint up to 0.85, or Spotlight gradient strength)
 * - spotlight: dark top band matching the notch strip, easing out into clear/frosted haze below
 */
export function getIslandGlassStyle(
  appearance: GlassAppearance,
  stripHeight = 36
): { styleAttr: "black" | "glass"; css: CSSProperties } {
  if (appearance.style === "black") {
    return {
      styleAttr: "black",
      css: {
        background: "#000000",
      },
    };
  }

  const frost =
    appearance.material === "clear"
      ? 0
      : appearance.material === "frosted"
        ? 1
        : Math.max(0, Math.min(1, appearance.customFrost / 100));

  const blurPx = Math.round(10 + frost * 26); // Clear 10px -> Frosted 36px
  const satPct = Math.round(195 - frost * 30); // Clear 195% -> Frosted 165%
  const rimAlpha = +(0.34 - frost * 0.14).toFixed(2); // Clear has stronger specular rim
  const topRimAlpha = +(0.46 - frost * 0.16).toFixed(2);

  // Built-in clear legibility tint (15%) + user Darkness (0..100)
  const baseTint = appearance.material === "clear" ? 0.15 : 0.08 * frost;
  const darknessNorm = Math.max(0, Math.min(1, appearance.darkness / 100));

  let background: string;
  if (appearance.spotlight) {
    // Spotlight gradient: full dark band at the notch strip, easing smoothly over ~200pt
    const bandAlpha = Math.min(0.95, 0.25 + darknessNorm * 0.7);
    const midAlpha = Math.min(0.7, bandAlpha * 0.56);
    const tailAlpha = Math.max(baseTint, bandAlpha * 0.18);
    background = `linear-gradient(180deg,
      rgba(6, 7, 10, ${bandAlpha.toFixed(3)}) 0px,
      rgba(6, 7, 10, ${bandAlpha.toFixed(3)}) ${stripHeight}px,
      rgba(10, 11, 16, ${midAlpha.toFixed(3)}) ${stripHeight + 68}px,
      rgba(16, 18, 26, ${tailAlpha.toFixed(3)}) ${stripHeight + 200}px,
      rgba(18, 20, 28, ${tailAlpha.toFixed(3)}) 100%)`;
  } else {
    const evenAlpha = Math.min(0.88, baseTint + darknessNorm * 0.78);
    background = `rgba(10, 11, 16, ${evenAlpha.toFixed(3)})`;
  }

  return {
    styleAttr: "glass",
    css: {
      background,
      ["--glass-blur" as string]: `${blurPx}px`,
      ["--glass-sat" as string]: `${satPct}%`,
      ["--glass-rim" as string]: rimAlpha,
      ["--glass-top-rim" as string]: topRimAlpha,
    },
  };
}
