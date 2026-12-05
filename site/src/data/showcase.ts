import type { AppMixerChannel, DeviceShowcaseItem, TrackItem } from "../types/bloom";

export const TRACKS: TrackItem[] = [
  {
    id: "midnight-glass",
    title: "Midnight Refraction",
    artist: "Little Systems Radio",
    album: "Liquid Glass Sessions",
    duration: 214,
    gradient: "linear-gradient(135deg, #3b82f6 0%, #a855f7 52%, #ec4899 100%)",
    accent: "#a855f7",
    queue: "1 / 12",
    lyrics: [
      { time: 0, line: "Soft light bending through the camera line" },
      { time: 4, line: "Continuous curves where the bezel meets glass" },
      { time: 8, line: "Five bands breathing on a silent spring" },
      { time: 12, line: "Detaching in a single fluid drop" },
      { time: 16, line: "Every note anchored, nothing in the way" },
      { time: 20, line: "Calm at rest, alive when you reach" },
    ],
  },
  {
    id: "cupertino-rain",
    title: "Glass & Rain",
    artist: "Kaito Nakamura",
    album: "Nocturne 27",
    duration: 196,
    gradient: "linear-gradient(135deg, #06b6d4 0%, #2563eb 55%, #1e1b4b 100%)",
    accent: "#38bdf8",
    queue: "2 / 12",
    lyrics: [
      { time: 0, line: "Raindrops tracing down the dark display" },
      { time: 4, line: "Trackpad haptics on a quiet swipe" },
      { time: 8, line: "Music tucked neatly in a side bubble" },
      { time: 12, line: "Waiting for the next track to flip" },
      { time: 16, line: "Zero clutter on an empty Space" },
    ],
  },
  {
    id: "amber-focus",
    title: "Twenty-Five Minutes",
    artist: "Sora & Sol",
    album: "Deep Work Vol. 4",
    duration: 248,
    gradient: "linear-gradient(135deg, #f59e0b 0%, #ef4444 55%, #7c2d12 100%)",
    accent: "#fb923c",
    queue: "3 / 12",
    lyrics: [
      { time: 0, line: "Timer steady while the MacBook sleeps" },
      { time: 4, line: "Up next waiting in the split-view glow" },
      { time: 8, line: "One more minute, or five to finish strong" },
      { time: 12, line: "Everything local, nothing phoning home" },
    ],
  },
];

export const INITIAL_MIXER_CHANNELS: AppMixerChannel[] = [
  { id: "music", name: "Apple Music", volume: 82, muted: false, output: "MacBook Pro Speakers", accent: "#fb7185" },
  { id: "safari", name: "Safari", volume: 64, muted: false, output: "MacBook Pro Speakers", accent: "#38bdf8" },
  { id: "discord", name: "Discord", volume: 48, muted: false, output: "AirPods Pro", accent: "#818cf8" },
];

export const AUDIO_OUTPUTS = [
  "MacBook Pro Speakers",
  "AirPods Pro",
  "Studio Display Audio",
  "USB-C DAC",
];

export const SHOWCASE_DEVICES: DeviceShowcaseItem[] = [
  { id: "stem-buds", name: "AirPods Pro", category: "Bluetooth Audio", battery: 92, detail: "L 92% · R 90% · Case 100%" },
  { id: "headphones", name: "Studio Over-Ear", category: "Bluetooth Audio", battery: 78, detail: "Connected · ANC On" },
  { id: "keyboard", name: "Magic Keyboard", category: "Input", battery: 84, detail: "Bluetooth Low Energy" },
  { id: "mouse", name: "Precision Mouse", category: "Input", battery: 67, detail: "Bluetooth Low Energy" },
  { id: "controller", name: "Game Controller", category: "Controller", battery: 54, detail: "Wireless Paired" },
  { id: "ssd", name: "NVMe Scratch SSD", category: "USB-C Storage", battery: null, detail: "Mounted · APFS" },
  { id: "microphone", name: "Studio USB Mic", category: "Audio Input", battery: null, detail: "48 kHz · Active Input" },
  { id: "speaker", name: "Desk Speaker", category: "Bluetooth Audio", battery: 100, detail: "Connected" },
  { id: "watch", name: "Smart Watch", category: "Wearable", battery: 88, detail: "Nearby" },
  { id: "webcam", name: "4K Desk Camera", category: "USB Video", battery: null, detail: "Ready" },
  { id: "round-buds", name: "Compact Earbuds", category: "Bluetooth Audio", battery: 71, detail: "Connected" },
  { id: "flash-drive", name: "USB-C Flash Drive", category: "Removable", battery: null, detail: "Mounted" },
];
