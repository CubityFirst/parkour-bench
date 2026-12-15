/**
 * ROOFTOP FLOW — procedural sound effects.
 *
 * Every sound is synthesised at runtime with the Web Audio API: oscillators, four
 * pre-generated noise buffers (white, pink, brown and a sparse "crackle" used for
 * gravel grit), biquad filters and gain envelopes. No audio files are loaded.
 *
 * Signal flow
 *
 *   one-shot voices ─► [pan] ─► sfx bus ───────────────────────┐
 *          chimes ─► echo send ─► ping-pong echo ──────────────┤
 *   wind / slide / wall air / zipline / city bed ─► loop bus ──┤  (loop bus fades out while paused)
 *   UI ticks ─► ui bus ────────────────────────────────────────┤
 *                                                              ▼
 *   master (volume² × OUTPUT_GAIN, smoothed) ─► compressor ─► soft clipper ─► destination
 *
 * Robustness
 * - Without an AudioContext (or before unlock()) every method is a silent no-op.
 * - One-shots are capped at MAX_VOICES (the least important, oldest voice is stolen)
 *   and all nodes of a voice are disconnected as soon as it has finished.
 * - Noise buffers are generated once and shared; sounds only pick random offsets.
 * - The soft clipper is transparent below 0.85 and can never output more than ±0.97.
 */

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

/** Per-frame movement snapshot that drives the continuous sounds (wind, slide scrape, zipline). */
export interface AudioFrame {
  /** Horizontal speed in m/s (0 – ~13). */
  speed: number;
  /** Vertical speed in m/s, negative while falling (down to ~ -40). */
  verticalSpeed: number;
  grounded: boolean;
  sliding: boolean;
  wallRunning: boolean;
  /** True while riding a zipline (cable whine follows speed, ~8 – 17 m/s). */
  ziplining: boolean;
  /** True in menus / pause: continuous sounds must fade out quickly. */
  paused: boolean;
}

/** Optional construction parameters. The game uses the defaults: `new AudioManager()`. */
export interface AudioManagerOptions {
  /**
   * Render into an existing context instead of creating an AudioContext in unlock(),
   * e.g. an OfflineAudioContext for automated tests. dispose() never closes it.
   */
  context?: BaseAudioContext;
  /** Seed for the per-sound random variation (reproducible renders). */
  seed?: number;
  /**
   * Also unlock on the first pointer / key press anywhere on the page, so menu UI
   * ticks work before the Start button is clicked. Default true.
   */
  autoUnlock?: boolean;
}

// ---------------------------------------------------------------------------
// Tuning knobs
// ---------------------------------------------------------------------------

/**
 * Mix levels: linear per-sound gains in front of the master stage (volume² ×
 * OUTPUT_GAIN). Everything else is balanced against the footsteps.
 */
const MIX = {
  footstep: 0.4,
  wallStep: 0.5,
  jump: 0.46,
  land: 0.52,
  slideStart: 0.3,
  vault: 0.63,
  mantle: 0.375,
  wallRunStart: 0.53,
  wallJump: 0.48,
  ziplineStart: 0.38,
  ziplineEnd: 0.36,
  checkpoint: 0.094,
  finish: 0.16,
  respawn: 0.34,
  uiClick: 0.1,
  uiHover: 0.04,
  // Continuous layers (targets for their loop gains).
  wind: 0.25,
  whistle: 0.03,
  rumble: 0.25,
  slide: 0.14,
  wallAir: 0.07,
  /** Zipline trolley at top speed (see ZIP); 7 – 8 LU under the wind at every ride speed. */
  zipline: 0.04,
  ambience: 0.013,
};

/** Wind mapping: airspeed (m/s, horizontal and vertical combined) → level and brightness. */
const WIND = {
  /** Airspeed where the wind becomes audible. */
  start: 5.5,
  /** Airspeed of full wind (fast free fall). */
  full: 32,
  /** Level curve exponent: ≈ -25 dB at run (6.2), -12 dB at sprint (10), -4 dB at 20 m/s. */
  curve: 0.8,
  /** Low-pass cutoff at the start / full airspeed (Hz). */
  dullHz: 400,
  brightHz: 3600,
};

/**
 * Zipline trolley loop. Pitches are proportional to the ride speed v (8 – 17 m/s), like a
 * real wheel: the rolling buzz is the rate at which the rope's strands pass under the
 * wheels, the whine is the pulley bearing. The tones stay below ~1.3 kHz (never shrill);
 * the layer sits 7 – 8 LU under the wind, yet the whine is ~3 – 6 dB above the wind's
 * own level in its critical band, so it is heard.
 */
const ZIP = {
  /** Ride speed of the full level (TUNING.zipMaxSpeed). */
  fast: 17,
  /** Level ∝ (v / fast) ^ exponent: rolling noise grows steeply with speed, as the wind does. */
  exponent: 1.2,
  /** Rolling buzz (Hz per m/s): ≈ 120 Hz at the grab, 200 Hz at the end of the ride. */
  buzzPerMs: 13,
  /**
   * Bearing whine (Hz per m/s): ≈ 700 – 1200 Hz over the ride, where the wind is already
   * thinning out, so it is heard clearly while the whole layer stays under the wind.
   */
  whinePerMs: 75,
  /** Wheel rotation (Hz per m/s, ≈ 6 cm wheel): a gentle amplitude flutter (50 – 90 Hz). */
  wheelPerMs: 5.3,
  /** Layer gains inside the loop; the whine also comes up with speed (see Loops.zipTrack). */
  buzz: 0.35,
  whine: 0.25,
  hiss: 0.55,
};

/** Ping-pong echo used for the checkpoint and finish chimes. */
const ECHO = { time: 0.24, feedback: 0.42, wet: 0.8 };

/** Master volume taper: gain = volume ^ VOLUME_EXPONENT (feels even across the slider). */
const VOLUME_EXPONENT = 2;
/**
 * Fixed output trim in front of the compressor (+6 dB). Without it a typical run
 * integrated to only about -33 LUFS at the default volume (footsteps near -40 LUFS),
 * far below other web and game audio. With it a run sits near -27 LUFS at the
 * default volume and about -21 LUFS at full volume. At high volume settings the
 * compressor and soft clipper catch the extra peaks from hard landings and fast falls.
 */
const OUTPUT_GAIN = 2;
/** Matches DEFAULT_SETTINGS.volume until setVolume() is called. */
const DEFAULT_VOLUME = 0.7;
/**
 * Scheduling lead so attack envelopes never start in the past (the render thread
 * runs ahead of currentTime by up to a block; Firefox updates it coarsely).
 */
const LOOKAHEAD = 0.01;
/** Polyphony cap for one-shot voices. */
const MAX_VOICES = 28;
/** RMS level every generated noise buffer is normalised to. */
const NOISE_RMS = 0.25;

type SoundName =
  | 'footstep'
  | 'wallStep'
  | 'jump'
  | 'land'
  | 'slideStart'
  | 'vault'
  | 'mantle'
  | 'wallRunStart'
  | 'wallJump'
  | 'ziplineStart'
  | 'ziplineEnd'
  | 'checkpoint'
  | 'finish'
  | 'respawn'
  | 'uiClick'
  | 'uiHover';

/** Minimum retrigger interval per sound (s): protects against accidental per-frame calls. */
const MIN_INTERVAL: Readonly<Record<SoundName, number>> = {
  footstep: 0.07,
  wallStep: 0.06,
  jump: 0.08,
  land: 0.08,
  slideStart: 0.12,
  vault: 0.12,
  mantle: 0.15,
  wallRunStart: 0.12,
  wallJump: 0.08,
  ziplineStart: 0.2,
  ziplineEnd: 0.2,
  checkpoint: 0.3,
  finish: 1,
  respawn: 0.25,
  uiClick: 0.03,
  uiHover: 0.045,
};

/** Voice-stealing priorities: lower numbers are stolen first. */
const PRIO_UI = 0;
const PRIO_MOVE = 1;
const PRIO_STINGER = 2;

function priorityOf(name: SoundName): number {
  if (name === 'uiClick' || name === 'uiHover') return PRIO_UI;
  if (name === 'checkpoint' || name === 'finish' || name === 'respawn') return PRIO_STINGER;
  return PRIO_MOVE;
}

/** Checkpoint chime: E5, B5, E6 (open fifth + octave). */
const CHECKPOINT_NOTES: readonly number[] = [659.26, 987.77, 1318.51];
/** Finish arpeggio (E major, rising two octaves) and the pad chord underneath. */
const FINISH_ARPEGGIO: readonly number[] = [659.26, 830.61, 987.77, 1318.51, 1661.22, 1975.53];
const FINISH_PAD: readonly number[] = [164.81, 246.94, 329.63, 415.3, 493.88];
/** Pad oscillators are doubled with this detune (cents) for a gentle chorus. */
const PAD_DETUNE: readonly number[] = [-7, 7];
/** Inharmonic FM ratio for struck steel (partials at 0.41, 1, 1.82, 2.41, 3.82 … × f). */
const STEEL_RATIO = 1.41;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function clamp01(v: number): number {
  return clamp(v, 0, 1);
}

/** NaN / Infinity safe number. */
function finite(v: number, fallback = 0): number {
  return Number.isFinite(v) ? v : fallback;
}

/** mulberry32: tiny, fast, seedable PRNG returning [0, 1). */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Gain envelope. Normal shape: linear attack to `peak`, optional hold, then an
 * exponential fall of 80 dB over `decay` (linear in dB, which sounds natural).
 * Reverse shape: exponential swell from -60 dB over `attack`, then a linear cut to
 * silence over `decay` (a "reversed" sound). Returns the time the envelope ends.
 */
