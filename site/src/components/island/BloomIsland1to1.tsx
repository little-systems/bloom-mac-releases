/**
 * The Island, ported from bloom-mac (IslandView, IslandModel, IslandGeometry, IslandStyle and the activity views).
 *
 * - One attached outline (IslandShape) whose width, height, bottom radius and offset ride IslandMotion's springs.
 * - At rest the strip shows the focal activity (Music, an agent, the timer) or a system cue (volume, brightness,
 *   power); a connected-device cue replaces the strip. Other activities wait in side bubbles.
 * - Open, the notch-height header is an empty band and the panel sits below it.
 * - Black is #000. Glass is the system glass (Frosted, Clear) with optional Spotlight shading.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion, type Transition } from "framer-motion";
import {
  DEMO_AGENT_SESSIONS,
  DEMO_DEVICES,
  DEMO_SOUND_APPS,
  DEMO_TRACKS,
  INITIAL_CLIPBOARD_ITEMS,
  INITIAL_SHELF_ITEMS,
  type DemoAgentSession,
  type DemoClipboardItem,
  type DemoDevice,
  type DemoShelfItem,
  type DemoSoundApp,
} from "../../data/bloomDemoData";
import { ISLAND_LAYOUT, buildAttachedIslandPath } from "../../lib/islandShape";
import {
  ISLAND_SPRINGS,
  createPresenceBounce,
  createSpringChannel,
  stepPresenceBounce,
  stepSpring,
  triggerPresenceBounce,
} from "../../lib/springEngine";
import { keynoteAudio } from "../../lib/keynoteAudio";
import { VisualizerBars } from "./VisualizerBars";
import {
  AgentLogo,
  AgentPanel1to1,
  CalendarTimerPanel1to1,
  ClipboardPanel1to1,
  ConnectedDevicesPanel1to1,
  LyricsScrollerView,
  MusicPanel1to1,
  ShelfPanel1to1,
  SystemStatsPanel1to1,
  TrackCoverArt,
  type TimerPhase,
} from "./BloomPanels1to1";
import {
  BellGlyph,
  BoltGlyph,
  ChevronGlyph,
  KeyboardLightGlyph,
  NativeSlider,
  PipGlyph,
  ProgressRing,
  SpeakerGlyph,
  SunGlyph,
  TrayFullGlyph,
  XmarkGlyph,
} from "./IslandPrimitives";
import {
  ISLAND_SCENES,
  type FocalMode,
  type IslandSurfaceStyle,
  type PanelId,
  type SystemHudCue,
} from "../../data/islandScenes";
import {
  IslandStyleContext,
  MONO_DIGITS,
  SECONDARY,
  SF,
  SYSTEM_BLUE,
  SYSTEM_GREEN,
  SYSTEM_RED,
  SYSTEM_YELLOW,
  speakerWaves,
} from "../../lib/islandTokens";
import {
  MUSIC_METRICS,
  PANEL_SIZES,
  agentElapsedLabel,
  calendarPanelHeight,
  calendarRows,
  devicesPanelHeight,
  shelfPanelHeight,
  soundDropdownHeight,
} from "../../lib/islandPanelMetrics";

const tap = () => keynoteAudio.playTap(96, 0.14);

const NOTCH_W = ISLAND_LAYOUT.notchWidth;
const NOTCH_H = ISLAND_LAYOUT.notchHeight;
const HALF_NOTCH = NOTCH_W / 2;

/** Scroll/swipe cycles the open panels in the order the hub registers them. */
const PANEL_CYCLE_ORDER: PanelId[] = ["music", "shelf", "calendar", "clipboard", "stats", "devices"];

/** Panel layering while one replaces another (IslandView): music lowest, shelf highest. */
const PANEL_Z: Record<PanelId, number> = {
  music: 1,
  agent: 2,
  clipboard: 2,
  stats: 2,
  devices: 2,
  calendar: 3,
  shelf: 4,
};

/* ------------------------------------------------------------------ motion (IslandMotion) */

const reduceMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** PanelEntrance: opacity as a critically-tuned spring, 450 ms. */
const SQRT175 = Math.sqrt(175);
const panelEntranceEase = (p: number) => {
  const t = p * 0.45;
  return Math.min(1, 1 - Math.exp(-15 * t) * (Math.cos(SQRT175 * t) + (15 / SQRT175) * Math.sin(SQRT175 * t)));
};
const PANEL_ENTER: Transition = { duration: 0.45, ease: panelEntranceEase };
const PANEL_EXIT: Transition = { duration: 0.1, ease: [0, 0, 0.58, 1] };
/** Resting strip content: in after the outline starts (0.1 s), out with the quick exit fade. */
const STRIP_IN: Transition = { duration: 0.2, delay: 0.1, ease: "easeInOut" };
const STRIP_OUT: Transition = { duration: 0.1, ease: "easeOut" };
/** Bubble insertion/removal: opacity 0.15 s, scale 0.4 and an inward 28 pt on the width spring. */
const BUBBLE_TRANSITION: Transition = {
  type: "spring",
  stiffness: ISLAND_SPRINGS.width.stiffness,
  damping: ISLAND_SPRINGS.width.damping,
  opacity: { duration: 0.15, ease: "easeInOut" },
};
/** Deck shuffle settle: spring(response 0.32, dampingFraction 0.78). */
const DECK_SETTLE: Transition = { type: "spring", stiffness: 385.5, damping: 30.6 };
const DECK_LIFT: Transition = { duration: 0.14, ease: "easeOut" };

/* ------------------------------------------------------------------ glass (IslandStyle) */

export type GlassPresetMode = "black" | "frosted" | "clear" | "spotlight";

/** IslandGlassTone.smoke: dark over the notch band, eased over 200 pt into Spotlight's haze. */
function spotlightGradient(scale: number, band: number = NOTCH_H) {
  const clear = 200;
  const ease = (t: number) => {
    const x = Math.min(1, Math.max(0, t));
    return x * x * x * (x * (x * 6 - 15) + 10);
  };
  const depth = band + clear;
  const stops: string[] = [];
  for (let i = 0; i <= 28; i++) {
    const y = (i / 28) * depth;
    let white = 0;
    let opacity: number;
    if (y <= band) {
      opacity = 0.95 + (0.86 - 0.95) * ease(band > 0 ? y / band : 1);
    } else {
      const e = ease((y - band) / clear);
      white = 0.16 * e;
      opacity = 0.86 + (0.18 - 0.86) * e;
    }
    const g = Math.round(white * 255);
    stops.push(`rgba(${g},${g},${g},${Math.min(1, opacity * scale).toFixed(3)}) ${y.toFixed(1)}px`);
  }
  return `linear-gradient(180deg, ${stops.join(", ")})`;
}
const SPOTLIGHT_GRADIENT = spotlightGradient(1);
/** The Lyrics Drop's shading has no strip band (IslandGlassBody with band 0). */
const DROP_GRADIENT = spotlightGradient(1, 0);
/** IslandGlassTone.panelSmoke: the side bubbles' haze. */
const PANEL_SMOKE =
  "linear-gradient(180deg, rgba(77,77,77,0.62) 0%, rgba(46,46,46,0.38) 50%, rgba(0,0,0,0.16) 100%)";

function glassSurface(preset: GlassPresetMode): CSSProperties {
  switch (preset) {
    case "black":
      return { background: "#000" };
    case "clear":
      // The Dock's clear glass with its built-in 15% dark tint.
      return {
        background: "rgba(0,0,0,0.15)",
        backdropFilter: "blur(1.5px) saturate(1.6) brightness(1.04)",
        WebkitBackdropFilter: "blur(1.5px) saturate(1.6) brightness(1.04)",
      };
    default:
      // Regular (frosted) glass.
      return {
        background: "rgba(120,120,128,0.2)",
        backdropFilter: "blur(22px) saturate(1.8)",
        WebkitBackdropFilter: "blur(22px) saturate(1.8)",
      };
  }
}

/* ------------------------------------------------------------------ text measuring */

let measureCtx: CanvasRenderingContext2D | null = null;
function textWidth(text: string, size: number, weight = 400) {
  if (typeof document === "undefined") return text.length * size * 0.55;
  measureCtx ??= document.createElement("canvas").getContext("2d");
  if (!measureCtx) return text.length * size * 0.55;
  measureCtx.font = `${weight} ${size}px -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif`;
  return measureCtx.measureText(text).width;
}

