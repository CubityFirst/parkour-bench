/**
 * The building blocks every one-shot is made of: a sine `tone` (thumps, ringing modes, chime
 * notes), a filtered noise `burst` (scuffs, pats, whooshes) and a baked `crunch` (gravel, grit).
 *
 * Levels are amplitudes at the top of the envelope: peak for a tone, RMS for noise, measured
 * after the filter. Decay is the time from that top down to -60 dB.
 */
import { clamp } from '../core/math';
import { glide, shapeEnvelope } from './Automation';
import { WHITE_RMS } from './NoiseBank';
import type { NoiseBank } from './NoiseBank';
import type { Voice } from './Voice';

/** What a sound needs besides its voice. */
export interface SynthKit {
  readonly context: BaseAudioContext;
  readonly noise: NoiseBank;
  /** Uniform 0..1: the source of every variation between two plays of the same sound. */
  readonly random: () => number;
}

export interface ToneSpec {
  hz: number;
  /** Frequency reached after `glide` seconds, for a pitch that falls or rises (default: steady). */
  hzEnd?: number;
  /** Duration of that pitch change (default: the whole length of the tone). */
  glide?: number;
  level: number;
  attack: number;
  decay: number;
}

export type NoiseFilter = 'lowpass' | 'bandpass' | 'highpass';

export interface BurstSpec {
  filter: NoiseFilter;
  hz: number;
  /** Band-pass: centre frequency over bandwidth. Low- and high-pass: resonance in dB (see FLAT). */
  q: number;
  /** Frequency the filter has moved to by the end of the burst (default: it stays put). */
  hzEnd?: number;
  level: number;
  attack: number;
  decay: number;
}

/** Resonance of a low- or high-pass with no peak at its cutoff (a Butterworth response). */
export const FLAT = -3;

/** A random factor within plus or minus `amount` of 1. */
export function vary(kit: SynthKit, amount: number): number {
  return 1 + (kit.random() * 2 - 1) * amount;
}

/** A sine with an envelope: steady for a ringing mode or a note, gliding down for a thump. */
export function tone(voice: Voice, destination: AudioNode, time: number, spec: ToneSpec): void {
  const envelope = voice.gain(0);
  const end = shapeEnvelope(envelope.gain, time, spec.level, spec.attack, spec.decay);
  const oscillator = voice.oscillator('sine', spec.hz, time, end);
  if (spec.hzEnd !== undefined) glide(oscillator.frequency, time, spec.hz, spec.hzEnd, spec.glide ?? end - time);
  oscillator.connect(envelope).connect(destination);
}

/**
 * White noise through one filter, with an envelope. Returns the filter, so a caller can give its
 * frequency a path of its own.
 */
export function burst(
  kit: SynthKit,
  voice: Voice,
  destination: AudioNode,
  time: number,
  spec: BurstSpec,
): BiquadFilterNode {
  // A sweeping band is levelled for the middle of its sweep.
  const centre = spec.hzEnd === undefined ? spec.hz : Math.sqrt(spec.hz * spec.hzEnd);
  const peak = spec.level * filteredNoiseMakeup(spec.filter, centre, spec.q, kit.context.sampleRate);
  const envelope = voice.gain(0);
  const end = shapeEnvelope(envelope.gain, time, peak, spec.attack, spec.decay);
  const filter = voice.filter(spec.filter, spec.hz, spec.q);
  if (spec.hzEnd !== undefined) glide(filter.frequency, time, spec.hz, spec.hzEnd, end - time);
  voice.noise(kit.noise.white, time, end, kit.random()).connect(filter).connect(envelope).connect(destination);
  return filter;
}

/**
 * One of the baked grain bursts through a band-pass. `level` is its peak before the filter and
 * `rate` its playback speed: slower is longer and coarser.
 */
export function crunch(
  kit: SynthKit,
  voice: Voice,
  destination: AudioNode,
  time: number,
  hz: number,
  q: number,
  level: number,
  rate: number,
): void {
  const variants = kit.noise.crunches;
  const buffer = variants[Math.min(variants.length - 1, Math.floor(kit.random() * variants.length))];
  if (!buffer) return;
  const filter = voice.filter('bandpass', hz, q);
  const trim = voice.gain(level);
  voice.sample(buffer, time, rate).connect(filter).connect(trim).connect(destination);
}

/**
 * Gain that brings white noise back to an RMS of 1 after the given filter. A filter passes only
 * a slice of the noise power, and how large a slice depends on the band and on the sample rate;
 * with this correction a level means the same thing for every burst on every device.
 */
function filteredNoiseMakeup(filter: NoiseFilter, hz: number, q: number, sampleRate: number): number {
  const nyquist = sampleRate / 2;
  let passband: number;
  if (filter === 'bandpass') {
    passband = (Math.PI / 2) * (hz / q);
  } else {
    // Equivalent noise bandwidth of a two-pole low-pass; a high-pass passes the rest.
    const lowBand = (Math.PI / 2) * hz * Math.pow(10, q / 20);
    passband = filter === 'lowpass' ? lowBand : nyquist - lowBand;
  }
  const passed = clamp(passband / nyquist, 0.001, 1);
  return 1 / (WHITE_RMS * Math.sqrt(passed));
}
