/**
 * Noise source material. Rendered once per sample rate and shared by every sound, so a footstep
 * costs a handful of nodes rather than a buffer fill. The content is seeded, which makes offline
 * renders of the same sound identical from run to run.
 *
 * The buffers are not tied to an audio context, so one bank can feed several contexts.
 */
import { createRng } from '../core/math';

const WHITE_SECONDS = 2;
/** Long enough that the filtered loop is never heard to repeat. */
const PINK_SECONDS = 8;
/** RMS of each pink channel; leaves about 12 dB of headroom for its peaks inside -1..1. */
const PINK_RMS = 0.25;
/**
 * Amount of a common third stream mixed into both pink channels. Fully independent channels sound
 * like two separate noises, one in each ear; this much shared signal (a correlation of about a
 * quarter between left and right) keeps the image wide but whole.
 */
const PINK_SHARED = 0.6;
/** The pink filters are run this long before recording, so the loop starts from their steady state. */
const PINK_SETTLE_SECONDS = 0.5;
const LOOP_BLEND_SECONDS = 0.05;

const CRUNCH_SECONDS = 0.14;
const CRUNCH_VARIANTS = 4;
const CRUNCH_GRAINS = 14;
const CRUNCH_GRAIN_ATTACK_SECONDS = 0.0006;
const CRUNCH_TAIL_FADE_SECONDS = 0.006;

/** RMS of the white buffer (uniform samples in -1..1). */
export const WHITE_RMS = 1 / Math.sqrt(3);

export class NoiseBank {
  /** Mono white noise, uniform in -1..1. Loops seamlessly from any offset. */
  readonly white: AudioBuffer;
  /** Two-channel pink noise, mostly decorrelated between left and right. Loops seamlessly. */
  readonly pinkStereo: AudioBuffer;
  /** Short grainy bursts with their envelope baked in (peak 1): gravel underfoot, grit in a scrape. */
  readonly crunches: readonly AudioBuffer[];

  constructor(readonly sampleRate: number, seed = 1545295625) {
    const random = createRng(seed);

    const whiteLength = Math.round(WHITE_SECONDS * sampleRate);
    this.white = new AudioBuffer({ length: whiteLength, numberOfChannels: 1, sampleRate });
    const white = this.white.getChannelData(0);
    for (let i = 0; i < whiteLength; i++) white[i] = random() * 2 - 1;

    const pinkLength = Math.round(PINK_SECONDS * sampleRate);
    const left = renderPinkLoop(random, pinkLength, sampleRate);
    const right = renderPinkLoop(random, pinkLength, sampleRate);
    const shared = renderPinkLoop(random, pinkLength, sampleRate);
    for (let i = 0; i < pinkLength; i++) {
      const common = shared[i] * PINK_SHARED;
      left[i] += common;
      right[i] += common;
    }
    scaleToRms(left, PINK_RMS);
    scaleToRms(right, PINK_RMS);
    this.pinkStereo = new AudioBuffer({ length: pinkLength, numberOfChannels: 2, sampleRate });
    this.pinkStereo.getChannelData(0).set(left);
    this.pinkStereo.getChannelData(1).set(right);

    const crunches: AudioBuffer[] = [];
    for (let variant = 0; variant < CRUNCH_VARIANTS; variant++) {
      const samples = renderCrunch(random, sampleRate);
      const buffer = new AudioBuffer({ length: samples.length, numberOfChannels: 1, sampleRate });
      buffer.getChannelData(0).set(samples);
      crunches.push(buffer);
    }
    this.crunches = crunches;
  }
}

/**
 * Pink (1/f) noise from Paul Kellet's filter bank, made loopable: the stream runs past the loop
 * length and that overrun is cross-faded into the head, so the last sample leads into the first.
 */
function renderPinkLoop(random: () => number, length: number, sampleRate: number): Float32Array {
  const blend = Math.round(LOOP_BLEND_SECONDS * sampleRate);
  const settle = Math.round(PINK_SETTLE_SECONDS * sampleRate);
  const stream = new Float32Array(length + blend);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = -settle; i < stream.length; i++) {
    const white = random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.969 * b2 + white * 0.153852;
    b3 = 0.8665 * b3 + white * 0.3104856;
    b4 = 0.55 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.016898;
    if (i >= 0) stream[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
    b6 = white * 0.115926;
  }

  const loop = stream.subarray(0, length);
  for (let i = 0; i < blend; i++) {
    // Equal-power weights: the two segments are uncorrelated, so their powers add.
    const phase = (i / blend) * (Math.PI / 2);
    loop[i] = loop[i] * Math.sin(phase) + stream[length + i] * Math.cos(phase);
  }
  return loop;
}

function scaleToRms(samples: Float32Array, rms: number): void {
  let sumOfSquares = 0;
  for (let i = 0; i < samples.length; i++) sumOfSquares += samples[i] * samples[i];
  const scale = rms / Math.sqrt(sumOfSquares / samples.length);
  for (let i = 0; i < samples.length; i++) samples[i] *= scale;
}

/**
 * A crunch: a scatter of very short noise grains, crowded toward the start (the sole biting in)
 * and thinning out as the weight settles. Each grain gets its own brightness, like stones of
 * different sizes.
 */
function renderCrunch(random: () => number, sampleRate: number): Float32Array {
  const length = Math.round(CRUNCH_SECONDS * sampleRate);
  const samples = new Float32Array(length);
  const attackSamples = Math.max(1, CRUNCH_GRAIN_ATTACK_SECONDS * sampleRate);

  for (let grain = 0; grain < CRUNCH_GRAINS; grain++) {
    // The first grain always sits at the very start so the crunch lands with the foot.
    const position = grain === 0 ? 0 : Math.pow(random(), 2.2) * 0.8;
    const start = Math.floor(position * length);
    const level = (1 - position) * (0.4 + 0.6 * random());
    const decaySamples = (0.002 + 0.006 * random()) * sampleRate;
    const smoothing = 0.25 + 0.6 * random();
    const grainLength = Math.min(length - start, Math.ceil(decaySamples * 7));
    let lowPassed = 0;
    for (let i = 0; i < grainLength; i++) {
      lowPassed += smoothing * (random() * 2 - 1 - lowPassed);
      const attack = Math.min(1, i / attackSamples);
      samples[start + i] += lowPassed * level * attack * Math.exp(-i / decaySamples);
    }
  }

  const fade = Math.round(CRUNCH_TAIL_FADE_SECONDS * sampleRate);
  let peak = 0;
  for (let i = 0; i < length; i++) {
    if (i >= length - fade) samples[i] *= (length - 1 - i) / fade;
    peak = Math.max(peak, Math.abs(samples[i]));
  }
  if (peak > 0) for (let i = 0; i < length; i++) samples[i] /= peak;
  return samples;
}
