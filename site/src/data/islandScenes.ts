export type PanelId =
  | "music"
  | "agent"
  | "shelf"
  | "calendar"
  | "clipboard"
  | "stats"
  | "devices";

export type FocalMode = "idle" | "music" | "agent" | "timer";
export type IslandSurfaceStyle = "black" | "glass";

export interface SystemHudCue {
  kind: "volume" | "brightness" | "keyboard";
  value: number;
  muted?: boolean;
}

export interface IslandScenePreset {
  id: string;
  label: string;
  focalMode: FocalMode;
  openPanel: PanelId | null;
  musicLayout?: "compact" | "classic";
  showsLyrics?: boolean;
  detachedLyrics?: boolean;
  soundOpen?: boolean;
  showBubbles?: boolean;
  hudCue?: SystemHudCue | null;
  deviceCueId?: string | null;
  powerCue?: boolean;
}

export const ISLAND_SCENES: IslandScenePreset[] = [
  {
    id: "resting",
    label: "At rest",
    focalMode: "music",
    openPanel: null,
    showBubbles: true,
    detachedLyrics: false,
  },
  {
    id: "music-compact",
    label: "Now Playing",
    focalMode: "music",
    openPanel: "music",
    musicLayout: "compact",
    showsLyrics: false,
    soundOpen: false,
    detachedLyrics: false,
  },
  {
    id: "music-classic",
    label: "Classic & Mixer",
    focalMode: "music",
    openPanel: "music",
    musicLayout: "classic",
    showsLyrics: false,
    soundOpen: true,
    detachedLyrics: false,
  },
  {
    id: "lyrics-drop",
    label: "Lyrics Drop",
    focalMode: "music",
    openPanel: null,
    showsLyrics: false,
    detachedLyrics: true,
    showBubbles: true,
  },
  {
    id: "agent-alert",
    label: "Coding Agents",
    focalMode: "agent",
    openPanel: "agent",
    showBubbles: true,
    detachedLyrics: false,
  },
  {
    id: "bubbles-deck",
    label: "Stacked Bubbles",
    focalMode: "agent",
    openPanel: null,
    showBubbles: true,
    detachedLyrics: false,
  },
  {
    id: "shelf",
    label: "File Shelf",
    focalMode: "music",
    openPanel: "shelf",
    detachedLyrics: false,
  },
  {
    id: "calendar",
    label: "Calendar & Timer",
    focalMode: "timer",
    openPanel: "calendar",
    detachedLyrics: false,
  },
  {
    id: "clipboard",
    label: "Clipboard",
    focalMode: "music",
    openPanel: "clipboard",
    detachedLyrics: false,
  },
  {
    id: "stats",
    label: "System Stats",
    focalMode: "music",
    openPanel: "stats",
    detachedLyrics: false,
  },
  {
    id: "devices",
    label: "Connected Devices",
    focalMode: "music",
    openPanel: "devices",
    detachedLyrics: false,
  },
];