function envelope(
  param: AudioParam,
  t: number,
  peak: number,
  attack: number,
  hold: number,
  decay: number,
  reverse = false,
): number {
  const p = Math.max(peak, 1e-6);
  const a = Math.max(attack, 0.0005);
  const d = Math.max(decay, 0.005);
  if (reverse) {
    param.setValueAtTime(p * 1e-3, t);
    param.exponentialRampToValueAtTime(p, t + a);
    if (hold > 0) param.setValueAtTime(p, t + a + hold);
    param.linearRampToValueAtTime(0, t + a + hold + d);
  } else {
    param.setValueAtTime(0, t);
    param.linearRampToValueAtTime(p, t + a);
    if (hold > 0) param.setValueAtTime(p, t + a + hold);
    param.exponentialRampToValueAtTime(p * 1e-4, t + a + hold + d);
  }
  return t + a + hold + d;
}

/**
 * Creates a seamlessly looping mono noise buffer at `rate` Hz. `fill` writes
 * `length + fade` samples; the first `fade` (50 ms) are cross-faded (equal power)
 * into the tail, so the last sample flows straight into the first. DC is removed
 * and the RMS normalised to NOISE_RMS.
 */
function makeNoiseBuffer(
  ctx: BaseAudioContext,
  seconds: number,
  rate: number,
  fill: (out: Float32Array) => void,
): AudioBuffer {
  const length = Math.max(2, Math.floor(seconds * rate));
  const fade = Math.min(Math.floor(0.05 * rate), length >> 1);
  const raw = new Float32Array(length + fade);
  fill(raw);
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  data.set(raw.subarray(fade)); // data[i] = raw[fade + i]
  for (let k = 0; k < fade; k++) {
    const x = ((k + 0.5) / fade) * (Math.PI / 2);
    const i = length - fade + k;
    data[i] = data[i] * Math.cos(x) + raw[k] * Math.sin(x);
  }
  let sum = 0;
  for (let i = 0; i < length; i++) sum += data[i];
  const mean = sum / length;
  let power = 0;
  for (let i = 0; i < length; i++) {
    const v = data[i] - mean;
    data[i] = v;
    power += v * v;
  }
  const scale = NOISE_RMS / Math.max(Math.sqrt(power / length), 1e-9);
  for (let i = 0; i < length; i++) data[i] *= scale;
  return buffer;
}

/**
 * Band-limited waveform of the zipline's rolling buzz: 24 harmonics falling off a little
 * faster than a sawtooth, even ones weaker (a hollow "zzz" rather than a bright saw).
 */
function rollingWave(ctx: BaseAudioContext): PeriodicWave {
  const n = 25;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let k = 1; k < n; k++) imag[k] = Math.pow(k, -1.15) * (k % 2 === 1 ? 1 : 0.6);
  return ctx.createPeriodicWave(real, imag);
}

/** The zipline's bearing whine: a sine with a little 2nd and 3rd harmonic (mechanical, not a pure whistle). */
function whineWave(ctx: BaseAudioContext): PeriodicWave {
  return ctx.createPeriodicWave(new Float32Array([0, 0, 0, 0]), new Float32Array([0, 1, 0.15, 0.05]));
}

/** WaveShaper curve: identity below |x| = 0.85, tanh knee above, never beyond ±0.97. */
function softClipCurve(): Float32Array<ArrayBuffer> {
  const n = 4097; // odd so x = 0 maps exactly onto the centre sample
  const knee = 0.85;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    const ax = Math.abs(x);
    const y = ax <= knee ? ax : knee + (1 - knee) * Math.tanh((ax - knee) / (1 - knee));
    curve[i] = x < 0 ? -y : y;
  }
  return curve;
}

// ---------------------------------------------------------------------------
// Shared noise buffers
// ---------------------------------------------------------------------------

/**
 * Pre-generated noise shared by every sound; sounds only choose random start offsets.
 * Generated once in unlock() (~0.3 M samples, a few milliseconds).
 */
class NoiseBank {
  /** White noise (1 s): transients, scuffs, slaps. */
  readonly white: AudioBuffer;
  /** Pink noise (≈ -3 dB/oct, 4 s loop): wind, whooshes, scrapes. */
  readonly pink: AudioBuffer;
  /** Brown noise (≈ -6 dB/oct, 4 s loop): thuds, rumble, city hum. */
  readonly brown: AudioBuffer;
  /** Sparse random clicks (1.5 s): gravel / concrete grit when high-passed. */
  readonly crackle: AudioBuffer;

  constructor(ctx: BaseAudioContext) {
    const rnd = mulberry32(0x2f6b1d3);
    const full = ctx.sampleRate;
    // Pink and brown material is only ever heard through filters below ~10 kHz, so it
    // is generated at half rate (half the work and memory); playback resamples it.
    const half = Math.max(8000, Math.round(full / 2));

    this.white = makeNoiseBuffer(ctx, 1, full, (out) => {
      for (let i = 0; i < out.length; i++) out[i] = rnd() * 2 - 1;
    });

    // Paul Kellet's refined pink-noise filter (warmed up before recording).
    this.pink = makeNoiseBuffer(ctx, 4, half, (out) => {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = -4096; i < out.length; i++) {
        const w = rnd() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        const v = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
        b6 = w * 0.115926;
        if (i >= 0) out[i] = v;
      }
    });

    // Brown noise: leaky integration of white noise.
    this.brown = makeNoiseBuffer(ctx, 4, half, (out) => {
      let last = 0;
      for (let i = -1024; i < out.length; i++) {
        last = (last + 0.02 * (rnd() * 2 - 1)) / 1.02;
        if (i >= 0) out[i] = last;
      }
    });

    // Crackle: ~2600 clicks/s of random (mostly small) amplitude, each dying out
    // within a few samples. High-passed it reads as grit rather than hiss.
    this.crackle = makeNoiseBuffer(ctx, 1.5, full, (out) => {
      const density = 2600 / full;
      let click = 0;
      for (let i = 0; i < out.length; i++) {
        if (rnd() < density) click += (rnd() * 2 - 1) * (0.15 + 0.85 * rnd() ** 3);
        out[i] = click;
        click *= 0.55;
      }
    });
  }
}

// ---------------------------------------------------------------------------
// Automation helper for per-frame parameters
// ---------------------------------------------------------------------------

/** setTargetAtTime wrapper that skips redundant automation events (called every frame). */
class SmoothParam {
  private readonly param: AudioParam;
  private readonly epsilon: number;
  private last: number;

  constructor(param: AudioParam, initial: number, epsilon: number) {
    this.param = param;
    this.epsilon = epsilon;
    this.last = initial;
    param.value = initial;
  }

  set(value: number, now: number, timeConstant: number): void {
    if (Math.abs(value - this.last) <= this.epsilon) return;
    this.last = value;
    this.param.setTargetAtTime(value, now, timeConstant);
  }

  /** Jumps straight to `value` (no glide), e.g. a pitch when its layer starts from silence. */
  snap(value: number, now: number): void {
    this.last = value;
    this.param.cancelScheduledValues(now);
    this.param.setValueAtTime(value, now);
  }
}

// ---------------------------------------------------------------------------
// One-shot voices
// ---------------------------------------------------------------------------

/** A single sound event (a footstep, a chime...): owns its nodes until its last source has ended. */
class Voice {
  readonly ctx: BaseAudioContext;
  readonly bank: NoiseBank;
  /** Scheduled start time (context seconds). */
  readonly t: number;
  readonly priority: number;
  /** Voice output; stealing fades this gain out. */
  readonly out: GainNode;
  /** Latest scheduled source stop time. */
  endTime: number;
  released = false;
  dying = false;
  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];
  private lastSource: AudioScheduledSourceNode | null = null;

  constructor(ctx: BaseAudioContext, bank: NoiseBank, t: number, priority: number) {
    this.ctx = ctx;
    this.bank = bank;
    this.t = t;
    this.priority = priority;
    this.endTime = t;
    this.out = ctx.createGain();
    this.nodes.push(this.out);
  }

  /** Registers a node for disconnection when the voice ends. */
  track(node: AudioNode): void {
    this.nodes.push(node);
  }

  /** Schedules the stop of an already started source and remembers the one that ends last. */
  stopAt(src: AudioScheduledSourceNode, when: number): void {
    src.stop(when);
    this.sources.push(src);
    this.nodes.push(src);
    if (!this.lastSource || when >= this.endTime) {
      this.endTime = when;
      this.lastSource = src;
    }
  }

  /** Calls `done` when the last source ends. Returns false if nothing was scheduled. */
  whenDone(done: () => void): boolean {
    if (!this.lastSource) return false;
    this.lastSource.onended = done;
    return true;
  }

  /** Fast fade and early stop (voice stealing / dispose). */
  kill(now: number): void {
    if (this.dying) return;
    this.dying = true;
    const gain = this.out.gain;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(0, now + 0.012);
    for (const src of this.sources) {
      try {
        src.stop(now + 0.015);
      } catch {
        /* already stopped */
      }
    }
    this.endTime = Math.min(this.endTime, now + 0.015);
  }

  disconnectAll(): void {
    for (const node of this.nodes) node.disconnect();
    if (this.lastSource) this.lastSource.onended = null;
  }
}

