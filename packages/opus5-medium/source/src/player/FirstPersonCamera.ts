import * as THREE from 'three';

const PITCH_LIMIT = Math.PI / 2 - 0.02;
const MOUSE_SCALE = 0.0022;

export interface CameraFeedback {
  /** Smoothed eye height above the feet. */
  eyeTarget: number;
  /** -1 wall on the left, +1 wall on the right, 0 none. */
  wallSide: number;
  strafe: number;
  speed: number;
  grounded: boolean;
  sprinting: boolean;
  sliding: boolean;
}

/**
 * Owns yaw/pitch and every procedural camera effect: head bob, landing dip,
 * strafe roll, wall-run tilt, speed FOV and the vault flourish.
 * All of it scales with `motion` so the player can dial it down to zero.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;

  /** 0 = no procedural motion, 1 = full. */
  motion = 1;
  baseFov = 78;

  private eye = 1.62;
  private bobPhase = 0;
  private bobAmount = 0;
  private landDip = 0;
  private landDipVel = 0;
  private roll = 0;
  private vaultTime = 0;
  private vaultDuration = 0.34;
  private shake = 0;
  private fov = 78;

  private readonly forward = new THREE.Vector3();
  private readonly right = new THREE.Vector3();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.06, 2600);
    this.camera.rotation.order = 'YXZ';
  }

  look(dx: number, dy: number) {
    this.yaw -= dx * MOUSE_SCALE;
    this.pitch -= dy * MOUSE_SCALE;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -PITCH_LIMIT, PITCH_LIMIT);
    if (this.yaw > Math.PI) this.yaw -= Math.PI * 2;
    else if (this.yaw < -Math.PI) this.yaw += Math.PI * 2;
  }

  reset(yaw: number) {
    this.yaw = yaw;
    this.pitch = 0;
    this.landDip = 0;
    this.landDipVel = 0;
    this.roll = 0;
    this.bobAmount = 0;
    this.vaultTime = 0;
    this.shake = 0;
  }

  /** Horizontal forward vector (XZ plane, normalised). */
  getForward(target = this.forward): THREE.Vector3 {
    return target.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }
  getRight(target = this.right): THREE.Vector3 {
    return target.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  /** Called when the player lands; `impact` is the (negative) vertical speed. */
  onLand(impact: number) {
    const strength = THREE.MathUtils.clamp(-impact / 16, 0, 1.3);
    this.landDipVel -= strength * 5.2;
    this.shake = Math.max(this.shake, strength * 0.35);
  }

  onVault() { this.vaultTime = this.vaultDuration; }

  update(dt: number, fb: CameraFeedback, playerPos: THREE.Vector3) {
    const m = this.motion;

    // --- eye height (stand / slide transition) ---
    this.eye = THREE.MathUtils.damp(this.eye, fb.eyeTarget, 14, dt);

    // --- head bob ---
    const moving = fb.grounded && fb.speed > 0.6 && !fb.sliding;
    const targetBob = moving ? THREE.MathUtils.clamp(fb.speed / 11, 0, 1.15) : 0;
    this.bobAmount = THREE.MathUtils.damp(this.bobAmount, targetBob, 8, dt);
    if (moving) this.bobPhase += dt * (5.4 + fb.speed * 0.52);
    const bobY = Math.sin(this.bobPhase * 2) * 0.035 * this.bobAmount * m;
    const bobX = Math.sin(this.bobPhase) * 0.028 * this.bobAmount * m;
    const bobRoll = Math.sin(this.bobPhase) * 0.009 * this.bobAmount * m;

    // --- landing dip (critically damped spring) ---
    this.landDipVel += (-this.landDip * 120 - this.landDipVel * 13) * dt;
    this.landDip += this.landDipVel * dt;
    this.landDip = THREE.MathUtils.clamp(this.landDip, -0.42, 0.12);

    // --- vault flourish ---
    let vaultY = 0, vaultPitch = 0;
    if (this.vaultTime > 0) {
      this.vaultTime = Math.max(0, this.vaultTime - dt);
      const t = 1 - this.vaultTime / this.vaultDuration;
      vaultY = -Math.sin(t * Math.PI) * 0.16;
      vaultPitch = Math.sin(t * Math.PI) * 0.12;
    }

    // --- roll: strafing + wall running ---
    const targetRoll = (-fb.strafe * 0.028 + fb.wallSide * 0.26) * (fb.sliding ? 0.5 : 1);
    this.roll = THREE.MathUtils.damp(this.roll, targetRoll, 7, dt);

    // --- impact shake ---
    this.shake = THREE.MathUtils.damp(this.shake, 0, 9, dt);
    const shakeX = (Math.random() - 0.5) * this.shake * 0.05 * m;
    const shakeY = (Math.random() - 0.5) * this.shake * 0.05 * m;

    // --- speed FOV ---
    const over = THREE.MathUtils.clamp((fb.speed - 6.5) / 7.5, 0, 1.25);
    const targetFov = this.baseFov + over * 12 + (fb.sliding ? 4 : 0);
    this.fov = THREE.MathUtils.damp(this.fov, targetFov, 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // --- assemble ---
    this.euler.set(this.pitch + vaultPitch * m, this.yaw, this.roll * m + bobRoll);
    this.camera.quaternion.setFromEuler(this.euler);

    const rightV = this.getRight();
    this.camera.position.set(
      playerPos.x + rightV.x * (bobX + shakeX),
      playerPos.y + this.eye + bobY + this.landDip * m + vaultY * m + shakeY,
      playerPos.z + rightV.z * (bobX + shakeX),
    );
  }

  setAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
