export interface DemoLyricLine {
  time: number;
  text: string;
}

export interface DemoTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  sourceName: string;
  durationSec: number;
  initialElapsedSec: number;
  coverVariant: "glass" | "amber" | "violet";
  lyrics: DemoLyricLine[];
}

export const DEMO_TRACKS: DemoTrack[] = [
  {
    id: "track-1",
    title: "Midnight Telemetry",
    artist: "Kaito & The Quiet Machine",
    album: "Glass Horizon",
    sourceName: "Apple Music",
    durationSec: 234,
    initialElapsedSec: 46,
    coverVariant: "glass",
    lyrics: [
      { time: 18, text: "Soft green LEDs across the desk" },
      { time: 28, text: "Fans drop low while the city sleeps" },
      { time: 38, text: "Every frame settles right into place" },
      { time: 45, text: "Just a quiet glass edge in the dark" },
      { time: 52, text: "Holding the rhythm without a sound" },
      { time: 60, text: "Signals drift through the midnight air" },
      { time: 69, text: "Nothing steals focus from the page" },
      { time: 78, text: "Only what matters, right when you look" },
      { time: 88, text: "And then it folds back into the bezel" },
      { time: 98, text: "Static hums beneath the keys" },
      { time: 107, text: "A thousand lines and none in the way" },
      { time: 116, text: "Midnight telemetry, steady and slow" },
      { time: 125, text: "Numbers glowing like a distant shore" },
      { time: 134, text: "Every window waiting for its turn" },
      { time: 143, text: "Hold the moment, let the rest go dim" },
      { time: 152, text: "Soft green LEDs across the desk" },
      { time: 161, text: "Fans drop low while the city sleeps" },
      { time: 171, text: "Signals drift through the midnight air" },
      { time: 180, text: "Only what matters, right when you look" },
      { time: 190, text: "Morning creeps in at the edge of the screen" },
      { time: 200, text: "Close the lid and the glow stays on" },
      { time: 210, text: "And then it folds back into the bezel" },
    ],
  },
  {
    id: "track-2",
    title: "Copper & Rain",
    artist: "Sora Watanabe",
    album: "Late Autumn Tape",
    sourceName: "Spotify",
    durationSec: 198,
    initialElapsedSec: 64,
    coverVariant: "amber",
    lyrics: [
      { time: 42, text: "Streetlights blur on the studio glass" },
      { time: 51, text: "Warm analog hum through cedar walls" },
      { time: 61, text: "Counting the beats in copper and rain" },
      { time: 70, text: "Every chord opens up like spring" },
      { time: 79, text: "Floating right above the noise" },
      { time: 89, text: "Stay here a little longer tonight" },
      { time: 99, text: "Tape hiss settles into the room" },
      { time: 109, text: "Rain keeps time against the pane" },
      { time: 119, text: "Counting the beats in copper and rain" },
      { time: 130, text: "Every chord opens up like spring" },
      { time: 141, text: "Coffee cold beside the board" },
      { time: 152, text: "One more take before the light" },
      { time: 163, text: "Stay here a little longer tonight" },
    ],
  },
  {
    id: "track-3",
    title: "Nocturne in 120Hz",
    artist: "Nadia Velasquez",
    album: "Silicon Studies",
    sourceName: "Apple Music",
    durationSec: 262,
    initialElapsedSec: 102,
    coverVariant: "violet",
    lyrics: [
      { time: 82, text: "Zero friction, zero wasted frames" },
      { time: 92, text: "Weightless curves along the top rail" },
      { time: 100, text: "Every spring finds home without a tremor" },
      { time: 109, text: "Light refracts across the dark glass" },
      { time: 118, text: "Built for the machines we love" },
      { time: 128, text: "Sixty frames, then twice as many" },
      { time: 138, text: "Motion settles where the eye expects" },
      { time: 148, text: "Weightless curves along the top rail" },
      { time: 159, text: "Every spring finds home without a tremor" },
      { time: 170, text: "Light refracts across the dark glass" },
      { time: 181, text: "Built for the machines we love" },
    ],
  },
];

export interface DemoSoundApp {
  id: string;
  name: string;
  volume: number;
  muted: boolean;
  output: string;
}

export const DEMO_SOUND_APPS: DemoSoundApp[] = [
  { id: "music", name: "Apple Music", volume: 0.78, muted: false, output: "AirPods Pro" },
  { id: "arc", name: "Safari", volume: 0.45, muted: false, output: "MacBook Pro Speakers" },
];

export interface DemoAgentSession {
  id: string;
  agent: "claude" | "codex" | "opencode";
  agentName: string;
  logo: string;
  project: string;
  kind: "attention" | "working" | "ready";
  status: string;
  requestKind?: "permission" | "question";
  requestSummary: string;
  commandPreview: string;
  elapsedSec: number;
  waiting: number;
}

