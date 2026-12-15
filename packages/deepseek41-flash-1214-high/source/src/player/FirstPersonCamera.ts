import * as THREE from 'three';
import { InputManager } from '../input/InputManager';
import { clamp, damp } from '../utils/math';
import { MOVE, PlayerController } from './PlayerController';

const BASE_FOV = 78;
const BASE_LOOK_SPEED = 0.00215;
const EYE_HEIGHT = 1.65;
const SLIDE_EYE_HEIGHT = 0.7;

/**
 * First-person camera with smooth mouse look and layered procedural feedback:
 * head bob, speed FOV, strafe roll, slide drop, wall-run tilt, landing kick and
 * vault/mantle body motion. Every effect scales down in Reduced Motion mode.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  yaw = 0;
  pitch = 0;
  targetYaw = 0;
  targetPitch = 0;

  sensitivity = 1;
  reducedMotion = false;

  private eyeHeight = EYE_HEIGHT;
  private bobPhase = 0;
  private bobWeight = 0;
  private strafeRoll = 0;
  private wallRoll = 0;
  private wallPitch = 0;
  private slideBlend = 0;
  private landingOffset = 0;
  private landingVel = 0;
  private fov = BASE_FOV;
  private elapsed = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.06, 1900);
    this.camera.rotation.order = 'YXZ';
  }

  get motionScale(): number {
    return this.reducedMotion ? 0.25 : 1;
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  snapLook(yaw: number, pitch = 0): void {
    this.yaw = yaw;
    this.pitch = pitch;
    this.targetYaw = yaw;
    this.targetPitch = pitch;
  }

  reset(yaw: number, pitch = 0): void {
    this.snapLook(yaw, pitch);
    this.eyeHeight = EYE_HEIGHT;
    this.bobPhase = 0;
    this.bobWeight = 0;
    this.strafeRoll = 0;
    this.wallRoll = 0;
    this.wallPitch = 0;
    this.slideBlend = 0;
    this.landingOffset = 0;
    this.landingVel = 0;
    this.fov = BASE_FOV;
    this.camera.fov = BASE_FOV;
    this.camera.rotation.set(0, yaw, 0);
    this.camera.updateProjectionMatrix();
  }

  /** Apply pointer-lock mouse delta. */
  addLook(dx: number, dy: number): void {
    const scale = BASE_LOOK_SPEED * this.sensitivity;
    this.targetYaw -= dx * scale;
    this.targetPitch -= dy * scale;
    const limit = Math.PI * 0.485;
    this.targetPitch = clamp(this.targetPitch, -limit, limit);
  }

  onLand(impact: number): void {
    const kick = clamp(impact * 0.052, 0.12, 1.05) * this.motionScale;
    this.landingVel -= kick;
  }

  onJump(): void {
    this.landingVel += 0.22 * this.motionScale;
  }

  onWallJump(): void {
    this.landingVel += 0.18 * this.motionScale;
  }

  onVaultStart(): void {
    this.landingVel -= 0.12 * this.motionScale;
  }

  onMantleStart(): void {
    this.landingVel -= 0.1 * this.motionScale;
  }

  update(dt: number, player: PlayerController, input: InputManager): void {
    this.elapsed += dt;
    const b = player.body;

    // Smooth mouse look (sensitive enough to feel direct, softened to avoid jitter).
    const lookK = 1 - Math.exp(-42 * dt);
    this.yaw += (this.targetYaw - this.yaw) * lookK;
    this.pitch += (this.targetPitch - this.pitch) * lookK;

    const ms = this.motionScale;
    const mode = player.motionState;
    const sliding = player.sliding;
    const wall = player.isWallRunning;
    const speed = player.speed;
    const movingOnGround = b.grounded && speed > 0.8 && mode === 'normal' && !sliding;

    // Eye height: crouch under ducts / tuck slightly for vaults.
    let targetEye = EYE_HEIGHT;
    if (sliding) targetEye = SLIDE_EYE_HEIGHT;
    else if (mode === 'vault') targetEye = 1.58;
    else if (mode === 'mantle') targetEye = 1.6;
    this.eyeHeight = damp(this.eyeHeight, targetEye, sliding ? 15 : 10, dt);

    // Head bob.
    const targetBob = movingOnGround
      ? (input.sprinting ? 1.0 : 0.62) * clamp(speed / MOVE.walkSpeed, 0.35, 1.45)
      : 0;
    this.bobWeight = damp(this.bobWeight, targetBob, 11, dt);
    if (b.grounded && speed > 0.2) {
      this.bobPhase += dt * (4.7 + speed * 0.64);
    }
    const bobY = Math.sin(this.bobPhase * 2) * 0.025 * this.bobWeight * ms;
    const bobX = Math.cos(this.bobPhase) * 0.017 * this.bobWeight * ms;

    // Strafe roll (lean a touch in the direction of travel).
    const strafe = input.rightAxis;
    const strafeTarget = -strafe * 0.02 * clamp(speed / MOVE.sprintSpeed, 0, 1.25) * ms;
    this.strafeRoll = damp(this.strafeRoll, strafeTarget, 9, dt);

    // Wall-run tilt toward the wall + subtle nose-up.
    const wallRollTarget = wall ? -player.wallRunSide * 0.165 * ms : 0;
    this.wallRoll = damp(this.wallRoll, wallRollTarget, 9.5, dt);
    const wallPitchTarget = wall ? 0.022 * ms : 0;
    this.wallPitch = damp(this.wallPitch, wallPitchTarget, 8, dt);

    // Slide posture: soft blend for roll and pitch.
    this.slideBlend = damp(this.slideBlend, sliding ? 1 : 0, 11, dt);
    const slideRoll = -0.026 * this.slideBlend * ms;
    const slidePitch = 0.012 * this.slideBlend * ms;

    // Landing / takeoff spring.
    const springK = 150;
    const springC = 17;
    this.landingVel += (-this.landingOffset * springK - this.landingVel * springC) * dt;
    this.landingOffset += this.landingVel * dt;
    this.landingOffset = clamp(this.landingOffset, -0.34, 0.24);

    // Scripted vault / mantle camera envelope.
    let actionPitch = 0;
    let actionRoll = 0;
    let actionEyeDrop = 0;
    if (mode === 'vault' || mode === 'mantle') {
      const p = player.actionProgress;
      const env = Math.sin(Math.PI * clamp(p, 0, 1));
      if (mode === 'vault') {
        actionEyeDrop = -0.52 * env;
        actionPitch = -0.06 * env * ms;
        actionRoll = 0.025 * env * ms;
      } else {
        actionEyeDrop = -0.26 * env;
        actionPitch = -0.045 * env * ms;
        actionRoll = -0.02 * env * ms;
      }
    }

    // Speed & move-dependent FOV.
    const speedFactor = clamp((speed - MOVE.walkSpeed) / (MOVE.sprintSpeed - MOVE.walkSpeed), 0, 1.25);
    const fovScale = this.reducedMotion ? 0.4 : 1;
    const targetFov =
      BASE_FOV +
      speedFactor * 9.0 * fovScale +
      (wall ? 3.5 * fovScale : 0) +
      (sliding ? 4.0 * fovScale : 0) +
      (mode === 'vault' ? 1.5 * fovScale : 0);
    this.fov = damp(this.fov, targetFov, 6.5, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    const landingPitch = this.landingOffset * 0.55;
    const finalPitch = clamp(this.pitch + landingPitch + this.wallPitch + slidePitch + actionPitch, -1.52, 1.52);
    const finalRoll = this.strafeRoll + this.wallRoll + slideRoll + actionRoll;

    this.camera.position.set(
      b.x + bobX,
      b.y + this.eyeHeight + bobY + this.landingOffset + actionEyeDrop,
      b.z,
    );
    this.camera.rotation.set(finalPitch, this.yaw, finalRoll);
  }
}
