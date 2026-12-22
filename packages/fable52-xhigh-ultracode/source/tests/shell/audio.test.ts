/**
 * Sound start-up, on the Web Audio mock: what is done while the game loads (`prepare`, no
 * AudioContext and no user gesture needed) and what is left for the gesture (`unlock`).
 * The noise all sounds are carved from takes about ten milliseconds to generate; that work
 * must not sit in the click that starts the first run.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { installMock, MockAudioContext, SAMPLE_RATE, uninstallMock, type MockBuffer } from './support/webAudioMock';
import { AudioManager } from '../../src/audio/AudioManager';
import { NOISE_SECONDS } from '../../src/audio/NoiseBuffers';
import type { Settings } from '../../src/game/Settings';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Any = any;

const settings = { values: { volume: 0.8 }, onChange: () => () => undefined } as unknown as Settings;
/** Every sample of noise costs at least one random number: white, and two pink channels built from two sources each. */
const NOISE_SAMPLES = SAMPLE_RATE * NOISE_SECONDS;

let manager: AudioManager;
let random: ReturnType<typeof vi.spyOn>;

function rms(samples: Float32Array): number {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}

function noiseOf(audio: AudioManager): { white: MockBuffer; pink: MockBuffer } {
  return (audio as Any).engine.noiseBuffers;
}

beforeEach(() => {
  installMock();
  MockAudioContext.instances.length = 0;
  manager = new AudioManager(settings);
  random = vi.spyOn(Math, 'random');
});

afterEach(() => {
  manager.dispose();
  uninstallMock();
  vi.restoreAllMocks();
});

describe('sound start-up', () => {
  it('generates the noise while loading, without an AudioContext', () => {
    manager.prepare();
    expect(random.mock.calls.length).toBeGreaterThanOrEqual(3 * NOISE_SAMPLES);
    expect(MockAudioContext.instances.length).toBe(0);
    // Asked again, it does not do the work twice.
    const calls = random.mock.calls.length;
    manager.prepare();
    expect(random.mock.calls.length).toBe(calls);
  });

  it('leaves the gesture only the context and a copy of the prepared noise', () => {
    manager.prepare();
    random.mockClear();
    manager.unlock();
    expect(MockAudioContext.instances.length).toBe(1);
    // The three continuous layers each pick a random place in the noise: nothing else.
    expect(random.mock.calls.length).toBeLessThan(100);

    const { white, pink } = noiseOf(manager);
    expect([white.numberOfChannels, white.length, white.sampleRate]).toEqual([1, NOISE_SAMPLES, SAMPLE_RATE]);
    expect([pink.numberOfChannels, pink.length, pink.sampleRate]).toEqual([2, NOISE_SAMPLES, SAMPLE_RATE]);
    // White noise spread evenly over -1..1 has an RMS of 1/sqrt(3); each pink channel is levelled to 0.25.
    expect(rms(white.getChannelData(0))).toBeCloseTo(1 / Math.sqrt(3), 2);
    expect(rms(pink.getChannelData(0))).toBeCloseTo(0.25, 2);
    expect(rms(pink.getChannelData(1))).toBeCloseTo(0.25, 2);
    // Stereo: the two channels are related but not the same.
    expect(pink.getChannelData(0).slice(0, 64)).not.toEqual(pink.getChannelData(1).slice(0, 64));
    // The prepared samples are handed over once and not kept.
    expect((manager as Any).preparedNoise).toBe(null);
  });

  it('still works without the preparation: the gesture then generates the noise itself', () => {
    manager.unlock();
    expect(random.mock.calls.length).toBeGreaterThanOrEqual(3 * NOISE_SAMPLES);
    expect(rms(noiseOf(manager).pink.getChannelData(0))).toBeCloseTo(0.25, 2);
  });

  it('makes its own noise for a context that runs at another rate than expected', () => {
    class OtherRateContext extends MockAudioContext {
      override readonly sampleRate = 44100;
    }
    (globalThis as Record<string, unknown>).AudioContext = OtherRateContext;
    manager.prepare();
    random.mockClear();
    manager.unlock();
    const { white, pink } = noiseOf(manager);
    expect([white.length, white.sampleRate]).toEqual([44100 * NOISE_SECONDS, 44100]);
    expect([pink.length, pink.sampleRate]).toEqual([44100 * NOISE_SECONDS, 44100]);
    expect(random.mock.calls.length).toBeGreaterThanOrEqual(3 * 44100 * NOISE_SECONDS);
    expect(rms(pink.getChannelData(1))).toBeCloseTo(0.25, 2);
  });

  it('prepares nothing once sound is running, or after it has been shut down', () => {
    manager.unlock();
    random.mockClear();
    manager.prepare();
    expect(random.mock.calls.length).toBe(0);
    manager.dispose();
    manager.prepare();
    expect(random.mock.calls.length).toBe(0);
    expect((manager as Any).preparedNoise).toBe(null);
  });
});
