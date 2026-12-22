import type { PlayerEvent } from '../player/PlayerState';
import type { SurfaceKind } from '../world/CollisionWorld';
import type { Voice, Voices } from './Voices';

type EventOf<T extends PlayerEvent['type']> = Extract<PlayerEvent, { type: T }>;

/** How something sounds when a shoe, a hand or a whole runner meets it. */
interface Surface {
  /** Strength of the low thud and of the scuff that goes with it. */
  thud: number;
  scuff: number;
  /** Centre of the scuff in Hz. */
  tone: number;
  /** Notes it rings with when struck: pitch in Hz, strength, seconds to die away. */
  ring: readonly (readonly [pitch: number, strength: number, decay: number])[];
}

// The rings are tuned to the same key as the checkpoint signal (see `Signals.ts`), so they never jar with it.
const SURFACES: Record<SurfaceKind, Surface> = {
  concrete: { thud: 1, scuff: 1, tone: 1000, ring: [] },
  metal: { thud: 0.75, scuff: 0.7, tone: 1700, ring: [[220, 0.3, 0.2], [659, 0.16, 0.15], [988, 0.1, 0.11], [1760, 0.05, 0.07]] },
  glass: { thud: 0.45, scuff: 0.45, tone: 2300, ring: [[740, 0.2, 0.06], [1760, 0.13, 0.045], [3136, 0.05, 0.03]] },
};
/** The side of a building: hollow panels, with less weight behind each step. */
const WALL: Surface = { thud: 0.55, scuff: 1.25, tone: 820, ring: [[196, 0.16, 0.07]] };

interface Contact {
  at?: number;
  /** Roughly 0 to 1.5: how hard it is. Heavier contacts are longer and deeper as well as louder. */
  force: number;
  /** Shifts everything up or down together, around 1. */
  pitch?: number;
  /** Shifts the scuff alone, around 1. */
  brightness?: number;
}

/** Every sound the runner's own body makes. */
export class Foley {
  /** Which side the wall is on during a wall run. */
  private wallSide: -1 | 1 = 1;
  /** Steps since anything else happened. */
  private streak = 0;
  private readonly weight = new Shuffle();
  private readonly pitch = new Shuffle();
  private readonly colour = new Shuffle();

  constructor(private readonly voices: Voices) {}

  handle(event: PlayerEvent): void {
    if (event.type === 'footstep') {
      this.streak++;
      this.footstep(event);
      return;
    }
    this.streak = 0;
    switch (event.type) {
      case 'jump':
        this.jump(event);
        break;
      case 'land':
        this.land(event);
        break;
      case 'slideStart':
        this.dropToSlide(event);
        break;
      case 'slideEnd':
        this.riseFromSlide();
        break;
      case 'wallRunStart':
        this.wallSide = event.side;
        this.brushWall(event);
        break;
      case 'vault':
        this.vault(event);
        break;
      case 'mantle':
        this.climb(event);
        break;
      case 'ziplineStart':
        this.catchCable();
        break;
      case 'ziplineEnd':
        this.leaveCable();
        break;
      case 'bump':
        this.bump(event);
        break;
      case 'wallRunEnd':
        break;
    }
  }

  // --- Feet ------------------------------------------------------------------------

  private footstep({ side, speed, surface, onWall }: EventOf<'footstep'>): void {
    const pace = clamp01((speed - 1) / 9.5);
    // The ear stops needing every step: a long stretch settles back a little until something else happens.
    const settle = 1 - 0.22 * Math.min(1, this.streak / 14);
    const level = (0.4 + 0.6 * pace) * (1 + 0.2 * this.weight.next()) * settle;
    const pitch = 1 + 0.09 * this.pitch.next() - side * 0.025;
    const brightness = (0.75 + 0.45 * pace) * (1 + 0.22 * this.colour.next());
    const ground = onWall ? WALL : SURFACES[surface];
    const pan = onWall ? this.wallSide * 0.4 + side * 0.08 : side * between(0.12, 0.22);

    this.voices.play({ level, pan, echo: 0.09 }, (voice) => {
      this.contact(voice, ground, { force: 0.5, pitch, brightness });
      // The ball of the foot rolls through after the strike, sooner and lighter the faster the run.
      voice.noise({
        at: 0.085 - 0.045 * pace + between(-0.006, 0.006), source: 'grit', from: ground.tone * brightness * 1.35, q: 0.9,
        peak: 0.16 * ground.scuff * between(0.5, 1), attack: 0.012, decay: 0.05,
      });
    });
  }

