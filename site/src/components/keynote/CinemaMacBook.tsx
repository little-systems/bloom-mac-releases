import { memo, useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText } from "lucide-react";
import type { KeynoteActId } from "../../lib/keynote";
import { BLOOM_EASE } from "../../lib/motion";
import { BloomIsland1to1, type GlassPresetMode } from "../island/BloomIsland1to1";
import { LOCK_SCREEN_CARD, LockScreenMusicCard } from "../island/BloomPanels1to1";
import { DEMO_TRACKS } from "../../data/bloomDemoData";

/** The MacBook stage's design size: 960 wide; 490 screen + 2 × 13 lid + 2 border + 6 hinge. */
const STAGE_WIDTH = 960;
const STAGE_HEIGHT = 524;

/**
 * On screens narrower than the stage, how much width around the notch each act must keep on screen: the open
 * panel, cue or card plus a margin. Desktop framing is unchanged.
 */
const ACT_FOCUS_WIDTH: Record<KeynoteActId, number> = {
  intro: STAGE_WIDTH,
  notch: 460,
  glass: 470,
  music: 430,
  sound: 420,
  agents: 430,
  controls: 470,
  utilities: 470,
  finale: 440,
};

/** How far below the lid's top edge each act's subject reaches (panel, cue or card plus a margin), in stage px. */
const ACT_FOCUS_HEIGHT: Record<KeynoteActId, number> = {
  intro: STAGE_HEIGHT,
  notch: 140,
  glass: 310,
  music: 300,
  sound: 290,
  agents: 250,
  controls: 170,
  utilities: 310,
  finale: 360,
};

export interface CinemaMacBookProps {
  actId: KeynoteActId;
  cameraScale: number;
  cameraYPercent: number;
  refractionGridOpacity: number;
  lockScreenOpacity: number;
  glassPreset: GlassPresetMode;
  activeSceneId: string;
  sceneTrigger: number;
  pinOpen: boolean;
  activeAgentOverride?: "claude" | "codex" | "opencode";
  externalAction: { type: "volume" | "brightness" | "device" | "power" | "idle"; seq: number } | null;
  onUserInteract: () => void;
  onSceneFeedback?: (hint: string) => void;
  shelfFlightActive: boolean;
  isLockPlaying: boolean;
  onToggleLockPlay: () => void;
}

/**
 * Full-size 960px Virtual-Camera MacBook Display Rig with rAF-damped Steadicam zoom/pan,
 * crossfading wallpapers, continuous Lock Screen dissolve, and the 1:1 BloomIsland1to1 engine.
 */
