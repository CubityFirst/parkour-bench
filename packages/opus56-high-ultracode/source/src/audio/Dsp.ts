/**
 * Offline synthesis toolkit. Every sound effect is painted into a Float32Array once at start-up and then
 * only played back, so a footstep costs a single buffer source at run time however many layers it has.
 */
export const SAMPLE_RATE = 48000;

/** ln(1000): converts a "time to fall by 60 dB" into an exponential rate. */
const LN_60DB = 6.908;
const TAU = Math.PI * 2;

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const dbToGain = (db: number) => 10 ** (db / 20);
export const seconds = (duration: number) => new Float32Array(Math.ceil(duration * SAMPLE_RATE));

/** Seeded generator (mulberry32), so each build of the game sounds the same. */
export class Random {
  private state: number;

  constructor(seed: number) {
    this.state = seed >>> 0;
  }

  next(): number {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }

  /** `value` varied by up to +-`amount` (0.1 = 10 %). */
  vary(value: number, amount: number): number {
    return value * (1 + amount * (this.next() * 2 - 1));
  }

  noise(): number {
    return this.next() * 2 - 1;
  }
}

/** Two-pole state variable filter (trapezoidal), stable while its cutoff is swept. */
export class Filter {
  low = 0;
  band = 0;
  high = 0;
  private k = 1;
  private a1 = 0;
  private a2 = 0;
  private a3 = 0;
  private s1 = 0;
  private s2 = 0;

  constructor(frequency: number, q = Math.SQRT1_2) {
    this.set(frequency, q);
  }

  set(frequency: number, q = Math.SQRT1_2): void {
    const g = Math.tan((Math.PI * clamp(frequency, 5, SAMPLE_RATE * 0.45)) / SAMPLE_RATE);
    this.k = 1 / q;
    this.a1 = 1 / (1 + g * (g + this.k));
    this.a2 = g * this.a1;
    this.a3 = g * this.a2;
  }

  run(input: number): void {
    const v3 = input - this.s2;
    const v1 = this.a1 * this.s1 + this.a2 * v3;
    const v2 = this.s2 + this.a2 * this.s1 + this.a3 * v3;
    this.s1 = 2 * v1 - this.s1;
    this.s2 = 2 * v2 - this.s2;
    this.low = v2;
    this.band = v1 * this.k;
    this.high = input - this.band - v2;
  }
}

/** Band-limited noise with an RMS of 1. */
export function bandNoise(length: number, random: Random, low: number, high: number): Float32Array {
  const out = new Float32Array(length);
  const highpass = new Filter(low);
  const lowpass = new Filter(high);
  const warmUp = 512;
  let energy = 0;
  for (let i = -warmUp; i < length; i++) {
    highpass.run(random.noise());
    lowpass.run(highpass.high);
    if (i < 0) continue;
    out[i] = lowpass.low;
    energy += lowpass.low * lowpass.low;
  }
  const scale = 1 / Math.sqrt(energy / length + 1e-12);
  for (let i = 0; i < length; i++) out[i] *= scale;
  return out;
}

/** Smooth rise over `attack`, then an exponential fall that reaches -60 dB after `decay`. */
function envelope(time: number, attack: number, decay: number): number {
  if (time < 0) return 0;
  if (time < attack) return Math.sin((Math.PI / 2) * (time / attack)) ** 2;
  return Math.exp((-LN_60DB * (time - attack)) / decay);
}

export interface Burst {
  at?: number;
  attack: number;
  decay: number;
  gain: number;
  low: number;
  high: number;
}

/** Enveloped noise: the slap, scuff and cloth part of most movement sounds. `gain` is the RMS at the peak. */
export function addBurst(out: Float32Array, random: Random, burst: Burst): void {
  const start = Math.round((burst.at ?? 0) * SAMPLE_RATE);
  const length = Math.min(out.length - start, Math.ceil((burst.attack + burst.decay * 1.2) * SAMPLE_RATE));
  if (length <= 0) return;
  // The level is measured over at least 50 ms: a few milliseconds of low noise say little about its power.
  const noise = bandNoise(Math.max(length, 2400), random, burst.low, burst.high);
  for (let i = 0; i < length; i++) {
    out[start + i] += noise[i] * burst.gain * envelope(i / SAMPLE_RATE, burst.attack, burst.decay);
  }
}

