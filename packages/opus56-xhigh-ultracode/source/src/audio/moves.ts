import { lerp, remap01 } from '../util/math';
import type { SurfaceKind } from '../world/types';
import { scuff, surfaceContact } from './footsteps';
import type { SoundKit } from './SoundKit';
import { band, high, low, type Bus, type Voice } from './Voice';

// ---------------------------------------------------------- body: cloth, breath, air

/** Sleeves and trousers: a few soft, overlapping brushes instead of one obvious swoosh. */
function rustle(kit: SoundKit, voice: Voice, at: number, seconds: number, level: number): void {
  const brushes = Math.max(2, Math.round(seconds / 0.045));
  for (let i = 0; i < brushes; i++) {
    voice.noise({
      buffer: kit.buffers.air,
      at: at + (seconds * (i + kit.random() * 0.6)) / brushes,
      attack: kit.between(0.012, 0.024),
      decay: kit.between(0.013, 0.026),
      level: level * kit.between(0.45, 1) * (1 - (0.5 * i) / brushes),
      filters: [band(kit.between(1100, 2300), 0.6), high(500)],
    });
  }
}

/** Air displaced by the body. */
function whoosh(
  kit: SoundKit,
  voice: Voice,
  air: { at: number; attack: number; decay: number; from: number; to: number; level: number },
): void {
  voice.noise({
    buffer: kit.buffers.air,
    at: air.at,
    attack: air.attack,
    decay: air.decay,
    level: air.level,
    filters: [band(air.from, 0.75, air.to, air.attack + air.decay)],
  });
}

/** A short exhale: noise through two loose vocal resonances. No pitch, so it never becomes a voice. */
function breath(kit: SoundKit, voice: Voice, at: number, seconds: number, level: number): void {
  const throat = kit.vary(0.09);
  const shape = { at, attack: seconds * 0.24, decay: seconds * 0.24 };
  voice
    .noise({ buffer: kit.buffers.white, ...shape, level, filters: [band(980 * throat, 2.6, 760 * throat, seconds)] })
    .noise({ buffer: kit.buffers.white, ...shape, level: level * 0.5, filters: [band(2350 * throat, 2.8)] });
}

/** Weight of the whole body arriving. */
function thump(kit: SoundKit, voice: Voice, at: number, force: number): void {
  voice
    .tone({
      at,
      frequency: lerp(136, 118, force) * kit.vary(0.05),
      to: lerp(70, 50, force),
      glide: 0.026,
      attack: 0.004,
      decay: lerp(0.024, 0.05, force),
      level: lerp(0.14, 0.44, force),
    })
    .noise({
      buffer: kit.buffers.rumble,
      at,
      attack: 0.004,
      decay: lerp(0.02, 0.045, force),
      level: lerp(0.2, 0.7, force),
      filters: [low(lerp(380, 260, force))],
    });
}

// ----------------------------------------------------------------- jump & landing

export function jump(kit: SoundKit, bus: Bus, t: number, surface: SurfaceKind, fromSlide: boolean): void {
  const voice = kit.voice(bus, t, { level: 1.2 * kit.vary(0.1), pan: kit.between(-0.07, 0.07), echo: 0.1 });
  const pitch = kit.vary(0.07);
  surfaceContact(kit, voice, surface, { at: 0, level: 0.6, pitch, effort: 0.55 });
  scuff(kit, voice, surface, { at: 0.008, level: fromSlide ? 1.25 : 0.85, pitch, effort: 0.3 });
  whoosh(kit, voice, { at: 0.015, attack: 0.055, decay: 0.055, from: 520, to: 1250, level: 0.42 });
  rustle(kit, voice, 0.02, 0.13, 0.42);
  // Not on every jump: a breath each time would soon sound like a sample.
  if (kit.random() < 0.5) breath(kit, voice, 0.03 * kit.vary(0.4), kit.between(0.11, 0.16), kit.between(0.12, 0.2));
}

