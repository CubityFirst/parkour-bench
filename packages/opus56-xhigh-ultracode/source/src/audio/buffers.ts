import { clamp, createRandom, lerp, TAU } from '../util/math';

type Random = () => number;

/** One decaying partial of a struck object. */
interface Mode {
  frequency: number;
  gain: number;
  /** Time constant of the decay in seconds. */
  decay: number;
}

/**
 * The raw material of every sound. Noise is shaped by filters and envelopes when it is played; struck
 * objects (roof deck, glass, bells) are rendered once from their vibration modes, because dozens of
 * partials are what separates "metal" from "beep" and would be wasteful as live oscillators.
 */
export interface SoundBuffers {
  /** Mono white noise: contacts, breath, hiss. */
  white: AudioBuffer;
  /** Mono crackle of tiny grains: dust under a sole, friction. */
  grit: AudioBuffer;
  /** Stereo pink noise: air and cloth. */
  air: AudioBuffer;
  /** Stereo brown noise: distant rumble, body weight. */
  rumble: AudioBuffer;
  /** Hollow sheet-metal deck, struck in different places. */
  deck: AudioBuffer[];
  /** Laminated glass, struck in different places. */
  pane: AudioBuffer[];
  /** Small steel parts: trolley, carabiner. */
  clank: AudioBuffer[];
  /** The zip-line cable after the load comes off. */
  cable: AudioBuffer;
  /** Tower bell with its strike note at BELL_PITCH. */
  bell: AudioBuffer;
  /** Small hand bell with its strike note at CHIME_PITCH. */
  chime: AudioBuffer;
  /** Impulse response of the open space between the towers. */
  space: AudioBuffer;
}

/** D4 and D6: everything tuned in the game lives in D major. */
export const BELL_PITCH = 293.66;
export const CHIME_PITCH = 1174.66;

/** Fixed, because the buffers exist before the context they are played in. */
export const SAMPLE_RATE = 48000;

/** Takes a noticeable moment, but needs no user gesture: done while the game is loading. */
export function createSoundBuffers(): SoundBuffers {
  const context = new OfflineAudioContext(1, 1, SAMPLE_RATE);
  const random = createRandom(7);
  return {
    white: noiseLoop(context, 1, 2.5, 0.2, (data) => fillWhite(data, random)),
    grit: noiseLoop(context, 1, 3, 0.12, (data) => fillGrit(data, context.sampleRate, random)),
    air: noiseLoop(context, 2, 6, 0.2, (data) => fillPink(data, random)),
    rumble: noiseLoop(context, 2, 6, 0.2, (data) => fillBrown(data, random)),
    deck: strikes(5, random, (x, y) =>
      renderModes(
        context,
        0.6,
        plateModes({ lowest: 118, aspect: 1.72, x, y, brightness: 900, sustain: 0.078, damping: 0.55 }),
      ),
    ),
    pane: strikes(4, random, (x, y) =>
      renderModes(
        context,
        0.3,
        plateModes({ lowest: 342, aspect: 1.31, x, y, brightness: 2600, sustain: 0.042, damping: 0.3 }),
      ),
    ),
    clank: strikes(4, random, (x, y) =>
      renderModes(context, 0.5, [
        ...barModes(1420 + 260 * x, 0.085, 1),
        ...plateModes({ lowest: 610, aspect: 1.45, x, y, brightness: 3400, sustain: 0.05, damping: 0.35 }),
      ]),
    ),
    cable: renderModes(context, 1.4, stringModes(58, 0.3)),
    bell: renderModes(context, 6, bellModes()),
    chime: renderModes(context, 2.2, chimeModes()),
    space: renderSpace(context, random),
  };
}

// ---------------------------------------------------------------------- noise

