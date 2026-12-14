/**
 * Procedural sound for REDLINE. Every sound is synthesised with the Web Audio API
 * from a few pre-generated noise buffers and oscillators: there are no audio files.
 *
 * Signal flow:
 *
 *   one-shot voices ------------------------------> sfxBus --\
 *   chime notes -> echoInput -> feedback delay ---> sfxBus    +--> master -> compressor -> destination
 *   wind / slide / wall-run loops ----------------> loopBus -/
 *                                                   (ducked while a menu is open)
 *
 * One-shots build a handful of short-lived nodes (a {@link Voice}) that are disconnected
 * as soon as their sources end. Continuous loops are created once at unlock and only have
 * their parameters steered (with setTargetAtTime, so nothing ever clicks).
 *
 * Every public method is a silent no-op until unlock() has created the AudioContext and
 * never throws: audio is optional feedback and must never break the game.
 */

export type FootstepSurface = 'roof' | 'metal';

// ---------------------------------------------------------------------------------------
// Tuning constants
// ---------------------------------------------------------------------------------------

/** Sprint top speed of the player (m/s); used to normalise speed-driven sounds. */
const SPRINT_SPEED = 10.5;
/** Small scheduling lead so envelopes never start in the audio thread's past. */
const SCHEDULE_AHEAD = 0.004;
/** Trim on top of the user volume; leaves headroom so the compressor rarely works hard. */
const MASTER_TRIM = 0.85;
/** Transient nodes allowed before optional sounds (footsteps, hover ticks) are skipped. */
const OPTIONAL_NODE_BUDGET = 30;
/** Absolute ceiling for transient nodes, even for important event sounds. */
const HARD_NODE_CAP = 44;
/** How often continuous-loop parameters are pushed to the audio thread (Hz). */
const LOOP_PARAM_RATE = 30;
/** How long sounds may still be scheduled while a resume() request is in flight (ms). */
const RESUME_GRACE_MS = 1000;
/** RMS every noise buffer is normalised to, so they have comparable loudness. */
const NOISE_TARGET_RMS = 0.25;
/** Crossfade length used to make noise buffers loop without a click (s). */
const LOOP_CROSSFADE = 0.05;

/** Wind gain at full sprint on the ground (falling fast can reach ~1.8x this). */
const WIND_BASE_GAIN = 0.2;
/** Slide scrape gain at a crawl and at full speed. */
const SLIDE_MIN_GAIN = 0.1;
const SLIDE_MAX_GAIN = 0.42;
/** Wall-run scrape gain at full speed (kept subtle: wall steps carry the rhythm). */
const WALL_SCRAPE_GAIN = 0.16;

const TWO_PI = Math.PI * 2;

interface SoundLimit {
  /** Minimum seconds between two plays of this sound (spam guard). */
  cooldown: number;
  /** Upper estimate of the transient nodes one play creates (for the node budget). */
  cost: number;
  /** Essential sounds may use the reserve between the optional budget and the hard cap. */
  essential: boolean;
}

/** Transient nodes of a plain roof footstep (metal steps use SOUND_LIMITS.footstep.cost). */
const ROOF_FOOTSTEP_COST = 6;

const SOUND_LIMITS = {
  footstep: { cooldown: 0.11, cost: 11, essential: false },
  wallStep: { cooldown: 0.09, cost: 6, essential: false },
  jump: { cooldown: 0.08, cost: 8, essential: true },
  land: { cooldown: 0.1, cost: 11, essential: true },
  roll: { cooldown: 0.3, cost: 8, essential: true },
  slideStart: { cooldown: 0.15, cost: 5, essential: false },
  slideStop: { cooldown: 0.15, cost: 3, essential: false },
  wallRunStart: { cooldown: 0.15, cost: 6, essential: false },
  vault: { cooldown: 0.2, cost: 8, essential: true },
  mantle: { cooldown: 0.25, cost: 16, essential: true },
  checkpoint: { cooldown: 0.5, cost: 10, essential: true },
  finish: { cooldown: 1.5, cost: 15, essential: true },
  respawn: { cooldown: 0.3, cost: 5, essential: true },
  uiHover: { cooldown: 0.045, cost: 2, essential: false },
  uiClick: { cooldown: 0.05, cost: 5, essential: true },
} satisfies Record<string, SoundLimit>;

type SoundKey = keyof typeof SOUND_LIMITS;

// ---------------------------------------------------------------------------------------
// Small math helpers
// ---------------------------------------------------------------------------------------

const clamp = (value: number, min: number, max: number): number =>
  value < min ? min : value > max ? max : value;

/** Replaces NaN / Infinity with a fallback (AudioParam methods throw on non-finite values). */
const finiteOr = (value: number, fallback: number): number =>
  Number.isFinite(value) ? value : fallback;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const smoothstep = (edge0: number, edge1: number, x: number): number => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

const rand = (min: number, max: number): number => min + Math.random() * (max - min);

/** Perceptual volume curve (squared) plus the global trim. */
const volumeToGain = (volume01: number): number => volume01 * volume01 * MASTER_TRIM;

function safeDisconnect(node: AudioNode): void {
  try {
    node.disconnect();
  } catch {
    // Already disconnected: nothing to do.
  }
}

/**
 * Percussive envelope on a gain param: 0 -> peak with a linear attack, then an exponential
 * decay (time constant `decay`). Returns the time at which it is ~-52 dB, i.e. inaudible,
 * which is when the voice's sources can be stopped without a click.
 */
function percussiveEnvelope(param: AudioParam, start: number, peak: number, attack: number, decay: number): number {
  param.setValueAtTime(0, start);
  param.linearRampToValueAtTime(peak, start + attack);
  param.setTargetAtTime(0, start + attack, decay);
  return start + attack + decay * 6;
}

/**
 * Gain curve made of several percussive bumps (linear rise, exponential decay) summed together,
 * e.g. the successive body contacts of a shoulder roll. Starts and ends at exactly zero.
 */
function bumpCurve(
  onsets: readonly number[],
  amplitudes: readonly number[],
  duration: number,
  rise: number,
  decay: number,
  peak: number,
  points: number,
): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(points);
  for (let p = 0; p < points; p++) {
    const time = (p / (points - 1)) * duration;
    let value = 0;
    for (let b = 0; b < onsets.length; b++) {
      const local = time - onsets[b];
      if (local < 0) continue;
      const shape = local < rise ? local / rise : Math.exp(-(local - rise) / decay);
      value += amplitudes[b] * shape;
    }
    curve[p] = Math.min(value, 1) * peak;
  }
  curve[0] = 0;
  curve[points - 1] = 0;
  return curve;
}

// ---------------------------------------------------------------------------------------
// Noise buffers
// ---------------------------------------------------------------------------------------

