import * as THREE from "three";
import { CFG } from "../config";

export interface CameraState {
  pos: THREE.Vector3; // player feet
  eyeHeight: number;
  speed: number; // horizontal speed
  grounded: boolean;
  moving: boolean;
  strafe: number; // -1..1 strafe input for roll
  wallRunSide: number; // -1 left, +1 right, 0 none
  sprinting: boolean;
  dt: number;
}

/**
 * Owns the look angles and all the first-person "feel" effects: head bob,
 * speed-based FOV, strafe/wall-run roll, landing dip and smooth eye height.
 * Everything is kept subtle and can be damped via `reduceMotion`.
 */
export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  sensitivity = CFG.mouseSensitivity;
  reduceMotion = false;

  private bobPhase = 0;
  private curRoll = 0;
  private curFov = CFG.fovBase;
  private curEye = CFG.eyeStand;
  private landDip = 0; // transient downward offset on landing
  private bobOffset = new THREE.Vector3();

  readonly forward = new THREE.Vector3(0, 0, -1);
  readonly right = new THREE.Vector3(1, 0, 0);

  constructor(private camera: THREE.PerspectiveCamera) {
    this.curFov = CFG.fovBase;
    this.curEye = CFG.eyeStand;
  }

  addLook(dx: number, dy: number) {
    this.yaw -= dx * this.sensitivity;
    this.pitch -= dy * this.sensitivity;
    const lim = Math.PI / 2 - 0.02;
    this.pitch = Math.max(-lim, Math.min(lim, this.pitch));
  }

  /** Impulse the landing dip (0..1 strength). */
  land(strength: number) {
    this.landDip = Math.min(0.32, this.landDip + strength);
  }

  /** Flat forward/right basis from the current yaw. */
  updateBasis() {
    const s = Math.sin(this.yaw);
    const c = Math.cos(this.yaw);
    this.forward.set(-s, 0, -c);
    this.right.set(c, 0, -s);
  }

  update(st: CameraState) {
    this.updateBasis();
    const motion = this.reduceMotion ? 0.25 : 1;

    // --- Eye height (smooth crouch/slide transition) ---
    this.curEye = THREE.MathUtils.damp(this.curEye, st.eyeHeight, 14, st.dt);

    // --- Head bob ---
    this.bobOffset.set(0, 0, 0);
    if (st.grounded && st.moving) {
      const freq = CFG.bobFreq * (0.6 + st.speed / CFG.sprintSpeed);
      this.bobPhase += freq * st.dt;
      const amp = CFG.bobAmp * (0.5 + st.speed / CFG.sprintSpeed) * motion;
      this.bobOffset.y = Math.sin(this.bobPhase * 2) * amp;
      this.bobOffset.x = Math.cos(this.bobPhase) * amp * 0.6;
    } else {
      this.bobPhase = 0;
    }

    // --- Landing dip recovery ---
    this.landDip = THREE.MathUtils.damp(this.landDip, 0, 9, st.dt);

    // --- FOV from speed ---
    const spd01 = THREE.MathUtils.clamp(
      (st.speed - CFG.walkSpeed) / (CFG.sprintSpeed - CFG.walkSpeed),
      0,
      1
    );
    const targetFov = CFG.fovBase + spd01 * CFG.fovSprintAdd;
    this.curFov = THREE.MathUtils.damp(this.curFov, targetFov, 6, st.dt);
    if (Math.abs(this.camera.fov - this.curFov) > 0.01) {
      this.camera.fov = this.curFov;
      this.camera.updateProjectionMatrix();
    }

    // --- Roll from strafing / wall running ---
    let targetRoll = -st.strafe * CFG.strafeRoll * motion;
    if (st.wallRunSide !== 0) {
      targetRoll = st.wallRunSide * CFG.wallRunRoll;
    }
    this.curRoll = THREE.MathUtils.damp(this.curRoll, targetRoll, 10, st.dt);

    // --- Compose transform ---
    const bobX = this.bobOffset.x * this.right.x;
    const bobZ = this.bobOffset.x * this.right.z;
    this.camera.position.set(
      st.pos.x + bobX,
      st.pos.y + this.curEye + this.bobOffset.y - this.landDip,
      st.pos.z + bobZ
    );
    this.camera.rotation.set(this.pitch, this.yaw, this.curRoll, "YXZ");
  }
}
