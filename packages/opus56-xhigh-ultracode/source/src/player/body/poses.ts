import * as THREE from 'three';
import { clamp, DEG, lerp, remap01, smoothstep } from '../../util/math';
import { BodyPose, LEFT, mixLimb, RIGHT, SIDES, sideSign, type ArmPose, type LegPose, type Side } from './BodyPose';
import { ANKLE_HEIGHT, ankleClearance, placeFoot, type FootPlacement } from './gait';
import { TROLLEY_BAR } from './bodyMesh';

/** Everything the poses depend on, already converted to the body's frame. */
export interface PoseInput {
  /** Eye and base of the neck; both already contain bob, dips and ducking of the camera. */
  eye: THREE.Vector3;
  neck: THREE.Vector3;
  /** Seconds, for breathing and other idle motion. */
  time: number;
  stateTime: number;
  /** Progress of a vault or mantle. */
  progress: number;
  stride: number;
  speed: number;
  verticalSpeed: number;
  /** Running direction relative to where the hips point, radians, positive to the left. */
  travel: number;
  /** 0..1: how far a hard landing has the runner reaching for the ground. */
  brace: number;
  /** Steps taken while turning on the spot, and how much the feet lift for them. */
  shuffle: number;
  shuffleLift: number;
  /** Ground height under each foot, relative to the body's origin. */
  ground: [number, number];
  /** Wall the runner is on: which side, its normal and its distance from the body axis. */
  wallSide: Side;
  wallNormal: THREE.Vector3;
  wallDistance: number;
  /** Obstacle edge of a vault or mantle: a point on it, and the direction away from the runner. */
  edge: THREE.Vector3;
  edgeInward: THREE.Vector3;
  /** Trolley on the zip-line cable. */
  trolley: THREE.Vector3;
}

const { sin, cos, PI } = Math;
const scratch = new BodyPose();
const foot: FootPlacement = { forward: 0, height: 0, pitch: 0, toeBend: 0, contact: 0 };
const offset = new THREE.Vector3();

/** Writes a vector given as (outwards, up, forward) for one side of the body. */
function aim(v: THREE.Vector3, side: Side, out: number, up: number, forward: number): THREE.Vector3 {
  return v.set(sideSign(side) * out, up, -forward);
}

function setGrip(arm: ArmPose, curl: number, thumb: number, spread: number): void {
  arm.grip.set(curl, thumb, spread);
}

/**
 * An open hand held out for balance: fingers forward and slightly up, palm turned down and away,
 * so that from the eyes the back of the hand with all its fingers is seen.
 */
function balanceHand(arm: ArmPose, side: Side, out: number, y: number, forward: number): void {
  aim(arm.wrist, side, out, y, forward);
  aim(arm.fingers, side, 0.18, 0.28, 0.9);
  aim(arm.palm, side, 0.42, -0.8, 0.35);
  aim(arm.elbow, side, 0.8, -0.7, -0.5);
  setGrip(arm, 0.2, 0.12, 0.8);
}

/** Foot direction from its pitch (toes up positive) and how far foot and knee turn outwards. */
function setFoot(leg: LegPose, side: Side, pitch: number, turnOut: number, kneeOut: number, toeBend = 0): void {
  aim(leg.toes, side, turnOut, sin(pitch), cos(pitch));
  aim(leg.instep, side, 0, cos(pitch), -sin(pitch));
  leg.bend.set(toeBend, sideSign(side) * kneeOut, 0);
}

/** Hips below the head. Ducking folds the body: the hips stay higher and move back. */
function setPelvis(pose: BodyPose, input: PoseInput, lean: number): number {
  const { eye, neck } = input;
  const fold = smoothstep(eye.y, 1.58, 0.72);
  pose.pelvis.set(
    lerp(eye.x, neck.x, 0.5),
    eye.y - lerp(0.715 + lean * 0.25, 0.39, fold),
    neck.z * 0.75 + 0.02 + lerp(0, 0.29, fold) + lean * 0.45,
  );
  pose.pelvisTurn.set(-lean - fold * 0.55, 0, 0);
  pose.chest.set(0, 0, 0);
  return fold;
}