export interface Thump {
  at?: number;
  from: number;
  to: number;
  /** Time constant of the pitch drop. */
  glide: number;
  decay: number;
  gain: number;
}

/** A sine that drops in pitch: body weight arriving on a solid surface. */
export function addThump(out: Float32Array, thump: Thump): void {
  const start = Math.round((thump.at ?? 0) * SAMPLE_RATE);
  const length = Math.min(out.length - start, Math.ceil(thump.decay * 1.2 * SAMPLE_RATE));
  let phase = 0;
  for (let i = 0; i < length; i++) {
    const time = i / SAMPLE_RATE;
    phase += (TAU * (thump.to + (thump.from - thump.to) * Math.exp(-time / thump.glide))) / SAMPLE_RATE;
    out[start + i] += Math.sin(phase) * thump.gain * envelope(time, 0.002, thump.decay);
  }
}

export interface Mode {
  frequency: number;
  gain: number;
  decay: number;
}

/**
 * Struck-object resonances: a sum of decaying sines. Both the sine and its decay are stepped with
 * multiplications, because calling sin and exp for every sample would take most of the baking time.
 */
export function addModes(out: Float32Array, modes: readonly Mode[], at: number, gain: number, attack = 0.0008): void {
  const start = Math.round(at * SAMPLE_RATE);
  const attackLength = Math.max(1, Math.round(attack * SAMPLE_RATE));
  for (const mode of modes) {
    const length = Math.min(out.length - start, attackLength + Math.ceil(mode.decay * 1.2 * SAMPLE_RATE));
    const angle = (TAU * mode.frequency) / SAMPLE_RATE;
    const turnCos = Math.cos(angle);
    const turnSin = Math.sin(angle);
    const fall = Math.exp(-LN_60DB / (mode.decay * SAMPLE_RATE));
    let sine = 0;
    let cosine = gain * mode.gain;
    for (let i = 0; i < length; i++) {
      out[start + i] += i < attackLength ? sine * Math.sin(((Math.PI / 2) * i) / attackLength) ** 2 : sine;
      const nextSine = sine * turnCos + cosine * turnSin;
      cosine = cosine * turnCos - sine * turnSin;
      sine = nextSine;
      if (i >= attackLength) {
        sine *= fall;
        cosine *= fall;
      }
    }
  }
}

export interface Grit {
  at?: number;
  duration: number;
  /** Grains per second at the start; they thin out towards the end. */
  density: number;
  gain: number;
  low: number;
  high: number;
}

/** Loose grit crushed under a sole: sparse, very short clicks of random pitch and size. */
export function addGrit(out: Float32Array, random: Random, grit: Grit): void {
  let time = 0;
  while (true) {
    time += -Math.log(1 - random.next()) / grit.density;
    if (time >= grit.duration) return;
    if (random.next() < time / grit.duration) continue;
    const start = Math.round(((grit.at ?? 0) + time) * SAMPLE_RATE);
    const frequency = grit.low * (grit.high / grit.low) ** random.next();
    const decay = random.range(0.0015, 0.006);
    const gain = grit.gain * (0.15 + 0.85 * random.next() ** 3);
    const length = Math.min(out.length - start, Math.ceil(decay * SAMPLE_RATE));
    const step = (TAU * frequency) / SAMPLE_RATE;
    for (let i = 0; i < length; i++) {
      out[start + i] += Math.sin(step * i) * gain * envelope(i / SAMPLE_RATE, 0.0002, decay);
    }
  }
}

export interface Whoosh {
  at?: number;
  duration: number;
  /** Where in the duration the loudest point sits, 0..1. */
  peak: number;
  /** Centre frequency at the start, the loudest point and the end. */
  frequencies: readonly [number, number, number];
  q: number;
  gain: number;
}

