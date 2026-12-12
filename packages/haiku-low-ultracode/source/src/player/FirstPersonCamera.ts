import * as THREE from 'three';
import { PlayerController, TUNING } from './PlayerController';

const BASE_FOV = 72;
const MAX_FOV_BOOST = 9;

/**
 * Camera presentation only. Reads player state and adds head bob, roll, tilt,
 * landing dip, slide height and vault arc. It never affects physics.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  /** When true, roll/bob/fov effects are scaled down (Settings > Reduce camera motion). */
  reduceMotion = false;
  sensitivity = 1;

  private eyeH = TUNING.standH * 0.9;
  private bobT = 0;
  private roll = 0;
  private tilt = 0;
  private landDip = 0;
  private fov = BASE_FOV;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.05, 1200);
    this.camera.rotation.order = 'YXZ';
  }

  /** Mouse look. dx/dy are raw pixel deltas from pointer lock. */
  look(dx: number, dy: number): void {
    const k = 0.0022 * this.sensitivity;
    this.yawDelta -= dx * k;
    this.pitchDelta -= dy * k;
  }

  private yawDelta = 0;
  private pitchDelta = 0;

  /** Called per frame with the player's state and the strafe input (-1..1). */
  update(dt: number, p: PlayerController, strafe: number, landingImpact: number): void {
    // Apply accumulated mouse look to the player's yaw/pitch.
    p.yaw += this.yawDelta;
    p.pitch = Math.max(-1.45, Math.min(1.45, p.pitch + this.pitchDelta));
    this.yawDelta = 0;
    this.pitchDelta = 0;

    const motion = this.reduceMotion ? 0.25 : 1;
    const sp = p.speed;
    const sprintRatio = Math.min(1, Math.max(0, (sp - TUNING.walkSpeed) / (TUNING.sprintSpeed - TUNING.walkSpeed)));

    // Eye height: lowers smoothly when sliding.
    const targetEye = (p.sliding ? TUNING.slideH : TUNING.standH) * 0.9;
    this.eyeH += (targetEye - this.eyeH) * Math.min(1, dt * 12);

    // Head bob: only on the ground, scales with speed, kept subtle.
    const onGround = p.grounded && !p.sliding && !p.action;
    if (onGround && sp > 0.5) this.bobT += dt * (5 + sp * 0.9);
    const bobAmp = (0.012 + 0.018 * sprintRatio) * motion * (onGround ? 1 : 0);
    const bobY = Math.sin(this.bobT) * bobAmp;
    const bobX = Math.cos(this.bobT * 0.5) * bobAmp * 0.6;

    // Landing impact: a short dip that springs back.
    if (landingImpact > 0) this.landDip = Math.max(this.landDip, landingImpact * 0.12);
    this.landDip *= Math.exp(-dt * 10);

    // Roll while strafing and tilt against walls while wall running.
    const targetRoll = -strafe * 0.025 * motion + (p.wallActive ? -p.wallSide * 0.14 * motion : 0);
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 8);

    // Vault and mantle: a brief procedural lift of the camera.
    const actionArc = p.action ? Math.sin(p.actionProgress * Math.PI) * 0.22 * motion : 0;

    // Wall tilt is applied separately so the horizon can lean without changing look direction.
    this.tilt += ((p.wallActive ? -p.wallSide * 0.05 * motion : 0) - this.tilt) * Math.min(1, dt * 6);

    // Final camera transform.
    const cam = this.camera;
    cam.position.set(
      p.x + bobX,
      p.y + this.eyeH + bobY - this.landDip + actionArc,
      p.z,
    );
    cam.rotation.set(p.pitch, p.yaw, this.roll + this.tilt);

    // Speed-dependent FOV.
    const targetFov = BASE_FOV + sprintRatio * MAX_FOV_BOOST * motion;
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 4);
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
