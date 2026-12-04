interface PrecisionSliderProps {
  value: number;
  min?: number;
  max?: number;
  onChange: (value: number) => void;
  ariaLabel: string;
  compact?: boolean;
}

/**
 * Custom machined macOS-style slider track (replaces raw browser range chrome).
 */
export function PrecisionSlider({
  value,
  min = 0,
  max = 100,
  onChange,
  ariaLabel,
  compact = false,
}: PrecisionSliderProps) {
  const pct = Math.max(0, Math.min(100, ((value - min) / Math.max(1, max - min)) * 100));

  return (
    <div className={`relative flex items-center ${compact ? "h-4" : "h-5"} flex-1 select-none`}>
      <div
        className={`relative w-full overflow-hidden rounded-full bg-white/[0.14] ${
          compact ? "h-[4px]" : "h-[5px]"
        }`}
      >
        <div
          style={{ width: `${pct}%` }}
          className="h-full rounded-full bg-white/92 transition-[width] duration-75"
        />
      </div>
      <div
        style={{ left: `calc(${pct}% - ${compact ? 5 : 6}px)` }}
        className={`pointer-events-none absolute rounded-full bg-white shadow-[0_1px_4px_rgba(0,0,0,0.6)] transition-[left] duration-75 ${
          compact ? "h-2.5 w-2.5" : "h-3 w-3"
        }`}
      />
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={ariaLabel}
        className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}
