import * as THREE from 'three';
import { CAM, PHYS, RENDER } from '../core/constants';
import { clamp, clamp01, damp, degToRad, invLerp, lerp, moveToward } from '../core/mathUtils';

export interface CamContext {
  feetX: number;
  feetY: number;
  feetZ: number;
  speed: number; // horizontal speed
  moving: boolean; // movement input while grounded
  grounded: boolean;
  sliding: boolean;
  wallSide: number; // -1 left, 0 none, +1 right
  strafe: number; // -1..1 strafe input (for lean)
}

/**
 * Owns the perspective camera and all first-person "feel" effects. Look is
 * applied from accumulated mouse deltas; everything else is driven per render
 * frame from a small context the controller supplies.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  sensitivity: number = CAM.mouseSensitivity;
  reducedMotion = false;

  private eyeHeight: number = PHYS.standEyeHeight;
  private fov: number = CAM.fovBase;
  private roll = 0;
  private bobT = 0;
  private bobY = 0;
  private bobX = 0;
  private landingDip = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(CAM.fovBase, aspect, RENDER.camNear, RENDER.camFar);
    this.camera.rotation.order = 'YXZ';
  }

  get forwardX(): number {
    return -Math.sin(this.yaw);
  }
  get forwardZ(): number {
    return -Math.cos(this.yaw);
  }
  get rightX(): number {
    return Math.cos(this.yaw);
  }
  get rightZ(): number {
    return -Math.sin(this.yaw);
  }

  addMouse(dx: number, dy: number): void {
    this.yaw -= dx * this.sensitivity;
    this.pitch -= dy * this.sensitivity;
    this.pitch = clamp(this.pitch, -CAM.pitchClampRad, CAM.pitchClampRad);
    // keep yaw bounded for numerical tidiness
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  reset(yawDeg: number): void {
    // Level convention: yawDeg 0 faces +Z. A three.js camera faces -Z at yaw 0,
    // so offset by pi to align the design's heading with the camera.
    this.yaw = degToRad(yawDeg) + Math.PI;
    this.pitch = 0;
    this.roll = 0;
    this.eyeHeight = PHYS.standEyeHeight;
    this.fov = CAM.fovBase;
    this.bobT = this.bobY = this.bobX = 0;
    this.landingDip = 0;
  }

  /** Called on an airborne->grounded transition; intensity 0..1 by fall speed. */
  triggerLanding(intensity: number): void {
    if (this.reducedMotion) intensity *= 0.35;
    this.landingDip = Math.max(this.landingDip, intensity * CAM.landingDipMax);
  }

  update(dt: number, ctx: CamContext): void {
    // Eye height (slide crouch).
    const targetEye = ctx.sliding ? PHYS.slideEyeHeight : PHYS.standEyeHeight;
    this.eyeHeight = damp(this.eyeHeight, targetEye, CAM.eyeLerpRate, dt);

    // Speed-based FOV with a slew cap so acceleration can't snap it.
    const t = clamp01(invLerp(PHYS.walkSpeed, PHYS.slideBoostSpeed, ctx.speed));
    const range = (CAM.fovSprint - CAM.fovBase) * (this.reducedMotion ? 0.5 : 1);
    const targetFov = CAM.fovBase + t * range;
    this.fov = moveToward(this.fov, targetFov, CAM.fovSlewMaxDeg * dt);
    if (Math.abs(this.camera.fov - this.fov) > 1e-3) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // Camera roll: lean toward a wall during a wall-run, small lean when strafing.
    let targetRoll = 0;
    if (!this.reducedMotion) {
      targetRoll += -ctx.wallSide * degToRad(CAM.wallRunRollDeg);
      targetRoll += -ctx.strafe * degToRad(CAM.strafeRollDeg);
    }
    this.roll = damp(this.roll, targetRoll, CAM.rollLerpRate, dt);

    // Head-bob while moving on the ground.
    if (!this.reducedMotion && ctx.moving && ctx.grounded && !ctx.sliding && ctx.speed > 0.5) {
      const spd = clamp01(invLerp(PHYS.walkSpeed, PHYS.sprintSpeed, ctx.speed));
      const freq = lerp(CAM.bobFreqWalk, CAM.bobFreqSprint, spd);
      const amp = lerp(CAM.bobAmpBase, CAM.bobAmpSprint, spd);
      this.bobT += dt * freq;
      this.bobY = Math.sin(this.bobT * 2) * amp;
      this.bobX = Math.sin(this.bobT) * CAM.bobLateral;
    } else {
      this.bobY = damp(this.bobY, 0, 10, dt);
      this.bobX = damp(this.bobX, 0, 10, dt);
    }

    this.landingDip = damp(this.landingDip, 0, CAM.landingDipRecover, dt);

    // Compose transform.
    const eye = this.eyeHeight + this.bobY - this.landingDip;
    this.camera.position.set(
      ctx.feetX + this.rightX * this.bobX,
      ctx.feetY + eye,
      ctx.feetZ + this.rightZ * this.bobX,
    );
    this.camera.rotation.set(this.pitch, this.yaw, this.roll);
  }
}