interface NoiseBank {
  /** Flat spectrum (1 s): hand slaps, clicks, metallic pings. */
  white: AudioBuffer;
  /** -3 dB/octave (3 s): cloth whooshes and the wind loop. */
  pink: AudioBuffer;
  /** -6 dB/octave (2 s): body impacts, low rumble. */
  brown: AudioBuffer;
  /** Pink bed plus random micro-impacts (2 s): gravel, shoe scuffs, scrapes. */
  grit: AudioBuffer;
}

type SampleGenerator = () => number;

const whiteGenerator: SampleGenerator = () => Math.random() * 2 - 1;

/** Paul Kellet's refined pink-noise filter (a sum of leaky integrators of white noise). */
function pinkGenerator(): SampleGenerator {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  return () => {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    const out = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
    return out;
  };
}

/** Brown (red) noise: leaky integration of white noise. */
function brownGenerator(): SampleGenerator {
  let last = 0;
  return () => {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    return last;
  };
}

/**
 * Gritty noise: a soft pink bed plus randomly triggered sub-millisecond noise grains,
 * which reads as small stones / rough concrete when band-passed.
 */
function gritGenerator(sampleRate: number): SampleGenerator {
  const pink = pinkGenerator();
  const grainChance = 800 / sampleRate; // ~800 micro-impacts per second
  const grainDecay = Math.exp(-1 / (0.0006 * sampleRate)); // each grain fades in ~0.6 ms
  let grainEnvelope = 0;
  return () => {
    if (Math.random() < grainChance) grainEnvelope += 0.4 + Math.random() * 1.1;
    grainEnvelope *= grainDecay;
    return pink() * 0.45 + grainEnvelope * (Math.random() * 2 - 1);
  };
}

/**
 * Renders `seconds` of a generator into a mono buffer that loops seamlessly, with no DC offset
 * and a fixed RMS level.
 */
function renderLoopableNoise(ctx: AudioContext, seconds: number, next: SampleGenerator): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(seconds * rate));
  const fade = Math.min(length, Math.floor(LOOP_CROSSFADE * rate));
  const raw = new Float32Array(length + fade);
  for (let i = 0; i < raw.length; i++) raw[i] = next();

  // Equal-power crossfade of the extra tail into the head: sample 0 becomes raw[length],
  // the true successor of the last kept sample raw[length - 1], so the loop seam is continuous.
  for (let i = 0; i < fade; i++) {
    const t = (i / fade) * (Math.PI / 2);
    raw[i] = raw[i] * Math.sin(t) + raw[length + i] * Math.cos(t);
  }

  const data = raw.subarray(0, length);
  let mean = 0;
  for (let i = 0; i < length; i++) mean += data[i];
  mean /= length;
  let sumSquares = 0;
  for (let i = 0; i < length; i++) {
    const centred = data[i] - mean;
    sumSquares += centred * centred;
  }
  const rms = Math.sqrt(sumSquares / length);
  const scale = rms > 1e-9 ? NOISE_TARGET_RMS / rms : 0;
  for (let i = 0; i < length; i++) data[i] = (data[i] - mean) * scale;

  const buffer = ctx.createBuffer(1, length, rate);
  buffer.getChannelData(0).set(data);
  return buffer;
}

function createNoiseBank(ctx: AudioContext): NoiseBank {
  return {
    white: renderLoopableNoise(ctx, 1, whiteGenerator),
    pink: renderLoopableNoise(ctx, 3, pinkGenerator()),
    brown: renderLoopableNoise(ctx, 2, brownGenerator()),
    grit: renderLoopableNoise(ctx, 2, gritGenerator(ctx.sampleRate)),
  };
}

// ---------------------------------------------------------------------------------------
// Graph and voices
// ---------------------------------------------------------------------------------------

/** Every long-lived node, created once by unlock(). */
interface AudioGraph {
  ctx: AudioContext;
  master: GainNode;
  /** One-shot sounds. */
  sfxBus: GainNode;
  /** Continuous loops; ducked to silence while paused. */
  loopBus: GainNode;
  /** Send into the feedback-delay "room" used by chimes. */
  echoInput: GainNode;
  noise: NoiseBank;

  windSource: AudioBufferSourceNode;
  windLowpass: BiquadFilterNode;
  windBandpass: BiquadFilterNode;
  windWhistle: GainNode;
  windGain: GainNode;
  windPanner: StereoPannerNode | null;

  slideFilter: BiquadFilterNode;
  slideGain: GainNode;
  wallFilter: BiquadFilterNode;
  wallGain: GainNode;

  /** Looping sources to stop on dispose. */
  loopSources: AudioBufferSourceNode[];
  /** All persistent nodes, for teardown. */
  nodes: AudioNode[];
}

/** The short-lived nodes of one one-shot sound; all are disconnected once its sources end. */
class Voice {
  readonly ctx: AudioContext;
  readonly nodes: AudioNode[] = [];
  private readonly sources: AudioScheduledSourceNode[] = [];

  constructor(ctx: AudioContext) {
    this.ctx = ctx;
  }

  node<T extends AudioNode>(node: T): T {
    this.nodes.push(node);
    return node;
  }

  source<T extends AudioScheduledSourceNode>(source: T): T {
    this.sources.push(source);
    return this.node(source);
  }

  /** Disconnects every node after the last source has ended, then calls `onReleased`. */
  releaseWhenDone(onReleased: () => void): void {
    const release = (): void => {
      for (const node of this.nodes) safeDisconnect(node);
      onReleased();
    };
    let pending = this.sources.length;
    if (pending === 0) {
      release();
      return;
    }
    const handleEnded = (): void => {
      pending--;
      if (pending === 0) release();
    };
    for (const source of this.sources) source.onended = handleEnded;
  }

  /** Tears down a partially built voice after an error. */
  abort(): void {
    for (const source of this.sources) {
      try {
        source.stop();
      } catch {
        // Never started: nothing to stop.
      }
    }
    for (const node of this.nodes) safeDisconnect(node);
  }
}

interface NoiseBurstOptions {
  buffer: AudioBuffer;
  start: number;
  attack: number;
  /** Exponential decay time constant (s). */
  decay: number;
  peak: number;
  filter: BiquadFilterType;
  freq: number;
  /** Optional exponential filter sweep target, reached `sweep` seconds after start. */
  freqEnd?: number;
  sweep?: number;
  q?: number;
  /** Playback rate (pitch/brightness variation of the noise). */
  rate?: number;
}

interface ToneOptions {
  type: OscillatorType;
  start: number;
  freq: number;
  /** Optional exponential pitch glide target, reached `glide` seconds after start. */
  freqEnd?: number;
  glide?: number;
  attack: number;
  decay: number;
  peak: number;
}

type VoiceBuilder = (voice: Voice, t: number, graph: AudioGraph) => void;

type AudioContextConstructor = new (options?: AudioContextOptions) => AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  // Looked up dynamically: very old browsers only have the prefixed constructor, some none at all.
  const scope = globalThis as unknown as {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return scope.AudioContext ?? scope.webkitAudioContext ?? null;
}

