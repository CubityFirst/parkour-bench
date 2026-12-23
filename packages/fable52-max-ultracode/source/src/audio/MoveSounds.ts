/**
 * Sounds of the moves: jump, wall jump, landing, vault, mantle, running into a wall and the
 * small contacts in between. All of them are made of cloth, air and contact; there is no voice
 * and no effort in any of them.
 */
import { lerp, saturate, unlerp } from '../core/math';
import type { SurfaceType } from '../player/PlayerTypes';
import { TUNING } from '../player/Tuning';
import { slideScrapeHz } from './ContinuousLayers';
import { addSurfaceColour } from './FootstepSounds';
import { FLAT, burst, crunch, tone, vary } from './Parts';
import type { SynthKit } from './Parts';
import type { Voice } from './Voice';

// ---------------------------------------------------------------------- jump

/** Leaving the ground: a light push-off and a band of air that rises with the body. */
export function playJump(kit: SynthKit, voice: Voice, time: number, fromSlide: boolean): void {
  const out = voice.output;
  voice.setLevel(vary(kit, 0.1));
  // Out of a slide there is no planted foot to push from, and the rise starts lower.
  if (!fromSlide) {
    tone(voice, out, time, { hz: 96, hzEnd: 62, glide: 0.05, level: 0.08, attack: 0.003, decay: 0.07 });
    burst(kit, voice, out, time, { filter: 'lowpass', hz: 460, q: FLAT, level: 0.06, attack: 0.002, decay: 0.05 });
  }
  const start = (fromSlide ? 400 : 520) * vary(kit, 0.08);
  burst(kit, voice, out, time, {
    filter: 'bandpass', hz: start, hzEnd: start * 2.9, q: 0.9, level: 0.058, attack: 0.035, decay: 0.2,
  });
  // A flick of fabric on top.
  burst(kit, voice, out, time + 0.01, {
    filter: 'bandpass', hz: 2600, q: 0.7, level: 0.015, attack: 0.01, decay: 0.07,
  });
}

const WALL_JUMP_PAN = 0.3;

/** Kicking off a wall: the same air, but the push is a sharp, bright contact on the wall's side. */
export function playWallJump(kit: SynthKit, voice: Voice, time: number, side: -1 | 1): void {
  const out = voice.output;
  voice.setLevel(vary(kit, 0.08));
  voice.setPan(side * WALL_JUMP_PAN);
  const pitch = vary(kit, 0.05);
  tone(voice, out, time, { hz: 150 * pitch, hzEnd: 88 * pitch, glide: 0.05, level: 0.1, attack: 0.002, decay: 0.085 });
  burst(kit, voice, out, time, { filter: 'lowpass', hz: 720, q: FLAT, level: 0.075, attack: 0.0015, decay: 0.05 });
  // The sole biting the wall: this bright edge is what tells a kick from a push-off.
  burst(kit, voice, out, time, { filter: 'bandpass', hz: 2100 * pitch, q: 1.1, level: 0.08, attack: 0.001, decay: 0.05 });
  burst(kit, voice, out, time, {
    filter: 'bandpass', hz: 800, hzEnd: 2200, q: 0.9, level: 0.035, attack: 0.02, decay: 0.15,
  });
}

// ---------------------------------------------------------------------- landing

export interface LandingParams {
  /** Downward speed at touchdown, m/s. */
  impact: number;
  severity: 'soft' | 'medium' | 'hard';
  surface: SurfaceType;
  /** The landing is rolled out into a slide. */
  intoSlide: boolean;
  /** Horizontal speed carried through the landing, m/s. */
  speed: number;
}

/** A soft landing with no impact at all (stepping off a kerb) is this loud relative to the heaviest. */
const SOFT_LANDING_FLOOR = 0.08;
/** Above 1, so the many small drops of ordinary running stay discreet. */
const SOFT_LANDING_CURVE = 1.3;
/** The second foot of a heavier landing arrives this long after the first. */
const SECOND_FOOT_DELAY = 0.024;
/**
 * How hard each severity rings the surface it lands on, relative to a footstep. Two feet and the
 * whole weight wake a metal deck or a hollow panel far more than a running step does.
 */
