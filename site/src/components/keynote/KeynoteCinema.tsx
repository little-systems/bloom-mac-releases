import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Download, Play, RotateCcw } from "lucide-react";
import {
  KEYNOTE_ACTS,
  KEYNOTE_DURATION_MS,
  computeStageBlends,
  interpolateCamera,
  resolveAct,
} from "../../lib/keynote";
import { keynoteAudio } from "../../lib/keynoteAudio";
import { BLOOM_EASE, prefersReducedMotion } from "../../lib/motion";
import type { GlassPresetMode } from "../island/BloomIsland1to1";
import { PixarBloomLogo } from "./PixarBloomLogo";
import { TimelineScrubber } from "./TimelineScrubber";
import release from "../../data/release.json";

// The MacBook stage and the Specs drawer load in their own chunks, so the hero paints first.
const CinemaMacBook = lazy(() =>
  import("./CinemaMacBook").then((module) => ({ default: module.CinemaMacBook })),
);
const SpecsDrawer = lazy(() =>
  import("./SpecsDrawer").then((module) => ({ default: module.SpecsDrawer })),
);

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function KeynoteCinema() {
  const trackContainerRef = useRef<HTMLDivElement>(null);
  const scrollTweenRafRef = useRef<number>(0);

  const [progress, setProgress] = useState(0);
  const [heroRevealed, setHeroRevealed] = useState(false);
  const [isPlayingFilm, setIsPlayingFilm] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [specsOpen, setSpecsOpen] = useState(false);
  // The drawer's chunk loads on first open, then stays mounted for its exit animation.
  const [specsMounted, setSpecsMounted] = useState(false);
  if (specsOpen && !specsMounted) setSpecsMounted(true);
  const [isLockPlaying, setIsLockPlaying] = useState(true);

  const [manualGlass, setManualGlass] = useState<GlassPresetMode | null>(null);
  const [manualSceneId, setManualSceneId] = useState<string | null>(null);
  const [sceneTrigger, setSceneTrigger] = useState(0);
  const [activeAgent, setActiveAgent] = useState<"claude" | "codex" | "opencode">("claude");
  const [externalAction, setExternalAction] = useState<{
    type: "volume" | "brightness" | "device" | "power" | "idle";
    seq: number;
  } | null>(null);
  const [liveHint, setLiveHint] = useState<string | null>(null);

  const { act, localT } = resolveAct(progress);
  const camera = interpolateCamera(progress);
  const blends = computeStageBlends(progress);
  const prevActRef = useRef(act.id);

  useEffect(() => {
    if (prevActRef.current === act.id) return;
    prevActRef.current = act.id;
    setManualGlass(null);
    setManualSceneId(null);
    setLiveHint(null);
    setSceneTrigger((n) => n + 1);

    if (act.id === "glass" || act.id === "music") {
      keynoteAudio.playGlassShimmer();
    } else if (act.id === "agents" || act.id === "controls") {
      keynoteAudio.playChime(act.id === "controls");
    } else {
      keynoteAudio.playTap(94, 0.14);
    }
  }, [act.id]);

  // Synchronize scroll position -> film progress
  useEffect(() => {
    const onScroll = () => {
      const el = trackContainerRef.current;
      if (!el) return;
      const maxScroll = Math.max(1, el.scrollHeight - window.innerHeight);
      setProgress(Math.max(0, Math.min(1, window.scrollY / maxScroll)));
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Cancel any active rAF chapter scroll tween when the user manually wheels or touches
  const cancelScrollTween = useCallback(() => {
    if (scrollTweenRafRef.current) {
      window.cancelAnimationFrame(scrollTweenRafRef.current);
      scrollTweenRafRef.current = 0;
    }
  }, []);

  useEffect(() => {
    window.addEventListener("wheel", cancelScrollTween, { passive: true });
    window.addEventListener("touchstart", cancelScrollTween, { passive: true });
    return () => {
      cancelScrollTween();
      window.removeEventListener("wheel", cancelScrollTween);
      window.removeEventListener("touchstart", cancelScrollTween);
    };
  }, [cancelScrollTween]);

  // Smooth custom rAF scroll tween (works reliably across full 900vh without stopping midway!)
  const scrollToProgress = useCallback(
    (target: number, durationMs = 680) => {
      const el = trackContainerRef.current;
      if (!el) return;
      cancelScrollTween();
      const maxScroll = Math.max(1, el.scrollHeight - window.innerHeight);
      const destY = Math.round(Math.max(0, Math.min(1, target)) * maxScroll);
      const startY = window.scrollY;
      if (durationMs <= 0 || prefersReducedMotion() || Math.abs(destY - startY) < 2) {
        window.scrollTo(0, destY);
        return;
      }

      const startTime = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = easeInOutCubic(t);
        window.scrollTo(0, Math.round(startY + (destY - startY) * eased));
        if (t < 1) {
          scrollTweenRafRef.current = window.requestAnimationFrame(step);
        } else {
          scrollTweenRafRef.current = 0;
        }
      };
      scrollTweenRafRef.current = window.requestAnimationFrame(step);
    },
    [cancelScrollTween],
  );

  // Auto-Play Keynote Director loop
  useEffect(() => {
    if (!isPlayingFilm) return;
    let raf = 0;
    let lastTs = performance.now();

    const step = (now: number) => {
      const dt = Math.min(50, now - lastTs);
      lastTs = now;
      const el = trackContainerRef.current;
      if (!el) return;
      const maxScroll = Math.max(1, el.scrollHeight - window.innerHeight);
      const current = window.scrollY / maxScroll;
      const next = current + dt / KEYNOTE_DURATION_MS;
      if (next >= 1) {
        window.scrollTo(0, maxScroll);
        setIsPlayingFilm(false);
        return;
      }
      window.scrollTo(0, next * maxScroll);
      raf = window.requestAnimationFrame(step);
    };
    raf = window.requestAnimationFrame(step);

    const cancelOnManualInput = () => setIsPlayingFilm(false);
    window.addEventListener("wheel", cancelOnManualInput, { passive: true });
    window.addEventListener("touchstart", cancelOnManualInput, { passive: true });

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener("wheel", cancelOnManualInput);
      window.removeEventListener("touchstart", cancelOnManualInput);
    };
  }, [isPlayingFilm]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === "Escape" && specsOpen) {
        setSpecsOpen(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // Leave Space and the arrows to focused controls (buttons, links, tabs, sliders).
      if (
        e.target instanceof Element &&
        e.target.closest('a, button, select, [contenteditable="true"], [role="slider"], [role="tab"]')
      ) {
        return;
      }
      if (e.key === " ") {
        e.preventDefault();
        setIsPlayingFilm((p) => {
          const next = !p;
          if (next) {
            keynoteAudio.unlockAndEnable(true);
            setSoundEnabled(true);
            if (progress >= 0.96) scrollToProgress(0, 0);
          }
          return next;
        });
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setIsPlayingFilm(false);
        const nextIdx = Math.min(KEYNOTE_ACTS.length - 1, act.index + 1);
        scrollToProgress(KEYNOTE_ACTS[nextIdx].start + 0.02, 620);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        setIsPlayingFilm(false);
        const prevIdx = Math.max(0, act.index - 1);
        scrollToProgress(KEYNOTE_ACTS[prevIdx].start + 0.02, 620);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [act.index, progress, scrollToProgress, specsOpen]);

  const choreographedGlass: GlassPresetMode = (() => {
    if (act.id === "glass") {
      if (localT < 0.25) return "black";
      if (localT < 0.52) return "frosted";
      if (localT < 0.76) return "clear";
      return "spotlight";
    }
    if (act.id === "music" || act.id === "sound") return "spotlight";
    return "black";
  })();
  const effectiveGlass = manualGlass ?? choreographedGlass;

  const choreographedSceneId: string = (() => {
    switch (act.id) {
      case "intro":
      case "notch":
        return "resting";
      case "glass":
        return "calendar";
      case "music":
        return localT >= 0.48 ? "lyrics-drop" : "music-compact";
      case "sound":
        return "music-classic";
      case "agents":
        return localT < 0.26 ? "bubbles-deck" : "agent-alert";
      case "controls":
        return "devices";
      case "utilities":
        if (localT < 0.27) return "shelf";
        if (localT < 0.54) return "calendar";
        if (localT < 0.78) return "clipboard";
        return "stats";
      case "finale":
        return "resting";
    }
  })();
  const effectiveSceneId = manualSceneId ?? choreographedSceneId;

  const controlsSubBeatRef = useRef<string>("");
  useEffect(() => {
    if (act.id !== "controls") {
      controlsSubBeatRef.current = "";
      return;
    }
    const beat =
      localT < 0.25 ? "volume" : localT < 0.45 ? "brightness" : localT < 0.8 ? "device" : "power";
    if (controlsSubBeatRef.current !== beat) {
      controlsSubBeatRef.current = beat;
      if (beat === "volume" || beat === "brightness" || beat === "device" || beat === "power") {
        setExternalAction((prev) => ({ type: beat, seq: (prev?.seq ?? 0) + 1 }));
      }
    }
  }, [act.id, localT]);

  const shelfFlightActive = act.id === "utilities" && localT > 0.02 && localT < 0.13;

  const handleStartFilm = () => {
    keynoteAudio.unlockAndEnable(true);
    setSoundEnabled(true);
    keynoteAudio.playTap(110, 0.18);
    if (progress >= 0.94) {
      scrollToProgress(0, 0);
    } else if (progress < 0.08) {
      scrollToProgress(0.115, 720);
    }
    setIsPlayingFilm(true);
  };

  const handleToggleFilm = () => {
    if (isPlayingFilm) setIsPlayingFilm(false);
    else handleStartFilm();
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    keynoteAudio.setSoundEnabled(next);
    if (next) keynoteAudio.playTap(112, 0.18);
  };

  const handleUserInteract = useCallback(() => {
    setIsPlayingFilm(false);
    keynoteAudio.playTap(98, 0.12);
  }, []);

  const triggerCue = (type: "volume" | "brightness" | "device" | "power" | "idle") => {
    handleUserInteract();
    setExternalAction((prev) => ({ type, seq: (prev?.seq ?? 0) + 1 }));
  };

  const selectManualScene = (id: string) => {
    handleUserInteract();
    setManualSceneId(id);
    setSceneTrigger((n) => n + 1);
  };

  const minimumOs = release.minimumSystemVersion.replace(/\.0$/, "");
  const dmgMb = (release.dmg.bytes / (1024 * 1024)).toFixed(1);
  const zipMb = (release.zip.bytes / (1024 * 1024)).toFixed(1);

  const finaleDownloadRef = useRef<HTMLAnchorElement>(null);
  const handleSkipToDownload = () => {
    setIsPlayingFilm(false);
    scrollToProgress(1, 0);
    // The finale curtain mounts once the eased stage catches up with the scroll; focus its
    // download link then (up to about 2 s).
    let tries = 0;
    const focusDownload = () => {
      const link = finaleDownloadRef.current;
      if (link) link.focus({ preventScroll: true });
      else if (tries++ < 40) window.setTimeout(focusDownload, 50);
    };
    window.setTimeout(focusDownload, 50);
  };

  const handlePixarComplete = useCallback(() => {
    setHeroRevealed(true);
  }, []);

  // If visitor scrolls early during first-load Pixar animation, reveal immediately
  const forceIntroSettled = heroRevealed || progress > 0.015;

  return (
    <div ref={trackContainerRef} className="relative h-[900vh] bg-black text-[#f5f5f7]">
      <a
        href="#download"
        onClick={(e) => {
          e.preventDefault();
          handleSkipToDownload();
        }}
        className="sr-only rounded-full bg-[#f5f5f7] px-4 py-2 text-[13px] font-medium text-black no-underline focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50"
      >
        Skip to download
      </a>

      {/* Minimal Top Bar — held until Pixar logo intro locks in place */}
      <header
        className="fixed inset-x-0 top-0 z-40 flex h-14 items-center justify-between px-6 transition-all duration-700 sm:px-10"
        style={{
          opacity: forceIntroSettled ? 1 : 0,
          transform: forceIntroSettled ? "translateY(0)" : "translateY(-6px)",
          pointerEvents: forceIntroSettled ? "auto" : "none",
          transitionDelay: heroRevealed ? "320ms" : "0ms",
          transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
        }}
      >
        <a
          href="https://github.com/little-systems"
          target="_blank"
          rel="noreferrer"
          className="group flex items-center gap-2 text-[13.5px] font-medium tracking-[-0.015em] text-[#f5f5f7] no-underline transition-opacity hover:opacity-90"
        >
          <img
            src="/brand/little-systems.png"
            alt="little systems"
            className="h-5 w-5 object-contain transition-transform duration-300 ease-out group-hover:-rotate-12 group-hover:scale-110"
          />
          <span className="hidden sm:inline">little systems</span>
          <span className="hidden text-white/20 sm:inline">/</span>
          <span className="text-[#86868b]">Bloom</span>
        </a>

        <nav aria-label="Primary" className="flex items-center gap-5">
          <button
            type="button"
            onClick={() => {
              handleUserInteract();
              setSpecsOpen(true);
            }}
            className="cursor-pointer border-0 bg-transparent p-0 text-[13px] font-medium text-[#86868b] transition hover:text-[#f5f5f7]"
          >
            Specs
          </button>

          <a
            href={release.dmg.url}
            className="rounded-full bg-[#f5f5f7] px-4 py-1.5 text-[12.5px] font-medium text-black no-underline transition-opacity hover:opacity-90"
          >
            Download
          </a>
        </nav>
      </header>

      {/* Pinned 100vh Continuous Cinema Viewport */}
      <main
        id="keynote"
        aria-label="Bloom for Mac keynote"
        className="sticky top-0 flex h-screen w-full flex-col items-center justify-start overflow-hidden bg-black px-4 pt-[72px] sm:justify-center sm:px-8 sm:pt-0 [@media(max-height:560px)]:justify-start [@media(max-height:560px)]:pt-[60px]">
        {/* Continuously Cross-Dissolving Zooming MacBook Stage */}
        <div
          className="w-full"
          style={{
            opacity: blends.stageOpacity,
            transform: `scale(${0.94 + 0.06 * blends.stageOpacity})`,
            pointerEvents: blends.stageOpacity > 0.35 ? "auto" : "none",
            willChange: "opacity, transform",
          }}
        >
          <Suspense fallback={null}>
            <CinemaMacBook
              actId={act.id}
              cameraScale={camera.scale}
              cameraYPercent={camera.yPercent}
              refractionGridOpacity={blends.refractionGridOpacity}
              lockScreenOpacity={blends.lockScreenOpacity}
              glassPreset={effectiveGlass}
              activeSceneId={effectiveSceneId}
              sceneTrigger={sceneTrigger}
              pinOpen={false}
              activeAgentOverride={activeAgent}
              externalAction={externalAction}
              onUserInteract={handleUserInteract}
              onSceneFeedback={setLiveHint}
              shelfFlightActive={shelfFlightActive}
              isLockPlaying={isLockPlaying}
              onToggleLockPlay={() => {
                handleUserInteract();
                setIsLockPlaying((p) => !p);
              }}
            />
          </Suspense>
        </div>

        {/* Seamless Overlapping Blur-Dissolve Caption Band (zero blank-blink gap between acts!) */}
        <div
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center bg-gradient-to-t from-black via-black/90 to-transparent px-6 pb-[72px] pt-12 text-center [@media(max-height:560px)]:pb-[54px] [@media(max-height:560px)]:pt-6"
          style={{
            opacity: blends.captionOpacity,
            pointerEvents: "none",
          }}
        >
          <div className="relative flex min-h-[108px] w-full max-w-[600px] flex-col items-center justify-end [@media(max-height:560px)]:min-h-0">
            <AnimatePresence mode="popLayout" initial={false}>
              {blends.captionOpacity > 0.02 && (
                <motion.div
                  key={act.id}
                  initial={{ opacity: 0, y: 12, filter: "blur(4px)" }}
                  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                  exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                  transition={{ duration: 0.52, ease: BLOOM_EASE }}
                  className="flex w-full flex-col items-center"
                >
                  {act.id === "notch" && (
                    <div className="pointer-events-auto mb-3 flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/65 p-0.5 text-[11.5px] backdrop-blur-xl">
                      <button
                        type="button"
                        onClick={() => selectManualScene("resting")}
                        className="cursor-pointer rounded-full border-0 bg-transparent px-3 py-1 font-medium text-white/80 transition hover:text-white"
                      >
                        Music Strip
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerCue("idle")}
                        className="cursor-pointer rounded-full border-0 bg-transparent px-3 py-1 font-medium text-white/55 transition hover:text-white"
                      >
                        Idle Bounce
                      </button>
                      <button
                        type="button"
                        onClick={() => selectManualScene("bubbles-deck")}
                        className="cursor-pointer rounded-full border-0 bg-transparent px-3 py-1 font-medium text-white/55 transition hover:text-white"
                      >
                        Bubbles
                      </button>
                    </div>
                  )}

                  {act.id === "glass" && (
                    <div className="pointer-events-auto mb-3 flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/65 p-0.5 text-[11.5px] backdrop-blur-xl">
                      {(["black", "frosted", "clear", "spotlight"] as GlassPresetMode[]).map(
                        (mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => {
                              handleUserInteract();
                              keynoteAudio.playGlassShimmer();
                              setManualGlass(mode);
                            }}
                            className={`cursor-pointer rounded-full border-0 px-3 py-1 font-medium capitalize transition ${
                              effectiveGlass === mode
                                ? "bg-white/[0.14] text-white"
                                : "bg-transparent text-white/55 hover:text-white"
                            }`}
                          >
                            {mode}
                          </button>
                        ),
                      )}
                    </div>
                  )}

                  {act.id === "music" && (
                    <div className="pointer-events-auto mb-3 flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/65 p-0.5 text-[11.5px] backdrop-blur-xl">
                      <button
                        type="button"
                        onClick={() => selectManualScene("music-compact")}
                        className={`cursor-pointer rounded-full border-0 px-3 py-1 font-medium transition ${
                          effectiveSceneId === "music-compact"
                            ? "bg-white/[0.14] text-white"
                            : "bg-transparent text-white/55 hover:text-white"
                        }`}
                      >
                        Player
                      </button>
                      <button
                        type="button"
                        onClick={() => selectManualScene("lyrics-drop")}
                        className={`cursor-pointer rounded-full border-0 px-3 py-1 font-medium transition ${
                          effectiveSceneId === "lyrics-drop"
                            ? "bg-white/[0.14] text-white"
                            : "bg-transparent text-white/55 hover:text-white"
                        }`}
                      >
                        Lyrics Drop
                      </button>
                    </div>
                  )}

                  {act.id === "agents" && (
                    <div className="pointer-events-auto mb-3 flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/65 p-0.5 text-[11.5px] backdrop-blur-xl">
                      {(["claude", "codex", "opencode"] as const).map((ag) => (
                        <button
                          key={ag}
                          type="button"
                          onClick={() => {
                            handleUserInteract();
                            setActiveAgent(ag);
                            selectManualScene("agent-alert");
                          }}
                          className={`cursor-pointer rounded-full border-0 px-3 py-1 font-medium capitalize transition ${
                            activeAgent === ag
                              ? "bg-white/[0.14] text-white"
                              : "bg-transparent text-white/55 hover:text-white"
                          }`}
                        >
                          {ag}
                        </button>
                      ))}
                    </div>
                  )}

                  {act.id === "controls" && (
                    <div className="pointer-events-auto mb-3 flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/65 p-0.5 text-[11.5px] backdrop-blur-xl">
                      <button
                        type="button"
                        onClick={() => triggerCue("volume")}
                        className="cursor-pointer rounded-full border-0 bg-transparent px-3 py-1 font-medium text-white/65 transition hover:text-white"
                      >
                        Volume
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerCue("brightness")}
                        className="cursor-pointer rounded-full border-0 bg-transparent px-3 py-1 font-medium text-white/65 transition hover:text-white"
                      >
                        Brightness
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerCue("device")}
                        className="cursor-pointer rounded-full border-0 bg-transparent px-3 py-1 font-medium text-white/65 transition hover:text-white"
                      >
                        Device
                      </button>
                      <button
                        type="button"
                        onClick={() => triggerCue("power")}
                        className="cursor-pointer rounded-full border-0 bg-transparent px-3 py-1 font-medium text-white/65 transition hover:text-white"
                      >
                        Power
                      </button>
                    </div>
                  )}

                  {act.id === "utilities" && (
                    <div className="pointer-events-auto mb-3 flex items-center gap-1 rounded-full border border-white/[0.08] bg-black/65 p-0.5 text-[11.5px] backdrop-blur-xl">
                      {(
                        [
                          { id: "shelf", label: "Shelf" },
                          { id: "calendar", label: "Calendar" },
                          { id: "clipboard", label: "Clipboard" },
                          { id: "stats", label: "Stats" },
                        ] as const
                      ).map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => selectManualScene(u.id)}
                          className={`cursor-pointer rounded-full border-0 px-3 py-1 font-medium transition ${
                            effectiveSceneId === u.id
                              ? "bg-white/[0.14] text-white"
                              : "bg-transparent text-white/55 hover:text-white"
                          }`}
                        >
                          {u.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <h2 className="m-0 text-[clamp(24px,3.1vw,36px)] font-medium leading-[1.08] tracking-[-0.03em] text-[#f5f5f7] drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
                    {act.headline}
                  </h2>
                  <p className="mt-1.5 max-w-[560px] text-[14px] leading-[1.48] text-[#86868b] sm:text-[15px] [@media(max-height:560px)]:hidden">
                    {liveHint ?? act.caption}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ACT 01: Pixar-Style Logo Intro -> Staggered Hero Reveal -> Continuous Cross-Dissolve */}
        {blends.introOpacity > 0.005 && (
          <div
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black px-6 text-center"
            style={{
              opacity: blends.introOpacity,
              transform: `scale(${0.95 + 0.05 * blends.introOpacity})`,
              filter:
                blends.introOpacity < 0.98
                  ? `blur(${((1 - blends.introOpacity) * 6).toFixed(2)}px)`
                  : "none",
              pointerEvents: blends.introOpacity > 0.4 ? "auto" : "none",
              willChange: "opacity, transform, filter",
            }}
          >
            {/* Whisper-quiet studio breath behind hero (very low contrast on pure black) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 36% 28% at 50% 44%, rgba(99, 102, 241, 0.03), transparent 70%)",
                animation: "bloomStudioBreath 7s ease-in-out infinite",
              }}
            />

            <a
              href="https://github.com/little-systems"
              target="_blank"
              rel="noreferrer"
              className="group relative z-10 mb-10 inline-flex items-center gap-2 text-[13px] font-medium text-[#86868b] no-underline transition-all duration-700 hover:text-[#f5f5f7]"
              style={{
                opacity: heroRevealed ? 1 : 0,
                transform: heroRevealed ? "translateY(0)" : "translateY(-6px)",
                pointerEvents: heroRevealed ? "auto" : "none",
                transitionDelay: heroRevealed ? "40ms" : "0ms",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <img
                src="/brand/little-systems.png"
                alt="little systems"
                className="h-5 w-5 object-contain transition-transform duration-300 ease-out group-hover:-rotate-12 group-hover:scale-110"
              />
              <span>little systems</span>
            </a>

            <PixarBloomLogo
              onComplete={handlePixarComplete}
              forceSettled={forceIntroSettled}
            />

            <h1
              className="m-0 text-[clamp(56px,9vw,112px)] font-medium leading-[0.98] tracking-[-0.04em] text-[#f5f5f7] transition-all duration-700"
              style={{
                opacity: heroRevealed ? 1 : 0,
                transform: heroRevealed ? "translateY(0)" : "translateY(14px)",
                filter: heroRevealed ? "blur(0px)" : "blur(6px)",
                transitionDelay: heroRevealed ? "90ms" : "0ms",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              Bloom
            </h1>

            <p
              className="mt-5 text-[18px] font-normal tracking-[-0.01em] text-[#86868b] transition-all duration-700"
              style={{
                opacity: heroRevealed ? 1 : 0,
                transform: heroRevealed ? "translateY(0)" : "translateY(10px)",
                transitionDelay: heroRevealed ? "190ms" : "0ms",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              A living Island for Mac. Version {release.version}.
            </p>

            <div
              className="mt-11 flex flex-wrap items-center justify-center gap-3.5 transition-all duration-700"
              style={{
                opacity: heroRevealed ? 1 : 0,
                transform: heroRevealed ? "translateY(0)" : "translateY(10px)",
                pointerEvents: heroRevealed ? "auto" : "none",
                transitionDelay: heroRevealed ? "280ms" : "0ms",
                transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
              }}
            >
              <button
                type="button"
                onClick={handleStartFilm}
                className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-full border-0 bg-[#f5f5f7] px-6 text-[14.5px] font-medium text-black transition-opacity hover:opacity-90"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Watch Keynote</span>
              </button>
              <a
                href={release.dmg.url}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.08] px-6 text-[14.5px] font-medium text-[#f5f5f7] no-underline transition hover:bg-white/[0.13]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download v{release.version}</span>
              </a>
            </div>

            <p
              className="mt-5 text-[12.5px] tracking-[-0.005em] text-[#6e6e73] transition-opacity duration-700"
              style={{
                opacity: heroRevealed ? 1 : 0,
                transitionDelay: heroRevealed ? "360ms" : "0ms",
              }}
            >
              Free · macOS {minimumOs} or later · Apple silicon
            </p>
          </div>
        )}

        {/* ACT 09 BEAT B: Continuously Dissolving Finale Curtain */}
        {blends.finaleOpacity > 0.005 && (
          <div
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black px-6 pb-14 text-center"
            style={{
              opacity: blends.finaleOpacity,
              transform: `scale(${0.96 + 0.04 * blends.finaleOpacity})`,
              filter:
                blends.finaleOpacity < 0.98
                  ? `blur(${((1 - blends.finaleOpacity) * 5).toFixed(2)}px)`
                  : "none",
              pointerEvents: blends.finaleOpacity > 0.4 ? "auto" : "none",
              willChange: "opacity, transform, filter",
            }}
          >
            <PixarBloomLogo size={62} skipIntro className="mb-6" />
            <h2 className="m-0 text-[clamp(38px,5.6vw,64px)] font-medium leading-[1.04] tracking-[-0.036em] text-[#f5f5f7]">
              Bloom for Mac.
            </h2>
            <p className="mt-4 max-w-[42ch] text-[16px] leading-[1.5] text-[#86868b]">
              Native Swift 6 for macOS {minimumOs} or later on Apple silicon. Free, and ready
              for your notch.
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
              <a
                id="download"
                ref={finaleDownloadRef}
                href={release.dmg.url}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#f5f5f7] px-6 text-[14.5px] font-medium text-black no-underline transition-opacity hover:opacity-90"
              >
                <Download className="h-4 w-4" />
                <span>Download DMG ({dmgMb} MB)</span>
              </a>
              <a
                href={release.zip.url}
                className="inline-flex h-11 items-center rounded-full bg-white/[0.08] px-5 text-[14px] font-medium text-[#f5f5f7] no-underline transition hover:bg-white/[0.13]"
              >
                ZIP ({zipMb} MB)
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-[13px]">
              <button
                type="button"
                onClick={() => setSpecsOpen(true)}
                className="cursor-pointer border-0 bg-transparent p-0 font-medium text-[#86868b] transition hover:text-[#f5f5f7]"
              >
                Checksums &amp; Open Anyway
              </button>
              <button
                type="button"
                onClick={() => {
                  scrollToProgress(0, 720);
                  window.setTimeout(() => setIsPlayingFilm(true), 740);
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 border-0 bg-transparent p-0 text-[#86868b] transition hover:text-[#f5f5f7]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Replay</span>
              </button>
            </div>

            {/* little systems Studio Signature */}
            <footer className="mt-16 flex flex-col items-center gap-3 border-t border-white/[0.06] pt-8">
              <a
                href="https://github.com/little-systems"
                target="_blank"
                rel="noreferrer"
                className="group flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-center no-underline transition-opacity hover:opacity-90"
              >
                <img
                  src="/brand/little-systems.png"
                  alt="little systems"
                  className="h-5 w-5 object-contain transition-transform duration-300 ease-out group-hover:-rotate-12 group-hover:scale-110"
                />
                <span className="text-[13px] font-medium whitespace-nowrap text-[#f5f5f7]">little systems</span>
                <span className="basis-full text-[12.5px] text-[#6e6e73] sm:basis-auto">
                  — little things for the machines we love.
                </span>
              </a>
              <nav
                aria-label="Footer"
                className="flex flex-wrap items-center justify-center gap-5 text-[12px] text-[#6e6e73]"
              >
                <a href="/faq/" className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]">
                  FAQ
                </a>
                <a href="/changelog/" className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]">
                  Changelog
                </a>
                <a href="/press/" className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]">
                  Press
                </a>
                <a href="/privacy/" className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]">
                  Privacy
                </a>
                <a href="/support/" className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]">
                  Support
                </a>
                <a href="/license/" className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]">
                  Licence
                </a>
                <a
                  href={release.releasePageUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]"
                >
                  Releases
                </a>
                <a
                  href={release.appcastUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]"
                >
                  Appcast
                </a>
                <a
                  href="https://bloom.sehaz.space"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]"
                >
                  Windows
                </a>
                <a
                  href="https://github.com/little-systems/bloom-dots"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#6e6e73] no-underline hover:text-[#f5f5f7]"
                >
                  Linux
                </a>
              </nav>
            </footer>
          </div>
        )}

        <p className="sr-only" aria-live="polite">
          {`Chapter ${act.index + 1} of ${KEYNOTE_ACTS.length}: ${act.headline}`}
        </p>
      </main>

      {/* Whisper-minimal Bottom Timeline Player — held until Pixar logo intro settles */}
      <div
        className="transition-opacity duration-700"
        style={{
          opacity: heroRevealed ? 1 : 0,
          pointerEvents: heroRevealed ? "auto" : "none",
          transitionDelay: heroRevealed ? "380ms" : "0ms",
        }}
      >
        <TimelineScrubber
          progress={progress}
          activeAct={act}
          isPlayingFilm={isPlayingFilm}
          onToggleFilm={handleToggleFilm}
          onJumpToAct={(idx) => {
            setIsPlayingFilm(false);
            keynoteAudio.playTap(96, 0.14);
            const target =
              idx === 0
                ? 0
                : idx === KEYNOTE_ACTS.length - 1
                  ? 0.985
                  : KEYNOTE_ACTS[idx].start + 0.025;
            scrollToProgress(target, 680);
          }}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
        />
      </div>

      {specsMounted && (
        <Suspense fallback={null}>
          <SpecsDrawer open={specsOpen} onClose={() => setSpecsOpen(false)} />
        </Suspense>
      )}
    </div>
  );
}
