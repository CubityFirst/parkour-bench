import * as THREE from 'three';
import type { BodyMaterials } from './BodyMaterials.ts';
import { addBareFingers, addGlove, FINGER_COUNT, FINGERS, handSkin, PHALANX_COUNT } from './HandModel.ts';
import { createSkeleton, createSkinnedMesh, LimbSolver } from './Limb.ts';
import { DIGITS } from './Pose.ts';
import type { ArmPose } from './Pose.ts';
import { SkinnedGeometryBuilder, stationsBetween } from './SkinnedGeometryBuilder.ts';
import type { SkinWeights } from './SkinnedGeometryBuilder.ts';

const UPPER_ARM = 0.285;
const FOREARM = 0.25;
const WRIST_Z = -(UPPER_ARM + FOREARM);
/** The shoulder girdle can slide this far towards something out of reach. */
const SHOULDER_GIVE = 0.07;
/** Wrist to middle fingertip of a flat hand. */
export const HAND_LENGTH = 0.19;

const BONE = { upperArm: 0, elbow: 1, forearm: 2, forearmTwist: 3, cuff: 4, hand: 5, firstFinger: 6 } as const;
const BONE_COUNT = BONE.firstFinger + FINGER_COUNT * PHALANX_COUNT;

const SLEEVE = new THREE.Color(0xd9dcdf);
const SLEEVE_FOLD = new THREE.Color(0xb4bac2);
const CUFF_TRIM = new THREE.Color(0xc91511);
const CUFF_RIB = new THREE.Color(0x3a4048);

/** How far the fingers fan out relative to the pose's spread value: index out one way, little finger the other. */
const SPREAD_SHARE = [0, 1, 0.15, -0.55, -1.2];
const DISTAL_SHARE = 0.68;

export interface ArmGeometry {
  sleeve: THREE.BufferGeometry;
  glove: THREE.BufferGeometry;
  fingers: THREE.BufferGeometry;
}

const smoothstep = THREE.MathUtils.smoothstep;
const bump = (value: number, centre: number, width: number) => Math.exp(-(((value - centre) / width) ** 2));

const CUFF_END = WRIST_Z + 0.017;
const CUFF_START = CUFF_END + 0.040;
/** The thin red ring where the sleeve meets the ribbed cuff. */
const TRIM_END = CUFF_START - 0.006;

function sleeveRadius(z: number, angle: number, target: { x: number; y: number }): void {
  const fromShoulder = -z;
  let radius = THREE.MathUtils.lerp(0.066, 0.053, smoothstep(fromShoulder, -0.02, 0.24));
  radius = THREE.MathUtils.lerp(radius, 0.0455, smoothstep(fromShoulder, 0.28, 0.47));
  const innerSide = Math.max(0, Math.sin(angle));
  const outerSide = Math.max(0, -Math.sin(angle));
  // Cloth bunches in the crook of the elbow and piles up above the ribbed cuff.
  // Each fold fades out part of the way round, so they never read as stacked rings.
  const partial = 0.5 + 0.5 * Math.sin(angle + z * 47 + 0.8);
  radius += 0.0040 * bump(z, -UPPER_ARM, 0.06) * (0.2 + innerSide) * Math.sin(z * 175 + 1.3 * Math.cos(angle * 2));
  radius += 0.0046 * bump(z, CUFF_START + 0.024, 0.036) * partial * Math.sin(z * 190 + 2.1 * Math.sin(angle + 0.7) + 0.8 * Math.cos(angle * 3));
  radius += 0.0030 * Math.sin(z * 41 + angle * 2 + 1.1) + 0.0020 * Math.sin(z * 67 - angle * 3);
  radius += 0.004 * outerSide * bump(z, -UPPER_ARM, 0.05);
  const intoCuff = smoothstep(-z, -CUFF_START - 0.010, -CUFF_START + 0.003);
  const ribs = 0.0009 * Math.cos(angle * 18) * smoothstep(-z, -TRIM_END, -TRIM_END + 0.003);
  const cuff = 0.0335 + ribs + 0.0008 * smoothstep(z, TRIM_END - 0.0002, TRIM_END + 0.0002);
  radius = THREE.MathUtils.lerp(radius, cuff, intoCuff);
  // Both ends roll inwards, so the sleeve never shows an open, paper-thin edge.
  radius -= 0.012 * smoothstep(-z, -CUFF_END - 0.006, -CUFF_END) ** 2;
  radius *= Math.sqrt(1 - THREE.MathUtils.clamp((z + 0.006) / 0.066, 0, 1) ** 2);
  target.x = radius * (1 + 0.09 * intoCuff);
  target.y = radius * (1 - 0.06 * intoCuff);
}

