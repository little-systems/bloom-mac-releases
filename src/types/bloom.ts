export type IslandStyleMode = "black" | "glass";
export type GlassMaterialChoice = "frosted" | "clear" | "custom";

export interface GlassAppearance {
  style: IslandStyleMode;
  material: GlassMaterialChoice;
  customFrost: number; // 0 (Clear) .. 100 (Frosted)
  darkness: number; // 0 .. 100
  spotlight: boolean;
}

export type IslandPanelId =
  | "resting"
  | "music"
  | "agents"
  | "controls"
  | "devices"
  | "shelf"
  | "calendar"
  | "clipboard"
  | "stats";

export type HudControlKind = "volume" | "brightness" | "keyboard";

export interface DeviceShowcaseItem {
  id: string;
  name: string;
  category: string;
  battery: number | null;
  detail: string;
}

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  duration: number;
  gradient: string;
  accent: string;
  queue: string;
  lyrics: { time: number; line: string }[];
}

export interface AppMixerChannel {
  id: string;
  name: string;
  volume: number; // 0..100
  muted: boolean;
  output: string;
  accent: string;
}