/** @param impact vertical speed at touchdown in m/s; a normal gap is about 10, a big drop 16 and more */
export function landing(kit: SoundKit, bus: Bus, t: number, surface: SurfaceKind, impact: number): void {
  const force = remap01(impact, 4, 19);
  const voice = kit.voice(bus, t, {
    level: lerp(0.78, 1.5, force) * kit.vary(0.07),
    pan: kit.between(-0.08, 0.08),
    echo: lerp(0.14, 0.26, force),
  });
  // Two feet never touch down together.
  const second = kit.between(0.017, 0.036);
  surfaceContact(kit, voice, surface, { at: 0, level: 0.95, pitch: 0.92 * kit.vary(0.05), effort: lerp(0.4, 1, force) });
  surfaceContact(kit, voice, surface, { at: second, level: 0.7, pitch: 1.02 * kit.vary(0.05), effort: 0.5 });
  scuff(kit, voice, surface, { at: second + 0.012, level: lerp(0.7, 1.2, force), pitch: 0.95, effort: lerp(0.4, 0, force) });
  thump(kit, voice, 0.001, force);
  rustle(kit, voice, 0.03, lerp(0.08, 0.16, force), lerp(0.25, 0.6, force));
  if (surface === 'metal') {
    voice.hit({
      buffer: kit.pick(kit.buffers.deck),
      at: 0.003,
      rate: lerp(0.86, 0.7, force),
      level: lerp(0.22, 0.5, force),
      filters: [low(1100)],
    });
  }
  if (force > 0.6) breath(kit, voice, 0.05, 0.2, lerp(0.1, 0.24, force));
}

// --------------------------------------------------------------------- slide

/** Hip and heel hitting the roof; the friction itself is a loop. */
export function slideStart(kit: SoundKit, bus: Bus, t: number, surface: SurfaceKind): void {
  const voice = kit.voice(bus, t, { level: 0.85 * kit.vary(0.1), pan: kit.between(-0.08, 0.08), echo: 0.12 });
  surfaceContact(kit, voice, surface, { at: 0, level: 0.55, pitch: 0.85, effort: 0.3 });
  voice
    .noise({
      buffer: kit.buffers.grit,
      attack: 0.018,
      hold: 0.03,
      decay: 0.055,
      level: 1.15,
      filters: [band(2900, 0.6, 1700, 0.09)],
    })
    .noise({
      buffer: kit.buffers.white,
      attack: 0.022,
      decay: 0.05,
      level: 0.2,
      filters: [band(1900, 0.6, 1150, 0.08)],
    });
  rustle(kit, voice, 0.01, 0.12, 0.45);
}

/** The last bit of grip as the runner gets up. */
export function slideStop(kit: SoundKit, bus: Bus, t: number): void {
  const voice = kit.voice(bus, t, { level: kit.vary(0.12), echo: 0.1 });
  voice.noise({
    buffer: kit.buffers.grit,
    attack: 0.02,
    decay: 0.045,
    level: 0.85,
    filters: [band(2300, 0.7, 1300, 0.06)],
  });
  rustle(kit, voice, 0.03, 0.12, 0.3);
}

// ---------------------------------------------------------------------- wall

/** First touch of the wall: a palm brushing along and the shoe finding grip. */
export function wallTouch(kit: SoundKit, bus: Bus, t: number, side: 1 | -1): void {
  const voice = kit.voice(bus, t, { level: 0.7 * kit.vary(0.1), pan: side * 0.4, echo: 0.05 });
  voice
    .noise({ buffer: kit.buffers.white, attack: 0.002, decay: 0.011, level: 0.6, filters: [band(820, 0.9)] })
    .noise({
      buffer: kit.buffers.grit,
      at: 0.01,
      attack: 0.03,
      hold: 0.05,
      decay: 0.08,
      level: 0.6,
      filters: [band(3300, 0.8, 2300, 0.15)],
    });
  rustle(kit, voice, 0, 0.1, 0.25);
}

export function wallKick(kit: SoundKit, bus: Bus, t: number, side: 1 | -1): void {
  const voice = kit.voice(bus, t, { level: kit.vary(0.08), pan: side * 0.28, echo: 0.12 });
  const pitch = 1.1 * kit.vary(0.05);
  surfaceContact(kit, voice, 'concrete', { at: 0, level: 0.95, pitch, effort: 0.95 });
  scuff(kit, voice, 'concrete', { at: 0.01, level: 1.3, pitch, effort: 0.2 });
  whoosh(kit, voice, { at: 0.02, attack: 0.06, decay: 0.07, from: 480, to: 1350, level: 0.55 });
  rustle(kit, voice, 0.02, 0.15, 0.5);
  breath(kit, voice, 0.02, kit.between(0.12, 0.17), kit.between(0.16, 0.22));
}

// ------------------------------------------------------------- vault & mantle

