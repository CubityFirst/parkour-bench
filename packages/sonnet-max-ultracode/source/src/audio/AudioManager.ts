/**
 * ROOFTOP FLOW - fully synthesised audio (Web Audio, no files).
 *
 * Signal flow:
 *   continuous layers (wind, whistle, slide scrape + rumble, wall-run friction) ─┐
 *   one-shot voices (steps, thumps, whooshes, chimes ...) ──────────────────────┼─> bus
 *   chime / fanfare echo send -> feedback delay -> back into bus ────────────────┘
 *   bus -> DynamicsCompressor -> master gain (settings volume) -> destination
 *
 * Budget notes
 *  - Two noise buffers (white + pink, loop-seamless) are generated ONCE; every noise source (loops and
 *    one-shots) reads from them, one-shots start at a random offset so no two bursts are identical.
 *  - Continuous layers are created once; update() only schedules AudioParam targets (setTargetAtTime),
 *    nothing is allocated per frame.
 *  - One-shots are small "voices" (a bundle of nodes). They disconnect themselves when their last source
 *    ends, are capped per category and globally, and are dropped (never queued) when the caps are hit.
 *  - Level convention: a noise `level` L gives roughly an RMS of 0.58 * L at the voice output (the band
 *    filter loss is compensated), a tone `peak` is its amplitude. Typical voice peaks stay <= ~0.4 so the
 *    bus sum stays near 0 dBFS at worst; the compressor (with its automatic make-up gain) plus a master gain
 *    of at most 0.9 keep the final output below about -4 dBFS.
 */
import type { PlayerEvents, PlayerState } from '../types';
import type { SettingsStore } from '../game/Settings';

/* -------------------------------------------------------------------------- */
/*  Small helpers                                                              */
/* -------------------------------------------------------------------------- */

/** Lowest value an exponential ramp may target (ramps to <= 0 are invalid in Web Audio). */
const FLOOR = 0.0001;

const clamp = (v: number, lo: number, hi: number): number => (v < lo ? lo : v > hi ? hi : v);
const fin = (v: number, fallback = 0): number => (Number.isFinite(v) ? v : fallback);
const rr = (lo: number, hi: number): number => lo + Math.random() * (hi - lo);
/** Exponential approach of `cur` towards `target` (frame-rate independent). */
const approach = (cur: number, target: number, dt: number, tcUp: number, tcDown: number): number =>
  cur + (target - cur) * (1 - Math.exp(-dt / (target > cur ? tcUp : tcDown)));

/** Master gain curve: perceptual-ish (v^1.5), at most 0.9 so the chain never exceeds about -4 dBFS. */
const volumeToGain = (v: number): number => 0.9 * Math.pow(clamp(fin(v, 0.7), 0, 1), 1.5);

/** Voice categories with simultaneous-voice caps (excess requests are dropped). */
type Cat = 'step' | 'move' | 'impact' | 'ui' | 'chime' | 'fanfare';
const CAPS: Readonly<Record<Cat, number>> = { step: 5, move: 6, impact: 4, ui: 3, chime: 2, fanfare: 1 };
const MAX_VOICES = 16;

/** Idle time before a pause-suspended context goes back to sleep after a UI / one-shot sound woke it. */
const SLEEP_AFTER_MS = 2800;
const PAUSE_FADE_MS = 420;

interface Voice {
  readonly cat: Cat;
  readonly nodes: AudioNode[];
  readonly sources: AudioScheduledSourceNode[];
  pending: number;
  done: boolean;
}

interface NoiseOpts {
  type: BiquadFilterType;
  f0: number;
  /** Optional end frequency of an exponential filter sweep over attack + decay. */
  f1?: number;
  q?: number;
  /** Roughly 1.7 x the target RMS (see file header). */
  level: number;
  attack: number;
  decay: number;
  pink?: boolean;
  pan?: number;
}

interface ToneOpts {
  type: OscillatorType;
  f0: number;
  f1?: number;
  /** Seconds the pitch takes to glide f0 -> f1 (default 0.6 x (attack + decay)). */
  glide?: number;
  peak: number;
  attack: number;
  decay: number;
  pan?: number;
  /** Also feed the echo send. */
  wet?: boolean;
}

function swallow(p: Promise<void> | undefined): void {
  if (p && typeof p.catch === 'function') p.catch(() => undefined);
}

/* -------------------------------------------------------------------------- */
/*  AudioManager                                                               */
/* -------------------------------------------------------------------------- */

export class AudioManager {
  private ctx: AudioContext | null = null;
  private failed = false;
  private disposed = false;
  private paused = false;
  private unsubscribe: (() => void) | null = null;
  private sleepTimer: ReturnType<typeof setTimeout> | null = null;

  // Master chain.
  private bus: GainNode | null = null;
  private out: GainNode | null = null;
  private echoSend: GainNode | null = null;
  private white: AudioBuffer | null = null;
  private pink: AudioBuffer | null = null;

  // Everything persistent (disconnected on dispose) and every looping source.
  private readonly graph: AudioNode[] = [];
  private readonly loops: AudioScheduledSourceNode[] = [];