function createPannerOrNull(ctx: AudioContext): StereoPannerNode | null {
  return typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
}

// ---------------------------------------------------------------------------------------
// AudioManager
// ---------------------------------------------------------------------------------------

export class AudioManager {
  private graph: AudioGraph | null = null;
  private disposed = false;
  /** Set when the browser has no Web Audio at all: stay silent forever. */
  private unsupported = false;
  /** performance.now() until which sounds may be queued while resume() is pending. */
  private resumeDeadline = 0;

  private volume = 0.7;
  private paused = false;

  /** Transient one-shot nodes currently alive. */
  private activeNodes = 0;
  private readonly lastPlayedAt = new Map<SoundKey, number>();
  /** Alternates -1 / +1 every step for subtle left/right foot placement. */
  private footSide = 1;
  private wallFootSide = 1;

  // Continuous-loop state, written by the per-frame setters and applied in update().
  private windSpeed = 0;
  private windAirborne = false;
  /** Smoothed wind intensity, 0 (silent) .. ~1.55 (falling very fast). */
  private windLevel = 0;
  private lastWindGain = 0;
  /** Seconds of modulation time, drives the slow wind / scrape wobble. */
  private modulationTime = 0;
  private gustLevel = 0;
  private gustTarget = 0;
  private gustTimer = 0;
  private slideActive = false;
  private slideSpeed = 0;
  private wallRunActive = false;
  private loopParamTimer = 0;

  constructor() {
    // The AudioContext is created lazily in unlock(): browsers only allow audio to start
    // from a user gesture.
  }

  // -------------------------------------------------------------------------------------
  // Lifecycle and global controls
  // -------------------------------------------------------------------------------------

  /** Creates (first call) or resumes the AudioContext. Call from a user-gesture handler; safe to repeat. */
  unlock(): void {
    if (this.disposed || this.unsupported) return;
    try {
      if (!this.graph) {
        const AudioContextCtor = getAudioContextConstructor();
        if (!AudioContextCtor) {
          this.unsupported = true;
          return;
        }
        const ctx = new AudioContextCtor({ latencyHint: 'interactive' });
        try {
          this.graph = this.buildGraph(ctx);
        } catch {
          void Promise.resolve(ctx.close()).catch(() => undefined);
          return;
        }
      }
      const ctx = this.graph.ctx;
      if (ctx.state !== 'running' && ctx.state !== 'closed') {
        this.resumeDeadline = performance.now() + RESUME_GRACE_MS;
        void Promise.resolve(ctx.resume()).catch(() => undefined);
      }
    } catch {
      // Web Audio unavailable or blocked: the game simply stays silent.
    }
  }

  setVolume(volume01: number): void {
    this.volume = clamp(finiteOr(volume01, this.volume), 0, 1);
    const graph = this.liveGraph();
    if (!graph) return;
    try {
      graph.master.gain.setTargetAtTime(volumeToGain(this.volume), graph.ctx.currentTime, 0.03);
    } catch {
      // Ignore: volume is applied again on the next call.
    }
  }

  /** Ducks the continuous loops (wind, slide, wall run) to silence while a menu is open. */
  setPaused(paused: boolean): void {
    this.paused = paused;
    const graph = this.liveGraph();
    if (!graph) return;
    try {
      // Fade out quickly, fade back in a little slower.
      graph.loopBus.gain.setTargetAtTime(paused ? 0 : 1, graph.ctx.currentTime, paused ? 0.05 : 0.15);
    } catch {
      // Ignore.
    }
  }