const sleeveSkin: SkinWeights = (_x, _y, z, weights) => {
  const s = -z;
  const pastElbowStart = smoothstep(s, UPPER_ARM - 0.055, UPPER_ARM - 0.002);
  const pastElbowEnd = smoothstep(s, UPPER_ARM + 0.002, UPPER_ARM + 0.055);
  const pastMiddle = smoothstep(s, UPPER_ARM + 0.06, UPPER_ARM + 0.14);
  const pastCuff = smoothstep(s, UPPER_ARM + 0.14, UPPER_ARM + 0.215);
  weights[BONE.upperArm] = 1 - pastElbowStart;
  weights[BONE.elbow] = pastElbowStart * (1 - pastElbowEnd);
  weights[BONE.forearm] = pastElbowEnd * (1 - pastMiddle);
  weights[BONE.forearmTwist] = pastMiddle * (1 - pastCuff);
  weights[BONE.cuff] = pastCuff;
};

export function createArmGeometry(): ArmGeometry {
  const place = new THREE.Matrix4().makeTranslation(0, 0, WRIST_Z);
  const skin = handSkin(BONE.hand, BONE.cuff, BONE.firstFinger);
  const glove = new SkinnedGeometryBuilder(BONE_COUNT);
  addGlove(glove, skin, place);
  const fingers = new SkinnedGeometryBuilder(BONE_COUNT);
  addBareFingers(fingers, skin, place);

  const sleeve = new SkinnedGeometryBuilder(BONE_COUNT).addTube({
    stations: [
      0.06, 0.0585, 0.054, 0.046, 0.035, 0.022, ...stationsBetween(0.008, -0.18, 12), ...stationsBetween(-0.187, CUFF_START + 0.006, 50),
      CUFF_START + 0.0002, CUFF_START - 0.0002, TRIM_END + 0.0002, TRIM_END - 0.0002,
      ...stationsBetween(TRIM_END - 0.003, CUFF_END, 10),
    ],
    segments: 36,
    radius: sleeveRadius,
    skin: sleeveSkin,
    color: (_x, y, z, target) => {
      const size = { x: 0, y: 0 };
      sleeveRadius(z, y > 0 ? Math.PI / 2 : -Math.PI / 2, size);
      const fold = bump(z, -UPPER_ARM, 0.05) * smoothstep(y, 0.01, 0.045) + 0.6 * bump(z, CUFF_START + 0.004, 0.010);
      target.copy(SLEEVE).lerp(SLEEVE_FOLD, Math.min(1, fold));
      if (z < CUFF_START) target.copy(z > TRIM_END ? CUFF_TRIM : CUFF_RIB);
    },
  });
  return { sleeve: sleeve.build(), glove: glove.build(), fingers: fingers.build() };
}

const FINGER_REST = FINGERS.map((finger) =>
  Array.from({ length: PHALANX_COUNT }, (_, k) => {
    const z = finger.joints[k].clone().sub(finger.joints[k + 1]).normalize();
    const x = new THREE.Vector3().crossVectors(finger.dorsal, z).normalize();
    const y = new THREE.Vector3().crossVectors(z, x);
    return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  }));

/** One posable arm. Poses are for a right arm; the left one sits in a mirrored group. */
export class ArmRig {
  readonly root = new THREE.Group();
  private readonly solver = new LimbSolver(UPPER_ARM, FOREARM);
  private readonly skeleton: THREE.Skeleton;
  private readonly bones: THREE.Bone[];
  private readonly fingerRest: THREE.Quaternion[];
  private readonly shoulder = new THREE.Vector3();
  private readonly wrist = new THREE.Vector3();
  private readonly pole = new THREE.Vector3();
  private readonly hand = new THREE.Quaternion();
  private readonly twist = new THREE.Quaternion();
  private readonly flex = new THREE.Euler();

  constructor(geometry: ArmGeometry, materials: BodyMaterials, side: -1 | 1) {
    this.root.scale.x = side;
    const wrist = new THREE.Vector3(0, 0, WRIST_Z);
    const elbow = new THREE.Vector3(0, 0, -UPPER_ARM);
    const skeleton = createSkeleton(this.root, [
      { position: new THREE.Vector3() }, { position: elbow }, { position: elbow },
      { position: new THREE.Vector3(0, 0, -UPPER_ARM - FOREARM / 2) }, { position: wrist }, { position: wrist },
      ...FINGERS.flatMap((finger, index) => Array.from({ length: PHALANX_COUNT }, (_, k) => ({
        position: finger.joints[k].clone().add(wrist),
        quaternion: FINGER_REST[index][k],
        parent: k === 0 ? BONE.hand : BONE.firstFinger + index * PHALANX_COUNT + k - 1,
      }))),
    ]);
    this.skeleton = skeleton;
    this.bones = skeleton.bones;
    this.fingerRest = skeleton.bones.map((bone) => bone.quaternion.clone());
    this.root.add(
      createSkinnedMesh(geometry.sleeve, materials.cloth, skeleton),
      createSkinnedMesh(geometry.glove, materials.gear, skeleton),
      createSkinnedMesh(geometry.fingers, materials.skin, skeleton),
    );
  }

