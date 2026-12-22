/**
 * The skeleton: one bone per rigid segment, driven from a pose by two-bone IK. Everything is one skinned
 * mesh plus one for the reflective tape, so the whole body costs two draw calls.
 */
import * as THREE from 'three';
import type { Vec3 } from '../../core/math.ts';
import { ARM, BONES, buildBodyGeometry, DIMS, FINGERS, LEG, THUMB } from './parts.ts';
import { ARM_SIZE, ARM_SLOT, LEG_BASE, LEG_SIZE, LEG_SLOT, TORSO_SLOT } from './poses.ts';

/** A limb may stretch this much to keep a hand on whatever it is holding. */
const ARM_STRETCH = 1.22;
const LEG_STRETCH = 1.08;

const shoulder = new THREE.Vector3();
const target = new THREE.Vector3();
const joint = new THREE.Vector3();
const end = new THREE.Vector3();
const pole = new THREE.Vector3();
const fingers = new THREE.Vector3();
const back = new THREE.Vector3();
const along = new THREE.Vector3();
const bend = new THREE.Vector3();
const axisX = new THREE.Vector3();
const axisY = new THREE.Vector3();
const axisZ = new THREE.Vector3();
const basis = new THREE.Matrix4();
const curlTurn = new THREE.Quaternion();
const X_AXIS = new THREE.Vector3(1, 0, 0);

const read = (out: THREE.Vector3, pose: Float32Array, offset: number): THREE.Vector3 => out.set(pose[offset], pose[offset + 1], pose[offset + 2]);

/** Rotation whose +Z is `z` and whose +Y is as close to `yHint` as that allows. */
function aim(out: THREE.Quaternion, z: THREE.Vector3, yHint: THREE.Vector3): void {
  axisZ.copy(z).normalize();
  axisY.copy(yHint).addScaledVector(axisZ, -yHint.dot(axisZ));
  if (axisY.lengthSq() < 1e-8) axisY.set(0, 1, 0).addScaledVector(axisZ, -axisZ.y);
  if (axisY.lengthSq() < 1e-8) axisY.set(1, 0, 0);
  axisY.normalize();
  axisX.crossVectors(axisY, axisZ);
  out.setFromRotationMatrix(basis.makeBasis(axisX, axisY, axisZ));
}

/**
 * Two-bone IK from `root` toward `goal`, bending toward `hint`. Writes the joint and the reached end
 * point and returns how much the bones had to stretch.
 */
function solve(
  root: THREE.Vector3,
  goal: THREE.Vector3,
  upper: number,
  lower: number,
  hint: THREE.Vector3,
  maxStretch: number,
): number {
  along.subVectors(goal, root);
  let distance = along.length();
  if (distance < 1e-5) along.set(0, -1, 0);
  else along.divideScalar(distance);
  const stretch = Math.min(maxStretch, Math.max(1, distance / (upper + lower)));
  const a = upper * stretch;
  const b = lower * stretch;
  distance = Math.min(a + b - 1e-4, Math.max(Math.abs(a - b) + 0.03, distance));
  const cos = THREE.MathUtils.clamp((a * a + distance * distance - b * b) / (2 * a * distance), -1, 1);
  bend.copy(hint).addScaledVector(along, -hint.dot(along));
  if (bend.lengthSq() < 1e-8) bend.set(0, 0, 1).addScaledVector(along, -along.z);
  bend.normalize();
  joint.copy(root).addScaledVector(along, a * cos).addScaledVector(bend, a * Math.sqrt(1 - cos * cos));
  end.copy(root).addScaledVector(along, distance);
  return stretch;
}

export class BodyRig {
  readonly group = new THREE.Group();
  private readonly bones: THREE.Bone[] = [];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly skeleton: THREE.Skeleton;
  /** Rest orientation of each thumb, before curling. */
  private readonly thumbRest = [new THREE.Quaternion(), new THREE.Quaternion()];

