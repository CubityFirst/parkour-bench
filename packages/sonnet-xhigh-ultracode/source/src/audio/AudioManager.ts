/**
 * Procedural sound design for ROOFTOP FLOW.
 *
 * Everything is synthesised with the Web Audio API (one shared noise buffer, oscillators,
 * biquad filters and gain envelopes) - there are no audio files and nothing is downloaded.
 *
 * Signal flow:
 *
 *   one-shots (short-lived nodes)  \
 *   wind / slide / wall-run loops   >-> master gain -> compressor -> soft clipper -> destination
 *   (persistent graphs, always on)  /
 *
 * The compressor acts as a limiter and the final soft clipper guarantees the output can never
 * exceed full scale, however many sounds overlap.
 *
 * Nothing audible happens until `unlock()` has run inside a user-gesture handler; every other
 * method is a safe no-op before that (and after `dispose()`).
 */
import type { AudioFrame, PlayerEvent } from '../types';

/* -------------------------------------------------------------------------- */
/* Constants                                                                   */
/* -------------------------------------------------------------------------- */

/** Length of the shared noise buffer. */
const NOISE_SECONDS = 2;
/**
 * One-shot noise voices start at a random offset up to this value. They are never longer than
 * 1.2 s, so `offset + length` always stays inside the 2 s buffer (no wrap, no silence).
 */
const NOISE_MAX_OFFSET = 0.75;
/** Equal-power crossfade at the loop seam so the looping beds have no audible click. */
const NOISE_SEAM_SECONDS = 0.1;

/** One-shots are dropped (except the critical jingles) when this many voices are alive. */
const MAX_VOICES = 48;
/** Envelopes start and end here (-60 dB) because exponential ramps cannot reach zero. */
const ENV_FLOOR = 0.001;
/** Alternating left/right stereo offset of consecutive footsteps. */
const STEP_PAN = 0.12;
/** How far a wall-run is panned towards the wall it rubs against. */
const WALL_PAN = 0.35;
/** Seconds between attempts to resume a context the browser keeps suspended. */
const RESUME_RETRY_SECONDS = 1;

/** Wind: inaudible below `WIND_START`, reaches its sprint level at `WIND_FULL` (m/s). */
const WIND_START = 4;
const WIND_FULL = 10.5;
/** Falling faster than this (m/s, downwards) starts to add wind; `WIND_FALL_RANGE` more is full. */
const WIND_FALL_START = 10;
const WIND_FALL_RANGE = 18;
/** Loudness of the wind bed when sprinting / when falling very fast. */
const WIND_SPRINT_GAIN = 0.06;
const WIND_FALL_GAIN = 0.2;
const SLIDE_GAIN = 0.15;
const WALL_RUN_GAIN = 0.11;

/** Minimum time (audio seconds) between two instances of the same sound. Stops event floods. */
const MIN_GAP = {
  step: 0.07,
  jump: 0.08,
  wallJump: 0.08,
  land: 0.06,
  slideStart: 0.12,
  slideEnd: 0.12,
  wallRunStart: 0.1,
  wallRunEnd: 0.1,
  vault: 0.2,
  mantle: 0.2,
  respawn: 0.3,
  checkpoint: 0.3,
  finish: 1,
  click: 0.03,
} as const;

type GateKey = keyof typeof MIN_GAP;

/* -------------------------------------------------------------------------- */
/* Small helpers                                                               */
/* -------------------------------------------------------------------------- */

const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x);
const finite = (x: number, fallback = 0): number => (Number.isFinite(x) ? x : fallback);
/** Random multiplier in [1 - amount, 1 + amount]. */
const vary = (amount: number): number => 1 + (Math.random() * 2 - 1) * amount;
/** MIDI note number to frequency in Hz. */
const midiToHz = (note: number): number => 440 * Math.pow(2, (note - 69) / 12);
/** Perceptual volume taper: slider position 0..1 -> linear gain. */
const volumeToGain = (v: number): number => Math.pow(clamp01(v), 1.6);

/** Peak-limits the master bus: linear up to 0.7, then a smooth knee that tops out below 0.92. */
let softClipCurve: Float32Array<ArrayBuffer> | null = null;
function getSoftClipCurve(): Float32Array<ArrayBuffer> {
  if (softClipCurve) return softClipCurve;
  const size = 2049;
  const curve = new Float32Array(size);
  const knee = 0.7;
  const range = 0.27;
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + range * Math.tanh((a - knee) / range);
    curve[i] = x < 0 ? -y : y;
  }
  softClipCurve = curve;
  return curve;
}

/**
 * Fills `data` with seamlessly looping pink-ish noise (Paul Kellet's filter) from a seeded PRNG,
 * normalised to a fixed RMS so every filter chain sees the same input level.
 */