// --------------------------------------------------------------- constraints

/** Keeps the sole on top of the ground, whatever the blend from the previous move is doing. */
export function keepFeetAbove(pose: BodyPose, ground: readonly [number, number]): void {
  for (const side of SIDES) {
    const { ankle, toes } = pose.legs[side];
    const pitch = Math.asin(clamp(toes.y / (toes.length() || 1), -1, 1));
    ankle.y = Math.max(ankle.y, ground[side] + ankleClearance(pitch));
  }
}

/** Keeps the hands on top of an obstacle once they are past its edge. */
export function keepHandsAbove(pose: BodyPose, input: PoseInput): void {
  for (const side of SIDES) {
    const { wrist } = pose.arms[side];
    const missing = input.edge.y + 0.036 - wrist.y;
    if (missing <= 0) continue;
    const inward = offset.subVectors(wrist, input.edge).dot(input.edgeInward);
    wrist.y += missing * smoothstep(inward, -0.1, -0.02) * (wrist.y > input.edge.y - 0.4 ? 1 : 0);
  }
}

// -------------------------------------------------------------------- ground

function stand(pose: BodyPose, input: PoseInput): void {
  const { eye, time } = input;
  const fold = setPelvis(pose, input, 0);
  const breath = sin(time * 1.7);
  pose.chest.y = breath * 0.003;
  for (const side of SIDES) {
    const arm = pose.arms[side];
    aim(arm.wrist, side, 0.228, eye.y - lerp(0.79, 0.52, fold) + breath * 0.004, lerp(-0.07, 0.24, fold) + sideSign(side) * 0.012);
    aim(arm.fingers, side, -0.02, -1, lerp(0.2, 0.5, fold));
    aim(arm.palm, side, -1, 0, -0.45);
    aim(arm.elbow, side, 0.35, 0, -1);
    setGrip(arm, 0.36 + breath * 0.01, 0.35, 0);

    const leg = pose.legs[side];
    const step = input.shuffle + (side === LEFT ? 0 : 1);
    const lift = Math.max(0, sin(step * PI)) * input.shuffleLift;
    const forward = side === LEFT ? 0.035 : -0.035;
    aim(leg.ankle, side, lerp(0.095, 0.13, fold), ANKLE_HEIGHT + input.ground[side] + lift * 0.07, forward - 0.02 - lerp(0, 0.05, fold));
    setFoot(leg, side, -lift * 0.35, 0.17, lerp(0.14, 0.45, fold));
  }
}

function run(pose: BodyPose, input: PoseInput): void {
  const { eye, stride, speed, travel } = input;
  const effort = smoothstep(speed, 2, 9.4);
  const backwards = Math.abs(travel) > PI / 2;
  const fold = setPelvis(pose, input, backwards ? 0 : lerp(0.05, 0.17, effort));
  const beat = cos(stride * PI);
  pose.pelvisTurn.y = -beat * lerp(5, 9, effort) * DEG;
  pose.pelvisTurn.z = -sin(stride * PI) * 2.5 * DEG;
  pose.chest.x = beat * lerp(5, 10, effort) * DEG;

  const forwardX = -sin(travel);
  const forwardZ = -cos(travel);
  for (const side of SIDES) {
    const cycle = (((stride - side) / 2) % 1 + 1) % 1;
    placeFoot(cycle, speed, foot);
    const leg = pose.legs[side];
    const lifted = foot.height - ANKLE_HEIGHT;
    const height = ANKLE_HEIGHT + lifted * lerp(1, 0.55, fold) + input.ground[side];
    const reach = foot.forward * lerp(1, 0.8, fold);
    aim(leg.ankle, side, lerp(0.085, 0.05, effort), height, 0);
    leg.ankle.x += pose.pelvis.x + forwardX * reach;
    leg.ankle.z += pose.pelvis.z - 0.05 + forwardZ * reach;
    // Running backwards the feet stay flatter and the heel does not kick.
    setFoot(leg, side, foot.pitch * (backwards ? 0.35 : 1), 0.06, lerp(0.06, 0.3, fold), foot.toeBend);
    swingArm(pose.arms[side], side, input, effort, fold);
  }
  if (fold > 0) pose.pelvis.y = Math.max(pose.pelvis.y, eye.y - 0.7);
}

