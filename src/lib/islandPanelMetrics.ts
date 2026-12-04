/**
 * Panel sizes and small helpers from the bloom-mac Swift metrics (MusicMetrics, SoundDropdown, ShelfMetrics,
 * CalendarMetrics, SystemStatsPanel, ConnectedDevicesController, AgentRowMetrics).
 */
import type { DemoDevice } from "../data/bloomDemoData";

/** Panel content sizes (below the notch-height header), from the Swift metrics. */
export const MUSIC_METRICS = {
  compact: { width: 300, height: 2 * 16 + 50 + 24 + 44 + 2 * 10 },
  classic: { width: 360, height: 2 * 16 + 110 + 2 },
  lyrics: { width: 380, height: 44 + 160 },
  dropdownRow: 30,
  dropdownDevice: 24,
  dropdownPadding: 4,
};

export function soundDropdownHeight(rows: number, openDevices: number) {
  return rows * MUSIC_METRICS.dropdownRow + openDevices * MUSIC_METRICS.dropdownDevice + 2 * MUSIC_METRICS.dropdownPadding;
}

export const PANEL_SIZES = {
  agent: { width: 380, height: 190 },
  shelfEmpty: { width: 380, height: 94 },
  shelfItems: { width: 380, height: 166 },
  shelfOverflow: { width: 380, height: 180 },
  calendar: { width: 420, height: 217, radius: 26 },
  clipboard: { width: 380, height: 360 },
  stats: { width: 344, height: 184 },
  devices: { width: 354, radius: 24, min: 116, max: 266 },
} as const;

export const SHELF_METRICS = { tileWidth: 116, tileGap: 8, horizontalPadding: 14, capacity: 10 };

export function shelfPanelHeight(count: number) {
  if (count === 0) return PANEL_SIZES.shelfEmpty.height;
  const inner = PANEL_SIZES.shelfItems.width - 2 * SHELF_METRICS.horizontalPadding;
  const tiles = count * SHELF_METRICS.tileWidth + (count - 1) * SHELF_METRICS.tileGap;
  return tiles > inner ? PANEL_SIZES.shelfOverflow.height : PANEL_SIZES.shelfItems.height;
}

export function agentElapsedLabel(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  if (s < 60) return `${s}s`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}

export function calendarGrid(year: number, month: number) {
  const first = new Date(year, month, 1).getDay(); // Sunday first, as en-US
  const days = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = Array.from({ length: first }, () => null);
  for (let d = 1; d <= days; d++) cells.push(d);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function calendarRows(date = new Date()) {
  return calendarGrid(date.getFullYear(), date.getMonth()).length / 7;
}

/** `CalendarMetrics.height(rows:)` */
export function calendarPanelHeight(rows: number) {
  const calendar = 2 * 14 + 22 + 2 * 6 + 11 + (22 + 2) * rows + 24;
  const timer = 22 + 40 + 34 + 24 + 3 * 8 + 2 * 14;
  return Math.ceil(Math.max(calendar, timer));
}

export function devicesPanelHeight(devices: DemoDevice[]) {
  const sections = devicesBySection(devices);
  const rowH = 38;
  const labelH = 12;
  let content = 0;
  sections.forEach(([, list], i) => {
    content += labelH + 2 + list.length * rowH + (list.length - 1) * 2 + (i > 0 ? 8 : 0);
  });
  content += 4;
  return Math.min(PANEL_SIZES.devices.max, Math.max(PANEL_SIZES.devices.min, content + 40));
}

export function devicesBySection(devices: DemoDevice[]): [string, (DemoDevice | "mac")[]][] {
  const connected = devices.filter((d) => d.connected);
  const audio = connected.filter((d) => d.section === "audio");
  const accessories = connected.filter((d) => d.section === "accessories");
  const out: [string, (DemoDevice | "mac")[]][] = [["This Mac", ["mac"]]];
  if (audio.length) out.push(["Audio", audio]);
  if (accessories.length) out.push(["Accessories", accessories]);
  return out;
}

