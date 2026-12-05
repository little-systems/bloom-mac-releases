import { useEffect, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  BatteryCharging,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileText,
  HardDrive,
  Image as ImageIcon,
  Keyboard,
  MemoryStick,
  Network,
  Pause,
  Pin,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import type { DeviceShowcaseItem } from "../../types/bloom";

/**
 * Exact Device Cue / Power Cue strip detail.
 */
export function IslandDevicePanel({
  device,
  powerMode,
}: {
  device: DeviceShowcaseItem;
  powerMode: "device" | "charging" | "battery";
}) {
  if (powerMode !== "device") {
    return (
      <div className="flex w-full items-center justify-between px-4 pb-3 pt-1 text-white">
        <div className="flex items-center gap-2.5">
          <BatteryCharging
            className={`h-5 w-5 ${
              powerMode === "charging" ? "text-[#32D74B]" : "text-white/80"
            }`}
          />
          <div>
            <div className="text-[12.5px] font-semibold">
              {powerMode === "charging" ? "Charging" : "On Battery"}
            </div>
            <div className="text-[11px] text-white/55">
              {powerMode === "charging" ? "Power Adapter Connected" : "Unplugged"}
            </div>
          </div>
        </div>
        <span
          className={`font-mono-tech text-[14px] font-semibold tabular-nums ${
            powerMode === "charging" ? "text-[#32D74B]" : "text-white/85"
          }`}
        >
          88%
        </span>
      </div>
    );
  }

  return (
    <div className="flex w-full items-center gap-3 px-4 pb-3 pt-1 text-white">
      <img
        key={device.id}
        src={`/devices/${device.id}-play.webp`}
        alt={device.name}
        className="h-11 w-11 shrink-0 object-contain"
      />
      <div className="min-w-0 flex-1 text-left">
        <div className="truncate text-[13px] font-semibold">{device.name}</div>
        <div className="truncate text-[11px] text-white/55">{device.detail}</div>
      </div>
      {device.battery !== null && (
        <div className="relative flex h-7 w-7 shrink-0 items-center justify-center">
          <svg className="h-7 w-7 -rotate-90" viewBox="0 0 28 28">
            <circle cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="2.4" />
            <circle
              cx="14"
              cy="14"
              r="11"
              fill="none"
              stroke="#32D74B"
              strokeWidth="2.4"
              strokeDasharray={`${(device.battery / 100) * 69.1} 69.1`}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute font-mono-tech text-[8.5px] font-semibold tabular-nums">
            {device.battery}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Exact port of ShelfPanelView from bloom-mac/Sources/BloomIsland/Shelf/ShelfViews.swift:
 * 380pt wide, 104x84 preview tiles, hover remove circle, footer with keyboard & Clear All confirmation.
 */
export function IslandShelfPanel({
  externalDroppedFile,
  onClearExternalDrop,
}: {
  externalDroppedFile?: string | null;
  onClearExternalDrop?: () => void;
}) {
  const [items, setItems] = useState([
    { id: "1", name: "Notch-Bezel.png", isImage: true },
    { id: "2", name: "Release-1.2.0.pdf", isImage: false },
  ]);
  const [confirmClear, setConfirmClear] = useState(false);

  useEffect(() => {
    if (!externalDroppedFile) return;
    setItems((prev) => {
      if (prev.some((i) => i.name === externalDroppedFile)) return prev;
      return [{ id: String(Date.now()), name: externalDroppedFile, isImage: false }, ...prev].slice(0, 10);
    });
    onClearExternalDrop?.();
  }, [externalDroppedFile, onClearExternalDrop]);

  return (
    <div className="w-full px-[14px] py-3 text-white select-none">
      {items.length === 0 ? (
        <button
          type="button"
          onClick={() =>
            setItems([{ id: String(Date.now()), name: "Welcome to Bloom.txt", isImage: false }])
          }
          className="flex h-[104px] w-full flex-col items-center justify-center rounded-[12px] border border-dashed border-white/25 text-[12px] text-white/60 transition hover:border-white/45 hover:text-white/85"
        >
          <span>Drop files or text here</span>
          <span className="mt-1 text-[10.5px] text-white/40">(Click to restore sample)</span>
        </button>
      ) : (
        <div className="space-y-1.5">
          <div className="flex gap-2 overflow-x-auto py-0.5">
            {items.map((item) => (
              <div key={item.id} className="group relative w-[104px] shrink-0">
                <div className="flex h-[84px] w-[104px] items-center justify-center rounded-[8px] bg-white/[0.08] ring-1 ring-white/[0.08]">
                  {item.isImage ? (
                    <ImageIcon className="h-7 w-7 text-white/55" />
                  ) : (
                    <FileText className="h-7 w-7 text-white/55" />
                  )}
                </div>
                <div className="mt-1 truncate text-center text-[11px] text-white/85">
                  {item.name}
                </div>
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
                  aria-label={`Remove ${item.name}`}
                  className="absolute right-1 top-1 flex h-[18px] w-[18px] items-center justify-center rounded-full bg-black/80 text-white opacity-0 ring-1 ring-white/20 transition group-hover:opacity-100"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex h-[22px] items-center justify-between text-[11px] font-medium">
            {confirmClear ? (
              <>
                <span className="text-white/80">Remove all items from Shelf?</span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="text-white/65 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setItems([]);
                      setConfirmClear(false);
                    }}
                    className="text-[#FF453A] hover:underline"
                  >
                    Clear All
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="font-mono-tech text-white/50">{items.length} / 10</span>
                <div className="flex items-center gap-3">
                  <Keyboard className="h-3.5 w-3.5 text-white/55" />
                  <button
                    type="button"
                    onClick={() => (items.length > 1 ? setConfirmClear(true) : setItems([]))}
                    className="text-white/75 hover:text-white"
                  >
                    Clear All
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Exact port of CalendarTimerPanel from bloom-mac/Sources/BloomIsland/Calendar/CalendarViews.swift:
 * 420pt wide, 14pt inset, 1.2:1 split with 1px divider, hover month arrows, Up Next card,
 * editable focus timer, 5m/15m/25m/50m presets, +1m/+5m while running.
 */
export function IslandCalendarPanel() {
  const [seconds, setSeconds] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [hoveredCal, setHoveredCal] = useState(false);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;

  return (
    <div className="flex w-full gap-[14px] p-[14px] text-white select-none">
      {/* Left: Calendar column (1.2 weight) */}
      <div
        onMouseEnter={() => setHoveredCal(true)}
        onMouseLeave={() => setHoveredCal(false)}
        className="flex w-[54%] flex-col justify-between"
      >
        <div>
          <div className="flex h-6 items-center justify-between">
            <span className="text-[12px] font-semibold">December 2026</span>
            <div
              className={`flex h-5 items-center rounded-full bg-white/[0.1] px-1 transition-opacity ${
                hoveredCal ? "opacity-100" : "opacity-0"
              }`}
            >
              <ChevronLeft className="h-3 w-3 text-white/80" />
              <ChevronRight className="h-3 w-3 text-white/80" />
            </div>
          </div>

          <div className="mt-1.5 grid grid-cols-7 gap-0.5 text-center text-[9.5px] tabular-nums">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <span key={d} className="text-[8.5px] text-white/40">
                {d}
              </span>
            ))}
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21].map(
              (day) => (
                <span
                  key={day}
                  className={`rounded-[4px] py-[3px] ${
                    day === 4
                      ? "bg-[#f5f5f7] font-semibold text-black"
                      : "text-white/78"
                  }`}
                >
                  {day}
                </span>
              )
            )}
          </div>
        </div>

        <div className="mt-2.5 rounded-[7px] bg-white/[0.06] px-2.5 py-1.5 text-left text-[10px] text-white/70">
          Up Next · Design Review, 17:00
        </div>
      </div>

      {/* Right: Focus Timer column (1.0 weight, 1px white/10 divider) */}
      <div className="flex flex-1 flex-col items-center justify-between border-l border-white/[0.1] pl-[14px]">
        <div className="text-[10px] text-white/45">{running ? "Focus running" : "Click to edit"}</div>

        <div className="my-1 text-[32px] font-semibold leading-none tabular-nums tracking-tight">
          {String(mins).padStart(2, "0")}:{String(rem).padStart(2, "0")}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setRunning((v) => !v)}
            className="flex h-8 items-center gap-1.5 rounded-full bg-white px-4 text-[11.5px] font-semibold text-black transition hover:bg-white/90"
          >
            {running ? <Pause className="h-3 w-3 fill-current" /> : <Play className="h-3 w-3 fill-current" />}
            <span>{running ? "Pause" : "Start"}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSeconds(25 * 60);
            }}
            aria-label="Reset"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/[0.1] text-white/75 hover:bg-white/[0.18]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="mt-2 flex items-center gap-1 text-[10px]">
          {running ? (
            <>
              <button
                type="button"
                onClick={() => setSeconds((s) => s + 60)}
                className="rounded-[6px] bg-white/[0.1] px-2 py-0.5 text-white/85 hover:bg-white/[0.18]"
              >
                +1m
              </button>
              <button
                type="button"
                onClick={() => setSeconds((s) => s + 300)}
                className="rounded-[6px] bg-white/[0.1] px-2 py-0.5 text-white/85 hover:bg-white/[0.18]"
              >
                +5m
              </button>
            </>
          ) : (
            [5, 15, 25, 50].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setSeconds(m * 60)}
                className={`rounded-[6px] px-1.5 py-0.5 transition ${
                  mins === m && rem === 0
                    ? "bg-white/22 text-white font-medium"
                    : "text-white/55 hover:bg-white/10 hover:text-white"
                }`}
              >
                {m}m
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Exact port of ClipboardPanel from bloom-mac/Sources/BloomIsland/Clipboard/ClipboardPanel.swift.
 */
export function IslandClipboardPanel() {
  const [query, setQuery] = useState("");
  const [paused, setPaused] = useState(false);
  const [pinned, setPinned] = useState<string[]>(["1"]);
  const [entries, setEntries] = useState([
    { id: "1", text: "shasum -a 256 -c SHA256SUMS", meta: "Terminal · 2m" },
    { id: "2", text: "https://github.com/little-systems/bloom-mac-releases", meta: "Safari · 8m" },
    { id: "3", text: "scripts/bundle.sh debug", meta: "Xcode · 14m" },
  ]);

  const filtered = entries.filter((e) => e.text.toLowerCase().includes(query.toLowerCase()));

  return (
    <div className="w-full space-y-2.5 p-[14px] text-left text-white select-none">
      <div className="flex items-center justify-between">
        <span className="text-[13px] font-semibold">Clipboard History</span>
        <button
          type="button"
          onClick={() => setPaused((v) => !v)}
          title={paused ? "Resume Clipboard History" : "Pause Clipboard History"}
          className="flex h-6 w-6 items-center justify-center rounded-full bg-white/[0.12] text-white hover:bg-white/[0.2]"
        >
          {paused ? <Play className="h-3 w-3 fill-current" /> : <Pause className="h-3 w-3 fill-current" />}
        </button>
      </div>

      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search clipboard"
        className="w-full rounded-md border border-white/[0.14] bg-white/[0.06] px-2.5 py-1 text-[11.5px] text-white placeholder:text-white/40 focus:border-[#2997ff] focus:outline-none"
      />

      {paused && (
        <div className="text-[11px] text-white/55">Clipboard history is paused</div>
      )}

      <div className="max-h-[136px] space-y-0.5 overflow-y-auto">
        {filtered.map((entry) => {
          const isPinned = pinned.includes(entry.id);
          return (
            <div
              key={entry.id}
              className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 hover:bg-white/[0.08]"
            >
              <div className="min-w-0">
                <div className="truncate font-mono-tech text-[11px] text-white/90">{entry.text}</div>
                <div className="text-[9.5px] text-white/45">{entry.meta}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  setPinned((prev) =>
                    isPinned ? prev.filter((id) => id !== entry.id) : [...prev, entry.id]
                  )
                }
                className={`p-1 ${isPinned ? "text-[#2997ff]" : "text-white/35 hover:text-white"}`}
              >
                <Pin className="h-3 w-3" />
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between text-[11px]">
        <span className="font-mono-tech tabular-nums text-white/55">{entries.length}</span>
        <button
          type="button"
          onClick={() => setEntries([])}
          disabled={entries.length === 0}
          className="rounded-full bg-white/[0.12] px-2.5 py-0.5 text-[11px] font-medium text-white disabled:opacity-35 hover:bg-white/[0.2]"
        >
          Clear All
        </button>
      </div>
    </div>
  );
}

function MiniSparkline({ points }: { points: number[] }) {
  const w = 44;
  const h = 12;
  const d = points
    .map((v, i) => {
      const x = (i / Math.max(1, points.length - 1)) * w;
      const y = h - Math.max(0.08, Math.min(1, v)) * (h - 2) - 1;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={d} fill="none" stroke="#85C7FF" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * Exact port of SystemStatsPanel from bloom-mac/Sources/BloomIsland/Stats/SystemStatsPanel.swift:
 * 344 x 184, 11pt padding, 7pt gap, 2x2 grid of 65pt-tall rounded-9px tiles with live-ticking #85C7FF sparklines.
 */
export function IslandStatsPanel() {
  const [cpuSeries, setCpuSeries] = useState([0.16, 0.22, 0.14, 0.28, 0.19, 0.14]);
  const [memSeries, setMemSeries] = useState([0.45, 0.46, 0.48, 0.47, 0.46, 0.47]);
  const [netSeries, setNetSeries] = useState([0.14, 0.36, 0.22, 0.62, 0.38, 0.48]);
  const [downRate, setDownRate] = useState(2.4);
  const [upRate, setUpRate] = useState(340);

  useEffect(() => {
    const id = window.setInterval(() => {
      setCpuSeries((prev) => {
        const next = Math.max(0.08, Math.min(0.42, prev[prev.length - 1] + (Math.random() - 0.48) * 0.12));
        return [...prev.slice(1), next];
      });
      setMemSeries((prev) => {
        const next = Math.max(0.43, Math.min(0.54, prev[prev.length - 1] + (Math.random() - 0.5) * 0.02));
        return [...prev.slice(1), next];
      });
      setNetSeries((prev) => {
        const next = Math.max(0.1, Math.min(0.88, 0.2 + Math.random() * 0.58));
        return [...prev.slice(1), next];
      });
      setDownRate(+(1.1 + Math.random() * 2.8).toFixed(1));
      setUpRate(Math.round(180 + Math.random() * 320));
    }, 2000);
    return () => window.clearInterval(id);
  }, []);

  const cpuPct = Math.round(cpuSeries[cpuSeries.length - 1] * 100);
  const memGb = (memSeries[memSeries.length - 1] * 24).toFixed(1);

  return (
    <div className="w-full space-y-[7px] p-[11px] text-left text-white select-none">
      <div className="flex items-center justify-between px-0.5">
        <span className="text-[13px] font-semibold">System Stats</span>
        <span className="font-mono-tech text-[11px] tabular-nums text-white/75">Every 2s</span>
      </div>

      <div className="grid grid-cols-2 gap-[7px]">
        <div className="flex h-[65px] flex-col justify-between rounded-[9px] bg-white/[0.07] px-[9px] py-[7px]">
          <div className="flex items-center justify-between text-white/85">
            <span className="flex items-center gap-1 text-[11px] font-medium">
              <Cpu className="h-2.5 w-2.5" /> CPU
            </span>
            <MiniSparkline points={cpuSeries} />
          </div>
          <div className="text-[18px] font-semibold leading-none tabular-nums">{cpuPct}%</div>
        </div>

        <div className="flex h-[65px] flex-col justify-between rounded-[9px] bg-white/[0.07] px-[9px] py-[7px]">
          <div className="flex items-center justify-between text-white/85">
            <span className="flex items-center gap-1 text-[11px] font-medium">
              <MemoryStick className="h-2.5 w-2.5" /> Memory used
            </span>
            <MiniSparkline points={memSeries} />
          </div>
          <div>
            <div className="text-[16px] font-semibold leading-tight tabular-nums">{memGb} GB</div>
            <div className="text-[10px] tabular-nums text-white/70">of 24 GB</div>
          </div>
        </div>

        <div className="flex h-[65px] flex-col justify-between rounded-[9px] bg-white/[0.07] px-[9px] py-[7px]">
          <div className="flex items-center justify-between text-white/85">
            <span className="flex items-center gap-1 text-[11px] font-medium">
              <HardDrive className="h-2.5 w-2.5" /> Disk free
            </span>
            <div className="h-1.5 w-10 overflow-hidden rounded-full bg-white/15">
              <div className="h-full w-[61%] rounded-full bg-[#85C7FF]" />
            </div>
          </div>
          <div>
            <div className="text-[16px] font-semibold leading-tight tabular-nums">312 GB</div>
            <div className="text-[10px] tabular-nums text-white/70">of 512 GB</div>
          </div>
        </div>

        <div className="flex h-[65px] flex-col justify-between rounded-[9px] bg-white/[0.07] px-[9px] py-[7px]">
          <div className="flex items-center justify-between text-white/85">
            <span className="flex items-center gap-1 text-[11px] font-medium">
              <Network className="h-2.5 w-2.5" /> Network
            </span>
            <MiniSparkline points={netSeries} />
          </div>
          <div className="flex items-center gap-2 font-mono-tech text-[11px] font-semibold tabular-nums">
            <span className="flex items-center gap-0.5">
              <ArrowDown className="h-2.5 w-2.5 text-[#85C7FF]" />
              {downRate}M
            </span>
            <span className="flex items-center gap-0.5 text-white/75">
              <ArrowUp className="h-2.5 w-2.5" />
              {upRate}K
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