/**
 * Arm swing, opposite to the leg of the same side. The elbow stays bent; at the front the fist comes
 * up into the lower edge of the view, at the back it passes the hip.
 */
function swingArm(arm: ArmPose, side: Side, input: PoseInput, effort: number, fold: number): void {
  const { neck, stride } = input;
  const sign = sideSign(side);
  // Quick through the bottom, a moment of hang time at both ends.
  const phase = (stride + 0.1) * PI;
  const swing = sign * (cos(phase) + 0.12 * cos(3 * phase)) * 0.94;
  const size = lerp(0.55, 1, effort) * lerp(1, 0.55, fold);
  const upper = (lerp(2, -3, effort) + swing * 46 * size) * DEG;
  const bend = (lerp(84, 90, effort) + (swing > 0 ? 7 : 4) * swing) * DEG;
  const inward = lerp(0.1, 0.32, remap01(swing, -1, 1)) + 0.03 * sign;

  const forearm = upper + bend;
  aim(arm.fingers, side, -sin(inward) * sin(forearm), -cos(forearm), sin(forearm) * cos(inward));
  aim(arm.wrist, side, 0.21, neck.y - 0.06, -neck.z);
  arm.wrist.y -= cos(upper) * 0.285;
  arm.wrist.z -= sin(upper) * 0.285;
  arm.wrist.addScaledVector(arm.fingers, 0.252);
  arm.wrist.y += (side === RIGHT ? 0.012 : 0) * effort;
  // The wrist trails the swing a little; the thumb stays on top.
  const lag = sign * sin(phase) * 0.16;
  arm.fingers.y -= lag * 0.8 + 0.06;
  aim(arm.palm, side, -1, -0.45, 0.1 - lag);
  aim(arm.elbow, side, 0.42, -0.5, -1);
  setGrip(arm, 0.9 + 0.05 * swing, 0.95, 0);
}

/** Palms towards the ground in front, fingers open. */
function braceArms(pose: BodyPose, input: PoseInput, weight: number): void {
  const { eye } = input;
  for (const side of SIDES) {
    const arm = scratch.arms[side];
    aim(arm.wrist, side, 0.25, eye.y - 0.33, 0.47);
    aim(arm.fingers, side, 0.05, 0.12, 1);
    aim(arm.palm, side, 0.25, -0.9, 0.2);
    aim(arm.elbow, side, 0.9, -0.5, -0.5);
    setGrip(arm, 0.14, 0.1, 0.75);
    mixLimb(pose.arms[side], arm, weight);
  }
}

export function groundPose(pose: BodyPose, input: PoseInput): void {
  stand(pose, input);
  run(scratch, input);
  pose.mix(scratch, smoothstep(input.speed, 0.3, 2.4));
  braceArms(pose, input, input.brace);
}

// ----------------------------------------------------------------------- air

