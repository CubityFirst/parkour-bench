import * as THREE from 'three';
import { CAMERA, WALLRUN } from '../config';

const DEG = Math.PI / 180;

export interface CameraFrameState {
  /** Feet position of the player. */
  feet: THREE.Vector3;
  /** Current eye height above the feet (animates while sliding). */
  eyeHeight: number;
  /** Horizontal speed (m/s). */
  speed: number;
  grounded: boolean;
  moving: boolean;
  sprinting: boolean;
  sliding: boolean;
  /** Strafe input, -1 (left) .. +1 (right). Drives camera roll. */
  strafe: number;
  /** Wall-run side: -1 wall on left, +1 wall on right, 0 none. */
  wallSide: number;
  /** Extra FOV bump (e.g. during wall-run) added on top of speed FOV. */
  fovBonus: number;
}

/**
 * Owns the camera orientation and all first-person "feel" effects: smooth
 * mouse look, speed-based FOV, head-bob, strafe/wall-run roll and landing dip.
 * Everything scales with the reduce-motion setting.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  yaw: number;
  pitch = 0;

  private sensitivity = CAMERA.MOUSE_SENS_DEFAULT;
  private motionScale = 1; // 1 = full effects, lowered by reduce-motion

  private fovCurrent = CAMERA.FOV_BASE;
  private bobPhase = 0;
  private bobAmp = 0; // eased amplitude
  private roll = 0;
  private landDip = 0; // current downward camera offset from landing

  private readonly _q = new THREE.Quaternion();
  private readonly _qYaw = new THREE.Quaternion();
  private readonly _qPitch = new THREE.Quaternion();
  private readonly _qRoll = new THREE.Quaternion();
  private readonly _right = new THREE.Vector3();
  private readonly _axisX = new THREE.Vector3(1, 0, 0);
  private readonly _axisY = new THREE.Vector3(0, 1, 0);
  private readonly _axisZ = new THREE.Vector3(0, 0, 1);

  constructor(aspect: number, initialYaw: number) {
    this.camera = new THREE.PerspectiveCamera(CAMERA.FOV_BASE, aspect, 0.05, 1500);
    this.yaw = initialYaw;
  }

  setSensitivity(v: number): void {
    this.sensitivity = THREE.MathUtils.clamp(v, CAMERA.MOUSE_SENS_MIN, CAMERA.MOUSE_SENS_MAX);
  }

  /** 1 = full motion, 0 = minimal. */
  setMotionScale(v: number): void {
    this.motionScale = THREE.MathUtils.clamp(v, 0, 1);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Feed raw mouse movement (pixels). */
  addMouse(dx: number, dy: number): void {
    this.yaw -= dx * this.sensitivity;
    this.pitch -= dy * this.sensitivity;
    const clamp = CAMERA.PITCH_CLAMP_DEG * DEG;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -clamp, clamp);
    // Keep yaw bounded for numerical tidiness.
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  /** Trigger the landing dip given a vertical impact speed (m/s). */
  applyLanding(impactSpeed: number): void {
    const t = THREE.MathUtils.clamp(impactSpeed / CAMERA.LAND_DIP_SPEED_REF, 0, 1);
    const dip = t * CAMERA.LAND_DIP_MAX * this.motionScale;
    this.landDip = Math.max(this.landDip, dip);
  }

  /** Horizontal forward vector derived from yaw only (for movement basis). */
  getForwardXZ(out: THREE.Vector3): THREE.Vector3 {
    return out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  getRightXZ(out: THREE.Vector3): THREE.Vector3 {
    return out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  resetEffects(): void {
    this.bobPhase = 0;
    this.bobAmp = 0;
    this.roll = 0;
    this.landDip = 0;
    this.fovCurrent = CAMERA.FOV_BASE;
  }

  update(dt: number, s: CameraFrameState): void {
    // --- FOV from speed -------------------------------------------------
    const speedT = THREE.MathUtils.clamp(
      (s.speed - CAMERA.FOV_SPEED_REF * 0.45) /
        (CAMERA.FOV_SPEED_REF * 0.9),
      0,
      1,
    );
    let fovTarget =
      CAMERA.FOV_BASE + (CAMERA.FOV_MAX - CAMERA.FOV_BASE) * speedT * this.motionScale;
    if (s.sliding) fovTarget += CAMERA.FOV_SLIDE_BONUS * this.motionScale;
    fovTarget += s.fovBonus * this.motionScale;
    this.fovCurrent = THREE.MathUtils.damp(this.fovCurrent, fovTarget, CAMERA.FOV_LERP, dt);
    if (Math.abs(this.camera.fov - this.fovCurrent) > 0.02) {
      this.camera.fov = this.fovCurrent;
      this.camera.updateProjectionMatrix();
    }

    // --- Head bob -------------------------------------------------------
    const wantBob = s.grounded && s.moving && !s.sliding;
    const targetAmp = wantBob
      ? (s.sprinting ? CAMERA.BOB_AMP_SPRINT : CAMERA.BOB_AMP_WALK) * this.motionScale
      : 0;
    this.bobAmp = THREE.MathUtils.damp(this.bobAmp, targetAmp, 9, dt);
    if (wantBob) {
      // advance phase with distance travelled this frame
      this.bobPhase += s.speed * dt * CAMERA.BOB_FREQ * Math.PI * 2;
    }
    const bobY = Math.sin(this.bobPhase * 2) * this.bobAmp;
    const bobX = Math.cos(this.bobPhase) * this.bobAmp * (CAMERA.BOB_SIDE_AMP / CAMERA.BOB_AMP_SPRINT);

    // --- Roll (strafe + wall-run) --------------------------------------
    let rollTarget = -s.strafe * CAMERA.ROLL_STRAFE_DEG * DEG * this.motionScale;
    if (s.wallSide !== 0) {
      rollTarget += s.wallSide * WALLRUN.CAMERA_ROLL_DEG * DEG * this.motionScale;
    }
    this.roll = THREE.MathUtils.damp(this.roll, rollTarget, CAMERA.ROLL_LERP, dt);

    // --- Landing dip ----------------------------------------------------
    this.landDip = THREE.MathUtils.damp(this.landDip, 0, CAMERA.LAND_RECOVER, dt);

    // --- Compose orientation -------------------------------------------
    this._qYaw.setFromAxisAngle(this._axisY, this.yaw);
    this._qPitch.setFromAxisAngle(this._axisX, this.pitch);
    this._qRoll.setFromAxisAngle(this._axisZ, this.roll);
    this._q.copy(this._qYaw).multiply(this._qPitch).multiply(this._qRoll);
    this.camera.quaternion.copy(this._q);

    // --- Compose position ----------------------------------------------
    this._right.copy(this._axisX).applyQuaternion(this._qYaw);
    this.camera.position.copy(s.feet);
    this.camera.position.y += s.eyeHeight + bobY - this.landDip;
    this.camera.position.addScaledVector(this._right, bobX);
  }
}
