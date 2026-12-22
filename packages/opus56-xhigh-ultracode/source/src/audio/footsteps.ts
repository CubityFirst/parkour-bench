import { lerp, remap01 } from '../util/math';
import type { SurfaceKind } from '../world/types';
import type { SoundKit } from './SoundKit';
import { band, high, low, type Bus, type Voice } from './Voice';

export interface StepSound {
  foot: 0 | 1;
  speed: number;
  surface: SurfaceKind;
  /** Side of the wall while wall-running, 0 on the ground. */
  wall: -1 | 0 | 1;
}

interface Contact {
  /** Seconds after the start of the voice. */
  at: number;
  level: number;
  /** Shifts all bands together; the feet and every step differ a little. */
  pitch: number;
  /** 0 = placed softly, 1 = full sprint. Harder contacts are brighter. */
  effort: number;
}

/** One running step: heel, then the sole scuffing off. */
export function footstep(kit: SoundKit, bus: Bus, t: number, step: StepSound): void {
  const effort = remap01(step.speed, 1.5, 10);
  const side = step.foot === 0 ? -1 : 1;
  const voice = kit.voice(bus, t, {
    level: lerp(0.51, 1.02, effort) * kit.vary(0.16),
    pan: step.wall === 0 ? side * 0.13 + kit.between(-0.04, 0.04) : step.wall * 0.34 + side * 0.05,
    echo: step.wall === 0 ? 0.16 : 0.05,
  });
  const contact: Contact = {
    at: 0,
    level: 1,
    pitch: (step.foot === 0 ? 0.965 : 1.03) * kit.vary(0.065),
    effort,
  };
  if (step.wall !== 0) {
    wallContact(kit, voice, contact);
    return;
  }
  surfaceContact(kit, voice, step.surface, contact);
  scuff(kit, voice, step.surface, {
    ...contact,
    at: lerp(0.034, 0.016, effort) * kit.vary(0.3),
    level: kit.between(0.65, 1.15),
  });
  // Pushing off with the toes: barely there, but it turns a tap into a stride.
  voice.noise({
    buffer: kit.buffers.white,
    at: lerp(0.13, 0.082, effort) * kit.vary(0.12),
    attack: 0.006,
    decay: 0.011,
    level: 0.16 * kit.between(0.5, 1.2),
    filters: [band(1250 * contact.pitch, 0.9)],
  });
}

/** The impact of a sole on a surface, without the scuff. Shared by steps and landings. */
export function surfaceContact(kit: SoundKit, voice: Voice, surface: SurfaceKind, contact: Contact): void {
  const { white } = kit.buffers;
  const { at, level, pitch, effort } = contact;
  const metal = surface === 'metal';
  const glass = surface === 'glass';

  // Weight: a low knock that drops in pitch as the sole flattens.
  voice.tone({
    at,
    frequency: 178 * pitch,
    to: 82 * pitch,
    glide: 0.016,
    attack: 0.002,
    decay: 0.019,
    level: (glass ? 0.1 : metal ? 0.13 : 0.17) * level,
  });
  // Rubber on roofing: a dull, short band of noise.
  voice.noise({
    buffer: white,
    at,
    attack: 0.0012,
    decay: metal ? 0.009 : 0.0125,
    level: (metal || glass ? 0.76 : 1.3) * level,
    filters: [band((glass ? 640 : 500) * pitch, 0.85), low(2600)],
  });
  // Leading edge.
  voice.noise({
    buffer: white,
    at,
    attack: 0.0008,
    decay: glass ? 0.0028 : 0.0042,
    level: lerp(0.2, glass ? 0.8 : 0.62, effort) * level,
    filters: [band((glass ? 3500 : metal ? 2600 : 1900) * pitch * kit.vary(0.12), 0.8)],
  });
  if (metal) {
    voice.hit({
      buffer: kit.pick(kit.buffers.deck),
      at: at + 0.001,
      rate: pitch * kit.between(0.95, 1.06),
      level: lerp(0.17, 0.26, effort) * level,
      filters: [low(lerp(1300, 2700, effort))],
    });
  }
  if (glass) {
    voice.hit({
      buffer: kit.pick(kit.buffers.pane),
      at: at + 0.001,
      rate: pitch * kit.between(0.94, 1.07),
      level: lerp(0.18, 0.28, effort) * level,
      filters: [low(5200)],
    });
  }
}

/** Sole dragging over dust and grain. */
export function scuff(kit: SoundKit, voice: Voice, surface: SurfaceKind, { at, level, pitch, effort }: Contact): void {
  const rough = surface === 'concrete';
  voice.noise({
    buffer: kit.buffers.grit,
    at,
    attack: 0.01,
    decay: lerp(0.034, 0.021, effort) * (rough ? 1 : 0.7),
    level: (rough ? 0.95 : 0.5) * level,
    rate: kit.between(0.85, 1.2),
    filters: [band((rough ? 2700 : 3500) * pitch, 0.65)],
  });
  voice.noise({
    buffer: kit.buffers.white,
    at,
    attack: 0.012,
    decay: lerp(0.026, 0.016, effort),
    level: (rough ? 0.15 : 0.09) * level,
    filters: [band(3900 * pitch, 0.7, 2500 * pitch, 0.03)],
  });
}

/** Shoes on a vertical face: no weight behind them, tight, bright and dry. */
function wallContact(kit: SoundKit, voice: Voice, { pitch, effort }: Contact): void {
  const { white, grit } = kit.buffers;
  voice
    .tone({ frequency: 215 * pitch, to: 120 * pitch, glide: 0.012, attack: 0.002, decay: 0.013, level: 0.24 })
    .noise({ buffer: white, attack: 0.001, decay: 0.0085, level: 1.05, filters: [band(690 * pitch, 1), low(3000)] })
    .noise({
      buffer: white,
      attack: 0.0008,
      decay: 0.0035,
      level: lerp(0.2, 0.42, effort),
      filters: [band(2400 * pitch, 0.9)],
    })
    .noise({
      buffer: grit,
      at: 0.014 * kit.vary(0.3),
      attack: 0.007,
      decay: 0.017,
      level: 0.75 * kit.between(0.6, 1.2),
      filters: [band(3100 * pitch, 0.7), high(900)],
    });
}
