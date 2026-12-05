/**
 * The Island's open panels, ported from bloom-mac (Sources/BloomIsland): Music (Compact, Classic, Lyrics) and its
 * sound dropdown, the Agent request panel, Shelf, Calendar & Timer, Clipboard History, System Stats and Connected
 * Devices. Sizes, fonts and colours follow the Swift views; the panel sizes live in `PANEL_SIZES`.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlignLeft,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Check,
  Copy,
  Cpu,
  Headphones,
  FileText,
  HardDrive,
  Keyboard,
  Laptop,
  MemoryStick,
  Monitor,
  Pin,
  PinOff,
  Share,
  Trash2,
  RotateCcw,
  Plus,
} from "lucide-react";
import {
  DEMO_CALENDAR_EVENTS,
  type DemoAgentSession,
  type DemoClipboardItem,
  type DemoDevice,
  type DemoShelfItem,
  type DemoSoundApp,
  type DemoTrack,
} from "../../data/bloomDemoData";
import { VisualizerBars } from "./VisualizerBars";
import { keynoteAudio } from "../../lib/keynoteAudio";
import {
  AirplayAudioGlyph,
  ChevronGlyph,
  GlassButton,
  NativeSegments,
  NativeSlider,
  PauseGlyph,
  PipGlyph,
  PlayGlyph,
  QuoteBubbleGlyph,
  SkipArrows,
  SpeakerGlyph,
  XmarkGlyph,
} from "./IslandPrimitives";
import {
  MONO_DIGITS,
  SECONDARY,
  SF,
  SYSTEM_BLUE,
  SYSTEM_GREEN,
  SYSTEM_RED,
  SYSTEM_YELLOW,
  glassControlClass,
  useSecondaryText,
} from "../../lib/islandTokens";
import { MUSIC_METRICS, SHELF_METRICS, agentElapsedLabel, calendarGrid, devicesBySection } from "../../lib/islandPanelMetrics";

const tap = () => keynoteAudio.playTap(96, 0.14);

/* ================================================================== shared pieces */

const COVER_STYLES: Record<DemoTrack["coverVariant"], string> = {
  glass:
    "radial-gradient(circle at 28% 24%, rgba(125,211,252,0.95), rgba(37,99,235,0.48) 46%, rgba(15,23,42,0.96) 100%)",
  amber:
    "radial-gradient(circle at 70% 28%, rgba(253,186,116,0.95), rgba(217,119,6,0.55) 48%, rgba(28,15,8,0.96) 100%)",
  violet:
    "radial-gradient(circle at 35% 30%, rgba(216,180,254,0.95), rgba(124,58,237,0.55) 46%, rgba(15,10,36,0.96) 100%)",
};

/** Demo album artwork (original gradient art, not a real cover). */
export function TrackCoverArt({
  variant,
  size,
  radius,
  bordered = false,
}: {
  variant: DemoTrack["coverVariant"];
  size: number;
  radius: number;
  bordered?: boolean;
}) {
  return (
    <div
      className="relative shrink-0 overflow-hidden select-none"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: COVER_STYLES[variant],
        boxShadow: bordered ? "inset 0 0 0 0.5px rgba(255,255,255,0.14)" : undefined,
      }}
    >
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(145deg, rgba(255,255,255,0.22) 0%, transparent 45%, rgba(0,0,0,0.34) 100%)" }}
      />
      <svg viewBox="0 0 64 64" className="pointer-events-none absolute inset-0 h-full w-full opacity-55" aria-hidden="true">
        <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(255,255,255,0.24)" strokeWidth="1" />
        <circle cx="32" cy="32" r="12" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="1" />
        <circle cx="32" cy="32" r="3.5" fill="rgba(255,255,255,0.85)" />
      </svg>
    </div>
  );
}

/** Small stand-ins for the source apps' icons (the Swift views show the real app icon). */
export function AppIcon({ name, size }: { name: string; size: number }) {
  const r = size * 0.225;
  const base: CSSProperties = { width: size, height: size, borderRadius: r, flexShrink: 0 };
  if (name === "Spotify") {
    return (
      <span className="inline-flex items-center justify-center" style={{ ...base, background: "#1ed760" }}>
        <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" aria-hidden="true">
          <g fill="none" stroke="#000" strokeWidth={2.4} strokeLinecap="round">
            <path d="M5 9c4.5-1.5 9.5-1 14 1.5" />
            <path d="M6 13c3.8-1.1 7.8-.7 11.3 1.2" />
            <path d="M7 16.8c3-.8 6-.5 8.6.9" />
          </g>
        </svg>
      </span>
    );
  }
  if (name === "Safari") {
    return (
      <span className="inline-flex items-center justify-center" style={{ ...base, background: "#fff" }}>
        <svg width={size * 0.86} height={size * 0.86} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="11" fill="#1a8cff" />
          <path d="M16.6 7.4 13.4 13.4 7.4 16.6 10.6 10.6z" fill="#fff" />
          <path d="M16.6 7.4 13.4 13.4 10.6 10.6z" fill="#ff3b30" />
        </svg>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center"
      style={{ ...base, background: "linear-gradient(180deg, #ff5e7a 0%, #fa233b 100%)" }}
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 24 24" aria-hidden="true">
        <path d="M18.5 2.6 9 4.6c-.6.1-1 .6-1 1.2v10a3.2 3.2 0 1 0 2 3V9.4l7.5-1.6v6.3a3.2 3.2 0 1 0 2 3V3.6c0-.65-.5-1.1-1-1z" fill="#fff" />
      </svg>
    </span>
  );
}

/**
 * `ControlButton` (MusicViews): iPhone Now Playing. The glyph shrinks to 0.82 under the pointer with a grey disc
 * (box + 6 for side buttons, + 10 otherwise) and springs back on release; side buttons rest at 0.6, 0.85 on hover;
 * main buttons show a faint disc on hover. No hover growth.
 */
export function ControlButton({
  box,
  side = false,
  label,
  onClick,
  hoverContent,
  children,
  height,
  disabled = false,
}: {
  box: number;
  side?: boolean;
  label: string;
  onClick: () => void;
  hoverContent?: ReactNode;
  children: ReactNode;
  height?: number;
  disabled?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  const [hovering, setHovering] = useState(false);
  const disc = box + (side ? 6 : 10);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => {
        setHovering(false);
        setPressed(false);
      }}
      aria-label={label}
      title={label}
      className="relative inline-flex shrink-0 cursor-default items-center justify-center rounded-full border-0 bg-transparent p-0 text-white focus:outline-none"
      style={{ width: box, height: height ?? box }}
    >
      <span
        className="pointer-events-none absolute rounded-full"
        style={{
          width: disc,
          height: disc,
          background: pressed
            ? "rgba(255,255,255,0.16)"
            : !side && hovering
              ? "rgba(255,255,255,0.07)"
              : "rgba(255,255,255,0)",
          transform: `scale(${pressed ? 1 : 0.9})`,
          transition: pressed ? "all 80ms ease-out" : "all 380ms cubic-bezier(0.3, 1.55, 0.5, 1)",
        }}
      />
      <span
        className="relative inline-flex items-center justify-center"
        style={{
          opacity: disabled ? 0.3 : side ? (hovering ? 0.85 : 0.6) : 1,
          transform: `scale(${pressed ? 0.82 : 1})`,
          transition: pressed
            ? "transform 80ms ease-out, opacity 150ms ease-out"
            : "transform 380ms cubic-bezier(0.3, 1.55, 0.5, 1), opacity 150ms ease-out",
        }}
      >
        {hovering && hoverContent ? hoverContent : children}
      </span>
    </button>
  );
}

function musicTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

/**
 * `PlayerArtwork`: click switches Compact/Classic. A skip flips the cover (0.3 s per half, easeInOut); Classic
 * adds a 1-pt frame and grows to 1.05 on hover, 0.95 while pressed.
 */