  /** A sole or a palm meeting a surface: a low thud, a knock small speakers can carry, a scuff and a tiny click. */
  private contact(voice: Voice, surface: Surface, { at = 0, force, pitch = 1, brightness = 1 }: Contact): void {
    const { thud, scuff, tone, ring } = surface;
    const heavy = clamp01(force - 0.5);
    voice.tone({
      at, from: 150 * pitch * (1 - 0.25 * heavy), to: 60 * pitch * (1 - 0.3 * heavy), glide: 0.05 + 0.04 * heavy,
      peak: 0.52 * thud * force, attack: 0.003, decay: 0.08 + 0.12 * heavy,
    });
    voice.tone({
      at, wave: 'triangle', from: 290 * pitch, to: 175 * pitch, glide: 0.03,
      peak: 0.27 * thud * force, attack: 0.0015, decay: 0.04 + 0.02 * heavy,
    });
    const centre = tone * brightness;
    voice.noise({
      at: at + 0.002, source: 'grit', from: centre * 1.15, to: centre * 0.75, q: 0.75,
      peak: scuff * force, attack: 0.004, decay: 0.055 + 0.05 * heavy,
    });
    voice.noise({ at, filter: 'highpass', from: 3400, peak: 0.12 * force * brightness, attack: 0.0007, decay: 0.008 });
    for (const [note, strength, decay] of ring) {
      // The same thing always rings at the same pitches; where it is struck decides which of them speak up.
      voice.tone({
        at, from: note * between(0.99, 1.01), peak: strength * force * between(0.35, 1),
        attack: 0.0015, decay: decay * (1 + heavy),
      });
    }
  }

  // --- Leaving and meeting the ground --------------------------------------------------

  private jump({ kind }: EventOf<'jump'>): void {
    switch (kind) {
      case 'ground':
        this.voices.play({ level: 0.8, echo: 0.08 }, (voice) => {
          this.contact(voice, SURFACES.concrete, { force: 0.42, pitch: between(1.05, 1.2), brightness: between(1, 1.25) });
          this.cloth(voice, { at: 0.02, strength: between(0.6, 1), length: 0.17 });
          this.breath(voice, { at: 0.015, strength: between(0.15, 0.7), length: between(0.1, 0.15) });
        });
        break;
      case 'wall':
        this.voices.play({ level: 0.95, pan: this.wallSide * 0.3, echo: 0.12 }, (voice) => {
          this.contact(voice, WALL, { force: 0.85, pitch: between(0.95, 1.08), brightness: between(1.1, 1.35) });
          this.cloth(voice, { at: 0.03, strength: 1, length: 0.22 });
          this.breath(voice, { at: 0.02, strength: between(0.5, 0.9), length: between(0.13, 0.18) });
        });
        break;
      case 'launch':
        this.voices.play({ level: 1, echo: 0.12 }, (voice) => {
          this.contact(voice, SURFACES.metal, { force: 0.95, pitch: 0.9 });
          // Two notes a few Hz apart beat against each other, which is what a board quivering on its springs does.
          for (const [from, to, peak] of [[118, 175, 0.42], [141, 201, 0.3]] as const) {
            voice.tone({ at: 0.012, wave: 'triangle', from, to, glide: 0.09, peak, attack: 0.012, decay: 0.34 });
          }
          voice.noise({ at: 0.015, source: 'grit', from: 2300, q: 2.5, peak: 0.3, attack: 0.004, decay: 0.16 });
          this.cloth(voice, { at: 0.06, strength: 1.5, length: 0.36 });
          this.breath(voice, { at: 0.05, strength: 0.8, length: 0.2 });
        });
        break;
      case 'zipline':
        this.voices.play({ level: 0.8, echo: 0.1 }, (voice) => {
          this.cloth(voice, { strength: 1.1, length: 0.24 });
          this.breath(voice, { at: 0.02, strength: between(0.5, 0.8), length: 0.16 });
        });
        break;
    }
  }

