import { BELL_PITCH, CHIME_PITCH } from './buffers';
import type { SoundKit } from './SoundKit';
import { band, high, low, type Bus, type Voice } from './Voice';

const D3 = BELL_PITCH / 2;
/** Pitch ratios of D major (pentatonic), relative to D. */
const MAJOR_SECOND = 9 / 8;
const MAJOR_THIRD = 5 / 4;
const FIFTH = 3 / 2;
const SIXTH = 5 / 3;

/** Small bell with a soft mallet. */
function chimeNote(kit: SoundKit, voice: Voice, at: number, pitch: number, level: number): void {
  voice
    .hit({ buffer: kit.buffers.chime, at, rate: pitch / CHIME_PITCH, level, filters: [low(6500)] })
    .noise({ buffer: kit.buffers.white, at, attack: 0.001, decay: 0.005, level: level * 0.35, filters: [band(pitch * 2, 1)] });
}

/** A fifth upwards, like the first two notes of a clock about to strike. */
export function checkpoint(kit: SoundKit, bus: Bus, t: number): void {
  const voice = kit.voice(bus, t, { echo: 0.4 });
  chimeNote(kit, voice, 0, CHIME_PITCH / 2, 0.082);
  chimeNote(kit, voice, 0.13, (CHIME_PITCH / 2) * FIFTH, 0.095);
  // The tower answers an octave below, more felt than heard.
  voice.hit({ buffer: kit.buffers.bell, at: 0.13, rate: 1, level: 0.04, filters: [low(900)] });
}

/** Seconds between two strokes of the tower clock. */
const STROKE_INTERVAL = 1.55;

/**
 * The clock strikes noon. Three strokes are close by, over a warm chord; the remaining nine drift
 * into the distance while the result is on screen.
 */
export function finish(kit: SoundKit, bus: Bus, t: number, isNewBest: boolean): Voice[] {
  const { bell, white } = kit.buffers;
  const near = kit.voice(bus, t, { echo: 0.32, keep: true });
  for (const [stroke, level] of [0.36, 0.27, 0.22].entries()) {
    const at = stroke * STROKE_INTERVAL;
    near
      .hit({ buffer: bell, at, rate: 1, level, filters: [low(4800, 1700, 0.9)] })
      .hit({ buffer: bell, at: at + 0.004, rate: 0.5, level: level * 0.42, filters: [low(700)] })
      .noise({ buffer: white, at, attack: 0.001, decay: 0.012, level: level * 0.5, filters: [band(1500, 0.8)] });
  }
  const far = kit.voice(bus, t, { level: 0.75, pan: 0.22, echo: 0.8, keep: true });
  for (let stroke = 3; stroke < 12; stroke++) {
    far.hit({
      buffer: bell,
      at: stroke * STROKE_INTERVAL,
      rate: 1,
      level: 0.1 * Math.pow(0.8, stroke - 3),
      filters: [low(1500 - stroke * 70)],
    });
  }

  const chord = kit.voice(bus, t, { level: 0.052, echo: 0.35, keep: true });
  const notes: [pitch: number, pan: number][] = [
    [D3, 0],
    [D3 * FIFTH, -0.35],
    [D3 * 2, 0.35],
    [D3 * 2 * MAJOR_THIRD, -0.2],
    [D3 * 2 * FIFTH, 0.25],
    [D3 * 4 * MAJOR_SECOND, 0],
  ];
  for (const [i, [frequency, pan]] of notes.entries()) {
    const tone = { at: 0.05 + i * 0.045, attack: 0.5, hold: 1.1, decay: 0.95, wave: kit.warmWave, frequency };
    chord.tone({ ...tone, pan, level: 1.3 - i * 0.13 });
    // A quieter, detuned double adds width; at equal level the two would cancel each other in turns.
    chord.tone({ ...tone, detune: 6, pan: -pan, level: 0.5 - i * 0.05 });
  }
  const voices = [near, far, chord];
  if (isNewBest) voices.push(sparkle(kit, bus, t + 0.3));
  return voices;
}

/** Little bells running up the scale, then a few loose glints. */
function sparkle(kit: SoundKit, bus: Bus, t: number): Voice {
  const voice = kit.voice(bus, t, { level: 0.75, echo: 0.6, keep: true });
  const scale = [1, MAJOR_THIRD, FIFTH, SIXTH, 2, 2 * MAJOR_SECOND, 2 * MAJOR_THIRD];
  for (const [i, ratio] of scale.entries()) {
    chimeNote(kit, voice, i * 0.085 + kit.random() * 0.012, CHIME_PITCH * ratio, 0.085 + 0.012 * i);
  }
  for (const [i, ratio] of [2 * FIFTH, 2 * MAJOR_SECOND, 2 * MAJOR_THIRD, 2].entries()) {
    chimeNote(kit, voice, 0.95 + i * 0.21 + kit.random() * 0.06, CHIME_PITCH * ratio, 0.055 - i * 0.008);
  }
  return voice;
}

/** The ground is gone: air rushing past and closing in. */
export function fall(kit: SoundKit, bus: Bus, t: number): void {
  const { air, rumble } = kit.buffers;
  kit
    .voice(bus, t, { level: 0.72, echo: 0.3 })
    .noise({ buffer: air, attack: 0.16, hold: 0.06, decay: 0.12, level: 1.15, filters: [band(1500, 0.6, 330, 0.26)] })
    .noise({ buffer: air, attack: 0.22, decay: 0.09, level: 0.3, filters: [band(3400, 0.8, 1500, 0.2)] })
    .noise({ buffer: rumble, at: 0.08, attack: 0.2, decay: 0.13, level: 0.75, filters: [low(180)] })
    .tone({ frequency: D3, to: D3 / 2, glide: 0.3, attack: 0.18, decay: 0.12, level: 0.09 });
}

/** Time running backwards: a swell that opens and lets go exactly when the picture is back. */
export function respawn(kit: SoundKit, bus: Bus, t: number): Voice {
  const { air } = kit.buffers;
  const voice = kit.voice(bus, t, { echo: 0.45 });
  const swell = { attack: 0.3, decay: 0.035 };
  voice
    .noise({ buffer: air, ...swell, level: 0.42, filters: [band(600, 0.7, 2600, 0.3), high(250)] })
    .tone({ ...swell, frequency: D3 * 2, wave: kit.warmWave, level: 0.06, pan: -0.3 })
    .tone({ ...swell, frequency: D3 * 3, wave: kit.warmWave, level: 0.05, pan: 0.3 })
    .tone({ ...swell, frequency: D3 * 4 * MAJOR_SECOND, wave: kit.warmWave, level: 0.022 });
  chimeNote(kit, voice, 0.3, CHIME_PITCH / 2, 0.045);
  return voice;
}

export function uiClick(kit: SoundKit, bus: Bus, t: number): void {
  kit
    .voice(bus, t)
    .noise({ buffer: kit.buffers.white, attack: 0.0006, decay: 0.0024, level: 0.42, filters: [band(2500 * kit.vary(0.04), 1)] })
    .tone({ frequency: 1180, to: 760, glide: 0.006, attack: 0.001, decay: 0.007, level: 0.1 })
    .tone({ frequency: 250, attack: 0.002, decay: 0.008, level: 0.07 });
}

export function uiHover(kit: SoundKit, bus: Bus, t: number): void {
  kit
    .voice(bus, t)
    .noise({ buffer: kit.buffers.white, attack: 0.001, decay: 0.0026, level: 0.42, filters: [band(3300 * kit.vary(0.05), 1.2)] });
}