/** Filtered-noise layer of a one-shot. */
interface NoiseHit {
  buf: AudioBuffer;
  t: number;
  level: number;
  attack: number;
  decay: number;
  hold?: number;
  type: BiquadFilterType;
  freq: number;
  /** Exponential filter sweep target (Hz), reached after `sweep` seconds. */
  to?: number;
  sweep?: number;
  /** Bandpass Q (linear); for low/high-pass it is resonance in dB. */
  q?: number;
  /** Optional extra high-pass corner (Hz) after the main filter. */
  hp?: number;
  /** Optional extra low-pass corner (Hz) after the main filter (tames hiss). */
  lp?: number;
  rate?: number;
  reverse?: boolean;
  pan?: number;
  dest?: AudioNode;
}

/** Oscillator layer of a one-shot. */
interface ToneHit {
  t: number;
  type: OscillatorType;
  freq: number;
  /** Exponential pitch glide target (Hz), reached after `sweep` seconds. */
  to?: number;
  sweep?: number;
  level: number;
  attack: number;
  decay: number;
  hold?: number;
  reverse?: boolean;
  pan?: number;
  dest?: AudioNode;
}

// ---------------------------------------------------------------------------
// Continuous layers: wind, slide scrape, wall-run air, zipline trolley, city bed
// ---------------------------------------------------------------------------

/** Always-running loops whose levels follow the per-frame movement snapshot. */
class Loops {
  private readonly ctx: BaseAudioContext;
  private readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];
  private readonly bus: SmoothParam;
  private readonly windLevel: SmoothParam;
  private readonly windTone: SmoothParam;
  private readonly whistleLevel: SmoothParam;
  private readonly whistlePitch: SmoothParam;
  private readonly rumbleLevel: SmoothParam;
  private readonly slideLevel: SmoothParam;
  private readonly slideTone: SmoothParam;
  private readonly wallLevel: SmoothParam;
  private readonly zipLevel: SmoothParam;
  private readonly zipWhineLevel: SmoothParam;
  private readonly zipBuzzPitch: SmoothParam;
  private readonly zipWhinePitch: SmoothParam;
  private readonly zipWheelRate: SmoothParam;
  private readonly zipBuzzTone: SmoothParam;
  private readonly zipHissTone: SmoothParam;
  private readonly bedLevel: SmoothParam;
  /** Un-paused seconds; drives the gust and swell modulation. */
  private clock = 0;
  /** Seconds since the last grounded frame (bridges tiny hops during a slide). */
  private airTime = 0;
  /** dt accumulated since the last automation refresh. */
  private pending = 0;
  private speed = 0;
  /** The zipline layer is up (riding); its pitches only follow the speed while it is. */
  private zipOn = false;

  constructor(ctx: BaseAudioContext, bank: NoiseBank, out: AudioNode) {
    this.ctx = ctx;
    const bus = this.gain(0);
    bus.connect(out);
    this.bus = new SmoothParam(bus.gain, 0, 1e-4);

    // Four noise streams feed every layer; offsets and rates keep them uncorrelated.
    const pinkA = this.source(bank.pink, 0, 1);
    const pinkB = this.source(bank.pink, 0.47, 0.93);
    const brown = this.source(bank.brown, 0.2, 1);
    const crackle = this.source(bank.crackle, 0, 1);

    // Wind: two decorrelated pink streams as a stereo pair, low-passed. Level and
    // cutoff both rise with airspeed, so faster also means brighter.
    const merger = ctx.createChannelMerger(2);
    this.nodes.push(merger);
    pinkA.connect(merger, 0, 0);
    pinkB.connect(merger, 0, 1);
    const windLP = this.filter('lowpass', WIND.dullHz, -1);
    const windHP = this.filter('highpass', 60, -3);
    const windAmp = this.gain(0);
    merger.connect(windLP).connect(windHP).connect(windAmp).connect(bus);
    this.windLevel = new SmoothParam(windAmp.gain, 0, 1e-4);
    this.windTone = new SmoothParam(windLP.frequency, WIND.dullHz, 2);

    // Howl: a narrow resonant band that only shows up at high airspeed.
    const whistleBP = this.filter('bandpass', 600, 7);
    const whistleAmp = this.gain(0);
    pinkA.connect(whistleBP).connect(whistleAmp).connect(bus);
    this.whistleLevel = new SmoothParam(whistleAmp.gain, 0, 1e-4);
    this.whistlePitch = new SmoothParam(whistleBP.frequency, 600, 2);

    // Buffeting: low rumble with irregular flutter (three LFOs) when falling fast.
    const rumbleLP = this.filter('lowpass', 160, -3);
    const flutter = this.gain(1);
    this.lfo(5.3, 0.3, flutter.gain);
    this.lfo(8.9, 0.22, flutter.gain);
    this.lfo(2.1, 0.25, flutter.gain);
    const rumbleAmp = this.gain(0);
    brown.connect(rumbleLP).connect(flutter).connect(rumbleAmp).connect(bus);
    this.rumbleLevel = new SmoothParam(rumbleAmp.gain, 0, 1e-4);

    // Slide scrape: friction band + gravel grit + low body rumble, roughened by two LFOs.
    const slideSum = this.gain(1);
    const slideBP = this.filter('bandpass', 1200, 0.8);
    pinkB.connect(slideBP).connect(slideSum);
    const gritHP = this.filter('highpass', 1800, -3);
    const gritLP = this.filter('lowpass', 7000, -3);
    const gritAmp = this.gain(0.35);
    crackle.connect(gritHP).connect(gritLP).connect(gritAmp).connect(slideSum);
    const bodyLP = this.filter('lowpass', 260, -3);
    const bodyAmp = this.gain(0.5);
    brown.connect(bodyLP).connect(bodyAmp).connect(slideSum);
    const rough = this.gain(1);
    this.lfo(11.3, 0.22, rough.gain);
    this.lfo(4.7, 0.15, rough.gain);
    const slideAmp = this.gain(0);
    slideSum.connect(rough).connect(slideAmp).connect(bus);
    this.slideLevel = new SmoothParam(slideAmp.gain, 0, 1e-4);
    this.slideTone = new SmoothParam(slideBP.frequency, 1200, 4);

    // Wall-run air: a mid band of noise plus a copy delayed by a slowly swept ~4 ms,
    // i.e. a soft flanged "rush" of air trapped against the wall.
    const wallBP = this.filter('bandpass', 1500, 0.7);
    const wallDelay = ctx.createDelay(0.02);
    wallDelay.delayTime.value = 0.004;
    this.nodes.push(wallDelay);
    this.lfo(0.31, 0.0025, wallDelay.delayTime);
    const wallAmp = this.gain(0);
    pinkA.connect(wallBP);
    wallBP.connect(wallAmp);
    wallBP.connect(wallDelay).connect(wallAmp);
    wallAmp.connect(bus);
    this.wallLevel = new SmoothParam(wallAmp.gain, 0, 1e-4);

    // Zipline trolley on the steel cable: a bearing whine and a hollow rolling buzz whose
    // pitches follow the ride speed, a band of rolling hiss, all fluttering with the wheel
    // rotation. Both pitches jitter a little (brown noise on detune): rope strands are
    // never perfectly even, and a steady pure tone would be tiring.
    const zipSum = this.gain(1);
    const buzz = this.osc('sawtooth', 120, rollingWave(ctx));
    const buzzLP = this.filter('lowpass', 1000, 1);
    const buzzHP = this.filter('highpass', 380, -3); // the fundamental would only hide under the wind
    const buzzAmp = this.gain(ZIP.buzz);
    buzz.connect(buzzLP).connect(buzzHP).connect(buzzAmp).connect(zipSum);
    const whine = this.osc('sine', 700, whineWave(ctx));
    const whineAmp = this.gain(0);
    whine.connect(whineAmp).connect(zipSum);
    const jitter = this.gain(24); // cents per unit of noise: ≈ 6 cents RMS
    brown.connect(jitter);
    jitter.connect(buzz.detune);
    jitter.connect(whine.detune);
    const hissBP = this.filter('bandpass', 1500, 0.9);
    const hissAmp = this.gain(ZIP.hiss);
    pinkA.connect(hissBP).connect(hissAmp).connect(zipSum);
    const zipFlutter = this.gain(1);
    const wheel = this.osc('sine', 50);
    const wheelDepth = this.gain(0.15);
    wheel.connect(wheelDepth).connect(zipFlutter.gain);
    this.lfo(1.3, 0.08, zipFlutter.gain); // cable sway
    this.lfo(3.7, 0.05, zipFlutter.gain);
    const zipAmp = this.gain(0);
    zipSum.connect(zipFlutter).connect(zipAmp).connect(bus);
    this.zipLevel = new SmoothParam(zipAmp.gain, 0, 1e-4);
    this.zipWhineLevel = new SmoothParam(whineAmp.gain, 0, 1e-4);
    this.zipBuzzPitch = new SmoothParam(buzz.frequency, 120, 0.3);
    this.zipWhinePitch = new SmoothParam(whine.frequency, 700, 1);
    this.zipWheelRate = new SmoothParam(wheel.frequency, 50, 0.3);
    this.zipBuzzTone = new SmoothParam(buzzLP.frequency, 1000, 8);
    this.zipHissTone = new SmoothParam(hissBP.frequency, 1500, 8);

    // City-air bed: distant low hum plus a faint airy band.
    const bedAmp = this.gain(0);
    const humLP = this.filter('lowpass', 190, -3);
    brown.connect(humLP).connect(bedAmp);
    const airBP = this.filter('bandpass', 2600, 0.5);
    const airAmp = this.gain(0.25);
    pinkB.connect(airBP).connect(airAmp).connect(bedAmp);
    bedAmp.connect(bus);
    this.bedLevel = new SmoothParam(bedAmp.gain, 0, 2e-5);
  }

  /**
   * Per-frame update. `live` is false while paused or hidden: the whole loop bus
   * then fades out (time constant 30 ms → about -40 dB after 0.15 s).
   */
  update(now: number, dt: number, f: AudioFrame, live: boolean): void {
    if (!live) {
      this.mute(now);
      this.pending = 0;
      return;
    }
    this.bus.set(1, now, 0.05);
    this.clock += dt;
    this.airTime = f.grounded ? 0 : this.airTime + dt;
    // Automation is refreshed at most ~90 times per second; extra frames on
    // high-refresh displays would only add redundant events.
    this.pending += dt;
    if (this.pending < 1 / 90) return;
    this.pending = 0;

    const c = this.clock;
    const speed = clamp(finite(f.speed), 0, 80);
    const vy = clamp(finite(f.verticalSpeed), -120, 120);
    this.speed = speed;

    // Wind follows the full airspeed, so a fast fall is loud even with no run-up.
    const air = Math.sqrt(speed * speed + vy * vy);
    const w = clamp01((air - WIND.start) / (WIND.full - WIND.start));
    // Slow gusts: three incommensurate sines never audibly repeat.
    const gust = 1 + 0.12 * Math.sin(c * 0.71) + 0.07 * Math.sin(c * 1.93 + 1.3) + 0.05 * Math.sin(c * 3.37 + 0.4);
    this.windLevel.set(MIX.wind * Math.pow(w, WIND.curve) * gust, now, 0.12);
    const cutoff = WIND.dullHz * Math.pow(WIND.brightHz / WIND.dullHz, Math.pow(w, 0.6));
    this.windTone.set(cutoff * (0.94 + 0.06 * gust), now, 0.15);
    this.whistleLevel.set(MIX.whistle * w * w * gust, now, 0.2);
    this.whistlePitch.set(480 + 820 * w + 70 * Math.sin(c * 0.53), now, 0.25);
    const fall = clamp01((-vy - 8) / 24);
    const rush = clamp01((air - 14) / 18) * 0.35;
    this.rumbleLevel.set(MIX.rumble * Math.max(fall * fall, rush), now, 0.1);

    // Slide scrape: follows frame.sliding; brief airborne frames are bridged.
    const sliding = f.sliding && this.airTime < 0.12;
    this.slideLevel.set(sliding ? this.slideTarget() : 0, now, sliding ? 0.025 : 0.06);
    this.slideTone.set(650 + 1100 * clamp01((speed - 1.5) / 10.5), now, 0.08);

    // Wall-run airflow.
    const wallTarget = f.wallRunning ? MIX.wallAir * clamp(speed / 9, 0.4, 1.3) : 0;
    this.wallLevel.set(wallTarget, now, f.wallRunning ? 0.06 : 0.15);

    // Zipline trolley: pitches and level follow the ride speed; it leaves quickly on release.
    if (f.ziplining) {
      this.zipTrack(now, !this.zipOn);
      this.zipOn = true;
      this.zipLevel.set(this.zipTarget(), now, 0.06);
    } else {
      this.zipOn = false;
      this.zipLevel.set(0, now, 0.03);
    }

    // City-air bed, slowly breathing and ducked under strong wind.
    this.bedLevel.set(MIX.ambience * (0.85 + 0.15 * Math.sin(c * 0.11)) * (1 - 0.6 * w), now, 0.6);
  }

  /** slideStart(): bring the scrape loop in immediately instead of on the next frame. */
  kickSlide(now: number): void {
    this.slideLevel.set(this.slideTarget(), now, 0.015);
  }

  /** ziplineStart(): the trolley comes in now (≈ 0.15 s fade), pitched for the current speed. */
  kickZip(now: number): void {
    if (!this.zipOn) this.zipTrack(now, true);
    this.zipOn = true;
    this.zipLevel.set(this.zipTarget(), now, 0.05);
  }

  /** ziplineEnd(): the trolley leaves at once (≈ -40 dB after 0.12 s). */
  releaseZip(now: number): void {
    this.zipOn = false;
    this.zipLevel.set(0, now, 0.025);
  }

  /**
   * Fade everything out at once (pause, or tab hidden where update() stops being
   * called). Every layer is parked at zero too, so on resume each one rises from
   * silence instead of briefly replaying a stale level (e.g. a slide scrape).
   */
  mute(now: number): void {
    this.bus.set(0, now, 0.03);
    this.windLevel.set(0, now, 0.03);
    this.whistleLevel.set(0, now, 0.03);
    this.rumbleLevel.set(0, now, 0.03);
    this.slideLevel.set(0, now, 0.03);
    this.wallLevel.set(0, now, 0.03);
    this.zipLevel.set(0, now, 0.03);
    this.bedLevel.set(0, now, 0.03);
  }

  dispose(): void {
    for (const src of this.sources) {
      try {
        src.stop();
      } catch {
        /* already stopped */
      }
    }
    for (const node of this.nodes) node.disconnect();
  }

  /** Scrape level: about -8 dB at 5 m/s relative to a full-speed (12 m/s) slide. */
  private slideTarget(): number {
    const s = clamp01((this.speed - 1.5) / 10.5);
    return MIX.slide * (0.2 + 0.8 * Math.pow(s, 1.2));
  }

  /** Trolley level: about -8 dB at the grab (9 m/s) relative to top speed (17 m/s). */
  private zipTarget(): number {
    return MIX.zipline * Math.pow(clamp(this.speed / ZIP.fast, 0.3, 1.2), ZIP.exponent);
  }

  /** Pitches, tone and whine level of the trolley for the current speed (snap: no glide). */
  private zipTrack(now: number, snap: boolean): void {
    const v = clamp(this.speed, 4, 24);
    const s = clamp01((v - 8) / 9);
    this.zipParam(this.zipBuzzPitch, v * ZIP.buzzPerMs, now, snap);
    this.zipParam(this.zipWhinePitch, v * ZIP.whinePerMs, now, snap);
    this.zipParam(this.zipWheelRate, v * ZIP.wheelPerMs, now, snap);
    this.zipParam(this.zipBuzzTone, 900 + 1000 * s, now, snap);
    this.zipParam(this.zipHissTone, 1400 + 1000 * s, now, snap);
    this.zipParam(this.zipWhineLevel, ZIP.whine * (0.6 + 0.4 * s), now, snap);
  }

  private zipParam(p: SmoothParam, value: number, now: number, snap: boolean): void {
    if (snap) p.snap(value, now);
    else p.set(value, now, 0.05);
  }

  private gain(value: number): GainNode {
    const g = this.ctx.createGain();
    g.gain.value = value;
    this.nodes.push(g);
    return g;
  }

  private filter(type: BiquadFilterType, freq: number, q: number): BiquadFilterNode {
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    this.nodes.push(f);
    return f;
  }

  private source(buf: AudioBuffer, offsetFraction: number, rate: number): AudioBufferSourceNode {
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    src.playbackRate.value = rate;
    src.start(0, buf.duration * offsetFraction);
    this.sources.push(src);
    this.nodes.push(src);
    return src;
  }

  /** Free-running oscillator with a built-in shape; a custom `wave`, when given, replaces it. */
  private osc(type: OscillatorType, freq: number, wave?: PeriodicWave): OscillatorNode {
    const o = this.ctx.createOscillator();
    if (wave) o.setPeriodicWave(wave);
    else o.type = type;
    o.frequency.value = freq;
    o.start();
    this.sources.push(o);
    this.nodes.push(o);
    return o;
  }

  /** Sine LFO added onto an AudioParam (the param's own value is the centre). */
  private lfo(freq: number, depth: number, target: AudioParam): void {
    const osc = this.ctx.createOscillator();
    osc.frequency.value = freq;
    const amount = this.gain(depth);
    osc.connect(amount).connect(target);
    osc.start();
    this.sources.push(osc);
    this.nodes.push(osc);
  }
}

