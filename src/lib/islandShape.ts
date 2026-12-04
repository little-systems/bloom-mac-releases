/**
 * 1:1 TypeScript port of bloom-mac/Sources/BloomIsland/IslandShape.swift
 * and bloom-mac/Sources/BloomIsland/IslandGeometry.swift.
 */

export const CONTINUOUS_CORNER_EXTENT = 1.5286649;

export const ISLAND_LAYOUT = {
  notchWidth: 184,
  notchHeight: 32,
  notchCornerRadius: 10.34,
  topFilletRadius: 5.05,
  flare: 5.05 * CONTINUOUS_CORNER_EXTENT,
  restingRadius: 18,
  calendarRadius: 26,
  devicesRadius: 24,
  wing: 64,
  activityDetailHeight: 26,
  statusGap: 10,
  statusPadding: 12,
  bubbleSize: 30,
  bubbleGap: 4,
  bubbleRadius: 10,
  bubbleDeckStep: 6,
  bubbleDeckVisible: 3,
  bubbleDeckScale: 0.88,
  lyricsGap: 34,
  lyricsViewportWidth: 340,
  lyricsViewportHeight: 160,
  lyricsHeaderHeight: 44,
  lyricsGripInset: 8,
  lyricsPanelWidth: 380,
  lyricsPanelHeight: 204,
} as const;

type Pt = readonly [number, number];

const CORNER_SEGMENTS: ReadonlyArray<readonly [Pt, Pt, Pt]> = [
  [
    [-1.08849, 0],
    [-0.868407, 0],
    [-0.631494, 0.0749114],
  ],
  [
    [-0.372824, 0.16906],
    [-0.16906, 0.372824],
    [-0.0749114, 0.631494],
  ],
  [
    [0, 0.868407],
    [0, 1.08849],
    [0, CONTINUOUS_CORNER_EXTENT],
  ],
];

const fmt = (n: number) => (Math.abs(n) < 1e-4 ? "0" : Number(n.toFixed(3)).toString());

function mapPoint(
  cornerX: number,
  cornerY: number,
  inX: number,
  inY: number,
  outX: number,
  outY: number,
  r: number,
  p: Pt,
): [number, number] {
  const [x, y] = p;
  return [
    cornerX + (inX * -x + outX * y) * r,
    cornerY + (inY * -x + outY * y) * r,
  ];
}

function addContinuousCorner(
  cmds: string[],
  cornerX: number,
  cornerY: number,
  inX: number,
  inY: number,
  outX: number,
  outY: number,
  radius: number,
  isFirst = false,
): void {
  if (radius <= 0.01) {
    cmds.push(`${isFirst ? "M" : "L"}${fmt(cornerX)} ${fmt(cornerY)}`);
    return;
  }
  const startX = cornerX + inX * CONTINUOUS_CORNER_EXTENT * radius;
  const startY = cornerY + inY * CONTINUOUS_CORNER_EXTENT * radius;
  cmds.push(`${isFirst ? "M" : "L"}${fmt(startX)} ${fmt(startY)}`);
  for (const [c1, c2, end] of CORNER_SEGMENTS) {
    const [x1, y1] = mapPoint(cornerX, cornerY, inX, inY, outX, outY, radius, c1);
    const [x2, y2] = mapPoint(cornerX, cornerY, inX, inY, outX, outY, radius, c2);
    const [ex, ey] = mapPoint(cornerX, cornerY, inX, inY, outX, outY, radius, end);
    cmds.push(`C${fmt(x1)} ${fmt(y1)} ${fmt(x2)} ${fmt(y2)} ${fmt(ex)} ${fmt(ey)}`);
  }
}

export function buildAttachedIslandPath(
  bodyWidth: number,
  height: number,
  bottomRadius: number,
  flare = ISLAND_LAYOUT.flare,
): string {
  const w = Math.max(0, bodyWidth + 2 * flare);
  const h = Math.max(0, height);
  const f = Math.min(Math.max(0, flare), w / 4, h / 2);
  const fr = f / CONTINUOUS_CORNER_EXTENT;
  const bodyW = Math.max(0, w - 2 * f);
  const br = Math.min(Math.max(0, bottomRadius), bodyW / 2, Math.max(0, h - f));

  const cmds: string[] = [];
  cmds.push("M0 0");
  cmds.push(`L${fmt(w)} 0`);
  addContinuousCorner(cmds, w - f, 0, 1, 0, 0, 1, fr);
  addContinuousCorner(cmds, w - f, h, 0, -1, -1, 0, br);
  addContinuousCorner(cmds, f, h, 1, 0, 0, -1, br);
  addContinuousCorner(cmds, f, 0, 0, 1, -1, 0, fr);
  cmds.push("Z");
  return cmds.join(" ");
}

export function hoverSideWidth(content: number, wing: number): number {
  if (content <= 0) return wing;
  return wing === 0
    ? Math.ceil(content + 2 * ISLAND_LAYOUT.statusPadding)
    : Math.ceil(wing + content + ISLAND_LAYOUT.statusGap);
}

export function computeWingWidths(
  isHover: boolean,
  statusLeft: number,
  statusRight: number,
  leadingWing: number,
  trailingWing: number,
): { left: number; right: number } {
  if (!isHover || (statusLeft === 0 && statusRight === 0)) {
    return { left: leadingWing, right: trailingWing };
  }
  return {
    left: hoverSideWidth(statusLeft, leadingWing),
    right: hoverSideWidth(statusRight, trailingWing),
  };
}

export function computeShapeOffset(
  isOpen: boolean,
  leftWing: number,
  rightWing: number,
): number {
  if (isOpen) return 0;
  return (rightWing - leftWing) / 2;
}
