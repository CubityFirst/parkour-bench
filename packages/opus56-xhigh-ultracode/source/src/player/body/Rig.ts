import * as THREE from 'three';
import { clamp, smoothstep } from '../../util/math';
import { sideSign, SIDES, type ArmPose, type BodyPose, type LegPose, type Side } from './BodyPose';
import { ANKLE_HEIGHT } from './gait';

/** Joint positions of the standing body, arms hanging. Right side; the left mirrors X. */
export const JOINTS = {
  pelvis: { y: 0.94 },
  hip: { x: 0.088, y: 0.93 },
  knee: { y: 0.49 },
  ankle: { y: ANKLE_HEIGHT },
  toes: { y: 0.025, z: -0.118 },
  /** Base of the neck, where the chest bone sits. */
  neck: { y: 1.475 },
  shoulder: { x: 0.172, y: 1.415 },
  elbow: { y: 1.13 },
  wrist: { y: 0.878 },
  eye: { y: 1.66 },
} as const;

const THIGH = JOINTS.hip.y - JOINTS.knee.y;
const SHIN = JOINTS.knee.y - JOINTS.ankle.y;
const UPPER_ARM = JOINTS.shoulder.y - JOINTS.elbow.y;
const FOREARM = JOINTS.elbow.y - JOINTS.wrist.y;
/** The shoulder slides this far towards something that is out of reach. */
const SHOULDER_REACH = 0.085;
/** Share of the hand's roll that the upper half of the forearm takes over. */
const TWIST_SHARE = 0.5;

/**
 * Fingers of the right hand relative to the wrist: base joint, then the lengths of the segments.
 * With the arm hanging the palm faces the thigh (-X) and the thumb points forward (-Z).
 */
export const FINGERS = [
  { base: [0.002, -0.09, -0.03], lengths: [0.038, 0.025, 0.02], radius: 0.0104 },
  { base: [0.003, -0.093, -0.0102], lengths: [0.041, 0.028, 0.021], radius: 0.0107 },
  { base: [0.003, -0.09, 0.0097], lengths: [0.039, 0.026, 0.02], radius: 0.0102 },
  { base: [0.001, -0.083, 0.0285], lengths: [0.031, 0.02, 0.018], radius: 0.0092 },
  { base: [-0.007, -0.024, -0.027], lengths: [0.038, 0.032, 0.027], radius: 0.011 },
] as const;
export const THUMB = 4;
const THUMB_DIRECTION = new THREE.Vector3(-0.3, -0.74, -0.6).normalize();
/** Where the thumb goes when it closes: across the palm. */
const THUMB_CLOSE = new THREE.Vector3(-0.6, -0.45, 0.66);

/** Joint angles of a closed fist. */
const FIST = [1.9, 1.9, 0.7] as const;
const THUMB_FIST = [1.1, 0.6, 0.6] as const;

const LEG_PARTS = 4;
const ARM_PARTS = 4;
const FINGER_JOINTS = 3;

/** Indices of the bones. */
export const BONE = {
  pelvis: 0,
  chest: 1,
  head: 2,
  trolley: 3,
  thigh: (side: Side): number => 4 + side * LEG_PARTS,
  shin: (side: Side): number => 5 + side * LEG_PARTS,
  foot: (side: Side): number => 6 + side * LEG_PARTS,
  toes: (side: Side): number => 7 + side * LEG_PARTS,
  upperArm: (side: Side): number => 12 + side * ARM_PARTS,
  forearm: (side: Side): number => 13 + side * ARM_PARTS,
  /** Same place as the forearm but turned with the hand, so the skin twists along its length. */
  wrist: (side: Side): number => 14 + side * ARM_PARTS,
  hand: (side: Side): number => 15 + side * ARM_PARTS,
  finger: (side: Side, finger: number, joint: number): number =>
    20 + side * FINGERS.length * FINGER_JOINTS + finger * FINGER_JOINTS + joint,
} as const;
const BONE_COUNT = 20 + 2 * FINGERS.length * FINGER_JOINTS;

/** What the rig needs to know besides the pose: where the camera, and with it the head, is. */
export interface HeadPlacement {
  eye: THREE.Vector3;
  neck: THREE.Vector3;
  yaw: number;
  pitch: number;
}

