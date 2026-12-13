/**
 * AudioManager - procedural Web Audio sound effects for ROOFTOP FLOW.
 *
 * Every sound is synthesised at runtime from oscillators and one shared
 * white-noise buffer; no audio files are loaded.
 *
 * Signal graph:
 *
 *   one-shot voices ─────────────────────────┐
 *   wind loop ─┐                             ├─> master gain ─> compressor ─> destination
 *   slide loop ┴─> loopBus (pause fade) ─────┘
 *
 * Browsers only allow audio after a user gesture, so nothing is created until
 * `unlock()` is called (e.g. from the Start button). Before that, every public
 * method is a silent no-op. No public method ever throws.
 */

/** Options for a filtered-noise voice. */
interface NoiseVoice {
  /** Start time offset from "now", seconds. */
  delay?: number;
  /** Time to peak, seconds. */
  attack: number;
  /** Peak to silence, seconds. */
  decay: number;
  /** Peak gain (linear). */
  gain: number;
  filter: BiquadFilterType;
  freq: number;
  /** Optional frequency the filter glides to by the end of the voice. */
  freqEnd?: number;
  q?: number;
  /** Stereo position -1..1. */
  pan?: number;
  /** Use an exponential attack (swell) instead of a linear one (snap). */
  expAttack?: boolean;
}

/** Options for an oscillator voice. */
interface ToneVoice {
  delay?: number;
  attack: number;
  decay: number;
  gain: number;
  type: OscillatorType;
  freq: number;
  /** Optional pitch the oscillator glides to by the end of the voice. */
  freqEnd?: number;
  /** Optional lowpass cutoff to soften bright waveforms. */
  lowpass?: number;
  pan?: number;
  expAttack?: boolean;
}

/** Smallest value used for exponential ramps (cannot ramp to/from zero). */
const SILENT = 0.0001;
/** Length of the shared noise buffer, seconds. */
const NOISE_SECONDS = 2;
/** Minimum spacing between footstep sounds, seconds. */
const STEP_THROTTLE = 0.06;

const clamp01 = (v: number): number => (Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0);
const rand = (min: number, max: number): number => min + Math.random() * (max - min);

