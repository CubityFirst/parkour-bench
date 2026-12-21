import * as THREE from 'three';
import type { MoveMode, PlayerEvent, PlayerView } from './PlayerState.ts';
import { ArmRig, createArmGeometry, HAND_LENGTH } from './body/ArmRig.ts';
import { createBodyMaterials } from './body/BodyMaterials.ts';
import { createLegGeometry, LegRig } from './body/LegRig.ts';
import { BodyPose, PoseBlender, TRUNK } from './body/Pose.ts';
import type { ArmPose } from './body/Pose.ts';
import { PoseLibrary } from './body/PoseLibrary.ts';
import type { Motion } from './body/PoseLibrary.ts';
import { Stride } from './body/Stride.ts';
import { createJacketGeometry, createSeatGeometry, SLEEVE_JOINT, TORSO_EYE_HEIGHT } from './body/TorsoModel.ts';
import { CABLE_ABOVE_BAR, createTrolleyGeometry, HANDLEBAR } from './body/Trolley.ts';

const { clamp, smoothstep } = THREE.MathUtils;

/** While riding a zipline, keep the eye this far below the cable so it runs through the trolley's wheels. */
export const ZIPLINE_CABLE_ABOVE_EYE = HANDLEBAR[1] + CABLE_ABOVE_BAR;

/** Eye heights used by the camera, and the collision heights they belong to. */
const EYE_STANDING = 1.64;
const EYE_LOW = 0.72;
const EYE_VAULT = 1.32;
const HEIGHT_STANDING = 1.8;
const HEIGHT_LOW = 0.95;
/** Beyond this the arms cannot follow the cable while the player looks away from it, radians. */
const MAX_CABLE_YAW = 0.9;
const JOG_SPEED = 6;
const SPRINT_SPEED = 10;
/** Moving further than this in one frame is a respawn, not movement. */
const TELEPORT_DISTANCE = 4;
/** How long the released trolley stays in view while it rolls on. */
const TROLLEY_LINGER = 0.3;

/** How quickly the body settles into each kind of movement, 1/s. */
const TRANSITION_STIFFNESS: Record<MoveMode, number> = {
  ground: 13, air: 11, slide: 17, wallrun: 15, vault: 24, mantle: 18, zipline: 15,
};

const smoothing = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** The runner's own arms and legs as seen in first person. Purely visual: it only reads the player's state. */
export class PlayerBody {
  /** Parent this to the camera: origin at the eye, looking along -z. */
  readonly armsRoot = new THREE.Group();
  /** Place this at the feet, turned by the player's yaw. */
  readonly legsRoot = new THREE.Group();
  /**
   * World height of the surface the hands push on during a vault or mantle.
   * Optional: with null the hands use heights that suit a typical obstacle.
   */
  handSurfaceY: number | null = null;
  /** Distance from the eye to the wall face during a wall run; the player's collision radius. */
  wallDistance = 0.35;

  private readonly materials = createBodyMaterials();
  private readonly geometries: THREE.BufferGeometry[];
  private readonly arms: readonly [ArmRig, ArmRig];
  private readonly legs: readonly [LegRig, LegRig];
  private readonly seat: THREE.Mesh;
  private readonly jacket: THREE.Mesh;
  private readonly trolley: THREE.Mesh;

  private readonly poses = new PoseLibrary();
  private readonly target = new BodyPose();
  private readonly blender = new PoseBlender();
  private readonly stride = new Stride();
  private readonly motion: Motion = {
    stride: this.stride, clock: 0, modeTime: 0, progress: 0, running: 0, sprinting: 0, crouching: 0,
    headingX: 0, headingZ: -1, verticalSpeed: 0, eyeHeight: EYE_STANDING, wallSide: 0, cableYaw: 0, cableSlope: 0, leadSide: 1, handSurface: null, wallDistance: 0.35, liveliness: 1,
  };
  private readonly bodyToCamera = new THREE.Quaternion();
  private readonly chest = new THREE.Vector3();
  private readonly fingers = new THREE.Vector3();
  private readonly lastPosition = new THREE.Vector3();
  private lastMode: MoveMode | null = null;
  private lastYaw = 0;
  private restartPose = false;
  /** Critically damped knee bend after touching down. */
  private landing = 0;
  private landingVelocity = 0;
  /** Sideways lag of the hands behind a turning view, metres. */
  private turnLag = 0;
  private trolleyRelease = Infinity;

