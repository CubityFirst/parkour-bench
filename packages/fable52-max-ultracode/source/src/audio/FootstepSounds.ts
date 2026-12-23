/**
 * Footsteps: a soft-soled shoe on a sealed roof coating. Every step has three layers:
 *   thump - the weight arriving: a low sine that drops in pitch
 *   pat   - the sole meeting the surface: a short low-passed knock that small speakers still carry
 *   scuff - the tread rolling off: a softer band of noise a few milliseconds later
 * and each surface adds its own colour on top: ringing modes, or a crunch of grains.
 */
import { lerp, unlerp } from '../core/math';
import type { SurfaceType } from '../player/PlayerTypes';
import { FLAT, burst, crunch, tone, vary } from './Parts';
import type { SynthKit } from './Parts';
import type { Voice } from './Voice';

/** A resonance of the surface, rung by the foot: a decaying sine. */
interface SurfaceMode {
  hz: number;
  level: number;
  decay: number;
}

interface SurfaceVoicing {
  thumpHz: number;
  thumpLevel: number;
  thumpDecay: number;
  patHz: number;
  patLevel: number;
  patDecay: number;
  scuffHz: number;
  scuffQ: number;
  scuffLevel: number;
  scuffDecay: number;
  modes: readonly SurfaceMode[];
  /** Peak level of the grain burst; 0 for surfaces with nothing loose on them. */
  crunchLevel: number;
}

/**
 * The thump is the weight of a step and the pat and scuff are its voice: speakers that cannot play
 * the thump (a laptop reaches down to about 200 Hz) still get a whole footstep from the other two,
 * so most of the loudness of every surface is kept in them.
 */
const SURFACES: Readonly<Record<SurfaceType, SurfaceVoicing>> = {
  // Dull and dry: nothing rings and everything is over quickly.
  concrete: {
    thumpHz: 104, thumpLevel: 0.13, thumpDecay: 0.1,
    patHz: 560, patLevel: 0.105, patDecay: 0.06,
    scuffHz: 1400, scuffQ: 0.8, scuffLevel: 0.055, scuffDecay: 0.07,
    modes: [],
    crunchLevel: 0,
  },
  // Sheet steel over a void: less weight, and a short inharmonic ring over the body.
  metal: {
    thumpHz: 128, thumpLevel: 0.085, thumpDecay: 0.09,
    patHz: 900, patLevel: 0.075, patDecay: 0.05,
    scuffHz: 2300, scuffQ: 0.9, scuffLevel: 0.05, scuffDecay: 0.06,
    modes: [
      { hz: 389, level: 0.075, decay: 0.17 },
      { hz: 1022, level: 0.068, decay: 0.11 },
      { hz: 1672, level: 0.048, decay: 0.075 },
      { hz: 2410, level: 0.028, decay: 0.05 },
    ],
    crunchLevel: 0,
  },
  // Thick glass: higher and tight, a hard little knock with almost no tail.
  glass: {
    thumpHz: 196, thumpLevel: 0.085, thumpDecay: 0.05,
    patHz: 1500, patLevel: 0.085, patDecay: 0.03,
    scuffHz: 3300, scuffQ: 2, scuffLevel: 0.075, scuffDecay: 0.035,
    modes: [
      { hz: 1480, level: 0.05, decay: 0.045 },
      { hz: 2794, level: 0.035, decay: 0.03 },
    ],
    crunchLevel: 0,
  },
  // Loose stones: the crunch carries the step, the weight underneath is muffled.
  gravel: {
    thumpHz: 92, thumpLevel: 0.09, thumpDecay: 0.09,
    patHz: 600, patLevel: 0.06, patDecay: 0.05,
    scuffHz: 1900, scuffQ: 0.7, scuffLevel: 0.03, scuffDecay: 0.07,
    modes: [],
    crunchLevel: 0.34,
  },
  // A raised panel over a cavity: a hollow, slightly pitched knock that lasts a little longer.
  panel: {
    thumpHz: 152, thumpLevel: 0.12, thumpDecay: 0.15,
    patHz: 700, patLevel: 0.085, patDecay: 0.06,
    scuffHz: 1200, scuffQ: 0.8, scuffLevel: 0.04, scuffDecay: 0.06,
    modes: [
      { hz: 236, level: 0.085, decay: 0.13 },
      { hz: 391, level: 0.055, decay: 0.09 },
    ],
    crunchLevel: 0,
  },
};

