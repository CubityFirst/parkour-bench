import * as THREE from 'three';
import { Settings } from '../game/GameState';

/**
 * Wraps the THREE.PerspectiveCamera and layers all the "feel" effects on
 * top of the raw head position: mouse look, head bob, speed FOV, strafe
 * roll, wall-run tilt, landing dip, slide height blend and vault kick.
 * All offsets are purely visual and never affect collision / physics.
 */
export class FirstPersonCamera {
  camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  private baseFov = 75;
  private targetFov = 75;

  private bobTime = 0;
  private bobAmount = 0;

  private rollCurrent = 0;
  private rollTarget = 0;

  private wallTiltCurrent = 0;
  private wallTiltTarget = 0;

  private landDip = 0; // transient, decays to 0
  private vaultKick = 0; // transient, decays to 0

  private eyeHeightCurrent = 1.6;
  private eyeHeightTarget = 1.6;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.05, 220);
  }

  setAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  applyMouseLook(dx: number, dy: number, sensitivity: number) {
    const s = 0.0022 * sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    const limit = Math.PI / 2 - 0.02;
    this.pitch = Math.max(-limit, Math.min(limit, this.pitch));
  }

  setEyeHeightTarget(h: number) {
    this.eyeHeightTarget = h;
  }

  triggerLandingDip(strength: number) {
    this.landDip = Math.min(this.landDip + strength, 0.5);
  }

  triggerVaultKick() {
    this.vaultKick = 1;
  }

  setWallTilt(target: number) {
    this.wallTiltTarget = target;
  }

  /**
   * Advances every camera effect and writes the final transform into the
   * underlying THREE camera. Called once per render frame (not per fixed
   * physics step) so visuals stay smooth regardless of physics rate.
   */
  update(
    dt: number,
    headPosition: THREE.Vector3,
    horizontalSpeed: number,
    maxSpeed: number,
    grounded: boolean,
    strafeInput: number,
    settings: Settings
  ) {
    const motionScale = settings.reduceCameraMotion ? 0.35 : 1.0;

    // --- Head bob ---
    if (grounded && horizontalSpeed > 0.5) {
      const bobSpeed = 6 + (horizontalSpeed / Math.max(maxSpeed, 1)) * 6;
      this.bobTime += dt * bobSpeed;
      this.bobAmount = Math.min(1, horizontalSpeed / Math.max(maxSpeed, 1));
    } else {
      this.bobTime += dt * 2;
      this.bobAmount *= 0.9;
    }
    const bobY = Math.sin(this.bobTime) * 0.045 * this.bobAmount * motionScale;
    const bobX = Math.cos(this.bobTime * 0.5) * 0.02 * this.bobAmount * motionScale;

    // --- Eye height (stand/slide) smoothing ---
    this.eyeHeightCurrent += (this.eyeHeightTarget - this.eyeHeightCurrent) * Math.min(1, dt * 10);

    // --- Speed FOV ---
    const speedRatio = Math.min(1, horizontalSpeed / Math.max(maxSpeed, 1));
    this.targetFov = this.baseFov + speedRatio * 14;
    this.camera.fov += (this.targetFov - this.camera.fov) * Math.min(1, dt * 6);
    this.camera.updateProjectionMatrix();

    // --- Strafe roll ---
    this.rollTarget = -strafeInput * 0.035 * motionScale;
    this.rollCurrent += (this.rollTarget - this.rollCurrent) * Math.min(1, dt * 8);

    // --- Wall tilt ---
    this.wallTiltCurrent += (this.wallTiltTarget - this.wallTiltCurrent) * Math.min(1, dt * 10);

    // --- Transient dips/kicks decay ---
    this.landDip *= Math.max(0, 1 - dt * 8);
    this.vaultKick *= Math.max(0, 1 - dt * 6);

    const landOffsetY = -this.landDip * 0.25 * motionScale;
    const vaultOffsetY = Math.sin(Math.min(1, 1 - this.vaultKick) * Math.PI) * 0.0; // reserved
    const vaultPitchKick = this.vaultKick * 0.08 * motionScale;

    this.camera.position.set(
      headPosition.x + bobX,
      headPosition.y + this.eyeHeightCurrent + bobY + landOffsetY + vaultOffsetY,
      headPosition.z
    );

    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch - vaultPitchKick;
    this.camera.rotation.z = this.rollCurrent + this.wallTiltCurrent;
  }

  getForward(): THREE.Vector3 {
    const f = new THREE.Vector3(0, 0, -1);
    f.applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
    return f;
  }

  getRight(): THREE.Vector3 {
    const r = new THREE.Vector3(1, 0, 0);
    r.applyEuler(new THREE.Euler(0, this.yaw, 0, 'YXZ'));
    return r;
  }
}
