/**
 * One-shot recipes for everything the body does: steps, jumps, landings, hands on obstacles.
 * Each sound is a handful of enveloped noise bursts and sine thumps - cloth, grit and weight -
 * kept short and soft so they read as touch rather than as effects.
 */
import { PLAYER } from '../player/PlayerConfig';
import type { JumpKind, VaultKind } from '../player/PlayerTypes';
import type { AudioEngine } from './AudioEngine';
import { clamp01, vary } from './audioMath';

/** Landings and the foot plants that end a climb share one key, so the two can never double up. */
const TOUCHDOWN_KEY = 'touchdown';
const TOUCHDOWN_INTERVAL = 0.09;
/** Impact speed (m/s) given to the soft foot plant at the end of a mantle or a climb-on vault. */
const FOOT_PLANT_IMPACT = 3.5;

/** A step on roof membrane and fine gravel: a short gritty burst over a low, soft thump. */
export function footstep(engine: AudioEngine, foot: 0 | 1, speed: number): void {
  if (!engine.tryBegin('footstep', 2)) return;
  // 0 at a walk, 1 at a full-flow sprint: faster steps hit harder and sound brighter.
  const effort = clamp01((speed - 3) / (PLAYER.sprintSpeed + PLAYER.flowBonusSpeed - 3));
  // The steps of a sprint have the wind to get through, so they gain more than they would
  // need to in still air.
  const level = (0.5 + 0.75 * effort) * vary(0.12);
  // The two feet are never quite alike, and no two steps are identical.
  const tint = (foot === 0 ? 0.94 : 1.06) * vary(0.07);

  engine.noise('movement', {
    color: 'white',
    filter: 'bandpass',
    frequency: (1000 + 650 * effort) * tint,
    q: 1.1,
    attack: 0.004,
    // Envelopes decay all the way to silence, so the part that is heard lasts about half of this.
    decay: 0.085 + 0.03 * Math.random(),
    peak: 0.42 * level,
  });
  engine.tone('movement', {
    wave: 'sine',
    frequency: 98 * tint,
    frequencyEnd: 72 * tint,
    attack: 0.006,
    decay: 0.09,
    peak: 0.16 * level,
  });
}

/** A lighter, higher step against a wall panel. */
export function wallStep(engine: AudioEngine, foot: 0 | 1): void {
  if (!engine.tryBegin('wallStep', 2, 0.09)) return;
  const tint = (foot === 0 ? 0.95 : 1.05) * vary(0.06);
  engine.noise('movement', {
    color: 'white',
    filter: 'bandpass',
    frequency: 1750 * tint,
    q: 1.4,
    attack: 0.003,
    decay: 0.065,
    // A wall is only ever run at speed, so these steps always have the wind to get through.
    peak: 0.6 * vary(0.12),
  });
  // The panel answers with a short, hollow knock.
  engine.tone('movement', {
    wave: 'sine',
    frequency: 172 * tint,
    frequencyEnd: 124 * tint,
    attack: 0.004,
    decay: 0.05,
    peak: 0.07,
  });
}

interface JumpVoicing {
  /** The whoosh sweeps upward between these band-pass centres (Hz). */
  whooshFrom: number;
  whooshTo: number;
  whooshPeak: number;
  whooshDecay: number;
  /** The push-off thump drops between these pitches (Hz). */
  thumpFrom: number;
  thumpTo: number;
  thumpPeak: number;
}

