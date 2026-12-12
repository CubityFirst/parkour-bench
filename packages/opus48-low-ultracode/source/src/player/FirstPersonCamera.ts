import * as THREE from 'three';

export interface CamFrame {
  eye: THREE.Vector3; // world position of the eye
  speed: number; // horizontal speed
  maxSpeed: number;
  grounded: boolean;
  moving: boolean;
  strafe: number; // -1 left .. +1 right (for roll)
  wallSide: number; // -1 left wall, +1 right wall, 0 none (for tilt)
  reducedMotion: boolean;
  dt: number;
  landImpulse: number; // >0 on landing frame
}

/**
 * First-person camera: smooth look plus procedural movement feedback
 * (head-bob, FOV kick, strafe roll, wall-run tilt, landing dip).
 */
export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;
  private roll = 0;
  private bobTime = 0;
  private bobOffset = 0;
  private landDip = 0;
  private fov = 75;
  private baseFov = 75;
  private readonly maxPitch = Math.PI / 2 - 0.05;

  constructor(public camera: THREE.PerspectiveCamera) {
    this.baseFov = camera.fov;
    this.fov = camera.fov;
  }

  setYawPitch(yaw: number, pitch: number) {
    this.yaw = yaw;
    this.pitch = pitch;
  }

  look(dx: number, dy: number, sensitivity: number) {
    const s = 0.0022 * sensitivity;
    this.yaw -= dx * s;
    this.pitch -= dy * s;
    this.pitch = Math.max(-this.maxPitch, Math.min(this.maxPitch, this.pitch));
  }

  /** Horizontal forward direction (ignores pitch) for movement. */
  getForward(out: THREE.Vector3): THREE.Vector3 {
    out.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)).multiplyScalar(-1);
    return out.normalize();
  }
  getRight(out: THREE.Vector3): THREE.Vector3 {
    out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    return out.normalize();
  }

  triggerLand(strength: number) {
    this.landDip = Math.min(0.35, this.landDip + strength);
  }

  update(f: CamFrame) {
    const dt = f.dt;
    const reduce = f.reducedMotion;

    // --- FOV follows speed ---
    const speedFrac = Math.min(1, f.speed / f.maxSpeed);
    const targetFov = this.baseFov + (reduce ? 6 : 13) * speedFrac;
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 8);
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();

    // --- Head bob ---
    let bobAmt = 0;
    if (!reduce && f.grounded && f.moving) {
      const freq = 8 + speedFrac * 5;
      this.bobTime += dt * freq;
      bobAmt = (0.035 + speedFrac * 0.045) * Math.sin(this.bobTime * 2);
    } else {
      this.bobTime += dt * 2;
    }
    this.bobOffset += (bobAmt - this.bobOffset) * Math.min(1, dt * 12);

    // --- Landing dip decays ---
    this.landDip += (0 - this.landDip) * Math.min(1, dt * 7);

    // --- Roll: strafe lean + wall-run tilt ---
    let targetRoll = 0;
    if (!reduce) {
      targetRoll += -f.strafe * 0.035;
      targetRoll += f.wallSide * 0.26; // tilt toward the wall
    }
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 8);

    // --- Compose transform ---
    const eye = f.eye.clone();
    eye.y += this.bobOffset - this.landDip;
    this.camera.position.copy(eye);

    const q = new THREE.Quaternion();
    const e = new THREE.Euler(this.pitch, this.yaw, this.roll, 'YXZ');
    q.setFromEuler(e);
    this.camera.quaternion.copy(q);
  }
}
