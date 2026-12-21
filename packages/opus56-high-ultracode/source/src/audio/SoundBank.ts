import { Random, SAMPLE_RATE } from './Dsp.ts';
import * as Foley from './Foley.ts';
import * as Loops from './Loops.ts';
import * as Tones from './Tones.ts';

/** name -> [variant count, painter]. The order is the baking order: the long loops come first, while the page is still loading. */
const RECIPES = {
  windLoop: [1, () => Loops.windLoop(11)],
  scrapeLoop: [1, () => Loops.scrapeLoop(23)],
  zipLoop: [1, () => Loops.zipLoop(37)],
  cityLoop: [1, () => Loops.cityLoop(53)],
  uiClick: [1, Tones.uiClick],
  uiHover: [1, Tones.uiHover],
  jog: [8, (random: Random) => Foley.roofStep(random, 0)],
  sprint: [8, (random: Random) => Foley.roofStep(random, 1)],
  jump: [4, Foley.jumpOff],
  softLanding: [4, Foley.softLanding],
  hardLanding: [3, Foley.hardLanding],
  metalStep: [7, Foley.metalStep],
  wallStep: [6, Foley.wallStep],
  slideStart: [3, Foley.slideStart],
  slideEnd: [2, Foley.slideEnd],
  vault: [3, Foley.vault],
  mantle: [2, Foley.mantle],
  zipAttach: [1, Foley.zipAttach],
  zipRelease: [1, Foley.zipRelease],
  checkpoint: [1, Tones.checkpointChime],
  fall: [1, Tones.fallRush],
  respawn: [1, Tones.respawnBreath],
  finish: [1, Tones.finishChime],
  horn: [3, Tones.distantHorn],
  roofReflections: [1, Tones.roofReflections],
  hall: [1, (random: Random) => Tones.reverbTail(random, 1.7, 5200)],
} as const satisfies Record<string, readonly [number, (random: Random) => Float32Array[]]>;

export type SoundName = keyof typeof RECIPES;

/** Paints the sound effects one at a time, so the work can be spread over several idle moments. */
export class SoundBank {
  private readonly sounds = new Map<SoundName, AudioBuffer[]>();
  private readonly queue: { name: SoundName; variant: number }[] = [];

  constructor() {
    for (const name of Object.keys(RECIPES) as SoundName[]) {
      for (let variant = 0; variant < RECIPES[name][0]; variant++) this.queue.push({ name, variant });
    }
  }

  get complete(): boolean {
    return this.queue.length === 0;
  }

  /** Paints sounds until `budget` milliseconds have passed; at least one per call. */
  bake(budget: number): void {
    const end = performance.now() + budget;
    do {
      const next = this.queue.shift();
      if (!next) return;
      const paint = RECIPES[next.name][1];
      const channels = paint(new Random(this.seedFor(next.name) + next.variant * 7919));
      const buffer = new AudioBuffer({ length: channels[0].length, numberOfChannels: channels.length, sampleRate: SAMPLE_RATE });
      channels.forEach((channel, index) => buffer.copyToChannel(channel as Float32Array<ArrayBuffer>, index));
      const variants = this.sounds.get(next.name);
      if (variants) variants.push(buffer);
      else this.sounds.set(next.name, [buffer]);
    } while (performance.now() < end);
  }

  get(name: SoundName): readonly AudioBuffer[] | undefined {
    return this.sounds.get(name);
  }

  private seedFor(name: string): number {
    let hash = 2166136261;
    for (let i = 0; i < name.length; i++) hash = Math.imul(hash ^ name.charCodeAt(i), 16777619);
    return hash >>> 0;
  }
}