/** Fills one buffer channel per call, then hides the loop seam and brings it to a known loudness. */
function noiseLoop(
  context: BaseAudioContext,
  channels: number,
  seconds: number,
  rms: number,
  fill: (data: Float32Array) => void,
): AudioBuffer {
  const length = Math.floor(seconds * context.sampleRate);
  const seam = Math.floor(0.05 * context.sampleRate);
  const buffer = context.createBuffer(channels, length, context.sampleRate);
  const raw = new Float32Array(length + seam);
  for (let channel = 0; channel < channels; channel++) {
    raw.fill(0);
    fill(raw);
    const data = buffer.getChannelData(channel);
    data.set(raw.subarray(0, length));
    // The noise that would have followed the end is blended into the start (equal power).
    for (let i = 0; i < seam; i++) {
      const t = i / seam;
      data[i] = raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t);
    }
    let mean = 0;
    for (let i = 0; i < length; i++) mean += data[i];
    mean /= length;
    let power = 0;
    for (let i = 0; i < length; i++) {
      data[i] -= mean;
      power += data[i] * data[i];
    }
    const scale = rms / Math.sqrt(power / length);
    for (let i = 0; i < length; i++) data[i] *= scale;
  }
  return buffer;
}

function fillWhite(data: Float32Array, random: Random): void {
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
}

/** Six leaky integrators whose sum falls off by 3 dB per octave (Paul Kellet's coefficients). */
function fillPink(data: Float32Array, random: Random): void {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  for (let i = 0; i < data.length; i++) {
    const white = random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] = b0 + b1 + b2 + b3 + b4 + b5 + white * 0.5362;
  }
}

function fillBrown(data: Float32Array, random: Random): void {
  let level = 0;
  for (let i = 0; i < data.length; i++) {
    level = level * 0.997 + (random() * 2 - 1) * 0.05;
    data[i] = level;
  }
}

/** Sparse grains of very different size: a few loud ones, many faint ones. */
function fillGrit(data: Float32Array, sampleRate: number, random: Random): void {
  const grains = Math.floor((data.length / sampleRate) * 2600);
  for (let grain = 0; grain < grains; grain++) {
    const start = Math.floor(random() * data.length);
    const size = Math.pow(random(), 3) * 0.8;
    const decay = Math.exp(-1 / (lerp(0.0002, 0.0011, random()) * sampleRate));
    let envelope = 0.14 + size;
    for (let i = start; i < data.length && envelope > 0.004; i++) {
      data[i] += (random() * 2 - 1) * envelope;
      envelope *= decay;
    }
  }
}

// ------------------------------------------------------------- struck objects

/** Renders the same object struck in `count` different places. */
function strikes(count: number, random: Random, render: (x: number, y: number) => AudioBuffer): AudioBuffer[] {
  return Array.from({ length: count }, () => render(lerp(0.14, 0.5, random()), lerp(0.14, 0.5, random())));
}

/** Sums decaying sines (as two-term recurrences, so there is no sin() per sample); peak becomes 1. */
function renderModes(context: BaseAudioContext, seconds: number, modes: Mode[]): AudioBuffer {
  const rate = context.sampleRate;
  const length = Math.ceil(seconds * rate);
  const buffer = context.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (const { frequency, gain, decay } of modes) {
    if (frequency > rate * 0.42) continue;
    const omega = (TAU * frequency) / rate;
    const radius = Math.exp(-1 / (decay * rate));
    const a = 2 * radius * Math.cos(omega);
    const b = radius * radius;
    const audible = Math.min(length, Math.ceil(decay * 9 * rate));
    let previous = (-gain * Math.sin(omega)) / radius;
    let current = 0;
    for (let i = 0; i < audible; i++) {
      data[i] += current;
      const next = a * current - b * previous;
      previous = current;
      current = next;
    }
  }
  let peak = 1e-9;
  for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i]));
  const fade = Math.floor(length * 0.15);
  for (let i = 0; i < length; i++) data[i] *= clamp((length - 1 - i) / fade, 0, 1) / peak;
  return buffer;
}

/** Vibration modes of a rectangular plate. Where it is struck decides which of them sound. */
function plateModes(plate: {
  lowest: number;
  aspect: number;
  x: number;
  y: number;
  /** Frequency above which a soft sole no longer excites the plate. */
  brightness: number;
  sustain: number;
  /** How much faster high modes die away. */
  damping: number;
}): Mode[] {
  const { lowest, aspect, x, y, brightness, sustain, damping } = plate;
  const modes: Mode[] = [];
  for (let m = 1; m <= 7; m++) {
    for (let n = 1; n <= 6; n++) {
      const frequency = (lowest * (m * m + (n * aspect) ** 2)) / (1 + aspect * aspect);
      modes.push({
        frequency,
        gain: (Math.sin(m * Math.PI * x) * Math.sin(n * Math.PI * y)) / (1 + (frequency / brightness) ** 2),
        decay: sustain * Math.pow(lowest / frequency, damping),
      });
    }
  }
  return modes;
}