export function airPose(pose: BodyPose, input: PoseInput): void {
  const { eye, time, verticalSpeed } = input;
  setPelvis(pose, input, 0.04);
  const rise = smoothstep(verticalSpeed, -2, 6.5);
  // Long falls: the arms circle and the legs pedal.
  const flail = smoothstep(-verticalSpeed, 13, 19);
  /** The leg that was swinging forward at take-off leads; the opposite arm goes with it. */
  const lead = ((Math.floor(input.stride) + 1) & 1) as Side;
  for (const side of SIDES) {
    const sign = sideSign(side);
    const leads = side === lead;
    const pedal = sin(time * 8 + (leads ? 0 : PI)) * flail;

    const leg = pose.legs[side];
    if (leads) {
      aim(leg.ankle, side, 0.09, lerp(0.11, 0.44, rise), lerp(0.28, 0.26, rise));
      setFoot(leg, side, lerp(6, -22, rise) * DEG, 0.06, 0.08);
    } else {
      aim(leg.ankle, side, 0.1, lerp(0.17, 0.33, rise), lerp(0.03, -0.52, rise));
      setFoot(leg, side, lerp(-14, -72, rise) * DEG, 0.06, 0.1);
    }
    leg.ankle.y += pose.pelvis.y - 0.935 + pedal * 0.08;
    leg.ankle.z += pose.pelvis.z - 0.05 - pedal * 0.16;

    const arm = pose.arms[side];
    const balance = scratch.arms[side];
    const drift = sin(time * 4.6 + side * 1.9) * 0.014;
    balanceHand(balance, side, 0.4 - (leads ? 0 : 0.03), eye.y - (leads ? 0.3 : 0.24) + drift, 0.36);
    balance.fingers.y += drift * 5;
    const circle = time * 11 + side * 1.3;
    balance.wrist.y += sin(circle) * 0.12 * flail;
    balance.wrist.z -= cos(circle) * 0.13 * flail;

    if (leads) {
      aim(arm.wrist, side, 0.35, eye.y - 0.42, -0.06);
      aim(arm.fingers, side, 0.3, -0.35, 0.75);
      aim(arm.palm, side, -0.5, -0.9, 0);
      aim(arm.elbow, side, 0.5, 0.1, -1);
      setGrip(arm, 0.4, 0.4, 0.2);
    } else {
      aim(arm.wrist, side, 0.18, eye.y - 0.2, 0.4);
      aim(arm.fingers, side, -0.1, 0.6, 0.8);
      aim(arm.palm, side, -1, -0.1, 0.1);
      aim(arm.elbow, side, 0.5, -0.9, -0.3);
      setGrip(arm, 0.42, 0.4, 0.2);
    }
    mixLimb(arm, balance, 1 - rise);
    pose.chest.x += leads ? sign * -7 * DEG * rise : 0;
  }
  braceArms(pose, input, input.brace);
}

// --------------------------------------------------------------------- slide

/** On one hip, left leg stretched out in front, right knee up, left hand out, right hand trailing. */
export function slidePose(pose: BodyPose, input: PoseInput): void {
  const { eye, time } = input;
  const high = Math.max(0, eye.y - 0.72);
  const rumble = sin(time * 31) * 0.004;
  pose.pelvis.set(0.02, 0.165 + high * 0.8, -0.27);
  pose.pelvisTurn.set(0.85, 0, -0.06);
  pose.chest.set(-0.1, 0, 0);

  const front = pose.legs[LEFT];
  aim(front.ankle, LEFT, 0.115, 0.135 + rumble, 1.07);
  setFoot(front, LEFT, 58 * DEG, 0.12, 0.12);
  const bent = pose.legs[RIGHT];
  aim(bent.ankle, RIGHT, 0.135, 0.1 + rumble, 0.76);
  setFoot(bent, RIGHT, 14 * DEG, 0.15, 0.2, 0.1);

  balanceHand(pose.arms[LEFT], LEFT, 0.38, eye.y - 0.19 + rumble, 0.4);
  const trailing = pose.arms[RIGHT];
  aim(trailing.wrist, RIGHT, 0.4, 0.075 + high * 0.6, -0.12);
  aim(trailing.fingers, RIGHT, 0.55, -0.25, -0.6);
  aim(trailing.palm, RIGHT, 0, -1, 0);
  aim(trailing.elbow, RIGHT, 0.8, 0.5, -0.6);
  setGrip(trailing, 0.12, 0.1, 0.8);
}