const SOFT_LANDING_COLOUR = 1.3;
const MEDIUM_LANDING_COLOUR = 1.7;
const HARD_LANDING_COLOUR = 2;
/** Rolling into a slide spreads the weight: a quieter impact and a scrape instead of a slap. */
const ROLL_LEVEL = 0.65;
const ROLL_SCRAPE_LEVEL = 0.09;

/**
 * Touchdown, in three severities that differ in kind and not only in level:
 *   soft   - one short thump, like a heavy step
 *   medium - deeper, both feet a moment apart, and the kit settling
 *   hard   - adds a long low boom and a short scrape of the soles
 */
export function playLanding(kit: SynthKit, voice: Voice, time: number, landing: LandingParams): void {
  const out = voice.output;
  const pitch = vary(kit, 0.04);
  const slap = !landing.intoSlide;
  const rollLevel = landing.intoSlide ? ROLL_LEVEL : 1;

  if (landing.severity === 'soft') {
    const weight = Math.pow(saturate(landing.impact / TUNING.LAND_MEDIUM_SPEED), SOFT_LANDING_CURVE);
    voice.setLevel(lerp(SOFT_LANDING_FLOOR, 1, weight) * rollLevel);
    tone(voice, out, time, { hz: 96 * pitch, hzEnd: 50 * pitch, glide: 0.07, level: 0.27, attack: 0.003, decay: 0.13 });
    if (slap) {
      burst(kit, voice, out, time, { filter: 'lowpass', hz: 560, q: FLAT, level: 0.19, attack: 0.002, decay: 0.085 });
      burst(kit, voice, out, time + 0.006, {
        filter: 'bandpass', hz: 1400, q: 0.8, level: 0.11, attack: 0.005, decay: 0.08,
      });
    }
    addSurfaceColour(kit, voice, out, time, landing.surface, SOFT_LANDING_COLOUR, pitch);
  } else if (landing.severity === 'medium') {
    const weight = unlerp(TUNING.LAND_MEDIUM_SPEED, TUNING.LAND_HARD_SPEED, landing.impact);
    voice.setLevel(lerp(0.78, 0.92, weight) * rollLevel);
    tone(voice, out, time, { hz: 88 * pitch, hzEnd: 42 * pitch, glide: 0.09, level: 0.27, attack: 0.003, decay: 0.2 });
    tone(voice, out, time + SECOND_FOOT_DELAY, {
      hz: 80 * pitch, hzEnd: 40 * pitch, glide: 0.09, level: 0.15, attack: 0.003, decay: 0.16,
    });
    if (slap) {
      burst(kit, voice, out, time, { filter: 'lowpass', hz: 620, q: FLAT, level: 0.2, attack: 0.002, decay: 0.09 });
      burst(kit, voice, out, time + SECOND_FOOT_DELAY, {
        filter: 'lowpass', hz: 560, q: FLAT, level: 0.12, attack: 0.002, decay: 0.08,
      });
      burst(kit, voice, out, time + 0.006, {
        filter: 'bandpass', hz: 1300, q: 0.8, level: 0.11, attack: 0.005, decay: 0.09,
      });
    }
    addKitRustle(kit, voice, out, time, 0.04, 0.18);
    addSurfaceColour(kit, voice, out, time, landing.surface, MEDIUM_LANDING_COLOUR, pitch);
  } else {
    voice.setLevel(rollLevel);
    tone(voice, out, time, { hz: 82 * pitch, hzEnd: 36 * pitch, glide: 0.1, level: 0.24, attack: 0.003, decay: 0.26 });
    // The boom: the deck itself answering, as a deep tone and as a rumble small speakers can still carry.
    // It swells in just behind the impact, so the two do not pile into one spike.
    tone(voice, out, time, { hz: 60 * pitch, hzEnd: 36 * pitch, glide: 0.25, level: 0.22, attack: 0.02, decay: 0.8 });
    burst(kit, voice, out, time, { filter: 'lowpass', hz: 340, q: FLAT, level: 0.13, attack: 0.006, decay: 0.42 });
    if (slap) {
      burst(kit, voice, out, time, { filter: 'lowpass', hz: 900, q: FLAT, level: 0.22, attack: 0.0015, decay: 0.1 });
      burst(kit, voice, out, time, { filter: 'bandpass', hz: 2000, q: 1.2, level: 0.05, attack: 0.001, decay: 0.04 });
      // The soles skidding as the legs fold.
      burst(kit, voice, out, time + 0.05, {
        filter: 'bandpass', hz: 1800, hzEnd: 700, q: 1.2, level: 0.06, attack: 0.02, decay: 0.22,
      });
    }
    addKitRustle(kit, voice, out, time, 0.045, 0.22);
    addSurfaceColour(kit, voice, out, time, landing.surface, HARD_LANDING_COLOUR, pitch);
  }

  if (landing.intoSlide) {
    // Pitched like the slide layer that fades in underneath, so impact and scrape read as one sound.
    burst(kit, voice, out, time, {
      filter: 'bandpass', hz: slideScrapeHz(landing.speed), q: 0.8, level: ROLL_SCRAPE_LEVEL, attack: 0.004, decay: 0.2,
    });
  }
}