function PlayerArtwork({
  track,
  skipDirection,
  side,
  radius,
  classic = false,
  onClick,
  label,
}: {
  track: DemoTrack;
  skipDirection: 1 | -1;
  side: number;
  radius: number;
  classic?: boolean;
  onClick: () => void;
  label: string;
}) {
  const [shown, setShown] = useState(track);
  const [angle, setAngle] = useState(0);
  const [animate, setAnimate] = useState(false);
  const [hovering, setHovering] = useState(false);
  const [pressed, setPressed] = useState(false);
  const prevId = useRef(track.id);

  useEffect(() => {
    if (track.id === prevId.current) return;
    prevId.current = track.id;
    const out = skipDirection === 1 ? -90 : 90;
    setAnimate(true);
    setAngle(out);
    const t1 = window.setTimeout(() => {
      setAnimate(false);
      setShown(track);
      setAngle(-out);
      window.requestAnimationFrame(() =>
        window.requestAnimationFrame(() => {
          setAnimate(true);
          setAngle(0);
        }),
      );
    }, 300);
    return () => window.clearTimeout(t1);
  }, [track, skipDirection]);

  const scale = classic ? (pressed ? 0.95 : hovering ? 1.05 : 1) : 1;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => {
        setHovering(false);
        setPressed(false);
      }}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      title={label}
      aria-label={label}
      className="relative shrink-0 cursor-default border-0 bg-transparent focus:outline-none"
      style={{
        padding: classic ? 1 : 0,
        borderRadius: radius + (classic ? 1 : 0),
        boxShadow: classic ? "inset 0 0 0 0.5px rgba(255,255,255,0.1)" : undefined,
        perspective: side < 80 ? 300 : 400,
        transform: `scale(${scale})`,
        transition: "transform 300ms cubic-bezier(0.3, 1.4, 0.5, 1)",
      }}
    >
      <div
        style={{
          transform: `rotateY(${angle}deg)`,
          transition: animate ? "transform 300ms ease-in-out" : "none",
        }}
      >
        <TrackCoverArt variant={shown.coverVariant} size={side} radius={radius} />
      </div>
    </button>
  );
}

/** Title and artist (with the source app's 12-pt icon); a skip slides them out 16 pt and the next in. */
function TrackText({
  track,
  direction,
  titleSize,
  bold,
  showSource = true,
}: {
  track: DemoTrack;
  direction: 1 | -1;
  titleSize: number;
  bold: boolean;
  /** The Lock Screen card passes no source, so no app icon. */
  showSource?: boolean;
}) {
  const sec = useSecondaryText();
  return (
    <div className="relative min-w-0 flex-1 overflow-hidden" style={{ height: Math.ceil((titleSize + (bold ? 13 : 12)) * 1.25 + 2) }}>
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={track.id}
          custom={direction}
          variants={{
            enter: (d: number) => ({ x: 16 * d, opacity: 0 }),
            center: { x: 0, opacity: 1, transition: { duration: 0.2, delay: 0.1, ease: "easeOut" } },
            exit: (d: number) => ({ x: -16 * d, opacity: 0, transition: { duration: 0.14, ease: "easeIn" } }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          className="absolute inset-x-0 top-0 flex flex-col gap-[2px]"
          style={SF}
        >
          <span
            className="truncate leading-tight text-white"
            style={{ fontSize: titleSize, fontWeight: bold ? 700 : 600, letterSpacing: -0.15 }}
          >
            {track.title}
          </span>
          <span className="flex min-w-0 items-center gap-1">
            {showSource && <AppIcon name={track.sourceName} size={12} />}
            <span className="truncate leading-tight" style={{ fontSize: bold ? 13 : 12, ...sec(0.6) }}>
              {track.artist}
            </span>
          </span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** The visualizer, which turns into the audio-output picker under the pointer (25 wide). */
function VisualizerOutput({ isPlaying, height, outputDevice }: { isPlaying: boolean; height: number; outputDevice: string }) {
  const [hovering, setHovering] = useState(false);
  return (
    <div
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      className="relative shrink-0"
      style={{ width: 25, height }}
      title={`Audio output: ${outputDevice}`}
    >
      <span
        className="absolute inset-0 flex items-center justify-center"
        style={{ opacity: hovering ? 0 : 1, transition: "opacity 200ms ease-in-out" }}
      >
        <VisualizerBars isPlaying={isPlaying} height={height} />
      </span>
      <span
        className="absolute inset-0 flex items-center justify-center"
        style={{ opacity: hovering ? 1 : 0, transition: "opacity 200ms ease-in-out" }}
      >
        <ControlButton box={25} height={height} side label="Audio output" onClick={tap}>
          <AirplayAudioGlyph size={15} />
        </ControlButton>
      </span>
    </div>
  );
}

function VolumeDropdownButton({
  open,
  level,
  glyph,
  box,
  onClick,
}: {
  open: boolean;
  level: number;
  glyph: number;
  box: number;
  onClick: () => void;
}) {
  const waves = level <= 0 ? 0 : level < 0.34 ? 1 : level < 0.67 ? 2 : 3;
  return (
    <ControlButton
      box={box}
      side
      label={open ? "Hide sound" : "Volume"}
      onClick={onClick}
      hoverContent={<ChevronGlyph dir={open ? "up" : "down"} size={glyph * 0.9} />}
    >
      <SpeakerGlyph size={glyph * 1.15} waves={waves} muted={level <= 0} />
    </ControlButton>
  );
}

/** iOS-style progress: the Liquid Glass mini slider, elapsed and remaining underneath. */
function ProgressRail({
  elapsed,
  duration,
  onSeek,
  onDragChange,
}: {
  elapsed: number;
  duration: number;
  onSeek: (sec: number) => void;
  onDragChange?: (dragging: boolean) => void;
}) {
  const [draft, setDraft] = useState<number | null>(null);
  const sec = useSecondaryText();
  const frac = draft ?? (duration > 0 ? Math.min(1, elapsed / duration) : 0);
  const shownElapsed = frac * duration;
  return (
    <div className="flex h-[24px] w-full flex-col justify-between">
      <NativeSlider
        size="mini"
        label="Playback position"
        value={frac}
        onChange={(v) => {
          if (draft === null) onDragChange?.(true);
          setDraft(v);
        }}
        onEnded={(v) => {
          setDraft(null);
          onDragChange?.(false);
          onSeek(v * duration);
        }}
      />
      <div
        className="flex items-center justify-between leading-none"
        style={{ ...SF, ...MONO_DIGITS, fontSize: 10.5, fontWeight: 600, ...sec(draft !== null ? 0.9 : 0.55) }}
      >
        <span>{musicTime(shownElapsed)}</span>
        <span>-{musicTime(duration - shownElapsed)}</span>
      </div>
    </div>
  );
}

function TransportControls({
  isPlaying,
  classic,
  spacing,
  prevSkipTrigger,
  nextSkipTrigger,
  onPrev,
  onNext,
  onTogglePlay,
}: {
  isPlaying: boolean;
  classic: boolean;
  spacing: number;
  prevSkipTrigger: number;
  nextSkipTrigger: number;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
}) {
  const skipGlyph = classic ? 20 : 24;
  const skipBox = classic ? 48 : 44;
  const playGlyph = classic ? 26 : 32;
  return (
    <div className="flex items-center justify-center" style={{ gap: spacing }}>
      <ControlButton box={skipBox} label="Previous track" onClick={onPrev}>
        <SkipArrows direction={-1} trigger={prevSkipTrigger} glyph={skipGlyph} />
      </ControlButton>
      <ControlButton box={44} label={isPlaying ? "Pause" : "Play"} onClick={onTogglePlay}>
        {isPlaying ? <PauseGlyph size={playGlyph * 0.9} /> : <PlayGlyph size={playGlyph * 0.9} />}
      </ControlButton>
      <ControlButton box={skipBox} label="Next track" onClick={onNext}>
        <SkipArrows direction={1} trigger={nextSkipTrigger} glyph={skipGlyph} />
      </ControlButton>
    </div>
  );
}

/* ================================================================== sound dropdown */

const MAC_OUTPUTS = ["MacBook Pro Speakers", "AirPods Pro", "Studio Display"];

/**
 * `SoundDropdown`: 30-pt rows (the Mac's level, then each playing app), each a glyph, a mini Liquid Glass
 * slider and an output button that opens the device list (24-pt rows) in place.
 */
function SoundDropdownView({
  showsMac,
  systemVolume,
  onSystemVolumeChange,
  apps,
  outputIdx,
  onSelectOutput,
  onAppVolumeChange,
  onAppMuteToggle,
  openOutput,
  setOpenOutput,
}: {
  showsMac: boolean;
  systemVolume: number;
  onSystemVolumeChange: (v: number) => void;
  apps: DemoSoundApp[];
  outputIdx: number;
  onSelectOutput: (idx: number) => void;
  onAppVolumeChange: (id: string, v: number) => void;
  onAppMuteToggle: (id: string) => void;
  openOutput: string | null;
  setOpenOutput: (key: string | null) => void;
}) {
  const outputButton = (key: string, custom: boolean, label: string) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={(e) => {
        e.stopPropagation();
        setOpenOutput(openOutput === key ? null : key);
      }}
      className="flex h-[22px] w-[22px] shrink-0 cursor-default items-center justify-center border-0 bg-transparent p-0 focus:outline-none"
      style={{ color: custom ? SYSTEM_BLUE : "rgba(255,255,255,0.7)" }}
    >
      {openOutput === key ? <ChevronGlyph dir="up" size={11} /> : <SpeakerGlyph size={12} waves={2} />}
    </button>
  );

  const deviceRow = (name: string, checked: boolean, onPick: () => void, icon: ReactNode) => (
    <button
      key={name}
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onPick();
        setOpenOutput(null);
      }}
      className="flex h-[24px] w-full cursor-default items-center gap-2 border-0 bg-transparent p-0 pl-[28px] text-left focus:outline-none"
      style={{ ...SF, color: checked ? "#fff" : "rgba(255,255,255,0.75)" }}
    >
      <span className="flex w-[12px] justify-center" style={{ opacity: checked ? 1 : 0 }}>
        <Check size={9} strokeWidth={3.5} />
      </span>
      <span className="flex w-[14px] justify-center">{icon}</span>
      <span className="truncate text-[11.5px]">{name}</span>
    </button>
  );

  return (
    <div className="flex w-full flex-col py-[4px] text-white">
      {showsMac && (
        <>
          <div className="flex h-[30px] items-center gap-[10px]">
            <span className="flex w-[18px] justify-center" style={{ color: "rgba(255,255,255,0.6)" }}>
              <SpeakerGlyph size={13} waves={2} />
            </span>
            <NativeSlider size="mini" label="Mac volume" value={systemVolume} onChange={onSystemVolumeChange} />
            {outputButton("mac", false, "Audio output")}
          </div>
          {openOutput === "mac" &&
            MAC_OUTPUTS.map((name, idx) =>
              deviceRow(name, idx === outputIdx, () => onSelectOutput(idx), <Laptop size={10} strokeWidth={2} />),
            )}
        </>
      )}
      {apps.map((app) => (
        <div key={app.id}>
          <div className="flex h-[30px] items-center gap-[10px]">
            <button
              type="button"
              title={app.name}
              aria-label={app.muted ? `Unmute ${app.name}` : `Mute ${app.name}`}
              onClick={(e) => {
                e.stopPropagation();
                onAppMuteToggle(app.id);
              }}
              className="relative flex w-[18px] shrink-0 cursor-default justify-center border-0 bg-transparent p-0 focus:outline-none"
            >
              <span style={{ opacity: app.muted ? 0.4 : 1 }}>
                <AppIcon name={app.name} size={18} />
              </span>
              {app.muted && (
                <span className="absolute -right-[3px] -bottom-[3px] flex h-[11px] w-[11px] items-center justify-center rounded-full bg-black text-white">
                  <SpeakerGlyph size={8} waves={0} muted />
                </span>
              )}
            </button>
            <NativeSlider
              size="mini"
              label={`${app.name} volume`}
              value={app.muted ? 0 : app.volume}
              onChange={(v) => onAppVolumeChange(app.id, v)}
            />
            {outputButton(app.id, app.output !== "System Output", `${app.name} output`)}
          </div>
          {openOutput === app.id &&
            ["System Output", ...MAC_OUTPUTS].map((name) =>
              deviceRow(name, name === app.output, tap, <Laptop size={10} strokeWidth={2} />),
            )}
        </div>
      ))}
    </div>
  );
}

/* ================================================================== lyrics */

/**
 * `LyricsScroller`: 18-pt bold lines, 10 apart, 16-pt insets; the sung line white at the top third (0.34) and the
 * rest dimmed (0.42) and blurred by distance. Scrolling clears the blur and pauses the follow for a moment.
 */
export function LyricsScrollerView({
  track,
  elapsed,
  onSeek,
  height = 160,
  canSeek = true,
}: {
  track: DemoTrack;
  elapsed: number;
  onSeek: (sec: number) => void;
  height?: number;
  canSeek?: boolean;
}) {
  const [browsing, setBrowsing] = useState(false);
  const browseTimer = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const placed = useRef(false);

  let active = -1;
  for (let i = 0; i < track.lyrics.length; i++) if (elapsed >= track.lyrics[i].time) active = i;

  useEffect(() => {
    if (browsing) return;
    const container = scrollRef.current;
    const el = container?.querySelector<HTMLElement>(`[data-lyric-idx="${Math.max(0, active)}"]`);
    if (!container || !el) return;
    const top = Math.max(0, el.offsetTop - container.clientHeight * 0.34);
    container.scrollTo({ top, behavior: placed.current ? "smooth" : "auto" });
    placed.current = true;
  }, [active, browsing, track.id]);

  useEffect(
    () => () => {
      if (browseTimer.current) window.clearTimeout(browseTimer.current);
    },
    [],
  );

  return (
    <div
      ref={scrollRef}
      onWheel={(e) => {
        e.stopPropagation();
        setBrowsing(true);
        if (browseTimer.current) window.clearTimeout(browseTimer.current);
        browseTimer.current = window.setTimeout(() => setBrowsing(false), 2500);
      }}
      className="no-scrollbar w-full overflow-y-auto"
      style={{
        height,
        maskImage: "linear-gradient(to bottom, transparent 0%, black 16%, black 80%, transparent 100%)",
        WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 16%, black 80%, transparent 100%)",
      }}
    >
      <div className="flex flex-col items-stretch gap-[10px] px-4 pt-2" style={SF}>
        {track.lyrics.map((line, i) => {
          const sung = i === active;
          const distance = active < 0 ? i + 1 : Math.abs(i - active);
          return (
            <button
              key={`${track.id}-${line.time}`}
              data-lyric-idx={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (!canSeek) return;
                setBrowsing(false);
                onSeek(line.time);
              }}
              className="origin-left cursor-default border-0 bg-transparent p-0 text-left focus:outline-none"
              style={{
                fontSize: 18,
                lineHeight: 1.2,
                fontWeight: 700,
                color: `rgba(255,255,255,${sung ? 1 : browsing ? 0.85 : 0.42})`,
                filter: sung || browsing ? "none" : `blur(${Math.min(distance, 3) * 0.7}px)`,
                transform: `scale(${sung || browsing ? 1 : 0.97})`,
                transition: "color 450ms ease, filter 300ms ease, transform 450ms cubic-bezier(0.25, 0.1, 0.25, 1)",
              }}
            >
              {line.text}
            </button>
          );
        })}
        <p className="pt-[10px] text-[11px]" style={{ color: "rgba(255,255,255,0.4)" }}>
          Lyrics from LRCLIB
        </p>
        <div style={{ height: 80 }} />
      </div>
    </div>
  );
}

