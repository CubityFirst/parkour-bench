/**
 * Arm pose maths of the viewmodel: where each wrist is, how the hand is oriented and where the elbow points,
 * for idle / sprint swing / airborne / slide / wall run / vault / mantle, blended by smoothed weights.
 *
 * View space: the eye is the origin, -Z is straight ahead, +Y up, +X right. All numbers are metres / radians.
 * Hand orientation is absolute (not relative to the forearm): finger pitch (+ = up), finger yaw (+ = turns left)
 * and palm roll about the finger axis (+ = palm turns toward the body centre for the right hand).
 */
import { clamp, lerp, smoothstep } from './viewMath';

export interface ArmPose {
  /** Wrist target. */
  x: number;
  y: number;
  z: number;
  /** Finger pitch, finger yaw, palm roll. */
  hp: number;
  hy: number;
  hr: number;
  /** Elbow pole direction (need not be normalised). */
  px: number;
  py: number;
  pz: number;
}

export function makePose(): ArmPose {
  return { x: 0, y: 0, z: 0, hp: 0, hy: 0, hr: 0, px: 0, py: -1, pz: 0 };
}

/** out = lerp(out, b, t). */
export function mixPose(out: ArmPose, b: ArmPose, t: number): void {
  if (t <= 0.0005) return;
  out.x = lerp(out.x, b.x, t);
  out.y = lerp(out.y, b.y, t);
  out.z = lerp(out.z, b.z, t);
  out.hp = lerp(out.hp, b.hp, t);
  out.hy = lerp(out.hy, b.hy, t);
  out.hr = lerp(out.hr, b.hr, t);
  out.px = lerp(out.px, b.px, t);
  out.py = lerp(out.py, b.py, t);
  out.pz = lerp(out.pz, b.pz, t);
}

/** Everything the pose functions need; filled by PlayerBody once per frame (all values already smoothed). */
export interface PoseInputs {
  /** Horizontal scale of lateral positions so the hands keep their place in narrow / wide windows. */
  aspectScale: number;
  stridePhase: number;
  /** 0..1 arm swing amplitude (grounded / wall running, grows with speed). */
  runAmt: number;
  /** 0..1 airborne weight. */
  air: number;
  /** Vertical speed in m/s (airborne arm drift). */
  vy: number;
  /** 0..1 slide weight. */
  slide: number;
  /** 0..1 weights of a wall run on the left / right wall. */
  wallL: number;
  wallR: number;
  vault: number;
  vaultProgress: number;
  mantle: number;
  mantleProgress: number;
  /** 0..1 how far the camera looks down (pushes the arms out of the way of the legs). */
  lookDown: number;
}

/* --------------------------------- keyframes ------------------------------- */

/** Channel order of a keyframe row: x (xSide), y, z, finger pitch, finger yaw (xSide), roll (xSide). */
interface KeyTable {
  readonly t: readonly number[];
  readonly x: readonly number[];
  readonly y: readonly number[];
  readonly z: readonly number[];
  readonly hp: readonly number[];
  readonly hy: readonly number[];
  readonly hr: readonly number[];
}

/**
 * Vault: reach forward onto the obstacle (palms down), keep the hands planted while the body passes over
 * (in view space they slide back toward the camera and down), then push off and release.
 */
const VAULT_KEYS: KeyTable = {
  t: [0, 0.2, 0.68, 1],
  x: [0.27, 0.17, 0.2, 0.28],
  y: [-0.25, -0.14, -0.36, -0.3],
  z: [-0.4, -0.56, -0.3, -0.32],
  hp: [-0.2, -0.05, -0.2, -0.2],
  hy: [0.25, 0.15, 0.1, 0.25],
  hr: [0.5, 0.12, 0.12, 0.5],
};

/** Mantle: reach up to the ledge, grab, pull (hands slide down in view), push up on the ledge, release. */
const MANTLE_KEYS: KeyTable = {
  t: [0, 0.28, 0.5, 0.82, 1],
  x: [0.27, 0.2, 0.19, 0.22, 0.28],
  y: [-0.25, -0.09, -0.16, -0.38, -0.32],
  z: [-0.4, -0.52, -0.44, -0.24, -0.3],
  hp: [-0.2, 0.3, 0, -0.3, -0.2],
  hy: [0.25, 0.12, 0.1, 0.1, 0.25],
  hr: [0.5, 0.15, 0.1, 0.1, 0.5],
};

/** Scratch result of sampleKeys (x, y, z, hp, hy, hr). */
const _k = [0, 0, 0, 0, 0, 0];

/** Smoothstep-interpolated keyframe sample into `_k`. */
function sampleKeys(tab: KeyTable, time: number): void {
  const n = tab.t.length;
  const t = clamp(time, 0, 1);
  let i = 0;
  while (i < n - 2 && t > (tab.t[i + 1] as number)) i++;
  const t0 = tab.t[i] as number;
  const t1 = tab.t[i + 1] as number;
  const u = smoothstep(t0, t1, t);
  _k[0] = lerp(tab.x[i] as number, tab.x[i + 1] as number, u);
  _k[1] = lerp(tab.y[i] as number, tab.y[i + 1] as number, u);
  _k[2] = lerp(tab.z[i] as number, tab.z[i + 1] as number, u);
  _k[3] = lerp(tab.hp[i] as number, tab.hp[i + 1] as number, u);
  _k[4] = lerp(tab.hy[i] as number, tab.hy[i + 1] as number, u);
  _k[5] = lerp(tab.hr[i] as number, tab.hr[i + 1] as number, u);
}