/** Where the trolley on the zip line is; it folds away to nothing when not in use. */
export interface TrolleyPlacement {
  position: THREE.Vector3;
  direction: THREE.Vector3;
  scale: number;
}

const X = new THREE.Vector3();
const Y = new THREE.Vector3();
const Z = new THREE.Vector3();
const basis = new THREE.Matrix4();
const local = new THREE.Matrix4();
const root = new THREE.Vector3();
const middle = new THREE.Vector3();
const end = new THREE.Vector3();
const reach = new THREE.Vector3();
const bendDirection = new THREE.Vector3();
const kneeDirection = new THREE.Vector3();
const hinge = new THREE.Vector3();
const euler = new THREE.Euler();

/**
 * Skeleton of the runner. Bones are not scene objects: solve() writes their matrices directly in the
 * body's frame, from the pose and simple two-bone IK.
 */
export class Rig {
  /** Rest matrix of every bone; the body mesh is modelled in this rest pose. */
  readonly rest: readonly THREE.Matrix4[];
  readonly skeleton: THREE.Skeleton;
  /** Finger joints relative to their parent joint. */
  private readonly fingerOffsets = new Map<number, THREE.Matrix4>();

  constructor() {
    this.rest = createRestPose();
    this.skeleton = new THREE.Skeleton(
      this.rest.map(() => {
        const bone = new THREE.Bone();
        bone.matrixAutoUpdate = bone.matrixWorldAutoUpdate = false;
        return bone;
      }),
      this.rest.map((matrix) => matrix.clone().invert()),
    );
    for (const side of SIDES) {
      FINGERS.forEach((_, finger) => {
        for (let joint = 0; joint < FINGER_JOINTS; joint++) {
          const bone = BONE.finger(side, finger, joint);
          const parent = joint === 0 ? BONE.hand(side) : bone - 1;
          this.fingerOffsets.set(bone, this.rest[parent].clone().invert().multiply(this.rest[bone]));
        }
      });
    }
  }

  private matrix(bone: number): THREE.Matrix4 {
    return this.skeleton.bones[bone].matrixWorld;
  }

  solve(pose: BodyPose, head: HeadPlacement, trolley: TrolleyPlacement): void {
    const pelvis = this.matrix(BONE.pelvis);
    pelvis.makeRotationFromEuler(euler.set(pose.pelvisTurn.x, pose.pelvisTurn.y, pose.pelvisTurn.z, 'YXZ'));
    pelvis.setPosition(pose.pelvis);

    // The chest hangs below the head and points away from the pelvis: leaning follows by itself.
    const chest = this.matrix(BONE.chest);
    Y.subVectors(head.neck, pose.pelvis).normalize();
    Z.set(Math.sin(pose.chest.x), 0, Math.cos(pose.chest.x));
    X.crossVectors(Y, Z).normalize();
    Z.crossVectors(X, Y);
    chest.makeBasis(X, Y, Z).setPosition(head.neck);

    const skull = this.matrix(BONE.head);
    skull.makeRotationFromEuler(euler.set(head.pitch * 0.8, head.yaw, 0, 'YXZ')).setPosition(head.eye);

    const lift = this.matrix(BONE.trolley);
    Z.copy(trolley.direction).negate();
    X.crossVectors(Y.set(0, 1, 0), Z).normalize();
    Y.crossVectors(Z, X);
    lift.makeBasis(X, Y, Z).scale(X.setScalar(Math.max(trolley.scale, 1e-4))).setPosition(trolley.position);

    for (const side of SIDES) {
      this.solveLeg(side, pose.legs[side], pelvis);
      this.solveArm(side, pose.arms[side], pose.chest.y, chest);
    }
  }

