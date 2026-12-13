/**
 * ROOFTOP FLOW - fully synthesised audio.
 *
 * Every sound in the game is generated at runtime with the Web Audio API: there
 * is not a single audio asset in the project. The palette is deliberately dry
 * and percussive - this is movement feedback, not music, so nothing rings for
 * longer than it has to and nothing competes with the player's own rhythm.
 *
 * Signal flow:
 *
 *   one-shots ──┐
 *   slide loop ─┼─> bus (GainNode) ─> compressor ─> master (0.35) ─> destination
 *   scrape loop ┤
 *   wind loop ──┘
 *
 * The compressor exists purely so that a pile-up of simultaneous one-shots
 * (land + footstep + vault + checkpoint on the same frame) ducks instead of
 * clipping.
 *
 * Robustness rules that this module follows:
 *  - The AudioContext is created lazily, inside `resume()`, which the UI calls
 *    from a real user gesture. Constructing one before a gesture produces a
 *    console warning in Chrome and a suspended context everywhere else.
 *  - If `AudioContext` does not exist, or constructing it throws, every public
 *    method silently becomes a no-op. The game must never break over audio.
 *  - One-shot voices are counted. Above `MAX_ONESHOT_VOICES` new one-shots are
 *    dropped, so a pathological frame can never flood the graph.
 *  - Every one-shot disconnects itself from `onended`, so the nodes become
 *    garbage immediately rather than lingering until the context is closed.
 */

import { clamp, makeRng } from '../core/MathUtils.ts';
import {
  SLIDE_MAX_SPEED,
  SPRINT_SPEED,
  WALK_SPEED,
  WALLRUN_MAX_TIME,
} from '../core/Constants.ts';
import type { Settings } from '../game/GameState.ts';
import type { PlayerState } from '../player/PlayerState.ts';

/* ------------------------------------------------------------------ setup */

/** Master output level. Everything else is mixed relative to this. */
const MASTER_GAIN = 0.35;
/** Hard cap on simultaneously scheduled one-shot sources. */
const MAX_ONESHOT_VOICES = 24;
/** Length of the shared white-noise buffer, in seconds. */
const NOISE_SECONDS = 1.0;
/** Floor used for exponential ramps (they may never reach exactly zero). */
const EPS = 0.0001;
/** Shortest spacing between two footstep one-shots, in seconds. */
const MIN_FOOTSTEP_INTERVAL = 0.085;
/** A loop is only auto-healed once it is at least this old, so that a start
 *  event arriving one frame before the matching state change is not undone. */
const LOOP_HEAL_GRACE = 0.18;
/** Downward speed that counts as a maximally heavy landing. */
const LANDING_REFERENCE_SPEED = 17.0;

/**
 * Narrow structural type for the Safari-prefixed constructor. Widening `window`
 * with an optional property is a safe cast - no `any` involved.
 */
type AudioWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };

/** A looping noise voice (slide scrape, wall scrape, wind). */
interface LoopVoice {
  source: AudioBufferSourceNode;
  filter: BiquadFilterNode;
  gain: GainNode;
}

/* ---------------------------------------------------------------- manager */

export class AudioManager {
  private readonly settings: Settings;

  private ctx: AudioContext | null = null;
  /** Set once we know the Web Audio API is unusable; all methods no-op. */
  private unavailable = false;
  private enabled: boolean;

  private master: GainNode | null = null;
  private bus: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noise: AudioBuffer | null = null;

  private wind: LoopVoice | null = null;
  private slide: LoopVoice | null = null;
  private scrape: LoopVoice | null = null;
  /** Seconds the slide / scrape loops have been running (auto-heal grace). */
  private slideAge = 0;
  private scrapeAge = 0;

  /** Live one-shot sources, decremented from `onended`. */
  private liveVoices = 0;
  /** Deterministic jitter source - never `Math.random()`. */
  private readonly rng = makeRng(0x5eed1e);
  /** Rotating footstep index so consecutive steps are never identical. */
  private stepIndex = 0;
  /** Time (context clock) of the last footstep, for rate limiting. */
  private lastFootstepAt = -1;
  /** True once `dispose()` has run; every method is a no-op afterwards. */
  private disposed = false;

