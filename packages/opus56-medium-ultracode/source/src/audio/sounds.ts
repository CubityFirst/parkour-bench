import type { PlayerEvent } from '../player/PlayerState';
import { type Stage, vary, Voice } from './synth';

/** Every one-shot sound. Each call builds, schedules and returns one voice. */

type JumpOrigin = Extract<PlayerEvent, { type: 'jump' }>['from'];

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;

// -------------------------------------------------------------------- movement

/** A light shoe on concrete: tap of the sole, a little weight, a grain of grit. */
export function footstep(stage: Stage, foot: -1 | 1, speed: number): Voice {
  const effort = clamp01((speed - 1.5) / 8);
  const level = mix(0.35, 1, effort) * vary(0.16);
  const pitch = vary(0.09);
  return new Voice(stage, foot * 0.16 + (vary(0.05) - 1))
    .noise({ filter: 'bandpass', from: mix(900, 1350, effort) * pitch, to: 520 * pitch, q: 0.9, level: 0.33 * level, decay: 0.13 })
    .tone({ from: 150 * pitch, to: 68, level: 0.06 * level, decay: 0.13 })
    .noise({ filter: 'highpass', from: 4200 * pitch, level: 0.008 * level, attack: 0.008, decay: 0.09, delay: 0.012 });
}

/** On a wall the panel answers: hollower, higher and off to that side. */
export function wallStep(stage: Stage, side: number, speed: number): Voice {
  const level = mix(0.6, 1, clamp01((speed - 3) / 7)) * vary(0.14);
  const pitch = vary(0.08);
  return new Voice(stage, side * 0.4)
    .noise({ filter: 'bandpass', from: 820 * pitch, q: 4, level: 0.46 * level, decay: 0.15 })
    .tone({ wave: 'triangle', from: 265 * pitch, to: 190 * pitch, level: 0.1 * level, decay: 0.16 })
    .noise({ filter: 'bandpass', from: 3400 * pitch, to: 2300, level: 0.048 * level, attack: 0.006, decay: 0.08 });
}

const JUMP_BRIGHTNESS: Record<JumpOrigin, number> = { ground: 1, slide: 1.1, zip: 1.25, wall: 1.5, ramp: 1.6 };

/** A push of the foot, then a short rush of breath and cloth. */
export function jump(stage: Stage, from: JumpOrigin): Voice {
  const bright = JUMP_BRIGHTNESS[from] * vary(0.05);
  return new Voice(stage)
    .noise({ filter: 'bandpass', from: 1300 * bright, to: 700, level: 0.26, decay: 0.08 })
    .noise({ filter: 'bandpass', from: 480 * bright, to: 1250 * bright, q: 1.8, level: 0.5, attack: 0.05, decay: 0.3 })
    .noise({ filter: 'highpass', from: 3600 * bright, level: 0.026 * bright, attack: 0.04, decay: 0.2 });
}

/** From a soft touch to a full body thump. `impact` is the fall speed in m/s. */
export function landing(stage: Stage, impact: number): Voice {
  const weight = clamp01((impact - 3) / 19);
  const pitch = vary(0.06);
  const voice = new Voice(stage)
    .tone({ from: mix(135, 105, weight) * pitch, to: mix(62, 40, weight), level: mix(0.063, 0.28, weight), decay: mix(0.15, 0.38, weight) })
    .noise({ filter: 'lowpass', from: mix(900, 1500, weight) * pitch, to: 220, level: mix(0.14, 0.45, weight), decay: mix(0.13, 0.3, weight) })
    .noise({ filter: 'bandpass', from: 1900 * pitch, to: 1000, level: mix(0.09, 0.27, weight), decay: 0.12 });
  // Hard landings also throw up some grit and knock the breath out.
  if (weight > 0.5) {
    voice.noise({ filter: 'bandpass', from: 2600, to: 1200, level: 0.09 * weight, attack: 0.03, decay: 0.32, delay: 0.04 });
  }
  return voice;
}

export function slideStart(stage: Stage): Voice {
  return new Voice(stage)
    .noise({ filter: 'bandpass', from: 2500 * vary(0.08), to: 750, q: 0.7, level: 0.17, attack: 0.015, decay: 0.38 })
    .tone({ from: 120, to: 60, level: 0.14, decay: 0.18 });
}

/** Both palms on the edge, a moment apart, and the jacket following over. */
export function vault(stage: Stage): Voice {
  const pitch = vary(0.07);
  return new Voice(stage)
    .noise({ filter: 'bandpass', from: 1500 * pitch, to: 900, q: 1.2, level: 0.34, decay: 0.09 })
    .tone({ from: 210 * pitch, to: 95, level: 0.16, decay: 0.15 })
    .noise({ filter: 'bandpass', from: 1750 * pitch, to: 1000, q: 1.2, level: 0.23, decay: 0.08, delay: 0.036 })
    .noise({ filter: 'bandpass', from: 600, to: 1500, level: 0.11, attack: 0.09, decay: 0.3, delay: 0.05 });
}