  constructor() {
    const armGeometry = createArmGeometry();
    const legGeometry = createLegGeometry();
    this.arms = [new ArmRig(armGeometry, this.materials, -1), new ArmRig(armGeometry, this.materials, 1)];
    this.legs = [new LegRig(legGeometry, this.materials, -1), new LegRig(legGeometry, this.materials, 1)];
    this.seat = new THREE.Mesh(createSeatGeometry(), this.materials.cloth);
    this.jacket = new THREE.Mesh(createJacketGeometry(), this.materials.cloth);
    this.trolley = new THREE.Mesh(createTrolleyGeometry(), this.materials.gear);
    this.trolley.visible = false;
    this.seat.receiveShadow = this.jacket.receiveShadow = true;
    this.geometries = [
      ...Object.values(armGeometry), ...Object.values(legGeometry),
      this.seat.geometry, this.jacket.geometry, this.trolley.geometry,
    ];
    this.armsRoot.add(this.arms[0].root, this.arms[1].root, this.trolley);
    this.legsRoot.add(this.legs[0].root, this.legs[1].root, this.seat, this.jacket);
  }

  onEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'footstep':
        this.stride.footstep(event.side);
        break;
      case 'jump':
        // The foot that is still on the ground pushes off, so the other knee leads.
        this.motion.leadSide = event.from === 'ground' ? (this.stride.lastSide === 1 ? -1 : 1) : this.motion.leadSide;
        break;
      case 'land':
        this.landingVelocity += 22 * smoothstep(event.impact, 2.5, 15);
        break;
      case 'vault':
        this.motion.leadSide = this.motion.leadSide === 1 ? -1 : 1;
        this.restartPose = true;
        break;
      case 'mantle':
        this.restartPose = true;
        break;
    }
  }

  update(dt: number, view: PlayerView, reducedMotion: boolean): void {
    const step = clamp(dt, 0, 0.1);
    this.stride.update(step, view);
    this.readMotion(step, view, reducedMotion);
    this.choosePose(view.mode);

    const teleported = this.lastPosition.distanceTo(this.lastPosition.set(view.x, view.y, view.z)) > TELEPORT_DISTANCE;
    if (this.lastMode === null || teleported) this.blender.snap(this.target);
    else if (this.lastMode !== view.mode || this.restartPose) this.blender.startTransition(this.target, TRANSITION_STIFFNESS[view.mode]);
    this.lastMode = view.mode;
    this.restartPose = false;
    this.blender.update(this.target, step);
    this.applyPose(view);
    this.updateTrolley(step, view);
  }

  setVisible(on: boolean): void {
    this.armsRoot.visible = on;
    this.legsRoot.visible = on;
  }

  dispose(): void {
    this.armsRoot.removeFromParent();
    this.legsRoot.removeFromParent();
    for (const rig of [...this.arms, ...this.legs]) rig.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    this.materials.dispose();
  }

  private readMotion(dt: number, view: PlayerView, reducedMotion: boolean): void {
    const { motion } = this;
    motion.clock += dt;
    motion.modeTime = view.modeTime;
    motion.progress = clamp(view.actionProgress, 0, 1);
    motion.verticalSpeed = view.vy;
    motion.liveliness = reducedMotion ? 0.35 : 1;
    motion.wallDistance = this.wallDistance;
    if (view.wallSide !== 0) motion.wallSide = view.wallSide;
    motion.running += (smoothstep(view.speed, 0.3, 3.2) - motion.running) * smoothing(11, dt);
    motion.sprinting += (smoothstep(view.speed, JOG_SPEED, SPRINT_SPEED) - motion.sprinting) * smoothing(7, dt);
    motion.crouching += ((view.crouched ? 1 : 0) - motion.crouching) * smoothing(12, dt);
    const upright = clamp((view.height - HEIGHT_LOW) / (HEIGHT_STANDING - HEIGHT_LOW), 0, 1);
    const eyeHeight = view.mode === 'vault' ? EYE_VAULT : THREE.MathUtils.lerp(EYE_LOW, EYE_STANDING, upright);
    motion.eyeHeight += (eyeHeight - motion.eyeHeight) * smoothing(14, dt);
    motion.handSurface = this.handSurfaceY === null ? null : this.handSurfaceY - (view.y + motion.eyeHeight);

    if (view.speed > 0.5) {
      const sin = Math.sin(view.yaw);
      const cos = Math.cos(view.yaw);
      const share = smoothing(12, dt);
      motion.headingX += ((view.vx * cos - view.vz * sin) / view.speed - motion.headingX) * share;
      motion.headingZ += ((view.vx * sin + view.vz * cos) / view.speed - motion.headingZ) * share;
    }

    if (view.mode === 'zipline' && view.speed > 0.5) {
      motion.cableYaw = clamp(Math.atan2(-motion.headingX, -motion.headingZ), -MAX_CABLE_YAW, MAX_CABLE_YAW);
      motion.cableSlope = clamp(Math.atan(view.vy / view.speed), -0.6, 0.6);
    }

    const turned = Math.atan2(Math.sin(view.yaw - this.lastYaw), Math.cos(view.yaw - this.lastYaw));
    this.lastYaw = view.yaw;
    const turnRate = dt > 0 ? clamp(turned / dt, -5, 5) : 0;
    this.turnLag += (-turnRate * 0.006 * motion.liveliness - this.turnLag) * smoothing(9, dt);

    // Exact critically damped spring, so the knee bend is the same at any frame rate.
    const stiffness = 9;
    const drift = this.landingVelocity + stiffness * this.landing;
    const decay = Math.exp(-stiffness * dt);
    this.landing = (this.landing + drift * dt) * decay;
    this.landingVelocity = (this.landingVelocity - stiffness * drift * dt) * decay;
  }

  private choosePose(mode: MoveMode): void {
    const { poses, target, motion } = this;
    switch (mode) {
      case 'ground': return poses.ground(target, motion, Math.min(this.landing, 1));
      case 'air': return poses.air(target, motion);
      case 'slide': return poses.slide(target, motion);
      case 'wallrun': return poses.wallRun(target, motion);
      case 'vault': return poses.vault(target, motion);
      case 'mantle': return poses.mantle(target, motion);
      case 'zipline': return poses.zipline(target, motion);
    }
  }

  private applyPose(view: PlayerView): void {
    const pose = this.blender.output;
    this.bodyToCamera.set(Math.sin(-view.pitch / 2), 0, 0, Math.cos(-view.pitch / 2));
    const lag = view.mode === 'zipline' || view.mode === 'mantle' ? 0 : this.turnLag;
    const { trunk } = pose;
    const hipY = trunk[TRUNK.hipY];
    this.seat.position.set(trunk[TRUNK.hipX], hipY, trunk[TRUNK.hipZ]);
    this.seat.rotation.x = trunk[TRUNK.lean] * 0.8;
    this.jacket.position.copy(this.seat.position);
    this.jacket.rotation.x = trunk[TRUNK.lean];
    // Crouching folds the torso; squashing it keeps the chest below the eye.
    this.jacket.scale.y = clamp((this.motion.eyeHeight - hipY) / TORSO_EYE_HEIGHT, 0.25, 1);

    for (let index = 0; index < 2; index++) {
      const side = index === 1 ? 1 : -1;
      if (view.mode === 'wallrun' && side === view.wallSide) this.keepOffWall(pose.arms[index], side);
      this.chest.set(0, SLEEVE_JOINT[1] * this.jacket.scale.y, SLEEVE_JOINT[2]).applyEuler(this.jacket.rotation).add(this.jacket.position);
      this.chest.set(this.chest.x * side + SLEEVE_JOINT[0], this.chest.y - this.motion.eyeHeight, this.chest.z);
      this.arms[index].apply(pose.arms[index], this.bodyToCamera, this.chest, lag * side);
      this.legs[index].apply(pose.legs[index], trunk[TRUNK.hipX] * side, hipY, trunk[TRUNK.hipZ]);
    }
  }

  /** While the hand is still turning onto the wall its fingers point outwards, so it has to arrive from further in. */
  private keepOffWall(arm: ArmPose, side: -1 | 1): void {
    const outX = -this.motion.headingZ;
    const outZ = this.motion.headingX * side;
    this.fingers.set(0, 0, -HAND_LENGTH).applyQuaternion(arm.rotation);
    const reach = Math.max(0, this.fingers.x * outX + this.fingers.z * outZ - 0.01);
    const excess = arm.wrist[0] * outX + arm.wrist[2] * outZ + reach - (this.wallDistance - 0.034);
    if (excess <= 0) return;
    // Eased in, because the hand may start the wall run stretched out sideways.
    const correction = excess * smoothstep(this.motion.modeTime, 0, 0.09);
    arm.wrist[0] -= outX * correction;
    arm.wrist[2] -= outZ * correction;
  }

  private updateTrolley(dt: number, view: PlayerView): void {
    const { trolley } = this;
    if (view.mode === 'zipline') this.trolleyRelease = 0;
    else this.trolleyRelease += dt;
    trolley.visible = this.trolleyRelease < TROLLEY_LINGER;
    if (!trolley.visible) return;
    // Once let go it stays on the cable while the runner drops away.
    const away = this.trolleyRelease;
    const { cableYaw, cableSlope } = this.motion;
    const height = HANDLEBAR[1] - HANDLEBAR[2] * Math.tan(cableSlope) + 5 * away * away + 1.2 * away;
    trolley.rotation.set(cableSlope, cableYaw, 0, 'YXZ');
    trolley.position.set(HANDLEBAR[0], height, HANDLEBAR[2]).applyAxisAngle(THREE.Object3D.DEFAULT_UP, cableYaw).applyQuaternion(this.bodyToCamera);
    trolley.quaternion.premultiply(this.bodyToCamera);
  }
}