/** Ping-pong echo: repeats alternate left / right and get darker. Returns the send input. */
function buildEcho(ctx: BaseAudioContext, out: AudioNode, nodes: AudioNode[]): GainNode {
  const input = ctx.createGain();
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 300;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 4200;
  const left = ctx.createDelay(1);
  left.delayTime.value = ECHO.time;
  const right = ctx.createDelay(1);
  right.delayTime.value = ECHO.time;
  const toRight = ctx.createGain();
  toRight.gain.value = ECHO.feedback;
  const damp = ctx.createBiquadFilter();
  damp.type = 'lowpass';
  damp.frequency.value = 2600;
  const toLeft = ctx.createGain();
  toLeft.gain.value = ECHO.feedback;
  const merger = ctx.createChannelMerger(2);
  const wet = ctx.createGain();
  wet.gain.value = ECHO.wet;

  input.connect(hp).connect(lp).connect(left);
  left.connect(toRight).connect(right);
  right.connect(damp).connect(toLeft).connect(left); // feedback loop (gain < 1, always stable)
  left.connect(merger, 0, 0);
  right.connect(merger, 0, 1);
  merger.connect(wet).connect(out);
  nodes.push(input, hp, lp, left, right, toRight, damp, toLeft, merger, wet);
  return input;
}

/** Everything that exists once the audio graph has been built. */
interface Graph {
  ctx: BaseAudioContext;
  /** The real-time context, if any: its state gates one-shots. */
  realtime: AudioContext | null;
  bank: NoiseBank;
  master: GainNode;
  sfx: GainNode;
  ui: GainNode;
  echoIn: GainNode;
  loops: Loops;
  hasPanner: boolean;
  /** Persistent nodes (master chain, buses, echo) for dispose(). */
  nodes: AudioNode[];
}