/** Fingers catch the ledge, then one breathy pull. */
export function mantle(stage: Stage): Voice {
  const pitch = vary(0.07);
  return new Voice(stage)
    .noise({ filter: 'bandpass', from: 1050 * pitch, to: 600, q: 1.3, level: 0.34, decay: 0.1 })
    .tone({ from: 170 * pitch, to: 80, level: 0.14, decay: 0.15 })
    .noise({ filter: 'bandpass', from: 720 * pitch, to: 430, q: 3, level: 0.34, attack: 0.09, decay: 0.34, delay: 0.05 })
    .noise({ filter: 'bandpass', from: 1900 * pitch, to: 1300, q: 3, level: 0.09, attack: 0.09, decay: 0.28, delay: 0.05 });
}

export function wallStart(stage: Stage, side: -1 | 1): Voice {
  return new Voice(stage, side * 0.45)
    .noise({ filter: 'bandpass', from: 760, q: 3, level: 0.78, decay: 0.16 })
    .noise({ filter: 'bandpass', from: 3000 * vary(0.08), to: 1300, q: 1.2, level: 0.23, attack: 0.02, decay: 0.34 });
}

/** Overtones of a struck steel bar: deliberately not a musical chord. */
const STEEL_PARTIALS = [
  { ratio: 1, level: 0.1, decay: 0.8 },
  { ratio: 2.76, level: 0.085, decay: 0.55 },
  { ratio: 5.4, level: 0.045, decay: 0.32 },
  { ratio: 8.93, level: 0.02, decay: 0.16 },
];

function strikeSteel(voice: Voice, pitch: number, level: number, length: number): void {
  for (const partial of STEEL_PARTIALS) {
    voice.tone({ from: pitch * partial.ratio, level: partial.level * level, attack: 0.001, decay: partial.decay * length });
  }
}

export function zipStart(stage: Stage): Voice {
  const voice = new Voice(stage)
    .noise({ filter: 'bandpass', from: 2700, to: 1500, q: 1.2, level: 0.23, decay: 0.08 })
    .tone({ from: 190, to: 90, level: 0.17, decay: 0.16 });
  strikeSteel(voice, 460 * vary(0.03), 0.7, 1);
  return voice;
}

export function zipEnd(stage: Stage): Voice {
  const voice = new Voice(stage)
    .noise({ filter: 'bandpass', from: 1900, to: 1000, q: 1.2, level: 0.3, decay: 0.08 })
    .noise({ filter: 'bandpass', from: 1500, to: 500, level: 0.2, attack: 0.03, decay: 0.34 });
  strikeSteel(voice, 390 * vary(0.03), 0.7, 0.7);
  return voice;
}

// ---------------------------------------------------------------------- signals

const E3 = 164.81;
const B3 = 246.94;
const GSHARP4 = 415.3;
const E5 = 659.26;
const A5 = 880;
const B5 = 987.77;
const E6 = 1318.51;

/** Seconds between the two notes of the motif. */
const MOTIF_STEP = 0.12;

/** A clear struck-glass note: a pure tone with a brief sparkle on top. */
function chime(voice: Voice, pitch: number, delay: number, level: number, decay: number): void {
  voice
    .tone({ from: pitch, level, attack: 0.005, decay, delay })
    .tone({ from: pitch * 2, level: level * 0.22, attack: 0.003, decay: decay * 0.5, delay })
    .tone({ from: pitch * 3, level: level * 0.09, attack: 0.002, decay: decay * 0.22, delay });
}

/** The game's motif: a rising fifth. */
export function checkpointMotif(stage: Stage): Voice {
  const voice = new Voice(stage);
  chime(voice, E5, 0, 0.17, 0.5);
  chime(voice, B5, MOTIF_STEP, 0.19, 0.95);
  return voice;
}

/** The motif, its answer a fourth higher, then both settle on a wide E major. */
export function finishMotif(stage: Stage): Voice {
  const answer = 0.36;
  const resolve = 0.78;
  const voice = new Voice(stage);
  chime(voice, E5, 0, 0.18, 0.6);
  chime(voice, B5, MOTIF_STEP, 0.2, 0.8);
  chime(voice, A5, answer, 0.18, 0.6);
  chime(voice, E6, answer + MOTIF_STEP, 0.19, 0.9);

  chime(voice, B5, resolve, 0.15, 2.2);
  chime(voice, E6, resolve + MOTIF_STEP, 0.17, 2.8);
  for (const pitch of [E3, B3, GSHARP4, E5]) {
    voice.tone({ wave: 'triangle', from: pitch, level: 0.095, attack: 0.05, decay: 3, delay: resolve });
  }
  return voice;
}

/** Swells backwards into the moment the screen is white, then lets go. */
export function respawnSwell(stage: Stage): Voice {
  const attack = 0.27;
  return new Voice(stage)
    .noise({ filter: 'bandpass', from: 380, to: 2100, level: 0.2, attack, decay: 0.12, reversed: true })
    .tone({ from: E5 / 2, level: 0.09, attack, decay: 0.3, reversed: true })
    .tone({ from: B5 / 2, level: 0.07, attack, decay: 0.4, reversed: true });
}

export function uiHover(stage: Stage): Voice {
  return new Voice(stage).tone({ from: 2100, level: 0.02, decay: 0.05 });
}

export function uiClick(stage: Stage): Voice {
  return new Voice(stage)
    .tone({ from: 1500, to: 980, level: 0.068, decay: 0.08 })
    .noise({ filter: 'highpass', from: 3000, level: 0.018, attack: 0.001, decay: 0.015 });
}
