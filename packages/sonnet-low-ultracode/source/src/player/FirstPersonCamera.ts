/**
 * FirstPersonCamera - mouse look plus every bit of "feel": head bob, speed FOV, strafe roll, wall-run
 * tilt, landing impact spring, slide height, vault / mantle dips. All procedural effects are scaled
 * by `motionScale` so the "reduce camera motion" option can tone them down.
 */
import * as THREE from 'three';

export interface CameraFrame {
  x: number; y: number; z: number; // interpolated feet position
  eyeHeight: number;
  speed: number;
  lateralSpeed: number; // velocity component along the camera's right vector
  onGround: boolean;
  mode: 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';
  wallSide: number;
  actionProgress: number;
  stepOffset: number; // smoothing for step-ups
}

const BASE_FOV = 74;

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  motionScale = 1;

  // outputs for the view model
  roll = 0;
  bobPhase = 0;
  bobAmount = 0;
  effectivePitch = 0;

  private yawTarget = 0;
  private pitchTarget = 0;
  private fov = BASE_FOV;
  private eye = 1.62;
  private landOffset = 0;
  private landVel = 0;
  private bobX = 0;
  private bobY = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.08, 2500);
    this.camera.rotation.order = 'YXZ';
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  setLook(yaw: number, pitch: number): void {
    this.yaw = this.yawTarget = yaw;
    this.pitch = this.pitchTarget = pitch;
  }

  addLook(dx: number, dy: number): void {
    const s = 0.0022 * this.sensitivity;
    this.yawTarget -= dx * s;
    this.pitchTarget = Math.max(-1.52, Math.min(1.52, this.pitchTarget - dy * s));
  }

  /** Landing / take-off impulse in metres/second of camera dip (+ = up). */
  kick(v: number): void {
    this.landVel += v * (0.4 + 0.6 * this.motionScale);
  }

  reset(): void {
    this.landOffset = 0; this.landVel = 0; this.roll = 0; this.bobAmount = 0;
  }

  update(dt: number, f: CameraFrame): void {
    const m = this.motionScale;
    // ---- look smoothing (very short time constant: smooth but not laggy)
    const k = 1 - Math.exp(-dt / 0.014);
    this.yaw += (this.yawTarget - this.yaw) * k;
    this.pitch += (this.pitchTarget - this.pitch) * k;

    // ---- eye height easing (slide transition)
    const eyeK = 1 - Math.exp(-dt * 14);
    this.eye += (f.eyeHeight - this.eye) * eyeK;

    // ---- head bob (ground running only, subtle)
    const running = f.onGround && f.mode === 'ground' && f.speed > 1;
    const bobTarget = running ? Math.min(1, f.speed / 10) : 0;
    this.bobAmount += (bobTarget - this.bobAmount) * (1 - Math.exp(-dt * 8));
    if (running) this.bobPhase += f.speed * dt * 1.05;
    const amp = 0.028 * m * this.bobAmount;
    this.bobY = Math.sin(this.bobPhase * 2) * amp;
    this.bobX = Math.cos(this.bobPhase) * amp * 0.7;

    // ---- landing spring
    this.landVel += (-170 * this.landOffset - 15 * this.landVel) * dt;
    this.landOffset += this.landVel * dt;
    this.landOffset = Math.max(-0.35, Math.min(0.2, this.landOffset));

    // ---- FOV
    const speedFactor = Math.max(0, Math.min(1, (f.speed - 6) / 6));
    let fovTarget = BASE_FOV + speedFactor * 12 * m;
    if (f.mode === 'slide') fovTarget += 3 * m;
    this.fov += (fovTarget - this.fov) * (1 - Math.exp(-dt * 5));
    this.camera.fov = this.fov;
    this.camera.updateProjectionMatrix();

    // ---- roll: strafe lean + wall tilt (positive = lean right)
    let rollTarget = (f.lateralSpeed / 10) * 0.05 * m;
    let pitchAdd = 0;
    let yAdd = 0;
    if (f.mode === 'wallrun') rollTarget = f.wallSide * 0.17 * (0.35 + 0.65 * m);
    if (f.mode === 'vault') {
      const s = Math.sin(Math.PI * f.actionProgress);
      pitchAdd -= 0.13 * s * m;
      yAdd += 0.05 * s * m;
      rollTarget += 0.03 * s * m;
    } else if (f.mode === 'mantle') {
      const s = Math.sin(Math.PI * f.actionProgress);
      pitchAdd -= 0.16 * s * m;
      yAdd -= 0.04 * s * m;
    } else if (f.mode === 'slide') {
      pitchAdd += 0.04 * m;
    }
    this.roll += (rollTarget - this.roll) * (1 - Math.exp(-dt * (f.mode === 'wallrun' ? 9 : 7)));

    this.effectivePitch = this.pitch + pitchAdd + this.landOffset * 0.8;
    const cam = this.camera;
    // camera local right vector in world space (yaw only) for the sideways bob
    const rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    cam.position.set(
      f.x + rx * this.bobX,
      f.y + this.eye + this.bobY + this.landOffset * 0.9 + yAdd + f.stepOffset,
      f.z + rz * this.bobX,
    );
    cam.rotation.set(this.effectivePitch, this.yaw, -this.roll);
  }
}