/** Speeds between which a step goes from its softest to its hardest, in m/s. */
const STEP_SPEED_SOFTEST = 1.2;
const STEP_SPEED_HARDEST = 9.5;
/** Level of the softest step relative to the hardest. */
const STEP_LEVEL_SOFTEST = 0.4;
/** How far the thump falls in pitch, and how quickly. */
const THUMP_DROP = 0.56;
const THUMP_DROP_SECONDS = 0.06;
/** The tread leaves the surface this long after the weight arrives. */
const SCUFF_DELAY = 0.006;
/** Alternate feet sit this far either side of centre: enough to feel, too little to notice. */
const FOOT_PAN = 0.1;

// A step on a wall is a glancing push rather than a landing: lighter, higher, and on the wall's side.
const WALL_STEP_LEVEL = 0.7;
const WALL_STEP_PITCH = 1.32;
const WALL_STEP_BRIGHTNESS = 1.2;
const WALL_STEP_THUMP = 0.4;
const WALL_STEP_PAN = 0.38;
const WALL_STEP_FOOT_PAN = 0.04;

const CRUNCH_HZ = 2600;
const CRUNCH_Q = 0.5;

export interface FootstepParams {
  surface: SurfaceType;
  /** Horizontal speed of the player, m/s. */
  speed: number;
  foot: -1 | 1;
  onWall: boolean;
  /** Which side the wall is on during a wall run (-1 left, +1 right); ignored on the ground. */
  wallSide: -1 | 0 | 1;
}

export function playFootstep(kit: SynthKit, voice: Voice, time: number, step: FootstepParams): void {
  const voicing = SURFACES[step.surface];
  const effort = unlerp(STEP_SPEED_SOFTEST, STEP_SPEED_HARDEST, step.speed);
  const onWall = step.onWall;

  // No two steps are alike: level, pitch and tone each wander a little on their own.
  const level = lerp(STEP_LEVEL_SOFTEST, 1, Math.pow(effort, 0.8)) * vary(kit, 0.13);
  const pitch = vary(kit, 0.05) * (onWall ? WALL_STEP_PITCH : 1);
  const brightness = lerp(0.82, 1.3, effort) * vary(kit, 0.12) * (onWall ? WALL_STEP_BRIGHTNESS : 1);

  voice.setLevel(level * (onWall ? WALL_STEP_LEVEL : 1));
  voice.setPan(onWall ? step.wallSide * WALL_STEP_PAN + step.foot * WALL_STEP_FOOT_PAN : step.foot * FOOT_PAN);
  const out = voice.output;

  tone(voice, out, time, {
    hz: voicing.thumpHz * pitch,
    hzEnd: voicing.thumpHz * pitch * THUMP_DROP,
    glide: THUMP_DROP_SECONDS,
    level: voicing.thumpLevel * (onWall ? WALL_STEP_THUMP : 1),
    attack: 0.003,
    decay: voicing.thumpDecay,
  });
  burst(kit, voice, out, time, {
    filter: 'lowpass',
    hz: voicing.patHz * brightness,
    q: FLAT,
    level: voicing.patLevel,
    attack: 0.002,
    decay: voicing.patDecay,
  });
  // Running harder drags the tread more, so the scuff grows faster than the rest.
  burst(kit, voice, out, time + SCUFF_DELAY, {
    filter: 'bandpass',
    hz: voicing.scuffHz * brightness,
    q: voicing.scuffQ,
    level: voicing.scuffLevel * lerp(0.6, 1.45, effort),
    attack: 0.005,
    decay: voicing.scuffDecay,
  });
  addSurfaceColour(kit, voice, out, time, step.surface, 1, pitch);
}

/**
 * The part of a contact that belongs to the surface rather than to the shoe: its ringing modes
 * and, on loose ground, its crunch. Shared by footsteps and landings.
 */
export function addSurfaceColour(
  kit: SynthKit,
  voice: Voice,
  destination: AudioNode,
  time: number,
  surface: SurfaceType,
  level: number,
  pitch: number,
): void {
  const voicing = SURFACES[surface];
  for (const mode of voicing.modes) {
    tone(voice, destination, time, {
      hz: mode.hz * pitch,
      level: mode.level * level,
      attack: 0.002,
      decay: mode.decay,
    });
  }
  if (voicing.crunchLevel > 0) {
    crunch(kit, voice, destination, time, CRUNCH_HZ * pitch, CRUNCH_Q, voicing.crunchLevel * level, vary(kit, 0.12));
  }
}