  private land({ impact, hard, surface }: EventOf<'land'>): void {
    // A step off a kerb is around 3, an ordinary jump 9, a drop that hurts 20 and more.
    const force = clamp01((impact - 3) / 18);
    const ground = SURFACES[surface];
    this.voices.play({ level: 0.75 + 0.55 * force, echo: 0.09 + 0.09 * force }, (voice) => {
      // Two feet never quite touch down together.
      const gap = between(0.016, 0.03);
      const pitch = between(0.92, 1.06);
      this.contact(voice, ground, { force: 0.62 + 0.75 * force, pitch, brightness: 0.95 });
      this.contact(voice, ground, { at: gap, force: 0.42 + 0.45 * force, pitch: pitch * 1.12, brightness: 1.15 });
      // The weight of the body arriving.
      voice.noise({
        at: 0.004, filter: 'lowpass', from: 420, to: 130, peak: 0.5 + 0.9 * force,
        attack: 0.006, decay: 0.1 + 0.14 * force,
      });
      this.cloth(voice, { at: 0.03, strength: 0.5 + 0.7 * force, length: 0.14 + 0.1 * force });
      if (!hard) return;
      voice.tone({ from: 74, to: 36, glide: 0.2, peak: 0.85, attack: 0.006, decay: 0.38 });
      // A stumble: one foot thrown out to catch the rest.
      this.contact(voice, ground, { at: between(0.17, 0.21), force: 0.5, pitch: 1.05, brightness: 0.9 });
      this.breath(voice, { at: 0.07, strength: 1.5, length: 0.34, pitch: 0.82 });
    });
  }

  private bump({ impact }: EventOf<'bump'>): void {
    const force = clamp01((impact - 4) / 8);
    this.voices.play({ level: 0.7 + 0.35 * force, echo: 0.1 }, (voice) => {
      voice.tone({ from: 125, to: 58, glide: 0.07, peak: 0.6, attack: 0.004, decay: 0.15 });
      voice.noise({ filter: 'lowpass', from: 700, to: 240, peak: 0.75, attack: 0.004, decay: 0.12 });
      this.cloth(voice, { at: 0.01, strength: 0.9, length: 0.16 });
      this.breath(voice, { at: 0.03, strength: 0.4 + 0.6 * force, length: 0.17, pitch: 0.88 });
    });
  }

  // --- Slides, walls and obstacles --------------------------------------------------------

  /** Hip and thigh meeting the floor. The scrape itself is a loop, see `Loops.ts`. */
  private dropToSlide({ speed }: EventOf<'slideStart'>): void {
    this.voices.play({ level: 0.7 + 0.02 * speed, echo: 0.08 }, (voice) => {
      voice.tone({ from: 120 * between(0.93, 1.07), to: 56, glide: 0.07, peak: 0.42, attack: 0.005, decay: 0.13 });
      voice.noise({ source: 'grit', from: 1500, to: 900, q: 0.7, peak: 0.42, attack: 0.012, decay: 0.12 });
      this.cloth(voice, { strength: 1.1, length: 0.2 });
    });
  }

  private riseFromSlide(): void {
    this.voices.play({ level: 0.55, echo: 0.06 }, (voice) => {
      this.contact(voice, SURFACES.concrete, { force: 0.32, pitch: 1.12, brightness: 1.1 });
      this.cloth(voice, { at: 0.01, strength: 0.8, length: 0.16 });
    });
  }

  private brushWall({ side }: EventOf<'wallRunStart'>): void {
    this.voices.play({ level: 0.8, pan: side * 0.45, echo: 0.1 }, (voice) => {
      voice.noise({ from: 640, to: 1250, q: 0.8, peak: 0.6, attack: 0.03, decay: 0.17 });
      voice.noise({ at: 0.01, source: 'grit', from: 1700, q: 0.9, peak: 0.16, attack: 0.02, decay: 0.12 });
    });
  }

  private vault({ duration, side }: EventOf<'vault'>): void {
    this.voices.play({ level: 0.9, pan: side * 0.15, echo: 0.1 }, (voice) => {
      this.slap(voice, 0, 1);
      this.breath(voice, { at: 0.03, strength: between(0.45, 0.85), length: 0.16 });
      // Legs swinging through.
      this.cloth(voice, { at: 0.05, strength: 1.1, length: duration });
    });
  }