/* ================================================================== music panel */

export interface MusicPanelProps {
  track: DemoTrack;
  isPlaying: boolean;
  elapsed: number;
  layout: "compact" | "classic";
  showsLyrics: boolean;
  soundOpen: boolean;
  systemVolume: number;
  outputIdx: number;
  soundApps: DemoSoundApp[];
  skipDirection: 1 | -1;
  prevSkipTrigger: number;
  nextSkipTrigger: number;
  openOutput: string | null;
  setOpenOutput: (key: string | null) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onToggleLayout: () => void;
  onToggleLyrics: () => void;
  onDetachLyrics: () => void;
  onToggleSound: () => void;
  onSystemVolumeChange: (v: number) => void;
  onAppVolumeChange: (id: string, v: number) => void;
  onAppMuteToggle: (id: string) => void;
  onSelectOutput: (idx: number) => void;
  onDragHoldChange?: (dragging: boolean) => void;
}

export function MusicPanel1to1(props: MusicPanelProps) {
  const {
    track,
    isPlaying,
    elapsed,
    layout,
    showsLyrics,
    soundOpen,
    systemVolume,
    outputIdx,
    soundApps,
    skipDirection,
    prevSkipTrigger,
    nextSkipTrigger,
    onTogglePlay,
    onPrev,
    onNext,
    onSeek,
    onToggleLayout,
    onToggleLyrics,
    onDetachLyrics,
    onToggleSound,
    onSystemVolumeChange,
  } = props;
  const sec = useSecondaryText();
  const outputDevice = MAC_OUTPUTS[outputIdx];

  const dropdown = (showsMac: boolean) => (
    <SoundDropdownView
      showsMac={showsMac}
      systemVolume={systemVolume}
      onSystemVolumeChange={onSystemVolumeChange}
      apps={soundApps}
      outputIdx={outputIdx}
      onSelectOutput={props.onSelectOutput}
      onAppVolumeChange={props.onAppVolumeChange}
      onAppMuteToggle={props.onAppMuteToggle}
      openOutput={props.openOutput}
      setOpenOutput={props.setOpenOutput}
    />
  );

  if (showsLyrics) {
    return (
      <div className="flex h-full w-full flex-col text-white" style={SF}>
        <div className="flex h-[44px] items-center gap-[10px] px-4 pt-3 pb-[2px]">
          <TrackCoverArt variant={track.coverVariant} size={30} radius={6} />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-[12.5px] font-semibold leading-tight">{track.title}</span>
            <span className="truncate text-[11px] leading-tight" style={sec(0.6)}>
              {track.artist}
            </span>
          </div>
          <ControlButton box={26} side label={isPlaying ? "Pause" : "Play"} onClick={onTogglePlay}>
            {isPlaying ? <PauseGlyph size={13} /> : <PlayGlyph size={13} />}
          </ControlButton>
          <ControlButton box={26} side label="Detach Lyrics" onClick={onDetachLyrics}>
            <PipGlyph enter={false} size={15} />
          </ControlButton>
          <ControlButton box={26} side label="Hide Lyrics" onClick={onToggleLyrics}>
            <QuoteBubbleGlyph filled size={15} />
          </ControlButton>
        </div>
        <LyricsScrollerView track={track} elapsed={elapsed} onSeek={onSeek} />
      </div>
    );
  }

  if (layout === "classic") {
    const column = MUSIC_METRICS.classic.width - 2 * 16 - 112 - 16;
    return (
      <div className="flex h-full w-full flex-col text-white" style={SF}>
        <div className="flex h-[144px] shrink-0 items-center gap-4 px-4">
          <PlayerArtwork
            track={track}
            skipDirection={skipDirection}
            side={110}
            radius={12}
            classic
            onClick={onToggleLayout}
            label="Show compact layout"
          />
          <div className="flex h-[112px] flex-col justify-between" style={{ width: column }}>
            <div className="flex items-start gap-3">
              <TrackText track={track} direction={skipDirection} titleSize={14.5} bold={false} />
              <VisualizerOutput isPlaying={isPlaying} height={18} outputDevice={outputDevice} />
            </div>
            <TransportControls
              isPlaying={isPlaying}
              classic
              spacing={24}
              prevSkipTrigger={prevSkipTrigger}
              nextSkipTrigger={nextSkipTrigger}
              onPrev={onPrev}
              onNext={onNext}
              onTogglePlay={onTogglePlay}
            />
            <div className="flex h-[18px] items-center gap-[10px]">
              <div className="flex h-[12px] min-w-0 flex-1 items-center gap-2">
                <VolumeDropdownButton open={soundOpen} level={systemVolume} glyph={11} box={20} onClick={onToggleSound} />
                <NativeSlider size="small" label="Volume" value={systemVolume} onChange={onSystemVolumeChange} />
              </div>
              <ControlButton box={25} height={18} side label="Lyrics" onClick={onToggleLyrics}>
                <QuoteBubbleGlyph size={15} />
              </ControlButton>
            </div>
          </div>
        </div>
        <AnimatePresence>
          {soundOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="px-4"
            >
              {dropdown(false)}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className="flex h-full w-full flex-col p-4 text-white" style={SF}>
      <div className="flex h-[50px] shrink-0 items-center gap-2">
        <PlayerArtwork
          track={track}
          skipDirection={skipDirection}
          side={50}
          radius={10}
          onClick={onToggleLayout}
          label="Show classic layout"
        />
        <TrackText track={track} direction={skipDirection} titleSize={15} bold />
        <span className="w-1 shrink-0" />
        <VisualizerOutput isPlaying={isPlaying} height={16} outputDevice={outputDevice} />
      </div>
      <div className="mt-[10px] shrink-0">
        <ProgressRail elapsed={elapsed} duration={track.durationSec} onSeek={onSeek} onDragChange={props.onDragHoldChange} />
      </div>
      <div className="mt-[10px] flex h-[44px] shrink-0 items-center justify-between">
        <VolumeDropdownButton open={soundOpen} level={systemVolume} glyph={15} box={30} onClick={onToggleSound} />
        <TransportControls
          isPlaying={isPlaying}
          classic={false}
          spacing={22}
          prevSkipTrigger={prevSkipTrigger}
          nextSkipTrigger={nextSkipTrigger}
          onPrev={onPrev}
          onNext={onNext}
          onTogglePlay={onTogglePlay}
        />
        <ControlButton box={30} side label="Lyrics" onClick={onToggleLyrics}>
          <QuoteBubbleGlyph size={15} />
        </ControlButton>
      </div>
      <AnimatePresence>
        {soundOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
            {dropdown(true)}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


/* ================================================================== lock screen */

/** `LockScreenMusicLayout`: 380 wide (at most the display less 56), 198 tall, radius 24. */
export const LOCK_SCREEN_CARD = { width: 380, height: 198, radius: 24 } as const;

const LOCK_OUTPUTS: { name: string; icon: ReactNode }[] = [
  { name: "MacBook Pro Speakers", icon: <Laptop size={14} strokeWidth={2} /> },
  { name: "AirPods Pro", icon: <Headphones size={14} strokeWidth={2} /> },
  { name: "Studio Display", icon: <Monitor size={14} strokeWidth={2} /> },
];

/**
 * `LockScreenMusicCard` (MusicViews.swift): Bloom's Compact player components, limited to what works while
 * locked. 44-pt artwork (radius 8) and the track text with no source icon; the progress rail; the transport
 * (spacing 18); then the output volume slider and the AirPlay button, which swaps the card for the output list.
 * Clear Liquid Glass tinted 24% black, padding 14, spacing 7.
 */
export function LockScreenMusicCard({
  track,
  isPlaying,
  elapsed,
  skipDirection,
  prevSkipTrigger,
  nextSkipTrigger,
  volume,
  outputIdx,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onVolumeChange,
  onSelectOutput,
}: {
  track: DemoTrack;
  isPlaying: boolean;
  elapsed: number;
  skipDirection: 1 | -1;
  prevSkipTrigger: number;
  nextSkipTrigger: number;
  volume: number;
  outputIdx: number;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (sec: number) => void;
  onVolumeChange: (v: number) => void;
  onSelectOutput: (idx: number) => void;
}) {
  const [showsOutputs, setShowsOutputs] = useState(false);
  return (
    <div
      className="relative overflow-hidden text-white"
      style={{
        ...SF,
        width: "100%",
        height: "100%",
        borderRadius: LOCK_SCREEN_CARD.radius,
        // `.glassEffect(.clear.tint(.black.opacity(0.24)))`
        background: "rgba(0,0,0,0.24)",
        backdropFilter: "blur(3px) saturate(1.6) brightness(1.04)",
        WebkitBackdropFilter: "blur(3px) saturate(1.6) brightness(1.04)",
        boxShadow:
          "inset 0 0.5px 0 rgba(255,255,255,0.38), inset 0 0 0 0.5px rgba(255,255,255,0.2), inset 0 -0.5px 0 rgba(255,255,255,0.1), 0 10px 30px rgba(0,0,0,0.22)",
      }}
      aria-label="Lock Screen Music"
    >
      <AnimatePresence mode="wait" initial={false}>
        {showsOutputs ? (
          <motion.div
            key="outputs"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="flex h-full flex-col gap-[6px] p-[14px]"
          >
            <div className="flex items-center gap-2">
              <ControlButton box={30} side label="Back to controls" onClick={() => setShowsOutputs(false)}>
                <ChevronGlyph dir="left" size={14} />
              </ControlButton>
              <span className="text-[13px] font-semibold">Audio output</span>
            </div>
            <div className="flex flex-col gap-[4px]">
              {LOCK_OUTPUTS.map((o, i) => (
                <button
                  key={o.name}
                  type="button"
                  onClick={() => {
                    tap();
                    onSelectOutput(i);
                    setShowsOutputs(false);
                  }}
                  aria-pressed={i === outputIdx}
                  className="flex cursor-default items-center gap-2 rounded-[8px] border-0 bg-transparent p-2 text-left text-[13px] text-white hover:bg-white/[0.06]"
                >
                  <span className="flex w-[18px] justify-center">{o.icon}</span>
                  <span className="min-w-0 flex-1 truncate">{o.name}</span>
                  {i === outputIdx && <Check size={14} strokeWidth={2.4} />}
                </button>
              ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="player"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="flex h-full flex-col justify-center gap-[7px] p-[14px]"
          >
            <div className="flex h-[44px] items-center gap-[10px]">
              <TrackCoverArt variant={track.coverVariant} size={44} radius={8} />
              <TrackText track={track} direction={skipDirection} titleSize={15} bold showSource={false} />
            </div>
            <ProgressRail elapsed={elapsed} duration={track.durationSec} onSeek={onSeek} />
            <TransportControls
              isPlaying={isPlaying}
              classic={false}
              spacing={18}
              prevSkipTrigger={prevSkipTrigger}
              nextSkipTrigger={nextSkipTrigger}
              onPrev={onPrev}
              onNext={onNext}
              onTogglePlay={onTogglePlay}
            />
            <div className="flex h-[30px] items-center gap-3">
              <div className="flex h-[14px] min-w-0 flex-1 items-center gap-2">
                <span className="flex shrink-0" style={{ color: "rgba(255,255,255,0.5)" }}>
                  <SpeakerGlyph size={11} waves={volume <= 0 ? 0 : 1} muted={volume <= 0} />
                </span>
                <NativeSlider size="mini" label="Volume" value={volume} onChange={onVolumeChange} />
                <span className="flex shrink-0" style={{ color: "rgba(255,255,255,0.5)" }}>
                  <SpeakerGlyph size={12} waves={3} />
                </span>
              </div>
              <ControlButton box={30} side label="Audio output" onClick={() => (tap(), setShowsOutputs(true))}>
                <AirplayAudioGlyph size={15} />
              </ControlButton>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ================================================================== agents */

/** The agent's logo; Claude and Codex turn at 100°/s while working, OpenCode breathes. */
export function AgentLogo({ session, size = 20 }: { session: DemoAgentSession; size?: number }) {
  const working = session.kind === "working";
  return (
    <img
      src={session.logo}
      alt={session.agentName}
      className="shrink-0 object-contain"
      style={{
        width: size,
        height: size,
        animation: working
          ? session.agent === "opencode"
            ? "bloomAgentPulse 3s ease-in-out infinite"
            : "bloomAgentSpin 3.6s linear infinite"
          : undefined,
      }}
    />
  );
}

/**
 * `AgentRequestPanel` (380 × 190, 14-pt padding): the agent and project with the time waiting, the request,
 * and for Claude the path with Allow Once / Deny; then Open, Copy Summary and Dismiss.
 */
export function AgentPanel1to1({
  session,
  onDecide,
  onDismiss,
}: {
  session: DemoAgentSession;
  onDecide: (verdict: "allow" | "deny") => void;
  onDismiss: () => void;
}) {
  const claude = session.agent === "claude";
  return (
    <div className="flex h-full w-full flex-col gap-[7px] p-[14px] text-white" style={SF}>
      <div className="flex items-center gap-2">
        <AgentLogo session={session} />
        <div className="flex min-w-0 flex-1 flex-col gap-[1px]">
          <span className="text-[13px] leading-tight font-bold">{session.agentName}</span>
          <span className="truncate text-[10px] leading-tight" style={{ color: SECONDARY }}>
            {session.project}
          </span>
        </div>
        <span className="text-[10px]" style={{ ...MONO_DIGITS, color: SECONDARY }}>
          {agentElapsedLabel(session.elapsedSec)}
        </span>
      </div>
      <span className="text-[11px] font-semibold">{session.status}</span>
      {claude ? (
        <>
          <div className="no-scrollbar max-h-[62px] overflow-y-auto">
            <p className="m-0 font-mono text-[12px] leading-[15px] break-all select-text">{session.commandPreview}</p>
          </div>
          <div className="flex items-center gap-2">
            <GlassButton prominent onClick={() => onDecide("allow")}>
              Allow Once
            </GlassButton>
            <GlassButton destructive onClick={() => onDecide("deny")}>
              Deny
            </GlassButton>
          </div>
        </>
      ) : (
        <span className="line-clamp-2 text-[12px]">{session.requestSummary}</span>
      )}
      <div className="min-h-0 flex-1" />
      <div className="flex items-center gap-2">
        <GlassButton onClick={tap}>Open {session.agentName}</GlassButton>
        {!claude && <GlassButton onClick={tap}>Copy Summary</GlassButton>}
        <GlassButton onClick={onDismiss}>Dismiss</GlassButton>
      </div>
    </div>
  );
}

/* ================================================================== shelf */

function FileIcon({ ext, accent, size }: { ext: string; accent: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      <path d="M9 3h18l9 9v27a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" fill="#f5f5f7" />
      <path d="M27 3v7a2 2 0 0 0 2 2h7z" fill="#d1d1d6" />
      <rect x="7" y="25" width="29" height="10" fill={accent} />
      <text x="21.5" y="32.6" textAnchor="middle" fontSize="7.2" fontWeight="700" fill="#fff" fontFamily="-apple-system, sans-serif">
        {ext.slice(0, 5)}
      </text>
    </svg>
  );
}

function ShelfTile({ item, onRemove }: { item: DemoShelfItem; onRemove: () => void }) {
  const [hovering, setHovering] = useState(false);
  const circle = `${glassControlClass("plain")} flex h-[18px] w-[18px] cursor-default items-center justify-center rounded-full border-0 p-0 focus:outline-none`;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.82 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.82, transition: { duration: 0.16, ease: "easeOut" } }}
      transition={{ type: "spring", stiffness: 520, damping: 38, mass: 0.7 }}
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      className={`${glassControlClass(hovering ? "selected" : "quiet")} flex shrink-0 flex-col gap-1 rounded-[12px] p-[6px]`}
      style={{ width: SHELF_METRICS.tileWidth }}
    >
      <div
        className="relative flex h-[84px] w-[104px] items-center justify-center overflow-hidden rounded-[8px]"
        style={{ background: "rgba(255,255,255,0.14)" }}
      >
        <FileIcon ext={item.ext} accent={item.accent} size={44} />
        {hovering && (
          <>
            <button type="button" aria-label="Share" title="Share" onClick={(e) => e.stopPropagation()} className={`${circle} absolute top-1 left-1`}>
              <Share size={9} strokeWidth={3} />
            </button>
            <button
              type="button"
              aria-label="Remove from shelf"
              title="Remove from shelf"
              onClick={(e) => {
                e.stopPropagation();
                onRemove();
              }}
              className={`${circle} absolute top-1 right-1`}
            >
              <XmarkGlyph size={8} />
            </button>
          </>
        )}
      </div>
      <span className="w-[104px] truncate text-[11px]" style={{ ...SF, color: "rgba(255,255,255,0.8)", direction: "ltr" }}>
        {middleTruncate(item.name, 17)}
      </span>
    </motion.div>
  );
}

function middleTruncate(text: string, max: number) {
  if (text.length <= max) return text;
  const head = Math.ceil((max - 1) / 2);
  const tail = Math.floor((max - 1) / 2);
  return `${text.slice(0, head)}…${text.slice(text.length - tail)}`;
}

/** The Shelf: an empty dashed drop target, or one horizontal row of tiles with a small footer. */
export function ShelfPanel1to1({
  items,
  isDragTarget,
  onRemove,
  onClear,
}: {
  items: DemoShelfItem[];
  isDragTarget: boolean;
  onRemove: (id: string) => void;
  onClear: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  if (items.length === 0) {
    return (
      <div className="h-full w-full px-[14px] py-3 text-white" style={SF}>
        <div
          className="flex h-full w-full items-center justify-center rounded-[12px] text-[12px]"
          style={{
            color: "rgba(255,255,255,0.55)",
            backgroundImage: `url("data:image/svg+xml,%3csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3e%3crect x='0.75' y='0.75' width='calc(100%25 - 1.5px)' height='calc(100%25 - 1.5px)' fill='none' rx='11.25' ry='11.25' stroke='rgba(255,255,255,${isDragTarget ? 0.6 : 0.3})' stroke-width='1.5' stroke-dasharray='5%2c4'/%3e%3c/svg%3e")`,
          }}
        >
          Drop files or selected text here
        </div>
      </div>
    );
  }
  const count = items.length;
  return (
    <div className="flex h-full w-full flex-col gap-[6px] px-[14px] py-3 text-white" style={SF}>
      <div className="no-scrollbar -mx-[14px] overflow-x-auto px-[14px]">
        <div className="flex gap-2 py-[2px]">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <ShelfTile key={item.id} item={item} onRemove={() => onRemove(item.id)} />
            ))}
          </AnimatePresence>
        </div>
      </div>
      <div className="flex min-h-[22px] items-center gap-2 text-[11px] font-medium">
        {confirming ? (
          <>
            <span className="font-normal">Remove all items from Shelf?</span>
            <span className="flex-1" />
            <button type="button" onClick={() => setConfirming(false)} className="cursor-default border-0 bg-transparent p-0 text-white">
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirming(false);
                onClear();
              }}
              className="cursor-default border-0 bg-transparent p-0"
              style={{ color: SYSTEM_RED }}
            >
              Clear All
            </button>
          </>
        ) : (
          <>
            {count >= SHELF_METRICS.capacity - 2 && (
              <span style={{ ...MONO_DIGITS, color: "rgba(255,255,255,0.75)" }}>
                {count} / {SHELF_METRICS.capacity}
              </span>
            )}
            <span className="flex-1" />
            <button type="button" aria-label="Focus Shelf items" title="Focus Shelf items" className="cursor-default border-0 bg-transparent p-0 text-white">
              <Keyboard size={13} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (count > 1) setConfirming(true);
                else onClear();
              }}
              className="cursor-default border-0 bg-transparent p-0 text-white"
            >
              Clear All
            </button>
          </>
        )}
      </div>
    </div>
  );
}

/* ================================================================== calendar & timer */

const TIMER_PRESETS = [5 * 60, 15 * 60, 25 * 60, 50 * 60];

export type TimerPhase = "idle" | "running" | "paused" | "finished";

function RollingDigit({ digit, height }: { digit: string; height: number }) {
  return (
    <span className="relative inline-block overflow-hidden" style={{ width: 19, height }}>
      <AnimatePresence initial={false}>
        <motion.span
          key={digit}
          initial={{ y: height * 0.72, rotateX: -50, opacity: 0 }}
          animate={{ y: 0, rotateX: 0, opacity: 1 }}
          exit={{ y: -height * 0.72, rotateX: 50, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="absolute inset-0 flex items-center justify-center"
        >
          {digit}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Calendar & Timer (420 wide, 26-pt radius, 14-pt inset): the month (weight 1.2), a hairline, and the focus timer
 * whose status, clock, controls and presets line up with the month's header and Up Next card.
 */
export function CalendarTimerPanel1to1({
  timerSeconds,
  durationSeconds,
  phase,
  onPlayPause,
  onReset,
  onAddTime,
  onPreset,
}: {
  timerSeconds: number;
  durationSeconds: number;
  phase: TimerPhase;
  onPlayPause: () => void;
  onReset: () => void;
  onAddTime: (sec: number) => void;
  onPreset: (sec: number) => void;
}) {
  const today = useMemo(() => new Date(), []);
  const [view, setView] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const [hovered, setHovered] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const sec = useSecondaryText();
  const cells = calendarGrid(view.year, view.month);
  const isCurrentMonth = view.year === today.getFullYear() && view.month === today.getMonth();
  const todayDay = isCurrentMonth ? today.getDate() : null;
  const eventDays = isCurrentMonth ? new Set([today.getDate(), Math.min(28, today.getDate() + 3), Math.min(28, today.getDate() + 9)]) : new Set<number>();
  const title = new Date(view.year, view.month, 1).toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const next = DEMO_CALENDAR_EVENTS[0];

  const shiftMonth = (by: number) => {
    setView((v) => {
      const d = new Date(v.year, v.month + by, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
    tap();
  };

  const endsAt = new Date(Date.now() + timerSeconds * 1000).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const status =
    phase === "idle"
      ? "Click to edit"
      : phase === "running"
        ? `ends ${endsAt}`
        : phase === "paused"
          ? `Paused · ends ${endsAt}`
          : "Finished";
  const mm = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
  const ss = String(timerSeconds % 60).padStart(2, "0");
  const tint = phase === "finished" ? SYSTEM_RED : phase === "running" && timerSeconds <= 60 ? SYSTEM_YELLOW : "#fff";
  const primary = phase === "idle" ? "Start" : phase === "running" ? "Pause" : phase === "paused" ? "Resume" : "Restart";

  return (
    <div
      className="flex h-full w-full gap-[14px] p-[14px] text-white"
      style={SF}
      onWheel={(e) => {
        if (!hovered) return;
        e.stopPropagation();
        if (Math.abs(e.deltaY) > 12) shiftMonth(e.deltaY > 0 ? 1 : -1);
      }}
    >
      {/* Calendar column */}
      <div
        className="flex min-w-0 flex-col gap-[6px]"
        style={{ flex: "1.2 1 0" }}
        onPointerEnter={() => setHovered(true)}
        onPointerLeave={() => setHovered(false)}
      >
        <div className="flex h-[22px] shrink-0 items-center gap-1">
          <span className="min-w-0 flex-1 truncate text-[12px] font-semibold">{title}</span>
          <button
            type="button"
            disabled={isCurrentMonth}
            onClick={(e) => {
              e.stopPropagation();
              setView({ year: today.getFullYear(), month: today.getMonth() });
            }}
            className="h-[22px] w-[34px] cursor-default border-0 bg-transparent p-0 text-[9px] text-white"
            style={{ opacity: isCurrentMonth ? 0 : 0.65 }}
          >
            Today
          </button>
          <div className="h-[22px] w-[46px]">
            <AnimatePresence>
              {hovered && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.6, filter: "blur(3px)" }}
                  animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
                  exit={{ opacity: 0, scale: 0.6, filter: "blur(3px)" }}
                  transition={{ duration: 0.12, ease: "easeOut" }}
                  className={`${glassControlClass("plain")} flex h-[22px] w-[46px] items-center rounded-full`}
                >
                  {(["left", "right"] as const).map((d) => (
                    <button
                      key={d}
                      type="button"
                      aria-label={d === "left" ? "Previous month" : "Next month"}
                      onClick={(e) => {
                        e.stopPropagation();
                        shiftMonth(d === "left" ? -1 : 1);
                      }}
                      className="flex h-[22px] w-[23px] cursor-default items-center justify-center border-0 bg-transparent p-0 text-white"
                    >
                      <ChevronGlyph dir={d} size={10} />
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        <div className="flex flex-1 flex-col gap-[2px]">
          <div className="grid h-[11px] grid-cols-7 gap-[2px] text-center text-[9px] font-semibold" style={sec(0.4)}>
            {["S", "M", "T", "W", "T", "F", "S"].map((d, i) => (
              <span key={i} className="leading-[11px]">
                {d}
              </span>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-[2px]">
            {cells.map((day, i) => (
              <span
                key={i}
                className="relative flex h-[22px] items-center justify-center rounded-[4px] text-[10px]"
                style={{
                  ...MONO_DIGITS,
                  background: day !== null && day === todayDay ? "#fff" : undefined,
                  color: day !== null && day === todayDay ? "#000" : "#fff",
                  fontWeight: day === todayDay ? 600 : 400,
                }}
              >
                {day}
                {day !== null && eventDays.has(day) && (
                  <span
                    className="absolute h-[3px] w-[3px] rounded-full"
                    style={{ top: 11 + 9 - 1.5, background: day === todayDay ? "rgba(0,0,0,0.65)" : "rgba(255,255,255,0.55)" }}
                  />
                )}
              </span>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={(e) => e.stopPropagation()}
          title="Open in Calendar"
          className={`${glassControlClass("plain")} flex h-[24px] shrink-0 cursor-default items-center gap-[6px] rounded-[7px] border-0 px-2`}
        >
          <span className="h-[14px] w-[3px] shrink-0 rounded-[1.5px]" style={{ background: next.color }} />
          <span className="min-w-0 flex-1 truncate text-left text-[11px] font-semibold" style={{ color: "rgba(255,255,255,0.9)" }}>
            {next.title}
          </span>
          <span className="shrink-0 text-[10px] font-medium" style={{ ...MONO_DIGITS, ...sec(0.55) }}>
            {next.clock}
          </span>
        </button>
      </div>

      {/* Timer column, with the hairline on its leading edge */}
      <div className="relative flex min-w-0 flex-col pl-[15px]" style={{ flex: "1 1 0" }}>
        <span className="absolute top-0 bottom-0 left-0 w-px" style={{ background: "rgba(255,255,255,0.1)" }} />
        <span
          className="flex h-[22px] shrink-0 items-center justify-center truncate text-[10px] font-medium tracking-[0.2px]"
          style={phase === "finished" ? { color: SYSTEM_RED } : sec(0.4)}
        >
          {status}
        </span>
        <span className="min-h-[8px] flex-1" />
        <div
          className="flex h-[40px] shrink-0 items-center justify-center text-[30px] font-semibold tracking-[-0.5px]"
          style={{ ...MONO_DIGITS, color: tint, opacity: phase === "paused" ? 0.55 : 1, perspective: 200 }}
        >
          {mm.split("").map((d, i) => (
            <RollingDigit key={`m${i}`} digit={d} height={40} />
          ))}
          <span className="px-[1px] text-[26px]" style={{ color: tint, opacity: 0.3 }}>
            :
          </span>
          {ss.split("").map((d, i) => (
            <RollingDigit key={`s${i}`} digit={d} height={40} />
          ))}
        </div>
        <span className="min-h-[8px] flex-1" />
        <div className="relative flex shrink-0 items-center gap-2">
          {phase === "running" ? (
            <button
              type="button"
              aria-label="Add Time"
              title="Add Time"
              onClick={(e) => {
                e.stopPropagation();
                setPlusOpen((o) => !o);
              }}
              className="flex h-[28px] w-[28px] shrink-0 cursor-default items-center justify-center border-0 bg-transparent p-0 text-white"
            >
              <Plus size={14} strokeWidth={2.6} />
            </button>
          ) : (
            <span className="h-[28px] w-[28px] shrink-0" />
          )}
          {plusOpen && phase === "running" && (
            <div
              className="absolute bottom-[32px] left-0 z-30 flex w-[150px] flex-col rounded-[8px] py-1 text-[13px]"
              style={{ background: "rgba(40,40,42,0.96)", boxShadow: "0 8px 24px rgba(0,0,0,0.45), inset 0 0 0 0.5px rgba(255,255,255,0.14)" }}
            >
              {[
                ["Add 1 minute", 60],
                ["Add 5 minutes", 300],
              ].map(([label, secs]) => (
                <button
                  key={label}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setPlusOpen(false);
                    onAddTime(secs as number);
                  }}
                  className="mx-1 cursor-default rounded-[5px] border-0 bg-transparent px-2 py-[3px] text-left text-white hover:bg-[#0a64d6]"
                >
                  {label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onPlayPause();
            }}
            className={`${glassControlClass("prominent")} flex h-[34px] min-w-0 flex-1 cursor-default items-center justify-center gap-[7px] rounded-full border-0 text-white`}
          >
            {phase === "running" ? <PauseGlyph size={12} /> : <PlayGlyph size={12} />}
            <span className="text-[12px] font-semibold">{primary}</span>
          </button>
          <button
            type="button"
            aria-label="Reset"
            disabled={phase === "idle"}
            onClick={(e) => {
              e.stopPropagation();
              onReset();
            }}
            className="flex h-[28px] w-[28px] shrink-0 cursor-default items-center justify-center border-0 bg-transparent p-0 text-white"
            style={{ opacity: phase === "idle" ? 0.08 : 0.35 }}
          >
            <RotateCcw size={15} strokeWidth={2.6} />
          </button>
        </div>
        <span className="min-h-[8px] flex-1" />
        <div className="h-[24px] shrink-0">
          <NativeSegments
            label="Focus timer presets"
            items={TIMER_PRESETS}
            selected={phase !== "finished" && TIMER_PRESETS.includes(durationSeconds) ? durationSeconds : null}
            title={(s) => `${s / 60}m`}
            onSelect={(s) => onPreset(s)}
          />
        </div>
      </div>
    </div>
  );
}

/* ================================================================== clipboard */

function relativeAge(min: number) {
  if (min < 1) return "now";
  if (min < 60) return `${min} min. ago`;
  const h = Math.floor(min / 60);
  return `${h} hr. ago`;
}

function ClipboardRow({
  item,
  onCopy,
  onPin,
  onDelete,
  copied,
}: {
  item: DemoClipboardItem;
  onCopy: () => void;
  onPin: () => void;
  onDelete: () => void;
  copied: boolean;
}) {
  const [hovering, setHovering] = useState(false);
  const icon = item.kind === "file" ? <FileText size={14} /> : <AlignLeft size={14} />;
  const btn = "flex cursor-default items-center justify-center border-0 bg-transparent p-0 text-white";
  return (
    <div
      onPointerEnter={() => setHovering(true)}
      onPointerLeave={() => setHovering(false)}
      onClick={(e) => {
        e.stopPropagation();
        onCopy();
      }}
      className="flex items-center gap-[5px] rounded-[7px] p-[6px]"
      style={{ background: hovering ? "rgba(255,255,255,0.12)" : "transparent" }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <span className="flex w-[20px] shrink-0 justify-center text-white">{icon}</span>
        <div className="flex min-w-0 flex-1 flex-col gap-[2px]">
          <span className="line-clamp-2 text-[12px] leading-[1.3] break-all">{item.preview}</span>
          <span className="text-[10px]" style={{ color: SECONDARY }}>
            {copied ? "Copied" : relativeAge(item.ageMin)}
          </span>
        </div>
        {item.pinned && <Pin size={10} fill="currentColor" className="shrink-0" />}
      </div>
      <div className="flex items-center gap-2 px-[3px]" style={{ opacity: hovering ? 1 : 0, pointerEvents: hovering ? "auto" : "none" }}>
        <button type="button" aria-label="Copy" title="Copy" className={btn} onClick={(e) => (e.stopPropagation(), onCopy())}>
          <Copy size={13} />
        </button>
        <button type="button" aria-label={item.pinned ? "Unpin" : "Pin"} title={item.pinned ? "Unpin" : "Pin"} className={btn} onClick={(e) => (e.stopPropagation(), onPin())}>
          {item.pinned ? <PinOff size={13} /> : <Pin size={13} />}
        </button>
        <button type="button" aria-label="Delete" title="Delete" className={btn} onClick={(e) => (e.stopPropagation(), onDelete())}>
          <Trash2 size={13} />
        </button>
      </div>
    </div>
  );
}

/** Clipboard History (380 × 360, 14-pt padding, 10 apart). */
export function ClipboardPanel1to1({
  items,
  onPin,
  onDelete,
  onClear,
  onKeyboardFocus,
}: {
  items: DemoClipboardItem[];
  onPin: (id: string) => void;
  onDelete: (id: string) => void;
  onClear: () => void;
  onKeyboardFocus: (focused: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [paused, setPaused] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const filtered = items.filter((i) => i.preview.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="flex h-full w-full flex-col gap-[10px] p-[14px] text-white" style={SF}>
      <div className="flex items-center">
        <span className="flex-1 text-[13px] font-bold">Clipboard History</span>
        <button
          type="button"
          aria-label={paused ? "Resume Clipboard History" : "Pause Clipboard History"}
          onClick={(e) => {
            e.stopPropagation();
            setPaused((p) => !p);
          }}
          className={`${glassControlClass("plain")} flex h-[24px] w-[30px] cursor-default items-center justify-center rounded-full border-0`}
        >
          {paused ? <PlayGlyph size={11} /> : <PauseGlyph size={11} />}
        </button>
      </div>
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => onKeyboardFocus(true)}
        onBlur={() => onKeyboardFocus(false)}
        onClick={(e) => e.stopPropagation()}
        placeholder="Search clipboard"
        className="h-[22px] w-full rounded-[6px] border-0 px-[7px] text-[13px] text-white placeholder-white/35 focus:outline-none"
        style={{
          background: "rgba(255,255,255,0.06)",
          boxShadow: "inset 0 0 0 0.5px rgba(255,255,255,0.2), 0 0.5px 0 rgba(255,255,255,0.04)",
        }}
      />
      {filtered.length === 0 ? (
        <span className="flex flex-1 items-center justify-center text-[12px]" style={{ color: SECONDARY }}>
          {items.length === 0 ? "Nothing copied yet" : "No matching items"}
        </span>
      ) : (
        <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-[2px] overflow-y-auto">
          {filtered.map((item) => (
            <ClipboardRow
              key={item.id}
              item={item}
              copied={copiedId === item.id}
              onCopy={() => {
                navigator.clipboard?.writeText(item.preview).catch(() => {});
                setCopiedId(item.id);
                tap();
                window.setTimeout(() => setCopiedId(null), 1200);
              }}
              onPin={() => onPin(item.id)}
              onDelete={() => onDelete(item.id)}
            />
          ))}
        </div>
      )}
      <div className="flex items-center">
        <span className="flex-1 text-[10px]" style={MONO_DIGITS}>
          {items.length}
        </span>
        <GlassButton onClick={onClear}>Clear All</GlassButton>
      </div>
    </div>
  );
}

/* ================================================================== stats */

const CHART_TINT = "rgb(133,199,255)";

function Sparkline({ values }: { values: number[] }) {
  const w = 38;
  const h = 13;
  const step = w / Math.max(1, values.length - 1);
  const d = values
    .map((v, i) => `${i ? "L" : "M"}${(i * step).toFixed(2)} ${(1 + (h - 2) * (1 - Math.min(1, Math.max(0, v)))).toFixed(2)}`)
    .join(" ");
  return (
    <svg width={w} height={h} aria-hidden="true" className="shrink-0">
      <path d={d} fill="none" stroke={CHART_TINT} strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** System Stats (344 × 184): CPU, memory used, disk free and network, sampled every 2 s while open. */
export function SystemStatsPanel1to1() {
  const [history, setHistory] = useState(() =>
    Array.from({ length: 12 }, (_, i) => ({
      cpu: 0.12 + 0.06 * Math.sin(i / 2),
      mem: 0.57 + 0.01 * Math.cos(i / 3),
      net: 0.3 + 0.25 * Math.abs(Math.sin(i / 1.7)),
    })),
  );
  useEffect(() => {
    const id = window.setInterval(() => {
      setHistory((h) => {
        const last = h[h.length - 1];
        const next = {
          cpu: Math.max(0.04, Math.min(0.6, last.cpu + (Math.random() - 0.5) * 0.08)),
          mem: Math.max(0.5, Math.min(0.66, last.mem + (Math.random() - 0.5) * 0.01)),
          net: Math.max(0.05, Math.min(1, last.net + (Math.random() - 0.5) * 0.3)),
        };
        return [...h.slice(1), next];
      });
    }, 2000);
    return () => window.clearInterval(id);
  }, []);
  const latest = history[history.length - 1];
  const memGB = (latest.mem * 36).toFixed(1);
  const down = (latest.net * 6.2).toFixed(1);
  const up = (latest.net * 0.9).toFixed(1);

  const tile = (label: string, icon: ReactNode, chart: ReactNode, reading: ReactNode) => (
    <div
      className="flex h-[65px] min-w-0 flex-1 flex-col gap-[3px] rounded-[9px] px-[9px] py-[7px]"
      style={{ background: "rgba(255,255,255,0.07)" }}
    >
      <div className="flex items-center gap-[5px]" style={{ color: "rgba(255,255,255,0.84)" }}>
        {icon}
        <span className="truncate text-[11px] font-medium">{label}</span>
        <span className="flex-1" />
        {chart}
      </div>
      <div className="flex flex-1 items-center">{reading}</div>
    </div>
  );
  const big = (text: string) => (
    <span className="text-[18px] font-semibold leading-none" style={MONO_DIGITS}>
      {text}
    </span>
  );
  const capacity = (value: string, total: string) => (
    <span className="flex flex-col gap-[1px]">
      {big(value)}
      <span className="text-[10px]" style={{ ...MONO_DIGITS, color: "rgba(255,255,255,0.78)" }}>
        of {total}
      </span>
    </span>
  );

  return (
    <div className="flex h-full w-full flex-col gap-[7px] p-[11px] text-white" style={SF}>
      <div className="flex items-center gap-[6px] px-[2px]">
        <span className="flex-1 text-[13px] font-bold">System Stats</span>
        <span className="text-[10px]" style={{ ...MONO_DIGITS, color: "rgba(255,255,255,0.78)" }}>
          Every 2s
        </span>
      </div>
      <div className="flex gap-[7px]">
        {tile("CPU", <Cpu size={11} strokeWidth={2.2} />, <Sparkline values={history.map((h) => h.cpu)} />, big(`${Math.round(latest.cpu * 100)}%`))}
        {tile(
          "Memory used",
          <MemoryStick size={11} strokeWidth={2.2} />,
          <Sparkline values={history.map((h) => h.mem)} />,
          capacity(`${memGB} GB`, "36 GB"),
        )}
      </div>
      <div className="flex gap-[7px]">
        {tile(
          "Disk free",
          <HardDrive size={11} strokeWidth={2.2} />,
          <span className="relative h-[3px] w-[38px] overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.15)" }}>
            <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: "42%", background: CHART_TINT }} />
          </span>,
          capacity("412 GB", "994.7 GB"),
        )}
        {tile(
          "Network",
          <ArrowUpDown size={11} strokeWidth={2.2} />,
          <Sparkline values={history.map((h) => h.net)} />,
          <span className="flex w-full items-center gap-[6px] text-[12px] font-semibold whitespace-nowrap" style={MONO_DIGITS}>
            <span className="flex items-center gap-[3px]">
              <ArrowDown size={11} strokeWidth={2.6} />
              {down} MB/s
            </span>
            <span className="flex-1" />
            <span className="flex items-center gap-[3px]">
              <ArrowUp size={11} strokeWidth={2.6} />
              {up} MB/s
            </span>
          </span>,
        )}
      </div>
    </div>
  );
}

/* ================================================================== devices */

function BatteryMeter({ label, value, charging = false, low = 20 }: { label?: string; value: number; charging?: boolean; low?: number }) {
  const isLow = value <= low && !charging;
  const tint = isLow ? SYSTEM_RED : SYSTEM_GREEN;
  return (
    <span className="flex flex-col items-end gap-[3px]">
      <span className="flex items-center gap-[2px]">
        {label && (
          <span className="text-[9px]" style={{ color: SECONDARY }}>
            {label}
          </span>
        )}
        <span className="text-[10.5px] font-semibold" style={{ ...MONO_DIGITS, color: isLow ? SYSTEM_RED : "#fff" }}>
          {value}%
        </span>
      </span>
      <span className="relative h-[3px] w-full min-w-[40px] overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,0.14)" }}>
        <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${Math.max(4, value)}%`, background: tint }} />
      </span>
    </span>
  );
}

/** Connected Devices (354 wide, 24-pt radius): This Mac, then accessories by kind with their battery levels. */
export function ConnectedDevicesPanel1to1({
  devices,
  onTriggerDevice,
}: {
  devices: DemoDevice[];
  onTriggerDevice: (device: DemoDevice) => void;
}) {
  const [hovered, setHovered] = useState<string | null>(null);
  const row = (id: string, art: ReactNode, title: string, detail: string, levels: ReactNode, onClick?: () => void) => (
    <div
      key={id}
      onPointerEnter={() => setHovered(id)}
      onPointerLeave={() => setHovered((h) => (h === id ? null : h))}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="flex items-center gap-[9px] rounded-[10px] px-2 py-1"
      style={{ background: hovered === id ? "rgba(255,255,255,0.07)" : "transparent" }}
    >
      <span className="flex h-[30px] min-w-[30px] items-center justify-center">{art}</span>
      <span className="flex min-w-0 flex-1 flex-col gap-[1px]">
        <span className="truncate text-[12px] font-semibold">{title}</span>
        <span className="truncate text-[10px]" style={{ color: SECONDARY }}>
          {detail}
        </span>
      </span>
      <span className="flex shrink-0 items-center gap-2">{levels}</span>
    </div>
  );
  return (
    <div className="flex h-full w-full flex-col gap-[7px] px-3 pt-[3px] pb-2 text-white" style={SF}>
      <div className="flex items-center gap-[9px] px-2">
        <span className="flex h-[22px] w-[22px] items-center justify-center rounded-[6px]" style={{ background: "rgba(255,255,255,0.1)" }}>
          <Monitor size={12} strokeWidth={2.4} />
        </span>
        <span className="text-[13px] font-semibold">Connected devices</span>
      </div>
      <div className="no-scrollbar flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-[6px] pb-1">
        {devicesBySection(devices).map(([section, list]) => (
          <div key={section} className="flex flex-col gap-[2px]">
            <span className="px-2 text-[9.5px] font-semibold tracking-[0.4px] uppercase" style={{ color: SECONDARY }}>
              {section}
            </span>
            {list.map((d) =>
              d === "mac"
                ? row(
                    "this-mac",
                    <Laptop size={24} strokeWidth={1.6} />,
                    "MacBook Pro",
                    "Charging · 1 h 20 min to full",
                    <BatteryMeter value={84} charging />,
                  )
                : row(
                    d.id,
                    <img src={d.still} alt="" className="h-[24px] w-[24px] object-contain" />,
                    d.name,
                    d.detail,
                    d.secondaryBattery ? (
                      <>
                        <BatteryMeter label="L" value={d.secondaryBattery.left} />
                        <BatteryMeter label="R" value={d.secondaryBattery.right} />
                        <BatteryMeter label="Case" value={d.secondaryBattery.casePct} />
                      </>
                    ) : (
                      <BatteryMeter value={d.battery} />
                    ),
                    () => onTriggerDevice(d),
                  ),
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