// ------------------------------------------------------------------ wall run

/** Moves a point along the wall normal until it is `gap` away from the surface. */
function pressToWall(point: THREE.Vector3, input: PoseInput, gap: number): void {
  point.addScaledVector(input.wallNormal, gap - input.wallDistance - point.dot(input.wallNormal));
}

export function wallRunPose(pose: BodyPose, input: PoseInput): void {
  const { eye, neck, stride, speed, wallNormal, wallSide } = input;
  const sign = sideSign(wallSide);
  const beat = cos(stride * PI);
  pose.pelvis.set(eye.x + sign * 0.1, eye.y - 0.725, neck.z + 0.06);
  pose.pelvisTurn.set(-0.14, -beat * 8 * DEG, sign * 14 * DEG);
  pose.chest.set(beat * 6 * DEG, 0, 0);

  for (const side of SIDES) {
    const cycle = (((stride - side) / 2) % 1 + 1) % 1;
    placeFoot(cycle, speed, foot);
    const lifted = Math.max(0, foot.height - ANKLE_HEIGHT);
    const leg = pose.legs[side];
    // The feet run on the wall itself: lifting a foot takes it away from the wall and up.
    leg.ankle.set(0, 0.16 + lifted * 0.62, pose.pelvis.z - 0.05 - foot.forward);
    pressToWall(leg.ankle, input, 0.112 + lifted * 0.34);
    const planted = 1 - smoothstep(lifted, 0.02, 0.25);
    setFoot(leg, side, foot.pitch, 0, 0, foot.toeBend);
    leg.instep.addScaledVector(wallNormal, 1.5 * planted);
    leg.bend.y = wallNormal.x * 0.34;
  }

  // Near hand: fingertips and palm glide along the wall, giving a little with every step.
  const near = pose.arms[wallSide];
  aim(near.wrist, wallSide, 0.4, eye.y - 0.1 + sin(stride * PI * 2) * 0.012, 0.45 + beat * sign * 0.025);
  pressToWall(near.wrist, input, 0.034);
  near.fingers.set(0, 0.62, -0.78).addScaledVector(wallNormal, -0.08);
  near.palm.copy(wallNormal).negate();
  // Elbow out and down along the wall. Tucked in, the forearm would twist by half a turn and pinch.
  aim(near.elbow, wallSide, 1, -0.4, -0.3);
  setGrip(near, 0.08, 0.05, 0.75);

  const freeSide: Side = wallSide === LEFT ? RIGHT : LEFT;
  const free = pose.arms[freeSide];
  balanceHand(free, freeSide, 0.4, eye.y - 0.27 + beat * sign * 0.05, 0.32 - beat * sign * 0.09);
}

// --------------------------------------------------------------------- vault

/** Position on top of the obstacle where a hand is planted, `inward` metres behind the edge. */
function onEdge(v: THREE.Vector3, side: Side, input: PoseInput, out: number, inward: number, up: number): THREE.Vector3 {
  const { edge, edgeInward } = input;
  // Right-hand direction along the edge.
  offset.set(-edgeInward.z, 0, edgeInward.x).multiplyScalar(sideSign(side) * out);
  return v.copy(edge).add(offset).addScaledVector(edgeInward, inward).setY(edge.y + up);
}

/**
 * Speed vault: both hands reach for the top, the hips rise behind them, the legs swing past on the
 * right and stretch forward again for the landing.
 */
