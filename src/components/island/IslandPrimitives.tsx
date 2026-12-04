/**
 * Small building blocks shared by the Island and its panels, ported from bloom-mac:
 * - SF Symbol stand-ins (filled where the app uses `.fill` symbols),
 * - the Liquid Glass `NSSlider` look (`NativeSlider.swift`),
 * - Liquid Glass controls (`islandControl`) and the Glass style's secondary text (`IslandSecondaryText`).
 */
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SF, SYSTEM_RED, glassControlClass } from "../../lib/islandTokens";

/* ------------------------------------------------------------------ style context */

/* ------------------------------------------------------------------ glass controls */

/** `.buttonStyle(.glass)` / `.glassProminent` text buttons (Agent request panel). */
export function GlassButton({
  children,
  prominent = false,
  destructive = false,
  onClick,
  title,
}: {
  children: ReactNode;
  prominent?: boolean;
  destructive?: boolean;
  onClick?: () => void;
  title?: string;
}) {
  return (
    <button
      type="button"
      title={title}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className={`${glassControlClass(prominent ? "prominent" : "plain")} inline-flex h-[24px] cursor-pointer items-center justify-center rounded-full border-0 px-[11px] text-[13px] font-medium whitespace-nowrap focus:outline-none`}
      style={{ ...SF, color: destructive ? SYSTEM_RED : "#fff" }}
    >
      {children}
    </button>
  );
}

/* ------------------------------------------------------------------ native slider */

/**
 * The system Liquid Glass slider: a white filled track and a white capsule thumb that turns into glass while
 * it is dragged. `mini` and `small` match the control sizes the Island uses.
 */