/* ------------------------------------------------------------------ strip activities */

type StripKind = "music" | "agent" | "timer" | "hud" | "power";

interface PowerCue {
  title: string;
  percent: number;
  charging: boolean;
  low: boolean;
}

const POWER_CUE: PowerCue = { title: "Charging", percent: 84, charging: true, low: false };

function powerWing(cue: PowerCue) {
  return Math.max(82, Math.ceil(textWidth(cue.title, 13, 600)) + 16);
}

function hudValueLabel(cue: SystemHudCue) {
  if (cue.kind === "volume" && (cue.muted || cue.value <= 0)) return cue.muted ? "Muted" : "0%";
  return `${Math.round(cue.value * 100)}%`;
}

interface DeviceCueState {
  device: DemoDevice;
  connected: boolean;
  occurrence: number;
}

function deviceCueStatus(cue: DeviceCueState) {
  return cue.connected ? "Connected" : "Disconnected";
}

function deviceRingWidth(device: DemoDevice) {
  if (device.secondaryBattery) {
    const caseW = Math.max(28, Math.ceil(textWidth("Case", 9, 600)));
    return 28 + 28 + caseW + 2 * 7;
  }
  return 28;
}

/** DeviceCueView.fittingSize */
function deviceCueSize(cue: DeviceCueState) {
  const hasBattery = cue.connected;
  const gap = hasBattery ? 12 : 16;
  const text = Math.ceil(Math.max(textWidth(cue.device.name, 13.5, 600), textWidth(deviceCueStatus(cue), 12))) + 2;
  const rings = hasBattery ? gap + deviceRingWidth(cue.device) : 0;
  return { width: Math.min(420, 2 * 14 + 60 + gap + text + rings), height: 60 + (hasBattery ? 16 : 8) };
}

function agentStatusText(s: DemoAgentSession) {
  if (s.kind === "attention") return "Needs attention";
  if (s.kind === "ready") return "Response ready";
  return s.status;
}

function agentStatusColor(s: DemoAgentSession) {
  if (s.kind === "attention") return SYSTEM_YELLOW;
  if (s.kind === "ready") return "rgb(51,214,74)";
  return "rgba(255,255,255,0.78)";
}

/* ------------------------------------------------------------------ component */

interface BubbleCard {
  id: "shelf" | "music" | "timer";
  panelId: PanelId;
  label: string;
}

export interface BloomIsland1to1Props {
  surfaceStyle: IslandSurfaceStyle;
  glassPreset?: GlassPresetMode;
  activeSceneId: string;
  sceneTrigger: number;
  pinOpen: boolean;
  activeAgentOverride?: "claude" | "codex" | "opencode";
  onSceneFeedback?: (hint: string) => void;
  onUserInteract?: () => void;
  externalAction?: { type: "volume" | "brightness" | "device" | "power" | "idle"; seq: number } | null;
}