  constructor() {
    for (let i = 0; i < BONES.count; i++) this.bones.push(new THREE.Bone());
    this.buildHierarchy();

    const { main, band } = buildBodyGeometry();
    const cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
    const tape = new THREE.MeshStandardMaterial({
      color: 0xeef2f7,
      roughness: 0.28,
      metalness: 0.15,
      emissive: 0x9aa4b4,
      emissiveIntensity: 0.55,
    });
    this.geometries.push(main, band);
    this.materials.push(cloth, tape);

    // Vertices are authored in bone space, so every inverse bind matrix is the identity.
    this.skeleton = new THREE.Skeleton(
      this.bones,
      this.bones.map(() => new THREE.Matrix4()),
    );
    const identity = new THREE.Matrix4();
    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.SkinnedMesh(this.geometries[i], this.materials[i]);
      mesh.bind(this.skeleton, identity);
      // The bind-pose bounds are meaningless here and the body is always near the camera.
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  /** Move the bones to match a blended pose. `feet` anchors it in the world. */
  apply(pose: Float32Array, feet: Vec3): void {
    for (let side = 0; side < 2; side++) this.applyArm(pose, feet, side);
    for (let side = 0; side < 2; side++) this.applyLeg(pose, feet, side);
    this.applyTorso(pose, feet);
  }

  dispose(): void {
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
    this.skeleton.dispose();
    this.group.clear();
  }

  private buildHierarchy(): void {
    const bones = this.bones;
    this.group.add(bones[BONES.torso]);
    for (let side = 0; side < 2; side++) {
      const mirror = side === 0 ? -1 : 1;
      const arm = BONES.arm[side];
      const leg = BONES.leg[side];
      this.group.add(bones[arm + ARM.upper], bones[arm + ARM.fore], bones[arm + ARM.hand]);
      this.group.add(bones[leg + LEG.thigh], bones[leg + LEG.shin], bones[leg + LEG.foot]);

      const hand = bones[arm + ARM.hand];
      for (let i = 0; i < FINGERS.length; i++) {
        const proximal = bones[arm + ARM.finger + i * 2];
        const distal = bones[arm + ARM.finger + i * 2 + 1];
        proximal.position.set(FINGERS[i].x * mirror, 0, FINGERS[i].z);
        distal.position.set(0, 0, FINGERS[i].a);
        proximal.add(distal);
        hand.add(proximal);
      }
      const thumb = bones[arm + ARM.thumb];
      thumb.position.set(THUMB.base[0] * mirror, THUMB.base[1], THUMB.base[2]);
      axisZ.set(THUMB.direction[0] * mirror, THUMB.direction[1], THUMB.direction[2]);
      axisY.set(THUMB.back[0] * mirror, THUMB.back[1], THUMB.back[2]);
      const tip = bones[arm + ARM.thumbTip];
      tip.position.set(0, 0, THUMB.a);
      thumb.add(tip);
      hand.add(thumb);
      aim(this.thumbRest[side], along.copy(axisZ), bend.copy(axisY));
    }
  }

  private applyArm(pose: Float32Array, feet: Vec3, side: number): void {
    const o = side * ARM_SIZE;
    const base = BONES.arm[side];
    read(shoulder, pose, o + ARM_SLOT.shoulder).add(feet);
    read(target, pose, o + ARM_SLOT.wrist).add(feet);
    read(pole, pose, o + ARM_SLOT.pole);
    read(fingers, pose, o + ARM_SLOT.fingers);
    read(back, pose, o + ARM_SLOT.back);
    let upperStretch = solve(shoulder, target, DIMS.upperArm, DIMS.forearm, pole, ARM_STRETCH);
    let foreStretch = upperStretch;
    const forced = pose[o + ARM_SLOT.elbowWeight];
    if (forced > 0.001) {
      // Blend toward a placed elbow: both sleeve halves then stretch to whatever lengths that needs.
      // Poses without one leave the slot at zero, so divide the blended position by the blended weight.
      // The elbow moves late (cubed), so mid-blend the arm still bends the natural way, from below.
      joint.lerp(read(along, pose, o + ARM_SLOT.elbow).divideScalar(forced).add(feet), forced * forced * forced);
      end.lerp(target, forced);
      upperStretch = joint.distanceTo(shoulder) / DIMS.upperArm;
      foreStretch = end.distanceTo(joint) / DIMS.forearm;
    }

    // A long-stretched sleeve also slims down, so it does not read as a beam.
    const girth = 1 - 0.1 * forced;
    const upper = this.bones[base + ARM.upper];
    upper.position.copy(shoulder);
    upper.scale.set(girth, girth, upperStretch);
    aim(upper.quaternion, along.subVectors(joint, shoulder), pole);

    const fore = this.bones[base + ARM.fore];
    fore.position.copy(joint);
    fore.scale.set(girth, girth, foreStretch);
    aim(fore.quaternion, along.subVectors(end, joint), back);

    const hand = this.bones[base + ARM.hand];
    hand.position.copy(end);
    aim(hand.quaternion, fingers, back);

    const curl = pose[o + ARM_SLOT.curl];
    const spread = pose[o + ARM_SLOT.spread] * (side === 0 ? -1 : 1);
    const thumbCurl = pose[o + ARM_SLOT.thumb];
    for (let i = 0; i < FINGERS.length; i++) {
      // The little finger closes further than the index, as a relaxed hand does.
      const own = curl * (0.9 + i * 0.07);
      this.bones[base + ARM.finger + i * 2].rotation.set(own * 0.48, spread * (0.2 - i * 0.14), 0, 'YXZ');
      this.bones[base + ARM.finger + i * 2 + 1].rotation.x = own * 0.56;
    }
    curlTurn.setFromAxisAngle(X_AXIS, thumbCurl * 0.55);
    this.bones[base + ARM.thumb].quaternion.copy(this.thumbRest[side]).multiply(curlTurn);
    this.bones[base + ARM.thumbTip].rotation.x = thumbCurl * 0.7;
  }

  private applyLeg(pose: Float32Array, feet: Vec3, side: number): void {
    const o = LEG_BASE + side * LEG_SIZE;
    const base = BONES.leg[side];
    read(shoulder, pose, o + LEG_SLOT.hip).add(feet);
    read(target, pose, o + LEG_SLOT.ankle).add(feet);
    read(pole, pose, o + LEG_SLOT.knee);
    const stretch = solve(shoulder, target, DIMS.thigh, DIMS.shin, pole, LEG_STRETCH);

    const thigh = this.bones[base + LEG.thigh];
    thigh.position.copy(shoulder);
    thigh.scale.z = stretch;
    aim(thigh.quaternion, along.subVectors(joint, shoulder), pole);

    const shin = this.bones[base + LEG.shin];
    shin.position.copy(joint);
    shin.scale.z = stretch;
    aim(shin.quaternion, along.subVectors(end, joint), pole);

    const foot = this.bones[base + LEG.foot];
    foot.position.copy(end);
    read(fingers, pose, o + LEG_SLOT.toe);
    read(back, pose, o + LEG_SLOT.up);
    aim(foot.quaternion, fingers, back);
  }

  private applyTorso(pose: Float32Array, feet: Vec3): void {
    const torso = this.bones[BONES.torso];
    read(torso.position, pose, TORSO_SLOT.chest).add(feet);
    read(axisY, pose, TORSO_SLOT.up).normalize();
    read(axisZ, pose, TORSO_SLOT.forward);
    axisZ.addScaledVector(axisY, -axisZ.dot(axisY)).normalize();
    axisX.crossVectors(axisY, axisZ);
    torso.quaternion.setFromRotationMatrix(basis.makeBasis(axisX, axisY, axisZ));
  }
}
