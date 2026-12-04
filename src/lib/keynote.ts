export type KeynoteActId =
  | "intro"
  | "notch"
  | "glass"
  | "music"
  | "sound"
  | "agents"
  | "controls"
  | "utilities"
  | "finale";

export interface KeynoteAct {
  index: number;
  id: KeynoteActId;
  shortLabel: string;
  headline: string;
  caption: string;
  start: number;
  end: number;
  camera: {
    scale: number;
    yPercent: number;
  };
}

/**
 * 9-Act Apple Keynote Storyboard (0.00 -> 1.00 film timeline).
 * Total Auto-Play Film duration: ~54 seconds.
 */
export const KEYNOTE_DURATION_MS = 54000;

export const KEYNOTE_ACTS: KeynoteAct[] = [
  {
    index: 0,
    id: "intro",
    shortLabel: "Intro",
    headline: "Bloom",
    caption: "for Mac. Version 1.2.",
    start: 0.0,
    end: 0.1,
    camera: { scale: 0.94, yPercent: 14 },
  },
  {
    index: 1,
    id: "notch",
    shortLabel: "Notch",
    headline: "Fitted to the millimeter.",
    caption: "2.043 mm continuous bottom corners. Trackpad-only haptics. Click-through outside the shape.",
    start: 0.1,
    end: 0.21,
    camera: { scale: 1.36, yPercent: 5 },
  },
  {
    index: 2,
    id: "glass",
    shortLabel: "Liquid Glass",
    headline: "Real macOS 27 Liquid Glass.",
    caption: "Hardware Black, Frosted, Clear, or Spotlight Gradient—live refraction even when inactive.",
    start: 0.21,
    end: 0.33,
    camera: { scale: 1.12, yPercent: -2 },
  },
  {
    index: 3,
    id: "music",
    shortLabel: "Music & Lyrics",
    headline: "Your music, live.",
    caption: "Compact and Classic players, an animated visualizer, and synced LRCLIB lyrics that detach like liquid.",
    start: 0.33,
    end: 0.48,
    camera: { scale: 1.04, yPercent: -6 },
  },
  {
    index: 4,
    id: "sound",
    shortLabel: "Sound Mixer",
    headline: "Every app's volume. One tap away.",
    caption: "Per-app level, mute, and output routing tucked inline beneath the player.",
    start: 0.48,
    end: 0.58,
    camera: { scale: 1.08, yPercent: -4 },
  },
  {
    index: 5,
    id: "agents",
    shortLabel: "Agents",
    headline: "Your coding agents, at a glance.",
    caption: "Claude Code, Codex, and OpenCode over a local 127.0.0.1 bridge—with opt-in Claude Allow Once / Deny.",
    start: 0.58,
    end: 0.7,
    camera: { scale: 1.1, yPercent: -2 },
  },
  {
    index: 6,
    id: "controls",
    shortLabel: "Controls & Devices",
    headline: "HUD controls & 20 hardware cues.",
    caption: "Replace macOS volume, brightness, and keyboard indicators—plus animated Bluetooth & USB device cues.",
    start: 0.7,
    end: 0.82,
    camera: { scale: 1.14, yPercent: 0 },
  },
  {
    index: 7,
    id: "utilities",
    shortLabel: "Utilities",
    headline: "Shelf. Focus. Clipboard. Stats.",
    caption: "Drop files straight onto the notch, keep timers across sleep, and sample stats only when open.",
    start: 0.82,
    end: 0.91,
    camera: { scale: 1.04, yPercent: -4 },
  },
  {
    index: 8,
    id: "finale",
    shortLabel: "Lock Screen & Get Bloom",
    headline: "One more thing.",
    caption: "Lock Screen Music on macOS 27—and Bloom for Mac v1.2.0, free to download.",
    start: 0.91,
    end: 1.0,
    camera: { scale: 0.96, yPercent: -5 },
  },
];

const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smoothstep = (edge0: number, edge1: number, x: number) => {
  const t = clamp01((x - edge0) / Math.max(1e-5, edge1 - edge0));
  return t * t * (3 - 2 * t);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function resolveAct(progress: number): { act: KeynoteAct; localT: number } {
  const clamped = clamp01(progress);
  for (const act of KEYNOTE_ACTS) {
    if (clamped < act.end || act.index === KEYNOTE_ACTS.length - 1) {
      const span = Math.max(0.0001, act.end - act.start);
      const localT = clamp01((clamped - act.start) / span);
      return { act, localT };
    }
  }
  return { act: KEYNOTE_ACTS[0], localT: 0 };
}

/**
 * Continuous Steadicam camera interpolation: holds each act's focal framing across
 * the middle of the act and smoothly blends across act boundaries with cubic smoothstep.
 */
export function interpolateCamera(progress: number): { scale: number; yPercent: number } {
  const p = clamp01(progress);
  const { act } = resolveAct(p);
  const idx = act.index;
  const span = act.end - act.start;
  const blendHalf = Math.min(0.022, span * 0.24);

  // Incoming blend from previous act (first half of boundary)
  if (idx > 0 && p < act.start + blendHalf) {
    const prev = KEYNOTE_ACTS[idx - 1];
    const t = smoothstep(act.start - blendHalf, act.start + blendHalf, p);
    return {
      scale: lerp(prev.camera.scale, act.camera.scale, t),
      yPercent: lerp(prev.camera.yPercent, act.camera.yPercent, t),
    };
  }

  // Outgoing blend into next act (second half of boundary)
  if (idx < KEYNOTE_ACTS.length - 1 && p > act.end - blendHalf) {
    const next = KEYNOTE_ACTS[idx + 1];
    const t = smoothstep(act.end - blendHalf, act.end + blendHalf, p);
    return {
      scale: lerp(act.camera.scale, next.camera.scale, t),
      yPercent: lerp(act.camera.yPercent, next.camera.yPercent, t),
    };
  }

  return act.camera;
}

/**
 * Continuous opacity & refraction blend weights derived directly from timeline progress
 * so Intro, MacBook Stage, Refraction Grid, Lock Screen, and Finale cross-dissolve seamlessly.
 */
export function computeStageBlends(progress: number) {
  const p = clamp01(progress);
  // Intro Title Card dissolves smoothly from 0.055 -> 0.105
  const introOpacity = 1 - smoothstep(0.055, 0.105, p);
  // Finale Curtain dissolves in smoothly from 0.942 -> 0.975
  const finaleOpacity = smoothstep(0.942, 0.975, p);
  // MacBook Stage rises as Intro fades and recedes as Finale fades in
  const stageOpacity = smoothstep(0.068, 0.115, p) * (1 - smoothstep(0.938, 0.968, p));
  // Caption Band follows stage visibility cleanly
  const captionOpacity = smoothstep(0.088, 0.12, p) * (1 - smoothstep(0.935, 0.958, p));
  // Lock Screen dissolves in across Act 09 Beat A (0.90 -> 0.922) and out into Finale
  const lockScreenOpacity = smoothstep(0.902, 0.922, p) * (1 - smoothstep(0.942, 0.968, p));
  // Liquid Glass refraction grid crossfades smoothly across Act 03 (0.21 .. 0.33)
  const refractionGridOpacity =
    smoothstep(0.195, 0.228, p) * (1 - smoothstep(0.312, 0.348, p));

  return {
    introOpacity,
    finaleOpacity,
    stageOpacity,
    captionOpacity,
    lockScreenOpacity,
    refractionGridOpacity,
  };
}