export function BloomIsland1to1({
  surfaceStyle,
  glassPreset,
  activeSceneId,
  sceneTrigger,
  pinOpen,
  activeAgentOverride,
  onSceneFeedback,
  onUserInteract,
  externalAction,
}: BloomIsland1to1Props) {
  const [islandMode, setIslandMode] = useState<"resting" | "hover" | "open">("resting");
  const [openPanel, setOpenPanel] = useState<PanelId | null>(null);
  const [focalMode, setFocalMode] = useState<FocalMode>("music");
  const [showBubbles, setShowBubbles] = useState(true);
  const [forcedDetail, setForcedDetail] = useState(false);

  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsed, setElapsed] = useState(DEMO_TRACKS[0].initialElapsedSec);
  const [musicLayout, setMusicLayout] = useState<"compact" | "classic">("compact");
  const [showsLyrics, setShowsLyrics] = useState(false);
  const [detachedLyrics, setDetachedLyrics] = useState(false);
  const [soundOpen, setSoundOpen] = useState(false);
  const [openOutput, setOpenOutput] = useState<string | null>(null);
  const [systemVolume, setSystemVolume] = useState(0.68);
  const [brightness, setBrightness] = useState(0.76);
  const [outputIdx, setOutputIdx] = useState(1);
  const [soundApps, setSoundApps] = useState<DemoSoundApp[]>(DEMO_SOUND_APPS);
  const [skipDirection, setSkipDirection] = useState<1 | -1>(1);
  const [prevSkipTrigger, setPrevSkipTrigger] = useState(0);
  const [nextSkipTrigger, setNextSkipTrigger] = useState(0);

  const [agentSessions, setAgentSessions] = useState<DemoAgentSession[]>(DEMO_AGENT_SESSIONS);
  const [activeAgentId, setActiveAgentId] = useState(DEMO_AGENT_SESSIONS[0].id);
  const [shelfItems, setShelfItems] = useState<DemoShelfItem[]>(INITIAL_SHELF_ITEMS);
  const [isDragHolding, setIsDragHolding] = useState(false);
  const [timerDuration, setTimerDuration] = useState(25 * 60);
  const [timerSeconds, setTimerSeconds] = useState(14 * 60 + 25);
  const [timerPhase, setTimerPhase] = useState<TimerPhase>("running");
  const [clipboardItems, setClipboardItems] = useState<DemoClipboardItem[]>(INITIAL_CLIPBOARD_ITEMS);
  const [keyboardHold, setKeyboardHold] = useState(false);
  const [sliderHold, setSliderHold] = useState(false);

  const [hudCue, setHudCue] = useState<SystemHudCue | null>(null);
  const [deviceCue, setDeviceCue] = useState<DeviceCueState | null>(null);
  const [powerCue, setPowerCue] = useState<PowerCue | null>(null);

  const [trailingOrder, setTrailingOrder] = useState<Array<"music" | "timer">>(["music", "timer"]);
  const [liftingId, setLiftingId] = useState<string | null>(null);

  const [lyricsPos, setLyricsPos] = useState({ x: 0, y: 0 });
  const [isDraggingLyrics, setIsDraggingLyrics] = useState(false);
  const [nearDockZone, setNearDockZone] = useState(false);
  const [lyricsHover, setLyricsHover] = useState(false);
  const lyricsDragOrigin = useRef<{ px: number; py: number; ox: number; oy: number } | null>(null);

  const pointerEnteredOnceRef = useRef(false);
  const lastPresenceAtRef = useRef(0);
  const lastPanelRef = useRef<PanelId>("music");
  const hudTimerRef = useRef<number | null>(null);
  const deviceTimerRef = useRef<number | null>(null);
  const powerTimerRef = useRef<number | null>(null);
  const dropCollapseTimerRef = useRef<number | null>(null);
  const wheelAccumRef = useRef(0);
  const wheelCooldownRef = useRef(0);
  const deviceSeqRef = useRef(0);

  const islandOuterRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const rimPathRef = useRef<SVGPathElement>(null);
  const rimSvgRef = useRef<SVGSVGElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const leftBubbleRef = useRef<HTMLDivElement>(null);
  const rightBubbleRef = useRef<HTMLDivElement>(null);

  const springStateRef = useRef({
    width: createSpringChannel(NOTCH_W),
    height: createSpringChannel(NOTCH_H),
    bottomRadius: createSpringChannel(ISLAND_LAYOUT.notchCornerRadius),
    offsetX: createSpringChannel(0),
    presence: createPresenceBounce(),
  });

  const track = DEMO_TRACKS[trackIndex];
  const activeAgent = agentSessions.find((s) => s.id === activeAgentId) ?? agentSessions[0];
  const preset: GlassPresetMode = glassPreset ?? (surfaceStyle === "glass" ? "spotlight" : "black");
  const isGlass = preset !== "black";
  const isOpen = islandMode === "open" && openPanel !== null;

  /* -------------------------------------------------------------- cues */

  const clearCueTimers = () => {
    [hudTimerRef, deviceTimerRef, powerTimerRef].forEach((r) => {
      if (r.current) window.clearTimeout(r.current);
      r.current = null;
    });
  };

  const showHud = useCallback((cue: SystemHudCue) => {
    setDeviceCue(null);
    setPowerCue(null);
    setHudCue(cue);
    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
    hudTimerRef.current = window.setTimeout(() => setHudCue(null), 2000);
  }, []);

  const showDeviceCue = useCallback((device: DemoDevice, connected = device.connected) => {
    setHudCue(null);
    setPowerCue(null);
    deviceSeqRef.current += 1;
    setDeviceCue({ device, connected, occurrence: deviceSeqRef.current });
    if (deviceTimerRef.current) window.clearTimeout(deviceTimerRef.current);
    deviceTimerRef.current = window.setTimeout(() => setDeviceCue(null), connected ? 4200 : 2600);
  }, []);

  const showPowerCue = useCallback((cue: PowerCue) => {
    setHudCue(null);
    setDeviceCue(null);
    setPowerCue(cue);
    if (powerTimerRef.current) window.clearTimeout(powerTimerRef.current);
    powerTimerRef.current = window.setTimeout(() => setPowerCue(null), cue.low ? 5000 : 4000);
  }, []);

  useEffect(() => () => clearCueTimers(), []);

  /* -------------------------------------------------------------- scenes */

  useEffect(() => {
    if (!activeAgentOverride) return;
    const match = DEMO_AGENT_SESSIONS.find((s) => s.agent === activeAgentOverride);
    if (match) setActiveAgentId(match.id);
  }, [activeAgentOverride]);

  useEffect(() => {
    const scene = ISLAND_SCENES.find((s) => s.id === activeSceneId);
    if (!scene) return;
    setFocalMode(scene.focalMode);
    if (scene.musicLayout) setMusicLayout(scene.musicLayout);
    if (scene.showsLyrics !== undefined) setShowsLyrics(scene.showsLyrics);
    if (scene.detachedLyrics !== undefined) {
      setDetachedLyrics(scene.detachedLyrics);
      setLyricsPos({ x: 0, y: 0 });
    }
    if (scene.soundOpen !== undefined) setSoundOpen(scene.soundOpen);
    if (scene.showBubbles !== undefined) setShowBubbles(scene.showBubbles);
    setOpenOutput(null);
    clearCueTimers();
    setHudCue(scene.hudCue ?? null);
    const dev = scene.deviceCueId ? DEMO_DEVICES.find((d) => d.id === scene.deviceCueId) : undefined;
    setDeviceCue(dev ? { device: dev, connected: dev.connected, occurrence: ++deviceSeqRef.current } : null);
    setPowerCue(scene.powerCue ? POWER_CUE : null);
    setForcedDetail(false);
    pointerEnteredOnceRef.current = false;

    let panel = scene.openPanel;
    if (panel === "agent") {
      const agent =
        DEMO_AGENT_SESSIONS.find((s) => s.agent === activeAgentOverride) ??
        agentSessions.find((s) => s.id === activeAgentId);
      // The request panel exists only while an agent needs attention; otherwise its row shows on hover.
      if (agent && agent.kind !== "attention") {
        panel = null;
        setForcedDetail(true);
      }
    }
    if (panel) {
      lastPanelRef.current = panel === "agent" ? lastPanelRef.current : panel;
      setOpenPanel(panel);
      setIslandMode("open");
    } else {
      setOpenPanel(null);
      setIslandMode("resting");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSceneId, sceneTrigger]);

  useEffect(() => {
    if (!externalAction) return;
    setOpenPanel(null);
    setIslandMode("resting");
    if (externalAction.type === "volume") {
      const next = systemVolume > 0.8 ? 0.35 : Number(Math.min(1, systemVolume + 0.14).toFixed(2));
      setSystemVolume(next);
      showHud({ kind: "volume", value: next });
      onSceneFeedback?.("Volume: Bloom's own indicator replaces the system bezel");
    } else if (externalAction.type === "brightness") {
      const next = brightness > 0.85 ? 0.42 : Number(Math.min(1, brightness + 0.14).toFixed(2));
      setBrightness(next);
      showHud({ kind: "brightness", value: next });
      onSceneFeedback?.("Display brightness, with a slider under the notch");
    } else if (externalAction.type === "device") {
      const dev = DEMO_DEVICES[externalAction.seq % DEMO_DEVICES.length];
      showDeviceCue(dev);
      keynoteAudio.playChime(dev.connected);
      onSceneFeedback?.(`${dev.name} ${dev.connected ? "connected" : "disconnected"}`);
    } else if (externalAction.type === "power") {
      showPowerCue(POWER_CUE);
      keynoteAudio.playChime(true);
      onSceneFeedback?.("Power connected");
    } else if (externalAction.type === "idle") {
      setFocalMode("idle");
      setShowBubbles(false);
      setDetachedLyrics(false);
      clearCueTimers();
      setHudCue(null);
      setDeviceCue(null);
      setPowerCue(null);
      triggerPresenceBounce(springStateRef.current.presence);
      kickSprings();
      onSceneFeedback?.("Idle: hover the notch for the presence bounce");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalAction]);

  /* -------------------------------------------------------------- clocks */

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setElapsed((prev) => (prev + 0.5 >= track.durationSec ? 0 : prev + 0.5));
    }, 500);
    return () => window.clearInterval(id);
  }, [isPlaying, track.durationSec]);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (timerPhase === "running") {
        setTimerSeconds((s) => {
          if (s <= 1) {
            setTimerPhase("finished");
            return 0;
          }
          return s - 1;
        });
      }
      setAgentSessions((prev) => prev.map((s) => (s.kind !== "ready" ? { ...s, elapsedSec: s.elapsedSec + 1 } : s)));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerPhase]);

  /* -------------------------------------------------------------- open / close */

  const closeIsland = useCallback(() => {
    setOpenPanel(null);
    setIslandMode("resting");
    setKeyboardHold(false);
    setSliderHold(false);
    setOpenOutput(null);
  }, []);

  const switchOpenPanel = useCallback((next: PanelId) => {
    setHudCue(null);
    setDeviceCue(null);
    if (next !== "agent") lastPanelRef.current = next;
    setOpenPanel(next);
    setIslandMode("open");
    tap();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && openPanel) closeIsland();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openPanel, closeIsland]);

  /* -------------------------------------------------------------- strip & geometry */

  const timerActive = timerPhase !== "idle";
  const stripKind: StripKind | null = (() => {
    if (isOpen) return null;
    if (powerCue) return "power";
    if (deviceCue) return null;
    if (hudCue) return "hud";
    if (focalMode === "music") return "music";
    if (focalMode === "agent") return "agent";
    if (focalMode === "timer" && timerActive) return "timer";
    return null;
  })();

  /** The focal activity's wings, which also set the open panel's minimum width. */
  const focalWings = (kind: StripKind | null): { left: number; right: number } => {
    switch (kind) {
      case "music":
        return isPlaying ? { left: 46, right: 40 } : { left: 32, right: 36 };
      case "agent":
        return { left: 36, right: 36 };
      case "timer":
        return { left: ISLAND_LAYOUT.wing, right: ISLAND_LAYOUT.wing };
      case "hud":
        return { left: 46, right: 46 };
      case "power": {
        const w = powerCue ? powerWing(powerCue) : 82;
        return { left: w, right: w };
      }
      default:
        return { left: 0, right: 0 };
    }
  };

  const focalKindForOpen: StripKind | null =
    focalMode === "music" ? "music" : focalMode === "agent" ? "agent" : focalMode === "timer" && timerActive ? "timer" : null;

  const showsAgentDetail =
    stripKind === "agent" && (activeAgent.kind === "attention" || islandMode === "hover" || forcedDetail);

  const agentDetailWidth = useMemo(() => {
    const status = textWidth(agentStatusText(activeAgent), 12, 600);
    const time = textWidth(agentElapsedLabel(activeAgent.elapsedSec), 12, 500);
    return Math.ceil(status + 8 + time + 2 * 12);
  }, [activeAgent]);

  const panelContentSize = (panel: PanelId): { width: number; height: number; radius: number } => {
    const r = ISLAND_LAYOUT.restingRadius;
    switch (panel) {
      case "music": {
        if (showsLyrics) return { ...MUSIC_METRICS.lyrics, radius: r };
        const devices = openOutput === "mac" ? 3 : openOutput ? 4 : 0;
        if (musicLayout === "classic") {
          const extra = soundOpen ? soundDropdownHeight(soundApps.length, devices) : 0;
          return { width: MUSIC_METRICS.classic.width, height: MUSIC_METRICS.classic.height + extra, radius: r };
        }
        const extra = soundOpen ? soundDropdownHeight(soundApps.length + 1, devices) : 0;
        return { width: MUSIC_METRICS.compact.width, height: MUSIC_METRICS.compact.height + extra, radius: r };
      }
      case "agent":
        return { ...PANEL_SIZES.agent, radius: r };
      case "shelf":
        return { width: PANEL_SIZES.shelfItems.width, height: shelfPanelHeight(shelfItems.length), radius: r };
      case "calendar":
        return { width: PANEL_SIZES.calendar.width, height: calendarPanelHeight(calendarRows()), radius: PANEL_SIZES.calendar.radius };
      case "clipboard":
        return { ...PANEL_SIZES.clipboard, radius: r };
      case "stats":
        return { ...PANEL_SIZES.stats, radius: r };
      case "devices":
        return { width: PANEL_SIZES.devices.width, height: devicesPanelHeight(DEMO_DEVICES), radius: PANEL_SIZES.devices.radius };
    }
  };

  const targetGeometry = (() => {
    if (isOpen && openPanel) {
      const content = panelContentSize(openPanel);
      const wings = focalWings(focalKindForOpen);
      return {
        width: Math.max(NOTCH_W + 2 * Math.max(wings.left, wings.right), content.width),
        height: NOTCH_H + content.height,
        bottomRadius: content.radius,
        offsetX: 0,
        contentWidth: content.width,
      };
    }
    if (deviceCue && !powerCue) {
      const size = deviceCueSize(deviceCue);
      return {
        width: Math.max(NOTCH_W, size.width),
        height: NOTCH_H + size.height,
        bottomRadius: ISLAND_LAYOUT.restingRadius,
        offsetX: 0,
        contentWidth: size.width,
      };
    }
    const wings = focalWings(stripKind);
    const strip = NOTCH_W + wings.left + wings.right;
    let detailH = 0;
    let detailW = 0;
    if (stripKind === "hud") {
      detailH = 30;
      detailW = 260;
    } else if (showsAgentDetail) {
      detailH = ISLAND_LAYOUT.activityDetailHeight;
      detailW = agentDetailWidth;
    }
    return {
      width: Math.max(strip, detailW),
      height: NOTCH_H + detailH,
      bottomRadius: ISLAND_LAYOUT.notchCornerRadius,
      offsetX: (wings.right - wings.left) / 2,
      contentWidth: 0,
    };
  })();

  const hiddenBehindNotch = !isOpen && !stripKind && !deviceCue;

  /* -------------------------------------------------------------- spring loop */

  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);

  const applyFrame = useCallback(() => {
    const s = springStateRef.current;
    const w = Math.max(NOTCH_W, s.width.value);
    const h = Math.max(NOTCH_H, s.height.value);
    const r = Math.max(0, s.bottomRadius.value);
    const ox = s.offsetX.value;
    const flare = ISLAND_LAYOUT.flare;
    const totalW = w + 2 * flare;
    const d = buildAttachedIslandPath(w, h, r, flare);

    if (islandOuterRef.current) {
      islandOuterRef.current.style.width = `${totalW}px`;
      islandOuterRef.current.style.height = `${h}px`;
      islandOuterRef.current.style.transform = `translate3d(${ox}px, 0, 0) scale(${s.presence.x.value}, ${s.presence.y.value})`;
    }
    if (bodyRef.current) bodyRef.current.style.clipPath = `path('${d}')`;
    if (rimSvgRef.current) {
      rimSvgRef.current.setAttribute("width", `${totalW}`);
      rimSvgRef.current.setAttribute("height", `${h}`);
      rimSvgRef.current.setAttribute("viewBox", `0 0 ${totalW} ${h}`);
    }
    if (rimPathRef.current) rimPathRef.current.setAttribute("d", d);
    if (contentRef.current) {
      const st = contentRef.current.style;
      st.left = `${flare}px`;
      st.width = `${w}px`;
      st.height = `${h}px`;
      st.borderBottomLeftRadius = `${r}px`;
      st.borderBottomRightRadius = `${r}px`;
      st.setProperty("--notch-x", `${w / 2 - ox}px`);
    }
    const half = w / 2;
    const y = (NOTCH_H - ISLAND_LAYOUT.bubbleSize) / 2;
    if (leftBubbleRef.current) {
      leftBubbleRef.current.style.transform = `translate3d(${ox - half - ISLAND_LAYOUT.bubbleGap - ISLAND_LAYOUT.bubbleSize}px, ${y}px, 0)`;
    }
    if (rightBubbleRef.current) {
      rightBubbleRef.current.style.transform = `translate3d(${ox + half + ISLAND_LAYOUT.bubbleGap}px, ${y}px, 0)`;
    }
  }, []);

  const kickSprings = useCallback(() => {
    if (rafRef.current) return;
    lastTimeRef.current = performance.now();
    const tick = (now: number) => {
      const s = springStateRef.current;
      const dt = Math.max(0.001, (now - lastTimeRef.current) / 1000);
      lastTimeRef.current = now;
      const m1 = stepSpring(s.width, ISLAND_SPRINGS.width, dt);
      const m2 = stepSpring(s.height, ISLAND_SPRINGS.height, dt);
      const m3 = stepSpring(s.bottomRadius, ISLAND_SPRINGS.corners, dt, 0.02);
      const m4 = stepSpring(s.offsetX, ISLAND_SPRINGS.offset, dt);
      const m5 = stepPresenceBounce(s.presence, dt);
      applyFrame();
      rafRef.current = m1 || m2 || m3 || m4 || m5 ? window.requestAnimationFrame(tick) : 0;
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [applyFrame]);

  useEffect(() => {
    const s = springStateRef.current;
    s.width.target = targetGeometry.width;
    s.height.target = targetGeometry.height;
    s.bottomRadius.target = targetGeometry.bottomRadius;
    s.offsetX.target = targetGeometry.offsetX;
    if (reduceMotion()) {
      [s.width, s.height, s.bottomRadius, s.offsetX].forEach((c) => {
        c.value = c.target;
        c.velocity = 0;
      });
      applyFrame();
      return;
    }
    kickSprings();
  }, [targetGeometry.width, targetGeometry.height, targetGeometry.bottomRadius, targetGeometry.offsetX, applyFrame, kickSprings]);

  useEffect(
    () => () => {
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
      // StrictMode remounts: a stale id here would make kickSprings return early forever.
      rafRef.current = 0;
    },
    [],
  );

  // The rim mounts with the Glass style; give it the current outline at once.
  useEffect(() => applyFrame(), [isGlass, applyFrame]);

  /* -------------------------------------------------------------- bubbles */

  const bubblesVisible = showBubbles && !isOpen && !deviceCue;

  const leadingBubbles: BubbleCard[] =
    bubblesVisible && shelfItems.length > 0 ? [{ id: "shelf", panelId: "shelf", label: `Open shelf: ${shelfItems.length} items` }] : [];

  const trailingBubbles: BubbleCard[] = bubblesVisible
    ? trailingOrder
        .filter((id) => (id === "music" ? focalMode !== "music" : focalMode !== "timer" && timerActive))
        .map((id) =>
          id === "music"
            ? { id, panelId: "music" as PanelId, label: `Music: ${track.title}` }
            : { id, panelId: "calendar" as PanelId, label: "Focus Timer" },
        )
    : [];

  const shuffleDeck = useCallback(
    (cards: BubbleCard[]) => {
      if (cards.length < 2 || liftingId) return;
      const front = cards[0].id;
      setLiftingId(front);
      window.setTimeout(() => {
        setTrailingOrder((prev) => {
          const visible = cards.map((c) => c.id) as Array<"music" | "timer">;
          const rest = prev.filter((id) => !visible.includes(id));
          return [...visible.slice(1), visible[0], ...rest];
        });
        setLiftingId(null);
      }, 140);
    },
    [liftingId],
  );

  const bringToFront = (cards: BubbleCard[], id: BubbleCard["id"]) => {
    setTrailingOrder((prev) => {
      const visible = cards.map((c) => c.id) as Array<"music" | "timer">;
      const i = visible.indexOf(id as "music" | "timer");
      if (i <= 0) return prev;
      const rotated = [...visible.slice(i), ...visible.slice(0, i)];
      return [...rotated, ...prev.filter((x) => !visible.includes(x))];
    });
  };

  /* -------------------------------------------------------------- pointer */

  const kickPresenceBounce = useCallback(() => {
    const now = performance.now();
    if (now - lastPresenceAtRef.current < 600 || reduceMotion()) return;
    lastPresenceAtRef.current = now;
    triggerPresenceBounce(springStateRef.current.presence);
    kickSprings();
  }, [kickSprings]);

  const handleIslandEnter = () => {
    pointerEnteredOnceRef.current = true;
    if (islandMode !== "resting") return;
    setIslandMode("hover");
    if (hiddenBehindNotch && leadingBubbles.length === 0 && trailingBubbles.length === 0) kickPresenceBounce();
  };

  const handleIslandLeave = () => {
    if (pinOpen || isDragHolding || keyboardHold || sliderHold) return;
    if (islandMode === "hover") {
      setIslandMode("resting");
      return;
    }
    if (islandMode === "open" && pointerEnteredOnceRef.current) closeIsland();
  };

  const entryPanel = (): PanelId => {
    if (focalMode === "agent" && activeAgent.kind === "attention") return "agent";
    if (focalMode === "timer") return "calendar";
    if (focalMode === "music") return "music";
    return lastPanelRef.current;
  };

  const handleStripClick = () => {
    if (stripKind === "hud" || stripKind === "power") return;
    switchOpenPanel(entryPanel());
  };

  const handleIslandWheel = (e: React.WheelEvent) => {
    if (openPanel === "music" && showsLyrics) return;
    if (openPanel === "calendar" || openPanel === "clipboard" || openPanel === "devices") return;
    const now = performance.now();
    if (now < wheelCooldownRef.current) return;

    if (openPanel === "music" && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.25) {
      if (Math.abs(e.deltaX) > 26) {
        wheelCooldownRef.current = now + 380;
        if (e.deltaX > 0) handleNextTrack();
        else handlePrevTrack();
      }
      return;
    }
    wheelAccumRef.current += e.deltaY;
    if (Math.abs(wheelAccumRef.current) < 42) return;
    const down = wheelAccumRef.current > 0;
    wheelAccumRef.current = 0;
    wheelCooldownRef.current = now + 260;
    if (!isOpen) {
      switchOpenPanel(entryPanel());
      return;
    }
    const idx = openPanel ? PANEL_CYCLE_ORDER.indexOf(openPanel) : -1;
    const n = PANEL_CYCLE_ORDER.length;
    switchOpenPanel(PANEL_CYCLE_ORDER[(idx + (down ? 1 : -1) + n) % n]);
  };

  const handlePrevTrack = () => {
    setSkipDirection(-1);
    setPrevSkipTrigger((t) => t + 1);
    setTrackIndex((i) => {
      const next = (i - 1 + DEMO_TRACKS.length) % DEMO_TRACKS.length;
      setElapsed(DEMO_TRACKS[next].initialElapsedSec);
      return next;
    });
  };

  const handleNextTrack = () => {
    setSkipDirection(1);
    setNextSkipTrigger((t) => t + 1);
    setTrackIndex((i) => {
      const next = (i + 1) % DEMO_TRACKS.length;
      setElapsed(DEMO_TRACKS[next].initialElapsedSec);
      return next;
    });
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!isDragHolding) {
      setIsDragHolding(true);
      switchOpenPanel("shelf");
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    if (e.currentTarget.contains(e.relatedTarget as Node)) return;
    setIsDragHolding(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragHolding(false);
    const files = Array.from(e.dataTransfer.files);
    const demoName = e.dataTransfer.getData("text/x-bloom-demo-file");
    const newItems: DemoShelfItem[] =
      files.length > 0
        ? files.slice(0, 3).map((f, idx) => {
            const parts = f.name.split(".");
            const ext = (parts.length > 1 ? parts.pop()! : "FILE").toUpperCase().slice(0, 5);
            const size = f.size >= 1024 * 1024 ? `${(f.size / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(f.size / 1024))} KB`;
            return { id: `drop-${Date.now()}-${idx}`, name: f.name, ext, size, accent: "#0a84ff" };
          })
        : demoName
          ? [{ id: `drop-${Date.now()}`, name: demoName, ext: demoName.split(".").pop()?.toUpperCase() ?? "FILE", size: "842 KB", accent: "#30d158" }]
          : [];
    if (newItems.length === 0) return;
    setShelfItems((prev) => [...newItems, ...prev].slice(0, 10));
    onSceneFeedback?.(`Added "${newItems[0].name}" to Shelf`);
    if (dropCollapseTimerRef.current) window.clearTimeout(dropCollapseTimerRef.current);
    if (!pinOpen) {
      dropCollapseTimerRef.current = window.setTimeout(() => {
        if (!pointerEnteredOnceRef.current) closeIsland();
      }, 1800);
    }
  };

  /* -------------------------------------------------------------- panels */

  const renderPanelContent = (id: PanelId): ReactNode => {
    switch (id) {
      case "music":
        return (
          <MusicPanel1to1
            track={track}
            isPlaying={isPlaying}
            elapsed={elapsed}
            layout={musicLayout}
            showsLyrics={showsLyrics}
            soundOpen={soundOpen}
            systemVolume={systemVolume}
            outputIdx={outputIdx}
            soundApps={soundApps}
            skipDirection={skipDirection}
            prevSkipTrigger={prevSkipTrigger}
            nextSkipTrigger={nextSkipTrigger}
            openOutput={openOutput}
            setOpenOutput={setOpenOutput}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onPrev={handlePrevTrack}
            onNext={handleNextTrack}
            onSeek={(sec) => setElapsed(sec)}
            onToggleLayout={() => setMusicLayout((l) => (l === "compact" ? "classic" : "compact"))}
            onToggleLyrics={() => {
              setDetachedLyrics(false);
              setShowsLyrics((s) => !s);
            }}
            onDetachLyrics={() => {
              setShowsLyrics(false);
              setDetachedLyrics(true);
              setLyricsPos({ x: 0, y: 0 });
              closeIsland();
              keynoteAudio.playGlassShimmer();
              onSceneFeedback?.("Lyrics float in their own glass; drag back to the notch to dock");
            }}
            onToggleSound={() => {
              setOpenOutput(null);
              setSoundOpen((o) => !o);
            }}
            onSystemVolumeChange={setSystemVolume}
            onAppVolumeChange={(appId, v) =>
              setSoundApps((prev) => prev.map((a) => (a.id === appId ? { ...a, volume: v, muted: false } : a)))
            }
            onAppMuteToggle={(appId) => setSoundApps((prev) => prev.map((a) => (a.id === appId ? { ...a, muted: !a.muted } : a)))}
            onSelectOutput={setOutputIdx}
            onDragHoldChange={setSliderHold}
          />
        );
      case "agent":
        return (
          <AgentPanel1to1
            session={activeAgent}
            onDecide={(verdict) => {
              setAgentSessions((prev) =>
                prev.map((s) => (s.id === activeAgent.id ? { ...s, kind: "working", status: "Running", elapsedSec: 0 } : s)),
              );
              onSceneFeedback?.(verdict === "allow" ? "Allowed once" : "Denied");
              closeIsland();
            }}
            onDismiss={() => {
              setAgentSessions((prev) =>
                prev.map((s) => (s.id === activeAgent.id ? { ...s, kind: "working", status: "Working" } : s)),
              );
              closeIsland();
            }}
          />
        );
      case "shelf":
        return (
          <ShelfPanel1to1
            items={shelfItems}
            isDragTarget={isDragHolding}
            onRemove={(rid) => setShelfItems((prev) => prev.filter((item) => item.id !== rid))}
            onClear={() => setShelfItems([])}
          />
        );
      case "calendar":
        return (
          <CalendarTimerPanel1to1
            timerSeconds={timerSeconds}
            durationSeconds={timerDuration}
            phase={timerPhase}
            onPlayPause={() => {
              if (timerPhase === "running") setTimerPhase("paused");
              else if (timerPhase === "finished") {
                setTimerSeconds(timerDuration);
                setTimerPhase("running");
              } else setTimerPhase("running");
            }}
            onReset={() => {
              setTimerSeconds(timerDuration);
              setTimerPhase("idle");
            }}
            onAddTime={(sec) => setTimerSeconds((s) => s + sec)}
            onPreset={(sec) => {
              setTimerDuration(sec);
              setTimerSeconds(sec);
              setTimerPhase("running");
            }}
          />
        );
      case "clipboard":
        return (
          <ClipboardPanel1to1
            items={clipboardItems}
            onPin={(cid) => setClipboardItems((prev) => prev.map((c) => (c.id === cid ? { ...c, pinned: !c.pinned } : c)))}
            onDelete={(cid) => setClipboardItems((prev) => prev.filter((c) => c.id !== cid))}
            onClear={() => setClipboardItems((prev) => prev.filter((c) => c.pinned))}
            onKeyboardFocus={setKeyboardHold}
          />
        );
      case "stats":
        return <SystemStatsPanel1to1 />;
      case "devices":
        return (
          <ConnectedDevicesPanel1to1
            devices={DEMO_DEVICES}
            onTriggerDevice={(dev) => {
              closeIsland();
              showDeviceCue(dev);
              keynoteAudio.playChime(true);
            }}
          />
        );
    }
  };

  /* -------------------------------------------------------------- strip rendering */

  const wingBox = (side: "left" | "right", width: number, children: ReactNode, onClick?: () => void) => (
    <div
      onClick={(e) => {
        if (!onClick) return;
        e.stopPropagation();
        onClick();
      }}
      className="absolute top-0 flex h-[32px] items-center justify-center"
      style={{
        width,
        ...(side === "left"
          ? { left: `calc(var(--notch-x) - ${HALF_NOTCH + width}px)` }
          : { left: `calc(var(--notch-x) + ${HALF_NOTCH}px)` }),
      }}
    >
      {children}
    </div>
  );

  const renderStrip = (kind: StripKind): ReactNode => {
    const wings = focalWings(kind);
    switch (kind) {
      case "music":
        return (
          <>
            {wingBox("left", wings.left, <VisualizerBars isPlaying={isPlaying} height={20} pausedAsDots />)}
            {wingBox(
              "right",
              wings.right,
              <div className="flex h-[24px] w-[24px] items-center justify-center">
                <div style={{ opacity: isPlaying ? 1 : 0.75, transition: "all 200ms ease-in-out" }}>
                  <TrackCoverArt variant={track.coverVariant} size={isPlaying ? 24 : 20} radius={6} />
                </div>
              </div>,
              () => switchOpenPanel("music"),
            )}
          </>
        );
      case "agent": {
        const others = activeAgent.waiting;
        const dot =
          activeAgent.kind === "attention" ? SYSTEM_YELLOW : activeAgent.kind === "ready" ? "rgb(51,214,74)" : "rgba(255,255,255,0.55)";
        return (
          <>
            {wingBox("left", wings.left, <AgentLogo session={activeAgent} />)}
            {wingBox(
              "right",
              wings.right,
              <span className="flex items-center gap-[3px]">
                <span className="h-[6px] w-[6px] rounded-full" style={{ background: dot }} />
                {others > 0 && (
                  <span className="text-[9px] font-semibold" style={{ ...SF, color: "rgba(255,255,255,0.7)" }}>
                    +{others}
                  </span>
                )}
              </span>,
            )}
          </>
        );
      }
      case "timer": {
        const finished = timerPhase === "finished";
        const fraction = timerDuration > 0 ? 1 - timerSeconds / timerDuration : 0;
        const clock = `${String(Math.floor(timerSeconds / 60)).padStart(2, "0")}:${String(timerSeconds % 60).padStart(2, "0")}`;
        return (
          <>
            {wingBox(
              "left",
              wings.left,
              finished ? (
                <span style={{ color: SYSTEM_RED }}>
                  <BellGlyph size={15} />
                </span>
              ) : (
                <span style={{ opacity: timerPhase === "paused" ? 0.5 : 1 }}>
                  <ProgressRing size={16} stroke={2.5} fraction={fraction} color={SYSTEM_BLUE} />
                </span>
              ),
            )}
            {wingBox(
              "right",
              wings.right,
              <span
                className="text-[13px] font-medium"
                style={{ ...SF, ...MONO_DIGITS, letterSpacing: 0.3, color: finished ? SYSTEM_RED : "#fff" }}
              >
                {finished ? "Finished" : clock}
              </span>,
            )}
          </>
        );
      }
      case "hud": {
        if (!hudCue) return null;
        const glyph =
          hudCue.kind === "volume" ? (
            <SpeakerGlyph size={17} waves={speakerWaves(hudCue.value)} muted={hudCue.muted} />
          ) : hudCue.kind === "brightness" ? (
            <SunGlyph size={17} max={hudCue.value > 0} />
          ) : (
            <KeyboardLightGlyph size={17} max={hudCue.value > 0} />
          );
        return (
          <>
            {wingBox("left", wings.left, <span className="flex h-[28px] w-[28px] items-center justify-center text-white">{glyph}</span>)}
            {wingBox(
              "right",
              wings.right,
              <span className="text-[12px] font-semibold" style={{ ...SF, ...MONO_DIGITS, color: "rgba(255,255,255,0.8)" }}>
                {hudValueLabel(hudCue)}
              </span>,
            )}
          </>
        );
      }
      case "power": {
        if (!powerCue) return null;
        const tint = powerCue.low ? SYSTEM_RED : powerCue.charging || powerCue.percent >= 100 ? SYSTEM_GREEN : "#fff";
        return (
          <>
            {wingBox(
              "left",
              wings.left,
              <span className="text-[13px] font-semibold whitespace-nowrap" style={{ ...SF, color: powerCue.low ? SYSTEM_RED : "#fff" }}>
                {powerCue.title}
              </span>,
            )}
            {wingBox(
              "right",
              wings.right,
              <span className="flex items-center gap-[5px]">
                <span className="relative flex items-center">
                  <span className="relative block h-[14px] w-[26px] rounded-[4px]" style={{ boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.55)" }}>
                    <span
                      className="absolute top-[2px] left-[2px] h-[10px] rounded-[2px]"
                      style={{ width: 22 * Math.min(1, powerCue.percent / 100), background: tint }}
                    />
                    {powerCue.charging && (
                      <span className="absolute inset-0 flex items-center justify-center text-white" style={{ filter: "drop-shadow(0 0 1px rgba(0,0,0,0.6))" }}>
                        <BoltGlyph size={10} />
                      </span>
                    )}
                  </span>
                  <span className="ml-[1px] h-[5px] w-[2px] rounded-r-[1px]" style={{ background: "rgba(255,255,255,0.55)" }} />
                </span>
                <span className="text-[13px] font-semibold" style={{ ...SF, ...MONO_DIGITS, color: tint }}>
                  {powerCue.percent}%
                </span>
              </span>,
            )}
          </>
        );
      }
    }
  };

  /* -------------------------------------------------------------- bubbles rendering */

  const bubbleSurface: CSSProperties = isGlass
    ? {
        ...glassSurface(preset),
        backgroundImage: preset === "spotlight" ? PANEL_SMOKE : undefined,
        boxShadow: "0 4px 14px rgba(0,0,0,0.3), inset 0 0 0 0.5px rgba(255,255,255,0.22), inset 0 0.75px 0 rgba(255,255,255,0.3)",
      }
    : { background: "#000" };

  const bubbleGlyph = (card: BubbleCard): ReactNode => {
    if (card.id === "music") {
      return (
        <span style={{ opacity: isPlaying ? 1 : 0.75 }}>
          <TrackCoverArt variant={track.coverVariant} size={22} radius={6} />
        </span>
      );
    }
    if (card.id === "shelf") {
      return (
        <span className="flex flex-col items-center text-white" style={SF}>
          <TrayFullGlyph size={12} />
          <span className="text-[10px] leading-[11px] font-semibold" style={MONO_DIGITS}>
            {shelfItems.length}
          </span>
        </span>
      );
    }
    if (timerPhase === "finished") {
      return (
        <span style={{ color: SYSTEM_RED }}>
          <BellGlyph size={14} />
        </span>
      );
    }
    const left = timerSeconds >= 60 ? Math.ceil(timerSeconds / 60) : timerSeconds;
    return (
      <ProgressRing size={22} stroke={2} fraction={timerDuration ? 1 - timerSeconds / timerDuration : 0} color={SYSTEM_BLUE}>
        <span className="relative text-[9px] font-semibold text-white" style={{ ...SF, ...MONO_DIGITS }}>
          {left}
        </span>
      </ProgressRing>
    );
  };

  const renderDeck = (cards: BubbleCard[], side: "leading" | "trailing") => {
    const visible = cards.slice(0, ISLAND_LAYOUT.bubbleDeckVisible);
    const dir = side === "trailing" ? 1 : -1;
    const size = ISLAND_LAYOUT.bubbleSize;
    return (
      <AnimatePresence initial={false}>
        {visible.map((card, rank) => {
          const scale = Math.pow(ISLAND_LAYOUT.bubbleDeckScale, rank);
          const lifting = liftingId === card.id;
          const x = dir * (rank * ISLAND_LAYOUT.bubbleDeckStep + (lifting ? size * 0.8 : 0));
          // DeckPeek: a back card shows only the slice that peeks past the card in front of it.
          const clip = rank === 0 || lifting ? 0 : size - ISLAND_LAYOUT.bubbleDeckStep / scale;
          const clipPath = side === "trailing" ? `inset(0px 0px 0px ${clip}px)` : `inset(0px ${clip}px 0px 0px)`;
          return (
            <motion.button
              key={card.id}
              type="button"
              aria-label={card.label}
              title={card.label}
              initial={{ opacity: 0, scale: 0.4, x: -dir * 28, clipPath }}
              animate={{ opacity: 1, scale, x, clipPath }}
              exit={{ opacity: 0, scale: 0.4, x: -dir * 28 }}
              transition={lifting ? DECK_LIFT : rank === 0 && !liftingId ? BUBBLE_TRANSITION : DECK_SETTLE}
              onClick={(e) => {
                e.stopPropagation();
                onUserInteract?.();
                if (rank === 0) switchOpenPanel(card.panelId);
                else bringToFront(cards, card.id);
              }}
              className="pointer-events-auto absolute top-0 left-0 flex cursor-default items-center justify-center overflow-hidden border-0 p-0 focus:outline-none"
              style={{
                width: size,
                height: size,
                borderRadius: ISLAND_LAYOUT.bubbleRadius,
                zIndex: lifting ? 20 : 10 - rank,
                transformOrigin: side === "trailing" ? "right center" : "left center",
                ...bubbleSurface,
              }}
            >
              {bubbleGlyph(card)}
              {rank > 0 && (
                <span
                  className="pointer-events-none absolute inset-0"
                  style={{ background: `rgba(0,0,0,${Math.min(0.5, 0.25 * rank)})` }}
                />
              )}
            </motion.button>
          );
        })}
      </AnimatePresence>
    );
  };

  /* -------------------------------------------------------------- render */

  const smoke = preset === "spotlight";
  const exitingPanelZ = (id: PanelId) => PANEL_Z[id];

  return (
    <IslandStyleContext.Provider value={{ isGlass }}>
      <div
        onPointerDown={() => onUserInteract?.()}
        onClick={(e) => {
          if (e.target === e.currentTarget && isOpen && !pinOpen) closeIsland();
        }}
        className="relative flex h-full w-full flex-col items-center overflow-hidden select-none"
      >
        <div ref={leftBubbleRef} className="pointer-events-none absolute top-0 left-1/2 z-30" style={{ willChange: "transform" }}>
          {renderDeck(leadingBubbles, "leading")}
        </div>
        <div
          ref={rightBubbleRef}
          onWheel={(e) => {
            if (trailingBubbles.length < 2) return;
            e.stopPropagation();
            shuffleDeck(trailingBubbles);
          }}
          className="pointer-events-none absolute top-0 left-1/2 z-30"
          style={{ willChange: "transform" }}
        >
          {renderDeck(trailingBubbles, "trailing")}
        </div>

        {/* The Island */}
        <div
          ref={islandOuterRef}
          onMouseEnter={handleIslandEnter}
          onMouseLeave={handleIslandLeave}
          onWheel={handleIslandWheel}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className="relative z-40"
          style={{ transformOrigin: "top center", willChange: "transform, width, height" }}
        >
          <div
            ref={bodyRef}
            className="pointer-events-none absolute inset-0"
            style={{ ...glassSurface(preset), transition: "background-color 400ms ease" }}
          >
            {smoke && <div className="absolute inset-0" style={{ backgroundImage: SPOTLIGHT_GRADIENT }} />}
          </div>
          {isGlass && (
            <svg ref={rimSvgRef} className="pointer-events-none absolute top-0 left-0 overflow-visible" aria-hidden="true">
              <path ref={rimPathRef} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />
            </svg>
          )}

          <div ref={contentRef} className="absolute top-0 overflow-hidden text-white" style={SF}>
            {/* The resting strip: the focal activity or a system cue, on either side of the camera housing. */}
            <div className="absolute inset-x-0 top-0 h-[32px] cursor-default" onClick={(e) => (e.stopPropagation(), handleStripClick())}>
              <AnimatePresence>
                {stripKind && (
                  <motion.div
                    key={stripKind}
                    className="absolute inset-0"
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0, transition: STRIP_IN }}
                    exit={{ opacity: 0, y: 5, transition: STRIP_OUT }}
                  >
                    {renderStrip(stripKind)}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Activity detail rows under the strip */}
            <AnimatePresence>
              {showsAgentDetail && !isOpen && (
                <motion.div
                  key="agent-detail"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleStripClick();
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.2, delay: 0.18, ease: "easeInOut" } }}
                  exit={{ opacity: 0, transition: STRIP_OUT }}
                  className="absolute inset-x-0 flex h-[26px] items-center justify-center gap-2 px-3"
                  style={{ top: NOTCH_H }}
                >
                  <AgentStatusText session={activeAgent} />
                  <span className="text-[12px] font-medium" style={{ ...MONO_DIGITS, color: "rgba(255,255,255,0.75)" }}>
                    {agentElapsedLabel(activeAgent.elapsedSec)}
                  </span>
                </motion.div>
              )}
              {stripKind === "hud" && hudCue && (
                <motion.div
                  key="hud-detail"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.2, delay: 0.18, ease: "easeInOut" } }}
                  exit={{ opacity: 0, transition: STRIP_OUT }}
                  className="absolute inset-x-0 flex h-[30px] items-center gap-2 px-[18px] pb-[6px]"
                  style={{ top: NOTCH_H }}
                  onPointerDown={() => {
                    if (hudTimerRef.current) window.clearTimeout(hudTimerRef.current);
                  }}
                  onPointerUp={() => {
                    hudTimerRef.current = window.setTimeout(() => setHudCue(null), 2000);
                  }}
                >
                  <NativeSlider
                    size="mini"
                    label={hudCue.kind === "volume" ? "Volume" : hudCue.kind === "brightness" ? "Display brightness" : "Keyboard brightness"}
                    value={hudCue.value}
                    onChange={(v) => {
                      setHudCue({ ...hudCue, value: v, muted: false });
                      if (hudCue.kind === "volume") setSystemVolume(v);
                      else if (hudCue.kind === "brightness") setBrightness(v);
                    }}
                  />
                  {hudCue.kind === "volume" && (
                    <button
                      type="button"
                      aria-label="App volume"
                      title="App volume"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSoundOpen(true);
                        setMusicLayout("compact");
                        setShowsLyrics(false);
                        switchOpenPanel("music");
                      }}
                      className="flex h-[22px] w-[22px] shrink-0 cursor-default items-center justify-center border-0 bg-transparent p-0"
                      style={{ color: "rgba(255,255,255,0.7)" }}
                    >
                      <ChevronGlyph dir="down" size={11} />
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* A connected-device cue replaces the strip: an empty notch row, then the device. */}
            <AnimatePresence>
              {deviceCue && !powerCue && !isOpen && (
                <motion.div
                  key={`device-${deviceCue.occurrence}`}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, transition: { duration: 0.2, delay: 0.18, ease: "easeInOut" } }}
                  exit={{ opacity: 0, transition: STRIP_OUT }}
                  className="absolute inset-x-0"
                  style={{ top: NOTCH_H }}
                  onClick={(e) => {
                    e.stopPropagation();
                    setDeviceCue(null);
                    switchOpenPanel("devices");
                  }}
                >
                  <DeviceCueView cue={deviceCue} />
                </motion.div>
              )}
            </AnimatePresence>

            {/* Open: an empty header band the height of the notch, then the panel. */}
            <AnimatePresence>
              {isOpen && openPanel && (
                <motion.div
                  key={openPanel}
                  className="absolute left-1/2"
                  style={{
                    top: NOTCH_H,
                    width: panelContentSize(openPanel).width,
                    height: panelContentSize(openPanel).height,
                    marginLeft: -panelContentSize(openPanel).width / 2,
                    zIndex: exitingPanelZ(openPanel),
                  }}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1, filter: "blur(0px)", transition: PANEL_ENTER }}
                  exit={{ opacity: 0, filter: "blur(4px)", transition: PANEL_EXIT }}
                >
                  {renderPanelContent(openPanel)}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Lyrics Drop: the lyrics in their own glass, 34 pt below the notch. */}
        <AnimatePresence>
          {detachedLyrics && (
            <motion.div
              key="lyrics-drop"
              initial={{ opacity: 0, y: -24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 300, damping: 26 }}
              className="absolute z-30"
              style={{ top: NOTCH_H + 34 }}
            >
              <div
                onPointerEnter={() => setLyricsHover(true)}
                onPointerLeave={() => setLyricsHover(false)}
                className="relative overflow-hidden"
                style={{
                  width: MUSIC_METRICS.lyrics.width - 40,
                  height: 160 + 8,
                  borderRadius: 24,
                  transform: `translate3d(${lyricsPos.x}px, ${lyricsPos.y}px, 0) scale(${nearDockZone ? 0.94 : 1})`,
                  transition: isDraggingLyrics ? "none" : "transform 460ms cubic-bezier(0.3, 1.25, 0.5, 1)",
                  ...glassSurface(preset),
                  boxShadow: isGlass ? "inset 0 0 0 1px rgba(255,255,255,0.22), 0 10px 30px rgba(0,0,0,0.3)" : undefined,
                }}
              >
                {smoke && <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: DROP_GRADIENT }} />}
                <div className="relative pt-2 text-white">
                  <LyricsScrollerView track={track} elapsed={elapsed} onSeek={() => {}} canSeek={false} />
                </div>
                {/* The grip: drag here to move the drop; let go near the notch to put it back. */}
                <div
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    e.currentTarget.setPointerCapture(e.pointerId);
                    setIsDraggingLyrics(true);
                    lyricsDragOrigin.current = { px: e.clientX, py: e.clientY, ox: lyricsPos.x, oy: lyricsPos.y };
                  }}
                  onPointerMove={(e) => {
                    if (!isDraggingLyrics || !lyricsDragOrigin.current) return;
                    const nx = lyricsDragOrigin.current.ox + (e.clientX - lyricsDragOrigin.current.px);
                    const ny = lyricsDragOrigin.current.oy + (e.clientY - lyricsDragOrigin.current.py);
                    setLyricsPos({ x: nx, y: ny });
                    setNearDockZone(Math.abs(nx) < 95 && ny < -18);
                  }}
                  onPointerUp={() => {
                    if (!isDraggingLyrics) return;
                    setIsDraggingLyrics(false);
                    lyricsDragOrigin.current = null;
                    if (nearDockZone) {
                      setNearDockZone(false);
                      setDetachedLyrics(false);
                      setLyricsPos({ x: 0, y: 0 });
                      setShowsLyrics(true);
                      switchOpenPanel("music");
                    }
                  }}
                  className="absolute top-0 left-1/2 flex h-[24px] w-[72px] -translate-x-1/2 cursor-grab items-center justify-center active:cursor-grabbing"
                >
                  <span
                    className="h-[3px] w-[26px] rounded-full"
                    style={{ background: `rgba(255,255,255,${lyricsHover ? 0.36 : 0.22})` }}
                  />
                </div>
                <div
                  className="absolute top-2 right-2 flex gap-[6px]"
                  style={{ opacity: lyricsHover ? 1 : 0, transition: "opacity 200ms ease", pointerEvents: lyricsHover ? "auto" : "none" }}
                >
                  {[
                    {
                      label: "Return to Notch",
                      icon: <PipGlyph enter size={12} />,
                      act: () => {
                        setDetachedLyrics(false);
                        setShowsLyrics(true);
                        switchOpenPanel("music");
                      },
                    },
                    { label: "Close Lyrics", icon: <XmarkGlyph size={9} />, act: () => setDetachedLyrics(false) },
                  ].map((b) => (
                    <button
                      key={b.label}
                      type="button"
                      aria-label={b.label}
                      title={b.label}
                      onClick={(e) => {
                        e.stopPropagation();
                        b.act();
                      }}
                      className="flex h-[22px] w-[22px] cursor-default items-center justify-center rounded-full border-0 p-0"
                      style={{ background: "rgba(0,0,0,0.45)", color: "rgba(255,255,255,0.85)" }}
                    >
                      {b.icon}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </IslandStyleContext.Provider>
  );
}

/* ------------------------------------------------------------------ pieces */

/** The agent row's status: the activity word with a sweeping shimmer while working, else the status colour. */
function AgentStatusText({ session }: { session: DemoAgentSession }) {
  const text = agentStatusText(session);
  const working = session.kind === "working";
  const period = session.status === "Editing" ? 3.2 : session.status === "Reading" ? 4 : session.status === "Running" ? 3.8 : 5.2;
  return (
    <span
      className="truncate text-[12px] font-semibold"
      style={
        working
          ? {
              backgroundImage:
                "linear-gradient(110deg, rgba(255,255,255,0.78) 35%, #fff 50%, rgba(255,255,255,0.78) 65%)",
              backgroundSize: "250% 100%",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              animation: `bloomShimmer ${period}s ease-in-out infinite`,
            }
          : { color: agentStatusColor(session) }
      }
    >
      {text}
    </span>
  );
}

/** DeviceCueView: the animated artwork, the name and status, and battery rings while connected. */
function DeviceCueView({ cue }: { cue: DeviceCueState }) {
  const hasBattery = cue.connected;
  const ring = (value: number, label?: string, charging = false) => (
    <span key={label ?? "overall"} className="flex flex-col items-center gap-[2px]">
      <ProgressRing size={28} stroke={2.6} fraction={value / 100} color={value <= 20 && !charging ? SYSTEM_RED : SYSTEM_GREEN} track="rgba(255,255,255,0.14)">
        <span className="relative text-[9.5px] font-semibold text-white" style={MONO_DIGITS}>
          {value}
        </span>
      </ProgressRing>
      {label && (
        <span className="text-[9px] leading-none font-semibold" style={{ color: SECONDARY }}>
          {label}
        </span>
      )}
    </span>
  );
  const b = cue.device.secondaryBattery;
  return (
    <div
      className="flex items-center justify-center px-[14px]"
      style={{ height: 60 + (hasBattery ? 16 : 8), gap: hasBattery ? 12 : 16 }}
    >
      <img
        key={cue.occurrence}
        src={`${cue.connected ? cue.device.playAnim : cue.device.leaveAnim}?o=${cue.occurrence}`}
        alt=""
        className="h-[60px] w-[60px] shrink-0 object-contain"
      />
      <span className="flex min-w-0 flex-col gap-[2px]">
        <span className="truncate text-[13.5px] font-semibold">{cue.device.name}</span>
        <span className="truncate text-[12px]" style={{ color: SECONDARY }}>
          {deviceCueStatus(cue)}
        </span>
      </span>
      {hasBattery && (
        <span className="flex shrink-0 items-start gap-[7px]">
          {b ? [ring(b.left, "L"), ring(b.right, "R"), ring(b.casePct, "Case")] : ring(cue.device.battery)}
        </span>
      )}
    </div>
  );
}
