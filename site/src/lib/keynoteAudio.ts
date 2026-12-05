/**
 * Web Audio Keynote Score + Psychoacoustic Tactile Foley + Progressive Haptics.
 * - Unlocks cleanly on the visitor's first gesture (Play Keynote or Sound toggle).
 * - Synthesizes sub-15ms tactile micro-thuds (~95 Hz) synced to spring physics,
 *   soft glass shimmers, agent pings, and device chimes.
 * - Runs a warm, restrained generative Keynote chord bed that feeds the live
 *   5-band FFT visualizer and responds to the Per-App Sound Mixer slider in real time.
 */
class KeynoteAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private foleyGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private freqData: Uint8Array<ArrayBuffer> | null = null;
  private chordTimer: number | null = null;
  private step = 0;

  private soundEnabled = false;
  private musicPlaying = false;
  private channelVolume = 0.82;
  private channelMuted = false;

  private readonly chords: number[][] = [
    [220.0, 261.63, 329.63, 392.0], // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 392.0], // G6
    [164.81, 196.0, 246.94, 329.63], // Em7
  ];

  private ensureContext(): AudioContext | null {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return this.ctx;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = 1;

    this.foleyGain = ctx.createGain();
    this.foleyGain.gain.value = 0.55;

    this.musicGain = ctx.createGain();
    this.musicGain.gain.value = 0.0001;

    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 256;
    this.analyser.smoothingTimeConstant = 0.78;
    this.freqData = new Uint8Array(new ArrayBuffer(this.analyser.frequencyBinCount));

    this.musicGain.connect(this.analyser);
    this.analyser.connect(this.masterGain);
    this.foleyGain.connect(this.masterGain);
    this.masterGain.connect(ctx.destination);

    return ctx;
  }

  private vibrate(ms = 8) {
    if (!this.soundEnabled) return;
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      const activation = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
        .userActivation;
      if (activation && !activation.hasBeenActive) return;
      try {
        navigator.vibrate(ms);
      } catch {
        // Unsupported on macOS browsers; acoustic foley carries the sensation
      }
    }
  }

  unlockAndEnable(enableMusic = false) {
    this.soundEnabled = true;
    this.ensureContext();
    if (enableMusic) this.setMusicPlaying(true);
    this.applyMusicGain();
  }

  setSoundEnabled(enabled: boolean) {
    this.soundEnabled = enabled;
    if (enabled) {
      this.ensureContext();
    }
    this.applyMusicGain();
  }

  isSoundEnabled() {
    return this.soundEnabled;
  }

  setMusicPlaying(playing: boolean) {
    this.musicPlaying = playing;
    if (playing) {
      this.soundEnabled = true;
      this.ensureContext();
      this.startChords();
    } else {
      this.stopChords();
    }
    this.applyMusicGain();
  }

  setChannel(volumePercent: number, muted: boolean) {
    this.channelVolume = Math.max(0, Math.min(1, volumePercent / 100));
    this.channelMuted = muted;
    this.applyMusicGain();
  }

  private applyMusicGain() {
    if (!this.ctx || !this.musicGain) return;
    const active = this.soundEnabled && this.musicPlaying && !this.channelMuted;
    const target = active ? Math.max(0.0001, this.channelVolume * 0.16) : 0.0001;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.05);
  }

  private startChords() {
    if (this.chordTimer !== null) return;
    this.triggerChord();
    this.chordTimer = window.setInterval(() => this.triggerChord(), 2400);
  }

  private stopChords() {
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
  }

  private triggerChord() {
    if (!this.ctx || !this.musicGain || !this.musicPlaying || !this.soundEnabled) return;
    const now = this.ctx.currentTime;
    const chord = this.chords[this.step % this.chords.length];
    this.step += 1;

    chord.forEach((freq, idx) => {
      if (!this.ctx || !this.musicGain) return;
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const env = this.ctx.createGain();

      osc.type = idx === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(freq, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(880 + idx * 170, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(idx === 0 ? 0.28 : 0.15, now + 0.35);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 2.55);

      osc.connect(filter);
      filter.connect(env);
      env.connect(this.musicGain);

      osc.start(now);
      osc.stop(now + 2.65);
    });
  }

  /**
   * Sub-15ms damped tactile impulse (~95 Hz) — psychoacoustic Force Touch click.
   */
  playTap(pitch = 96, gainLevel = 0.16) {
    this.vibrate(6);
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.foleyGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(pitch * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(pitch * 0.55, now + 0.014);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainLevel, now + 0.002);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

    osc.connect(env);
    env.connect(this.foleyGain);
    osc.start(now);
    osc.stop(now + 0.02);
  }

  /**
   * Soft liquid glass shimmer for material wipes & Lyrics detach.
   */
  playGlassShimmer() {
    this.vibrate(10);
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.foleyGain) return;
    const now = ctx.currentTime;

    [587.33, 880.0].forEach((freq, idx) => {
      if (!this.foleyGain) return;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.035);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.03, now + 0.28 + idx * 0.035);

      env.gain.setValueAtTime(0.0001, now + idx * 0.035);
      env.gain.linearRampToValueAtTime(0.055, now + 0.05 + idx * 0.035);
      env.gain.exponentialRampToValueAtTime(0.0001, now + 0.34 + idx * 0.035);

      osc.connect(env);
      env.connect(this.foleyGain);
      osc.start(now + idx * 0.035);
      osc.stop(now + 0.38 + idx * 0.035);
    });
  }

  /**
   * Gentle two-tone macOS-like chime for Agent attention or Device connect.
   */
  playChime(high = false) {
    this.vibrate(10);
    if (!this.soundEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.foleyGain) return;
    const now = ctx.currentTime;
    const notes = high ? [523.25, 659.25] : [440, 554.37];

    notes.forEach((freq, i) => {
      if (!this.foleyGain) return;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, now + i * 0.07);

      env.gain.setValueAtTime(0.0001, now + i * 0.07);
      env.gain.linearRampToValueAtTime(0.06, now + i * 0.07 + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.07 + 0.24);

      osc.connect(env);
      env.connect(this.foleyGain);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.26);
    });
  }

  getBands(): number[] {
    if (!this.musicPlaying || !this.soundEnabled || !this.analyser || !this.freqData) {
      return [0.18, 0.18, 0.18, 0.18, 0.18];
    }
    this.analyser.getByteFrequencyData(this.freqData);
    const ranges: [number, number][] = [
      [1, 4],
      [4, 9],
      [9, 16],
      [16, 26],
      [26, 42],
    ];
    return ranges.map(([start, end]) => {
      let sum = 0;
      for (let i = start; i < end; i++) {
        sum += this.freqData![i] ?? 0;
      }
      const avg = sum / Math.max(1, end - start) / 255;
      const shaped = Math.pow(Math.min(1, avg * 1.65), 0.75);
      return Math.max(0.18, Math.min(1, 0.18 + shaped * 0.82));
    });
  }
}

export const keynoteAudio = new KeynoteAudioEngine();
