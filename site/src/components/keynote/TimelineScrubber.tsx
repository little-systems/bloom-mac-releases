import { Pause, Play, Volume2, VolumeX } from "lucide-react";
import { KEYNOTE_ACTS, type KeynoteAct } from "../../lib/keynote";

interface TimelineScrubberProps {
  progress: number;
  activeAct: KeynoteAct;
  isPlayingFilm: boolean;
  onToggleFilm: () => void;
  onJumpToAct: (index: number) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
}

/**
 * Whisper-minimal bottom timeline player: compact play/pause, hairline act segments, and sound toggle.
 */
export function TimelineScrubber({
  progress,
  activeAct,
  isPlayingFilm,
  onToggleFilm,
  onJumpToAct,
  soundEnabled,
  onToggleSound,
}: TimelineScrubberProps) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
      <div className="pointer-events-auto flex h-8 items-center gap-2 rounded-full border border-white/[0.08] bg-black/60 px-2 text-[#f5f5f7] backdrop-blur-xl">
        <button
          type="button"
          onClick={onToggleFilm}
          aria-label={isPlayingFilm ? "Pause presentation" : "Play presentation"}
          title={isPlayingFilm ? "Pause (Space)" : "Play Keynote (Space)"}
          className="flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent text-white/75 transition hover:bg-white/[0.08] hover:text-white"
        >
          {isPlayingFilm ? (
            <Pause className="h-3 w-3 fill-current" />
          ) : (
            <Play className="ml-[1px] h-3 w-3 fill-current" />
          )}
        </button>

        <div className="flex items-center gap-1 px-1" role="tablist" aria-label="Keynote chapters">
          {KEYNOTE_ACTS.map((act) => {
            const fill =
              progress >= act.end
                ? 1
                : progress <= act.start
                  ? 0
                  : (progress - act.start) / (act.end - act.start);
            const isCurrent = act.index === activeAct.index;
            return (
              <button
                key={act.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => onJumpToAct(act.index)}
                title={act.shortLabel}
                aria-label={`Jump to ${act.shortLabel}`}
                className="group flex h-5 cursor-pointer items-center border-0 bg-transparent px-0.5 py-2"
              >
                <span
                  className={`relative block h-[2px] overflow-hidden rounded-full bg-white/[0.16] transition-all duration-300 ${
                    isCurrent ? "w-6" : "w-2.5 group-hover:bg-white/[0.34]"
                  }`}
                >
                  <span
                    style={{ transform: `scaleX(${fill})`, transformOrigin: "left center" }}
                    className="absolute inset-0 rounded-full bg-white/90"
                  />
                </span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onToggleSound}
          aria-label={soundEnabled ? "Mute keynote sound" : "Enable keynote sound"}
          title={soundEnabled ? "Sound on" : "Sound off"}
          className={`flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full border-0 bg-transparent transition ${
            soundEnabled
              ? "text-white/90 hover:bg-white/[0.08]"
              : "text-white/40 hover:bg-white/[0.08] hover:text-white/80"
          }`}
        >
          {soundEnabled ? <Volume2 className="h-3 w-3" /> : <VolumeX className="h-3 w-3" />}
        </button>
      </div>
    </div>
  );
}