function fillLoopingPinkNoise(data: Float32Array, seamSamples: number): void {
  const length = data.length;
  const total = length + seamSamples;
  const raw = new Float32Array(total);

  let state = 0x9e3779b9;
  const random = (): number => {
    state = (state + 0x6d2b79f5) >>> 0; // mulberry32
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < total; i++) {
    const white = random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    raw[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
  }

  // Loop seam: the head fades in from the samples that *follow* the buffer's end, so playback
  // wraps from raw[length - 1] to raw[length] - a continuation of the same noise stream.
  let sumSquares = 0;
  for (let i = 0; i < length; i++) {
    let v = raw[i] as number;
    if (i < seamSamples) {
      const angle = (i / seamSamples) * (Math.PI / 2);
      v = v * Math.sin(angle) + (raw[length + i] as number) * Math.cos(angle);
    }
    data[i] = v;
    sumSquares += v * v;
  }
  const scale = 0.3 / Math.sqrt(sumSquares / length || 1);
  for (let i = 0; i < length; i++) data[i] = (data[i] as number) * scale;
}

/* -------------------------------------------------------------------------- */
/* Envelopes and one-shot voices                                               */
/* -------------------------------------------------------------------------- */

interface Envelope {
  /** Peak gain. */
  gain: number;
  /** Seconds until the envelope has decayed back to the floor (also the voice length). */
  dur: number;
  /** Rise time in seconds (default 4 ms). Ignored when `shape` is given. */
  attack?: number;
  /** Optional multi-peak envelope as [seconds, level 0..1] points (increasing times, > 0). */
  shape?: ReadonlyArray<readonly [number, number]>;
}

interface FilterSpec {
  type: BiquadFilterType;
  /** Cut-off / centre frequency at the start of the voice. */
  f0: number;
  /** If set the frequency glides exponentially to this value. */
  f1?: number;
  /** Glide time (defaults to the envelope length). */
  sweep?: number;
  q?: number;
}

interface ToneSpec {
  type: OscillatorType;
  f0: number;
  f1?: number;
  sweep?: number;
}

function applyEnvelope(param: AudioParam, t: number, env: Envelope): void {
  param.setValueAtTime(ENV_FLOOR, t);
  if (env.shape) {
    for (const [dt, level] of env.shape) {
      param.exponentialRampToValueAtTime(Math.max(ENV_FLOOR, level * env.gain), t + dt);
    }
    return;
  }
  param.exponentialRampToValueAtTime(Math.max(ENV_FLOOR, env.gain), t + (env.attack ?? 0.004));
  param.exponentialRampToValueAtTime(ENV_FLOOR, t + env.dur);
}

/**
 * Builds short-lived voices (noise burst or oscillator -> [filter] -> envelope gain -> out).
 * Each voice disconnects itself when it ends so the browser can free it immediately.
 */
class Synth {
  /** Start time of the sound that is currently being assembled (set by `AudioManager.begin`). */
  now = 0;
  /** Number of source nodes still playing. */
  voices = 0;

  constructor(
    readonly ctx: BaseAudioContext,
    private readonly noiseBuffer: AudioBuffer,
    private readonly destination: AudioNode,
  ) {}

  /** Returns the node a sound should connect to; a panner when `pan` is not ~0. */
  pan(pan: number): AudioNode {
    if (Math.abs(pan) < 0.005) return this.destination;
    const panner = this.ctx.createStereoPanner();
    panner.pan.value = pan;
    panner.connect(this.destination);
    return panner;
  }

  /** Filtered noise burst starting `delay` seconds after `now`. */
  noise(delay: number, filter: FilterSpec, env: Envelope, out: AudioNode): void {
    const ctx = this.ctx;
    const t = this.now + delay;
    const source = ctx.createBufferSource();
    source.buffer = this.noiseBuffer;

    const biquad = ctx.createBiquadFilter();
    biquad.type = filter.type;
    biquad.Q.value = filter.q ?? 0.7;
    biquad.frequency.setValueAtTime(filter.f0, t);
    if (filter.f1 !== undefined) {
      biquad.frequency.exponentialRampToValueAtTime(filter.f1, t + (filter.sweep ?? env.dur));
    }

    const gain = ctx.createGain();
    applyEnvelope(gain.gain, t, env);

    source.connect(biquad);
    biquad.connect(gain);
    gain.connect(out);
    source.start(t, Math.random() * NOISE_MAX_OFFSET);
    source.stop(t + env.dur + 0.04);
    this.track(source, biquad, gain);
  }

  /** Oscillator voice starting `delay` seconds after `now`. */
  tone(delay: number, tone: ToneSpec, env: Envelope, out: AudioNode): OscillatorNode {
    const ctx = this.ctx;
    const t = this.now + delay;
    const osc = ctx.createOscillator();
    osc.type = tone.type;
    osc.frequency.setValueAtTime(tone.f0, t);
    if (tone.f1 !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(tone.f1, t + (tone.sweep ?? env.dur));
    }

    const gain = ctx.createGain();
    applyEnvelope(gain.gain, t, env);

    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + env.dur + 0.04);
    this.track(osc, gain);
    return osc;
  }

  private track(source: AudioScheduledSourceNode, ...chain: AudioNode[]): void {
    this.voices++;
    source.onended = () => {
      this.voices--;
      source.disconnect();
      for (const node of chain) node.disconnect();
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Smoothed continuous parameters                                              */
/* -------------------------------------------------------------------------- */

/**
 * Drives an AudioParam towards a target with `setTargetAtTime`, but only writes when the target
 * moved enough to matter - so a steady state costs no automation events per rendered frame.
 */
class SmoothedParam {
  private last = Number.NaN;

  constructor(
    private readonly param: AudioParam,
    private readonly timeConstant: number,
    private readonly minStep: number,
  ) {}

  set(target: number, now: number, snap = false): void {
    if (target === this.last) return;
    if (target !== 0 && Math.abs(target - this.last) < this.minStep) return;
    this.last = target;
    if (snap) {
      this.param.cancelScheduledValues(now);
      this.param.setValueAtTime(target, now);
    } else {
      this.param.setTargetAtTime(target, now, this.timeConstant);
    }
  }
}

/** The persistent wind / slide / wall-run beds and the parameters `update()` drives. */
interface Loops {
  windGain: SmoothedParam;
  windCutoff: SmoothedParam;
  slideGain: SmoothedParam;
  slideCentre: SmoothedParam;
  wallGain: SmoothedParam;
  wallCentre: SmoothedParam;
  wallRate: SmoothedParam;
  wallPanner: StereoPannerNode;
}

function isRealtimeContext(ctx: BaseAudioContext): ctx is AudioContext {
  return typeof AudioContext !== 'undefined' && ctx instanceof AudioContext;
}

/* -------------------------------------------------------------------------- */
/* AudioManager                                                                */
/* -------------------------------------------------------------------------- */

export class AudioManager {
  /** Context handed in by tests (we never close it); null means we create our own on unlock. */
  private readonly externalContext: BaseAudioContext | null;
  private ctx: BaseAudioContext | null = null;
  private synth: Synth | null = null;
  private master: GainNode | null = null;
  private loops: Loops | null = null;
  /** Everything built in `build()`; stopped / disconnected in `dispose()`. */
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly nodes: AudioNode[] = [];

  private volume: number;
  private paused = false;
  /** True while the tab is hidden: loops are silenced and the context is suspended. */
  private hidden = false;
  private disposed = false;
  /** Set when the browser has no Web Audio, so we stop retrying and stay silent. */
  private unsupported = false;
  /** True while a `resume()` we issued is still pending (sounds may be queued meanwhile). */
  private resuming = false;
  private resumeCooldown = 0;
  private stepSide = 1;
  private readonly lastAt: Partial<Record<GateKey, number>> = {};

  /**
   * @param initialVolume master volume 0..1
   * @param context optional pre-made context (tests pass an OfflineAudioContext); normally omitted
   */
  constructor(initialVolume: number, context?: BaseAudioContext) {
    this.volume = clamp01(finite(initialVolume, 1));
    this.externalContext = context ?? null;
  }

  /* ------------------------------ lifecycle ------------------------------ */

  /**
   * Creates the audio graph (first call) and resumes the context. Call it from inside a
   * user-gesture handler; calling it again is harmless and re-attempts the resume.
   */
  unlock(): void {
    if (this.disposed || this.unsupported) return;
    if (!this.ctx) {
      try {
        this.build(this.externalContext ?? this.createContext());
      } catch (err) {
        this.unsupported = true;
        this.teardown();
        console.warn('AudioManager: Web Audio is unavailable, running silent.', err);
        return;
      }
    }
    this.resumeContext();
  }

  setVolume(v: number): void {
    this.volume = clamp01(finite(v, this.volume));
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(volumeToGain(this.volume), this.ctx.currentTime, 0.015);
    }
  }

  /** Silences the wind / slide / wall-run beds while a menu is open. One-shots (UI clicks) still work. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) this.silenceLoops(false);
  }

  /** Drives the continuous sounds. Call once per rendered frame. */
  update(dt: number, frame: AudioFrame): void {
    const ctx = this.ctx;
    const loops = this.loops;
    if (!ctx || !loops || this.disposed) return;
    const now = ctx.currentTime;

    this.watchContext(finite(dt));

    if (this.paused || frame.paused || this.hidden) {
      this.silenceLoops(false);
      return;
    }

    // All smoothing runs on the audio clock, so frame-time spikes cannot make the loops lurch.
    const speed = Math.max(0, finite(frame.horizontalSpeed));
    const vertical = finite(frame.verticalSpeed);

    // Wind: nothing under ~4 m/s, a gentle rise up to sprint speed, much more when falling fast.
    const run = clamp01((speed - WIND_START) / (WIND_FULL - WIND_START));
    const fall = clamp01((-vertical - WIND_FALL_START) / WIND_FALL_RANGE);
    loops.windGain.set(WIND_SPRINT_GAIN * Math.pow(run, 1.4) + WIND_FALL_GAIN * Math.pow(fall, 1.2), now);
    loops.windCutoff.set(320 + 900 * run + 1500 * fall, now);

    // Slide: gain follows the slide flag (~80 ms fade), pitch follows speed.
    const slide = frame.sliding ? SLIDE_GAIN * (0.35 + 0.65 * clamp01(speed / 11)) : 0;
    loops.slideGain.set(slide, now);
    if (frame.sliding) loops.slideCentre.set(650 + 140 * Math.min(speed, 14), now);

    // Wall run: scraping bed whose tremolo rate and brightness follow speed.
    const wall = frame.wallRunning ? WALL_RUN_GAIN * (0.55 + 0.45 * clamp01(speed / 10)) : 0;
    loops.wallGain.set(wall, now);
    if (frame.wallRunning) {
      loops.wallCentre.set(1300 + 90 * Math.min(speed, 14), now);
      loops.wallRate.set(11 + 1.5 * Math.min(speed, 14), now);
    }
  }

  handleEvent(e: PlayerEvent): void {
    if (!this.synth) return;
    switch (e.type) {
      case 'jump':
        this.playJump();
        break;
      case 'wallJump':
        this.playWallJump();
        break;
      case 'land':
        this.playLand(e.impact);
        break;
      case 'step':
        this.playStep(e.sprint);
        break;
      case 'slideStart':
        this.playSlideStart();
        break;
      case 'slideEnd':
        this.playSlideEnd();
        break;
      case 'wallRunStart':
        this.playWallRunStart(e.side);
        break;
      case 'wallRunEnd':
        this.playWallRunEnd();
        break;
      case 'vault':
        this.playVault();
        break;
      case 'mantle':
        this.playMantle();
        break;
      case 'respawn':
        this.playRespawn();
        break;
    }
  }

  /** Stops everything, disconnects every node and closes the context if we created it. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const ctx = this.ctx;
    this.teardown();
    if (ctx && ctx !== this.externalContext && isRealtimeContext(ctx) && ctx.state !== 'closed') {
      ctx.close().catch(() => undefined);
    }
  }

  /* ------------------------------ graph set-up ------------------------------ */

  private createContext(): AudioContext {
    const Ctor =
      typeof AudioContext !== 'undefined'
        ? AudioContext
        : (globalThis as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) throw new Error('AudioContext is not supported');
    return new Ctor({ latencyHint: 'interactive' });
  }

  private build(ctx: BaseAudioContext): void {
    this.ctx = ctx;

    // Master chain: gain -> compressor (limiter-like) -> soft clipper -> destination.
    const master = ctx.createGain();
    master.gain.value = volumeToGain(this.volume);
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 8;
    limiter.ratio.value = 14;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.15;
    const clipper = ctx.createWaveShaper();
    clipper.curve = getSoftClipCurve();
    master.connect(limiter);
    limiter.connect(clipper);
    clipper.connect(ctx.destination);
    this.master = master;
    this.nodes.push(master, limiter, clipper);

    // One shared noise buffer feeds every noise voice and loop.
    const length = Math.round(ctx.sampleRate * NOISE_SECONDS);
    const noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    fillLoopingPinkNoise(noiseBuffer.getChannelData(0), Math.round(ctx.sampleRate * NOISE_SEAM_SECONDS));

    this.synth = new Synth(ctx, noiseBuffer, master);
    this.loops = this.buildLoops(ctx, noiseBuffer, master);

    if (typeof document !== 'undefined') {
      this.hidden = document.hidden;
      document.addEventListener('visibilitychange', this.onVisibilityChange);
    }
  }

  /** Builds the three persistent beds. They run silent (gain 0) until `update()` drives them. */
  private buildLoops(ctx: BaseAudioContext, noiseBuffer: AudioBuffer, master: AudioNode): Loops {
    // Wind: rumbling low-passed noise whose cut-off opens with speed; slow gusts modulate it.
    const windHighpass = this.filter(ctx, 'highpass', 70, 0.5);
    const windLowpass = this.filter(ctx, 'lowpass', 320, 0.6);
    const windGust = this.gain(ctx, 1);
    const windLevel = this.gain(ctx, 0);
    this.link(this.loopSource(ctx, noiseBuffer), windHighpass, windLowpass, windGust, windLevel, master);
    this.lfo(ctx, 0.23, 0.22, windGust.gain);
    this.lfo(ctx, 0.41, 90, windLowpass.frequency);

    // Slide: gritty band-passed noise (shoe / hip on concrete) with a little roughness.
    const slideBand = this.filter(ctx, 'bandpass', 900, 1.1);
    const slideGrit = this.gain(ctx, 0.75);
    const slideLevel = this.gain(ctx, 0);
    this.link(this.loopSource(ctx, noiseBuffer), slideBand, slideGrit, slideLevel, master);
    this.lfo(ctx, 27, 0.25, slideGrit.gain);

    // Wall run: rubbing / scraping - band-passed noise with a fast tremolo, panned to the wall.
    const wallBand = this.filter(ctx, 'bandpass', 1800, 2.4);
    const wallTremolo = this.gain(ctx, 0.55);
    const wallLevel = this.gain(ctx, 0);
    const wallPanner = ctx.createStereoPanner();
    this.nodes.push(wallPanner);
    this.link(this.loopSource(ctx, noiseBuffer), wallBand, wallTremolo, wallLevel, wallPanner, master);
    const wallLfo = this.lfo(ctx, 14, 0.45, wallTremolo.gain);

    return {
      windGain: new SmoothedParam(windLevel.gain, 0.15, 0.0004),
      windCutoff: new SmoothedParam(windLowpass.frequency, 0.2, 6),
      slideGain: new SmoothedParam(slideLevel.gain, 0.025, 0.0005),
      slideCentre: new SmoothedParam(slideBand.frequency, 0.06, 10),
      wallGain: new SmoothedParam(wallLevel.gain, 0.03, 0.0005),
      wallCentre: new SmoothedParam(wallBand.frequency, 0.08, 15),
      wallRate: new SmoothedParam(wallLfo.frequency, 0.1, 0.3),
      wallPanner,
    };
  }

  private filter(ctx: BaseAudioContext, type: BiquadFilterType, frequency: number, q: number): BiquadFilterNode {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    this.nodes.push(node);
    return node;
  }

  private gain(ctx: BaseAudioContext, value: number): GainNode {
    const node = ctx.createGain();
    node.gain.value = value;
    this.nodes.push(node);
    return node;
  }

  /** A looping noise source starting at a random point so the beds are decorrelated. */
  private loopSource(ctx: BaseAudioContext, buffer: AudioBuffer): AudioBufferSourceNode {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    source.start(0, Math.random() * NOISE_SECONDS);
    this.sources.push(source);
    return source;
  }

  /** Sine LFO adding `depth` (in the target's units) around the target's own value. */
  private lfo(ctx: BaseAudioContext, frequency: number, depth: number, target: AudioParam): OscillatorNode {
    const osc = ctx.createOscillator();
    osc.frequency.value = frequency;
    const amount = this.gain(ctx, depth);
    osc.connect(amount);
    amount.connect(target);
    osc.start();
    this.sources.push(osc);
    return osc;
  }

  private link(...chain: AudioNode[]): void {
    for (let i = 0; i < chain.length - 1; i++) (chain[i] as AudioNode).connect(chain[i + 1] as AudioNode);
  }

  /** Stops and disconnects everything built so far. Safe to call more than once. */
  private teardown(): void {
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // Already stopped or never started - nothing to release.
      }
      source.disconnect();
    }
    for (const node of this.nodes) node.disconnect();
    this.sources.length = 0;
    this.nodes.length = 0;
    this.master = null;
    this.synth = null;
    this.loops = null;
    this.ctx = null;
  }

  /* ------------------------------ context state ------------------------------ */

  private resumeContext(): void {
    const ctx = this.ctx;
    if (!ctx || !isRealtimeContext(ctx) || ctx.state === 'running' || ctx.state === 'closed') return;
    this.resuming = true;
    ctx
      .resume()
      .catch(() => undefined)
      .finally(() => {
        this.resuming = false;
      });
  }

  /** Re-tries `resume()` now and then if the browser suspended / interrupted the context. */
  private watchContext(dt: number): void {
    const ctx = this.ctx;
    if (!ctx || this.hidden || this.resuming || !isRealtimeContext(ctx) || ctx.state === 'running') return;
    this.resumeCooldown -= dt;
    if (this.resumeCooldown <= 0) {
      this.resumeCooldown = RESUME_RETRY_SECONDS;
      this.resumeContext();
    }
  }

  /** Background tabs stop rendering frames, so silence the loops and suspend the context. */
  private readonly onVisibilityChange = (): void => {
    const ctx = this.ctx;
    if (!ctx || document.hidden === this.hidden) return;
    this.hidden = document.hidden;
    if (this.hidden) {
      this.silenceLoops(true);
      if (isRealtimeContext(ctx) && ctx.state === 'running') ctx.suspend().catch(() => undefined);
    } else {
      this.resumeContext();
    }
  };

  /** Fades the three beds to silence (or cuts them instantly when `snap` is set). */
  private silenceLoops(snap: boolean): void {
    const ctx = this.ctx;
    const loops = this.loops;
    if (!ctx || !loops) return;
    const now = ctx.currentTime;
    loops.windGain.set(0, now, snap);
    loops.slideGain.set(0, now, snap);
    loops.wallGain.set(0, now, snap);
  }

  /**
   * Gate for every one-shot: returns the synth (with `now` set) or null when the sound must be
   * skipped - context not running, too many voices, or the same sound fired too recently.
   */
  private begin(key: GateKey, critical = false): Synth | null {
    const ctx = this.ctx;
    const synth = this.synth;
    if (!ctx || !synth || this.hidden) return null;
    // A suspended realtime context has a frozen clock; sounds scheduled now would all pile up and
    // fire at once on resume. The exception is the resume we just asked for inside the click.
    if (isRealtimeContext(ctx) && ctx.state !== 'running' && !this.resuming) return null;
    if (!critical && synth.voices >= MAX_VOICES) return null;
    const now = ctx.currentTime;
    if (now - (this.lastAt[key] ?? -Infinity) < MIN_GAP[key]) return null;
    this.lastAt[key] = now;
    synth.now = now;
    return synth;
  }

  /* ------------------------------ footsteps ------------------------------ */

  private playStep(sprint: boolean): void {
    const s = this.begin('step');
    if (!s) return;
    this.stepSide = -this.stepSide;
    const out = s.pan(this.stepSide * STEP_PAN);
    // Footfalls fire up to ~4x a second, so they stay well below the one-shots - but the first
    // headless loudness pass measured them too quiet to register under wind, hence the lift.
    const level = 1.45 * vary(0.18);
    const pitch = vary(0.1);
    if (sprint) {
      // Punchier and shorter: harder heel strike on rubber soles.
      s.noise(0, { type: 'bandpass', f0: 2600 * pitch, q: 0.9 }, { gain: 0.05 * level, dur: 0.035, attack: 0.002 }, out);
      s.noise(0, { type: 'lowpass', f0: 560 * pitch }, { gain: 0.14 * level, dur: 0.07, attack: 0.002 }, out);
      s.tone(0, { type: 'sine', f0: 150 * pitch, f1: 52, sweep: 0.06 }, { gain: 0.17 * level, dur: 0.1, attack: 0.002 }, out);
    } else {
      s.noise(0, { type: 'bandpass', f0: 2200 * pitch, q: 0.8 }, { gain: 0.03 * level, dur: 0.05, attack: 0.004 }, out);
      s.noise(0, { type: 'lowpass', f0: 400 * pitch }, { gain: 0.09 * level, dur: 0.09, attack: 0.004 }, out);
      s.tone(0, { type: 'sine', f0: 115 * pitch, f1: 50, sweep: 0.08 }, { gain: 0.11 * level, dur: 0.13, attack: 0.004 }, out);
    }
  }

  /* ------------------------------ jumps ------------------------------ */

  private playJump(): void {
    const s = this.begin('jump');
    if (!s) return;
    const out = s.pan(0);
    const pitch = vary(0.06);
    // Rising airy whoosh.
    s.noise(0, { type: 'bandpass', f0: 500 * pitch, f1: 2600 * pitch, q: 1.1 }, { gain: 0.16, dur: 0.26, attack: 0.07 }, out);
    // Tiny effort puff.
    s.noise(0.01, { type: 'bandpass', f0: 1200, q: 0.8 }, { gain: 0.06, dur: 0.09, attack: 0.02 }, out);
    // Push-off from the ground.
    s.tone(0, { type: 'sine', f0: 105, f1: 60, sweep: 0.08 }, { gain: 0.09, dur: 0.12, attack: 0.003 }, out);
  }

  private playWallJump(): void {
    const s = this.begin('wallJump');
    if (!s) return;
    const out = s.pan(0);
    const pitch = vary(0.06);
    // Sharper, brighter whoosh.
    s.noise(0, { type: 'bandpass', f0: 800 * pitch, f1: 4200 * pitch, q: 1.8 }, { gain: 0.18, dur: 0.2, attack: 0.035 }, out);
    // Shoe scuffing off the wall: two quick rubs.
    s.noise(0, { type: 'bandpass', f0: 3000, q: 0.7 }, {
      gain: 0.12,
      dur: 0.14,
      shape: [
        [0.004, 1],
        [0.04, 0.25],
        [0.065, 0.8],
        [0.14, 0],
      ],
    }, out);
    s.tone(0, { type: 'sine', f0: 135, f1: 62, sweep: 0.07 }, { gain: 0.13, dur: 0.12, attack: 0.003 }, out);
    s.noise(0.02, { type: 'bandpass', f0: 1300, q: 0.8 }, { gain: 0.06, dur: 0.08, attack: 0.015 }, out);
  }

  /* ------------------------------ landing ------------------------------ */

  /** `impact` is the downward speed (m/s) at touchdown, about 0..25. */
  private playLand(impact: number): void {
    const speed = Math.min(30, Math.max(0, finite(impact)));
    if (speed < 1.2) return;
    const s = this.begin('land');
    if (!s) return;
    const out = s.pan(0);
    // Weight 0..1: nearly silent below ~3 m/s, then rising steadily up to a 25 m/s smash.
    const w = speed < 3 ? 0.07 * Math.pow(speed / 3, 2) : 0.07 + 0.93 * Math.pow(Math.min(1, (speed - 3) / 22), 0.85);

    // Low sine drop plus lowpassed noise body.
    s.tone(0, { type: 'sine', f0: 135 - 45 * w, f1: 38, sweep: 0.1 + 0.12 * w }, { gain: 0.04 + 0.4 * w, dur: 0.16 + 0.34 * w, attack: 0.003 }, out);
    s.noise(0, { type: 'lowpass', f0: 900 - 350 * w, f1: 180, q: 0.7 }, { gain: 0.03 + 0.28 * w, dur: 0.1 + 0.2 * w, attack: 0.003 }, out);
    s.noise(0, { type: 'bandpass', f0: 2000, q: 0.8 }, { gain: 0.015 + 0.04 * w, dur: 0.035, attack: 0.002 }, out);

    // Hard landings: a scuff / clatter of grit and gear...
    if (speed > 8) {
      const hard = clamp01((speed - 8) / 17);
      const amount = 0.04 + 0.14 * hard;
      s.noise(0, { type: 'bandpass', f0: 2400, q: 0.7 }, { gain: amount, dur: 0.07, attack: 0.002 }, out);
      s.noise(0.03, { type: 'bandpass', f0: 3100, q: 0.7 }, { gain: amount * 0.7, dur: 0.06, attack: 0.002 }, out);
      s.noise(0.07, { type: 'bandpass', f0: 1900, q: 0.7 }, { gain: amount * 0.5, dur: 0.08, attack: 0.002 }, out);
    }
    // ...and a touch of low end.
    if (speed > 14) {
      const deep = clamp01((speed - 14) / 11);
      s.tone(0, { type: 'sine', f0: 52, f1: 34, sweep: 0.3 }, { gain: 0.08 + 0.2 * deep, dur: 0.45, attack: 0.004 }, out);
    }
  }

  /* ------------------------------ slide ------------------------------ */

  private playSlideStart(): void {
    const s = this.begin('slideStart');
    if (!s) return;
    const out = s.pan(0);
    // Scrape onset: a bright rub that darkens as the body settles onto the ground.
    s.noise(0, { type: 'bandpass', f0: 3200, f1: 1400, q: 0.9 }, { gain: 0.17, dur: 0.22, attack: 0.012 }, out);
    s.noise(0, { type: 'highpass', f0: 2500 }, {
      gain: 0.07,
      dur: 0.16,
      shape: [
        [0.006, 1],
        [0.05, 0.3],
        [0.08, 0.7],
        [0.16, 0],
      ],
    }, out);
    // Hip / shoe dropping to the floor.
    s.tone(0, { type: 'sine', f0: 120, f1: 55, sweep: 0.07 }, { gain: 0.12, dur: 0.11, attack: 0.003 }, out);
    s.noise(0, { type: 'lowpass', f0: 500 }, { gain: 0.09, dur: 0.1, attack: 0.003 }, out);
  }

  private playSlideEnd(): void {
    const s = this.begin('slideEnd');
    if (!s) return;
    const out = s.pan(0);
    // Standing back up: a soft cloth rustle and one gentle foot plant.
    s.noise(0, { type: 'bandpass', f0: 2400, q: 0.6 }, { gain: 0.05, dur: 0.18, attack: 0.05 }, out);
    s.tone(0.05, { type: 'sine', f0: 95, f1: 55, sweep: 0.06 }, { gain: 0.06, dur: 0.1, attack: 0.004 }, out);
  }

  /* ------------------------------ wall run ------------------------------ */

  private playWallRunStart(side: -1 | 1): void {
    const s = this.begin('wallRunStart');
    if (!s) return;
    const pan = side * WALL_PAN;
    const loops = this.loops;
    if (loops && this.ctx) loops.wallPanner.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.04);
    const out = s.pan(pan);
    // Hand / shoulder slap against the wall.
    s.noise(0, { type: 'bandpass', f0: 1500, f1: 800, q: 1 }, { gain: 0.17, dur: 0.09, attack: 0.003 }, out);
    s.tone(0, { type: 'sine', f0: 160, f1: 70, sweep: 0.07 }, { gain: 0.15, dur: 0.12, attack: 0.003 }, out);
    s.noise(0.03, { type: 'highpass', f0: 2200 }, { gain: 0.05, dur: 0.12, attack: 0.01 }, out);
  }

  private playWallRunEnd(): void {
    const s = this.begin('wallRunEnd');
    if (!s) return;
    const loops = this.loops;
    const pan = loops && this.ctx ? loops.wallPanner.pan.value : 0;
    const out = s.pan(pan);
    // Pushing off the wall: a softer slap and a last scuff.
    s.noise(0, { type: 'bandpass', f0: 1300, q: 1 }, { gain: 0.09, dur: 0.07, attack: 0.003 }, out);
    s.tone(0, { type: 'sine', f0: 130, f1: 65, sweep: 0.06 }, { gain: 0.08, dur: 0.1, attack: 0.003 }, out);
    s.noise(0.02, { type: 'bandpass', f0: 2600, q: 0.7 }, { gain: 0.045, dur: 0.1, attack: 0.02 }, out);
  }

  /* ------------------------------ vault / mantle ------------------------------ */

  private playVault(): void {
    const s = this.begin('vault');
    if (!s) return;
    const out = s.pan(0);
    // Cloth rustle as the body swings over...
    s.noise(0, { type: 'bandpass', f0: 3400, q: 0.5 }, {
      gain: 0.08,
      dur: 0.32,
      shape: [
        [0.03, 1],
        [0.07, 0.35],
        [0.12, 0.9],
        [0.18, 0.3],
        [0.24, 0.5],
        [0.32, 0],
      ],
    }, out);
    // ...a hand slap on the obstacle with a small thump...
    s.noise(0.06, { type: 'bandpass', f0: 1700, f1: 900, q: 0.9 }, { gain: 0.17, dur: 0.07, attack: 0.002 }, out);
    s.tone(0.06, { type: 'sine', f0: 140, f1: 65, sweep: 0.07 }, { gain: 0.14, dur: 0.11, attack: 0.003 }, out);
    // ...and a lighter second thump as the legs clear.
    s.tone(0.28, { type: 'sine', f0: 110, f1: 60, sweep: 0.06 }, { gain: 0.07, dur: 0.09, attack: 0.003 }, out);
  }

  private playMantle(): void {
    const s = this.begin('mantle');
    if (!s) return;
    const out = s.pan(0);
    // Hands grab the ledge.
    s.noise(0, { type: 'bandpass', f0: 1500, f1: 800, q: 1 }, { gain: 0.17, dur: 0.08, attack: 0.002 }, out);
    s.tone(0, { type: 'sine', f0: 150, f1: 68, sweep: 0.07 }, { gain: 0.14, dur: 0.12, attack: 0.003 }, out);
    // Cloth rustle while hauling up.
    s.noise(0.05, { type: 'bandpass', f0: 2400, q: 0.6 }, {
      gain: 0.08,
      dur: 0.45,
      shape: [
        [0.05, 1],
        [0.1, 0.4],
        [0.18, 0.8],
        [0.26, 0.3],
        [0.34, 0.6],
        [0.45, 0],
      ],
    }, out);
    // Effort breath and a knee scuff on the edge.
    s.noise(0.14, { type: 'bandpass', f0: 1000, q: 0.7 }, { gain: 0.07, dur: 0.14, attack: 0.04 }, out);
    s.noise(0.22, { type: 'bandpass', f0: 1900, q: 0.7 }, { gain: 0.08, dur: 0.09, attack: 0.004 }, out);
    // Feet plant on top.
    s.tone(0.46, { type: 'sine', f0: 110, f1: 55, sweep: 0.07 }, { gain: 0.11, dur: 0.12, attack: 0.004 }, out);
    s.noise(0.46, { type: 'lowpass', f0: 420 }, { gain: 0.07, dur: 0.09, attack: 0.004 }, out);
  }

  /* ------------------------------ respawn ------------------------------ */

  /** A soft reversed whoosh: the swell builds up and cuts off cleanly into a low thump. */
  private playRespawn(): void {
    const s = this.begin('respawn');
    if (!s) return;
    const out = s.pan(0);
    s.noise(0, { type: 'lowpass', f0: 160, f1: 2400, sweep: 0.55, q: 0.9 }, {
      gain: 0.2,
      dur: 0.78,
      shape: [
        [0.52, 1],
        [0.78, 0],
      ],
    }, out);
    s.tone(0, { type: 'sine', f0: 62, f1: 104, sweep: 0.6 }, {
      gain: 0.16,
      dur: 0.95,
      shape: [
        [0.45, 1],
        [0.95, 0],
      ],
    }, out);
    s.tone(0, { type: 'triangle', f0: 124, f1: 208, sweep: 0.6 }, {
      gain: 0.04,
      dur: 0.8,
      shape: [
        [0.5, 1],
        [0.8, 0],
      ],
    }, out);
  }

  /* ------------------------------ jingles & UI ------------------------------ */

  /** Pleasant two-note chime (E6 then B6) with a slow shimmer from a detuned twin. */
  playCheckpoint(): void {
    const s = this.begin('checkpoint', true);
    if (!s) return;
    const out = s.pan(0);
    this.chimeNote(s, 0, 88, 0.15, out); // E6
    this.chimeNote(s, 0.11, 95, 0.15, out); // B6
  }

  /** Bright rising major arpeggio over a soft pad swell, about 2 s long. */
  playFinish(): void {
    const s = this.begin('finish', true);
    if (!s) return;
    const out = s.pan(0);

    // Rising C major run: C5 E5 G5 C6 E6 G6.
    const run = [72, 76, 79, 84, 88, 91];
    for (let i = 0; i < run.length; i++) this.chimeNote(s, i * 0.085, run[i] as number, 0.085, out, 0.9 + i * 0.08);
    // Final sparkling chord.
    const chord = [84, 88, 91, 96];
    for (let i = 0; i < chord.length; i++) this.chimeNote(s, 0.55, chord[i] as number, 0.07, out, 1.4);

    // Pad swell: three detuned saws (C4 E4 G4) through a slowly opening low-pass.
    const pad = s.ctx.createBiquadFilter();
    pad.type = 'lowpass';
    pad.Q.value = 0.7;
    pad.frequency.setValueAtTime(500, s.now);
    pad.frequency.exponentialRampToValueAtTime(2200, s.now + 1.1);
    pad.frequency.exponentialRampToValueAtTime(900, s.now + 2.2);
    pad.connect(out);
    const envelope: Envelope = {
      gain: 0.035,
      dur: 2.2,
      shape: [
        [0.9, 1],
        [1.4, 0.75],
        [2.2, 0],
      ],
    };
    const notes = [60, 64, 67];
    for (let i = 0; i < notes.length; i++) {
      const hz = midiToHz(notes[i] as number);
      const a = s.tone(0, { type: 'sawtooth', f0: hz * 0.997 }, envelope, pad);
      s.tone(0, { type: 'sawtooth', f0: hz * 1.003 }, envelope, pad);
      if (i === 0) a.addEventListener('ended', () => pad.disconnect(), { once: true });
    }
  }

  playUiClick(): void {
    const s = this.begin('click', true);
    if (!s) return;
    const out = s.pan(0);
    s.noise(0, { type: 'bandpass', f0: 3800, q: 2.2 }, { gain: 0.1, dur: 0.025, attack: 0.001 }, out);
    s.tone(0, { type: 'sine', f0: 2100, f1: 1500, sweep: 0.02 }, { gain: 0.05, dur: 0.04, attack: 0.001 }, out);
    s.tone(0, { type: 'sine', f0: 700, f1: 420, sweep: 0.03 }, { gain: 0.035, dur: 0.035, attack: 0.001 }, out);
  }

  /**
   * One bell-like note: sine + detuned twin (slow beating = shimmer), a triangle for body and a
   * quickly fading upper partial for brightness.
   */
  private chimeNote(s: Synth, delay: number, midi: number, gain: number, out: AudioNode, decay = 0.7): void {
    const hz = midiToHz(midi);
    const env: Envelope = { gain, dur: decay, attack: 0.004 };
    s.tone(delay, { type: 'sine', f0: hz }, env, out);
    s.tone(delay, { type: 'sine', f0: hz * 1.0018 }, { ...env, gain: gain * 0.55 }, out);
    s.tone(delay, { type: 'triangle', f0: hz }, { gain: gain * 0.3, dur: decay * 0.8, attack: 0.004 }, out);
    s.tone(delay, { type: 'sine', f0: hz * 3.01 }, { gain: gain * 0.18, dur: decay * 0.35, attack: 0.002 }, out);
  }
}
