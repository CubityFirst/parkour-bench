import {
  Bone, Matrix4, MeshBasicMaterial, MeshStandardMaterial, Quaternion, type Scene, Skeleton, SkinnedMesh, Vector3,
} from 'three';
import { BONE, BONE_COUNT, createBodyGeometry, createNeckGeometry, LIMB } from './bodyGeometry';
import type { Pose } from './bodyPose';
import { clamp } from './motion';

/** Joints on the torso, for the right side; the left is mirrored. */
const HIP_JOINT = new Vector3(0.09, -0.02, 0);
const SHOULDER_JOINT = new Vector3(0.185, 0.43, 0);
/** Base of the right thumb in the hand's frame, and its swing from flat palm to fist. */
const THUMB_JOINT = new Vector3(0.03, -0.026, -0.008);
const THUMB_OPEN = thumbTowards(new Vector3(0.5, -0.82, -0.28));
const THUMB_CLOSED = thumbTowards(new Vector3(-0.3, -0.55, -0.78));
const FIST_CURL = 1.5;
/** Limbs never lock completely straight: that looks stiff and makes knees snap. */
const MAX_EXTENSION = 0.992;

const joint = new Vector3();
const middle = new Vector3();
const end = new Vector3();
const reach = new Vector3();
const bendAxis = new Vector3();
const axisX = new Vector3();
const axisY = new Vector3();
const axisZ = new Vector3();
const basis = new Matrix4();

/**
 * Two-bone IK. Places `middle` and `end` for a limb that starts at `joint` and
 * bends towards `pole`; targets out of reach are pulled in along the limb.
 */
function solveLimb(target: Vector3, pole: Vector3, upper: number, lower: number): void {
  reach.subVectors(target, joint);
  const wanted = reach.length();
  reach.divideScalar(Math.max(wanted, 1e-5));
  const distance = Math.min((upper + lower) * MAX_EXTENSION, Math.max(Math.abs(upper - lower) + 0.08, wanted));
  end.copy(joint).addScaledVector(reach, distance);

  bendAxis.copy(pole).addScaledVector(reach, -pole.dot(reach));
  if (bendAxis.lengthSq() < 1e-6) bendAxis.set(reach.y, -reach.x, 0.01);
  bendAxis.normalize();
  const along = (upper * upper - lower * lower + distance * distance) / (2 * distance);
  const aside = Math.sqrt(Math.max(0, upper * upper - along * along));
  middle.copy(joint).addScaledVector(reach, along).addScaledVector(bendAxis, aside);
}

/** Points a bone's -Y from one joint to the next, with -Z towards `front`. */
function aimBone(bone: Bone, from: Vector3, to: Vector3, front: Vector3): void {
  axisY.subVectors(from, to).normalize();
  axisZ.copy(front).negate();
  axisZ.addScaledVector(axisY, -axisZ.dot(axisY)).normalize();
  axisX.crossVectors(axisY, axisZ);
  bone.position.copy(from);
  bone.quaternion.setFromRotationMatrix(basis.makeBasis(axisX, axisY, axisZ));
}

function thumbTowards(direction: Vector3): Quaternion {
  return new Quaternion().setFromUnitVectors(new Vector3(0, -1, 0), direction.normalize());
}

/**
 * The runner as a single skinned mesh: one draw call, plus one for its shadow.
 * A second tiny mesh, the neck, exists only in the shadow.
 * Bones are not nested; each is placed directly from the solved joints.
 */