export function NativeSlider({
  value,
  onChange,
  onEnded,
  size = "mini",
  enabled = true,
  label,
}: {
  value: number;
  onChange?: (v: number) => void;
  onEnded?: (v: number) => void;
  size?: "mini" | "small";
  enabled?: boolean;
  label: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const track = size === "mini" ? 4 : 5;
  const knobW = size === "mini" ? 16 : 20;
  const knobH = size === "mini" ? 10 : 12;
  const v = Math.min(1, Math.max(0, value));

  const fraction = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r || r.width <= knobW) return v;
    return Math.min(1, Math.max(0, (clientX - r.left - knobW / 2) / (r.width - knobW)));
  };

  return (
    <div
      ref={ref}
      role="slider"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      tabIndex={enabled ? 0 : -1}
      onKeyDown={(e) => {
        if (!enabled) return;
        if (e.key === "ArrowLeft") onChange?.(Math.max(0, v - 0.05));
        if (e.key === "ArrowRight") onChange?.(Math.min(1, v + 0.05));
      }}
      onPointerDown={(e) => {
        if (!enabled) return;
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        setDragging(true);
        onChange?.(fraction(e.clientX));
      }}
      onPointerMove={(e) => {
        if (dragging) onChange?.(fraction(e.clientX));
      }}
      onPointerUp={(e) => {
        if (!dragging) return;
        setDragging(false);
        onEnded?.(fraction(e.clientX));
      }}
      onPointerCancel={() => setDragging(false)}
      className="relative w-full min-w-0 flex-1 touch-none select-none focus:outline-none"
      style={{ height: Math.max(knobH + 4, 14), cursor: enabled ? "default" : "auto", opacity: enabled ? 1 : 0.45 }}
    >
      <div
        className="absolute top-1/2 -translate-y-1/2 overflow-hidden rounded-full"
        style={{ left: knobW / 2, right: knobW / 2, height: track, background: "rgba(255,255,255,0.2)" }}
      >
        <div className="h-full rounded-full bg-white" style={{ width: `${v * 100}%` }} />
      </div>
      <div
        className="pointer-events-none absolute top-1/2 rounded-full"
        style={{
          left: `calc(${v} * (100% - ${knobW}px))`,
          width: knobW,
          height: knobH,
          marginTop: -knobH / 2,
          background: dragging ? "rgba(255,255,255,0.16)" : "#fff",
          boxShadow: dragging
            ? "inset 0 0 0 0.75px rgba(255,255,255,0.75), inset 0 1px 1px rgba(255,255,255,0.6), 0 2px 8px rgba(0,0,0,0.3)"
            : "0 0.5px 2px rgba(0,0,0,0.35), 0 0 0 0.5px rgba(0,0,0,0.08)",
          backdropFilter: dragging ? "blur(2px) saturate(1.8)" : undefined,
          WebkitBackdropFilter: dragging ? "blur(2px) saturate(1.8)" : undefined,
          transform: `scale(${dragging ? 1.45 : 1})`,
          transition:
            "transform 320ms cubic-bezier(0.3, 1.5, 0.5, 1), background 160ms ease-out, box-shadow 160ms ease-out",
        }}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ segmented control */

/** `NativeSegments`: the system Liquid Glass segmented control (small), its thumb on the chosen item. */
export function NativeSegments<T extends string | number>({
  items,
  selected,
  title,
  onSelect,
  label,
}: {
  items: T[];
  selected: T | null;
  title: (item: T) => string;
  onSelect: (item: T) => void;
  label: string;
}) {
  const index = selected === null ? -1 : items.indexOf(selected);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative flex h-[24px] w-full items-center rounded-full p-[2px]"
      style={{ background: "rgba(255,255,255,0.1)", boxShadow: "inset 0 0 0 0.5px rgba(255,255,255,0.12)" }}
    >
      {index >= 0 && (
        <span
          className="pointer-events-none absolute top-[2px] bottom-[2px] rounded-full"
          style={{
            left: `calc(2px + ${index} * (100% - 4px) / ${items.length})`,
            width: `calc((100% - 4px) / ${items.length})`,
            background: "rgba(255,255,255,0.22)",
            boxShadow: "inset 0 0.5px 0 rgba(255,255,255,0.4), 0 1px 3px rgba(0,0,0,0.25)",
            transition: "left 360ms cubic-bezier(0.3, 1.3, 0.5, 1)",
          }}
        />
      )}
      {items.map((item) => (
        <button
          key={String(item)}
          type="button"
          role="radio"
          aria-checked={item === selected}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item);
          }}
          className="relative z-10 h-full flex-1 cursor-pointer border-0 bg-transparent p-0 text-[11px] font-medium text-white focus:outline-none"
          style={SF}
        >
          {title(item)}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ SF Symbol stand-ins */

interface GlyphProps {
  size: number;
  className?: string;
  style?: CSSProperties;
}

function Svg({ size, className, style, children, viewBox = "0 0 24 24" }: GlyphProps & { children: ReactNode; viewBox?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox={viewBox}
      className={className}
      style={{ display: "block", flexShrink: 0, ...style }}
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const SPEAKER_BODY =
  "M2.6 9.1h3.6l4.7-4.1c.75-.65 1.9-.12 1.9.87v12.26c0 .99-1.15 1.52-1.9.87l-4.7-4.1H2.6c-.6 0-1.1-.5-1.1-1.1V10.2c0-.6.5-1.1 1.1-1.1z";

/** speaker.fill / speaker.wave.{1,2,3}.fill / speaker.slash.fill */
export function SpeakerGlyph({ waves, muted = false, ...p }: GlyphProps & { waves: 0 | 1 | 2 | 3; muted?: boolean }) {
  return (
    <Svg {...p}>
      <path d={SPEAKER_BODY} fill="currentColor" />
      <g fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round">
        {!muted && waves >= 1 && <path d="M15.6 9.4a3.7 3.7 0 0 1 0 5.2" />}
        {!muted && waves >= 2 && <path d="M18.2 6.9a7.3 7.3 0 0 1 0 10.2" />}
        {!muted && waves >= 3 && <path d="M20.8 4.4a10.9 10.9 0 0 1 0 15.2" />}
      </g>
      {muted && (
        <g strokeLinecap="round">
          <path d="M3 3.2 20.6 20.8" stroke="rgba(0,0,0,0.9)" strokeWidth={4} />
          <path d="M3 3.2 20.6 20.8" stroke="currentColor" strokeWidth={1.9} />
        </g>
      )}
    </Svg>
  );
}

/** sun.max.fill / sun.min */
export function SunGlyph({ max, ...p }: GlyphProps & { max: boolean }) {
  const rays = Array.from({ length: 8 }, (_, i) => (i * Math.PI) / 4);
  const r0 = max ? 7.4 : 6.6;
  const r1 = max ? 10.2 : 8.4;
  return (
    <Svg {...p}>
      {max ? (
        <circle cx="12" cy="12" r="4.6" fill="currentColor" />
      ) : (
        <circle cx="12" cy="12" r="3.9" fill="none" stroke="currentColor" strokeWidth={1.7} />
      )}
      <g stroke="currentColor" strokeWidth={max ? 1.9 : 1.7} strokeLinecap="round">
        {rays.map((a) => (
          <line
            key={a}
            x1={12 + Math.cos(a) * r0}
            y1={12 + Math.sin(a) * r0}
            x2={12 + Math.cos(a) * r1}
            y2={12 + Math.sin(a) * r1}
          />
        ))}
      </g>
    </Svg>
  );
}

/** light.max / light.min (keyboard backlight) */
export function KeyboardLightGlyph({ max, ...p }: GlyphProps & { max: boolean }) {
  const rays = max ? [-60, -30, 0, 30, 60] : [-45, 0, 45];
  return (
    <Svg {...p}>
      <rect x="5" y="17" width="14" height="3.2" rx="1.6" fill="currentColor" />
      <g stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
        {rays.map((deg) => {
          const a = ((deg - 90) * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={12 + Math.cos(a) * 5.5}
              y1={15 + Math.sin(a) * 5.5}
              x2={12 + Math.cos(a) * (max ? 10 : 8.4)}
              y2={15 + Math.sin(a) * (max ? 10 : 8.4)}
            />
          );
        })}
      </g>
    </Svg>
  );
}

export function BoltGlyph(p: GlyphProps) {
  return (
    <Svg {...p}>
      <path d="M13.6 1.8 4.4 13.3c-.4.5 0 1.2.6 1.2h6l-1.6 7.4c-.15.7.75 1.1 1.2.55l9.1-11.5c.4-.5 0-1.2-.6-1.2h-6l1.7-7.4c.15-.7-.75-1.1-1.2-.55z" fill="currentColor" />
    </Svg>
  );
}

/** tray.full.fill */
export function TrayFullGlyph(p: GlyphProps) {
  return (
    <Svg {...p}>
      <rect x="6" y="3.6" width="12" height="1.9" rx="0.95" fill="currentColor" />
      <rect x="4.6" y="6.9" width="14.8" height="1.9" rx="0.95" fill="currentColor" />
      <path
        d="M2.6 12.4c0-1 .8-1.9 1.9-1.9h3.6c.55 0 1 .3 1.25.8l.6 1.2c.25.5.7.8 1.25.8h1.6c.55 0 1-.3 1.25-.8l.6-1.2c.25-.5.7-.8 1.25-.8h3.6c1 0 1.9.8 1.9 1.9v5.3c0 1.7-1.4 3-3 3H5.6c-1.7 0-3-1.4-3-3z"
        fill="currentColor"
      />
    </Svg>
  );
}

/** bell.fill */
export function BellGlyph(p: GlyphProps) {
  return (
    <Svg {...p}>
      <path
        d="M12 2.4c-3.6 0-6.1 2.7-6.1 6.3v3.6L4 15.2c-.5.8 0 1.7.95 1.7h14.1c.95 0 1.45-.9.95-1.7l-1.9-2.9V8.7c0-3.6-2.5-6.3-6.1-6.3z"
        fill="currentColor"
      />
      <path d="M9.2 18.4a2.8 2.8 0 0 0 5.6 0z" fill="currentColor" />
    </Svg>
  );
}

/** quote.bubble (outline) / quote.bubble.fill */
export function QuoteBubbleGlyph({ filled = false, ...p }: GlyphProps & { filled?: boolean }) {
  return (
    <Svg {...p}>
      <path
        d="M12 3.2c-5.3 0-9.4 3.5-9.4 7.9 0 2.4 1.2 4.5 3.2 6l-.9 3.2c-.2.6.5 1.1 1 .75l3.6-2.3c.8.17 1.6.25 2.5.25 5.3 0 9.4-3.5 9.4-7.9S17.3 3.2 12 3.2z"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={filled ? 0 : 1.7}
        strokeLinejoin="round"
      />
      <g fill={filled ? "#000" : "currentColor"}>
        <path d="M8.2 9.2h2.6v2.4c0 1.3-.7 2.2-1.9 2.6l-.4-.8c.6-.3.9-.7.9-1.3H8.2z" />
        <path d="M13.2 9.2h2.6v2.4c0 1.3-.7 2.2-1.9 2.6l-.4-.8c.6-.3.9-.7.9-1.3h-1.2z" />
      </g>
    </Svg>
  );
}

export function PlayGlyph(p: GlyphProps) {
  return (
    <Svg {...p}>
      <path d="M6.2 3.9v16.2c0 1 1.1 1.6 1.9 1.05L20.6 13c.75-.5.75-1.55 0-2.05L8.1 2.85C7.3 2.3 6.2 2.9 6.2 3.9z" fill="currentColor" />
    </Svg>
  );
}

export function PauseGlyph(p: GlyphProps) {
  return (
    <Svg {...p}>
      <rect x="5.2" y="3" width="4.6" height="18" rx="1.4" fill="currentColor" />
      <rect x="14.2" y="3" width="4.6" height="18" rx="1.4" fill="currentColor" />
    </Svg>
  );
}

/** airplayaudio */
export function AirplayAudioGlyph(p: GlyphProps) {
  return (
    <Svg {...p}>
      <g fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round">
        <path d="M6.3 16.6a8 8 0 1 1 11.4 0" />
        <path d="M8.9 13.9a4.3 4.3 0 1 1 6.2 0" />
      </g>
      <path d="M12 14.2 7.6 20.1c-.3.4 0 .9.5.9h7.8c.5 0 .8-.5.5-.9z" fill="currentColor" />
    </Svg>
  );
}

/** pip.exit (detach) / pip.enter (return) */
export function PipGlyph({ enter, ...p }: GlyphProps & { enter: boolean }) {
  return (
    <Svg {...p}>
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.6" fill="none" stroke="currentColor" strokeWidth={1.7} />
      <rect x="12.4" y="12.2" width="6.6" height="4.8" rx="1.1" fill="currentColor" />
      <g fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
        {enter ? (
          <>
            <path d="M6 8l4.3 4.3" />
            <path d="M10.6 8.6v4h-4" />
          </>
        ) : (
          <>
            <path d="M10.6 12.4 6.3 8.1" />
            <path d="M6 12V8h4" />
          </>
        )}
      </g>
    </Svg>
  );
}

export function XmarkGlyph(p: GlyphProps) {
  return (
    <Svg {...p}>
      <path d="M6 6l12 12M18 6 6 18" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" />
    </Svg>
  );
}

export function ChevronGlyph({ dir, ...p }: GlyphProps & { dir: "up" | "down" | "left" | "right" }) {
  const d = {
    up: "M5 15.5 12 8.5l7 7",
    down: "M5 8.5l7 7 7-7",
    left: "M15.5 5 8.5 12l7 7",
    right: "M8.5 5l7 7-7 7",
  }[dir];
  return (
    <Svg {...p}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/**
 * backward.fill / forward.fill with the skip conveyor (MusicViews `SkipArrows`): on a skip the arrows slide one
 * arrow forward over 0.32 s while a new one enters behind, sized width × 0.72 and height × 0.8 of the glyph.
 */
export function SkipArrows({ direction, trigger, glyph }: { direction: -1 | 1; trigger: number; glyph: number }) {
  const w = glyph * 0.72 * 0.5;
  const h = glyph * 0.8;
  const tri = (
    <svg width={w} height={h} viewBox="0 0 12 16" aria-hidden="true" style={{ display: "block", flexShrink: 0 }}>
      <path d="M0.8 1.9v12.2c0 .9 1 1.4 1.7.9l8.6-6.1c.6-.45.6-1.35 0-1.8L2.5 1C1.8.5.8 1 .8 1.9z" fill="currentColor" />
    </svg>
  );
  return (
    <span
      className="relative inline-flex items-center overflow-hidden"
      style={{ width: w * 2, height: h, transform: direction < 0 ? "scaleX(-1)" : undefined }}
      aria-hidden="true"
    >
      <span
        key={trigger}
        className="flex items-center"
        style={{
          marginLeft: -w,
          animation: trigger > 0 ? "bloomSkipConveyor 320ms cubic-bezier(0.25, 0.1, 0.25, 1) both" : undefined,
          ["--skip-w" as string]: `${w}px`,
        }}
      >
        <span style={{ animation: trigger > 0 ? "bloomSkipEnter 320ms ease-out both" : undefined, opacity: trigger > 0 ? undefined : 0 }}>
          {tri}
        </span>
        {tri}
        <span style={{ animation: trigger > 0 ? "bloomSkipExit 320ms ease-in both" : undefined }}>{tri}</span>
      </span>
    </span>
  );
}

/* ------------------------------------------------------------------ rings */

export function ProgressRing({
  size,
  stroke,
  fraction,
  color,
  track = "rgba(255,255,255,0.2)",
  children,
}: {
  size: number;
  stroke: number;
  fraction: number;
  color: string;
  track?: string;
  children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.max(0.001, Math.min(1, fraction)))}
          style={{ transition: "stroke-dashoffset 400ms ease-out" }}
        />
      </svg>
      {children}
    </span>
  );
}
