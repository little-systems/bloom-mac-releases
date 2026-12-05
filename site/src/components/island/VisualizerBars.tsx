import { useEffect, useRef, useState } from "react";
import { keynoteAudio } from "../../lib/keynoteAudio";

interface VisualizerBarsProps {
  isPlaying: boolean;
  height?: number;
  /** The resting strip's paused look: five 3 × 2 capsules at 50% white. */
  pausedAsDots?: boolean;
  /** Unused: the bars are always white, as in the app. Kept for older callers. */
  accent?: string;
}

/** One spring per bar, as BarSprings.swift integrates them on the display clock. */
const STIFFNESS = 340;
const DAMPING = 22;
const FLOOR = 0.12;

/**
 * LiveVisualizerBars: five bars 3 wide and 2.5 apart (radius 2), 90% white, growing from their centre.
 * Driven by the keynote audio's bands when sound is on, otherwise by a calm generated level stream.
 */
export function VisualizerBars({ isPlaying, height = 16, pausedAsDots = false }: VisualizerBarsProps) {
  const [values, setValues] = useState<number[]>([FLOOR, FLOOR, FLOOR, FLOOR, FLOOR]);
  const state = useRef({ pos: [FLOOR, FLOOR, FLOOR, FLOOR, FLOOR], vel: [0, 0, 0, 0, 0], target: [FLOOR, FLOOR, FLOOR, FLOOR, FLOOR] });

  useEffect(() => {
    const s = state.current;
    let raf = 0;
    let last = performance.now();
    let nextLevels = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!isPlaying) {
        s.target = [FLOOR, FLOOR, FLOOR, FLOOR, FLOOR];
      } else if (keynoteAudio.isSoundEnabled()) {
        s.target = keynoteAudio.getBands();
      } else if (now >= nextLevels) {
        nextLevels = now + 110;
        s.target = s.target.map((_, i) => {
          const base = [0.42, 0.62, 0.55, 0.48, 0.36][i];
          return Math.max(FLOOR, Math.min(1, base + (Math.random() - 0.5) * 0.7));
        });
      }
      let moving = false;
      for (let i = 0; i < 5; i++) {
        const f = -STIFFNESS * (s.pos[i] - s.target[i]) - DAMPING * s.vel[i];
        s.vel[i] += f * dt;
        s.pos[i] += s.vel[i] * dt;
        if (Math.abs(s.pos[i] - s.target[i]) > 0.002 || Math.abs(s.vel[i]) > 0.01) moving = true;
      }
      setValues([...s.pos]);
      if (isPlaying || moving) raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [isPlaying]);

  const dots = pausedAsDots && !isPlaying;
  return (
    <span className="flex items-center gap-[2.5px]" style={{ height }} aria-hidden="true">
      {values.map((v, i) => (
        <span
          key={i}
          className="w-[3px] rounded-full"
          style={{
            height: dots ? 2 : Math.max(3, height * Math.min(Math.max(v, 0), 1.1)),
            background: dots ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.9)",
          }}
        />
      ))}
    </span>
  );
}
