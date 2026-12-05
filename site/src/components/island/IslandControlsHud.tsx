import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, ChevronUp, Speaker } from "lucide-react";
import type { AppMixerChannel, HudControlKind } from "../../types/bloom";
import { PrecisionSlider } from "../PrecisionSlider";

interface IslandControlsHudProps {
  kind: HudControlKind;
  onSelectKind: (kind: HudControlKind) => void;
  values: Record<HudControlKind, number>;
  onChangeValue: (kind: HudControlKind, value: number) => void;
  mixerChannels: AppMixerChannel[];
  onUpdateChannel: (id: string, patch: Partial<AppMixerChannel>) => void;
}

/**
 * Exact port of SystemControlSlider + SoundLevelControl from
 * bloom-mac/Sources/BloomIsland/Status/SystemControl.swift:
 * The symbol and percentage live in the notch strip wings above;
 * this 260pt row holds the Liquid Glass slider + inline app-volume chevron on Volume.
 */
export function IslandControlsHud({
  kind,
  values,
  onChangeValue,
  mixerChannels,
  onUpdateChannel,
}: IslandControlsHudProps) {
  const [appsExpanded, setAppsExpanded] = useState(false);
  const val = values[kind];

  return (
    <div className="w-full px-[18px] pb-2 pt-0.5 text-white select-none">
      {/* 30pt Liquid Glass slider row */}
      <div className="flex h-[28px] items-center gap-2">
        <PrecisionSlider
          min={0}
          max={100}
          value={val}
          onChange={(v) => onChangeValue(kind, v)}
          ariaLabel={kind}
        />
        {kind === "volume" && (
          <button
            type="button"
            onClick={() => setAppsExpanded((v) => !v)}
            title="Show app levels"
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white/70 transition hover:bg-white/12 hover:text-white"
          >
            {appsExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Inline SoundDropdown rows (30pt each) */}
      <AnimatePresence initial={false}>
        {kind === "volume" && appsExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden"
          >
            <div className="mt-1 border-t border-white/[0.1] pt-1">
              {mixerChannels.map((ch) => (
                <div key={ch.id} className="flex h-[30px] items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onUpdateChannel(ch.id, { muted: !ch.muted })}
                    title={`Mute ${ch.name}`}
                    className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[4px] bg-white/14 text-[9px] font-semibold"
                  >
                    <span className={ch.muted ? "opacity-35" : ""}>{ch.name[0]}</span>
                  </button>
                  <PrecisionSlider
                    min={0}
                    max={100}
                    value={ch.muted ? 0 : ch.volume}
                    onChange={(v) => onUpdateChannel(ch.id, { volume: v, muted: false })}
                    ariaLabel={`${ch.name} volume`}
                    compact
                  />
                  <Speaker className="h-3 w-3 shrink-0 text-white/60" />
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