  /** Advances loop modulation and pushes loop parameters (throttled to LOOP_PARAM_RATE). Call every frame. */
  update(dt: number): void {
    const graph = this.liveGraph();
    if (!graph) return;
    try {
      const step = clamp(finiteOr(dt, 0), 0, 0.1);
      this.advanceLoopState(step);
      this.loopParamTimer += step;
      if (this.loopParamTimer < 1 / LOOP_PARAM_RATE) return;
      this.loopParamTimer = 0;
      this.applyLoopParams(graph);
    } catch {
      // Ignore: the next update retries.
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const graph = this.graph;
    this.graph = null;
    if (!graph) return;
    for (const source of graph.loopSources) {
      try {
        source.stop();
      } catch {
        // Already stopped.
      }
    }
    for (const node of graph.nodes) safeDisconnect(node);
    try {
      void Promise.resolve(graph.ctx.close()).catch(() => undefined);
    } catch {
      // Ignore.
    }
  }

  // -------------------------------------------------------------------------------------
  // Movement
  // -------------------------------------------------------------------------------------

  /** One foot contact. `speed` is horizontal speed in m/s (louder and brighter when faster). */
  footstep(speed: number, surface: FootstepSurface): void {
    const s = clamp(finiteOr(speed, 0) / SPRINT_SPEED, 0, 1.25);
    const brightness = Math.min(s, 1);
    const metal = surface === 'metal';
    this.play('footstep', (voice, t, graph) => {
      this.footSide = -this.footSide;
      const out = this.panned(voice, graph.sfxBus, this.footSide * rand(0.07, 0.15));
      // Sole transient: band-limited grit, brighter and louder with speed.
      this.noiseBurst(voice, out, {
        buffer: graph.noise.grit,
        start: t,
        attack: 0.002,
        decay: lerp(0.032, 0.024, brightness),
        peak: lerp(0.22, 0.55, s) * rand(0.85, 1.1),
        filter: 'bandpass',
        freq: lerp(700, 2200, brightness) * rand(0.85, 1.15),
        q: 0.9,
        rate: rand(0.9, 1.12),
      });
      // Soft body-weight thump with a quick downward pitch glide (a little higher on hollow metal).
      this.tone(voice, out, {
        type: metal ? 'triangle' : 'sine',
        start: t,
        freq: metal ? rand(150, 170) : rand(105, 125),
        freqEnd: metal ? 95 : rand(52, 60),
        glide: 0.07,
        attack: 0.004,
        decay: 0.035,
        peak: lerp(0.1, 0.2, Math.min(s, 1)) * (metal ? 0.6 : 1),
      });
      if (metal) {
        // Short metallic ring: narrow-band noise plus a faint pure partial at the same pitch.
        const ring = rand(1900, 2500);
        this.noiseBurst(voice, out, {
          buffer: graph.noise.white,
          start: t,
          attack: 0.001,
          decay: 0.055,
          peak: 0.65,
          filter: 'bandpass',
          freq: ring,
          q: 28,
        });
        this.tone(voice, out, {
          type: 'sine',
          start: t,
          freq: ring * 1.004,
          attack: 0.001,
          decay: 0.06,
          peak: 0.022 + 0.012 * brightness,
        });
      }
    }, metal ? SOUND_LIMITS.footstep.cost : ROOF_FOOTSTEP_COST);
  }

  jump(): void {
    this.play('jump', (voice, t, graph) => {
      const out = graph.sfxBus;
      // Cloth whoosh: pink noise through a band-pass sweeping upward as the body rises.
      this.noiseBurst(voice, out, {
        buffer: graph.noise.pink,
        start: t,
        attack: 0.035,
        decay: 0.07,
        peak: 0.45,
        filter: 'bandpass',
        freq: 450,
        freqEnd: 1700,
        sweep: 0.2,
        q: 0.9,
      });
      // Push-off thump.
      this.tone(voice, out, {
        type: 'sine',
        start: t,
        freq: 120,
        freqEnd: 62,
        glide: 0.06,
        attack: 0.003,
        decay: 0.03,
        peak: 0.16,
      });
      // Shoe scuff on take-off.
      this.noiseBurst(voice, out, {
        buffer: graph.noise.grit,
        start: t,
        attack: 0.002,
        decay: 0.018,
        peak: 0.2,
        filter: 'highpass',
        freq: 2200,
      });
    });
  }

  /** Landing; `impact01` 0 = soft hop, 1 = hard fall (deeper, louder, longer). */
  land(impact01: number): void {
    const impact = clamp(finiteOr(impact01, 0.5), 0, 1);
    this.play('land', (voice, t, graph) => {
      const out = graph.sfxBus;
      // Low thump: pitch starts and ends lower for hard impacts.
      this.tone(voice, out, {
        type: 'sine',
        start: t,
        freq: lerp(135, 90, impact),
        freqEnd: lerp(60, 38, impact),
        glide: lerp(0.07, 0.12, impact),
        attack: 0.004,
        decay: lerp(0.045, 0.11, impact),
        peak: lerp(0.14, 0.48, impact),
      });
      // Body mass: low-passed brown noise.
      this.noiseBurst(voice, out, {
        buffer: graph.noise.brown,
        start: t,
        attack: 0.003,
        decay: lerp(0.04, 0.09, impact),
        peak: lerp(0.18, 0.55, impact),
        filter: 'lowpass',
        freq: lerp(700, 380, impact),
      });
      // Gravel scuff under the shoes.
      this.noiseBurst(voice, out, {
        buffer: graph.noise.grit,
        start: t + 0.004,
        attack: 0.003,
        decay: lerp(0.035, 0.08, impact),
        peak: lerp(0.2, 0.4, impact),
        filter: 'bandpass',
        freq: lerp(2600, 1700, impact) * rand(0.9, 1.1),
        q: 0.7,
        rate: rand(0.9, 1.1),
      });
      // The second foot settles a moment later, smaller.
      this.noiseBurst(voice, out, {
        buffer: graph.noise.grit,
        start: t + rand(0.05, 0.075),
        attack: 0.003,
        decay: 0.03,
        peak: lerp(0.1, 0.2, impact),
        filter: 'bandpass',
        freq: rand(1800, 2600),
        q: 0.8,
      });
    });
  }

  /** Landing roll: a soft shoulder contact followed by tumbling cloth / concrete scuffs. */
  roll(): void {
    this.play('roll', (voice, t, graph) => {
      const ctx = voice.ctx;
      const duration = 0.62;
      // Body contacts during the tumble (s), each a little quieter than the previous one.
      const onsets = [0, 0.13 + rand(-0.015, 0.015), 0.27 + rand(-0.015, 0.015), 0.41 + rand(-0.015, 0.015)];
      const amplitudes = [1, 0.75, 0.55, 0.35];
      const clothCurve = bumpCurve(onsets, amplitudes, duration, 0.014, 0.045, 0.42, 160);
      const scuffCurve = bumpCurve(onsets, amplitudes, duration, 0.006, 0.025, 0.26, 160);

      // Cloth layer: pink noise whose band jumps to a new colour on every contact.
      const cloth = voice.source(ctx.createBufferSource());
      cloth.buffer = graph.noise.pink;
      cloth.loop = true;
      const clothFilter = voice.node(ctx.createBiquadFilter());
      clothFilter.type = 'bandpass';
      clothFilter.Q.value = 0.8;
      for (const onset of onsets) clothFilter.frequency.setValueAtTime(rand(500, 1150), t + onset);
      const clothGain = voice.node(ctx.createGain());
      clothGain.gain.value = 0;
      clothGain.gain.setValueCurveAtTime(clothCurve, t, duration);
      cloth.connect(clothFilter).connect(clothGain).connect(graph.sfxBus);

      // Concrete scuff layer: high-passed grit with tighter bumps.
      const scuff = voice.source(ctx.createBufferSource());
      scuff.buffer = graph.noise.grit;
      scuff.loop = true;
      const scuffFilter = voice.node(ctx.createBiquadFilter());
      scuffFilter.type = 'highpass';
      scuffFilter.frequency.value = 1800;
      const scuffGain = voice.node(ctx.createGain());
      scuffGain.gain.value = 0;
      scuffGain.gain.setValueCurveAtTime(scuffCurve, t, duration);
      scuff.connect(scuffFilter).connect(scuffGain).connect(graph.sfxBus);

      const end = t + duration + 0.01;
      cloth.start(t, Math.random() * graph.noise.pink.duration * 0.9);
      cloth.stop(end);
      scuff.start(t, Math.random() * graph.noise.grit.duration * 0.9);
      scuff.stop(end);

      // Shoulder meeting the ground.
      this.tone(voice, graph.sfxBus, {
        type: 'sine',
        start: t,
        freq: 95,
        freqEnd: 55,
        glide: 0.08,
        attack: 0.006,
        decay: 0.05,
        peak: 0.22,
      });
    });
  }

  /** Starts the fabric-on-concrete scrape loop (fades in). */
  slideStart(): void {
    const graph = this.liveGraph();
    if (!graph) return;
    this.slideActive = true;
    // Until setSlideIntensity() arrives, assume the slide keeps the current running speed.
    if (this.windSpeed > 0) this.slideSpeed = this.windSpeed;
    try {
      const k = smoothstep(1.5, 12, this.slideSpeed);
      const now = graph.ctx.currentTime;
      graph.slideFilter.frequency.setTargetAtTime(600 + 1400 * k, now, 0.02);
      graph.slideGain.gain.setTargetAtTime(lerp(SLIDE_MIN_GAIN, SLIDE_MAX_GAIN, k), now, 0.035);
    } catch {
      // Ignore.
    }
    this.play('slideStart', (voice, t, g) => {
      // Shoes and hip hitting the ground: a quick gritty skid sweeping downward.
      this.noiseBurst(voice, g.sfxBus, {
        buffer: g.noise.grit,
        start: t,
        attack: 0.008,
        decay: 0.07,
        peak: 0.3,
        filter: 'bandpass',
        freq: 2400,
        freqEnd: 900,
        sweep: 0.2,
        q: 0.8,
      });
      this.tone(voice, g.sfxBus, {
        type: 'sine',
        start: t,
        freq: 110,
        freqEnd: 60,
        glide: 0.08,
        attack: 0.005,
        decay: 0.04,
        peak: 0.12,
      });
    });
  }

  /** Fades the slide scrape out. */
  slideStop(): void {
    const wasActive = this.slideActive;
    this.slideActive = false;
    const graph = this.liveGraph();
    if (!graph) return;
    try {
      graph.slideGain.gain.setTargetAtTime(0, graph.ctx.currentTime, 0.07);
    } catch {
      // Ignore.
    }
    if (!wasActive) return;
    this.play('slideStop', (voice, t, g) => {
      // Small cloth rustle while getting up.
      this.noiseBurst(voice, g.sfxBus, {
        buffer: g.noise.pink,
        start: t,
        attack: 0.02,
        decay: 0.05,
        peak: 0.2,
        filter: 'bandpass',
        freq: 800,
        freqEnd: 1400,
        sweep: 0.12,
        q: 1,
      });
    });
  }

  /** Current slide speed (m/s); call every frame while sliding to modulate the scrape. */
  setSlideIntensity(speed: number): void {
    this.slideSpeed = clamp(finiteOr(speed, 0), 0, 40);
  }

  /** Starts the subtle wall-scrape loop and plays the wall contact. */
  wallRunStart(): void {
    const graph = this.liveGraph();
    if (!graph) return;
    this.wallRunActive = true;
    try {
      const now = graph.ctx.currentTime;
      const k = smoothstep(4, 11, this.windSpeed);
      graph.wallFilter.frequency.setTargetAtTime(1500 + 600 * k, now, 0.03);
      graph.wallGain.gain.setTargetAtTime(WALL_SCRAPE_GAIN * (0.6 + 0.4 * k), now, 0.06);
    } catch {
      // Ignore.
    }
    this.play('wallRunStart', (voice, t, g) => {
      // Foot planting on the wall...
      this.noiseBurst(voice, g.sfxBus, {
        buffer: g.noise.grit,
        start: t,
        attack: 0.002,
        decay: 0.03,
        peak: 0.26,
        filter: 'bandpass',
        freq: 1500,
        q: 0.9,
      });
      // ...while the body swings sideways.
      this.noiseBurst(voice, g.sfxBus, {
        buffer: g.noise.pink,
        start: t,
        attack: 0.03,
        decay: 0.08,
        peak: 0.3,
        filter: 'bandpass',
        freq: 600,
        freqEnd: 1300,
        sweep: 0.18,
        q: 0.9,
      });
    });
  }

  wallRunStop(): void {
    this.wallRunActive = false;
    const graph = this.liveGraph();
    if (!graph) return;
    try {
      graph.wallGain.gain.setTargetAtTime(0, graph.ctx.currentTime, 0.08);
    } catch {
      // Ignore.
    }
  }

  /** A lighter, quicker footstep on a wall. */
  wallStep(): void {
    this.play('wallStep', (voice, t, graph) => {
      this.wallFootSide = -this.wallFootSide;
      const out = this.panned(voice, graph.sfxBus, this.wallFootSide * 0.18);
      this.noiseBurst(voice, out, {
        buffer: graph.noise.grit,
        start: t,
        attack: 0.0015,
        decay: 0.018,
        peak: 0.3 * rand(0.85, 1.1),
        filter: 'bandpass',
        freq: rand(1700, 2500),
        q: 1.1,
        rate: rand(0.95, 1.15),
      });
      this.tone(voice, out, {
        type: 'sine',
        start: t,
        freq: rand(150, 175),
        freqEnd: 95,
        glide: 0.04,
        attack: 0.002,
        decay: 0.022,
        peak: 0.08,
      });
    });
  }

  /** Hand slap on the obstacle plus a cloth whoosh as the body passes over. */
  vault(): void {
    this.play('vault', (voice, t, graph) => {
      this.handSlap(voice, graph, graph.sfxBus, t, 1, true);
      this.noiseBurst(voice, graph.sfxBus, {
        buffer: graph.noise.pink,
        start: t + 0.03,
        attack: 0.07,
        decay: 0.1,
        peak: 0.4,
        filter: 'bandpass',
        freq: 420,
        freqEnd: 1500,
        sweep: 0.3,
        q: 0.8,
      });
    });
  }

  /** Both hands slap the ledge, the body pulls up (slow whoosh), then a shoe scuffs the edge. */
  mantle(): void {
    this.play('mantle', (voice, t, graph) => {
      this.handSlap(voice, graph, this.panned(voice, graph.sfxBus, -0.25), t, 1, true);
      this.handSlap(voice, graph, this.panned(voice, graph.sfxBus, 0.25), t + 0.07, 0.85, false);
      this.noiseBurst(voice, graph.sfxBus, {
        buffer: graph.noise.pink,
        start: t + 0.08,
        attack: 0.12,
        decay: 0.12,
        peak: 0.36,
        filter: 'bandpass',
        freq: 350,
        freqEnd: 1100,
        sweep: 0.4,
        q: 0.8,
      });
      this.noiseBurst(voice, graph.sfxBus, {
        buffer: graph.noise.grit,
        start: t + 0.32,
        attack: 0.003,
        decay: 0.03,
        peak: 0.2,
        filter: 'highpass',
        freq: 1800,
      });
    });
  }

  /**
   * Continuous wind / rush. Call every frame with the player's speed in m/s (pass the full 3D
   * speed so fast falls also roar). Silent below ~4 m/s, strong from ~11 m/s, stronger airborne.
   */
  setWind(speed: number, airborne: boolean): void {
    this.windSpeed = clamp(finiteOr(speed, 0), 0, 80);
    this.windAirborne = airborne;
  }

  // -------------------------------------------------------------------------------------
  // Game events
  // -------------------------------------------------------------------------------------

  /** Bright two-note chime (a rising fifth) with a short echo tail. */
  checkpoint(): void {
    this.play('checkpoint', (voice, t, graph) => {
      this.bell(voice, graph, t, 880, 0.12, 0.32, -0.15, 0.3);
      this.bell(voice, graph, t + 0.11, 1318.51, 0.11, 0.38, 0.15, 0.3);
    });
  }

  /** Uplifting ~2 s rising D-major arpeggio over a swelling chord. */
  finish(): void {
    this.play('finish', (voice, t, graph) => {
      const ctx = voice.ctx;
      // Arpeggio D5 F#5 A5 D6.
      const arpeggio = [587.33, 739.99, 880, 1174.66];
      for (let i = 0; i < arpeggio.length; i++) {
        this.bell(voice, graph, t + i * 0.09, arpeggio[i], 0.085, 0.42, null, 0);
      }
      // Sparkle on the resolution (A6).
      this.bell(voice, graph, t + 0.45, 1760, 0.035, 0.5, null, 0);

      // Chord swell (D4 A4 F#5): detuned saws through a low-pass that opens then settles.
      const padFilter = voice.node(ctx.createBiquadFilter());
      padFilter.type = 'lowpass';
      padFilter.frequency.setValueAtTime(500, t);
      padFilter.frequency.exponentialRampToValueAtTime(2400, t + 0.9);
      padFilter.frequency.exponentialRampToValueAtTime(900, t + 2.2);
      const padGain = voice.node(ctx.createGain());
      padGain.gain.value = 0;
      padGain.gain.setValueAtTime(0, t);
      padGain.gain.linearRampToValueAtTime(0.06, t + 0.7); // swell, then hold until the release
      padGain.gain.setTargetAtTime(0, t + 1.2, 0.22);
      const end = t + 1.2 + 0.22 * 6;
      padFilter.connect(padGain).connect(graph.sfxBus);
      const chord = [293.66, 440, 739.99];
      const detunes = [-7, 6, -4];
      for (let i = 0; i < chord.length; i++) {
        const osc = voice.source(ctx.createOscillator());
        osc.type = 'sawtooth';
        osc.frequency.value = chord[i];
        osc.detune.value = detunes[i];
        osc.connect(padFilter);
        osc.start(t);
        osc.stop(end);
      }
    });
  }

  /** Silent reset for a fresh run: stops slide / wall-run loops and zeroes the wind state. */
  resetMovement(): void {
    try {
      this.silenceMovementLoops();
      this.windLevel = 0;
      this.windSpeed = 0;
    } catch {
      // Audio must never break the game.
    }
  }

  /** Soft reverse whoosh (swells up, then cuts gently). Also stops slide / wall-run loops. */
  respawn(): void {
    this.silenceMovementLoops();
    // The teleport kills the player's speed; let the wind die away fast.
    this.windLevel *= 0.25;
    this.windSpeed = 0;
    this.play('respawn', (voice, t, graph) => {
      const ctx = voice.ctx;
      const swell = 0.55;
      const end = t + swell + 0.03;

      const noise = voice.source(ctx.createBufferSource());
      noise.buffer = graph.noise.pink;
      noise.loop = true;
      const filter = voice.node(ctx.createBiquadFilter());
      filter.type = 'bandpass';
      filter.Q.value = 0.9;
      filter.frequency.setValueAtTime(260, t);
      filter.frequency.exponentialRampToValueAtTime(2400, t + swell);
      const gain = voice.node(ctx.createGain());
      this.reverseEnvelope(gain.gain, t, swell, 0.36);
      noise.connect(filter).connect(gain).connect(graph.sfxBus);
      noise.start(t, Math.random() * graph.noise.pink.duration * 0.8);
      noise.stop(end);

      // Faint rising tone gives the whoosh a "rewind" character.
      const osc = voice.source(ctx.createOscillator());
      osc.type = 'sine';
      osc.frequency.setValueAtTime(180, t);
      osc.frequency.exponentialRampToValueAtTime(360, t + swell);
      const oscGain = voice.node(ctx.createGain());
      this.reverseEnvelope(oscGain.gain, t, swell, 0.03);
      osc.connect(oscGain).connect(graph.sfxBus);
      osc.start(t);
      osc.stop(end);
    });
  }

  // -------------------------------------------------------------------------------------
  // UI
  // -------------------------------------------------------------------------------------

  uiHover(): void {
    this.play('uiHover', (voice, t, graph) => {
      this.tone(voice, graph.sfxBus, {
        type: 'sine',
        start: t,
        freq: 2400,
        freqEnd: 2100,
        glide: 0.02,
        attack: 0.002,
        decay: 0.012,
        peak: 0.035,
      });
    });
  }

  uiClick(): void {
    this.play('uiClick', (voice, t, graph) => {
      this.tone(voice, graph.sfxBus, {
        type: 'triangle',
        start: t,
        freq: 1250,
        freqEnd: 820,
        glide: 0.04,
        attack: 0.002,
        decay: 0.022,
        peak: 0.07,
      });
      this.noiseBurst(voice, graph.sfxBus, {
        buffer: graph.noise.white,
        start: t,
        attack: 0.0008,
        decay: 0.006,
        peak: 0.12,
        filter: 'highpass',
        freq: 3500,
      });
    });
  }

  // -------------------------------------------------------------------------------------
  // Internals: graph construction
  // -------------------------------------------------------------------------------------

  private buildGraph(ctx: AudioContext): AudioGraph {
    const nodes: AudioNode[] = [];
    const keep = <T extends AudioNode>(node: T): T => {
      nodes.push(node);
      return node;
    };

    // Master chain. The compressor is a safety net: the mix is kept well below its threshold.
    const compressor = keep(ctx.createDynamicsCompressor());
    compressor.threshold.value = -14;
    compressor.knee.value = 10;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.2;
    compressor.connect(ctx.destination);

    const master = keep(ctx.createGain());
    master.gain.value = volumeToGain(this.volume);
    master.connect(compressor);

    const sfxBus = keep(ctx.createGain());
    sfxBus.connect(master);

    const loopBus = keep(ctx.createGain());
    loopBus.gain.value = this.paused ? 0 : 1;
    loopBus.connect(master);

    // Reverb-like tail for chimes: a damped feedback delay. The right channel hears the
    // echoes 47 ms later than the left, which widens the tail into stereo.
    const echoInput = keep(ctx.createGain());
    echoInput.gain.value = 0.5;
    const echoDelay = keep(ctx.createDelay(1));
    echoDelay.delayTime.value = 0.155;
    const echoDamping = keep(ctx.createBiquadFilter());
    echoDamping.type = 'lowpass';
    echoDamping.frequency.value = 3200;
    const echoFeedback = keep(ctx.createGain());
    echoFeedback.gain.value = 0.42; // each repeat ~-7.5 dB: tail is gone after ~1.2 s
    const echoSpread = keep(ctx.createDelay(1));
    echoSpread.delayTime.value = 0.047;
    const echoMerger = keep(ctx.createChannelMerger(2));
    const echoReturn = keep(ctx.createGain());
    echoReturn.gain.value = 0.55;
    echoInput.connect(echoDelay);
    echoDelay.connect(echoDamping);
    echoDamping.connect(echoFeedback);
    echoFeedback.connect(echoDelay);
    echoDamping.connect(echoMerger, 0, 0);
    echoDamping.connect(echoSpread);
    echoSpread.connect(echoMerger, 0, 1);
    echoMerger.connect(echoReturn);
    echoReturn.connect(sfxBus);

    const noise = createNoiseBank(ctx);
    const loopSources: AudioBufferSourceNode[] = [];

    // Wind: one pink-noise loop split into a low-passed "body" and a band-passed "whistle".
    const windSource = keep(ctx.createBufferSource());
    windSource.buffer = noise.pink;
    windSource.loop = true;
    const windLowpass = keep(ctx.createBiquadFilter());
    windLowpass.type = 'lowpass';
    windLowpass.frequency.value = 300;
    const windBandpass = keep(ctx.createBiquadFilter());
    windBandpass.type = 'bandpass';
    windBandpass.frequency.value = 800;
    windBandpass.Q.value = 1.1;
    const windWhistle = keep(ctx.createGain());
    windWhistle.gain.value = 0.3;
    const windGain = keep(ctx.createGain());
    windGain.gain.value = 0;
    const windPanner = createPannerOrNull(ctx);
    windSource.connect(windLowpass).connect(windGain);
    windSource.connect(windBandpass).connect(windWhistle).connect(windGain);
    if (windPanner) {
      keep(windPanner);
      windGain.connect(windPanner).connect(loopBus);
    } else {
      windGain.connect(loopBus);
    }
    loopSources.push(windSource);

    // Slide and wall-run scrapes share one grit loop (they never play at the same time).
    const scrapeSource = keep(ctx.createBufferSource());
    scrapeSource.buffer = noise.grit;
    scrapeSource.loop = true;
    const slideFilter = keep(ctx.createBiquadFilter());
    slideFilter.type = 'bandpass';
    slideFilter.frequency.value = 900;
    slideFilter.Q.value = 0.75;
    const slideGain = keep(ctx.createGain());
    slideGain.gain.value = 0;
    const wallFilter = keep(ctx.createBiquadFilter());
    wallFilter.type = 'bandpass';
    wallFilter.frequency.value = 1800;
    wallFilter.Q.value = 1.3;
    const wallGain = keep(ctx.createGain());
    wallGain.gain.value = 0;
    scrapeSource.connect(slideFilter).connect(slideGain).connect(loopBus);
    scrapeSource.connect(wallFilter).connect(wallGain).connect(loopBus);
    loopSources.push(scrapeSource);

    // Start loops at random offsets so they never phase-align with one-shots using the same buffer.
    windSource.start(0, Math.random() * noise.pink.duration);
    scrapeSource.start(0, Math.random() * noise.grit.duration);

    return {
      ctx,
      master,
      sfxBus,
      loopBus,
      echoInput,
      noise,
      windSource,
      windLowpass,
      windBandpass,
      windWhistle,
      windGain,
      windPanner,
      slideFilter,
      slideGain,
      wallFilter,
      wallGain,
      loopSources,
      nodes,
    };
  }

  // -------------------------------------------------------------------------------------
  // Internals: continuous loops
  // -------------------------------------------------------------------------------------

  /** Smooths the wind intensity and advances the slow modulators (no audio calls, no allocation). */
  private advanceLoopState(step: number): void {
    // Target: silent below 4 m/s, full at 11 m/s; airborne adds rush, more when very fast (falling).
    let target = smoothstep(4, 11, this.windSpeed);
    if (this.windAirborne) target = target * 1.2 + 0.35 * smoothstep(10, 22, this.windSpeed);
    // Exponential smoothing that rises faster than it decays so take-offs feel immediate.
    const rate = target > this.windLevel ? 3.5 : 1.6;
    this.windLevel += (target - this.windLevel) * (1 - Math.exp(-rate * step));

    // Random gusts: every few seconds pick a new gust strength and drift toward it.
    this.gustTimer -= step;
    if (this.gustTimer <= 0) {
      this.gustTimer = rand(2.5, 6);
      this.gustTarget = Math.random() < 0.45 ? rand(0.3, 1) : 0;
    }
    this.gustLevel += (this.gustTarget - this.gustLevel) * (1 - Math.exp(-0.8 * step));

    this.modulationTime += step;
    if (this.modulationTime > 3600) this.modulationTime -= 3600; // keep sin() arguments small
  }

  /** Fades out the slide and wall-run scrapes without any one-shot (used on respawn). */
  private silenceMovementLoops(): void {
    this.slideActive = false;
    this.wallRunActive = false;
    const graph = this.liveGraph();
    if (!graph) return;
    try {
      const now = graph.ctx.currentTime;
      graph.slideGain.gain.setTargetAtTime(0, now, 0.05);
      graph.wallGain.gain.setTargetAtTime(0, now, 0.05);
    } catch {
      // Ignore.
    }
  }

  /** Pushes the current loop state to the audio params with short smoothing ramps. */
  private applyLoopParams(graph: AudioGraph): void {
    const now = graph.ctx.currentTime;
    const time = this.modulationTime;

    // Wind: gain ~ smoothstep(speed) with two slow sines and gusts as gentle modulation.
    const level = this.windLevel;
    const wobble =
      1 +
      0.14 * Math.sin(time * TWO_PI * 0.11) +
      0.08 * Math.sin(time * TWO_PI * 0.29 + 1.3) +
      0.25 * this.gustLevel * Math.min(level, 1);
    const windGain = WIND_BASE_GAIN * Math.pow(level, 1.3) * wobble;
    // Skip writes while the wind is (and was) silent to keep the automation timeline short.
    if (windGain > 1e-4 || this.lastWindGain > 1e-4) {
      graph.windGain.gain.setTargetAtTime(windGain, now, 0.08);
      graph.windLowpass.frequency.setTargetAtTime(220 + 1300 * level * wobble, now, 0.1);
      graph.windBandpass.frequency.setTargetAtTime(
        500 + 900 * level + 250 * Math.sin(time * TWO_PI * 0.17),
        now,
        0.12,
      );
      graph.windWhistle.gain.setTargetAtTime(0.25 + 0.3 * Math.min(level, 1.5), now, 0.1);
      // Slight pitch drift of the noise also hides the loop period.
      graph.windSource.playbackRate.setTargetAtTime(
        0.85 + 0.2 * Math.min(level, 1.4) + 0.05 * Math.sin(time * TWO_PI * 0.07),
        now,
        0.2,
      );
      if (graph.windPanner) {
        graph.windPanner.pan.setTargetAtTime(0.3 * Math.sin(time * TWO_PI * 0.047), now, 0.2);
      }
      this.lastWindGain = windGain;
    }

    // Slide: louder, brighter scrape at higher speed; small random centre jitter = uneven grit.
    if (this.slideActive) {
      const k = smoothstep(1.5, 12, this.slideSpeed);
      graph.slideGain.gain.setTargetAtTime(lerp(SLIDE_MIN_GAIN, SLIDE_MAX_GAIN, k), now, 0.05);
      graph.slideFilter.frequency.setTargetAtTime((600 + 1400 * k) * rand(0.92, 1.08), now, 0.03);
    }

    // Wall run: subtle scrape with a slight rhythmic pulse.
    if (this.wallRunActive) {
      const k = smoothstep(4, 11, this.windSpeed);
      const pulse = 1 + 0.12 * Math.sin(time * TWO_PI * 3.1);
      graph.wallGain.gain.setTargetAtTime(WALL_SCRAPE_GAIN * (0.6 + 0.4 * k) * pulse, now, 0.05);
      graph.wallFilter.frequency.setTargetAtTime((1500 + 600 * k) * rand(0.94, 1.06), now, 0.04);
    }
  }

  // -------------------------------------------------------------------------------------
  // Internals: one-shot voices
  // -------------------------------------------------------------------------------------

  /** The graph if unlocked and not disposed (parameter setters work even while suspended). */
  private liveGraph(): AudioGraph | null {
    return this.disposed ? null : this.graph;
  }

  /**
   * The graph if one-shots may be scheduled now. While the context is suspended its clock is
   * frozen, so sounds would pile up and fire together on resume; only allow that briefly
   * right after a resume() request (e.g. the click sound of the button that unlocked audio).
   */
  private playableGraph(): AudioGraph | null {
    const graph = this.liveGraph();
    if (!graph) return null;
    const state = graph.ctx.state;
    if (state === 'running') return graph;
    if (state === 'suspended' && performance.now() < this.resumeDeadline) return graph;
    return null;
  }

  /**
   * Builds and schedules a one-shot, honouring its cooldown and the transient node budget.
   * `cost` overrides the table's worst-case node estimate when the caller knows the exact count
   * (plain roof footsteps are much cheaper than metal ones, so they are skipped less often).
   */
  private play(key: SoundKey, build: VoiceBuilder, cost?: number): void {
    try {
      const graph = this.playableGraph();
      if (!graph) return;
      const limit: SoundLimit = SOUND_LIMITS[key];
      const now = graph.ctx.currentTime;
      const lastPlayed = this.lastPlayedAt.get(key);
      if (lastPlayed !== undefined && now - lastPlayed < limit.cooldown) return;
      const budget = limit.essential ? HARD_NODE_CAP : OPTIONAL_NODE_BUDGET;
      if (this.activeNodes + (cost ?? limit.cost) > budget) return;
      this.lastPlayedAt.set(key, now);

      const voice = new Voice(graph.ctx);
      try {
        build(voice, now + SCHEDULE_AHEAD, graph);
      } catch {
        voice.abort();
        return;
      }
      const count = voice.nodes.length;
      this.activeNodes += count;
      voice.releaseWhenDone(() => {
        this.activeNodes = Math.max(0, this.activeNodes - count);
      });
    } catch {
      // Audio is optional: never let a sound break the game.
    }
  }

  /** A stereo panner feeding `destination`, or `destination` itself when panning is unsupported. */
  private panned(voice: Voice, destination: AudioNode, pan: number): AudioNode {
    const panner = createPannerOrNull(voice.ctx);
    if (!panner) return destination;
    voice.node(panner);
    panner.pan.value = clamp(pan, -1, 1);
    panner.connect(destination);
    return panner;
  }

  /** Looping noise -> biquad filter (optionally swept) -> percussive gain envelope -> `out`. */
  private noiseBurst(voice: Voice, out: AudioNode, options: NoiseBurstOptions): number {
    const ctx = voice.ctx;
    const { buffer, start } = options;

    const source = voice.source(ctx.createBufferSource());
    source.buffer = buffer;
    source.loop = true; // buffers loop seamlessly, so long bursts never run out of samples
    source.playbackRate.value = options.rate ?? 1;

    const filter = voice.node(ctx.createBiquadFilter());
    filter.type = options.filter;
    filter.frequency.setValueAtTime(options.freq, start);
    if (options.freqEnd !== undefined) {
      const sweep = options.sweep ?? options.attack + options.decay * 3;
      filter.frequency.exponentialRampToValueAtTime(options.freqEnd, start + sweep);
    }
    if (options.q !== undefined) filter.Q.value = options.q;

    const gain = voice.node(ctx.createGain());
    gain.gain.value = 0;
    const end = percussiveEnvelope(gain.gain, start, options.peak, options.attack, options.decay);

    source.connect(filter).connect(gain).connect(out);
    source.start(start, Math.random() * buffer.duration * 0.95);
    source.stop(end);
    return end;
  }

  /** Oscillator (optionally gliding in pitch) -> percussive gain envelope -> `out`. */
  private tone(voice: Voice, out: AudioNode, options: ToneOptions): number {
    const ctx = voice.ctx;
    const { start } = options;

    const osc = voice.source(ctx.createOscillator());
    osc.type = options.type;
    osc.frequency.setValueAtTime(options.freq, start);
    if (options.freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(options.freqEnd, start + (options.glide ?? 0.1));
    }

    const gain = voice.node(ctx.createGain());
    gain.gain.value = 0;
    const end = percussiveEnvelope(gain.gain, start, options.peak, options.attack, options.decay);

    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(end);
    return end;
  }

  /**
   * A soft-attack bell note (triangle, optional octave overtone) sent dry to the sfx bus
   * (optionally panned) and into the echo for a short reverb-like tail.
   */
  private bell(
    voice: Voice,
    graph: AudioGraph,
    start: number,
    freq: number,
    peak: number,
    decay: number,
    pan: number | null,
    overtone: number,
  ): void {
    const ctx = voice.ctx;
    const noteGain = voice.node(ctx.createGain());
    noteGain.gain.value = 0;
    const end = percussiveEnvelope(noteGain.gain, start, peak, 0.012, decay);
    noteGain.connect(pan === null ? graph.sfxBus : this.panned(voice, graph.sfxBus, pan));
    noteGain.connect(graph.echoInput);

    const fundamental = voice.source(ctx.createOscillator());
    fundamental.type = 'triangle';
    fundamental.frequency.value = freq;
    fundamental.connect(noteGain);
    fundamental.start(start);
    fundamental.stop(end);

    if (overtone > 0) {
      // Octave partial that fades faster than the fundamental, like a struck bar.
      const partial = voice.source(ctx.createOscillator());
      partial.type = 'sine';
      partial.frequency.value = freq * 2;
      const partialGain = voice.node(ctx.createGain());
      partialGain.gain.value = 0;
      percussiveEnvelope(partialGain.gain, start, overtone, 0.006, decay * 0.4);
      partial.connect(partialGain).connect(noteGain);
      partial.start(start);
      partial.stop(end);
    }
  }

  /** Hand on concrete: a very short bright crack, optionally with a dull knock of the palm. */
  private handSlap(voice: Voice, graph: AudioGraph, out: AudioNode, start: number, strength: number, knock: boolean): void {
    this.noiseBurst(voice, out, {
      buffer: graph.noise.white,
      start,
      attack: 0.0008,
      decay: 0.012,
      peak: 0.42 * strength,
      filter: 'bandpass',
      freq: rand(1100, 1500),
      q: 1.3,
    });
    if (knock) {
      this.tone(voice, out, {
        type: 'sine',
        start,
        freq: rand(210, 240),
        freqEnd: 120,
        glide: 0.035,
        attack: 0.001,
        decay: 0.022,
        peak: 0.12 * strength,
      });
    }
  }

  /** "Reversed" envelope: exponential swell to `peak` over `swell` seconds, then a 25 ms fade. */
  private reverseEnvelope(param: AudioParam, start: number, swell: number, peak: number): void {
    param.value = 0;
    param.setValueAtTime(0.0001, start);
    param.exponentialRampToValueAtTime(peak, start + swell);
    param.linearRampToValueAtTime(0, start + swell + 0.025);
  }
}