  // Continuous layer parameters.
  private windGain: GainNode | null = null;
  private windLp: BiquadFilterNode | null = null;
  private whistleGain: GainNode | null = null;
  private whistleBp: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;
  private slideBp: BiquadFilterNode | null = null;
  private rumbleGain: GainNode | null = null;
  private wallGain: GainNode | null = null;
  private wallBp: BiquadFilterNode | null = null;
  private wallPanner: StereoPannerNode | null = null;

  // Smoothed layer state (JS side, so targets glide without zipper noise).
  private sWind = 0;
  private sWhistle = 0;
  private sSlide = 0;
  private sSlideF = 900;
  private sWall = 0;
  private sAir = 0;
  private sPan = 0;
  private lastWallSide: -1 | 0 | 1 = 1;

  // One-shot bookkeeping.
  private readonly voices = new Set<Voice>();
  private readonly catCount: Record<Cat, number> = { step: 0, move: 0, impact: 0, ui: 0, chime: 0, fanfare: 0 };
  // (worst case with every cap full: 5 steps + 6 moves + 4 impacts + 3 ui + 2 chimes + 1 fanfare, ~120 sources)
  private lastStepT = -1;
  private lastHoverT = -1;

  constructor(private readonly settings: SettingsStore) {
    // Only the cheap subscription happens here: the AudioContext is created lazily in unlock().
    this.unsubscribe = settings.subscribe((s) => this.applyVolume(s.volume));
  }

  /* ------------------------------------------------------------------------ */
  /*  Lifecycle                                                                */
  /* ------------------------------------------------------------------------ */

  /** Create / resume the AudioContext. Call from a user gesture. Safe to repeat; never throws. */
  unlock(): void {
    if (this.disposed) return;
    try {
      if (!this.ctx && !this.failed) this.createContext();
      const c = this.ctx;
      if (c && c.state !== 'running') {
        swallow(c.resume());
        if (this.paused) this.armSleep(SLEEP_AFTER_MS);
      }
    } catch {
      /* Web Audio unavailable or blocked: stay silent. */
    }
  }

  /** Fade the continuous layers out and suspend the context (or fade back in and resume). */
  setPaused(paused: boolean): void {
    if (this.disposed || paused === this.paused) return;
    this.paused = paused;
    const c = this.ctx;
    if (this.sleepTimer !== null) {
      clearTimeout(this.sleepTimer);
      this.sleepTimer = null;
    }
    if (!c) return;
    try {
      if (paused) {
        this.sWind = this.sWhistle = this.sSlide = this.sWall = this.sAir = 0;
        const now = c.currentTime;
        for (const g of [this.windGain, this.whistleGain, this.slideGain, this.rumbleGain, this.wallGain]) {
          if (!g) continue;
          g.gain.cancelScheduledValues(now);
          g.gain.setTargetAtTime(0, now, 0.07);
        }
        this.sleepTimer = setTimeout(() => {
          this.sleepTimer = null;
          if (this.paused && this.ctx && this.ctx.state === 'running') swallow(this.ctx.suspend());
        }, PAUSE_FADE_MS);
      } else if (c.state !== 'running') {
        swallow(c.resume());
      }
    } catch {
      /* ignore */
    }
  }