const JUMP_VOICINGS: Record<JumpKind, JumpVoicing> = {
  ground: {
    whooshFrom: 520,
    whooshTo: 1500,
    whooshPeak: 0.4,
    whooshDecay: 0.19,
    thumpFrom: 98,
    thumpTo: 62,
    thumpPeak: 0.2,
  },
  // Rising out of a slide: more cloth dragging off the roof, less of a push.
  slide: {
    whooshFrom: 380,
    whooshTo: 1250,
    whooshPeak: 0.46,
    whooshDecay: 0.25,
    thumpFrom: 86,
    thumpTo: 56,
    thumpPeak: 0.13,
  },
  // Kicking off a wall panel: shorter, brighter, and the panel knocks back.
  wall: {
    whooshFrom: 700,
    whooshTo: 2000,
    whooshPeak: 0.38,
    whooshDecay: 0.17,
    thumpFrom: 136,
    thumpTo: 86,
    thumpPeak: 0.2,
  },
};

/** A quick cloth-and-effort whoosh sweeping upward, plus the soft thump of the push-off. */
export function jump(engine: AudioEngine, kind: JumpKind): void {
  if (!engine.tryBegin('jump', 2, 0.1)) return;
  const voicing = JUMP_VOICINGS[kind];
  const tint = vary(0.06);
  engine.noise('movement', {
    color: 'pink',
    filter: 'bandpass',
    frequency: voicing.whooshFrom * tint,
    frequencyEnd: voicing.whooshTo * tint,
    q: 0.9,
    attack: 0.03,
    decay: voicing.whooshDecay,
    peak: voicing.whooshPeak,
  });
  engine.tone('movement', {
    wave: 'sine',
    frequency: voicing.thumpFrom * tint,
    frequencyEnd: voicing.thumpTo * tint,
    attack: 0.006,
    decay: 0.1,
    peak: voicing.thumpPeak,
  });
}

/**
 * Touchdown: a thump whose weight follows the impact speed, plus the scuff of the soles.
 * Heavy landings ring longer and scatter some gravel.
 */
export function land(engine: AudioEngine, impact: number, hard: boolean): void {
  if (!engine.tryBegin(TOUCHDOWN_KEY, hard ? 3 : 2, TOUCHDOWN_INTERVAL)) return;
  // 0 for stepping off a kerb, 1 at the speed where a landing starts to hurt.
  const weight = clamp01((impact - 2) / (PLAYER.hardLandingSpeed - 2));
  const tint = vary(0.05);

  engine.tone('movement', {
    wave: 'sine',
    frequency: 120 * tint,
    frequencyEnd: 50 * tint,
    glide: 0.08 + 0.06 * weight,
    attack: 0.005,
    decay: 0.13 + 0.13 * weight + (hard ? 0.16 : 0),
    peak: 0.13 + 0.3 * weight + (hard ? 0.05 : 0),
  });
  engine.noise('movement', {
    color: 'white',
    filter: 'bandpass',
    frequency: (1150 - 350 * weight) * tint,
    q: 0.8,
    attack: 0.004,
    decay: 0.1 + 0.08 * weight + (hard ? 0.1 : 0),
    peak: 0.26 + 0.36 * weight,
  });
  if (hard) {
    engine.noise('movement', {
      color: 'pink',
      filter: 'bandpass',
      frequency: 2400,
      frequencyEnd: 1500,
      q: 0.7,
      delay: 0.015,
      attack: 0.02,
      decay: 0.34,
      peak: 0.22,
    });
  }
}

/** The quiet foot plant that ends a mantle or a climb onto an obstacle. */
export function footPlant(engine: AudioEngine): void {
  land(engine, FOOT_PLANT_IMPACT, false);
}

/** A palm on the obstacle and the swish of the body passing over it. */
export function vault(engine: AudioEngine, kind: VaultKind, duration: number): void {
  if (!engine.tryBegin('vault', 3, 0.12)) return;
  // Vaults happen at a sprint: the slap is set to be heard over the wind of one.
  handSlap(engine, 1900 * vary(0.06), 190, 0.5);
  const length = moveLength(duration);
  // Climbing onto something is a slower, lower movement than swinging over it.
  const reach = kind === 'over' ? 1 : 0.8;
  engine.noise('movement', {
    color: 'pink',
    filter: 'bandpass',
    frequency: 620 * reach,
    frequencyEnd: 1550 * reach,
    q: 0.9,
    attack: 0.35 * length,
    decay: 0.8 * length,
    peak: 0.34,
  });
}

