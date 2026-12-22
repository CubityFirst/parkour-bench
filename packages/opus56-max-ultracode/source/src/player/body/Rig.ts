import * as THREE from 'three';
import { BONE, BONE_COUNT, JOINT, LENGTH, SIDES } from './anatomy';
import type { LimbPose, Pose } from './Pose';

/** The neck below and behind the eyes, and how much further back it goes when looking straight down. */
const NECK_DROP = 0.2;
const NECK_BACK = 0.1;
const NECK_BACK_LOOKING_DOWN = 0.1;
/** Joint angles of a fist, in radians. */
const FINGER_CURL = 1.45;
const FINGERTIP_CURL = 1.75;
const THUMB_CURL = 0.95;
/** The thumb folds across the palm around this axis, given for the right hand. */
const THUMB_AXIS = new THREE.Vector3(0.32, 0.53, -0.78).normalize();
/** How much of a turn of the hand happens in the forearm. */
const FOREARM_TWIST = 0.75;

type Point = readonly [number, number, number];

/**
 * Turns a pose into bone positions. The torso hangs from the eyes, because the
 * camera is the runner's head; arms and legs then reach for wherever the pose
 * wants the hands and feet, and the elbows and knees follow from that.
 */
export class Rig {
  readonly skeleton: THREE.Skeleton;
  /** Base of the neck, for placing the head. */
  readonly neck = new THREE.Vector3();

  private readonly bones: THREE.Bone[] = [];
  /** Which way each knee and elbow pointed last time, by the bone above it. */
  private readonly bends = new Map<number, THREE.Vector3>();
  private swing = Infinity;
  private readonly turn = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly pelvis = new THREE.Vector3();
  private readonly root = new THREE.Vector3();
  private readonly joint = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly out = new THREE.Vector3();
  private readonly x = new THREE.Vector3();
  private readonly y = new THREE.Vector3();
  private readonly z = new THREE.Vector3();
  private readonly handX = new THREE.Vector3();
  private readonly offset = new THREE.Vector3();
  private readonly axis = new THREE.Vector3();
  private readonly local = new THREE.Matrix4();

  constructor() {
    const inverses: THREE.Matrix4[] = [];
    for (let i = 0; i < BONE_COUNT; i++) {
      this.bones.push(new THREE.Bone());
      inverses.push(new THREE.Matrix4());
    }
    const place = (bone: number, [x, y, z]: Point) => inverses[bone]!.makeTranslation(-x, -y, -z);
    place(BONE.chest, JOINT.chest);
    for (const [index, side] of SIDES.entries()) {
      place(BONE.forearm + index, JOINT.elbow);
      place(BONE.cuff + index, JOINT.elbow);
      place(BONE.hand + index, JOINT.wrist);
      place(BONE.fingers + index, JOINT.knuckles);
      place(BONE.outerFingers + index, JOINT.knuckles);
      place(BONE.fingertips + index, JOINT.fingerMiddle);
      place(BONE.outerFingertips + index, JOINT.fingerMiddle);
      place(BONE.thumb + index, mirrored(JOINT.thumb, side));
      place(BONE.thumbTip + index, mirrored(JOINT.thumbMiddle, side));
      place(BONE.shin + index, JOINT.knee);
      place(BONE.foot + index, JOINT.ankle);
      place(BONE.toes + index, JOINT.ball);
    }
    this.skeleton = new THREE.Skeleton(this.bones, inverses);
  }

  /** Hangs the cable handle at a point, lined up with the cable, or puts it away. */
  placeHandle(at: THREE.Vector3 | null, cable: THREE.Vector3): void {
    const { x, y, z } = this;
    const handle = this.matrix(BONE.handle);
    if (!at) {
      handle.makeScale(0, 0, 0);
      return;
    }
    z.copy(cable).negate();
    x.set(z.z, 0, -z.x).normalize();
    y.crossVectors(z, x);
    handle.makeBasis(x, y, z).setPosition(at);
  }

  /** Lets the next pose be taken up at once. */
  reset(): void {
    this.bends.clear();
  }

