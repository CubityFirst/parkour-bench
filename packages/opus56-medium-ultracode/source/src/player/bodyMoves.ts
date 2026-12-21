import { Euler, Matrix4, Quaternion, Vector3 } from 'three';
import { BODY } from '../config';
import { HANDLE_DROP, LIMB } from './bodyGeometry';
import type { Pose } from './bodyPose';
import { mix, smoothstep } from './motion';

/** What the poses need to know, already turned into the body's own frame. */
export interface MoveContext {
  /** Height of the ground below the eyes (negative). */
  floor: number;
  stridePhase: number;
  /** 0 standing still .. 1 sprinting. */
  effort: number;
  /** Unit direction of travel: x right, z ahead is negative. */
  readonly travel: Vector3;
  /** Metres climbed per metre travelled; negative downhill. */
  slope: number;
  /** 0 rising or level .. 1 falling fast. */
  fall: number;
  /** The leg that goes first through the air: -1 left, 1 right. */
  leadLeg: -1 | 1;
  wallSide: -1 | 0 | 1;
  readonly wallNormal: Vector3;
  progress: number;
  modeTime: number;
  /** Top edge the hands press on during a vault or mantle, once known. */
  readonly ledge: Vector3;
  ledgeKnown: boolean;
}

const SIDES = [0, 1] as const;
/** -1 for the left side, 1 for the right. */
const signOf = (side: 0 | 1): -1 | 1 => (side === 0 ? -1 : 1);

const HALF_TURN = Math.PI;
const FULL_TURN = Math.PI * 2;

// ------------------------------------------------------------------ building

const euler = new Euler(0, 0, 0, 'YXZ');
const basis = new Matrix4();
const fingersUp = new Vector3();
const palmBack = new Vector3();
const thumb = new Vector3();
const contact = new Vector3();

function setTorso(pose: Pose, y: number, z: number, lean: number, twist = 0, tilt = 0): void {
  pose.hip.set(0, y, z);
  pose.torso.setFromEuler(euler.set(-lean, twist, tilt));
}

/** Orients a hand by where its fingers point and which way the palm faces. */
function aimHand(hand: Quaternion, fx: number, fy: number, fz: number, px: number, py: number, pz: number): void {
  fingersUp.set(-fx, -fy, -fz).normalize();
  palmBack.set(-px, -py, -pz);
  palmBack.addScaledVector(fingersUp, -palmBack.dot(fingersUp)).normalize();
  thumb.crossVectors(fingersUp, palmBack);
  hand.setFromRotationMatrix(basis.makeBasis(thumb, fingersUp, palmBack));
}

/** Lays an aimed hand on a surface so that its palm touches `point`. */
function pressPalm(pose: Pose, side: 0 | 1, point: Vector3): void {
  // In the hand's frame the palm centre is below the wrist, on the -Z face.
  pose.wrist[side].set(0, 0.055, 0.02).applyQuaternion(pose.hand[side]).add(point);
}

/** How high the ankle must sit for a pitched shoe to rest on the ground. */
function ankleRise(pitch: number): number {
  const up = LIMB.ankleHeight * Math.cos(pitch);
  const slope = Math.sin(pitch);
  return Math.max(up + LIMB.heel * slope, up - LIMB.toe * slope);
}

/** Places a foot; `pitch` lifts the toes when positive. */
function setFoot(pose: Pose, side: 0 | 1, x: number, soleY: number, z: number, pitch: number, turn = 0): void {
  pose.ankle[side].set(x, soleY + ankleRise(pitch), z);
  pose.foot[side].setFromEuler(euler.set(pitch, turn, 0));
}

function relaxPoles(pose: Pose): void {
  for (const side of SIDES) {
    const sign = signOf(side);
    pose.knee[side].set(sign * 0.12, 0.1, -1);
    pose.elbow[side].set(sign * 0.55, -0.5, 0.8);
  }
  pose.shrug.set(0, 0, 0);
  pose.grip.set(0.55, 0.55, 0);
  // Parked where the cable would be, so the trolley grows in place.
  pose.handle.set(0, BODY.handReach - BODY.standEye - HANDLE_DROP, -0.22);
}