/** Air moving past: noise through a swept band. */
export function addWhoosh(out: Float32Array, random: Random, whoosh: Whoosh): void {
  const start = Math.round((whoosh.at ?? 0) * SAMPLE_RATE);
  const length = Math.min(out.length - start, Math.ceil(whoosh.duration * SAMPLE_RATE));
  const [first, middle, last] = whoosh.frequencies;
  const filter = new Filter(first, whoosh.q);
  let bandGain = 1;
  for (let i = 0; i < length; i++) {
    const t = i / length;
    const rising = t < whoosh.peak;
    const local = rising ? t / whoosh.peak : (t - whoosh.peak) / (1 - whoosh.peak);
    if (i % 32 === 0) {
      const frequency = rising ? first * (middle / first) ** local : middle * (last / middle) ** local;
      filter.set(frequency, whoosh.q);
      // Constant loudness while the band moves: a wider band lets more noise through.
      bandGain = Math.sqrt((SAMPLE_RATE * whoosh.q) / (Math.PI * frequency)) * 1.7;
    }
    filter.run(random.noise());
    const swell = rising ? Math.sin((Math.PI / 2) * local) ** 2 : Math.cos((Math.PI / 2) * local) ** 2;
    out[start + i] += filter.band * bandGain * whoosh.gain * swell;
  }
}

/**
 * Loudest 50 ms of a sound, RMS, ignoring deep bass the way the ear does.
 * Used to bring all variants of an effect to the same perceived level.
 */
function perceivedLevel(channel: Float32Array): number {
  const window = Math.min(channel.length, Math.round(0.05 * SAMPLE_RATE));
  const weighting = new Filter(130);
  const squares = new Float32Array(channel.length);
  let sum = 0;
  let loudest = 0;
  for (let i = 0; i < channel.length; i++) {
    weighting.run(channel[i]);
    squares[i] = weighting.high * weighting.high;
    sum += squares[i] - (i >= window ? squares[i - window] : 0);
    if (sum > loudest) loudest = sum;
  }
  return Math.sqrt(loudest / window);
}

/** Loudness shared by all baked sounds; the mixer sets levels relative to it. */
const BAKED_LEVEL = 0.2;

/** Finishes a one-shot: removes DC, fades the very ends to zero and sets the level. */
export function finalise(channels: Float32Array[]): Float32Array[] {
  const fadeIn = 24;
  const fadeOut = Math.round(0.008 * SAMPLE_RATE);
  for (const channel of channels) {
    const blocker = new Filter(28);
    const length = channel.length;
    for (let i = 0; i < length; i++) {
      blocker.run(channel[i]);
      channel[i] = blocker.high * Math.min(1, i / fadeIn, (length - 1 - i) / fadeOut);
    }
  }
  return normalise(channels);
}

/** Finishes a loop: no fades, and the DC filter is already settled when the loop begins, so the seam stays intact. */
export function finaliseLoop(channels: Float32Array[]): Float32Array[] {
  for (const channel of channels) {
    const blocker = new Filter(28);
    for (let i = Math.max(0, channel.length - SAMPLE_RATE); i < channel.length; i++) blocker.run(channel[i]);
    for (let i = 0; i < channel.length; i++) {
      blocker.run(channel[i]);
      channel[i] = blocker.high;
    }
  }
  return normalise(channels);
}

/** One gain for all channels, so the stereo image is kept. */
function normalise(channels: Float32Array[]): Float32Array[] {
  let loudness = 0;
  let peak = 0;
  for (const channel of channels) {
    loudness = Math.max(loudness, perceivedLevel(channel));
    for (const sample of channel) peak = Math.max(peak, Math.abs(sample));
  }
  const gain = Math.min(BAKED_LEVEL / (loudness + 1e-9), 0.98 / (peak + 1e-9));
  for (const channel of channels) for (let i = 0; i < channel.length; i++) channel[i] *= gain;
  return channels;
}

/** Turns `loopLength + overlap` samples of noise into a loop by cross-fading the overlap into the start. */
export function makeSeamless(source: Float32Array, loopLength: number): Float32Array {
  const overlap = source.length - loopLength;
  const out = source.slice(0, loopLength);
  for (let i = 0; i < overlap; i++) {
    const t = ((i / overlap) * Math.PI) / 2;
    out[i] = source[i] * Math.sin(t) + source[loopLength + i] * Math.cos(t);
  }
  return out;
}

/** Slow random curve that repeats after `length` samples, between 0 and 1. */
export function periodicDrift(length: number, points: number, random: Random): Float32Array {
  const knots = Array.from({ length: points }, () => random.next());
  const out = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    const position = (i / length) * points;
    const index = Math.floor(position);
    const t = position - index;
    const smooth = t * t * (3 - 2 * t);
    out[i] = lerp(knots[index % points], knots[(index + 1) % points], smooth);
  }
  return out;
}
