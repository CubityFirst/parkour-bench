import { DEG, lerp, remap01, smoothstep } from '../../util/math';
import { strideLength, type PlayerController } from '../PlayerController';
import { TUNING } from '../tuning';

/**
 * The step cycle at the moment that is being drawn. The controller only advances it once per
 * physics step, which would be visible as jitter on fast displays.
 */
export function interpolatedStride(player: PlayerController, alpha: number): number {
  const striding = player.state === 'ground' || player.state === 'wallRun';
  if (!striding || player.speed < 0.5) return player.stridePhase;
  return player.stridePhase - ((1 - alpha) * TUNING.fixedStep * player.speed) / strideLength(player.speed);
}

/** Where a foot is during the run cycle, relative to the point on the ground below the hips. */
export interface FootPlacement {
  /** Ankle position along the running direction. */
  forward: number;
  /** Ankle height above the ground. */
  height: number;
  /** Radians, positive with the toes up. */
  pitch: number;
  toeBend: number;
  /** 1 while the foot carries weight, 0 in the air. */
  contact: number;
}

/** Ankle above the sole, and the ball of the foot relative to the ankle. */
export const ANKLE_HEIGHT = 0.085;
const BALL_FORWARD = 0.115;
const BALL_HEIGHT = 0.025;

/** Lowest the ankle can be above the ground when the foot is tilted: it rests on heel or ball. */
export function ankleClearance(pitch: number): number {
  const s = Math.sin(pitch);
  const c = Math.cos(pitch);
  return Math.max(BALL_HEIGHT + (ANKLE_HEIGHT - BALL_HEIGHT) * c - BALL_FORWARD * s, ANKLE_HEIGHT * c + 0.055 * s);
}

/** One way of moving the leg: where the ball lands and leaves, and keys of the ankle in between. */
interface Gait {
  speed: number;
  strike: number;
  leave: number;
  /** [progress of the swing, ankle forward, ankle height, foot pitch in degrees] */
  swing: readonly (readonly [number, number, number, number])[];
}

const GAITS: readonly Gait[] = [
  {
    speed: 2,
    strike: 0.32,
    leave: -0.28,
    swing: [[0.2, -0.36, 0.2, -45], [0.4, -0.18, 0.22, -30], [0.6, 0.06, 0.17, -10], [0.78, 0.22, 0.13, 6], [0.9, 0.27, 0.11, 12]],
  },
  {
    speed: 5.6,
    strike: 0.38,
    leave: -0.36,
    swing: [[0.18, -0.54, 0.33, -80], [0.38, -0.38, 0.47, -78], [0.58, 0.04, 0.4, -32], [0.76, 0.3, 0.26, -2], [0.9, 0.37, 0.14, 10]],
  },
  {
    speed: 9.4,
    strike: 0.42,
    leave: -0.42,
    swing: [[0.17, -0.6, 0.38, -95], [0.36, -0.42, 0.62, -100], [0.56, 0.06, 0.56, -45], [0.75, 0.42, 0.42, -6], [0.9, 0.46, 0.2, 12]],
  },
];

/** Heel lift at the end of the push-off. */
const PUSH_OFF = 52 * DEG;

/** Stance: the ball of the foot is planted and travels backwards exactly as fast as the ground. */
function stance(u: number, strike: number, leave: number, out: FootPlacement): void {
  const landing = 7 * DEG * (1 - smoothstep(u, 0, 0.18));
  const heelLift = PUSH_OFF * smoothstep(u, 0.42, 1.08);
  const pitch = landing - heelLift;
  const ball = lerp(strike, leave, u);
  const rise = ANKLE_HEIGHT - BALL_HEIGHT;
  out.forward = ball - BALL_FORWARD * Math.cos(pitch) - rise * Math.sin(pitch);
  out.height = BALL_HEIGHT + rise * Math.cos(pitch) - BALL_FORWARD * Math.sin(pitch);
  out.pitch = pitch;
  out.toeBend = heelLift;
  out.contact = 1;
}

const from: FootPlacement = { forward: 0, height: 0, pitch: 0, toeBend: 0, contact: 0 };
const to: FootPlacement = { forward: 0, height: 0, pitch: 0, toeBend: 0, contact: 0 };

/** Cubic through a list of keys, smooth across every key; `slopeIn` / `slopeOut` are the end tangents. */
function curve(times: number[], values: number[], t: number, slopeIn: number, slopeOut: number): number {
  let i = 1;
  while (i < times.length - 1 && t > times[i]) i++;
  const slope = (k: number): number => {
    if (k === 0) return slopeIn;
    if (k === times.length - 1) return slopeOut;
    return (values[k + 1] - values[k - 1]) / (times[k + 1] - times[k - 1]);
  };
  const span = times[i] - times[i - 1];
  const s = (t - times[i - 1]) / span;
  const s2 = s * s;
  const s3 = s2 * s;
  return (
    values[i - 1] * (2 * s3 - 3 * s2 + 1) +
    slope(i - 1) * span * (s3 - 2 * s2 + s) +
    values[i] * (3 * s2 - 2 * s3) +
    slope(i) * span * (s3 - s2)
  );
}

/**
 * Leg motion of a run: `cycle` 0..1 starts when the foot strikes the ground. Low speeds shuffle,
 * high speeds kick the heel up and drive the knee.
 */
export function placeFoot(cycle: number, speed: number, out: FootPlacement): FootPlacement {
  const upper = speed < GAITS[1].speed ? 1 : 2;
  const a = GAITS[upper - 1];
  const b = GAITS[upper];
  const mix = remap01(speed, a.speed, b.speed);
  const strike = lerp(a.strike, b.strike, mix);
  const leave = lerp(a.leave, b.leave, mix);
  const cycleLength = 2 * strideLength(Math.max(speed, 1));
  const duty = (strike - leave) / cycleLength;
  if (cycle < duty) {
    stance(cycle / duty, strike, leave, out);
    return out;
  }

  const u = (cycle - duty) / (1 - duty);
  stance(1, strike, leave, from);
  stance(0, strike, leave, to);
  const times = [0];
  const forward = [from.forward];
  const height = [from.height];
  const pitch = [from.pitch];
  a.swing.forEach((key, i) => {
    const other = b.swing[i];
    times.push(lerp(key[0], other[0], mix));
    forward.push(lerp(key[1], other[1], mix));
    height.push(lerp(key[2], other[2], mix));
    pitch.push(lerp(key[3], other[3], mix) * DEG);
  });
  times.push(1);
  forward.push(to.forward);
  height.push(to.height);
  pitch.push(to.pitch);
  // Leaves and meets the ground at (nearly) the speed at which the ground moves.
  const groundSlope = -cycleLength * (1 - duty) * 0.6;
  out.forward = curve(times, forward, u, groundSlope, groundSlope);
  out.height = curve(times, height, u, 1.2, -0.6);
  out.pitch = curve(times, pitch, u, -3, 0);
  out.toeBend = from.toeBend * (1 - smoothstep(u, 0, 0.16)) - 0.16 * smoothstep(u, 0.7, 0.95) * (1 - smoothstep(u, 0.95, 1));
  out.contact = 0;
  return out;
}