  private solveLeg(side: Side, leg: LegPose, pelvis: THREE.Matrix4): void {
    root.set(sideSign(side) * JOINTS.hip.x, JOINTS.hip.y - JOINTS.pelvis.y, 0).applyMatrix4(pelvis);
    // The knee turns about the hip's sideways axis: forward below the hip, up in front of it, down
    // behind it. Unlike a fixed direction this can never line up with the leg and flip over.
    X.setFromMatrixColumn(pelvis, 0);
    kneeDirection.subVectors(leg.ankle, root).normalize();
    kneeDirection.crossVectors(X, kneeDirection).normalize().addScaledVector(X, leg.bend.y);
    bendLimb(root, leg.ankle, THIGH, SHIN, kneeDirection);
    limbBasis(root, middle, -1);
    this.matrix(BONE.thigh(side)).copy(basis).setPosition(root);
    limbBasis(middle, end, -1);
    this.matrix(BONE.shin(side)).copy(basis).setPosition(middle);

    // Foot: toes are exact, the instep gives the remaining roll.
    const foot = this.matrix(BONE.foot(side));
    Z.copy(leg.toes).normalize().negate();
    X.crossVectors(leg.instep, Z).normalize();
    Y.crossVectors(Z, X);
    foot.makeBasis(X, Y, Z).setPosition(end);
    const toes = this.matrix(BONE.toes(side));
    local.makeRotationX(leg.bend.x).setPosition(0, JOINTS.toes.y - JOINTS.ankle.y, JOINTS.toes.z);
    toes.multiplyMatrices(foot, local);
  }