  /**
   * `eye` is in the runner's space; `lookDown` goes from 0 looking level to 1
   * looking at the feet. No knee or elbow turns further round its limb than `swing` radians.
   */
  apply(pose: Pose, eye: THREE.Vector3, lookDown: number, swing: number): void {
    const { neck, pelvis, turn, offset, root } = this;
    this.swing = swing;
    neck.set(eye.x, eye.y - NECK_DROP, eye.z + NECK_BACK + NECK_BACK_LOOKING_DOWN * lookDown);

    const chest = this.matrix(BONE.chest);
    chest.makeRotationFromEuler(turn.set(-pose.lean, pose.turn, pose.tilt));
    chest.setPosition(offset.set(0, -LENGTH.spine / 2, 0).applyMatrix4(chest).add(neck));
    // The back bends a little, so the hips lean less than the shoulders.
    const hips = this.matrix(BONE.pelvis);
    hips.makeRotationFromEuler(turn.set(-pose.lean * 0.8, (pose.turn + pose.hipTurn) / 2, pose.tilt * 0.9));
    pelvis.set(0, -LENGTH.spine, 0).applyMatrix4(hips).add(neck);
    hips.makeRotationFromEuler(turn.set(-pose.lean * 0.6, pose.hipTurn, pose.tilt * 0.7));
    hips.setPosition(pelvis);

    for (const [index, side] of SIDES.entries()) {
      const hand = pose.hands[index]!;
      // Shoulders give a little towards whatever the hand is reaching for.
      root.set(side * LENGTH.shoulder, LENGTH.spine / 2 - 0.05, 0.01).applyMatrix4(chest);
      offset.subVectors(hand.at, root);
      const strain = Math.max(0, offset.length() - 0.4);
      root.addScaledVector(offset.normalize(), Math.min(0.07, strain * 0.5));
      this.reach(BONE.upperArm + index, BONE.forearm + index, hand, LENGTH.upperArm, LENGTH.forearm, 1);
      this.poseHand(index, side, hand);

      const foot = pose.feet[index]!;
      root.set(side * LENGTH.hip, -0.03, 0).applyMatrix4(hips);
      this.reach(BONE.thigh + index, BONE.shin + index, foot, LENGTH.thigh, LENGTH.shin, -1);
      this.poseFoot(index, foot);
    }
  }

  /**
   * Bends a two-bone limb so that its end lands on the target, or as close to it
   * as the bones allow. `back` is 1 if the joint in the middle points along the
   * limb's +z, like an elbow, and -1 if it points the other way, like a knee.
   * Starts at `root` and leaves the end and the lower bone's axes behind for the hand or foot.
   */
  private reach(upper: number, lower: number, limb: LimbPose, upperLength: number, lowerLength: number, back: 1 | -1): void {
    const { root, joint, end, along, out, x, y, z } = this;
    along.subVectors(limb.at, root);
    const longest = (upperLength + lowerLength) * 0.998;
    const shortest = Math.abs(upperLength - lowerLength) + 0.12;
    const reach = Math.min(longest, Math.max(shortest, along.length()));
    along.normalize();
    out.copy(limb.bend).addScaledVector(along, -limb.bend.dot(along));
    if (out.lengthSq() < 1e-6) out.set(0, 0, back).addScaledVector(along, -back * along.z);
    out.normalize();
    this.easeBend(upper);
    const before = (upperLength * upperLength - lowerLength * lowerLength + reach * reach) / (2 * reach);
    const aside = Math.sqrt(Math.max(0, upperLength * upperLength - before * before));
    joint.copy(root).addScaledVector(along, before).addScaledVector(out, aside);
    end.copy(root).addScaledVector(along, reach);

    // Both bones hinge around the same axis, across the plane the limb bends in.
    x.crossVectors(out, along).multiplyScalar(back).normalize();
    y.subVectors(root, joint).normalize();
    z.crossVectors(x, y);
    this.matrix(upper).makeBasis(x, y, z).setPosition(root);
    y.subVectors(joint, end).normalize();
    z.crossVectors(x, y);
    this.matrix(lower).makeBasis(x, y, z).setPosition(joint);
  }

