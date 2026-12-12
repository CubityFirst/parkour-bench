import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { PHYS } from './PlayerPhysics';

/** Exponential smoothing that is stable across variable frame rates. */
function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export interface CamParams {
  eye: Vector3; // world-space eye position (feet + eye height)
  speed: number; // horizontal speed
  grounded: boolean;
  moving: boolean;
  strafe: number; // -1..1 strafe input (for camera roll)
  wallSide: number; // -1 left wall, 1 right wall, 0 none
  extraPitch: number; // procedural pitch (vault/mantle), radians
}

/**
 * FirstPersonCamera - owns the look orientation (yaw/pitch) and all the
 * procedural camera feedback: head-bob, speed FOV, strafe roll, wall-run tilt
 * and the landing impact dip. Designed to communicate speed without nausea; a
 * "reduce motion" switch tones every effect down.
 */
export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;

  sensitivity = 1.0;
  reduceMotion = false;

  private readonly camera: PerspectiveCamera;
  private readonly baseFov = 76;
  private readonly maxFovBoost = 15;

  // smoothed effect state
  private bobPhase = 0;
  private bobX = 0;
  private bobY = 0;
  private roll = 0;
  private fov: number;

  // landing spring
  private landOffset = 0;
  private landVel = 0;

  private readonly maxPitch = MathUtils.degToRad(88);

  constructor(camera: PerspectiveCamera) {
    this.camera = camera;
    this.fov = this.baseFov;
    camera.fov = this.baseFov;
    camera.updateProjectionMatrix();
  }

  setSensitivity(v: number) {
    this.sensitivity = v;
  }

  setReduceMotion(v: boolean) {
    this.reduceMotion = v;
  }

  /** Apply accumulated mouse delta (pixels). */
  applyLook(dx: number, dy: number) {
    const s = 0.0022 * this.sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = MathUtils.clamp(this.pitch, -this.maxPitch, this.maxPitch);
    // keep yaw in a sane range
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  forward(out: Vector3): Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  right(out: Vector3): Vector3 {
    return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  /** Trigger a landing impact; `strength` scales with fall speed. */
  impact(strength: number) {
    if (this.reduceMotion) strength *= 0.4;
    this.landVel -= strength;
  }

  update(dt: number, p: CamParams) {
    const sprint = PHYS.sprintSpeed;
    const speedN = MathUtils.clamp((p.speed - 1) / sprint, 0, 1.15);

    // --- head bob ---
    let targetBobX = 0;
    let targetBobY = 0;
    if (p.grounded && p.moving && !this.reduceMotion) {
      const stepFreq = 7.0 + speedN * 7.5; // footfalls scale with speed
      this.bobPhase += dt * stepFreq;
      const amp = 0.018 + speedN * 0.055;
      targetBobY = Math.sin(this.bobPhase * 2) * amp;
      targetBobX = Math.cos(this.bobPhase) * amp * 0.9;
    } else {
      // keep phase roughly at a neutral footfall for a smooth re-entry
      this.bobPhase += dt * 2;
    }
    this.bobX = damp(this.bobX, targetBobX, 14, dt);
    this.bobY = damp(this.bobY, targetBobY, 14, dt);

    // --- roll (strafe + wall run) ---
    const strafeRoll = this.reduceMotion ? 0.01 : 0.03; // ~1.7deg
    const wallRoll = this.reduceMotion ? 0.04 : 0.16; // ~9deg toward wall
    const targetRoll = -p.strafe * strafeRoll + p.wallSide * wallRoll;
    this.roll = damp(this.roll, targetRoll, 9, dt);

    // --- FOV ---
    const boost = this.reduceMotion ? this.maxFovBoost * 0.4 : this.maxFovBoost;
    const wallFov = p.wallSide !== 0 ? 4 : 0;
    const targetFov = this.baseFov + speedN * boost + wallFov;
    this.fov = damp(this.fov, targetFov, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // --- landing spring (critically-ish damped) ---
    const stiffness = 170;
    const damping = 22;
    this.landVel += (-stiffness * this.landOffset - damping * this.landVel) * dt;
    this.landOffset += this.landVel * dt;
    // clamp so a hard landing can't throw the camera through the floor
    this.landOffset = MathUtils.clamp(this.landOffset, -0.32, 0.12);

    // --- compose transform ---
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    this.camera.position.set(
      p.eye.x + rightX * this.bobX,
      p.eye.y + this.bobY + this.landOffset,
      p.eye.z + rightZ * this.bobX,
    );
    this.camera.rotation.set(this.pitch + p.extraPitch, this.yaw, this.roll, 'YXZ');
  }

  getFov() {
    return this.fov;
  }
}