  /**
   * Hand targets are given upright in body space (origin at the eye). The
   * shoulders ride with the camera instead, so an upper arm always enters from
   * behind the view however far the player looks up. `chest` is where
   * the sleeve meets the jacket; `sideways` moves the hand outwards, metres.
   */
  apply(pose: ArmPose, bodyToCamera: THREE.Quaternion, chest: THREE.Vector3, sideways: number): void {
    const { bones, solver, shoulder, wrist, hand, twist } = this;
    shoulder.fromArray(pose.shoulder);
    // Looking steeply down brings the chest into view, so there the arms must hang from it - unless they reach overhead.
    const lookingDown = smoothstep(2 * Math.asin(THREE.MathUtils.clamp(bodyToCamera.x, -1, 1)), 0.35, 1.05);
    const onChest = lookingDown * (1 - smoothstep(pose.wrist[1], -0.12, 0.1));
    if (onChest > 0) shoulder.lerp(wrist.copy(chest).applyQuaternion(bodyToCamera), onChest);
    wrist.fromArray(pose.wrist);
    wrist.x += sideways;
    wrist.applyQuaternion(bodyToCamera);
    this.pole.fromArray(pose.pole).applyQuaternion(bodyToCamera);
    hand.copy(bodyToCamera).multiply(pose.rotation);
    const missing = wrist.distanceTo(shoulder) - (UPPER_ARM + FOREARM) * 0.985;
    if (missing > 0) shoulder.lerp(wrist, Math.min(missing, SHOULDER_GIVE) / wrist.distanceTo(shoulder));
    solver.solve(shoulder, wrist, this.pole);

    // Only the roll about the forearm is shared out along the sleeve; the wrist does the rest.
    twist.copy(solver.lower).invert().multiply(hand);
    const roll = 2 * Math.atan2(twist.z, twist.w);
    const wrapped = Math.atan2(Math.sin(roll), Math.cos(roll));

    bones[BONE.upperArm].position.copy(shoulder);
    bones[BONE.upperArm].quaternion.copy(solver.upper);
    bones[BONE.elbow].position.copy(solver.joint);
    bones[BONE.elbow].quaternion.copy(solver.middle);
    bones[BONE.forearm].position.copy(solver.joint);
    bones[BONE.forearm].quaternion.copy(solver.lower);
    bones[BONE.forearmTwist].position.copy(solver.joint).lerp(solver.end, 0.5);
    this.rollBone(BONE.forearmTwist, wrapped * 0.45);
    bones[BONE.cuff].position.copy(solver.end);
    this.rollBone(BONE.cuff, wrapped * 0.9);
    bones[BONE.hand].position.copy(solver.end);
    bones[BONE.hand].quaternion.copy(hand);

    this.bendFinger(0, 0, pose.digits[DIGITS.thumbFold], pose.digits[DIGITS.thumbOut]);
    this.bendFinger(0, 1, pose.digits[DIGITS.thumbBend], 0);
    this.bendFinger(0, 2, pose.digits[DIGITS.thumbBend] * 1.1, 0);
    for (let index = 1; index < FINGER_COUNT; index++) {
      const middle = pose.middles[index - 1];
      this.bendFinger(index, 0, pose.knuckles[index - 1], pose.digits[DIGITS.spread] * SPREAD_SHARE[index]);
      this.bendFinger(index, 1, middle, 0);
      this.bendFinger(index, 2, middle * DISTAL_SHARE, 0);
    }
  }

  dispose(): void {
    this.skeleton.dispose();
  }

  private rollBone(index: number, angle: number): void {
    this.twist.set(0, 0, Math.sin(angle / 2), Math.cos(angle / 2));
    this.bones[index].quaternion.copy(this.solver.lower).multiply(this.twist);
  }

  private bendFinger(finger: number, phalanx: number, flexion: number, sideways: number): void {
    const index = BONE.firstFinger + finger * PHALANX_COUNT + phalanx;
    this.twist.setFromEuler(this.flex.set(-flexion, sideways, 0, 'YXZ'));
    this.bones[index].quaternion.copy(this.fingerRest[index]).multiply(this.twist);
  }
}
