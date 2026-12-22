import { createRandom } from '../util/math';
import type { SoundBuffers } from './buffers';
import { Voice, type Bus, type VoiceOptions } from './Voice';

/** More simultaneous one-shots than this only turn into mush; a normal run peaks at about ten. */
const MAX_ONE_SHOTS = 20;

/** Everything a sound recipe needs: context, raw material, variation and the pool of live voices. */
export class SoundKit {
  /** Few, quickly falling harmonics: rounder than a triangle, warmer than a sine. */
  readonly warmWave: PeriodicWave;
  readonly random: () => number;

  private voices: Voice[] = [];
  private readonly lastPick = new Map<readonly unknown[], number>();

  constructor(
    readonly context: BaseAudioContext,
    readonly buffers: SoundBuffers,
    seed = 12,
  ) {
    this.random = createRandom(seed);
    const harmonics = [0, 1, 0.34, 0.2, 0.075, 0.05, 0.02, 0.012];
    this.warmWave = context.createPeriodicWave(new Float32Array(harmonics.length), new Float32Array(harmonics));
  }

  voice(bus: Bus, t: number, options?: VoiceOptions): Voice {
    const voice = new Voice(this, bus, t, options);
    if (!voice.keep) this.makeRoom(t);
    this.voices.push(voice);
    return voice;
  }

  /** Unplugs voices that have finished sounding. */
  sweep(): void {
    const now = this.context.currentTime;
    let kept = 0;
    for (const voice of this.voices) {
      if (voice.end < now) voice.disconnect();
      else this.voices[kept++] = voice;
    }
    this.voices.length = kept;
  }

  /** Random factor around 1, e.g. `vary(0.05)` is 0.95 .. 1.05. */
  vary(spread: number): number {
    return 1 + (this.random() * 2 - 1) * spread;
  }

  between(min: number, max: number): number {
    return min + (max - min) * this.random();
  }

  /** Random element, but never the same one twice in a row. */
  pick<T>(list: readonly T[]): T {
    const last = this.lastPick.get(list);
    let index = Math.floor(this.random() * (last === undefined ? list.length : list.length - 1));
    if (last !== undefined && index >= last) index++;
    this.lastPick.set(list, index);
    return list[index];
  }

  /** At the limit, the oldest one-shot makes way for a new one with a very short fade. */
  private makeRoom(t: number): void {
    let count = 0;
    let oldest: Voice | undefined;
    for (const voice of this.voices) {
      if (voice.keep || voice.released || voice.end <= t) continue;
      oldest ??= voice;
      count++;
    }
    if (count >= MAX_ONE_SHOTS) oldest?.release(t, 0.004);
  }
}