export const DEMO_AGENT_SESSIONS: DemoAgentSession[] = [
  {
    id: "agent-claude",
    agent: "claude",
    agentName: "Claude Code",
    logo: "/agents/claude.svg",
    project: "bloom-mac",
    kind: "attention",
    status: "Needs approval",
    requestKind: "permission",
    requestSummary: "Run a command",
    commandPreview: "/Users/you/Projects/bloom-mac/Sources/BloomIsland/IslandShape.swift",
    elapsedSec: 83,
    waiting: 0,
  },
  {
    id: "agent-codex",
    agent: "codex",
    agentName: "Codex",
    logo: "/agents/codex.svg",
    project: "bloom-mac",
    kind: "working",
    status: "Reading",
    requestSummary: "Reading the Island geometry tests",
    commandPreview: "Tests/BloomIslandTests/IslandGeometryTests.swift",
    elapsedSec: 83,
    waiting: 2,
  },
  {
    id: "agent-opencode",
    agent: "opencode",
    agentName: "OpenCode",
    logo: "/agents/opencode.svg",
    project: "bloom-dots",
    kind: "ready",
    status: "Response ready",
    requestSummary: "Finished the layout check",
    commandPreview: "All 14 layout assertions passed",
    elapsedSec: 125,
    waiting: 0,
  },
];

export interface DemoShelfItem {
  id: string;
  name: string;
  ext: string;
  size: string;
  accent: string;
}

export const INITIAL_SHELF_ITEMS: DemoShelfItem[] = [
  { id: "sh-1", name: "IslandShape.swift", ext: "SWIFT", size: "4.2 KB", accent: "#f97316" },
  { id: "sh-2", name: "Bloom-1.2.0.dmg", ext: "DMG", size: "13.1 MB", accent: "#38bdf8" },
  { id: "sh-3", name: "release-notes.md", ext: "MD", size: "2.8 KB", accent: "#a78bfa" },
];

export interface DemoClipboardItem {
  id: string;
  kind: "text" | "file";
  preview: string;
  /** Minutes since it was copied. */
  ageMin: number;
  pinned?: boolean;
}

export const INITIAL_CLIPBOARD_ITEMS: DemoClipboardItem[] = [
  {
    id: "cb-1",
    kind: "text",
    preview: "static let extent: CGFloat = 1.5286649",
    ageMin: 1,
    pinned: true,
  },
  {
    id: "cb-2",
    kind: "text",
    preview: "9c6a2fc9397165991d4d6b711c2fac7cab215fc63d7d9f312012324d26865204",
    ageMin: 4,
  },
  {
    id: "cb-3",
    kind: "text",
    preview: "https://github.com/little-systems/bloom-mac-releases",
    ageMin: 12,
  },
  {
    id: "cb-4",
    kind: "file",
    preview: "Bloom-1.2.0.dmg",
    ageMin: 26,
  },
];

export interface DemoDevice {
  id: string;
  name: string;
  /** Connected Devices section. */
  section: "audio" | "accessories";
  /** The row's detail line in the panel. */
  detail: string;
  battery: number;
  secondaryBattery?: { left: number; right: number; casePct: number };
  connected: boolean;
  still: string;
  playAnim: string;
  leaveAnim: string;
}

export const DEMO_DEVICES: DemoDevice[] = [
  {
    id: "stem-buds",
    name: "AirPods Pro",
    section: "audio",
    detail: "Bluetooth",
    battery: 92,
    secondaryBattery: { left: 92, right: 94, casePct: 78 },
    connected: true,
    still: "/devices/stem-buds.png",
    playAnim: "/devices/stem-buds-play.webp",
    leaveAnim: "/devices/stem-buds-leave.webp",
  },
  {
    id: "headphones",
    name: "Studio Headphones",
    section: "audio",
    detail: "Bluetooth",
    battery: 81,
    connected: true,
    still: "/devices/headphones.png",
    playAnim: "/devices/headphones-play.webp",
    leaveAnim: "/devices/headphones-leave.webp",
  },
  {
    id: "controller",
    name: "Wireless Controller",
    section: "accessories",
    detail: "Bluetooth",
    battery: 64,
    connected: false,
    still: "/devices/controller.png",
    playAnim: "/devices/controller-play.webp",
    leaveAnim: "/devices/controller-leave.webp",
  },
  {
    id: "mouse",
    name: "Magic Mouse",
    section: "accessories",
    detail: "Bluetooth",
    battery: 73,
    connected: true,
    still: "/devices/mouse.png",
    playAnim: "/devices/mouse-play.webp",
    leaveAnim: "/devices/mouse-leave.webp",
  },
];

export const DEMO_CALENDAR_EVENTS = [
  { id: "ev-1", clock: "2:00 PM", title: "Bloom release check", color: "#0a84ff" },
  { id: "ev-2", clock: "4:30 PM", title: "Little Systems design sync", color: "#bf5af2" },
];