/** Flat hand on a sheet-metal box. */
function handSlap(kit: SoundKit, voice: Voice, at: number, level: number): void {
  const { white, deck } = kit.buffers;
  const pitch = kit.vary(0.08);
  voice
    .noise({ buffer: white, at, attack: 0.001, decay: 0.0085, level: 0.95 * level, filters: [band(1050 * pitch, 0.9)] })
    .noise({ buffer: white, at, attack: 0.0008, decay: 0.004, level: 0.3 * level, filters: [band(2900 * pitch, 0.8)] })
    .tone({ at, frequency: 205 * pitch, to: 120, glide: 0.015, attack: 0.002, decay: 0.018, level: 0.22 * level })
    .hit({ buffer: kit.pick(deck), at: at + 0.001, rate: 1.12 * pitch, level: 0.24 * level, filters: [low(1500)] });
}

/** @param seconds how long the vault takes; the cloth follows the body over the box */
export function vault(kit: SoundKit, bus: Bus, t: number, seconds: number): void {
  const voice = kit.voice(bus, t, { level: kit.vary(0.08), pan: kit.between(-0.16, 0.16), echo: 0.14 });
  scuff(kit, voice, 'concrete', { at: 0, level: 0.7, pitch: 1, effort: 0.4 });
  const reach = Math.min(0.09, seconds * 0.22);
  handSlap(kit, voice, reach, 1);
  whoosh(kit, voice, { at: reach, attack: seconds * 0.3, decay: seconds * 0.2, from: 480, to: 1050, level: 0.42 });
  rustle(kit, voice, reach + 0.03, seconds * 0.6, 0.5);
  if (kit.random() < 0.6) breath(kit, voice, reach + 0.02, 0.13, 0.14);
}

/** Two hands grip the edge, the body is pulled up, a foot is set on the roof. */
export function mantle(kit: SoundKit, bus: Bus, t: number, seconds: number, quick: boolean): void {
  const voice = kit.voice(bus, t, { level: kit.vary(0.08), echo: 0.12 });
  handSlap(kit, voice, 0, 0.62);
  handSlap(kit, voice, kit.between(0.022, 0.04), 0.48);
  voice.noise({
    buffer: kit.buffers.grit,
    at: 0.03,
    attack: 0.04,
    hold: seconds * 0.3,
    decay: seconds * 0.16,
    level: quick ? 0.45 : 0.75,
    filters: [band(1900, 0.7, 2600, seconds * 0.6)],
  });
  rustle(kit, voice, 0.03, seconds * 0.8, quick ? 0.4 : 0.6);
  if (!quick) breath(kit, voice, 0.05, 0.24, 0.2);
  surfaceContact(kit, voice, 'concrete', { at: seconds * 0.88, level: 0.5, pitch: 0.95, effort: 0.3 });
}

// ----------------------------------------------------------------- zip line

/** Trolley snapping onto the cable: two steel parts and the load coming on. */
export function zipClip(kit: SoundKit, bus: Bus, t: number): void {
  const { clank, cable, white } = kit.buffers;
  const voice = kit.voice(bus, t, { level: kit.vary(0.06), pan: 0.05, echo: 0.2 });
  voice
    .hit({ buffer: kit.pick(clank), rate: 0.92, level: 0.26, filters: [low(5200)] })
    .hit({ buffer: kit.pick(clank), at: 0.041 * kit.vary(0.15), rate: 1.16, level: 0.2, filters: [low(6000)] })
    .noise({ buffer: white, attack: 0.0008, decay: 0.005, level: 0.5, filters: [band(2300, 0.8)] })
    .hit({ buffer: cable, at: 0.03, rate: 1.25, level: 0.13, filters: [low(900), high(120)] });
  thump(kit, voice, 0.03, 0.12);
  rustle(kit, voice, 0.02, 0.14, 0.45);
}

/** Letting go: a lighter click and the unloaded cable ringing out behind. */
export function zipRelease(kit: SoundKit, bus: Bus, t: number): void {
  const { clank, cable } = kit.buffers;
  const voice = kit.voice(bus, t, { level: kit.vary(0.06), echo: 0.24 });
  voice
    .hit({ buffer: kit.pick(clank), rate: 1.08, level: 0.2, filters: [low(5000)] })
    .hit({ buffer: cable, at: 0.012, rate: 0.95, level: 0.2, filters: [low(1100, 380, 0.2), high(110)] });
  whoosh(kit, voice, { at: 0.01, attack: 0.05, decay: 0.08, from: 900, to: 480, level: 0.4 });
  rustle(kit, voice, 0.02, 0.14, 0.45);
}