  private solveArm(side: Side, arm: ArmPose, shrug: number, chest: THREE.Matrix4): void {
    const sign = sideSign(side);
    // Raised shoulders also open outwards, which keeps lifted arms clear of the head.
    root.set(sign * (JOINTS.shoulder.x + shrug * 1.1), JOINTS.shoulder.y - JOINTS.neck.y + shrug, 0.004).applyMatrix4(chest);
    // The shoulder blade follows when the hand reaches for something far away.
    reach.subVectors(arm.wrist, root);
    const missing = reach.length() - (UPPER_ARM + FOREARM) * 0.93;
    root.addScaledVector(reach.normalize(), clamp(missing, 0, SHOULDER_REACH));

    bendLimb(root, arm.wrist, UPPER_ARM, FOREARM, arm.elbow);
    limbBasis(root, middle, 1);
    this.matrix(BONE.upperArm(side)).copy(basis).setPosition(root);
    limbBasis(middle, end, 1);
    this.matrix(BONE.forearm(side)).copy(basis).setPosition(middle);

    // Hand: the fingers are exact, the palm gives the roll.
    const hand = this.matrix(BONE.hand(side));
    Y.copy(arm.fingers).normalize().negate();
    X.copy(arm.palm).multiplyScalar(-sign).addScaledVector(Y, sign * arm.palm.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    hand.makeBasis(X, Y, Z).setPosition(end);

    // Forearm skin near the wrist: along the forearm, but rolled like the hand.
    const wrist = this.matrix(BONE.wrist(side));
    Y.subVectors(middle, end).normalize();
    X.addScaledVector(Y, -X.dot(Y)).normalize();
    Z.crossVectors(X, Y);
    wrist.makeBasis(X, Y, Z).setPosition(end);

    // Like the two forearm bones crossing, part of that roll already happens below the elbow. The
    // share fades out towards a half turn, where the direction of the shortest roll flips.
    const forearm = this.matrix(BONE.forearm(side));
    const roll = Math.atan2(-X.dot(reach.setFromMatrixColumn(forearm, 2)), X.dot(reach.setFromMatrixColumn(forearm, 0)));
    forearm.multiply(local.makeRotationY(roll * TWIST_SHARE * (1 - smoothstep(Math.abs(roll), 2.5, Math.PI))));

    this.solveFingers(side, arm);
  }

  private solveFingers(side: Side, arm: ArmPose): void {
    const sign = sideSign(side);
    FINGERS.forEach((_, finger) => {
      const isThumb = finger === THUMB;
      const curl = isThumb ? arm.grip.y : arm.grip.x;
      const fist = isThumb ? THUMB_FIST : FIST;
      // Relaxed fingers are never parallel: the little finger curls a bit more than the index.
      const relaxed = isThumb ? 0 : (finger - 1.5) * 0.07 * Math.min(1, curl * 4) * (1 - curl * 0.7);
      const spread = isThumb ? 0 : (1.4 - finger) * 0.2 * arm.grip.z;
      for (let joint = 0; joint < FINGER_JOINTS; joint++) {
        const bone = BONE.finger(side, finger, joint);
        const parent = joint === 0 ? BONE.hand(side) : bone - 1;
        euler.set(joint === 0 ? spread : 0, 0, -sign * (curl + relaxed) * fist[joint], 'XYZ');
        local.makeRotationFromEuler(euler);
        this.matrix(bone).multiplyMatrices(this.matrix(parent), this.fingerOffsets.get(bone)!).multiply(local);
      }
    });
  }

  dispose(): void {
    this.skeleton.dispose();
  }
}

/**
 * Two-bone IK: writes the middle joint to `middle`, the reached end point to `end` and the axis the
 * joint turns about to `hinge`. Close to full stretch the target is approached softly, so knees and elbows never snap straight.
 */
function bendLimb(start: THREE.Vector3, target: THREE.Vector3, upper: number, lower: number, towards: THREE.Vector3): void {
  const longest = (upper + lower) * 0.998;
  const soft = longest * 0.975;
  reach.subVectors(target, start);
  let distance = Math.max(reach.length(), 1e-4);
  reach.divideScalar(distance);
  if (distance > soft) distance = longest - (longest - soft) * Math.exp(-(distance - soft) / (longest - soft));
  distance = Math.max(distance, Math.abs(upper - lower) + 0.09);

  const along = (distance * distance + upper * upper - lower * lower) / (2 * distance);
  const out = Math.sqrt(Math.max(0, upper * upper - along * along));
  bendDirection.copy(towards).addScaledVector(reach, -towards.dot(reach)).normalize();
  middle.copy(start).addScaledVector(reach, along).addScaledVector(bendDirection, out);
  end.copy(start).addScaledVector(reach, distance);
  hinge.crossVectors(bendDirection, reach);
}

/**
 * Orientation of a limb segment into `basis`: -Y runs along it and X is the hinge of the joint that
 * was just solved. Elbows (1) open to the front, knees (-1) to the back.
 */
function limbBasis(from: THREE.Vector3, to: THREE.Vector3, opens: 1 | -1): void {
  Y.subVectors(from, to).normalize();
  X.copy(hinge).multiplyScalar(opens);
  Z.crossVectors(X, Y);
  basis.makeBasis(X, Y, Z);
}

function createRestPose(): THREE.Matrix4[] {
  const rest = Array.from({ length: BONE_COUNT }, () => new THREE.Matrix4());
  const place = (bone: number, x: number, y: number, z = 0): void => void rest[bone].makeTranslation(x, y, z);
  place(BONE.pelvis, 0, JOINTS.pelvis.y);
  place(BONE.chest, 0, JOINTS.neck.y);
  place(BONE.head, 0, JOINTS.eye.y);
  for (const side of SIDES) {
    const sign = sideSign(side);
    place(BONE.thigh(side), sign * JOINTS.hip.x, JOINTS.hip.y);
    place(BONE.shin(side), sign * JOINTS.hip.x, JOINTS.knee.y);
    place(BONE.foot(side), sign * JOINTS.hip.x, JOINTS.ankle.y);
    place(BONE.toes(side), sign * JOINTS.hip.x, JOINTS.toes.y, JOINTS.toes.z);
    const armX = sign * JOINTS.shoulder.x;
    place(BONE.upperArm(side), armX, JOINTS.shoulder.y);
    place(BONE.forearm(side), armX, JOINTS.elbow.y);
    place(BONE.wrist(side), armX, JOINTS.wrist.y);
    place(BONE.hand(side), armX, JOINTS.wrist.y);
    FINGERS.forEach(({ base, lengths }, finger) => {
      // Every finger runs along -Y of its own frame and closes by turning about Z.
      const frame = new THREE.Matrix4();
      if (finger === THUMB) {
        const down = THUMB_DIRECTION.clone();
        const across = THUMB_CLOSE.clone().addScaledVector(down, -THUMB_CLOSE.dot(down)).normalize();
        down.x *= sign;
        across.x *= sign;
        const y = down.negate();
        const x = across.multiplyScalar(-sign);
        frame.makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
      }
      frame.setPosition(armX + sign * base[0], JOINTS.wrist.y + base[1], base[2]);
      for (let joint = 0; joint < FINGER_JOINTS; joint++) {
        rest[BONE.finger(side, finger, joint)].copy(frame);
        frame.multiply(new THREE.Matrix4().makeTranslation(0, -lengths[joint], 0));
      }
    });
  }
  return rest;
}