// ---------------------------------------------------------------- run cycle

/**
 * One leg's cycle: time (0..1 from its own landing), distance ahead, height of
 * the sole and pitch of the foot. The first two keys are the time on the ground.
 */
const STRIDE_KEYS = [
  [0, 0.4, 0, 0.12],
  [0.25, -0.46, 0.0, -0.6],
  [0.42, -0.56, 0.36, -1.25],
  [0.6, -0.05, 0.4, -0.75],
  [0.8, 0.44, 0.24, 0.1],
  [1, 0.4, 0, 0.12],
] as const;

const strideSample = { ahead: 0, height: 0, pitch: 0 };

function sampleStride(phase: number): typeof strideSample {
  const time = (((phase / FULL_TURN) % 1) + 1) % 1;
  let k = 0;
  while (k < STRIDE_KEYS.length - 2 && time >= STRIDE_KEYS[k + 1][0]) k++;
  const count = STRIDE_KEYS.length - 1;
  const from = STRIDE_KEYS[k];
  const to = STRIDE_KEYS[k + 1];
  const before = STRIDE_KEYS[(k + count - 1) % count];
  const after = STRIDE_KEYS[((k + 1) % count) + 1];
  const span = to[0] - from[0];
  const t = (time - from[0]) / span;
  const spanBefore = k === 0 ? 1 - before[0] : from[0] - before[0];
  const spanAfter = k === count - 1 ? after[0] : after[0] - to[0];

  // Cubic curve through the keys, wrapping from the last back to the first.
  const curve = (channel: 1 | 2 | 3): number => {
    const slopeIn = ((to[channel] - before[channel]) / (span + spanBefore)) * span;
    const slopeOut = ((after[channel] - from[channel]) / (span + spanAfter)) * span;
    const t2 = t * t;
    const t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * from[channel] + (t3 - 2 * t2 + t) * slopeIn
      + (3 * t2 - 2 * t3) * to[channel] + (t3 - t2) * slopeOut;
  };
  // While planted the foot moves back in step with the ground.
  strideSample.ahead = k === 0 ? mix(from[1], to[1], t) : curve(1);
  strideSample.height = k === 0 ? 0 : Math.max(0, curve(2));
  strideSample.pitch = curve(3);
  return strideSample;
}

/** Runs both legs. The left foot lands at phase 0, the right half a turn on. */
function strideLegs(pose: Pose, context: MoveContext, amount: number, lift: number, soleY: number, back: number): void {
  const { travel, stridePhase } = context;
  for (const side of SIDES) {
    const sign = signOf(side);
    const { ahead, height, pitch } = sampleStride(stridePhase - (side === 0 ? 0 : HALF_TURN));
    const step = ahead * amount;
    setFoot(
      pose, side,
      sign * mix(0.105, 0.075, amount) + travel.x * step,
      soleY + height * amount * lift,
      back + travel.z * step - (1 - amount) * (side === 0 ? 0.03 : -0.01),
      pitch * amount,
      (1 - amount) * -sign * 0.12,
    );
  }
}

/** Arms swing against the legs, elbows bent, hands level with the chest in front. */
function swingArms(pose: Pose, context: MoveContext, amount: number): void {
  for (const side of SIDES) {
    const sign = signOf(side);
    const forward = 0.5 + 0.5 * Math.cos(context.stridePhase) * sign;
    const pump = smoothstep(0, 1, forward);
    pose.wrist[side].set(
      sign * mix(0.25, mix(0.31, 0.285, pump), amount),
      mix(-0.86, mix(-0.62, -0.36, pump), amount),
      mix(0.02, mix(0.2, -0.33, pump), amount),
    );
    aimHand(pose.hand[side], -sign * 0.12 * amount, mix(-1, mix(-0.5, 0.45, pump), amount), mix(-0.12, -1, amount), -sign, -0.1, 0);
  }
  pose.grip.x = pose.grip.y = mix(0.45, 1.52, amount);
}

