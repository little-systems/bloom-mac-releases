import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  Check,
  ChevronUp,
  Laptop,
  MessageSquareQuote,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Speaker,
  Volume1,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { AppMixerChannel, TrackItem } from "../../types/bloom";
import { AUDIO_OUTPUTS } from "../../data/showcase";
import { PrecisionSlider } from "../PrecisionSlider";
import { AlbumArtwork } from "../AlbumArtwork";
import { VisualizerBars } from "./VisualizerBars";

interface IslandMusicPanelProps {
  track: TrackItem;
  flipDir: 1 | -1;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  elapsed: number;
  onSeek: (sec: number) => void;
  layout: "compact" | "classic";
  onToggleLayout: () => void;
  lyricsDetached: boolean;
  onToggleLyrics: () => void;
  mixerChannels: AppMixerChannel[];
  onUpdateChannel: (id: string, patch: Partial<AppMixerChannel>) => void;
  macVolume: number;
  onMacVolumeChange: (v: number) => void;
  soundOpen?: boolean;
  onToggleSoundOpen?: () => void;
}

function formatTime(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, "0")}`;
}

/**
 * Exact port of CompactPlayer, ClassicPlayer, and SoundDropdown from
 * bloom-mac/Sources/BloomIsland/Music/MusicViews.swift & Sound/SoundDropdown.swift.
 */
export function IslandMusicPanel({
  track,
  flipDir,
  isPlaying,
  onTogglePlay,
  onPrev,
  onNext,
  elapsed,
  onSeek,
  layout,
  onToggleLayout,
  lyricsDetached,
  onToggleLyrics,
  mixerChannels,
  onUpdateChannel,
  macVolume,
  onMacVolumeChange,
  soundOpen: controlledSoundOpen,
  onToggleSoundOpen,
}: IslandMusicPanelProps) {
  const [localSoundOpen, setLocalSoundOpen] = useState(false);
  const soundOpen = controlledSoundOpen ?? localSoundOpen;
  const setSoundOpen = (val: boolean | ((prev: boolean) => boolean)) => {
    if (onToggleSoundOpen) {
      const next = typeof val === "function" ? val(soundOpen) : val;
      if (next !== soundOpen) onToggleSoundOpen();
    } else {
      setLocalSoundOpen(val);
    }
  };
  const [openOutputKey, setOpenOutputKey] = useState<string | null>(null);
  const [macOutput, setMacOutput] = useState(AUDIO_OUTPUTS[0]);
  const [hoverViz, setHoverViz] = useState(false);

  const VolumeGlyph = macVolume === 0 ? VolumeX : macVolume < 50 ? Volume1 : Volume2;
  const musicApp = mixerChannels[0];

  const renderSoundDropdown = (showsMac: boolean) => (
    <AnimatePresence initial={false}>
      {soundOpen && (
        <motion.div
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="overflow-hidden"
        >
          <div className="mt-1.5 border-t border-white/[0.1] pt-1 text-white">
            {/* Mac row (Compact only, matches SoundDropdown.showsMac) */}
            {showsMac && (
              <div>
                <div className="flex h-[30px] items-center gap-2.5">
                  <Volume2 className="h-3 w-3 w-[18px] shrink-0 text-white/60" />
                  <PrecisionSlider
                    value={macVolume}
                    onChange={onMacVolumeChange}
                    ariaLabel="This Mac volume"
                    compact
                  />
                  <button
                    type="button"
                    onClick={() => setOpenOutputKey(openOutputKey === "mac" ? null : "mac")}
                    title="Audio output"
                    className="flex h-[22px] w-[22px] shrink-0 items-center justify-center text-white/70 hover:text-white"
                  >
                    {openOutputKey === "mac" ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <Speaker className="h-3 w-3" />
                    )}
                  </button>
                </div>
                {openOutputKey === "mac" && (
                  <div className="pb-1 pl-1">
                    {AUDIO_OUTPUTS.map((dev) => (
                      <button
                        key={dev}
                        type="button"
                        onClick={() => {
                          setMacOutput(dev);
                          setOpenOutputKey(null);
                        }}
                        className="flex h-[24px] w-full items-center gap-2 text-left text-[11.5px] text-white/85 hover:text-white"
                      >
                        <Check
                          className={`h-2.5 w-3 shrink-0 ${
                            macOutput === dev ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <Speaker className="h-2.5 w-3.5 shrink-0 text-white/60" />
                        <span className="truncate">{dev}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Playing app row (matches SoundDropdown.appRow) */}
            {musicApp && (
              <div>
                <div className="flex h-[30px] items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onUpdateChannel(musicApp.id, { muted: !musicApp.muted })}
                    title={`Mute ${musicApp.name}`}
                    className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] bg-white/15 text-[9px] font-bold"
                  >
                    <span className={musicApp.muted ? "opacity-35" : ""}>♪</span>
                  </button>
                  <PrecisionSlider
                    value={musicApp.muted ? 0 : musicApp.volume}
                    onChange={(v) => onUpdateChannel(musicApp.id, { volume: v, muted: false })}
                    ariaLabel={`${musicApp.name} volume`}
                    compact
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setOpenOutputKey(openOutputKey === musicApp.id ? null : musicApp.id)
                    }
                    title={`${musicApp.name} output`}
                    className={`flex h-[22px] w-[22px] shrink-0 items-center justify-center ${
                      musicApp.output !== AUDIO_OUTPUTS[0]
                        ? "text-[#007AFF]"
                        : "text-white/70 hover:text-white"
                    }`}
                  >
                    {openOutputKey === musicApp.id ? (
                      <ChevronUp className="h-3 w-3" />
                    ) : (
                      <Speaker className="h-3 w-3" />
                    )}
                  </button>
                </div>

                {openOutputKey === musicApp.id && (
                  <div className="pb-1 pl-1">
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateChannel(musicApp.id, { output: AUDIO_OUTPUTS[0] });
                        setOpenOutputKey(null);
                      }}
                      className="flex h-[24px] w-full items-center gap-2 text-left text-[11.5px] text-white/85 hover:text-white"
                    >
                      <Check
                        className={`h-2.5 w-3 shrink-0 ${
                          musicApp.output === AUDIO_OUTPUTS[0] ? "opacity-100" : "opacity-0"
                        }`}
                      />
                      <Laptop className="h-2.5 w-3.5 shrink-0 text-white/60" />
                      <span>System Output</span>
                    </button>
                    {AUDIO_OUTPUTS.map((dev) => (
                      <button
                        key={dev}
                        type="button"
                        onClick={() => {
                          onUpdateChannel(musicApp.id, { output: dev });
                          setOpenOutputKey(null);
                        }}
                        className="flex h-[24px] w-full items-center gap-2 text-left text-[11.5px] text-white/85 hover:text-white"
                      >
                        <Check
                          className={`h-2.5 w-3 shrink-0 ${
                            musicApp.output === dev ? "opacity-100" : "opacity-0"
                          }`}
                        />
                        <Speaker className="h-2.5 w-3.5 shrink-0 text-white/60" />
                        <span className="truncate">{dev}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  // VisualizerOutput: turns into audio-output picker under the pointer (matches MusicViews.swift)
  const renderVisualizerOutput = (heightPx: number) => (
    <button
      type="button"
      onMouseEnter={() => setHoverViz(true)}
      onMouseLeave={() => setHoverViz(false)}
      onClick={() => {
        setSoundOpen(true);
        setOpenOutputKey("mac");
      }}
      title="Audio output"
      className="flex h-6 w-8 shrink-0 items-center justify-center rounded-md transition hover:bg-white/10"
    >
      {hoverViz ? (
        <Speaker className="h-3.5 w-3.5 text-white/85" />
      ) : (
        <VisualizerBars isPlaying={isPlaying} accent={track.accent} height={heightPx} />
      )}
    </button>
  );

  // CLASSIC LAYOUT (360 x 144, 16pt horizontal padding, 96pt artwork)
  if (layout === "classic") {
    return (
      <div className="w-full px-4 py-3 text-white select-none">
        <div className="flex items-center gap-[22px]">
          <button
            type="button"
            onClick={onToggleLayout}
            title="Show compact layout"
            className="cover-flip-stage group shrink-0 cursor-pointer focus:outline-none"
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={track.id}
                initial={{ rotateY: flipDir * 90, opacity: 0.4 }}
                animate={{ rotateY: 0, opacity: 1 }}
                exit={{ rotateY: flipDir * -90, opacity: 0.4 }}
                transition={{ duration: 0.3, ease: "easeInOut" }}
                className="h-[96px] w-[96px] overflow-hidden rounded-[12px] shadow-lg ring-1 ring-white/15 transition-transform duration-150 group-hover:scale-[1.05] group-active:scale-95"
              >
                <AlbumArtwork trackId={track.id} />
              </motion.div>
            </AnimatePresence>
          </button>

          <div className="flex h-[96px] min-w-0 flex-1 flex-col justify-between">
            {/* Title + VisualizerOutput */}
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-[14.5px] font-semibold leading-tight tracking-[-0.015em]">
                  {track.title}
                </div>
                <div className="mt-0.5 truncate text-[12px] text-white/60">{track.artist}</div>
              </div>
              {renderVisualizerOutput(18)}
            </div>

            {/* Plain native transport glyphs (24pt spacing) */}
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={onPrev}
                aria-label="Previous"
                className="text-white/85 transition hover:text-white active:scale-90"
              >
                <SkipBack className="h-4 w-4 fill-current" />
              </button>
              <button
                type="button"
                onClick={onTogglePlay}
                aria-label={isPlaying ? "Pause" : "Play"}
                className="text-white transition hover:scale-105 active:scale-90"
              >
                {isPlaying ? (
                  <Pause className="h-[22px] w-[22px] fill-current" />
                ) : (
                  <Play className="h-[22px] w-[22px] fill-current" />
                )}
              </button>
              <button
                type="button"
                onClick={onNext}
                aria-label="Next"
                className="text-white/85 transition hover:text-white active:scale-90"
              >
                <SkipForward className="h-4 w-4 fill-current" />
              </button>
            </div>

            {/* Bottom Mac volume slider + Sound chevron + Lyrics button */}
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setSoundOpen((v) => !v)}
                title="Per-app sound"
                className="text-white/65 hover:text-white"
              >
                <VolumeGlyph className="h-3.5 w-3.5" />
              </button>
              <PrecisionSlider
                value={macVolume}
                onChange={onMacVolumeChange}
                ariaLabel="System volume"
                compact
              />
              <button
                type="button"
                onClick={onToggleLyrics}
                title="Lyrics"
                className={`transition ${
                  lyricsDetached ? "text-[#007AFF]" : "text-white/65 hover:text-white"
                }`}
              >
                <MessageSquareQuote className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
        {renderSoundDropdown(false)}
      </div>
    );
  }

  // COMPACT LAYOUT (300 x 160, 16pt inset, 50pt artwork)
  return (
    <div className="w-full p-4 text-white select-none">
      {/* Row 1: 50pt artwork + Title/Artist + 16pt VisualizerOutput */}
      <div className="flex h-[50px] items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleLayout}
          title="Show classic layout"
          className="cover-flip-stage group shrink-0 cursor-pointer focus:outline-none"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={track.id}
              initial={{ rotateY: flipDir * 90, opacity: 0.4 }}
              animate={{ rotateY: 0, opacity: 1 }}
              exit={{ rotateY: flipDir * -90, opacity: 0.4 }}
              transition={{ duration: 0.3, ease: "easeInOut" }}
              className="h-[50px] w-[50px] overflow-hidden rounded-[10px] shadow ring-1 ring-white/15 transition-transform duration-150 group-hover:scale-[1.04] group-active:scale-95"
            >
              <AlbumArtwork trackId={track.id} />
            </motion.div>
          </AnimatePresence>
        </button>

        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-bold leading-tight tracking-[-0.015em]">
            {track.title}
          </div>
          <div className="mt-0.5 truncate text-[12px] text-white/60">{track.artist}</div>
        </div>

        {renderVisualizerOutput(16)}
      </div>

      {/* Row 2: Progress rail + elapsed/remaining below */}
      <div className="mt-3">
        <PrecisionSlider
          min={0}
          max={track.duration}
          value={elapsed}
          onChange={onSeek}
          ariaLabel="Track position"
          compact
        />
        <div className="mt-0.5 flex items-center justify-between text-[10.5px] font-medium tabular-nums text-white/50">
          <span>{formatTime(elapsed)}</span>
          <span>-{formatTime(track.duration - elapsed)}</span>
        </div>
      </div>

      {/* Row 3: Plain transport glyphs between Lyrics (left) and Volume/Sound (right) */}
      <div className="mt-1.5 flex h-[34px] items-center justify-between">
        <button
          type="button"
          onClick={onToggleLyrics}
          title="Lyrics"
          className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
            lyricsDetached ? "text-[#007AFF]" : "text-white/65 hover:text-white"
          }`}
        >
          <MessageSquareQuote className="h-[15px] w-[15px]" />
        </button>

        <div className="flex items-center gap-5">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Previous"
            className="text-white/85 transition hover:text-white active:scale-90"
          >
            <SkipBack className="h-4 w-4 fill-current" />
          </button>
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? "Pause" : "Play"}
            className="text-white transition hover:scale-105 active:scale-90"
          >
            {isPlaying ? (
              <Pause className="h-[24px] w-[24px] fill-current" />
            ) : (
              <Play className="h-[24px] w-[24px] fill-current" />
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next"
            className="text-white/85 transition hover:text-white active:scale-90"
          >
            <SkipForward className="h-4 w-4 fill-current" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setSoundOpen((v) => !v)}
          title="Sound & per-app mixer"
          className={`flex h-7 w-7 items-center justify-center rounded-md transition ${
            soundOpen ? "text-white" : "text-white/65 hover:text-white"
          }`}
        >
          <VolumeGlyph className="h-[15px] w-[15px]" />
        </button>
      </div>

      {/* QueuePosition (only when reported) */}
      <div className="mt-1 text-center text-[10.5px] font-medium tabular-nums text-white/45">
        {track.queue}
      </div>

      {renderSoundDropdown(true)}
    </div>
  );
}