/** Free bar, e.g. a carabiner. */
function barModes(lowest: number, sustain: number, gain: number): Mode[] {
  return [1, 2.756, 5.404, 8.933].map((ratio, i) => ({
    frequency: lowest * ratio,
    gain: gain / (1 + i * 0.7),
    decay: sustain / (1 + i * 0.8),
  }));
}

/** Slack steel cable: harmonics stretched by stiffness, plucked near one end. */
function stringModes(lowest: number, sustain: number): Mode[] {
  return Array.from({ length: 30 }, (_, i) => {
    const n = i + 1;
    return {
      frequency: lowest * n * Math.sqrt(1 + 0.0011 * n * n),
      gain: Math.sin(n * Math.PI * 0.09) / n,
      decay: sustain / (1 + 0.16 * n),
    };
  });
}

/**
 * Tower bell. Historic bells carry a minor third, which sounds mournful; this one is tuned like a
 * modern major-third bell. Slightly split partials give the slow beating of a real casting.
 */
function bellModes(): Mode[] {
  const partials: [ratio: number, gain: number, decay: number, split: number][] = [
    [0.5, 0.5, 1.9, 0.0011],
    [1, 0.62, 1.25, 0.0009],
    [1.25, 0.34, 0.9, 0.0012],
    [1.5, 0.16, 0.6, 0],
    [2, 0.6, 0.72, 0.0007],
    [2.51, 0.17, 0.4, 0],
    [3.01, 0.24, 0.36, 0.001],
    [4.12, 0.14, 0.2, 0],
    [5.38, 0.08, 0.12, 0],
    [6.75, 0.05, 0.07, 0],
  ];
  return partials.flatMap(([ratio, gain, decay, split]) => {
    const frequency = BELL_PITCH * ratio;
    if (split === 0) return [{ frequency, gain, decay }];
    return [
      { frequency: frequency * (1 - split), gain: gain * 0.58, decay },
      { frequency: frequency * (1 + split), gain: gain * 0.42, decay: decay * 0.9 },
    ];
  });
}

function chimeModes(): Mode[] {
  const partials: [ratio: number, gain: number, decay: number][] = [
    [0.5, 0.2, 0.32],
    [1, 1, 0.3],
    [2.003, 0.24, 0.17],
    [3.01, 0.09, 0.1],
    [4.17, 0.06, 0.07],
    [5.43, 0.035, 0.045],
  ];
  return partials.map(([ratio, gain, decay]) => ({ frequency: CHIME_PITCH * ratio, gain, decay }));
}

// ---------------------------------------------------------------------- space

/** Open air between towers: nothing at first, a few facade echoes, then a thin, darkening tail. */
function renderSpace(context: BaseAudioContext, random: Random): AudioBuffer {
  const rate = context.sampleRate;
  const length = Math.floor(1.9 * rate);
  const buffer = context.createBuffer(2, length, rate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let echo = 0; echo < 9; echo++) {
      const delay = lerp(0.028, 0.23, (echo + random() * 0.8) / 9);
      const spread = Math.floor(lerp(0.0015, 0.007, echo / 9) * rate);
      const gain = 0.85 * Math.exp(-delay / 0.13);
      const start = Math.floor(delay * rate);
      for (let i = 0; i < spread; i++) data[start + i] += (random() * 2 - 1) * gain * (1 - i / spread);
    }
    const onset = Math.floor(0.045 * rate);
    for (let i = onset; i < length; i++) {
      const t = (i - onset) / rate;
      const rise = Math.min(1, t / 0.06);
      data[i] += (random() * 2 - 1) * 0.16 * rise * Math.exp(-t / 0.29);
    }
    // One-pole low-pass that closes over time: air and distance swallow the highs first.
    let state = 0;
    for (let i = 0; i < length; i++) {
      const cutoff = lerp(4200, 700, Math.min(1, i / rate / 0.9));
      state += (data[i] - state) * (1 - Math.exp((-TAU * cutoff) / rate));
      data[i] = state * clamp((length - 1 - i) / (0.2 * length), 0, 1);
    }
  }
  return buffer;
}