  constructor(settings: Settings) {
    this.settings = settings;
    this.enabled = settings.audioEnabled;

    // Deliberately no AudioContext here - see the file header.
  }

  /* ------------------------------------------------------------ lifecycle */

  /**
   * Creates the context on first call (must come from a user gesture) and
   * resumes it on every later call. Never rejects.
   */
  async resume(): Promise<void> {
    if (this.disposed || this.unavailable) return;
    if (!this.ctx) {
      if (!this.createContext()) return;
    }
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      if (ctx.state !== 'running') await ctx.resume();
    } catch {
      /* The user agent refused to start audio - keep playing silently. */
    }
  }

  /** Builds the context and the permanent part of the graph. */
  private createContext(): boolean {
    const w = window as AudioWindow;
    const Ctor = w.AudioContext ?? w.webkitAudioContext;
    if (!Ctor) {
      this.unavailable = true;
      return false;
    }
    let ctx: AudioContext;
    try {
      ctx = new Ctor({ latencyHint: 'interactive' });
    } catch {
      this.unavailable = true;
      return false;
    }

    try {
      const master = ctx.createGain();
      master.gain.value = this.enabled ? MASTER_GAIN : 0;
      master.connect(ctx.destination);

      // Gentle glue compression: a high-ish threshold with a soft knee so it
      // only engages when several one-shots stack up.
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.knee.value = 24;
      comp.ratio.value = 3.2;
      comp.attack.value = 0.004;
      comp.release.value = 0.16;
      comp.connect(master);

      const bus = ctx.createGain();
      bus.gain.value = 1;
      bus.connect(comp);

      this.ctx = ctx;
      this.master = master;
      this.compressor = comp;
      this.bus = bus;
      this.noise = this.buildNoiseBuffer(ctx);
      this.startWind();
      return true;
    } catch {
      // Something in the graph construction failed - tear down and go quiet.
      try {
        void ctx.close();
      } catch {
        /* ignore */
      }
      this.ctx = null;
      this.master = null;
      this.compressor = null;
      this.bus = null;
      this.noise = null;
      this.unavailable = true;
      return false;
    }
  }

  /**
   * One second of mono white noise, built once and shared by every noise voice.
   * Generated from the seeded rng so the (inaudible) exact waveform is still
   * identical on every load.
   */
  private buildNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.max(1, Math.floor(ctx.sampleRate * NOISE_SECONDS));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = this.rng() * 2 - 1;
    // Cross-fade the last few milliseconds into the first sample so that the
    // loop point is not an audible click when the buffer is looped.
    const fade = Math.min(256, length >> 2);
    for (let i = 0; i < fade; i++) {
      const t = i / fade;
      data[length - fade + i] = data[length - fade + i] * (1 - t) + data[i] * t;
    }
    return buffer;
  }

  setEnabled(v: boolean): void {
    this.settings.audioEnabled = v;
    if (this.enabled === v) return;
    this.enabled = v;
    const ctx = this.ctx;
    const master = this.master;
    if (!ctx || !master) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    // Immediate, but over 10 ms so muting itself does not click.
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(v ? MASTER_GAIN : 0, t + 0.01);
    if (!v) {
      this.stopLoop('slide', 0.02);
      this.stopLoop('scrape', 0.02);
      if (this.wind) this.wind.gain.gain.setTargetAtTime(0, t, 0.05);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stopLoop('slide', 0);
    this.stopLoop('scrape', 0);
    if (this.wind) {
      this.stopVoice(this.wind, 0);
      this.wind = null;
    }
    const ctx = this.ctx;
    try {
      this.bus?.disconnect();
      this.compressor?.disconnect();
      this.master?.disconnect();
    } catch {
      /* ignore */
    }
    this.bus = null;
    this.compressor = null;
    this.master = null;
    this.noise = null;
    this.liveVoices = 0;
    this.ctx = null;
    if (ctx) {
      try {
        void ctx.close();
      } catch {
        /* ignore */
      }
    }
  }

  /* ---------------------------------------------------------- per-frame */

  /**
   * Reads `state.events` and plays the matching one-shots, then tracks the
   * continuous voices (wind, slide, wall scrape) against the player's speed.
   *
   * This only *reads* the event flags - the game loop owns clearing them, so
   * that the HUD, the camera and the audio all see the same frame of events.
   */
  update(state: PlayerState, dt: number): void {
    if (!this.ready()) return;
    const e = state.events;

    if (e.footstep) this.footstep(state);
    if (e.jumped) this.jump();
    if (e.landed) this.land(e.landingSpeed);
    if (e.vaultStart) this.cloth(1);
    if (e.mantleStart) this.cloth(0);
    if (e.wallJump) this.wallJumpTick();
    if (e.bonk) this.bonk();

    if (e.slideStart) this.startSlide(state);
    if (e.slideEnd) this.stopLoop('slide', 0.07);
    if (e.wallRunStart) this.startScrape(state);
    if (e.wallRunEnd) this.stopLoop('scrape', 0.06);

    this.trackLoops(state, dt);
  }

  /** Updates the continuous voices and heals loops that outlived their state. */
  private trackLoops(state: PlayerState, dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const speed = Number.isFinite(state.speed) ? Math.max(0, state.speed) : 0;

    // --- wind ------------------------------------------------------------
    // Silent while walking, clearly present at a sprint. `setTargetAtTime`
    // gives a click-free exponential approach to the new target every frame.
    if (this.wind) {
      const windNorm = clamp((speed - WALK_SPEED) / (SPRINT_SPEED * 1.3 - WALK_SPEED), 0, 1);
      // Squared-ish curve so the onset is gradual rather than a step.
      const windGain = 0.3 * windNorm * windNorm;
      this.wind.gain.gain.setTargetAtTime(this.enabled ? windGain : 0, t, 0.22);
      this.wind.filter.frequency.setTargetAtTime(430 + 780 * windNorm, t, 0.3);
    }

    // --- slide scrape ------------------------------------------------------
    if (this.slide) {
      this.slideAge += dt;
      if (state.stance !== 'slide' && this.slideAge > LOOP_HEAL_GRACE) {
        this.stopLoop('slide', 0.07);
      } else {
        const norm = clamp((speed - 2) / (SLIDE_MAX_SPEED - 2), 0, 1);
        this.slide.gain.gain.setTargetAtTime(0.06 + 0.2 * norm, t, 0.05);
        this.slide.filter.frequency.setTargetAtTime(520 + 1500 * norm, t, 0.07);
      }
    }

    // --- wall scrape -------------------------------------------------------
    if (this.scrape) {
      this.scrapeAge += dt;
      if (state.mode !== 'wallrun' && this.scrapeAge > LOOP_HEAL_GRACE) {
        this.stopLoop('scrape', 0.06);
      } else {
        const norm = clamp(speed / SPRINT_SPEED, 0, 1.2);
        this.scrape.gain.gain.setTargetAtTime(0.05 + 0.13 * norm, t, 0.06);
      }
    }
  }

  /* ------------------------------------------------------- one-shot cues */

  checkpoint(): void {
    if (!this.ready()) return;
    const t = this.now();
    // Rising major sixth: A5 -> F#6. Short, bright, unmistakably positive.
    this.chimeNote(880.0, t, 0.42, 0.13);
    this.chimeNote(1479.98, t + 0.1, 0.5, 0.115);
    // Cheap "reverb": a quieter delayed copy of both notes.
    this.chimeNote(880.0, t + 0.17, 0.34, 0.042);
    this.chimeNote(1479.98, t + 0.27, 0.42, 0.038);
  }

  finish(): void {
    if (!this.ready()) return;
    const t = this.now();
    // E5 - G#5 - B5 - E6: a clean major arpeggio resolving an octave up.
    const notes: Array<[freq: number, at: number, dur: number, gain: number]> = [
      [659.26, 0.0, 0.26, 0.12],
      [830.61, 0.11, 0.26, 0.12],
      [987.77, 0.22, 0.3, 0.125],
      [1318.51, 0.34, 0.75, 0.14],
    ];
    for (const [freq, at, dur, gain] of notes) {
      this.chimeNote(freq, t + at, dur, gain);
      this.chimeNote(freq, t + at + 0.19, dur * 0.7, gain * 0.3);
    }
  }

  menuClick(): void {
    if (!this.ready()) return;
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus || !this.budget(1)) return;
    const t = this.now();
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1500, t);
    osc.frequency.exponentialRampToValueAtTime(1050, t + 0.03);
    const g = ctx.createGain();
    g.gain.setValueAtTime(EPS, t);
    g.gain.linearRampToValueAtTime(0.07, t + 0.004);
    g.gain.exponentialRampToValueAtTime(EPS, t + 0.05);
    osc.connect(g).connect(bus);
    this.launch(osc, [g], t, t + 0.06);
  }

  respawn(): void {
    if (!this.ready()) return;
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus) return;
    const t = this.now();

    // Descending noise whoosh: a bandpass sweeping down two and a half octaves.
    if (this.budget(1)) {
      const src = this.noiseSource();
      if (src) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.Q.value = 1.4;
        bp.frequency.setValueAtTime(2600, t);
        bp.frequency.exponentialRampToValueAtTime(240, t + 0.42);
        const g = ctx.createGain();
        g.gain.setValueAtTime(EPS, t);
        g.gain.linearRampToValueAtTime(0.2, t + 0.05);
        g.gain.exponentialRampToValueAtTime(EPS, t + 0.46);
        src.connect(bp).connect(g).connect(bus);
        this.launch(src, [bp, g], t, t + 0.48);
      }
    }

    // A falling sine underneath it gives the whoosh a definite pitch centre.
    if (this.budget(1)) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(430, t);
      osc.frequency.exponentialRampToValueAtTime(115, t + 0.36);
      const g = ctx.createGain();
      g.gain.setValueAtTime(EPS, t);
      g.gain.linearRampToValueAtTime(0.11, t + 0.02);
      g.gain.exponentialRampToValueAtTime(EPS, t + 0.4);
      osc.connect(g).connect(bus);
      this.launch(osc, [g], t, t + 0.42);
    }

    // A respawn always cancels any movement loop that was running.
    this.stopLoop('slide', 0.03);
    this.stopLoop('scrape', 0.03);
  }

  /* ------------------------------------------------------ movement sounds */

  /**
   * A footstep is a very short band-limited noise burst. The band centre and
   * the level rotate through a small deterministic pattern (plus a little
   * seeded jitter) so a run of steps never sounds machine-gunned.
   */
  private footstep(state: PlayerState): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus) return;
    const t = this.now();
    if (this.lastFootstepAt >= 0 && t - this.lastFootstepAt < MIN_FOOTSTEP_INTERVAL) return;
    if (!this.budget(1)) return;
    const src = this.noiseSource();
    if (!src) return;
    this.lastFootstepAt = t;

    const i = this.stepIndex++;
    // Four-step rotation: a repeating left/right/left/right feel.
    const rotation = [1.0, 0.86, 1.08, 0.92][i & 3];
    const jitter = 0.9 + this.rng() * 0.2;
    const sprint = state.sprinting && state.speed > WALK_SPEED * 1.05;

    // Sprinting steps are brighter (more heel/scuff content) and louder.
    const centre = (sprint ? 1750 : 820) * rotation * jitter;
    const peak = (sprint ? 0.17 : 0.085) * rotation;
    const dur = sprint ? 0.062 : 0.075;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centre, t);
    // Sweeping the band down slightly gives the burst a "slap then settle" tail.
    bp.frequency.exponentialRampToValueAtTime(centre * 0.55, t + dur);
    bp.Q.value = sprint ? 1.1 : 0.85;

    const g = ctx.createGain();
    g.gain.setValueAtTime(EPS, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.003);
    g.gain.exponentialRampToValueAtTime(EPS, t + dur);

    src.connect(bp).connect(g).connect(bus);
    this.launch(src, [bp, g], t, t + dur + 0.01);
  }

  /** Upward-swept blip plus a cloth tick - reads as effort, not as a cartoon. */
  private jump(): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus) return;
    const t = this.now();

    if (this.budget(1)) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(355, t + 0.085);
      const g = ctx.createGain();
      g.gain.setValueAtTime(EPS, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.006);
      g.gain.exponentialRampToValueAtTime(EPS, t + 0.13);
      osc.connect(g).connect(bus);
      this.launch(osc, [g], t, t + 0.14);
    }

    if (this.budget(1)) {
      const src = this.noiseSource();
      if (src) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 2500;
        bp.Q.value = 0.8;
        const g = ctx.createGain();
        g.gain.setValueAtTime(EPS, t);
        g.gain.linearRampToValueAtTime(0.06, t + 0.003);
        g.gain.exponentialRampToValueAtTime(EPS, t + 0.055);
        src.connect(bp).connect(g).connect(bus);
        this.launch(src, [bp, g], t, t + 0.07);
      }
    }
  }

  /**
   * Landing. `speed` is the downward speed at impact, so a drop off a tall
   * building is a heavy, dark thud while stepping off a kerb is a soft tap.
   */
  private land(speed: number): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus) return;
    const t = this.now();
    const impact = clamp(Math.abs(speed) / LANDING_REFERENCE_SPEED, 0, 1);

    // --- body: a short pitch-dropping sine through a low-pass ---------------
    if (this.budget(1)) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      const startF = 150 + 70 * impact;
      osc.frequency.setValueAtTime(startF, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.12 + 0.1 * impact);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      // Heavier landings open the filter, so they are not just louder but fuller.
      lp.frequency.value = 180 + 900 * impact;
      lp.Q.value = 0.7;

      const g = ctx.createGain();
      const peak = 0.09 + 0.3 * impact;
      const dur = 0.1 + 0.16 * impact;
      g.gain.setValueAtTime(EPS, t);
      g.gain.linearRampToValueAtTime(peak, t + 0.005);
      g.gain.exponentialRampToValueAtTime(EPS, t + dur);

      osc.connect(lp).connect(g).connect(bus);
      this.launch(osc, [lp, g], t, t + dur + 0.02);
    }

    // --- scuff: the shoe sliding a few centimetres on the roof deck ---------
    if (this.budget(1)) {
      const src = this.noiseSource();
      if (src) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(700 + 1900 * impact, t);
        bp.frequency.exponentialRampToValueAtTime(380 + 500 * impact, t + 0.1);
        bp.Q.value = 0.9;
        const g = ctx.createGain();
        const peak = 0.05 + 0.13 * impact;
        const dur = 0.07 + 0.08 * impact;
        g.gain.setValueAtTime(EPS, t);
        g.gain.linearRampToValueAtTime(peak, t + 0.004);
        g.gain.exponentialRampToValueAtTime(EPS, t + dur);
        src.connect(bp).connect(g).connect(bus);
        this.launch(src, [bp, g], t, t + dur + 0.01);
      }
    }
  }

  /**
   * Cloth-and-scuff burst for vault (`bright = 1`) and mantle (`bright = 0`).
   * The mantle version is duller and slightly longer - more drag, less slap.
   */
  private cloth(bright: number): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus) return;
    const t = this.now();

    // Cloth rustle: a high band that decays fast.
    if (this.budget(1)) {
      const src = this.noiseSource();
      if (src) {
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1800 + 900 * bright, t);
        bp.frequency.exponentialRampToValueAtTime(900, t + 0.14);
        bp.Q.value = 0.7;
        const g = ctx.createGain();
        g.gain.setValueAtTime(EPS, t);
        g.gain.linearRampToValueAtTime(0.09 + 0.04 * bright, t + 0.012);
        g.gain.exponentialRampToValueAtTime(EPS, t + 0.15);
        src.connect(bp).connect(g).connect(bus);
        this.launch(src, [bp, g], t, t + 0.17);
      }
    }

    // Hand/foot scuff on the obstacle: a low-passed rub underneath the rustle.
    if (this.budget(1)) {
      const src = this.noiseSource();
      if (src) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 620 + 260 * bright;
        const g = ctx.createGain();
        const dur = 0.16 + 0.06 * (1 - bright);
        g.gain.setValueAtTime(EPS, t);
        g.gain.linearRampToValueAtTime(0.1, t + 0.02);
        g.gain.exponentialRampToValueAtTime(EPS, t + dur);
        src.connect(lp).connect(g).connect(bus);
        this.launch(src, [lp, g], t, t + dur + 0.02);
      }
    }
  }

  /** Sharp push-off tick when the player jumps away from a wall. */
  private wallJumpTick(): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus) return;
    const t = this.now();

    if (this.budget(1)) {
      const src = this.noiseSource();
      if (src) {
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1400;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(3200, t);
        bp.frequency.exponentialRampToValueAtTime(1500, t + 0.07);
        bp.Q.value = 1.3;
        const g = ctx.createGain();
        g.gain.setValueAtTime(EPS, t);
        g.gain.linearRampToValueAtTime(0.16, t + 0.003);
        g.gain.exponentialRampToValueAtTime(EPS, t + 0.08);
        src.connect(hp).connect(bp).connect(g).connect(bus);
        this.launch(src, [hp, bp, g], t, t + 0.09);
      }
    }

    // A small thump so the push-off has some weight behind the tick.
    if (this.budget(1)) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(380, t + 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(EPS, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.005);
      g.gain.exponentialRampToValueAtTime(EPS, t + 0.11);
      osc.connect(g).connect(bus);
      this.launch(osc, [g], t, t + 0.12);
    }
  }

  /** Dull knock when the player's head hits a ceiling. */
  private bonk(): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus || !this.budget(1)) return;
    const t = this.now();
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(260, t);
    osc.frequency.exponentialRampToValueAtTime(95, t + 0.09);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 500;
    const g = ctx.createGain();
    g.gain.setValueAtTime(EPS, t);
    g.gain.linearRampToValueAtTime(0.1, t + 0.004);
    g.gain.exponentialRampToValueAtTime(EPS, t + 0.1);
    osc.connect(lp).connect(g).connect(bus);
    this.launch(osc, [lp, g], t, t + 0.11);
  }

  /* ----------------------------------------------------------- loop voices */

  /** Permanently running wind bed. Created with the context, never restarted. */
  private startWind(): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus || !this.noise) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 430;
    bp.Q.value = 0.55;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(bp).connect(g).connect(bus);
    src.start(ctx.currentTime);
    // The wind source is not a one-shot: it lives for the whole session and is
    // silenced by its gain, so it is not counted against the voice budget. It
    // stops dead whenever the context is suspended, which is what we want.
    this.wind = { source: src, filter: bp, gain: g };
  }

  /** Looping slide scrape. A second slideStart is ignored, so nodes can't leak. */
  private startSlide(state: PlayerState): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus || !this.noise) return;
    if (this.slide) {
      // Already sliding: just refresh the age so the heal timer restarts.
      this.slideAge = 0;
      return;
    }
    const t = ctx.currentTime;
    const norm = clamp((Math.max(0, state.speed) - 2) / (SLIDE_MAX_SPEED - 2), 0, 1);

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 520 + 1500 * norm;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.06 + 0.2 * norm, t + 0.03);
    src.connect(bp).connect(g).connect(bus);
    src.start(t, this.rng() * (this.noise.duration * 0.8));

    this.slide = { source: src, filter: bp, gain: g };
    this.slideAge = 0;
  }

  /**
   * Looping wall scrape. The band centre and the playback rate both rise over
   * the maximum wall-run duration, which makes a long wall run feel like it is
   * building tension towards the inevitable drop-off.
   */
  private startScrape(state: PlayerState): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus || !this.noise) return;
    if (this.scrape) {
      this.scrapeAge = 0;
      return;
    }
    const t = ctx.currentTime;
    const norm = clamp(Math.max(0, state.speed) / SPRINT_SPEED, 0, 1.2);

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    // Resampling the noise up slightly shifts its whole spectrum, which reads
    // as the scrape speeding up rather than just getting brighter.
    src.playbackRate.setValueAtTime(1, t);
    src.playbackRate.linearRampToValueAtTime(1.14, t + WALLRUN_MAX_TIME);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, t);
    bp.frequency.linearRampToValueAtTime(1750, t + WALLRUN_MAX_TIME);
    bp.Q.value = 1.0;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.05 + 0.13 * norm, t + 0.03);

    src.connect(bp).connect(g).connect(bus);
    src.start(t, this.rng() * (this.noise.duration * 0.8));

    this.scrape = { source: src, filter: bp, gain: g };
    this.scrapeAge = 0;
  }

  /** Fades out and tears down one of the two switchable loops. */
  private stopLoop(which: 'slide' | 'scrape', fade: number): void {
    const voice = which === 'slide' ? this.slide : this.scrape;
    if (!voice) return;
    // Null the field first so a re-entrant call (event + auto-heal in the same
    // frame) cannot stop the same source twice.
    if (which === 'slide') this.slide = null;
    else this.scrape = null;
    this.stopVoice(voice, fade);
  }

  private stopVoice(voice: LoopVoice, fade: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime;
    const stopAt = t + Math.max(0.001, fade);
    try {
      voice.gain.gain.cancelScheduledValues(t);
      voice.gain.gain.setValueAtTime(voice.gain.gain.value, t);
      voice.gain.gain.linearRampToValueAtTime(0, stopAt);
      voice.source.onended = () => {
        voice.source.disconnect();
        voice.filter.disconnect();
        voice.gain.disconnect();
      };
      voice.source.stop(stopAt);
    } catch {
      // Already stopped: disconnect defensively so nothing is left dangling.
      try {
        voice.source.disconnect();
        voice.filter.disconnect();
        voice.gain.disconnect();
      } catch {
        /* ignore */
      }
    }
  }

  /* ---------------------------------------------------------------- utils */

  /** A single sine chime with a soft attack and a long-ish exponential tail. */
  private chimeNote(freq: number, at: number, dur: number, peak: number): void {
    const ctx = this.ctx;
    const bus = this.bus;
    if (!ctx || !bus || !this.budget(1)) return;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, at);
    const g = ctx.createGain();
    g.gain.setValueAtTime(EPS, at);
    g.gain.linearRampToValueAtTime(peak, at + 0.012);
    g.gain.exponentialRampToValueAtTime(EPS, at + dur);
    osc.connect(g).connect(bus);
    this.launch(osc, [g], at, at + dur + 0.02);
  }

  /**
   * A looping noise source for a one-shot burst. Looping (rather than a plain
   * one-shot read) means a burst longer than the buffer still has material, and
   * starting at a seeded offset means two bursts never share a waveform.
   */
  private noiseSource(): AudioBufferSourceNode | null {
    const ctx = this.ctx;
    const buffer = this.noise;
    if (!ctx || !buffer) return null;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.loopStart = 0;
    src.loopEnd = buffer.duration;
    return src;
  }

  /** True while there is room for `count` more one-shot voices. */
  private budget(count: number): boolean {
    return this.liveVoices + count <= MAX_ONESHOT_VOICES;
  }

  /**
   * Starts a one-shot source, schedules its stop and registers the clean-up
   * that disconnects the whole chain once it has finished.
   */
  private launch(
    source: AudioScheduledSourceNode,
    nodes: AudioNode[],
    startAt: number,
    stopAt: number,
  ): void {
    this.liveVoices++;
    source.onended = () => {
      this.liveVoices = Math.max(0, this.liveVoices - 1);
      try {
        source.disconnect();
        for (const n of nodes) n.disconnect();
      } catch {
        /* ignore */
      }
    };
    try {
      source.start(startAt);
      source.stop(Math.max(stopAt, startAt + 0.002));
    } catch {
      // Scheduling failed (closed context, exhausted hardware voices...) -
      // release the budget slot immediately instead of leaking it.
      this.liveVoices = Math.max(0, this.liveVoices - 1);
      source.onended = null;
      try {
        source.disconnect();
        for (const n of nodes) n.disconnect();
      } catch {
        /* ignore */
      }
    }
  }

  /** Current context clock, used as the scheduling origin for every cue. */
  private now(): number {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  /** True when there is a live, enabled graph to play into. */
  private ready(): boolean {
    return !this.disposed && !this.unavailable && this.enabled && this.ctx !== null && this.bus !== null;
  }
}
