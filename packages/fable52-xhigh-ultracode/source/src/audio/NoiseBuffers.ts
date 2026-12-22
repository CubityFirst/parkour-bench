/**
 * The two noise sources every noise-based sound is carved from. They are generated once
 * and shared: one-shots read short stretches, the continuous layers loop them.
 *
 *  - white: mono, dry and gritty - steps, scuffs, slaps, the slide scrape;
 *  - pink: stereo, soft and airy - wind, ambience, whooshes.
 *
 * Generating the samples takes about ten milliseconds and needs no AudioContext, so it can
 * be done ahead of the user gesture that sound has to wait for (`generateNoise`); turning
 * them into buffers once the context exists is a plain copy (`createNoiseBuffers`).
 */
export type NoiseColor = 'white' | 'pink';

export interface NoiseBuffers {
  white: AudioBuffer;
  pink: AudioBuffer;
}

/** The samples of both noise sources, for one sample rate. */
export interface NoiseSamples {
  sampleRate: number;
  white: Float32Array;
  pinkLeft: Float32Array;
  pinkRight: Float32Array;
}

/** Length of both buffers: long enough that a loop is not heard as a repeating pattern. */
export const NOISE_SECONDS = 2;

/** Each pink channel is scaled to this RMS level so recipe levels do not depend on the random draw. */
const PINK_RMS = 0.25;
/** Content below this frequency is removed from the pink noise. */
const RUMBLE_CUTOFF_HZ = 30;
/**
 * Share of the side signal in the two pink channels: 0 would be mono, 1 two unrelated channels.
 * At 0.6 the channels stay about half correlated - wide enough to feel like open air without
 * pulling apart on headphones.
 */
const STEREO_WIDTH = 0.6;

/** Generates both noise sources for a context that runs at `sampleRate`. */
export function generateNoise(sampleRate: number): NoiseSamples {
  const length = Math.floor(sampleRate * NOISE_SECONDS);

  const white = new Float32Array(length);
  fillWhite(white);

  // Left and right share a centre signal and differ by a quieter side signal.
  const centre = createPinkNoise(length, sampleRate);
  const side = createPinkNoise(length, sampleRate);
  const pinkLeft = new Float32Array(length);
  const pinkRight = new Float32Array(length);
  // Centre and side are unrelated, so their powers add: this keeps each channel at PINK_RMS.
  const scale = 1 / Math.sqrt(1 + STEREO_WIDTH * STEREO_WIDTH);
  for (let i = 0; i < length; i++) {
    pinkLeft[i] = (centre[i] + STEREO_WIDTH * side[i]) * scale;
    pinkRight[i] = (centre[i] - STEREO_WIDTH * side[i]) * scale;
  }
  return { sampleRate, white, pinkLeft, pinkRight };
}

/**
 * The noise buffers of a context. Samples generated ahead of time are used when they were
 * made for the rate this context runs at; otherwise they are generated here.
 */
export function createNoiseBuffers(context: BaseAudioContext, prepared: NoiseSamples | null = null): NoiseBuffers {
  const samples = prepared !== null && prepared.sampleRate === context.sampleRate ? prepared : generateNoise(context.sampleRate);

  const white = context.createBuffer(1, samples.white.length, samples.sampleRate);
  white.getChannelData(0).set(samples.white);
  const pink = context.createBuffer(2, samples.pinkLeft.length, samples.sampleRate);
  pink.getChannelData(0).set(samples.pinkLeft);
  pink.getChannelData(1).set(samples.pinkRight);
  return { white, pink };
}

function fillWhite(samples: Float32Array): void {
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
}

/** One channel of seamlessly looping pink noise at PINK_RMS. */
function createPinkNoise(length: number, sampleRate: number): Float32Array {
  const white = new Float32Array(length);
  fillWhite(white);
  const samples = new Float32Array(length);

  // One-pole high-pass. Pink noise carries a lot of energy below hearing; left in, it would only
  // eat headroom and turn into random thumps under short envelopes.
  const highPass = 1 - (2 * Math.PI * RUMBLE_CUTOFF_HZ) / sampleRate;
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  let previousPink = 0;
  let filtered = 0;

  // Two passes over the same white input: the second starts from the filter state the first one
  // ended in, so the pass that is kept is periodic and loops without a seam.
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 0; i < length; i++) {
      const w = white[i];
      // Paul Kellett's pinking filter: -3 dB per octave to within about half a decibel.
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852;
      b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.016898;
      const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
      b6 = w * 0.115926;

      filtered = pink - previousPink + highPass * filtered;
      previousPink = pink;
      samples[i] = filtered;
    }
  }

  let sumOfSquares = 0;
  for (let i = 0; i < length; i++) sumOfSquares += samples[i] * samples[i];
  const scale = PINK_RMS / Math.sqrt(sumOfSquares / length);
  for (let i = 0; i < length; i++) samples[i] *= scale;
  return samples;
}