// -------------------------------------------------------------------- moves

export function poseOnFeet(pose: Pose, context: MoveContext): void {
  const { effort, floor, stridePhase } = context;
  relaxPoles(pose);
  setTorso(pose, mix(-0.75, -0.765, effort), mix(0.18, 0.2, effort), mix(-0.05, 0.17, effort), Math.cos(stridePhase) * 0.13 * effort);
  strideLegs(pose, context, smoothstep(0, 0.55, effort) * mix(0.75, 1, effort), mix(0.5, 1, effort), floor, mix(-0.07, 0.12, effort));
  swingArms(pose, context, effort);
}

export function poseCrouch(pose: Pose, context: MoveContext): void {
  const { floor } = context;
  const amount = Math.min(1, context.effort * 2.4);
  relaxPoles(pose);
  setTorso(pose, floor + 0.33, 0.3, 0.75);
  strideLegs(pose, context, amount * 0.5, 0.35, floor, 0.1);
  for (const side of SIDES) {
    const sign = signOf(side);
    pose.wrist[side].set(sign * 0.27, floor + 0.36, -0.16 + Math.cos(context.stridePhase) * sign * 0.07 * amount);
    aimHand(pose.hand[side], -sign * 0.3, -0.3, -1, -sign * 0.4, -1, 0);
  }
}

/** Legs stretched ahead, leaning back on one hand that trails behind. */
export function poseSlide(pose: Pose, context: MoveContext): void {
  const { floor, modeTime } = context;
  // A little chatter from the roof passing underneath.
  const chatter = Math.sin(modeTime * 41) * 0.004;
  relaxPoles(pose);
  setTorso(pose, floor + 0.13, -0.02, -0.5, 0.12);
  setFoot(pose, 1, 0.12, floor + chatter, -0.82, 0.75, -0.1);
  setFoot(pose, 0, -0.17, floor, -0.5, 0.15, 0.2);
  pose.knee[0].set(-0.55, 1, 0);
  pose.knee[1].set(0.2, 1, -0.2);

  aimHand(pose.hand[0], -0.7, -0.1, 0.7, 0, -1, 0);
  pressPalm(pose, 0, contact.set(-0.46, floor + chatter, 0.28));
  pose.elbow[0].set(-0.4, 0.3, 1);
  pose.wrist[1].set(0.43, -0.33 + chatter, -0.3);
  aimHand(pose.hand[1], -0.15, 0.25, -1, -0.5, -1, 0);
  pose.elbow[1].set(0.8, -0.6, 0.3);
  pose.grip.set(0.08, 0.4, 0);
}

/** A split leap that gathers both feet underneath for the landing. */
export function poseAir(pose: Pose, context: MoveContext): void {
  const { fall, leadLeg, modeTime } = context;
  const spread = smoothstep(0, 0.3, modeTime);
  relaxPoles(pose);
  setTorso(pose, -0.75, 0.16, mix(0.16, 0.05, fall), -leadLeg * 0.1 * (1 - fall));
  for (const side of SIDES) {
    const sign = signOf(side);
    const leads = sign === leadLeg;
    setFoot(
      pose, side, sign * 0.1,
      mix(leads ? -1.3 : -1.34, leads ? -1.5 : -1.47, fall),
      mix(leads ? -0.32 : 0.46, leads ? -0.3 : -0.12, fall),
      mix(leads ? 0.05 : -0.95, 0.12, fall),
    );
    const drift = Math.sin(modeTime * 5 + side * 1.9) * 0.012;
    pose.wrist[side].set(
      sign * mix(0.4, 0.5, spread),
      mix(-0.42, -0.26, fall) + drift - (leads ? 0.05 : 0),
      mix(-0.24, -0.3, spread) + (leads ? 0.08 : 0),
    );
    aimHand(pose.hand[side], sign * 0.55, 0.12, -1, -sign * 0.15, -1, -0.1);
    pose.elbow[side].set(sign * 0.4, -1, 0.5);
  }
  pose.grip.set(0.28, 0.28, 0);
}

