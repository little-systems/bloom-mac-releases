/**
 * Island style tokens shared by the Island components (IslandStyle.swift): the Glass style's secondary text,
 * system colours, fonts, Liquid Glass control classes and the volume glyph rule.
 */
import { createContext, useContext, type CSSProperties } from "react";

export const IslandStyleContext = createContext<{ isGlass: boolean }>({ isGlass: false });

export function useIslandStyle() {
  return useContext(IslandStyleContext);
}

/** `islandSecondaryText`: dimmed white on Black; at least 85% white with a soft shadow on Glass. */
export function useSecondaryText() {
  const { isGlass } = useIslandStyle();
  return (opacity: number): CSSProperties =>
    isGlass
      ? { color: `rgba(255,255,255,${Math.max(opacity, 0.85)})`, textShadow: "0 0.5px 1.5px rgba(0,0,0,0.35)" }
      : { color: `rgba(255,255,255,${opacity})` };
}

/** SwiftUI `.secondary` on the dark Island. */
export const SECONDARY = "rgba(235,235,245,0.6)";

export const SYSTEM_BLUE = "#007AFF";
export const SYSTEM_GREEN = "rgb(52,199,89)";
export const SYSTEM_RED = "rgb(255,69,58)";
export const SYSTEM_YELLOW = "rgb(255,214,10)";

/** Apple's SF Pro stack; the site's `font-mono-tech` stands in for `.monospacedDigit()` only where noted. */
export const SF: CSSProperties = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", Arial, sans-serif',
};
export const MONO_DIGITS: CSSProperties = { fontVariantNumeric: "tabular-nums" };

export type GlassRole = "plain" | "selected" | "prominent" | "quiet";

/** `islandControl(shape, role:)`: clear Liquid Glass that reacts to the pointer, in both Island styles. */
export function glassControlClass(role: GlassRole = "plain") {
  return `island-glass-control island-glass-${role}`;
}

/** Speaker glyph for a 0…1 level, as `VolumeIndicator` picks it: 0 → speaker.fill, ≤33 → wave.1, ≤66 → wave.2. */
export function speakerWaves(level: number): 0 | 1 | 2 | 3 {
  const pct = Math.round(level * 100);
  if (pct <= 0) return 0;
  if (pct <= 33) return 1;
  if (pct <= 66) return 2;
  return 3;
}

