/**
 * FirstPersonCamera - turns the interpolated PlayerView into a camera pose with subtle
 * physical feedback:
 *
 *   - mouse look is applied directly (no smoothing, so aiming has zero added latency)
 *   - head bob (vertical + lateral) driven by the player's stride phase
 *   - speed-dependent field of view
 *   - roll while strafing and while wall-running (towards the wall)
 *   - takeoff kick and landing dip (a damped spring, scaled by impact speed)
 *   - smooth eye-height transition for slides, procedural dip during vaults / mantles
 *
 * Every effect is multiplied by a "motion scale" that drops to ~20% when the player enables
 * "Reduce camera motion".
 */
import * as THREE from 'three';
import { CAMERA, PLAYER } from '../config';
import type { PlayerEvent, PlayerView } from '../types';

const damp = (current: number, target: number, rate: number, dt: number) =>
  current + (target - current) * (1 - Math.exp(-rate * dt));
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  reduceMotion = false;

  private fov: number = CAMERA.baseFov;
  private bobAmp = 0;
  private strafeRoll = 0;
  private wallRoll = 0;
  private landOffset = 0; // metres, negative = camera pushed down
  private landVel = 0;
  private pitchKick = 0;
  private rollKick = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(CAMERA.baseFov, aspect, CAMERA.near, CAMERA.far);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Reset all spring state (after respawn / run start) so no motion carries over. */
  reset(): void {
    this.bobAmp = 0;
    this.strafeRoll = 0;
    this.wallRoll = 0;
    this.landOffset = 0;
    this.landVel = 0;
    this.pitchKick = 0;
    this.rollKick = 0;
    this.fov = CAMERA.baseFov;
  }

  /** Feed the frame's player events (landing, takeoff ...) into the camera springs. */
  handleEvents(events: readonly PlayerEvent[]): void {
    const m = this.motionScale;
    for (const e of events) {
      switch (e.type) {
        case 'land': {
          const k = Math.min(1, e.impact / 22);
          if (e.impact > 2.5) this.landVel -= (1.2 + k * 5.2) * m;
          this.pitchKick -= k * 0.018 * m;
          break;
        }
        case 'jump':
          this.landVel -= 0.55 * m;
          this.pitchKick += 0.012 * m;
          break;
        case 'wallJump':
          this.landVel += 0.4 * m;
          this.rollKick += 0.05 * m;
          break;
        case 'vault':
        case 'mantle':
          this.landVel -= 0.6 * m;
          break;
        case 'wallRunStart':
          this.rollKick += e.side * -0.02 * m;
          break;
        default:
          break;
      }
    }
  }

  /** Positions / orients the camera for this rendered frame. */
  update(dt: number, view: PlayerView): void {
    const m = this.motionScale;
    const cam = this.camera;
    const speed = view.horizontalSpeed;

    /* ---- springs ---- */
    // Damped spring for the vertical landing / takeoff offset.
    const k = 230;
    const c = 23;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.landVel += (-k * this.landOffset - c * this.landVel) * h;
      this.landOffset += this.landVel * h;
    }
    this.landOffset = Math.max(-CAMERA.landDipMax * 1.4, Math.min(0.08, this.landOffset));
    this.pitchKick = damp(this.pitchKick, 0, 9, dt);
    this.rollKick = damp(this.rollKick, 0, 7, dt);

    /* ---- head bob ---- */
    const onGroundRunning = view.mode === 'ground' && view.grounded && speed > 0.8;
    const bobTarget = onGroundRunning
      ? (view.sprinting ? CAMERA.bobSprintAmp : CAMERA.bobWalkAmp) * Math.min(1, speed / 4.5)
      : 0;
    this.bobAmp = damp(this.bobAmp, bobTarget, 9, dt);
    const phase = view.stridePhase;
    const bobY = -Math.cos(phase * 2) * this.bobAmp * m;
    const bobX = Math.sin(phase) * this.bobAmp * 0.7 * m;

    /* ---- eye height ---- */
    let eye = PLAYER.eyeStand + (PLAYER.eyeSlide - PLAYER.eyeStand) * view.crouchAmount;
    let pitchOffset = 0;
    let vaultRoll = 0;
    if (view.actionKind) {
      const w = Math.sin(Math.PI * view.actionProgress);
      if (view.actionKind === 'vault') {
        eye -= 0.16 * w * m;
        pitchOffset -= 0.13 * w * m;
        vaultRoll = 0.035 * w * m;
      } else {
        eye -= 0.05 * w * m;
        pitchOffset -= 0.07 * w * m;
      }
    }

    /* ---- roll ---- */
    const strafeTarget = -view.moveInput.x * CAMERA.strafeRoll * Math.min(1, speed / 6) * (view.grounded ? 1 : 0.6);
    this.strafeRoll = damp(this.strafeRoll, strafeTarget, 10, dt);
    // Camera tilts TOWARD the wall: wall on the right (+1) -> lean right (negative Z rotation).
    const wallTarget = -view.wallSide * CAMERA.wallRunRoll;
    this.wallRoll = damp(this.wallRoll, wallTarget, 7, dt);
    const roll = (this.strafeRoll + this.wallRoll + this.rollKick + vaultRoll) * m;

    /* ---- position ---- */
    const sinY = Math.sin(view.yaw);
    const cosY = Math.cos(view.yaw);
    const rx = cosY;
    const rz = -sinY;
    cam.position.set(
      view.position.x + rx * bobX,
      view.position.y + eye + bobY + this.landOffset * m,
      view.position.z + rz * bobX,
    );

    /* ---- orientation ---- */
    cam.rotation.set(view.pitch + pitchOffset + this.pitchKick, view.yaw, roll);

    /* ---- FOV ---- */
    const boost = CAMERA.maxFovBoost * smoothstep(CAMERA.fovSpeedMin, CAMERA.fovSpeedMax, speed);
    const slideBoost = view.mode === 'slide' ? 3 : 0;
    const targetFov = CAMERA.baseFov + (boost + slideBoost) * (this.reduceMotion ? 0.25 : 1);
    this.fov = damp(this.fov, targetFov, 5, dt);
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }

  private get motionScale(): number {
    return this.reduceMotion ? CAMERA.reducedMotionScale : 1;
  }
}