/** Clothing and straps catching up with the body after an impact. */
function addKitRustle(kit: SynthKit, voice: Voice, out: AudioNode, time: number, level: number, decay: number): void {
  burst(kit, voice, out, time, { filter: 'bandpass', hz: 900, q: 0.6, level, attack: 0.012, decay });
}

// ---------------------------------------------------------------------- vault

const HAND_PAN = 0.2;
const FIRST_HAND_DELAY = 0.012;
/** The band of the vault whoosh starts here, tops out as the body crosses, and settles back. */
const WHOOSH_START_HZ = 380;
const WHOOSH_TOP_HZ = 1150;
const WHOOSH_END_HZ = 560;

/** Two hands on the obstacle in quick succession, and the body passing over for `duration` seconds. */
export function playVault(kit: SynthKit, voice: Voice, time: number, height: number, duration: number): void {
  const size = unlerp(TUNING.VAULT_MIN_HEIGHT, TUNING.VAULT_MAX_HEIGHT, height);
  const firstHand = time + FIRST_HAND_DELAY;
  // A taller obstacle is reached for one hand at a time, so the contacts spread apart.
  const secondHand = firstHand + lerp(0.06, 0.09, size);
  addHandContact(kit, voice, firstHand, -HAND_PAN, 1, vary(kit, 0.06));
  addHandContact(kit, voice, secondHand, HAND_PAN, 0.85, 1.12 * vary(kit, 0.06));

  // The whoosh peaks as the hips cross the top: up in pitch until then, down again after. It is
  // levelled for that top, where its envelope peaks too.
  const whoosh = burst(kit, voice, voice.output, time, {
    filter: 'bandpass', hz: WHOOSH_TOP_HZ, q: 1.1, level: lerp(0.036, 0.054, size), attack: duration * 0.42, decay: duration * 0.75,
  });
  whoosh.frequency.setValueAtTime(WHOOSH_START_HZ, time);
  whoosh.frequency.exponentialRampToValueAtTime(WHOOSH_TOP_HZ, time + duration * 0.45);
  whoosh.frequency.exponentialRampToValueAtTime(WHOOSH_END_HZ, time + duration * 1.15);
}

/** A gloved palm landing on something solid: a knock, a pat and a little slap of the glove. */
function addHandContact(kit: SynthKit, voice: Voice, time: number, pan: number, level: number, pitch: number): void {
  const hand = voice.pannedInput(pan);
  tone(voice, hand, time, { hz: 185 * pitch, hzEnd: 140 * pitch, glide: 0.04, level: 0.1 * level, attack: 0.002, decay: 0.05 });
  burst(kit, voice, hand, time, { filter: 'lowpass', hz: 750 * pitch, q: FLAT, level: 0.075 * level, attack: 0.0015, decay: 0.04 });
  burst(kit, voice, hand, time, { filter: 'bandpass', hz: 1700 * pitch, q: 1, level: 0.038 * level, attack: 0.001, decay: 0.03 });
}

// ---------------------------------------------------------------------- mantle