  /**
   * Between two poses the direction a joint points in can pass through nothing
   * and come out reversed. Turning it round the limb at a limited rate hides that.
   */
  private easeBend(bone: number): void {
    const { along, out, axis } = this;
    let last = this.bends.get(bone);
    if (!last) {
      last = new THREE.Vector3();
      this.bends.set(bone, last);
    } else {
      last.addScaledVector(along, -last.dot(along)).normalize();
      axis.crossVectors(along, last);
      const angle = Math.atan2(out.dot(axis), out.dot(last));
      if (Math.abs(angle) > this.swing) {
        const turn = Math.sign(angle) * this.swing;
        out.copy(last).multiplyScalar(Math.cos(turn)).addScaledVector(axis, Math.sin(turn));
      }
    }
    last.copy(out);
  }

  private poseHand(index: number, side: number, hand: LimbPose): void {
    const { joint, end, x, y, z, handX, out, along, axis, local } = this;
    // The hand's own axes: fingers point along -y, the palm faces -z.
    along.copy(hand.aim).negate().normalize();
    out.copy(hand.face).negate();
    handX.crossVectors(along, out).normalize();
    out.crossVectors(handX, along);
    const palm = this.matrix(BONE.hand + index).makeBasis(handX, along, out).setPosition(end);

    const twist = Math.atan2(-handX.dot(z), handX.dot(x)) * FOREARM_TWIST;
    const cos = Math.cos(twist);
    const sin = Math.sin(twist);
    handX.copy(x).multiplyScalar(cos).addScaledVector(z, -sin);
    out.copy(z).multiplyScalar(cos).addScaledVector(x, sin);
    this.matrix(BONE.cuff + index).makeBasis(handX, y, out).setPosition(joint);

    const curl = Math.min(1, Math.max(0, hand.curl));
    // An easy hand closes from the little finger inwards.
    const outer = Math.min(1, curl * 1.15 + 0.06);
    this.bendJoint(BONE.fingers + index, palm, JOINT.wrist, JOINT.knuckles, local.makeRotationX(curl * FINGER_CURL));
    this.bendJoint(BONE.fingertips + index, this.matrix(BONE.fingers + index), JOINT.knuckles, JOINT.fingerMiddle, local.makeRotationX(curl * FINGERTIP_CURL));
    this.bendJoint(BONE.outerFingers + index, palm, JOINT.wrist, JOINT.knuckles, local.makeRotationX(outer * FINGER_CURL));
    this.bendJoint(BONE.outerFingertips + index, this.matrix(BONE.outerFingers + index), JOINT.knuckles, JOINT.fingerMiddle, local.makeRotationX(outer * FINGERTIP_CURL));
    axis.copy(THUMB_AXIS);
    // Mirroring a turn flips the part of its axis that lies in the mirror's plane.
    if (side < 0) axis.set(axis.x, -axis.y, -axis.z);
    const thumb = mirrored(JOINT.thumb, side);
    const thumbMiddle = mirrored(JOINT.thumbMiddle, side);
    this.bendJoint(BONE.thumb + index, palm, JOINT.wrist, thumb, local.makeRotationAxis(axis, curl * THUMB_CURL));
    this.bendJoint(BONE.thumbTip + index, this.matrix(BONE.thumb + index), thumb, thumbMiddle, local.makeRotationAxis(axis, curl * THUMB_CURL));
  }

  private poseFoot(index: number, foot: LimbPose): void {
    const { end, x, y, z, local } = this;
    // The foot's own axes: toes point along -z, the sole faces -y.
    z.copy(foot.aim).negate().normalize();
    y.copy(foot.face).negate();
    x.crossVectors(y, z).normalize();
    y.crossVectors(z, x);
    const sole = this.matrix(BONE.foot + index).makeBasis(x, y, z).setPosition(end);
    this.bendJoint(BONE.toes + index, sole, JOINT.ankle, JOINT.ball, local.makeRotationX(foot.curl));
  }

  /** Attaches a joint to its parent bone and turns it by `rotation`. */
  private bendJoint(bone: number, parent: THREE.Matrix4, from: Point, to: Point, rotation: THREE.Matrix4): void {
    rotation.setPosition(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    this.matrix(bone).multiplyMatrices(parent, rotation);
  }

  private matrix(bone: number): THREE.Matrix4 {
    return this.bones[bone]!.matrixWorld;
  }
}

function mirrored([x, y, z]: Point, side: number): Point {
  return [x * side, y, z];
}