// ---------------------------------------------------------------------------
// AudioManager
// ---------------------------------------------------------------------------

export class AudioManager {
  private readonly options: AudioManagerOptions;
  private readonly rng: () => number;
  private readonly voices: Voice[] = [];
  private readonly lastPlayed: Record<SoundName, number>;
  private graph: Graph | null = null;
  /** The AudioContext we created ourselves (closed by dispose()). */
  private ownContext: AudioContext | null = null;
  /** No audio support, a failed build, or disposed: everything is a no-op. */
  private disabled = false;
  private volume = DEFAULT_VOLUME;
  private hidden = false;
  private gestureListening = false;
  /** +1 / -1: footsteps alternate slightly left / right. */
  private stepSide = 1;
  private lastSweep = 0;
  private lastResumeAttempt = -Infinity;

  constructor(options: AudioManagerOptions = {}) {
    this.options = options;
    this.rng = mulberry32(options.seed ?? Math.floor(Math.random() * 4294967296));
    const last = {} as Record<SoundName, number>;
    for (const name of Object.keys(MIN_INTERVAL) as SoundName[]) last[name] = -Infinity;
    this.lastPlayed = last;
    if (!options.context && options.autoUnlock !== false && typeof window !== 'undefined') {
      window.addEventListener('pointerdown', this.onGesture, true);
      window.addEventListener('keydown', this.onGesture, true);
      this.gestureListening = true;
    }
  }

  /** Create or resume the AudioContext. Called from a user gesture (button click). Safe to call repeatedly. */
  unlock(): void {
    if (this.disabled) return;
    this.stopGestureListening();
    let g = this.graph;
    if (!g) {
      const ctx = this.options.context ?? this.createContext();
      if (!ctx) {
        this.disabled = true;
        return;
      }
      try {
        g = this.graph = this.build(ctx);
      } catch {
        // A broken audio stack must never take the game down: stay silent.
        this.disabled = true;
        this.closeOwnContext();
        return;
      }
    }
    const rt = g.realtime;
    if (rt && rt.state !== 'running' && rt.state !== 'closed') rt.resume().catch(() => {});
  }

  /** Master volume 0 – 1 (applied smoothly, with a perceptual taper). */
  setVolume(volume: number): void {
    this.volume = clamp01(finite(volume, this.volume));
    const g = this.graph;
    if (g) g.master.gain.setTargetAtTime(this.masterGain(), g.ctx.currentTime, 0.05);
  }

  /** Called once per rendered frame. dt in seconds. Drives wind, slide scrape, wall air, zipline trolley and the city bed. */
  update(dt: number, frame: AudioFrame): void {
    const g = this.graph;
    if (!g) return;
    const now = g.ctx.currentTime;
    const step = clamp(finite(dt), 0, 0.1);
    g.loops.update(now, step, frame, !frame.paused && !this.hidden);

    // Safety net: release voices whose 'ended' event never arrived.
    if (now - this.lastSweep > 1) {
      this.lastSweep = now;
      for (let i = this.voices.length - 1; i >= 0; i--) {
        const v = this.voices[i];
        if (now > v.endTime + 0.5) this.release(v);
      }
    }

    // The browser may suspend the context (device change, OS interruption):
    // retry resume() now and then once the page has had a user gesture.
    const rt = g.realtime;
    if (rt && rt.state !== 'running' && rt.state !== 'closed' && performance.now() - this.lastResumeAttempt > 2000) {
      this.lastResumeAttempt = performance.now();
      if (hasBeenActivated()) rt.resume().catch(() => {});
    }
  }

  /** One running footstep on the roof. speed in m/s scales loudness/brightness. */
  footstep(speed: number): void {
    this.stepSide = -this.stepSide;
    this.play('footstep', this.stepSide * (0.07 + 0.05 * this.rng()), (v) => {
      const { t, bank } = v;
      const s = clamp01((finite(speed) - 2) / 9); // 0 walk · ~0.47 run · ~0.9 sprint
      const lvl = MIX.footstep * (0.6 + 0.4 * s) * this.jitter(1.5);
      // Heel / forefoot thump: short sine with a fast downward glide (felt more than heard).
      this.tone(v, { t, type: 'sine', freq: this.vary(120, 0.08), to: 55, sweep: 0.05, level: lvl * 0.28, attack: 0.002, decay: 0.08 });
      // Body: low-passed brown noise, the weight of the step.
      this.noise(v, { buf: bank.brown, t, type: 'lowpass', freq: this.vary(480, 0.15), q: -3, level: lvl * 0.5, attack: 0.002, decay: 0.06 });
      // Sole scuff: band-passed white noise (soft attack, hiss rolled off), brighter with speed.
      this.noise(v, {
        buf: bank.white,
        t: t + 0.002,
        type: 'bandpass',
        freq: this.vary(900 + 1300 * s, 0.15),
        q: 0.85,
        lp: 4000 + 3000 * s,
        level: lvl * (2 + s),
        attack: 0.003,
        decay: this.vary(0.065, 0.15),
      });
      // Grit: sparse crackle through a high-pass, the gravelly rooftop texture.
      this.noise(v, {
        buf: bank.crackle,
        t: t + 0.003,
        type: 'highpass',
        freq: this.vary(2400, 0.2),
        q: -3,
        lp: 9000,
        level: lvl * (0.16 + 0.12 * s),
        attack: 0.002,
        decay: 0.07,
      });
    });
  }

  /** One footstep against a wall during a wall-run: lighter and slappier. */
  wallStep(): void {
    this.play('wallStep', (this.rng() - 0.5) * 0.2, (v) => {
      const { t, bank } = v;
      const lvl = MIX.wallStep * this.jitter(1.5);
      this.tone(v, { t, type: 'sine', freq: this.vary(175, 0.1), to: 100, sweep: 0.04, level: lvl * 0.4, attack: 0.001, decay: 0.06 });
      this.noise(v, { buf: bank.white, t, type: 'bandpass', freq: this.vary(2300, 0.15), q: 1.6, level: lvl * 1.6, attack: 0.001, decay: 0.045 });
      this.noise(v, { buf: bank.crackle, t: t + 0.002, type: 'highpass', freq: 3000, q: -3, level: lvl * 0.08, attack: 0.001, decay: 0.04 });
    });
  }