/* ----------------------------------- poses ---------------------------------- */

/** Relaxed hands, only the finger tips just peek into the bottom corners of the screen. */
function setIdle(o: ArmPose, sx: number, a: number): void {
  o.x = sx * 0.27 * a;
  o.y = -0.25;
  o.z = -0.4;
  o.hp = -0.2;
  o.hy = sx * 0.25;
  o.hr = sx * 0.5;
  o.px = sx * 0.7;
  o.py = -1;
  o.pz = 0.2;
}

/** Sprint swing layered over the idle pose: the arm opposite to the leading foot is forward and a little up. */
function addRun(o: ArmPose, sx: number, p: PoseInputs): void {
  const fwd = -sx * Math.cos(p.stridePhase); // -1 back .. +1 forward
  const r = p.runAmt;
  o.y += r * (0.015 + 0.055 * fwd);
  o.z += r * (-0.04 - 0.13 * fwd);
  o.x += sx * r * (-0.012 - 0.03 * fwd) * p.aspectScale;
  o.hp += r * (0.2 + 0.25 * fwd);
  o.hr = sx * (0.5 + 0.4 * r);
}

function setAir(o: ArmPose, sx: number, p: PoseInputs): void {
  o.x = sx * 0.33 * p.aspectScale;
  o.y = -0.23 + clamp(p.vy * 0.003, -0.025, 0.025);
  o.z = -0.38;
  o.hp = 0.1;
  o.hy = sx * 0.1;
  o.hr = sx * 0.3;
  o.px = sx * 1;
  o.py = -0.8;
  o.pz = 0.1;
}

/** Slide: arms tucked in close to the chest, hands low and pulled back. */
function setSlide(o: ArmPose, sx: number, p: PoseInputs): void {
  o.x = sx * 0.21 * p.aspectScale;
  o.y = -0.24;
  o.z = -0.32;
  o.hp = -0.5;
  o.hy = sx * 0.5;
  o.hr = sx * 0.9;
  o.px = sx * 1;
  o.py = -0.5;
  o.pz = 0.3;
}

/** The arm on the wall: reaches out sideways, palm toward the wall, with a faint slide jitter. */
function setWall(o: ArmPose, w: number, p: PoseInputs): void {
  o.x = w * 0.43 * p.aspectScale;
  o.y = -0.18;
  o.z = -0.4 + 0.025 * Math.sin(p.stridePhase * 2);
  o.hp = 0.15;
  o.hy = -w * 0.2;
  o.hr = -w * 1.3;
  o.px = w * 0.3;
  o.py = -1;
  o.pz = 0.4;
}

const _tmp = makePose();

/**
 * Compute the wrist target / hand orientation / elbow pole for one arm (`sx` = -1 left, +1 right).
 * Order of blending: idle+run -> air -> slide -> wall -> vault -> mantle (later states win).
 */
export function computeArmPose(out: ArmPose, sx: number, p: PoseInputs): void {
  setIdle(out, sx, p.aspectScale);
  addRun(out, sx, p);
  // Looking down: hands drop out of the way (legs and shoes are the subject then).
  out.y -= 0.1 * p.lookDown;

  if (p.air > 0.0005) {
    setAir(_tmp, sx, p);
    mixPose(out, _tmp, p.air);
  }
  if (p.slide > 0.0005) {
    setSlide(_tmp, sx, p);
    mixPose(out, _tmp, p.slide);
  }
  const wall = sx > 0 ? p.wallR : p.wallL;
  if (wall > 0.0005) {
    setWall(_tmp, sx, p);
    mixPose(out, _tmp, wall);
  }
  if (p.vault > 0.0005) {
    // The right hand leads, the left one lands a beat later.
    sampleKeys(VAULT_KEYS, p.vaultProgress - (sx < 0 ? 0.05 : 0));
    keyToPose(_tmp, sx, p, 1, 0.2);
    mixPose(out, _tmp, p.vault);
  }
  if (p.mantle > 0.0005) {
    sampleKeys(MANTLE_KEYS, p.mantleProgress - (sx < 0 ? 0.04 : 0));
    keyToPose(_tmp, sx, p, 0.8, 0.6);
    mixPose(out, _tmp, p.mantle);
  }
}

/** Convert the keyframe scratch into a pose (elbows pushed outward by `poleOut`, up/down by `poleUp`). */
function keyToPose(o: ArmPose, sx: number, p: PoseInputs, poleOut: number, poleUp: number): void {
  o.x = sx * (_k[0] as number) * p.aspectScale;
  o.y = _k[1] as number;
  o.z = _k[2] as number;
  o.hp = _k[3] as number;
  o.hy = sx * (_k[4] as number);
  o.hr = sx * (_k[5] as number);
  o.px = sx * poleOut;
  o.py = -(1 - poleUp);
  o.pz = 0.2;
}