export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private loopBus: GainNode | null = null;
  private noise: AudioBuffer | null = null;

  /** Continuous-loop gain stages (target values are driven by setWind / setSliding). */
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private slideGain: GainNode | null = null;

  /** Master volume, remembered even before unlock. */
  private volume = 0.8;
  private paused = false;
  private sliding = false;
  /** Last applied wind level; used to skip redundant per-frame automation. */
  private lastWind = -1;

  private lastStepTime = -1;
  private lastWallStepTime = -1;
  /** Alternates footstep panning left/right. */
  private stepSide = 1;

  constructor() {
    // Intentionally empty: the AudioContext must be created from a user gesture.
  }

  // ---------------------------------------------------------------------------
  // Lifecycle / global controls
  // ---------------------------------------------------------------------------

  /** Creates (first call) or resumes the AudioContext. Idempotent; never throws. */
  unlock(): void {
    try {
      if (!this.ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        this.ctx = new Ctor();
        this.buildGraph(this.ctx);
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => undefined);
      }
    } catch {
      // Audio is optional: if anything fails, stay silent.
      this.ctx = null;
      this.master = null;
    }
  }

  /** Master volume 0..1 with a short smooth ramp. */
  setVolume(v: number): void {
    this.volume = clamp01(v);
    this.safe((ctx) => {
      this.master?.gain.setTargetAtTime(this.volume, ctx.currentTime, 0.05);
    });
  }

  /** Fades the continuous loops (wind, slide) out while paused and back in afterwards. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    this.safe((ctx) => {
      this.loopBus?.gain.setTargetAtTime(paused ? 0 : 1, ctx.currentTime, paused ? 0.08 : 0.2);
    });
  }

  // ---------------------------------------------------------------------------
  // Movement one-shots
  // ---------------------------------------------------------------------------

  /** Soft footstep: filtered-noise tap + low thud. `intensity` 0..1 (walk ~0.4, sprint 1). */
  footstep(intensity: number): void {
    this.oneShot((ctx) => {
      const now = ctx.currentTime;
      if (now - this.lastStepTime < STEP_THROTTLE) return;
      this.lastStepTime = now;

      const i = clamp01(intensity);
      this.stepSide = -this.stepSide;
      const pan = this.stepSide * 0.12;
      const pitch = rand(0.88, 1.12);

      // Shoe on concrete: short band of noise.
      this.noiseVoice({
        attack: 0.002,
        decay: 0.045 + 0.03 * i,
        gain: 0.035 + 0.055 * i,
        filter: 'bandpass',
        freq: (850 + 750 * i) * pitch,
        q: 1.1,
        pan,
      });
      // Body weight: a tiny falling sine.
      this.toneVoice({
        attack: 0.003,
        decay: 0.08,
        gain: 0.05 + 0.08 * i,
        type: 'sine',
        freq: 120 * pitch,
        freqEnd: 60 * pitch,
        pan,
      });
    });
  }

  /** Breathy upward whoosh + light push-off scuff. */
  jump(): void {
    this.oneShot(() => {
      this.noiseVoice({
        attack: 0.003,
        decay: 0.05,
        gain: 0.05,
        filter: 'highpass',
        freq: 2200 * rand(0.9, 1.1),
      });
      this.noiseVoice({
        attack: 0.04,
        decay: 0.2,
        gain: 0.07,
        filter: 'bandpass',
        freq: 450,
        freqEnd: 1500 * rand(0.9, 1.1),
        q: 0.9,
      });
    });
  }

  /** Landing: low thump + gravel scuff, both scaled by `impact` 0..1. */
  land(impact: number): void {
    this.oneShot(() => {
      const k = clamp01(impact);
      this.toneVoice({
        attack: 0.004,
        decay: 0.1 + 0.16 * k,
        gain: 0.09 + 0.25 * k,
        type: 'sine',
        freq: 95 * rand(0.95, 1.05),
        freqEnd: 38,
      });
      this.noiseVoice({
        attack: 0.003,
        decay: 0.06 + 0.14 * k,
        gain: 0.035 + 0.1 * k,
        filter: 'bandpass',
        freq: 1400 * rand(0.85, 1.15),
        freqEnd: 900,
        q: 0.7,
      });
      if (k > 0.45) {
        // Heavy drops get extra low-mid body.
        this.noiseVoice({
          attack: 0.004,
          decay: 0.12 + 0.1 * k,
          gain: 0.1 * k,
          filter: 'lowpass',
          freq: 320,
        });
      }
    });
  }

  /** Hand slap on a metal rail + quick whoosh. */
  vault(): void {
    this.oneShot(() => {
      // Slap transient.
      this.noiseVoice({
        attack: 0.001,
        decay: 0.035,
        gain: 0.09,
        filter: 'bandpass',
        freq: 2000 * rand(0.9, 1.1),
        q: 1.6,
      });
      // Faint metallic ring from a few inharmonic partials.
      const base = rand(0.95, 1.05);
      for (const [f, g] of [
        [523, 0.018],
        [1347, 0.012],
        [2219, 0.008],
      ] as const) {
        this.toneVoice({ attack: 0.002, decay: 0.28, gain: g, type: 'sine', freq: f * base });
      }
      this.noiseVoice({
        delay: 0.03,
        attack: 0.03,
        decay: 0.16,
        gain: 0.06,
        filter: 'bandpass',
        freq: 600,
        freqEnd: 1900,
        q: 1,
      });
    });
  }

  /** Grab, short scrape up the ledge, soft effort breath. */
  mantle(): void {
    this.oneShot(() => {
      this.noiseVoice({
        attack: 0.002,
        decay: 0.04,
        gain: 0.07,
        filter: 'bandpass',
        freq: 1700 * rand(0.9, 1.1),
        q: 1.4,
      });
      this.noiseVoice({
        delay: 0.03,
        attack: 0.05,
        decay: 0.24,
        gain: 0.045,
        filter: 'bandpass',
        freq: 1000,
        freqEnd: 600,
        q: 1.2,
      });
      // Effort: a muffled, falling voiced tone under a breath.
      this.toneVoice({
        delay: 0.06,
        attack: 0.04,
        decay: 0.2,
        gain: 0.025,
        type: 'triangle',
        freq: 160 * rand(0.95, 1.05),
        freqEnd: 125,
        lowpass: 600,
      });
      this.noiseVoice({
        delay: 0.06,
        attack: 0.05,
        decay: 0.22,
        gain: 0.035,
        filter: 'bandpass',
        freq: 900,
        q: 1.6,
      });
    });
  }

  /** Lighter, brighter footstep used while wall running. */
  wallRunStep(): void {
    this.oneShot((ctx) => {
      const now = ctx.currentTime;
      if (now - this.lastWallStepTime < STEP_THROTTLE) return;
      this.lastWallStepTime = now;

      this.stepSide = -this.stepSide;
      const pan = this.stepSide * 0.18;
      const pitch = rand(0.9, 1.1);
      this.noiseVoice({
        attack: 0.0015,
        decay: 0.04,
        gain: 0.05,
        filter: 'bandpass',
        freq: 2300 * pitch,
        q: 1.4,
        pan,
      });
      this.toneVoice({
        attack: 0.002,
        decay: 0.05,
        gain: 0.045,
        type: 'sine',
        freq: 190 * pitch,
        freqEnd: 115 * pitch,
        pan,
      });
    });
  }

  /** Kick off a wall: solid thud, scuff and a whoosh. */
  wallJump(): void {
    this.oneShot(() => {
      this.toneVoice({
        attack: 0.003,
        decay: 0.1,
        gain: 0.13,
        type: 'sine',
        freq: 145 * rand(0.95, 1.05),
        freqEnd: 60,
      });
      this.noiseVoice({
        attack: 0.002,
        decay: 0.06,
        gain: 0.06,
        filter: 'highpass',
        freq: 1500,
      });
      this.noiseVoice({
        delay: 0.02,
        attack: 0.035,
        decay: 0.18,
        gain: 0.07,
        filter: 'bandpass',
        freq: 500,
        freqEnd: 1700,
        q: 0.9,
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Continuous loops
  // ---------------------------------------------------------------------------

  /** Starts/stops the gritty slide scrape loop with a smooth attack/release. */
  setSliding(active: boolean): void {
    if (active === this.sliding) return;
    this.sliding = active;
    this.safe((ctx) => {
      this.slideGain?.gain.setTargetAtTime(active ? 0.08 : 0, ctx.currentTime, active ? 0.04 : 0.09);
    });
  }

  /** Per-frame wind level from player speed 0..1. Gain and brightness rise with speed. */
  setWind(speed01: number): void {
    const s = clamp01(speed01);
    // Skip near-identical values to avoid piling up automation events every frame.
    if (Math.abs(s - this.lastWind) < 0.01) return;
    this.safe((ctx) => {
      this.lastWind = s;
      const t = ctx.currentTime;
      // Curved response: ~0.022 at 0.5, ~0.1 at 1.
      this.windGain?.gain.setTargetAtTime(0.002 + 0.1 * Math.pow(s, 2.2), t, 0.3);
      this.windFilter?.frequency.setTargetAtTime(280 + 1400 * s, t, 0.3);
    });
  }

  // ---------------------------------------------------------------------------
  // Game / UI cues
  // ---------------------------------------------------------------------------

  /** Pleasant two-note chime (rising fifth). */
  checkpoint(): void {
    this.oneShot(() => {
      this.chimeNote(659.25, 0, 0.07); // E5
      this.chimeNote(987.77, 0.11, 0.065); // B5
    });
  }

  /** Short uplifting arpeggio resolving into a soft major chord. */
  finish(): void {
    this.oneShot(() => {
      const arp = [523.25, 659.25, 783.99, 1046.5]; // C5 E5 G5 C6
      arp.forEach((f, i) => this.chimeNote(f, i * 0.085, 0.055));
      // Warm sustained chord underneath.
      for (const f of [261.63, 329.63, 392.0, 523.25]) {
        this.toneVoice({
          delay: 0.32,
          attack: 0.12,
          decay: 1.5,
          gain: 0.025,
          type: 'triangle',
          freq: f,
          lowpass: 1800,
        });
      }
    });
  }

  /** Soft "reverse" swell: rises then cuts off quickly. */
  respawn(): void {
    this.oneShot(() => {
      this.noiseVoice({
        attack: 0.5,
        decay: 0.09,
        gain: 0.07,
        filter: 'lowpass',
        freq: 250,
        freqEnd: 2600,
        q: 1.5,
        expAttack: true,
      });
      this.toneVoice({
        attack: 0.5,
        decay: 0.12,
        gain: 0.035,
        type: 'sine',
        freq: 220,
        freqEnd: 440,
        expAttack: true,
      });
    });
  }

  /** Tiny click for menu buttons. */
  uiClick(): void {
    this.oneShot(() => {
      this.toneVoice({ attack: 0.001, decay: 0.03, gain: 0.04, type: 'sine', freq: 1750 });
      this.noiseVoice({
        attack: 0.0005,
        decay: 0.012,
        gain: 0.025,
        filter: 'highpass',
        freq: 4000,
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Internals
  // ---------------------------------------------------------------------------

  /** Builds the master chain, shared noise buffer and the always-running loops. */
  private buildGraph(ctx: AudioContext): void {
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 3;
    comp.attack.value = 0.005;
    comp.release.value = 0.2;
    comp.connect(ctx.destination);

    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    this.master.connect(comp);

    this.loopBus = ctx.createGain();
    this.loopBus.gain.value = this.paused ? 0 : 1;
    this.loopBus.connect(this.master);

    // One shared 2 s white-noise buffer for every noise-based sound.
    const len = Math.floor(ctx.sampleRate * NOISE_SECONDS);
    this.noise = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    this.buildWind(ctx, this.noise, this.loopBus);
    this.buildSlide(ctx, this.noise, this.loopBus);
  }

  /** Stereo wind: two decorrelated noise loops -> bandpass -> slow gust LFO -> gain. */
  private buildWind(ctx: AudioContext, noise: AudioBuffer, out: AudioNode): void {
    const merger = ctx.createChannelMerger(2);
    for (let ch = 0; ch < 2; ch++) {
      const src = ctx.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      src.connect(merger, 0, ch);
      src.start(0, ch * NOISE_SECONDS * 0.5);
    }

    this.windFilter = ctx.createBiquadFilter();
    this.windFilter.type = 'bandpass';
    this.windFilter.frequency.value = 280;
    this.windFilter.Q.value = 0.6;

    // Gentle gusting: a very slow LFO wobbling the level by +-25%.
    const gust = ctx.createGain();
    gust.gain.value = 1;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.21;
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.value = 0.25;
    lfo.connect(lfoDepth).connect(gust.gain);
    lfo.start();

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0;

    merger.connect(this.windFilter).connect(gust).connect(this.windGain).connect(out);
  }

  /** Slide scrape: noise loop -> highpass -> bandpass -> fast grit AM -> gain. */
  private buildSlide(ctx: AudioContext, noise: AudioBuffer, out: AudioNode): void {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 350;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1150;
    bp.Q.value = 0.8;

    // Grit: fast amplitude flutter as if dragging over rough concrete.
    const grit = ctx.createGain();
    grit.gain.value = 0.75;
    const lfo = ctx.createOscillator();
    lfo.type = 'triangle';
    lfo.frequency.value = 13;
    const depth = ctx.createGain();
    depth.gain.value = 0.25;
    lfo.connect(depth).connect(grit.gain);
    lfo.start();

    this.slideGain = ctx.createGain();
    this.slideGain.gain.value = 0;

    src.connect(hp).connect(bp).connect(grit).connect(this.slideGain).connect(out);
    src.start(0, NOISE_SECONDS * 0.3);
  }

  /** Runs `fn` with the context if unlocked; swallows any error. */
  private safe(fn: (ctx: AudioContext) => void): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    try {
      fn(ctx);
    } catch {
      /* never let audio break the game */
    }
  }

  /**
   * Like `safe`, but only while the context is actually running, so one-shots
   * are not queued up and blasted all at once when a suspended context resumes.
   */
  private oneShot(fn: (ctx: AudioContext) => void): void {
    this.safe((ctx) => {
      if (ctx.state === 'running') fn(ctx);
    });
  }

  /** Optional stereo panner; returns null when centred or unsupported. */
  private makePanner(ctx: AudioContext, pan: number | undefined): StereoPannerNode | null {
    if (!pan || typeof ctx.createStereoPanner !== 'function') return null;
    const p = ctx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan));
    return p;
  }

  /** Applies an attack/decay envelope to `param` starting at `t`. Returns end time. */
  private envelope(
    param: AudioParam,
    t: number,
    attack: number,
    decay: number,
    peak: number,
    expAttack = false,
  ): number {
    const p = Math.max(SILENT * 2, peak);
    param.setValueAtTime(SILENT, t);
    if (expAttack) param.exponentialRampToValueAtTime(p, t + attack);
    else param.linearRampToValueAtTime(p, t + attack);
    param.exponentialRampToValueAtTime(SILENT, t + attack + decay);
    return t + attack + decay;
  }

  /** Connects `nodes` in series into the master, starts/stops `src`, cleans up on end. */
  private finishVoice(
    src: AudioScheduledSourceNode,
    nodes: AudioNode[],
    start: number,
    end: number,
    offset?: number,
  ): void {
    let prev: AudioNode = src;
    for (const n of nodes) prev = prev.connect(n);
    prev.connect(this.master as GainNode);

    src.onended = () => {
      src.disconnect();
      for (const n of nodes) n.disconnect();
    };
    if (offset !== undefined && src instanceof AudioBufferSourceNode) src.start(start, offset);
    else src.start(start);
    src.stop(end + 0.03);
  }

  /** Plays one filtered-noise burst. */
  private noiseVoice(o: NoiseVoice): void {
    const ctx = this.ctx;
    if (!ctx || !this.noise) return;
    const t = ctx.currentTime + 0.005 + (o.delay ?? 0);
    const dur = o.attack + o.decay;

    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    // Random read position so repeated sounds never share the same grain.
    const offset = Math.random() * Math.max(0, NOISE_SECONDS - dur - 0.1);

    const filter = ctx.createBiquadFilter();
    filter.type = o.filter;
    filter.frequency.setValueAtTime(o.freq, t);
    if (o.freqEnd !== undefined) filter.frequency.exponentialRampToValueAtTime(o.freqEnd, t + dur);
    filter.Q.value = o.q ?? 0.7;

    const amp = ctx.createGain();
    const end = this.envelope(amp.gain, t, o.attack, o.decay, o.gain, o.expAttack);

    const nodes: AudioNode[] = [filter, amp];
    const panner = this.makePanner(ctx, o.pan);
    if (panner) nodes.push(panner);
    this.finishVoice(src, nodes, t, end, offset);
  }

  /** Plays one enveloped oscillator note. */
  private toneVoice(o: ToneVoice): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t = ctx.currentTime + 0.005 + (o.delay ?? 0);

    const osc = ctx.createOscillator();
    osc.type = o.type;
    osc.frequency.setValueAtTime(o.freq, t);
    if (o.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(o.freqEnd, t + o.attack + o.decay);
    }

    const nodes: AudioNode[] = [];
    if (o.lowpass !== undefined) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = o.lowpass;
      lp.Q.value = 0.5;
      nodes.push(lp);
    }
    const amp = ctx.createGain();
    const end = this.envelope(amp.gain, t, o.attack, o.decay, o.gain, o.expAttack);
    nodes.push(amp);
    const panner = this.makePanner(ctx, o.pan);
    if (panner) nodes.push(panner);
    this.finishVoice(osc, nodes, t, end);
  }

  /** Bell-like note: sine fundamental plus a quiet octave partial with a longer tail. */
  private chimeNote(freq: number, delay: number, gain: number): void {
    this.toneVoice({ delay, attack: 0.006, decay: 0.9, gain, type: 'sine', freq });
    this.toneVoice({ delay, attack: 0.004, decay: 0.45, gain: gain * 0.3, type: 'sine', freq: freq * 2 });
    this.toneVoice({ delay, attack: 0.003, decay: 0.2, gain: gain * 0.1, type: 'sine', freq: freq * 3.01 });
  }
}