/** Catching a ledge and pulling up onto it: the catch, a scuff of the shoes on the face, the pull, the feet arriving. */
export function playMantle(kit: SynthKit, voice: Voice, time: number, height: number, duration: number): void {
  const out = voice.output;
  const size = unlerp(TUNING.MANTLE_MIN_HEIGHT, TUNING.MANTLE_MAX_HEIGHT, height);
  const pitch = vary(kit, 0.06);

  tone(voice, out, time, { hz: 160 * pitch, hzEnd: 110 * pitch, glide: 0.05, level: 0.09, attack: 0.002, decay: 0.07 });
  burst(kit, voice, out, time, { filter: 'lowpass', hz: 650, q: FLAT, level: 0.06, attack: 0.0015, decay: 0.045 });

  // The higher the ledge, the more wall the shoes have to find.
  const scuffTime = time + duration * 0.15;
  crunch(kit, voice, out, scuffTime, 1500 * pitch, 1.2, lerp(0.065, 0.115, size), 0.7);
  burst(kit, voice, out, scuffTime, {
    filter: 'bandpass', hz: 1500, hzEnd: 1050, q: 1.3, level: lerp(0.024, 0.04, size), attack: 0.02, decay: duration * 0.5,
  });

  burst(kit, voice, out, time, {
    filter: 'bandpass', hz: 340, hzEnd: 820, q: 0.8, level: lerp(0.026, 0.042, size), attack: duration * 0.5, decay: duration * 0.55,
  });

  const arrival = time + duration * 0.92;
  tone(voice, out, arrival, { hz: 100 * pitch, hzEnd: 62 * pitch, glide: 0.05, level: 0.07, attack: 0.003, decay: 0.08 });
  burst(kit, voice, out, arrival, { filter: 'lowpass', hz: 500, q: FLAT, level: 0.045, attack: 0.002, decay: 0.05 });
}

// ---------------------------------------------------------------------- contacts

/** Wall speed lost, in m/s, at which a bonk is as loud as it gets. */
const BONK_FULL_SPEED = 11;
const BONK_LEVEL_LIGHTEST = 0.45;

/** Running into a wall: a dull body thud with nothing bright in it, scaled by the speed lost. */
export function playBonk(kit: SynthKit, voice: Voice, time: number, speed: number): void {
  const out = voice.output;
  const force = unlerp(TUNING.BONK_MIN_SPEED, BONK_FULL_SPEED, speed);
  const pitch = vary(kit, 0.06);
  voice.setLevel(lerp(BONK_LEVEL_LIGHTEST, 1, force) * vary(kit, 0.08));
  tone(voice, out, time, { hz: 118 * pitch, hzEnd: 62 * pitch, glide: 0.07, level: 0.22, attack: 0.002, decay: 0.14 });
  burst(kit, voice, out, time, { filter: 'lowpass', hz: 480, q: FLAT, level: 0.16, attack: 0.002, decay: 0.085 });
  burst(kit, voice, out, time, { filter: 'bandpass', hz: 700, q: 0.7, level: 0.03, attack: 0.008, decay: 0.1 });
}

/** A toe catching an edge that was only just cleared: a tiny scuff. */
export function playAirStep(kit: SynthKit, voice: Voice, time: number): void {
  const out = voice.output;
  voice.setLevel(vary(kit, 0.15));
  burst(kit, voice, out, time, { filter: 'bandpass', hz: 2100 * vary(kit, 0.1), q: 1, level: 0.024, attack: 0.003, decay: 0.035 });
  burst(kit, voice, out, time, { filter: 'lowpass', hz: 600, q: FLAT, level: 0.028, attack: 0.002, decay: 0.03 });
}

const WALL_CATCH_PAN = 0.38;

/** The first foot meeting the wall at the start of a wall run. */
export function playWallCatch(kit: SynthKit, voice: Voice, time: number, side: -1 | 1): void {
  const out = voice.output;
  const pitch = vary(kit, 0.06);
  voice.setLevel(vary(kit, 0.1));
  voice.setPan(side * WALL_CATCH_PAN);
  tone(voice, out, time, { hz: 140 * pitch, hzEnd: 100 * pitch, glide: 0.04, level: 0.05, attack: 0.002, decay: 0.06 });
  burst(kit, voice, out, time, { filter: 'lowpass', hz: 800, q: FLAT, level: 0.045, attack: 0.002, decay: 0.04 });
  burst(kit, voice, out, time, { filter: 'bandpass', hz: 1900 * pitch, q: 1, level: 0.04, attack: 0.003, decay: 0.05 });
}