export class BodyRig {
  private readonly bones: Bone[] = [];
  private readonly mesh: SkinnedMesh;
  private readonly material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 });
  private readonly neck: SkinnedMesh;
  /** Draws nothing on screen; shadows are rendered with a material of their own. */
  private readonly neckMaterial = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  private readonly front = new Vector3();

  constructor(private readonly scene: Scene) {
    for (let i = 0; i < BONE_COUNT; i++) this.bones.push(new Bone());
    // Shins and forearms are modelled below the bone above them.
    const inverses = this.bones.map(() => new Matrix4());
    for (const shin of BONE.shin) inverses[shin].makeTranslation(0, LIMB.thigh, 0);
    for (const foreArm of BONE.foreArm) inverses[foreArm].makeTranslation(0, LIMB.upperArm, 0);

    this.mesh = new SkinnedMesh(createBodyGeometry(), this.material);
    this.mesh.name = 'Runner body';
    this.mesh.add(...this.bones);
    const skeleton = new Skeleton(this.bones, inverses);
    this.mesh.bind(skeleton, new Matrix4());
    this.mesh.frustumCulled = false; // It surrounds the camera.
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;

    this.neck = new SkinnedMesh(createNeckGeometry(), this.neckMaterial);
    this.neck.bind(skeleton, new Matrix4());
    this.neck.frustumCulled = false;
    this.neck.castShadow = true;
    this.mesh.add(this.neck);
    scene.add(this.mesh);
  }

  setVisible(visible: boolean): void {
    this.mesh.visible = visible;
  }

  /** Shows a pose with its origin at the eyes. */
  apply(pose: Pose, eye: Vector3, yaw: number): void {
    const { bones, mesh } = this;
    mesh.position.copy(eye);
    mesh.rotation.y = yaw;

    bones[BONE.torso].position.copy(pose.hip);
    bones[BONE.torso].quaternion.copy(pose.torso);
    const handle = bones[BONE.handle];
    handle.position.copy(pose.handle);
    handle.scale.setScalar(Math.max(0, pose.grip.z));

    for (const side of [0, 1] as const) {
      this.placeLeg(pose, side);
      this.placeArm(pose, side);
    }
  }

  dispose(): void {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.neck.geometry.dispose();
    this.neckMaterial.dispose();
    this.mesh.skeleton.dispose();
    this.material.dispose();
  }

  private placeLeg(pose: Pose, side: 0 | 1): void {
    const { bones } = this;
    this.startFrom(HIP_JOINT, pose, side);
    solveLimb(pose.ankle[side], pose.knee[side], LIMB.thigh, LIMB.shin);
    this.front.copy(bendAxis);
    aimBone(bones[BONE.thigh[side]], joint, middle, this.front);
    aimBone(bones[BONE.shin[side]], middle, end, this.front);
    placeBone(bones[BONE.foot[side]], end, pose.foot[side]);
  }

  private placeArm(pose: Pose, side: 0 | 1): void {
    const { bones } = this;
    this.startFrom(SHOULDER_JOINT, pose, side);
    joint.add(pose.shrug);
    solveLimb(pose.wrist[side], pose.elbow[side], LIMB.upperArm, LIMB.foreArm);
    this.front.copy(bendAxis).negate();
    aimBone(bones[BONE.upperArm[side]], joint, middle, this.front);
    aimBone(bones[BONE.foreArm[side]], middle, end, this.front);

    const hand = pose.hand[side];
    const curl = side === 0 ? pose.grip.x : pose.grip.y;
    placeBone(bones[BONE.hand[side]], end, hand);
    const fingers = bones[BONE.fingers[side]];
    fingers.position.set(0, -LIMB.palm, 0).applyQuaternion(hand).add(end);
    fingers.quaternion.setFromAxisAngle(axisX.set(1, 0, 0), curl).premultiply(hand);
    const tips = bones[BONE.fingertips[side]];
    tips.position.set(0, -LIMB.knuckle, 0).applyQuaternion(fingers.quaternion).add(fingers.position);
    tips.quaternion.setFromAxisAngle(axisX, curl * 2).premultiply(hand);

    const thumb = bones[BONE.thumb[side]];
    thumb.position.copy(THUMB_JOINT);
    thumb.quaternion.slerpQuaternions(THUMB_OPEN, THUMB_CLOSED, clamp(curl / FIST_CURL, 0, 1));
    if (side === 0) {
      thumb.position.x *= -1;
      // The mirror image of a rotation across the YZ plane.
      thumb.quaternion.y *= -1;
      thumb.quaternion.z *= -1;
    }
    thumb.position.applyQuaternion(hand).add(end);
    thumb.quaternion.premultiply(hand);
  }

  /** Sets `joint` to a point on the torso. */
  private startFrom(point: Vector3, pose: Pose, side: 0 | 1): void {
    joint.copy(point);
    if (side === 0) joint.x = -joint.x;
    joint.applyQuaternion(pose.torso).add(pose.hip);
  }
}

function placeBone(bone: Bone, position: Vector3, rotation: Quaternion): void {
  bone.position.copy(position);
  bone.quaternion.copy(rotation);
}