/** Both hands catch the ledge, then shoes and sleeves drag up the wall face. */
export function mantle(engine: AudioEngine, duration: number, height: number): void {
  if (!engine.tryBegin('mantle', 4, 0.12)) return;
  handSlap(engine, 1500 * vary(0.06), 150, 0.42);
  const length = moveLength(duration);
  // A higher ledge means a harder pull.
  const strain = clamp01(height / PLAYER.mantleReach);
  engine.noise('movement', {
    color: 'white',
    filter: 'bandpass',
    frequency: 720,
    frequencyEnd: 1100,
    q: 2,
    delay: 0.04,
    attack: 0.05,
    hold: 0.3 * length,
    decay: 0.5 * length,
    peak: 0.3 * (0.65 + 0.35 * strain),
  });
  engine.noise('movement', {
    color: 'pink',
    filter: 'bandpass',
    frequency: 520,
    frequencyEnd: 1250,
    q: 0.9,
    delay: 0.3 * length,
    attack: 0.35 * length,
    decay: 0.6 * length,
    peak: 0.3,
  });
}

/** Running or sliding into something solid: a dull, padded thud. */
export function bump(engine: AudioEngine, speedLost: number): void {
  const force = clamp01(speedLost / 8);
  if (force < 0.12) return;
  if (!engine.tryBegin('bump', 2, 0.18)) return;
  engine.tone('movement', {
    wave: 'sine',
    frequency: 94,
    frequencyEnd: 58,
    attack: 0.005,
    decay: 0.13,
    peak: 0.26 * force,
  });
  engine.noise('movement', {
    color: 'pink',
    filter: 'lowpass',
    frequency: 420,
    // A resonance of -3 dB keeps the low-pass free of any ringing peak.
    q: -3,
    attack: 0.004,
    decay: 0.08,
    peak: 0.7 * force,
  });
}

/** Dropping into a slide: the first bite of cloth on the roof, before the scrape takes over. */
export function slideStart(engine: AudioEngine, speed: number): void {
  if (!engine.tryBegin('slideStart', 1, 0.15)) return;
  const drive = clamp01(speed / PLAYER.slideMaxSpeed);
  engine.noise('movement', {
    color: 'white',
    filter: 'bandpass',
    frequency: 1600,
    frequencyEnd: 750,
    q: 0.9,
    attack: 0.008,
    decay: 0.17,
    peak: 0.3 * (0.5 + 0.5 * drive),
  });
}

/** Catching the wall: a soft rush of air as the run begins. */
export function wallRunStart(engine: AudioEngine): void {
  if (!engine.tryBegin('wallRunStart', 1, 0.15)) return;
  engine.noise('movement', {
    color: 'pink',
    filter: 'bandpass',
    frequency: 520,
    frequencyEnd: 1400,
    q: 0.8,
    attack: 0.07,
    decay: 0.27,
    peak: 0.4,
  });
}

/** Length in seconds of the cloth sounds that accompany a vault or mantle of the given duration. */
function moveLength(duration: number): number {
  return duration > 0.15 ? Math.min(duration, 1) : 0.15;
}

/** A flat hand on plaster or sheet metal: a short bright slap over a small hollow knock. */
function handSlap(engine: AudioEngine, slapHz: number, knockHz: number, peak: number): void {
  engine.noise('movement', {
    color: 'white',
    filter: 'bandpass',
    frequency: slapHz,
    q: 1.3,
    attack: 0.002,
    decay: 0.05,
    peak,
  });
  engine.tone('movement', {
    wave: 'sine',
    frequency: knockHz,
    frequencyEnd: knockHz * 0.7,
    attack: 0.003,
    decay: 0.055,
    peak: 0.25 * peak,
  });
}
