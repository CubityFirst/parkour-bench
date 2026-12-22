/**
 * Low level building blocks shared by the synth modules. Everything takes a BaseAudioContext so the
 * same code drives the live game and offline renders.
 */
import { mulberry32 } from '../core/math.ts';

/** Equal-tempered pitch of a MIDI note number (69 = A4 = 440 Hz). */
export const midiToHz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);

export interface NoiseBank {
  white: AudioBuffer;
  pink: AudioBuffer;
  brown: AudioBuffer;
  /** Spiky random amplitude envelope (0..1) that turns smooth noise into a gritty scrape. */
  grit: AudioBuffer;
}

type Fill = (data: Float32Array, random: () => number, rate: number) => void;

const fillWhite: Fill = (data, random) => {
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1;
};

/** Paul Kellet's pink noise filter. */
const fillPink: Fill = (data, random) => {
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < data.length; i++) {
    const white = random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
    b6 = white * 0.115926;
  }
};

/** Leaky integrator: deep rumble without a wandering DC offset. */
const fillBrown: Fill = (data, random) => {
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    last = (last + 0.02 * (random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
};

const fillGrit: Fill = (data, random, rate) => {
  let from = 0;
  let to = 0;
  let length = 1;
  let position = 0;
  for (let i = 0; i < data.length; i++) {
    if (position >= length) {
      from = to;
      to = random() ** 2.2;
      length = Math.floor(rate * (0.002 + random() * 0.009));
      position = 0;
    }
    data[i] = from + (to - from) * (position / length);
    position++;
  }
};

/**
 * A buffer that loops without a click: the material that would follow the end is crossfaded into the
 * start, so the last sample flows straight into the first.
 */
function loopableBuffer(ctx: BaseAudioContext, seconds: number, fill: Fill, random: () => number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const overlap = Math.floor(rate * 0.05);
  const raw = new Float32Array(length + overlap);
  fill(raw, random, rate);
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  data.set(raw.subarray(0, length));
  for (let i = 0; i < overlap; i++) {
    const t = i / overlap;
    data[i] = raw[i] * Math.sin((t * Math.PI) / 2) + raw[length + i] * Math.cos((t * Math.PI) / 2);
  }
  return buffer;
}

const banks = new WeakMap<BaseAudioContext, NoiseBank>();

/** The shared noise buffers of a context, generated on first use and reused by every sound. */
export function noiseBank(ctx: BaseAudioContext): NoiseBank {
  const existing = banks.get(ctx);
  if (existing) return existing;
  const random = mulberry32(0x5eed);
  const bank: NoiseBank = {
    white: loopableBuffer(ctx, 2, fillWhite, random),
    pink: loopableBuffer(ctx, 3, fillPink, random),
    brown: loopableBuffer(ctx, 4, fillBrown, random),
    grit: loopableBuffer(ctx, 2, fillGrit, random),
  };
  banks.set(ctx, bank);
  return bank;
}

/** A procedural outdoor-ish tail: a short pre-delay, then noise that darkens as it dies away. */
export function impulseResponse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const preDelay = Math.floor(rate * 0.014);
  const buffer = ctx.createBuffer(2, length, rate);
  const random = mulberry32(0x7a11);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let low = 0;
    for (let i = preDelay; i < length; i++) {
      const t = (i - preDelay) / (length - preDelay);
      low += (0.65 - 0.5 * t) * (random() * 2 - 1 - low);
      data[i] = low * (1 - t) ** 3;
    }
  }
  return buffer;
}

/** Transparent below `knee`, then bends smoothly toward a ceiling below full scale. */
export function softClipCurve(knee = 0.72, ceiling = 0.97): Float32Array<ArrayBuffer> {
  const size = 2049;
  const curve = new Float32Array(size);
  const span = ceiling - knee;
  for (let i = 0; i < size; i++) {
    const x = (i / (size - 1)) * 2 - 1;
    const a = Math.abs(x);
    const y = a <= knee ? a : knee + span * Math.tanh((a - knee) / span);
    curve[i] = Math.sign(x) * y;
  }
  return curve;
}