export function vaultPose(pose: BodyPose, input: PoseInput): void {
  const { eye, neck, progress: t } = input;
  const ahead = -input.edge.z;
  const fold = smoothstep(t, 0, 0.42) * (1 - smoothstep(t, 0.72, 1));
  pose.pelvis.set(eye.x + 0.13 * fold, eye.y - lerp(0.72, 0.43, fold), neck.z + lerp(0.04, 0.16, fold) - 0.2 * smoothstep(t, 0.5, 0.8));
  pose.pelvisTurn.set(lerp(-0.15, -0.8, fold) + 0.7 * smoothstep(t, 0.5, 0.75), 0.25 * fold, -0.25 * fold);
  pose.chest.set(0, 0.012 * fold, 0);

  const tuck = smoothstep(t, 0.08, 0.42);
  const swing = smoothstep(t, 0.42, 0.72);
  const land = smoothstep(t, 0.82, 1);
  for (const side of SIDES) {
    const leads = side === RIGHT;
    const { ankle, bend, toes } = pose.legs[side];
    // Both legs pass on the right, so these are plain body coordinates, not mirrored ones.
    ankle.set(leads ? 0.1 : -0.08, leads ? 0.3 : 0.16, leads ? -0.12 : 0.5);
    ankle.lerp(offset.set(leads ? 0.36 : 0.25, leads ? 0.32 : 0.26, leads ? 0.02 : 0.34), tuck);
    ankle.lerp(offset.set(leads ? 0.31 : 0.17, leads ? 0.47 : 0.36, leads ? -0.68 : -0.5), swing);
    ankle.lerp(offset.set(leads ? 0.1 : -0.09, leads ? 0.13 : 0.17, leads ? -0.36 : -0.12), land);
    setFoot(pose.legs[side], side, lerp(lerp(-35, 25, swing), 2, land) * DEG, 0.08, 0);
    toes.x += 0.5 * tuck * (1 - swing);
    bend.y = lerp(0.1, 0.75, tuck * (1 - swing)) * (1 - land);

    const arm = pose.arms[side];
    aim(arm.wrist, side, 0.2, eye.y - 0.22, 0.47);
    aim(arm.fingers, side, 0, 0.35, 1);
    aim(arm.palm, side, -0.1, -1, 0.35);
    aim(arm.elbow, side, 0.8, -0.6, -0.4);
    setGrip(arm, 0.12, 0.1, 0.6);

    const planted = scratch.arms[side];
    onEdge(planted.wrist, side, input, 0.2, 0.2, 0.036);
    planted.fingers.set(0, -0.06, -1);
    planted.palm.set(0, -1, 0.06);
    aim(planted.elbow, side, 0.75, 0.2, -0.8);
    setGrip(planted, 0.05, 0.05, 0.75);
    mixLimb(arm, planted, 1 - smoothstep(ahead, 0.5, 0.95));

    // The hands push the obstacle away behind the body before they swing forward again. The right one
    // has to let go first: the legs come through there.
    const released = leads ? smoothstep(-ahead, -0.3, 0.55) : smoothstep(-ahead, -0.05, 1);
    const free = scratch.arms[side];
    balanceHand(free, side, 0.37, eye.y - 0.25, 0.36);
    mixLimb(arm, free, released);
  }
}

// -------------------------------------------------------------------- mantle