/** Feet drive along the wall while the near hand skims it. */
export function poseWallRun(pose: Pose, context: MoveContext): void {
  const { wallSide, wallNormal, stridePhase } = context;
  relaxPoles(pose);
  // Hips hang away from the wall, feet reach in to it.
  setTorso(pose, -0.75, 0.17, 0.14, Math.cos(stridePhase) * 0.08, -wallSide * 0.1);
  strideLegs(pose, context, 0.9, 0.9, -1.52, 0.1);
  for (const side of SIDES) {
    pose.ankle[side].x += -wallNormal.x * 0.13;
    pose.ankle[side].z += -wallNormal.z * 0.13;
  }
  swingArms(pose, context, 0.9);
  if (wallSide === 0) return;

  const near = wallSide < 0 ? 0 : 1;
  const { x: nx, z: nz } = wallNormal;
  const skim = Math.sin(stridePhase) * 0.02;
  // Leaves room for the thickness of the sleeve and for painted panels.
  const gap = BODY.halfWidth - 0.09;
  contact.set(-nx * gap + context.travel.x * 0.46, -0.22 + skim, -nz * gap + context.travel.z * 0.46);
  aimHand(pose.hand[near], context.travel.x, 0.75, context.travel.z, -nx, 0, -nz);
  pressPalm(pose, near, contact);
  pose.elbow[near].set(wallSide * 0.2, -1, 0.3);
  if (near === 0) pose.grip.x = 0.06;
  else pose.grip.y = 0.06;
}

/** Nearest the hands come to the eyes, and the steepest line of sight to them that is still in view. */
const HANDS_AHEAD = 0.52;
const HANDS_SLOPE = 0.74;
/** The rim of a ledge while the body still hangs against the wall below it. */
const RIM_AHEAD = 0.45;

/**
 * Puts both palms on the ledge, or holds them ready while it is out of reach.
 * An edge that sinks out of view takes the hands along only as far as they can
 * still be seen: a palm in the right line of sight reads as touching it.
 */
function pressLedge(pose: Pose, context: MoveContext, spread: number, release: number): void {
  const { ledge, ledgeKnown } = context;
  // Hands rise into view on the way in and come down onto the edge.
  const distance = ledgeKnown ? -ledge.z : 2;
  const ready = smoothstep(0.85, 1.4, distance);
  // They lift off once the body has passed over them.
  const letGo = Math.max(release, smoothstep(0.35, -0.35, distance));
  for (const side of SIDES) {
    const sign = signOf(side);
    aimHand(pose.hand[side], -sign * 0.22, mix(0, 0.35, ready), -1, 0, -1, -0.35 * ready);
    // Below the edge the arms only reach its rim; from above they reach past it.
    const ahead = mix(RIM_AHEAD, Math.max(distance, HANDS_AHEAD), smoothstep(-0.05, -0.45, ledge.y));
    const elbowsUp = ledgeKnown ? smoothstep(-0.75, -0.35, ledge.y) : 0;
    contact.set(ledge.x + sign * spread, Math.max(ledge.y, -ahead * HANDS_SLOPE), -ahead);
    contact.lerp(palmBack.set(sign * spread, -0.4, -0.55), ready);
    contact.lerp(palmBack.set(sign * 0.3, -0.42, -0.5), letGo);
    pressPalm(pose, side, contact);
    // Raised over a high edge, so the forearms do not cut through it.
    pose.elbow[side].set(sign * 0.9, mix(-0.1, 1.6, elbowsUp), 0.6);
  }
  pose.grip.set(0.12, 0.12, 0);
}

