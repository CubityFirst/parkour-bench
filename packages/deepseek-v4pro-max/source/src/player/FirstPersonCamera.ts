import * as THREE from "three";
import { PlayerPhysics, SPRINT_SPEED } from "./PlayerPhysics";
import { clamp, dampScalar } from "../util/math";

/**
 * First-person camera: yaw/pitch mouse look, speed-dependent FOV,
 * subtle head bob, strafe roll, wall-run tilt, landing dips and a
 * gentle arc on vaults. All motions are small and recover smoothly.
 */

export const CAM_BASE_FOV = 74;
export const CAM_SPRINT_FOV = 88;
export const LOOK_SPEED_BASE = 0.0023; // rad / px at sensitivity 1

export class FirstPersonCamera {
  camera = new THREE.PerspectiveCamera(CAM_BASE_FOV, 1, 0.08, 1400);

  yaw = Math.PI; // facing +x by default
  pitch = 0;
  sensitivity = 1;
  motionReduce = false;

  private bobPhase = 0;
  private rollSmoothed = 0;
  private dip = 0; // landing dip (meters, subtracted from eye)
  private fovDamp = CAM_BASE_FOV;
  private eyeSmoothed = EYE_GUESS_START;
  private wallTilt = 0;
  private vaultKick = 0;

  constructor() {
    this.camera.rotation.order = "YXZ";
  }

  /** Camera faces this world-space unit direction (set on spawn/checkpoint). */
  face(x: number, z: number): void {
    // forward = (-sin yaw, -cos yaw)
    this.yaw = Math.atan2(-x, -z);
    this.pitch = 0;
  }

  forward(): { x: number; z: number } {
    return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
  }

  right(): { x: number; z: number } {
    return { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) };
  }

  addLook(dx: number, dy: number): void {
    const s = LOOK_SPEED_BASE * this.sensitivity;
    this.yaw -= dx * s;
    this.pitch = clamp(this.pitch - dy * s, -1.45, 1.45);
  }

  land(impact: number): void {
    this.dip = Math.min(this.dip + clamp(impact / 16, 0, 1) * 0.075, 0.14);
  }

  vaultAnim(): void {
    this.vaultKick = 1;
  }

  resetSmoothing(eyeY: number): void {
    this.eyeSmoothed = eyeY;
    this.dip = 0;
    this.wallTilt = 0;
    this.fovDamp = CAM_BASE_FOV;
    this.bobPhase = 0;
  }

  update(
    dt: number,
    p: PlayerPhysics,
    look: { dx: number; dy: number },
    ctx: {
      strafeX: number;
      wallrunSide: number;
    },
  ): void {
    if (Math.abs(look.dx) + Math.abs(look.dy) > 0) this.addLook(look.dx, look.dy);

    const speedT = clamp(p.hSpeed / SPRINT_SPEED, 0, 1);
    const reduce = this.motionReduce ? 0.45 : 1;

    // --- FOV: widen with speed -------------------------------------------
    const targetFov = CAM_BASE_FOV + (CAM_SPRINT_FOV - CAM_BASE_FOV) * speedT;
    this.fovDamp = dampScalar(this.fovDamp, targetFov, 6, dt);
    this.camera.fov = this.fovDamp;

    // --- eye height with smoothing (slide transitions feel soft) ----------
    const targetEye = p.eye;
    const eyeLambda = p.onGround ? 14 : 24;
    this.eyeSmoothed = dampScalar(this.eyeSmoothed, targetEye, eyeLambda, dt);

    // --- head bob ----------------------------------------------------------
    let bobY = 0;
    let bobX = 0;
    if (p.onGround && p.hSpeed > 0.8 && !p.scripted) {
      this.bobPhase += dt * (4.6 + p.hSpeed * 0.62);
      const amp = 0.026 * speedT * reduce;
      const freq = 1;
      bobY = Math.sin(this.bobPhase * freq * 2) * amp;
      bobX = Math.cos(this.bobPhase * freq) * amp * 0.5;
    } else if (this.bobPhase % 1 > 0) {
      this.bobPhase = Math.floor(this.bobPhase / 2) * 2;
    }

    // --- landing dip springs back ------------------------------------------
    this.dip = dampScalar(this.dip, 0, 9, dt);

    // --- roll: strafing + wall-run tilt -------------------------------------
    const strafeRoll = -ctx.strafeX * 0.012 * reduce;
    const tiltTarget = ctx.wallrunSide * 0.55 * reduce;
    this.wallTilt = dampScalar(this.wallTilt, tiltTarget, 7, dt);
    if (Math.abs(tiltTarget) < 0.01 && Math.abs(this.wallTilt) < 0.01) this.wallTilt = 0;
    const rollTarget = strafeRoll + this.wallTilt;
    this.rollSmoothed = dampScalar(this.rollSmoothed, rollTarget, 8, dt);
    if (Math.abs(rollTarget) < 0.002 && Math.abs(this.rollSmoothed) < 0.002) this.rollSmoothed = 0;

    // --- vault kick: faint pitch-down as hands plant ------------------------
    this.vaultKick = dampScalar(this.vaultKick, 0, 10, dt);
    const vaultPitch = Math.sin(clamp(this.vaultKick, 0, 1) * Math.PI) * 0.05;

    // --- compose -------------------------------------------------------------
    const cam = this.camera;
    // Sideways bob along the camera's right vector.
    const wobbleX = Math.cos(this.yaw) * bobX;
    const wobbleZ = -Math.sin(this.yaw) * bobX;

    cam.position.set(
      p.pos.x + wobbleX,
      this.eyeSmoothed + bobY - this.dip,
      p.pos.z + wobbleZ,
    );
    cam.rotation.set(this.pitch + vaultPitch, this.yaw, this.rollSmoothed, "YXZ");
    cam.updateProjectionMatrix();
  }
}

const EYE_GUESS_START = 1.62;