/** Hang from the edge, pull, lean over it, push down with straight arms and step up. */
export function mantlePose(pose: BodyPose, input: PoseInput): void {
  const { eye, neck, progress: t, edge } = input;
  const ahead = -edge.z;
  const over = smoothstep(t, 0.3, 0.7);
  pose.pelvis.set(eye.x, eye.y - lerp(0.72, 0.52, over), neck.z + lerp(0.02, 0.2, over) - 0.1 * smoothstep(t, 0.75, 1));
  pose.pelvisTurn.set(-0.7 * over, 0, 0);
  pose.chest.set(0, 0, 0);

  // Above the shoulders the fingers hook over the edge, below them the palms press down on it.
  const hang = smoothstep(edge.y - eye.y, -0.42, -0.02);
  const letGo = smoothstep(t, 0.66, 1);
  for (const side of SIDES) {
    const arm = pose.arms[side];
    onEdge(arm.wrist, side, input, 0.19, lerp(0.17, -0.035, hang), lerp(0.036, -0.045, hang));
    arm.fingers.set(0, lerp(-0.05, 0.85, hang), lerp(-1, -0.55, hang));
    arm.palm.set(0, lerp(-1, -0.5, hang), lerp(0.05, -0.85, hang));
    aim(arm.elbow, side, 0.6, lerp(0.35, -0.9, hang), lerp(-0.8, -0.2, hang));
    setGrip(arm, lerp(0.06, 0.42, hang), 0.15, 0.45);
    const free = scratch.arms[side];
    aim(free.wrist, side, 0.27, eye.y - 0.36, 0.3);
    aim(free.fingers, side, 0.1, 0.1, 1);
    aim(free.palm, side, -0.7, -0.7, 0);
    aim(free.elbow, side, 0.5, -0.4, -1);
    setGrip(free, 0.35, 0.3, 0.3);
    mixLimb(arm, free, letGo);

    const leads = side === RIGHT;
    const leg = pose.legs[side];
    const push = clamp(ahead - 0.1, 0.05, 0.45);
    const climb = smoothstep(t, leads ? 0.2 : 0.45, leads ? 0.6 : 0.95);
    aim(leg.ankle, side, 0.1, leads ? 0.34 : 0.2, push * (leads ? 1 : 0.85));
    ankleTo(leg, side, 0.11, leads ? 0.2 : 0.3, leads ? 0.16 : -0.3, climb);
    ankleTo(leg, side, 0.1, leads ? ANKLE_HEIGHT : 0.2, leads ? 0.08 : -0.42, letGo);
    setFoot(leg, side, lerp(leads ? 40 : 25, leads ? -5 : -50, climb) * DEG, 0.08, 0.29);
  }
}

function ankleTo(leg: LegPose, side: Side, out: number, up: number, forward: number, weight: number): void {
  leg.ankle.lerp(aim(offset, side, out, up, forward), weight);
}

// ---------------------------------------------------------------------- zip

/** Both hands on the trolley bar, body hanging, legs dangling forward and swinging along. */
export function zipPose(pose: BodyPose, input: PoseInput): void {
  const { eye, neck, stateTime, trolley } = input;
  const settled = smoothstep(stateTime, 0.1, 0.9);
  const swing = sin(stateTime * 1.9 - 0.9) * settled;
  const drift = sin(stateTime * 1.9) * settled;
  pose.pelvis.set(eye.x + drift * 0.03, eye.y - 0.735, neck.z - 0.1 - swing * 0.03);
  pose.pelvisTurn.set(0.32 + swing * 0.05, 0, drift * 0.05);
  pose.chest.set(0, 0.05, 1);

  for (const side of SIDES) {
    const arm = pose.arms[side];
    aim(arm.fingers, side, 0.02, 0.84, 0.54);
    aim(arm.palm, side, 0, -0.54, 0.84);
    // The bar lies across the palm at the base of the fingers.
    arm.wrist.copy(trolley).setY(trolley.y - TROLLEY_BAR.drop);
    arm.wrist.x += sideSign(side) * TROLLEY_BAR.grip;
    arm.wrist.addScaledVector(arm.fingers, -0.088).addScaledVector(arm.palm, -0.03);
    aim(arm.elbow, side, 1, -0.2, 0.1);
    setGrip(arm, 0.92, 0.46, 0);
  }
  const front = pose.legs[LEFT];
  aim(front.ankle, LEFT, 0.1 - drift * 0.05, eye.y - 0.66 + swing * 0.03, 0.73 + swing * 0.04);
  setFoot(front, LEFT, 38 * DEG, 0.1, 0.1);
  const bent = pose.legs[RIGHT];
  aim(bent.ankle, RIGHT, 0.12 + drift * 0.05, eye.y - 0.98 + swing * 0.02, 0.5 + swing * 0.09);
  setFoot(bent, RIGHT, 6 * DEG, 0.1, 0.12);
}