  /** Take-off: a firm push-off step plus a soft cloth / air whoosh. */
  jump(): void {
    this.play('jump', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.jump * this.jitter(1);
      this.tone(v, { t, type: 'sine', freq: this.vary(105, 0.06), to: 50, sweep: 0.07, level: lvl * 0.45, attack: 0.002, decay: 0.1 });
      this.noise(v, { buf: bank.white, t, type: 'bandpass', freq: this.vary(1300, 0.12), q: 0.9, level: lvl * 1.1, attack: 0.002, decay: 0.06 });
      this.noise(v, { buf: bank.crackle, t, type: 'highpass', freq: 2200, q: -3, level: lvl * 0.1, attack: 0.002, decay: 0.07 });
      this.whoosh(v, t + 0.015, lvl * 1.2, 0.32, this.vary(420, 0.1), this.vary(1500, 0.1), 1.1, 26);
    });
  }

  /** impact = downward speed at touchdown in m/s (≈2 small hop … 25 big drop). */
  land(impact: number): void {
    this.play('land', 0, (v) => {
      const { t, bank } = v;
      const i = clamp01((Math.abs(finite(impact)) - 2) / 18); // 0 hop … 1 big drop
      const heavy = i * i;
      const lvl = MIX.land * (0.8 + 0.85 * i) * this.jitter(1);
      // Both feet touch down a few milliseconds apart: a natural double impact
      // (and the two transients don't stack into one hard peak).
      const gap = 0.016 + 0.02 * this.rng();
      for (let foot = 0; foot < 2; foot++) {
        const tf = t + foot * gap;
        const fl = lvl * (foot === 0 ? 1 : 0.65);
        this.tone(v, {
          t: tf,
          type: 'sine',
          freq: this.vary(110 - 30 * i, 0.06),
          to: 45 - 8 * i,
          sweep: 0.05 + 0.08 * i,
          level: fl * 0.25,
          attack: 0.002,
          decay: 0.1 + 0.2 * i,
        });
        this.noise(v, {
          buf: bank.white,
          t: tf,
          type: 'bandpass',
          freq: this.vary(1200 - 350 * i, 0.12),
          q: 0.8,
          lp: 5500,
          level: fl * 1.6,
          attack: 0.002,
          decay: 0.06 + 0.08 * i,
        });
      }
      // Body weight: a mid/low noise thud (audible on small speakers too), longer for heavy drops.
      this.noise(v, { buf: bank.brown, t, type: 'lowpass', freq: 700 - 250 * i, q: -3, level: lvl * (0.5 + 0.35 * i), attack: 0.006, decay: 0.1 + 0.3 * i });
      // Gravel crunch that grows with the impact.
      this.noise(v, {
        buf: bank.crackle,
        t: t + 0.004,
        type: 'highpass',
        freq: this.vary(1800, 0.15),
        q: -3,
        lp: 9000,
        level: lvl * (0.1 + 0.4 * heavy),
        attack: 0.002,
        decay: 0.07 + 0.4 * i,
      });
      if (i > 0.4) {
        // Big drop: short sub boom plus clothes and gear settling.
        const big = (i - 0.4) / 0.6;
        this.tone(v, { t, type: 'sine', freq: 62, to: 36, sweep: 0.25, level: lvl * 0.25 * big, attack: 0.004, decay: 0.35 });
        this.noise(v, { buf: bank.pink, t: t + 0.03, type: 'bandpass', freq: 2200, q: 0.7, level: lvl * 0.3 * heavy, attack: 0.02, decay: 0.3 });
      }
    });
  }

  /** Start of a slide: body contact plus a bright friction burst that settles into the scrape loop. */
  slideStart(): void {
    const started = this.play('slideStart', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.slideStart * this.jitter(1);
      this.tone(v, { t, type: 'sine', freq: 90, to: 48, sweep: 0.08, level: lvl * 0.4, attack: 0.002, decay: 0.14 });
      this.noise(v, { buf: bank.brown, t, type: 'lowpass', freq: 400, q: -3, level: lvl * 0.35, attack: 0.003, decay: 0.15 });
      this.noise(v, { buf: bank.white, t, type: 'bandpass', freq: 2600, to: 1200, sweep: 0.3, q: 0.8, level: lvl * 1.0, attack: 0.006, decay: 0.35 });
      this.noise(v, { buf: bank.crackle, t, type: 'highpass', freq: 1800, q: -3, level: lvl * 0.25, attack: 0.004, decay: 0.35 });
    });
    const g = this.graph;
    if (started && g) g.loops.kickSlide(g.ctx.currentTime);
  }

  /** Vault: quick hand slap on the obstacle plus a whoosh over it. */
  vault(): void {
    this.play('vault', 0, (v) => {
      const lvl = MIX.vault * this.jitter(1);
      this.slap(v, v.t, lvl, -0.12);
      this.whoosh(v, v.t + 0.03, lvl * 1.2, 0.3, this.vary(520, 0.1), this.vary(1800, 0.1), 1.0, 22);
    });
  }

  /** Ledge mantle: two hands grab, a short scrape as the body is pulled up, a knee lands. */
  mantle(): void {
    this.play('mantle', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.mantle * this.jitter(1);
      this.slap(v, t, lvl * 0.9, -0.28);
      this.slap(v, t + this.vary(0.03, 0.3), lvl * 0.8, 0.28);
      this.noise(v, { buf: bank.white, t: t + 0.07, type: 'bandpass', freq: 1400, to: 900, sweep: 0.3, q: 0.7, level: lvl * 0.8, attack: 0.05, hold: 0.1, decay: 0.2 });
      this.noise(v, { buf: bank.crackle, t: t + 0.07, type: 'highpass', freq: 2000, q: -3, level: lvl * 0.15, attack: 0.04, hold: 0.08, decay: 0.2 });
      this.tone(v, { t: t + 0.32, type: 'sine', freq: 100, to: 55, sweep: 0.06, level: lvl * 0.35, attack: 0.002, decay: 0.1 });
      this.noise(v, { buf: bank.brown, t: t + 0.32, type: 'lowpass', freq: 450, q: -3, level: lvl * 0.3, attack: 0.002, decay: 0.08 });
    });
  }

  /** Wall-run start: the shoe catches the wall (scuff with grit) plus a short whoosh. */
  wallRunStart(): void {
    this.play('wallRunStart', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.wallRunStart * this.jitter(1);
      this.noise(v, { buf: bank.white, t, type: 'bandpass', freq: this.vary(1800, 0.12), q: 1.0, level: lvl * 1.2, attack: 0.003, decay: 0.12 });
      this.noise(v, { buf: bank.crackle, t, type: 'highpass', freq: 2500, q: -3, level: lvl * 0.15, attack: 0.003, decay: 0.1 });
      this.tone(v, { t, type: 'sine', freq: 150, to: 90, sweep: 0.04, level: lvl * 0.3, attack: 0.002, decay: 0.06 });
      this.whoosh(v, t, lvl * 1.0, 0.25, 700, 1600, 1.2, 0);
    });
  }

  /** Kick off the wall: a slappy push plus a strong whoosh. */
  wallJump(): void {
    this.play('wallJump', 0, (v) => {
      const { t } = v;
      const lvl = MIX.wallJump * this.jitter(1);
      this.slap(v, t, lvl * 0.9, 0);
      this.tone(v, { t, type: 'sine', freq: 130, to: 70, sweep: 0.06, level: lvl * 0.45, attack: 0.002, decay: 0.1 });
      this.whoosh(v, t + 0.02, lvl * 1.3, 0.36, this.vary(380, 0.1), this.vary(1900, 0.1), 1.0, 24);
    });
  }

  /** Pleasant three-note rising chime with a soft ping-pong echo tail. */
  checkpoint(): void {
    this.play('checkpoint', 0, (v) => {
      const lvl = MIX.checkpoint;
      this.echoSend(v, 0.5);
      for (let n = 0; n < CHECKPOINT_NOTES.length; n++) {
        this.bell(v, v.t + n * 0.085, CHECKPOINT_NOTES[n], lvl * (1 - n * 0.12), 1.4 + n * 0.2, (n - 1) * 0.25, v.out);
      }
    });
  }

  /**
   * Level complete: soft sub swell, a detuned pad chord opening up and a bright rising
   * arpeggio. About 1.5 s to -40 dB including the echo tail (the pad blooms at 0.3 s,
   * holds briefly and releases by 1.5 s).
   */
  finish(): void {
    this.play('finish', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.finish;
      this.echoSend(v, 0.25);
      this.tone(v, { t, type: 'sine', freq: 75, to: 40, sweep: 0.45, level: lvl * 0.9, attack: 0.01, decay: 0.75 });
      this.pad(v, t, FINISH_PAD, lvl * 0.16, 0.3, 0.35, 0.85);
      for (let n = 0; n < FINISH_ARPEGGIO.length; n++) {
        this.bell(v, t + 0.06 + n * 0.065, FINISH_ARPEGGIO[n], lvl * 0.6 * (1 - n * 0.06), 1.05, -0.3 + n * 0.12, v.out);
      }
      // Airy shimmer swelling with the chord.
      this.noise(v, { buf: bank.pink, t, type: 'highpass', freq: 5000, q: -3, level: lvl * 0.1, attack: 0.3, decay: 0.6 });
    });
  }

  /** Respawn: a soft reversed whoosh that swells and cuts off, then a tiny arrival thump. */
  respawn(): void {
    this.play('respawn', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.respawn;
      this.noise(v, { buf: bank.pink, t, type: 'bandpass', freq: 300, to: 2400, sweep: 0.36, q: 0.9, level: lvl * 1.2, attack: 0.34, decay: 0.04, reverse: true });
      this.tone(v, { t, type: 'sine', freq: 160, to: 330, sweep: 0.36, level: lvl * 0.12, attack: 0.34, decay: 0.04, reverse: true });
      this.tone(v, { t: t + 0.37, type: 'sine', freq: 80, to: 50, sweep: 0.08, level: lvl * 0.25, attack: 0.003, decay: 0.12 });
    });
  }

  /** Tiny, quiet UI click. */
  uiClick(): void {
    this.play('uiClick', 0, (v) => {
      const lvl = MIX.uiClick;
      this.tone(v, { t: v.t, type: 'sine', freq: 1650, to: 1250, sweep: 0.025, level: lvl, attack: 0.001, decay: 0.045 });
      this.noise(v, { buf: v.bank.white, t: v.t, type: 'highpass', freq: 3500, q: -3, level: lvl * 0.35, attack: 0.0005, decay: 0.012 });
    });
  }

  /**
   * Hands latch onto a zipline cable: two metallic clacks (one per hand), the body's weight
   * drops onto the cable and it thrums, then a steel "shing" sweeps up into the rolling
   * trolley loop, which starts right away (update() then follows frame.ziplining).
   */
  ziplineStart(): void {
    this.play('ziplineStart', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.ziplineStart * this.jitter(1);
      for (let hand = 0; hand < 2; hand++) {
        const th = t + hand * this.vary(0.035, 0.25);
        const hl = lvl * (hand === 0 ? 1 : 0.7);
        const pan = hand === 0 ? -0.15 : 0.15;
        // Grip on steel: a bright click, a struck-steel ring and a short knock.
        this.noise(v, { buf: bank.white, t: th, type: 'bandpass', freq: this.vary(3400, 0.1), q: 1.5, lp: 8000, level: hl * 1.1, attack: 0.0005, decay: 0.025, pan });
        this.metal(v, th, this.vary(hand === 0 ? 1250 : 1620, 0.05), hl * 0.3, 0.22, 2.2, pan);
        this.tone(v, { t: th, type: 'sine', freq: this.vary(260, 0.08), to: 140, sweep: 0.03, level: hl * 0.3, attack: 0.001, decay: 0.06, pan });
      }
      // The body's weight drops onto the cable, which thrums as the tension builds.
      this.tone(v, { t: t + 0.012, type: 'sine', freq: 110, to: 55, sweep: 0.09, level: lvl * 0.3, attack: 0.003, decay: 0.16 });
      this.noise(v, { buf: bank.brown, t: t + 0.012, type: 'lowpass', freq: 380, q: -3, level: lvl * 0.28, attack: 0.004, decay: 0.12 });
      this.thrum(v, t + 0.02, 62, 68, lvl * 0.12, 0.5);
      // Steel "shing" of the trolley, then the ride sweeping up into the rolling loop.
      this.noise(v, { buf: bank.white, t: t + 0.03, type: 'bandpass', freq: 2300, q: 9, level: lvl * 0.9, attack: 0.008, decay: 0.28 });
      this.noise(v, { buf: bank.white, t: t + 0.03, type: 'bandpass', freq: 3500, q: 11, level: lvl * 0.6, attack: 0.008, decay: 0.22 });
      this.noise(v, { buf: bank.pink, t: t + 0.06, type: 'bandpass', freq: 900, to: 2400, sweep: 0.45, q: 1.2, level: lvl * 0.5, attack: 0.15, decay: 0.35 });
    });
    const g = this.graph;
    if (g) g.loops.kickZip(g.ctx.currentTime);
  }

  /**
   * Letting go of the zipline: the trolley loop stops at once, a light clink as the hands
   * come off and the unloaded cable springs back. jumped = released with Space (the game
   * also plays jump()); otherwise the trolley ran into the end stop first: a heavier clunk.
   */
  ziplineEnd(jumped: boolean): void {
    const g = this.graph;
    if (g) g.loops.releaseZip(g.ctx.currentTime);
    this.play('ziplineEnd', 0, (v) => {
      const { t, bank } = v;
      const lvl = MIX.ziplineEnd * this.jitter(1);
      let tr = t;
      if (!jumped) {
        // End stop: a dull struck-steel clunk with the knock of the body's weight.
        this.metal(v, t, this.vary(520, 0.05), lvl * 0.3, 0.3, 2.6, 0, 0.06);
        this.noise(v, { buf: bank.white, t, type: 'bandpass', freq: this.vary(1900, 0.1), q: 1.2, lp: 7000, level: lvl * 1.0, attack: 0.0005, decay: 0.035 });
        this.tone(v, { t, type: 'sine', freq: 150, to: 60, sweep: 0.08, level: lvl * 0.4, attack: 0.002, decay: 0.12 });
        this.noise(v, { buf: bank.brown, t, type: 'lowpass', freq: 520, q: -3, level: lvl * 0.35, attack: 0.003, decay: 0.1 });
        tr = t + this.vary(0.06, 0.2);
      }
      this.metal(v, tr, this.vary(1450, 0.05), lvl * 0.28, 0.13, 1.6, 0.1);
      this.noise(v, { buf: bank.white, t: tr, type: 'bandpass', freq: this.vary(4000, 0.1), q: 1.5, lp: 9000, level: lvl * 0.7, attack: 0.0005, decay: 0.014 });
      this.thrum(v, tr + 0.01, 74, 64, lvl * 0.12, 0.45);
    });
  }

  /** Even tinier, quieter UI hover tick. */
  uiHover(): void {
    this.play('uiHover', 0, (v) => {
      this.tone(v, { t: v.t, type: 'triangle', freq: 2350, level: MIX.uiHover, attack: 0.001, decay: 0.03 });
    });
  }

  /**
   * Stops every sound, disconnects all nodes and closes the AudioContext created by
   * unlock(). The manager is a silent no-op afterwards.
   */
  dispose(): void {
    this.disabled = true;
    this.stopGestureListening();
    if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', this.onVisibility);
    const g = this.graph;
    this.graph = null;
    if (!g) return;
    const now = g.ctx.currentTime;
    while (this.voices.length > 0) {
      const v = this.voices[this.voices.length - 1];
      v.kill(now);
      this.release(v);
    }
    g.loops.dispose();
    for (const node of g.nodes) node.disconnect();
    this.closeOwnContext();
  }

  // -------------------------------------------------------------------------
  // Graph construction & lifecycle
  // -------------------------------------------------------------------------

  private createContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      this.ownContext = new Ctor({ latencyHint: 'interactive' });
      return this.ownContext;
    } catch {
      return null;
    }
  }

  private closeOwnContext(): void {
    const ctx = this.ownContext;
    this.ownContext = null;
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
  }

  private build(ctx: BaseAudioContext): Graph {
    const nodes: AudioNode[] = [];
    const bank = new NoiseBank(ctx);

    const master = ctx.createGain();
    master.gain.value = this.masterGain();
    // Glue / level control: at the default volume the mix keeps normal sounds below the
    // threshold, so this only rides big landings and fast-fall wind (and, near full
    // volume, sprint steps and chimes too). It smooths its gain over a few milliseconds,
    // so 1-2-sample grit clicks pass; those are handled by gain staging plus the clipper
    // below. Note: the node adds a fixed make-up gain (≈ +3.8 dB here); the MIX levels
    // already include it.
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 6;
    compressor.ratio.value = 6;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;
    // Final safety stage: transparent below 0.85 (-1.4 dBFS), saturates smoothly to at most ±0.97.
    const clipper = ctx.createWaveShaper();
    clipper.curve = softClipCurve();
    clipper.oversample = 'none';
    master.connect(compressor).connect(clipper).connect(ctx.destination);

    const sfx = ctx.createGain();
    sfx.connect(master);
    const ui = ctx.createGain();
    ui.connect(master);
    nodes.push(master, compressor, clipper, sfx, ui);
    const echoIn = buildEcho(ctx, master, nodes);
    const loops = new Loops(ctx, bank, master);

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', this.onVisibility);
      this.hidden = document.visibilityState === 'hidden';
    }
    const realtime =
      this.ownContext ?? (typeof AudioContext !== 'undefined' && ctx instanceof AudioContext ? ctx : null);
    return {
      ctx,
      realtime,
      bank,
      master,
      sfx,
      ui,
      echoIn,
      loops,
      hasPanner: typeof ctx.createStereoPanner === 'function',
      nodes,
    };
  }

  private masterGain(): number {
    return Math.pow(this.volume, VOLUME_EXPONENT) * OUTPUT_GAIN;
  }

  /** Tab hidden: requestAnimationFrame (and so update()) stops, so silence the loops here. */
  private readonly onVisibility = (): void => {
    this.hidden = document.visibilityState === 'hidden';
    const g = this.graph;
    if (this.hidden && g) g.loops.mute(g.ctx.currentTime);
  };

  /** First pointer / key press anywhere: unlock early so menu UI sounds work. */
  private readonly onGesture = (): void => {
    if (typeof navigator !== 'undefined' && navigator.userActivation && !navigator.userActivation.isActive) return;
    this.unlock();
  };

  private stopGestureListening(): void {
    if (!this.gestureListening) return;
    this.gestureListening = false;
    window.removeEventListener('pointerdown', this.onGesture, true);
    window.removeEventListener('keydown', this.onGesture, true);
  }

  // -------------------------------------------------------------------------
  // Voice management
  // -------------------------------------------------------------------------

  /**
   * Creates a voice for `name`, or returns null when audio is unavailable, muted,
   * suspended (sounds would otherwise pile up and fire at once on resume) or the
   * sound was triggered again too quickly.
   */
  private begin(name: SoundName, pan = 0): Voice | null {
    const g = this.graph;
    if (!g || this.volume <= 0) return null;
    if (g.realtime && g.realtime.state !== 'running') return null;
    const now = g.ctx.currentTime;
    if (now - this.lastPlayed[name] < MIN_INTERVAL[name]) return null;
    this.lastPlayed[name] = now;
    this.makeRoom(now);
    const priority = priorityOf(name);
    const v = new Voice(g.ctx, g.bank, now + LOOKAHEAD, priority);
    const bus = priority === PRIO_UI ? g.ui : g.sfx;
    if (pan !== 0 && g.hasPanner) {
      const panner = g.ctx.createStereoPanner();
      panner.pan.value = clamp(pan, -1, 1);
      v.out.connect(panner).connect(bus);
      v.track(panner);
    } else {
      v.out.connect(bus);
    }
    this.voices.push(v);
    return v;
  }

  /**
   * Builds one sound: starts a voice, lets `build` schedule its layers and arms the
   * clean-up. An unexpected Web Audio error only drops this one sound; it never
   * reaches the game loop. Returns true when the sound was started.
   */
  private play(name: SoundName, pan: number, build: (v: Voice) => void): boolean {
    const v = this.begin(name, pan);
    if (!v) return false;
    try {
      build(v);
    } catch {
      this.release(v);
      return false;
    }
    if (!v.whenDone(() => this.release(v))) this.release(v);
    return true;
  }

  private release(v: Voice): void {
    if (v.released) return;
    v.released = true;
    v.disconnectAll();
    const i = this.voices.indexOf(v);
    if (i >= 0) this.voices.splice(i, 1);
  }

  /** Polyphony cap: fades out the least important (then oldest) voice. */
  private makeRoom(now: number): void {
    let live = 0;
    let victim: Voice | null = null;
    for (let i = 0; i < this.voices.length; i++) {
      const v = this.voices[i];
      if (v.dying) continue;
      live++;
      if (!victim || v.priority < victim.priority || (v.priority === victim.priority && v.t < victim.t)) victim = v;
    }
    if (live >= MAX_VOICES && victim) victim.kill(now);
  }

  // -------------------------------------------------------------------------
  // Synthesis primitives
  // -------------------------------------------------------------------------

  /** Random gain within ±db decibels. */
  private jitter(db: number): number {
    return Math.pow(10, ((this.rng() * 2 - 1) * db) / 20);
  }

  /** `value` randomised by ±amount (relative). */
  private vary(value: number, amount: number): number {
    return value * (1 + (this.rng() * 2 - 1) * amount);
  }

  /** Optional per-layer stereo panner in front of `dest` (default: the voice output). */
  private route(v: Voice, pan: number | undefined, dest: AudioNode | undefined): AudioNode {
    const target = dest ?? v.out;
    if (!pan || !this.graph?.hasPanner) return target;
    const panner = v.ctx.createStereoPanner();
    panner.pan.value = clamp(pan, -1, 1);
    panner.connect(target);
    v.track(panner);
    return panner;
  }

  /** Filtered noise burst with its own envelope (random read position every time). */
  private noise(v: Voice, h: NoiseHit): number {
    const ctx = v.ctx;
    const src = ctx.createBufferSource();
    src.buffer = h.buf;
    src.loop = true;
    if (h.rate) src.playbackRate.value = h.rate;
    const filter = ctx.createBiquadFilter();
    filter.type = h.type;
    filter.Q.value = h.q ?? 1;
    filter.frequency.setValueAtTime(h.freq, h.t);
    const hold = h.hold ?? 0;
    if (h.to !== undefined) filter.frequency.exponentialRampToValueAtTime(h.to, h.t + (h.sweep ?? h.attack + hold + h.decay));
    const amp = ctx.createGain();
    const end = envelope(amp.gain, h.t, h.level, h.attack, hold, h.decay, h.reverse);
    src.connect(filter);
    let tail: AudioNode = filter;
    if (h.hp) tail = this.chainFilter(v, tail, 'highpass', h.hp);
    if (h.lp) tail = this.chainFilter(v, tail, 'lowpass', h.lp);
    tail.connect(amp).connect(this.route(v, h.pan, h.dest));
    src.start(h.t, this.rng() * h.buf.duration * 0.98);
    v.track(filter);
    v.track(amp);
    v.stopAt(src, end + 0.02);
    return end;
  }

  /** Appends a non-resonant 12 dB/oct filter to a voice chain and returns it. */
  private chainFilter(v: Voice, input: AudioNode, type: 'highpass' | 'lowpass', freq: number): BiquadFilterNode {
    const f = v.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = -3; // dB: ≈ Butterworth, no resonance bump
    input.connect(f);
    v.track(f);
    return f;
  }

  /** Oscillator with optional exponential pitch glide and its own envelope. */
  private tone(v: Voice, h: ToneHit): number {
    const ctx = v.ctx;
    const osc = ctx.createOscillator();
    osc.type = h.type;
    osc.frequency.setValueAtTime(h.freq, h.t);
    const hold = h.hold ?? 0;
    if (h.to !== undefined) osc.frequency.exponentialRampToValueAtTime(h.to, h.t + (h.sweep ?? h.attack + hold + h.decay));
    const amp = ctx.createGain();
    const end = envelope(amp.gain, h.t, h.level, h.attack, hold, h.decay, h.reverse);
    osc.connect(amp).connect(this.route(v, h.pan, h.dest));
    osc.start(h.t);
    v.track(amp);
    v.stopAt(osc, end + 0.02);
    return end;
  }

  /** Air / cloth whoosh: pink noise through a band-pass sweeping `from` → `to` Hz, optional cloth flutter (Hz). */
  private whoosh(v: Voice, t: number, level: number, dur: number, from: number, to: number, q: number, flutterHz: number): void {
    let dest: AudioNode = v.out;
    if (flutterHz > 0) {
      // Fabric flutter: a fast, shallow tremolo on the whoosh.
      const ctx = v.ctx;
      const trem = ctx.createGain();
      trem.gain.value = 0.75;
      const osc = ctx.createOscillator();
      osc.frequency.value = this.vary(flutterHz, 0.15);
      const depth = ctx.createGain();
      depth.gain.value = 0.25;
      osc.connect(depth).connect(trem.gain);
      trem.connect(v.out);
      osc.start(t);
      v.track(trem);
      v.track(depth);
      v.stopAt(osc, t + dur * 1.3 + 0.05);
      dest = trem;
    }
    this.noise(v, { buf: v.bank.pink, t, type: 'bandpass', freq: from, to, sweep: dur, q, level, attack: dur * 0.3, decay: dur, dest });
  }

  /** Hand (or shoe) slap: tight bright noise crack plus a short hollow "thock". */
  private slap(v: Voice, t: number, level: number, pan: number): void {
    const { bank } = v;
    this.noise(v, { buf: bank.white, t, type: 'bandpass', freq: this.vary(2100, 0.15), q: 1.4, level: level * 1.6, attack: 0.0008, decay: 0.05, pan });
    this.tone(v, { t, type: 'sine', freq: this.vary(240, 0.1), to: 150, sweep: 0.03, level: level * 0.3, attack: 0.001, decay: 0.05, pan });
    this.noise(v, { buf: bank.crackle, t, type: 'highpass', freq: 3000, q: -3, level: level * 0.08, attack: 0.001, decay: 0.04, pan });
  }

  /**
   * Soft FM chime: sine carrier with a 3:1 modulator whose index decays quickly,
   * i.e. a bright mallet strike (partials 1, 2, 4, 5, 7) melting into a pure tone.
   * The 3:1 ratio never folds a sideband onto 0 Hz, so there is no DC thump.
   */
  private bell(v: Voice, t: number, freq: number, level: number, decay: number, pan: number, dest: AudioNode): void {
    const ctx = v.ctx;
    const carrier = ctx.createOscillator();
    carrier.frequency.value = freq;
    const mod = ctx.createOscillator();
    mod.frequency.value = freq * 3;
    const index = ctx.createGain();
    // Peak deviation = index × modulator frequency; gentler strike on high notes.
    const strike = 0.9 * clamp(800 / freq, 0.4, 1.2);
    index.gain.setValueAtTime(strike * freq * 3, t);
    index.gain.exponentialRampToValueAtTime(0.02 * freq * 3, t + 0.3);
    mod.connect(index).connect(carrier.frequency);
    const amp = ctx.createGain();
    const end = envelope(amp.gain, t, level, 0.003, 0, decay);
    carrier.connect(amp).connect(this.route(v, pan, dest));
    carrier.start(t);
    mod.start(t);
    v.track(index);
    v.track(amp);
    v.stopAt(carrier, end + 0.02);
    v.stopAt(mod, end + 0.02);
  }

  /**
   * Struck steel: FM with the inharmonic STEEL_RATIO gives a dense cluster of non-harmonic
   * partials (the clank) that thins out within `bright` seconds into a short metallic ring.
   * `index` is the peak modulation index; a sixth of it stays in the ring.
   */
  private metal(v: Voice, t: number, freq: number, level: number, decay: number, index: number, pan: number, bright = 0.04): void {
    const ctx = v.ctx;
    const carrier = ctx.createOscillator();
    carrier.frequency.value = freq;
    const mod = ctx.createOscillator();
    const fm = freq * STEEL_RATIO;
    mod.frequency.value = fm;
    const depth = ctx.createGain();
    depth.gain.setValueAtTime(index * fm, t);
    depth.gain.exponentialRampToValueAtTime((index / 6) * fm, t + bright);
    mod.connect(depth).connect(carrier.frequency);
    const amp = ctx.createGain();
    const end = envelope(amp.gain, t, level, 0.0008, 0, decay);
    carrier.connect(amp).connect(this.route(v, pan, undefined));
    carrier.start(t);
    mod.start(t);
    v.track(depth);
    v.track(amp);
    v.stopAt(carrier, end + 0.02);
    v.stopAt(mod, end + 0.02);
  }

  /** Taut steel cable taking or losing a load: a low saw "thrum" through a closing low-pass, its pitch gliding with the tension. */
  private thrum(v: Voice, t: number, freq: number, to: number, level: number, decay: number): void {
    const ctx = v.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + 0.2);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 2; // dB: a slight edge on the closing filter
    lp.frequency.setValueAtTime(1500, t);
    lp.frequency.exponentialRampToValueAtTime(170, t + decay * 0.6);
    const amp = ctx.createGain();
    const end = envelope(amp.gain, t, level, 0.004, 0, decay);
    osc.connect(lp).connect(amp).connect(v.out);
    osc.start(t);
    v.track(lp);
    v.track(amp);
    v.stopAt(osc, end + 0.02);
  }

  /** Detuned saw-pad chord through a low-pass that opens with the swell, then closes as it fades. */
  private pad(v: Voice, t: number, freqs: readonly number[], level: number, attack: number, hold: number, release: number): void {
    const ctx = v.ctx;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 3;
    lp.frequency.setValueAtTime(350, t);
    lp.frequency.exponentialRampToValueAtTime(3400, t + attack + 0.15);
    lp.frequency.exponentialRampToValueAtTime(700, t + attack + hold + release);
    const amp = ctx.createGain();
    amp.gain.setValueAtTime(0, t);
    amp.gain.linearRampToValueAtTime(level, t + attack);
    amp.gain.setValueAtTime(level, t + attack + hold);
    const end = t + attack + hold + release;
    amp.gain.exponentialRampToValueAtTime(level * 1e-4, end);
    lp.connect(amp).connect(v.out);
    v.track(lp);
    v.track(amp);
    for (const freq of freqs) {
      for (const cents of PAD_DETUNE) {
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = freq;
        osc.detune.value = cents + (this.rng() - 0.5) * 4;
        osc.connect(lp);
        osc.start(t);
        v.stopAt(osc, end + 0.02);
      }
    }
  }

  /** Sends the voice into the shared echo. */
  private echoSend(v: Voice, amount: number): void {
    const g = this.graph;
    if (!g) return;
    const send = v.ctx.createGain();
    send.gain.value = amount;
    v.out.connect(send).connect(g.echoIn);
    v.track(send);
  }
}

/** True when the page has had a user gesture (or the browser cannot tell us). */
function hasBeenActivated(): boolean {
  if (typeof navigator === 'undefined' || !navigator.userActivation) return true;
  return navigator.userActivation.hasBeenActive;
}