  /** Stop everything, disconnect every node and close the context. The manager is unusable afterwards. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.unsubscribe) this.unsubscribe();
    this.unsubscribe = null;
    if (this.sleepTimer !== null) clearTimeout(this.sleepTimer);
    this.sleepTimer = null;

    for (const v of this.voices) {
      v.done = true;
      for (const s of v.sources) {
        s.onended = null;
        try {
          s.stop();
        } catch {
          /* not started / already stopped */
        }
      }
      for (const n of v.nodes) safeDisconnect(n);
    }
    this.voices.clear();
    for (const k of Object.keys(this.catCount) as Cat[]) this.catCount[k] = 0;

    for (const s of this.loops) {
      try {
        s.stop();
      } catch {
        /* ignore */
      }
    }
    for (const n of this.loops) safeDisconnect(n);
    for (const n of this.graph) safeDisconnect(n);
    this.loops.length = 0;
    this.graph.length = 0;

    const c = this.ctx;
    this.ctx = null;
    this.bus = this.out = this.echoSend = null;
    this.windGain = this.whistleGain = this.slideGain = this.rumbleGain = this.wallGain = null;
    this.windLp = this.whistleBp = this.slideBp = this.wallBp = null;
    this.wallPanner = null;
    this.white = this.pink = null;
    if (c) {
      try {
        swallow(c.close());
      } catch {
        /* ignore */
      }
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Continuous layers                                                        */
  /* ------------------------------------------------------------------------ */

  /** Drive wind / slide scrape / wall-run friction from the player state. Call every rendered frame. */
  update(dt: number, state: PlayerState): void {
    const c = this.ctx;
    if (!c || this.disposed || this.paused || !this.windGain) return;
    const d = clamp(fin(dt, 1 / 60), 0.0005, 0.1);
    const now = c.currentTime;

    const speed = clamp(fin(state.speed), 0, 40);
    const vy = clamp(fin(state.velocity.y), -80, 80);
    const mode = state.mode;
    const momentum = clamp(fin(state.momentum), 0, 1);

    // --- wind: grows with total speed (falling counts), stronger while airborne, silent when standing.
    const airT = mode === 'air' ? 1 : mode === 'wallrun' ? 0.6 : mode === 'vault' || mode === 'mantle' ? 0.2 : 0;
    this.sAir = approach(this.sAir, airT, d, 0.12, 0.3);
    const v = Math.hypot(speed, vy * 0.85);
    const n = Math.pow(clamp((v - 2.5) / 20, 0, 1), 1.3) * (1 + 0.15 * momentum);
    const eff = clamp(n * (1 + 0.45 * this.sAir), 0, 1.3);
    this.sWind = approach(this.sWind, eff, d, 0.16, 0.4);
    this.windGain!.gain.setTargetAtTime(0.62 * this.sWind, now, 0.03);
    this.windLp!.frequency.setTargetAtTime(220 + 3400 * this.sWind, now, 0.08);

    // High thin whistle only at real speed (sprint + jump, long falls).
    const wh = Math.pow(clamp((v - 11) / 14, 0, 1), 2) * (0.4 + 0.6 * this.sAir);
    this.sWhistle = approach(this.sWhistle, wh, d, 0.25, 0.5);
    this.whistleGain!.gain.setTargetAtTime(0.085 * this.sWhistle, now, 0.04);
    this.whistleBp!.frequency.setTargetAtTime(1500 + 2200 * this.sWhistle, now, 0.1);

    // --- slide scrape: band-passed noise following slide speed, with a low rumble underneath.
    const slideT = mode === 'slide' ? clamp(speed / 11, 0.15, 1.2) : 0;
    this.sSlide = approach(this.sSlide, slideT, d, 0.05, 0.14);
    this.sSlideF = approach(this.sSlideF, 600 + 130 * speed, d, 0.1, 0.1);
    this.slideGain!.gain.setTargetAtTime(0.42 * this.sSlide, now, 0.02);
    this.slideBp!.frequency.setTargetAtTime(this.sSlideF, now, 0.05);
    this.rumbleGain!.gain.setTargetAtTime(0.55 * this.sSlide, now, 0.03);

    // --- wall run: friction noise gated by the stride so it scuffs in rhythm with the footfalls.
    const wallT = mode === 'wallrun' ? clamp(speed / 9, 0.4, 1.2) : 0;
    this.sWall = approach(this.sWall, wallT, d, 0.04, 0.1);
    const ph = fin(state.stridePhase) / Math.PI;
    const frac = ph - Math.floor(ph);
    const gate = 0.3 + 0.7 * Math.exp(-frac * 3.5);
    this.wallGain!.gain.setTargetAtTime(0.34 * this.sWall * gate, now, 0.02);
    this.wallBp!.frequency.setTargetAtTime(1300 + speed * 70, now, 0.05);
    if (state.wallSide !== 0) this.lastWallSide = state.wallSide;
    this.sPan = approach(this.sPan, this.lastWallSide * 0.55, d, 0.08, 0.08);
    this.wallPanner!.pan.setTargetAtTime(clamp(this.sPan, -1, 1), now, 0.03);
  }

  /* ------------------------------------------------------------------------ */
  /*  Player events                                                            */
  /* ------------------------------------------------------------------------ */

  footstep(e: PlayerEvents['footstep']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    // Event floods (e.g. several simulation steps in one frame) must not stack steps.
    if (c.currentTime - this.lastStepT < 0.05) return;
    const v = this.beginVoice('step');
    if (!v) return;
    const t = c.currentTime + 0.004;
    this.lastStepT = c.currentTime;
    const k = clamp(fin(e.intensity, 0.5), 0, 1.5);
    const crisp = clamp(k, 0, 1);
    const foot = e.foot === 1 ? 1 : -1;
    const wallPan = this.lastWallSide * 0.55;

    if (e.onWall) {
      // Rubber sole scuffing along a wall: brighter, narrower, with a faint squeak and a dull tap.
      this.noise(v, t, { type: 'bandpass', f0: rr(1900, 2600), q: 2.2, level: 0.12 + 0.1 * k, attack: 0.004, decay: 0.09, pan: wallPan });
      this.tone(v, t, { type: 'sine', f0: rr(170, 210), f1: 85, peak: 0.07 + 0.07 * k, attack: 0.002, decay: 0.08, pan: wallPan });
      if (Math.random() < 0.28 + 0.2 * k) {
        const f = rr(1000, 1500);
        this.tone(v, t + 0.01, { type: 'sine', f0: f, f1: f * rr(1.25, 1.6), peak: 0.022, attack: 0.01, decay: 0.08, pan: wallPan });
      }
    } else {
      // Concrete: a short filtered noise tick (crisper and brighter when sprinting) + a tiny low thump.
      const pan = foot * 0.12;
      this.noise(v, t, {
        type: 'bandpass',
        f0: (1100 + 1500 * crisp) * rr(0.88, 1.14) * (foot > 0 ? 1 : 0.94),
        q: 0.8,
        level: 0.09 + 0.13 * k,
        attack: 0.0015 + (1 - crisp) * 0.004,
        decay: 0.035 + (1 - crisp) * 0.03,
        pan,
      });
      if (k > 0.7) this.noise(v, t, { type: 'highpass', f0: 3500, level: 0.05 * crisp, attack: 0.001, decay: 0.02, pan });
      this.tone(v, t, { type: 'sine', f0: rr(105, 135), f1: 52, glide: 0.06, peak: 0.11 + 0.1 * k, attack: 0.002, decay: 0.075, pan });
    }
  }

  jump(e: PlayerEvents['jump']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.004;
    // Cloth / air whoosh for every jump.
    this.noise(v, t, { type: 'bandpass', f0: rr(450, 650), f1: rr(1500, 2100), q: 0.9, level: 0.17, attack: 0.035, decay: 0.2 });
    if (e.fromWall) {
      const pan = this.lastWallSide * 0.55;
      this.tone(v, t, { type: 'sine', f0: 170, f1: 75, glide: 0.07, peak: 0.17, attack: 0.002, decay: 0.09, pan });
      this.noise(v, t, { type: 'bandpass', f0: 2200, q: 2, level: 0.14, attack: 0.003, decay: 0.08, pan });
      if (Math.random() < 0.5) {
        const f = rr(1100, 1500);
        this.tone(v, t + 0.015, { type: 'sine', f0: f, f1: f * 1.45, peak: 0.025, attack: 0.01, decay: 0.09, pan });
      }
    } else if (e.fromSlide) {
      this.noise(v, t, { type: 'lowpass', f0: 900, f1: 300, q: 0.7, level: 0.14, attack: 0.01, decay: 0.15 });
      this.tone(v, t, { type: 'sine', f0: 110, f1: 60, peak: 0.12, attack: 0.002, decay: 0.09 });
    } else {
      this.tone(v, t, { type: 'sine', f0: 135, f1: 68, glide: 0.06, peak: 0.11, attack: 0.002, decay: 0.09 });
      this.noise(v, t, { type: 'bandpass', f0: 3000, q: 0.7, level: 0.06, attack: 0.02, decay: 0.12 });
    }
  }

  land(e: PlayerEvents['land']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const impact = clamp(fin(e.impact), 0, 40);
    if (impact < 1.5) return;
    const v = this.beginVoice('impact');
    if (!v) return;
    const t = c.currentTime + 0.003;
    const n = clamp((impact - 3) / 22, 0, 1); // 4 m/s soft ... 25 m/s very hard

    // Body thump sweeping down + a noise burst whose weight grows with the impact.
    this.tone(v, t, { type: 'sine', f0: 110, f1: 45, glide: 0.1 + 0.1 * n, peak: 0.1 + 0.38 * n, attack: 0.002, decay: 0.12 + 0.1 * n });
    this.noise(v, t, { type: 'lowpass', f0: 900 + 900 * n, q: 0.7, level: 0.1 + 0.3 * n, attack: 0.002, decay: 0.07 + 0.1 * n });
    this.noise(v, t, { type: 'bandpass', f0: 2400, q: 1, level: 0.04 + 0.12 * n, attack: 0.001, decay: 0.04 });
    if (e.hard || n > 0.55) {
      // Hard landing: a short low boom with a rumble tail.
      this.tone(v, t, { type: 'sine', f0: 70, f1: 32, glide: 0.4, peak: 0.12 + 0.3 * n, attack: 0.004, decay: 0.5 });
      this.noise(v, t, { type: 'lowpass', f0: 260, q: 0.7, level: 0.1 + 0.2 * n, attack: 0.004, decay: 0.34, pink: true });
    }
  }

  slideStart(e: PlayerEvents['slideStart']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.004;
    const k = clamp(fin(e.speed, 8) / 11, 0.3, 1.3);
    this.tone(v, t, { type: 'sine', f0: 95, f1: 48, glide: 0.1, peak: 0.14 * k, attack: 0.003, decay: 0.13 });
    this.noise(v, t, { type: 'bandpass', f0: 500, f1: 1700, q: 1, level: 0.2 * k, attack: 0.02, decay: 0.22 });
  }

  slideEnd(): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.004;
    this.noise(v, t, { type: 'bandpass', f0: 1500, f1: 700, q: 1, level: 0.08, attack: 0.01, decay: 0.14 });
    this.tone(v, t, { type: 'sine', f0: 150, f1: 90, peak: 0.05, attack: 0.003, decay: 0.07 });
  }

  wallRunStart(e: PlayerEvents['wallRunStart']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    this.lastWallSide = e.side === -1 ? -1 : 1;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.004;
    const pan = this.lastWallSide * 0.55;
    // Hands / shoulder meeting the wall, then a rubber squeak.
    this.tone(v, t, { type: 'sine', f0: 150, f1: 70, glide: 0.07, peak: 0.18, attack: 0.002, decay: 0.09, pan });
    this.noise(v, t, { type: 'bandpass', f0: 2000, q: 1.6, level: 0.16, attack: 0.003, decay: 0.1, pan });
    const f = rr(1000, 1400);
    this.tone(v, t + 0.02, { type: 'sine', f0: f, f1: f * 1.5, peak: 0.032, attack: 0.012, decay: 0.12, pan });
  }

  wallRunEnd(e: PlayerEvents['wallRunEnd']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    // 'landed' is covered by land(); 'jump' by jump().
    if (e.reason === 'landed' || e.reason === 'jump') return;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.004;
    const pan = this.lastWallSide * 0.55;
    const soft = e.reason === 'cancel' ? 0.6 : 1;
    this.noise(v, t, { type: 'bandpass', f0: 2400, f1: 900, q: 1.4, level: 0.09 * soft, attack: 0.005, decay: 0.15, pan });
  }

  vault(e: PlayerEvents['vault']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.004;
    const k = clamp(fin(e.height, 0.9) / 1.2, 0.3, 1.2);
    // Hand slap on the obstacle, air whoosh over it, foot landing on the far side.
    this.tone(v, t, { type: 'sine', f0: 200, f1: 95, glide: 0.06, peak: 0.13 * k, attack: 0.002, decay: 0.08 });
    this.noise(v, t, { type: 'bandpass', f0: 1400, q: 1.2, level: 0.13 * k, attack: 0.002, decay: 0.06 });
    this.noise(v, t + 0.02, { type: 'bandpass', f0: 350, f1: 1300, q: 0.9, level: 0.16, attack: 0.06, decay: 0.3 });
    const t1 = t + 0.3;
    this.tone(v, t1, { type: 'sine', f0: 125, f1: 60, glide: 0.07, peak: 0.14, attack: 0.002, decay: 0.09 });
    this.noise(v, t1, { type: 'bandpass', f0: 1300, q: 0.9, level: 0.1, attack: 0.002, decay: 0.05 });
  }

  mantle(e: PlayerEvents['mantle']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.004;
    const k = clamp(fin(e.height, 1.2) / 2, 0.3, 1);
    // Grab slap, strained scrape while pulling up, then the knee / foot landing on top.
    this.noise(v, t, { type: 'bandpass', f0: 1100, q: 1, level: 0.14, attack: 0.002, decay: 0.07 });
    this.tone(v, t, { type: 'sine', f0: 160, f1: 80, glide: 0.07, peak: 0.15, attack: 0.002, decay: 0.09 });
    this.noise(v, t + 0.05, { type: 'lowpass', f0: 500, f1: 1300, q: 0.7, level: 0.1, attack: 0.08, decay: 0.3 });
    const t1 = t + 0.42;
    this.tone(v, t1, { type: 'sine', f0: 120, f1: 55, glide: 0.08, peak: 0.16 * k + 0.05, attack: 0.002, decay: 0.1 });
    this.noise(v, t1, { type: 'bandpass', f0: 900, q: 0.9, level: 0.09, attack: 0.002, decay: 0.07 });
  }

  bump(e: PlayerEvents['bump']): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('impact');
    if (!v) return;
    const t = c.currentTime + 0.003;
    const k = clamp(fin(e.speed, 6) / 12, 0.1, 1.2);
    this.tone(v, t, { type: 'sine', f0: 90, f1: 40, glide: 0.12, peak: 0.2 + 0.3 * k, attack: 0.002, decay: 0.16 });
    this.noise(v, t, { type: 'lowpass', f0: 650, q: 0.7, level: 0.1 + 0.15 * k, attack: 0.002, decay: 0.09 });
  }

  respawn(): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('move');
    if (!v) return;
    const t = c.currentTime + 0.01;
    // Soft sweeping whoosh and a gentle low swell.
    this.noise(v, t, { type: 'bandpass', f0: 200, f1: 2400, q: 0.7, level: 0.16, attack: 0.2, decay: 0.5 });
    this.tone(v, t, { type: 'sine', f0: 110, f1: 165, glide: 0.5, peak: 0.07, attack: 0.15, decay: 0.5 });
  }

  /* ------------------------------------------------------------------------ */
  /*  Jingles and UI                                                           */
  /* ------------------------------------------------------------------------ */

  /** Soft three-note bell chime (G5 B5 D6) with a little echo. */
  checkpoint(): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('chime');
    if (!v) return;
    const t = c.currentTime + 0.01;
    this.bell(v, t, 783.99, 0.13, 1.1);
    this.bell(v, t + 0.11, 987.77, 0.12, 1.1);
    this.bell(v, t + 0.22, 1174.66, 0.12, 1.5);
  }

  /** Rising C major arpeggio over a warm pad, about 2 s. */
  finish(): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('fanfare');
    if (!v) return;
    const t = c.currentTime + 0.01;

    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093];
    for (let i = 0; i < notes.length; i++) {
      const last = i === notes.length - 1;
      this.bell(v, t + i * 0.085, notes[i]!, last ? 0.12 : 0.1, last ? 1.3 : 0.8);
    }

    // Pad: detuned saws through a low-pass, slow swell and release (about 2.3 s).
    const ctx = this.ctx!;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    lp.Q.value = 0.5;
    const pad = ctx.createGain();
    pad.gain.setValueAtTime(FLOOR, t);
    pad.gain.linearRampToValueAtTime(0.06, t + 0.4);
    pad.gain.linearRampToValueAtTime(0.05, t + 1.2);
    pad.gain.exponentialRampToValueAtTime(FLOOR, t + 2.0);
    lp.connect(pad);
    pad.connect(this.bus!);
    v.nodes.push(lp, pad);
    const padNotes: ReadonlyArray<readonly [number, number]> = [
      [130.81, 0],
      [196, 0],
      [261.63, -7],
      [261.63, 7],
      [329.63, 0],
      [392, 0],
    ];
    for (const [f, cents] of padNotes) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = cents;
      o.connect(lp);
      o.start(t);
      o.stop(t + 2.05);
      v.nodes.push(o);
      this.track(v, o);
    }
  }

  uiClick(): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    const v = this.beginVoice('ui');
    if (!v) return;
    const t = c.currentTime + 0.003;
    this.tone(v, t, { type: 'sine', f0: 1500, f1: 1000, glide: 0.03, peak: 0.06, attack: 0.001, decay: 0.04 });
    this.noise(v, t, { type: 'highpass', f0: 5000, level: 0.03, attack: 0.001, decay: 0.015 });
  }

  uiHover(): void {
    const c = this.ctx;
    if (!c || this.disposed) return;
    if (c.currentTime - this.lastHoverT < 0.045) return;
    const v = this.beginVoice('ui');
    if (!v) return;
    this.lastHoverT = c.currentTime;
    this.tone(v, c.currentTime + 0.003, { type: 'sine', f0: 2200, peak: 0.022, attack: 0.002, decay: 0.03 });
  }

  /* ------------------------------------------------------------------------ */
  /*  Voice building blocks                                                    */
  /* ------------------------------------------------------------------------ */

  /** Bell: inharmonic sine partials with separate decays, sent to the echo. Reuses one voice. */
  private bell(v: Voice, t: number, f: number, peak: number, decay: number): void {
    this.tone(v, t, { type: 'sine', f0: f, peak, attack: 0.003, decay, wet: true });
    this.tone(v, t, { type: 'sine', f0: f * 2.756, peak: peak * 0.28, attack: 0.002, decay: decay * 0.5, wet: true });
    this.tone(v, t, { type: 'sine', f0: f * 5.404, peak: peak * 0.1, attack: 0.002, decay: decay * 0.28, wet: true });
  }

  /** Add one enveloped noise burst to a voice. */
  private noise(v: Voice, t: number, o: NoiseOpts): void {
    const ctx = this.ctx!;
    const buf = (o.pink ? this.pink : this.white)!;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = o.type;
    const q = o.q ?? 0.7;
    f.Q.value = q;
    const end = t + o.attack + o.decay;
    f.frequency.setValueAtTime(o.f0, t);
    if (o.f1 !== undefined) f.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), end);
    const mid = o.f1 !== undefined ? Math.sqrt(o.f0 * o.f1) : o.f0;
    const g = this.envelope(t, o.level * this.bandComp(o.type, mid, q, !!o.pink), o.attack, o.decay);
    src.connect(f);
    f.connect(g);
    v.nodes.push(src, f, g);
    this.route(v, g, o.pan ?? 0, false);
    const dur = o.attack + o.decay + 0.03;
    const offset = Math.random() * Math.max(0, buf.duration - dur - 0.01);
    src.start(t, offset, dur);
    this.track(v, src);
  }

  /** Add one enveloped oscillator (optionally gliding in pitch) to a voice. */
  private tone(v: Voice, t: number, o: ToneOpts): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = o.type;
    osc.frequency.setValueAtTime(Math.max(1, o.f0), t);
    if (o.f1 !== undefined) {
      const glide = o.glide ?? 0.6 * (o.attack + o.decay);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f1), t + Math.max(0.005, glide));
    }
    const g = this.envelope(t, o.peak, o.attack, o.decay);
    osc.connect(g);
    v.nodes.push(osc, g);
    this.route(v, g, o.pan ?? 0, !!o.wet);
    osc.start(t);
    osc.stop(t + o.attack + o.decay + 0.04);
    this.track(v, osc);
  }

  /** Gain node with a click-free attack (linear) and exponential decay to FLOOR. */
  private envelope(t: number, peak: number, attack: number, decay: number): GainNode {
    const g = this.ctx!.createGain();
    const p = Math.max(FLOOR * 2, fin(peak, FLOOR * 2));
    g.gain.setValueAtTime(FLOOR, t);
    g.gain.linearRampToValueAtTime(p, t + Math.max(0.001, attack));
    g.gain.exponentialRampToValueAtTime(FLOOR, t + Math.max(0.001, attack) + Math.max(0.01, decay));
    return g;
  }

  /** Connect a voice's output gain to the bus (through an optional stereo panner) and the echo send. */
  private route(v: Voice, g: GainNode, pan: number, wet: boolean): void {
    const ctx = this.ctx!;
    let tail: AudioNode = g;
    if (Math.abs(pan) > 0.01 && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(fin(pan), -1, 1);
      g.connect(p);
      v.nodes.push(p);
      tail = p;
    }
    tail.connect(this.bus!);
    if (wet) tail.connect(this.echoSend!);
  }

  /**
   * Gain compensation so that a band-limited slice of white noise has about the same loudness whatever
   * the filter: the passed power fraction is estimated and its square root undone. Capped to stay sane.
   */
  private bandComp(type: BiquadFilterType, f: number, q: number, pink: boolean): number {
    if (pink) return 2.7;
    const nyq = this.ctx!.sampleRate / 2;
    let frac: number;
    if (type === 'bandpass') frac = (1.2 * f) / q / nyq;
    else if (type === 'lowpass') frac = (1.3 * f) / nyq;
    else if (type === 'highpass') frac = 1 - f / nyq;
    else frac = 1;
    return 1 / Math.sqrt(clamp(frac, 0.01, 1));
  }

  /* ------------------------------------------------------------------------ */
  /*  Voice bookkeeping                                                        */
  /* ------------------------------------------------------------------------ */

  /** Reserve a voice slot (or null when over the caps / the context is not usable). */
  private beginVoice(cat: Cat): Voice | null {
    const c = this.ctx;
    if (!c || this.disposed || !this.bus) return null;
    if (c.state !== 'running') {
      // Suspended because we paused: UI / jingle sounds wake the context briefly. Otherwise (autoplay
      // policy not satisfied yet) stay silent instead of queueing sounds that would burst out later.
      if (!this.paused) return null;
      swallow(c.resume());
    }
    if (this.paused) this.armSleep(SLEEP_AFTER_MS);
    if (this.voices.size >= MAX_VOICES || this.catCount[cat] >= CAPS[cat]) return null;
    const v: Voice = { cat, nodes: [], sources: [], pending: 0, done: false };
    this.voices.add(v);
    this.catCount[cat]++;
    return v;
  }

  /** Register a started source: when the last one ends the voice disconnects itself. */
  private track(v: Voice, src: AudioScheduledSourceNode): void {
    v.pending++;
    v.sources.push(src);
    src.onended = () => {
      v.pending--;
      if (v.pending <= 0) this.releaseVoice(v);
    };
  }

  private releaseVoice(v: Voice): void {
    if (v.done) return;
    v.done = true;
    for (const n of v.nodes) safeDisconnect(n);
    if (this.voices.delete(v)) this.catCount[v.cat] = Math.max(0, this.catCount[v.cat] - 1);
  }

  /** (Re)arm the "go back to sleep" timer used while paused. */
  private armSleep(ms: number): void {
    if (!this.paused) return;
    if (this.sleepTimer !== null) clearTimeout(this.sleepTimer);
    this.sleepTimer = setTimeout(() => {
      this.sleepTimer = null;
      if (this.paused && this.ctx && this.ctx.state === 'running') swallow(this.ctx.suspend());
    }, ms);
  }

  private applyVolume(volume: number): void {
    const c = this.ctx;
    if (!c || !this.out || this.disposed) return;
    this.out.gain.setTargetAtTime(volumeToGain(volume), c.currentTime, 0.03);
  }

  /* ------------------------------------------------------------------------ */
  /*  Graph construction                                                       */
  /* ------------------------------------------------------------------------ */

  private createContext(): void {
    const g = globalThis as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext };
    const Ctor = g.AudioContext ?? g.webkitAudioContext;
    if (!Ctor) {
      this.failed = true;
      return;
    }
    let ctx: AudioContext;
    try {
      ctx = new Ctor({ latencyHint: 'interactive' });
    } catch {
      this.failed = true;
      return;
    }
    try {
      this.buildGraph(ctx);
      this.ctx = ctx;
    } catch {
      this.failed = true;
      this.ctx = null;
      for (const n of this.loops) safeDisconnect(n);
      for (const n of this.graph) safeDisconnect(n);
      this.loops.length = 0;
      this.graph.length = 0;
      this.bus = this.out = this.echoSend = null;
      try {
        swallow(ctx.close());
      } catch {
        /* ignore */
      }
    }
  }

  private node<T extends AudioNode>(n: T): T {
    this.graph.push(n);
    return n;
  }

  private buildGraph(ctx: AudioContext): void {
    // Master chain: bus -> compressor -> master gain -> speakers.
    const bus = this.node(ctx.createGain());
    const comp = this.node(ctx.createDynamicsCompressor());
    comp.threshold.value = -10;
    comp.knee.value = 8;
    comp.ratio.value = 12;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    const out = this.node(ctx.createGain());
    out.gain.value = volumeToGain(this.settings.get().volume);
    bus.connect(comp);
    comp.connect(out);
    out.connect(ctx.destination);
    this.bus = bus;
    this.out = out;

    // Echo send for the chimes: delay with damped feedback, returning into the bus.
    const send = this.node(ctx.createGain());
    send.gain.value = 0.24;
    const delay = this.node(ctx.createDelay(1));
    delay.delayTime.value = 0.19;
    const damp = this.node(ctx.createBiquadFilter());
    damp.type = 'lowpass';
    damp.frequency.value = 2800;
    const fb = this.node(ctx.createGain());
    fb.gain.value = 0.32;
    send.connect(delay);
    delay.connect(damp);
    damp.connect(fb);
    fb.connect(delay);
    damp.connect(bus);
    this.echoSend = send;

    // Noise buffers, generated once.
    this.white = this.makeNoise(ctx, 2.5, false);
    this.pink = this.makeNoise(ctx, 3, true);

    // Wind: pink noise -> low-pass (cutoff follows speed) -> gain, with slow gust modulation.
    const windGain = this.node(ctx.createGain());
    windGain.gain.value = 0;
    const windMod = this.node(ctx.createGain());
    windMod.gain.value = 0.84;
    const windLp = this.node(ctx.createBiquadFilter());
    windLp.type = 'lowpass';
    windLp.frequency.value = 220;
    windLp.Q.value = 0.6;
    this.loop(ctx, this.pink, windLp);
    windLp.connect(windGain);
    windGain.connect(windMod);
    windMod.connect(bus);
    this.lfo(ctx, 0.17, 0.12, windMod.gain);
    this.lfo(ctx, 0.43, 0.05, windMod.gain);
    this.windGain = windGain;
    this.windLp = windLp;

    // Whistle: narrow band of white noise, only audible at high speed.
    const whistleBp = this.node(ctx.createBiquadFilter());
    whistleBp.type = 'bandpass';
    whistleBp.frequency.value = 1500;
    whistleBp.Q.value = 6;
    const whistleGain = this.node(ctx.createGain());
    whistleGain.gain.value = 0;
    this.loop(ctx, this.white, whistleBp);
    whistleBp.connect(whistleGain);
    whistleGain.connect(bus);
    this.whistleBp = whistleBp;
    this.whistleGain = whistleGain;

    // Slide: band-passed white noise scrape + low-passed pink rumble.
    const slideBp = this.node(ctx.createBiquadFilter());
    slideBp.type = 'bandpass';
    slideBp.frequency.value = 900;
    slideBp.Q.value = 1.1;
    const slideGain = this.node(ctx.createGain());
    slideGain.gain.value = 0;
    this.loop(ctx, this.white, slideBp);
    slideBp.connect(slideGain);
    slideGain.connect(bus);
    const rumbleLp = this.node(ctx.createBiquadFilter());
    rumbleLp.type = 'lowpass';
    rumbleLp.frequency.value = 380;
    const rumbleGain = this.node(ctx.createGain());
    rumbleGain.gain.value = 0;
    this.loop(ctx, this.pink, rumbleLp);
    rumbleLp.connect(rumbleGain);
    rumbleGain.connect(bus);
    this.slideBp = slideBp;
    this.slideGain = slideGain;
    this.rumbleGain = rumbleGain;

    // Wall run: friction noise, panned to the wall side.
    const wallBp = this.node(ctx.createBiquadFilter());
    wallBp.type = 'bandpass';
    wallBp.frequency.value = 1800;
    wallBp.Q.value = 1.8;
    const wallGain = this.node(ctx.createGain());
    wallGain.gain.value = 0;
    const wallPanner = this.node(ctx.createStereoPanner());
    this.loop(ctx, this.white, wallBp);
    wallBp.connect(wallGain);
    wallGain.connect(wallPanner);
    wallPanner.connect(bus);
    this.wallBp = wallBp;
    this.wallGain = wallGain;
    this.wallPanner = wallPanner;
  }

  /** Start a looping noise source (random start offset) into `dest`. */
  private loop(ctx: AudioContext, buf: AudioBuffer, dest: AudioNode): void {
    const s = ctx.createBufferSource();
    s.buffer = buf;
    s.loop = true;
    s.connect(dest);
    s.start(0, Math.random() * buf.duration);
    this.loops.push(s);
  }

  /** Slow sine LFO adding +-depth to an AudioParam. */
  private lfo(ctx: AudioContext, hz: number, depth: number, target: AudioParam): void {
    const o = ctx.createOscillator();
    o.frequency.value = hz;
    const d = ctx.createGain();
    d.gain.value = depth;
    o.connect(d);
    d.connect(target);
    o.start();
    this.loops.push(o);
    this.graph.push(d);
  }

  /**
   * White (uniform) or pink (Paul Kellet filter) noise, mono. The tail is cross-faded into the head
   * (equal power) so looping is seamless. Pink is normalised to RMS 0.3, white is uniform in [-1, 1].
   */
  private makeNoise(ctx: AudioContext, seconds: number, pink: boolean): AudioBuffer {
    const len = Math.floor(seconds * ctx.sampleRate);
    const fade = Math.min(Math.floor(len / 4), 2048);
    const src = new Float32Array(len + fade);
    if (pink) {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < src.length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        src[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
        b6 = w * 0.115926;
      }
    } else {
      for (let i = 0; i < src.length; i++) src[i] = Math.random() * 2 - 1;
    }
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    data.set(src.subarray(0, len));
    for (let i = 0; i < fade; i++) {
      const a = i / fade;
      data[i] = src[i]! * Math.sqrt(a) + src[len + i]! * Math.sqrt(1 - a);
    }
    if (pink) {
      let sum = 0;
      for (let i = 0; i < len; i++) sum += data[i]! * data[i]!;
      const gain = 0.3 / Math.max(1e-6, Math.sqrt(sum / len));
      for (let i = 0; i < len; i++) data[i] = data[i]! * gain;
    }
    return buffer;
  }
}

function safeDisconnect(n: AudioNode): void {
  try {
    n.disconnect();
  } catch {
    /* already disconnected */
  }
}