/** Hands planted, knees tucked, both feet swung through between them. */
export function poseVault(pose: Pose, context: MoveContext): void {
  const { progress } = context;
  const through = smoothstep(0.2, 0.85, progress);
  relaxPoles(pose);
  setTorso(pose, mix(-0.66, -0.56, Math.sin(progress * Math.PI)), mix(0.24, 0.08, through), mix(0.45, -0.1, through), 0, 0.1);
  for (const side of SIDES) {
    const sign = signOf(side);
    setFoot(pose, side, 0.08 + sign * 0.09, mix(-0.88, -0.93, through), mix(0.42, -0.42, through) + sign * 0.06, mix(-0.9, 0.2, through));
    pose.knee[side].set(sign * 0.35, 0.7, -1);
  }
  pressLedge(pose, context, 0.2, smoothstep(0.72, 0.95, progress));
}

/** Hang, pull, then press down as the chest comes over the edge. */
export function poseMantle(pose: Pose, context: MoveContext): void {
  const { progress } = context;
  const over = smoothstep(0.45, 0.95, progress);
  relaxPoles(pose);
  // Shoulders reach over the hands to press; the chest stays out of view.
  const press = smoothstep(0.05, 0.3, progress);
  setTorso(pose, mix(-0.74, -0.58, over), mix(0.14, 0.24, over), mix(0.05, 0.5, press) - 0.2 * over);
  pose.shrug.set(0, mix(0.1, -0.05, press), -0.15 * press * (1 - over));
  for (const side of SIDES) {
    const sign = signOf(side);
    // One knee comes up over the edge first, the other leg follows.
    const own = smoothstep(side === 1 ? 0.3 : 0.55, side === 1 ? 0.8 : 1, progress);
    setFoot(pose, side, sign * 0.1, mix(-1.5, -0.95, own), mix(0.12, -0.12, own), mix(-0.75, 0, own));
  }
  pressLedge(pose, context, 0.26, smoothstep(0.8, 1, progress));
}

/** How far ahead of the eyes the trolley hangs, so that the grip is in view. */
const GRIP_AHEAD = 0.42;

/** Both hands on the trolley, legs dangling ahead with both shoes in view. */
export function poseZip(pose: Pose, context: MoveContext): void {
  const swing = Math.sin(context.modeTime * 2.3);
  relaxPoles(pose);
  // Hanging pulls the shoulders up and brings the chest under the hands.
  setTorso(pose, -0.5, 0, -0.1, 0, swing * 0.03);
  pose.shrug.set(0, 0.09, -0.04);
  // Measured from the feet, which hang at a fixed distance below the cable.
  pose.handle.set(0, context.floor + BODY.handReach - HANDLE_DROP + context.slope * GRIP_AHEAD, -GRIP_AHEAD);
  for (const side of SIDES) {
    const sign = signOf(side);
    const dangle = Math.sin(context.modeTime * 2.9 + side * 1.3) * 0.02;
    aimHand(pose.hand[side], 0, 1, -0.12, 0, -0.12, -1);
    // Fingers close over the bar from behind it.
    contact.set(sign * 0.18, pose.handle.y - 0.03, pose.handle.z + 0.012);
    pressPalm(pose, side, contact);
    // Elbows high keep the sleeves in the top corners, clear of the route ahead.
    pose.elbow[side].set(sign * 0.3, 1, -0.3);
    const ahead = side === 0 ? -0.8 : -0.72;
    setFoot(pose, side, sign * 0.13 + swing * 0.015, (side === 0 ? -0.83 : -0.88) + dangle, ahead, side === 0 ? 0.3 : 0.05, -sign * 0.08);
    pose.knee[side].set(sign * 0.18, 1, -0.6);
  }
  pose.grip.set(1.25, 1.25, 1);
}