  private climb({ duration, height }: EventOf<'mantle'>): void {
    // Anything from clipping an edge at speed to hauling up from full stretch.
    const effort = clamp01((height - 0.4) / 1.5);
    this.voices.play({ level: 0.9, echo: 0.1 }, (voice) => {
      this.slap(voice, 0, 0.85);
      this.slap(voice, between(0.035, 0.055), 0.65);
      this.breath(voice, { at: 0.06, strength: 0.4 + 0.7 * effort, length: 0.14 + 0.16 * effort, pitch: 0.95 });
      this.cloth(voice, { at: 0.05, strength: 0.8 + 0.4 * effort, length: duration });
      // A foot finds the top.
      this.contact(voice, SURFACES.concrete, { at: duration * 0.85, force: 0.4, pitch: 1.1, brightness: 1 });
    });
  }

  /** An open palm on something solid. */
  private slap(voice: Voice, at: number, strength: number): void {
    const pitch = between(0.92, 1.1);
    voice.noise({ at, from: 1500 * pitch, to: 820 * pitch, q: 0.9, peak: 1.5 * strength, attack: 0.0012, decay: 0.045 });
    voice.tone({ at, wave: 'triangle', from: 340 * pitch, to: 200 * pitch, glide: 0.03, peak: 0.34 * strength, attack: 0.0015, decay: 0.06 });
    voice.tone({ at, from: 135 * pitch, to: 70, glide: 0.05, peak: 0.3 * strength, attack: 0.003, decay: 0.09 });
  }

  // --- Cable -----------------------------------------------------------------------------

  private catchCable(): void {
    this.voices.play({ level: 0.7, echo: 0.2 }, (voice) => {
      this.clunk(voice, 1);
      // The cable takes the weight and answers with a low note.
      voice.tone({ at: 0.01, wave: 'triangle', from: 78, to: 73.4, glide: 0.25, peak: 0.34, attack: 0.012, decay: 0.8 });
      this.cloth(voice, { at: 0.02, strength: 1, length: 0.26 });
      this.breath(voice, { at: 0.05, strength: 0.6, length: 0.17 });
    });
  }

  private leaveCable(): void {
    this.voices.play({ level: 0.62, echo: 0.22 }, (voice) => {
      this.clunk(voice, 0.84);
      this.cloth(voice, { at: 0.02, strength: 0.9, length: 0.22 });
    });
  }

  /** Steel on steel, with a loose part settling just after. */
  private clunk(voice: Voice, pitch: number): void {
    this.contact(voice, SURFACES.metal, { force: 0.8, pitch: pitch * 0.95 });
    for (const [at, strength] of [[0, 1], [0.052, 0.4]] as const) {
      for (const [note, peak, decay] of [[392, 0.3, 0.12], [784, 0.2, 0.16], [1397, 0.12, 0.1], [2489, 0.05, 0.06]] as const) {
        voice.tone({ at, from: note * pitch, peak: peak * strength, attack: 0.001, decay });
      }
    }
  }

  // --- Body --------------------------------------------------------------------------------

  /** Sleeves and legs moving fast through the air. */
  private cloth(voice: Voice, { at = 0, strength, length }: { at?: number; strength: number; length: number }): void {
    const centre = between(620, 820);
    voice.noise({
      at, rate: 0.8, from: centre, to: centre * 1.9, q: 0.8, peak: 0.34 * strength, attack: length * 0.45, decay: length * 0.8,
    });
  }

  /** Air pushed out through an open mouth, shaped by two formants. Never voiced: a grunt would wear thin at once. */
  private breath(
    voice: Voice, { at, strength, length, pitch = 1 }: { at: number; strength: number; length: number; pitch?: number },
  ): void {
    const attack = length * 0.22;
    voice.noise({ at, from: 760 * pitch, to: 560 * pitch, q: 2.4, peak: 0.42 * strength, attack, decay: length });
    voice.noise({ at, from: 1750 * pitch, to: 1450 * pitch, q: 3, peak: 0.36 * strength, attack, decay: length * 0.85 });
  }
}

/** Random numbers from -1 to 1 that always land well away from the one before, so no two in a row are alike. */
class Shuffle {
  private last = between(-1, 1);

  next(): number {
    const moved = this.last + between(0.4, 1.6);
    this.last = moved > 1 ? moved - 2 : moved;
    return this.last;
  }
}

function between(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}