export const CinemaMacBook = memo(function CinemaMacBook({
  actId,
  cameraScale,
  cameraYPercent,
  refractionGridOpacity,
  lockScreenOpacity,
  glassPreset,
  activeSceneId,
  sceneTrigger,
  pinOpen,
  activeAgentOverride,
  externalAction,
  onUserInteract,
  onSceneFeedback,
  shelfFlightActive,
  isLockPlaying,
  onToggleLockPlay,
}: CinemaMacBookProps) {
  // Lock Screen Music: the same demo player state the Island uses, kept here for the finale.
  const [lockTrackIdx, setLockTrackIdx] = useState(0);
  const [lockElapsed, setLockElapsed] = useState(DEMO_TRACKS[0].initialElapsedSec);
  const [lockSkip, setLockSkip] = useState<{ dir: 1 | -1; prev: number; next: number }>({ dir: 1, prev: 0, next: 0 });
  const [lockVolume, setLockVolume] = useState(0.62);
  const [lockOutput, setLockOutput] = useState(1);
  const lockTrack = DEMO_TRACKS[lockTrackIdx];
  const lockVisible = lockScreenOpacity > 0.005;

  useEffect(() => {
    if (!lockVisible || !isLockPlaying) return;
    const id = window.setInterval(() => {
      setLockElapsed((e) => {
        if (e + 1 < lockTrack.durationSec) return e + 1;
        setLockTrackIdx((i) => (i + 1) % DEMO_TRACKS.length);
        return 0;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockVisible, isLockPlaying, lockTrack.durationSec]);

  const skipLockTrack = (dir: 1 | -1) => {
    onUserInteract();
    // Previous restarts the track after 3 s, as the Music app does.
    if (dir === -1 && lockElapsed > 3) {
      setLockElapsed(0);
      setLockSkip((s) => ({ ...s, dir, prev: s.prev + 1 }));
      return;
    }
    setLockTrackIdx((i) => (i + dir + DEMO_TRACKS.length) % DEMO_TRACKS.length);
    setLockElapsed(0);
    setLockSkip((s) => ({ dir, prev: dir === -1 ? s.prev + 1 : s.prev, next: dir === 1 ? s.next + 1 : s.next }));
  };

  // The stage always lays out at its design size, so the Island inside keeps Bloom's real point sizes; narrower
  // screens scale the whole MacBook down to fit, and each act's camera frames what it needs at a readable size.
  const stageRef = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(STAGE_WIDTH);
  const [viewportHeight, setViewportHeight] = useState(() => (typeof window === "undefined" ? 900 : window.innerHeight));
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      setAvailable(el.clientWidth || STAGE_WIDTH);
      setViewportHeight(window.innerHeight);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);
  const fit = Math.min(1, available / STAGE_WIDTH);
  const compact = fit < 1;
  // Room between the header and the caption band (which slims down on short screens, see KeynoteCinema).
  const shortScreen = viewportHeight <= 560;
  const heightBudget = viewportHeight - (shortScreen ? 60 : 72) - (shortScreen ? 150 : 250);
  const heightCap = Math.max(0.3, heightBudget / ACT_FOCUS_HEIGHT[actId]);
  const shotScale = compact
    ? Math.min(heightCap, Math.max(fit * cameraScale, Math.min(cameraScale, available / ACT_FOCUS_WIDTH[actId])))
    : cameraScale;
  // Narrow screens zoom from the top edge and keep the notch just under the header; the desktop pans don't apply.
  const shotY = compact ? 0 : cameraYPercent;

  // Damped rAF Steadicam follower — glides smoothly across continuous scroll & chapter jumps
  const cameraRigRef = useRef<HTMLDivElement>(null);
  const camRef = useRef({
    scale: shotScale,
    y: shotY,
    targetScale: shotScale,
    targetY: shotY,
  });

  useEffect(() => {
    camRef.current.targetScale = shotScale;
    camRef.current.targetY = shotY;

    let rafId = 0;
    let lastTs = performance.now();

    const applyTransform = () => {
      if (!cameraRigRef.current) return;
      cameraRigRef.current.style.transform = `translate3d(0, ${camRef.current.y.toFixed(3)}%, 0) scale(${camRef.current.scale.toFixed(5)})`;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const alpha = 1 - Math.exp(-dt * 9.5);
      const c = camRef.current;

      c.scale += (c.targetScale - c.scale) * alpha;
      c.y += (c.targetY - c.y) * alpha;

      const doneScale = Math.abs(c.scale - c.targetScale) < 0.0004;
      const doneY = Math.abs(c.y - c.targetY) < 0.015;
      if (doneScale) c.scale = c.targetScale;
      if (doneY) c.y = c.targetY;

      applyTransform();

      if (!doneScale || !doneY) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    applyTransform();
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [shotScale, shotY]);

  const desktopOpacity = Math.max(0, 1 - lockScreenOpacity);

  return (
    <div
      ref={stageRef}
      className="relative mx-auto w-full max-w-[960px]"
      style={{ height: compact ? STAGE_HEIGHT * shotScale : STAGE_HEIGHT }}
    >
      <div
        ref={cameraRigRef}
        style={{
          position: "absolute",
          left: "50%",
          top: 0,
          width: STAGE_WIDTH,
          marginLeft: -STAGE_WIDTH / 2,
          transformOrigin: compact ? "50% 0%" : "50% 16%",
          willChange: "transform",
        }}
      >
        {/* Anodized Aluminum MacBook Display Lid */}
        <div className="relative rounded-[30px] border border-white/[0.14] bg-[#060607] p-[13px] shadow-[0_48px_140px_rgba(0,0,0,0.95)]">
          <div className="macos-studio-wallpaper relative h-[490px] w-full overflow-hidden rounded-[18px] border border-white/[0.06]">
            {/* Crossfading Liquid Glass Refraction Grid Layer (blends smoothly across Act 03) */}
            <div
              aria-hidden="true"
              className="macos-refraction-grid pointer-events-none absolute inset-0"
              style={{
                opacity: refractionGridOpacity,
                transition: "opacity 220ms linear",
              }}
            />

            {/* Quiet macOS 27 Menu Bar — dissolves smoothly out as Lock Screen dissolves in */}
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-10 flex h-[32px] w-full items-center justify-between px-4 text-[11.5px] font-medium text-[#f5f5f7]/65 select-none"
              style={{ opacity: desktopOpacity }}
            >
              <div className="flex items-center gap-3">
                <img src="/brand/bloom-mark.svg" alt="" className="h-3.5 w-3.5 opacity-85" />
                <span className="font-semibold text-[#f5f5f7]/90">
                  {actId === "agents" ? "Terminal" : "Finder"}
                </span>
              </div>

              <div className="flex items-center text-[#f5f5f7]/65">
                <span className="tabular-nums">4:32 PM</span>
              </div>
            </div>

            {/* Act 02 Macro Millimeter Blueprint Callouts */}
            <AnimatePresence>
              {actId === "notch" && (
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.45, ease: BLOOM_EASE }}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-12 z-10 flex justify-center"
                >
                  <div className="flex w-[440px] max-w-[92%] items-start justify-between px-2 pt-3 font-mono-tech text-[9.5px] text-[#86868b]">
                    <div className="border-t border-white/20 pt-1.5 text-left">
                      <div className="text-[#f5f5f7]">5.05 pt · 0.999 mm</div>
                      <div>concave top fillet</div>
                    </div>
                    <div className="pt-8 text-center">
                      <div className="text-[#f5f5f7]">10.34 pt · 2.043 mm</div>
                      <div>continuous housing corner</div>
                    </div>
                    <div className="border-t border-white/20 pt-1.5 text-right">
                      <div className="text-[#f5f5f7]">1.045 × 1.09</div>
                      <div>hover presence bounce</div>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* True 1:1 Interactive Bloom Island Engine flush to top: 0 */}
            <div
              className="relative z-20 h-full w-full"
              style={{
                opacity: desktopOpacity,
                pointerEvents: desktopOpacity > 0.2 ? "auto" : "none",
              }}
            >
              <BloomIsland1to1
                surfaceStyle={glassPreset === "black" ? "black" : "glass"}
                glassPreset={glassPreset}
                activeSceneId={activeSceneId}
                sceneTrigger={sceneTrigger}
                pinOpen={pinOpen}
                activeAgentOverride={activeAgentOverride}
                onUserInteract={onUserInteract}
                onSceneFeedback={onSceneFeedback}
                externalAction={externalAction}
              />
            </div>

            {/* Draggable Desktop File Chip on Act 08 Utilities */}
            <AnimatePresence>
              {actId === "utilities" && lockScreenOpacity < 0.1 && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: 0.45, ease: BLOOM_EASE }}
                  draggable
                  onDragStart={(e) => {
                    onUserInteract();
                    (e as unknown as React.DragEvent).dataTransfer?.setData(
                      "text/x-bloom-demo-file",
                      "Welcome to Bloom.txt",
                    );
                    onSceneFeedback?.("Drop onto the notch to stash in Shelf");
                  }}
                  className="absolute right-5 bottom-16 z-20 flex cursor-grab items-center gap-2 rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-left text-white backdrop-blur-md transition hover:border-white/30 active:cursor-grabbing"
                  title="Drag onto the notch above"
                >
                  <FileText className="h-3.5 w-3.5 text-sky-300" />
                  <span className="text-[11px] font-medium text-white/85">
                    Drag onto notch → Shelf
                  </span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Choreographed Shelf File Flight */}
            <AnimatePresence>
              {shelfFlightActive && lockScreenOpacity < 0.1 && (
                <motion.div
                  initial={{ opacity: 0, x: 260, y: 210, scale: 1 }}
                  animate={{
                    opacity: [0, 1, 1, 0],
                    x: [260, 150, 0, 0],
                    y: [210, 120, 46, 32],
                    scale: [1, 1, 0.85, 0.6],
                  }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.2, ease: BLOOM_EASE }}
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-0 z-10 -translate-x-1/2"
                >
                  <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-black/85 px-3 py-2 text-[11px] text-white shadow-2xl backdrop-blur-md">
                    <FileText className="h-4 w-4 text-white/80" />
                    <span>Welcome to Bloom.txt</span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* macOS 27 Lock Screen (Act 09 Beat A), with Bloom's Lock Screen Music card where LockScreenMusicLayout puts it */}
            {lockVisible && (
              <div
                className="absolute inset-0 z-30 select-none"
                style={{
                  opacity: lockScreenOpacity,
                  pointerEvents: lockScreenOpacity > 0.4 ? "auto" : "none",
                  background: "rgba(0,0,0,0.38)",
                  backdropFilter: "blur(18px) saturate(1.3)",
                  WebkitBackdropFilter: "blur(18px) saturate(1.3)",
                }}
              >
                {/* Date and time, as loginwindow draws them */}
                <div
                  className="absolute inset-x-0 top-[5%] flex flex-col items-center text-white"
                  style={{
                    fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Helvetica Neue", sans-serif',
                    transform: `translate3d(0, ${(1 - lockScreenOpacity) * -10}px, 0)`,
                  }}
                >
                  <div className="text-[13px] font-semibold text-white/80">Friday, December 4</div>
                  <div className="text-[60px] leading-[1] font-semibold tracking-[-0.02em] text-white/90 tabular-nums">16:32</div>
                </div>

                {/* LockScreenMusicLayout: 380 × 198, centred, its bottom at max(144, 24.5% of the screen) + 12 */}
                <div
                  className="absolute left-1/2"
                  style={{
                    width: `min(${LOCK_SCREEN_CARD.width}px, calc(100% - 56px))`,
                    height: LOCK_SCREEN_CARD.height,
                    bottom: "calc(max(144px, 24.5%) + 12px)",
                    transform: `translate3d(-50%, ${(1 - lockScreenOpacity) * 14}px, 0) scale(${0.96 + 0.04 * lockScreenOpacity})`,
                  }}
                >
                  <LockScreenMusicCard
                    track={lockTrack}
                    isPlaying={isLockPlaying}
                    elapsed={lockElapsed}
                    skipDirection={lockSkip.dir}
                    prevSkipTrigger={lockSkip.prev}
                    nextSkipTrigger={lockSkip.next}
                    volume={lockVolume}
                    outputIdx={lockOutput}
                    onTogglePlay={onToggleLockPlay}
                    onPrev={() => skipLockTrack(-1)}
                    onNext={() => skipLockTrack(1)}
                    onSeek={(sec) => (onUserInteract(), setLockElapsed(sec))}
                    onVolumeChange={(v) => (onUserInteract(), setLockVolume(v))}
                    onSelectOutput={(i) => (onUserInteract(), setLockOutput(i))}
                  />
                </div>

                {/* The user and the authentication prompt */}
                <div className="absolute inset-x-0 bottom-[22px] flex flex-col items-center gap-[6px] text-white">
                  <div
                    className="flex h-[40px] w-[40px] items-center justify-center rounded-full text-[15px] font-semibold"
                    style={{ background: "linear-gradient(180deg, #a1a1a6, #6e6e73)", boxShadow: "inset 0 0 0 0.5px rgba(255,255,255,0.3)" }}
                    aria-hidden="true"
                  >
                    Y
                  </div>
                  <div className="text-[12px] font-semibold text-white/90">You</div>
                  <div className="text-[10.5px] text-white/55">Touch ID or Enter Password</div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Subtle Aluminum Hinge Lip */}
        <div className="mx-auto h-[6px] w-[92%] rounded-b-xl bg-gradient-to-b from-white/[0.14] to-white/[0.03]" />
      </div>
    </div>
  );
});
