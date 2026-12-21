import * as THREE from 'three';
import type { PlayerState } from './PlayerState';
import { TUNING } from './Tuning';

/** Damped spring used for landing and vault kicks. */
class Spring {
  value = 0;
  velocity = 0;
  constructor(private readonly stiffness: number, private readonly damping: number) {}
  update(dt: number): void {
    this.velocity += (-this.stiffness * this.value - this.damping * this.velocity) * dt;
    this.value += this.velocity * dt;
  }
}

/** Places the camera at the runner's eyes and layers on subtle, scalable motion. */
export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(74, 1, 0.05, 2600);
  yaw = 0;
  pitch = 0;
  baseFov = 74;
  /** 1 for full camera motion, lower to calm it. */
  motion = 1;

  private eye: number = TUNING.standEye;
  private roll = 0;
  private strafeLean = 0;
  private fovKick = 0;
  private bobAmount = 0;
  private stepOffset = 0;
  private lastFeetY = 0;
  private readonly dip = new Spring(170, 19);
  private readonly nod = new Spring(150, 17);
  private readonly sway = new Spring(110, 15);

  constructor() {
    this.camera.rotation.order = 'YXZ';
  }

  look(dx: number, dy: number, sensitivity: number): void {
    const scale = 0.0022 * sensitivity;
    this.yaw -= dx * scale;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * scale, -1.5, 1.5);
  }

  reset(p: PlayerState, yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.eye = TUNING.standEye;
    this.roll = this.strafeLean = this.fovKick = this.bobAmount = this.stepOffset = 0;
    this.lastFeetY = p.y;
    for (const s of [this.dip, this.nod, this.sway]) s.value = s.velocity = 0;
  }

  // Impulses fired by gameplay events.
  onJump(): void {
    this.dip.velocity -= 0.55;
    this.nod.velocity += 0.16;
  }
  onLand(impact: number): void {
    const k = Math.min(1, impact / 18);
    this.dip.velocity -= 0.7 + 3.4 * k;
    this.nod.velocity -= 0.2 + 1.1 * k;
  }
  onVault(): void {
    this.nod.velocity -= 1.5;
    this.sway.velocity += 1.5;
  }
  onMantle(): void {
    this.nod.velocity -= 1.1;
    this.sway.velocity -= 0.6;
  }

  update(p: PlayerState, strafe: number, alpha: number, dt: number): void {
    const x = p.prevX + (p.x - p.prevX) * alpha;
    const y = p.prevY + (p.y - p.prevY) * alpha;
    const z = p.prevZ + (p.z - p.prevZ) * alpha;
    const speed = p.speed;
    const k = (rate: number) => 1 - Math.exp(-rate * dt);

    // Absorb sudden step-ups so kerbs glide by instead of jolting the view.
    const rise = y - this.lastFeetY;
    if (p.grounded && Math.abs(rise) > 0.06 + speed * dt * 0.35) this.stepOffset -= rise;
    this.lastFeetY = y;
    this.stepOffset *= 1 - k(14);

    let eye: number = p.crouched || p.mode === 'slide' ? TUNING.slideEye : TUNING.standEye;
    if (p.mode === 'scripted') eye = p.script?.kind === 'vault' ? 1.02 : 1.3;
    if (p.mode === 'cable') eye = 1.56;
    this.eye += (eye - this.eye) * k(p.mode === 'scripted' ? 11 : 13);

    for (const s of [this.dip, this.nod, this.sway]) {
      s.update(Math.min(dt, 1 / 30) / 2);
      s.update(Math.min(dt, 1 / 30) / 2);
    }

    // Head bob follows the footstep cycle, so it always agrees with the sound.
    const striding = p.mode === 'ground' || p.mode === 'wallrun';
    const bobTarget = striding ? Math.min(1, speed / TUNING.sprintSpeed) : 0;
    this.bobAmount += (bobTarget - this.bobAmount) * k(9);
    const phase = stridePhase(p);
    const bobY = -Math.abs(Math.cos(phase)) * 0.045 * this.bobAmount;
    const bobX = Math.sin(phase) * 0.022 * this.bobAmount;

    // Lean: into strafes, and away from a wall being run along.
    this.strafeLean += ((striding ? strafe : 0) * -0.018 - this.strafeLean) * k(7);
    let roll = 0;
    if (p.mode === 'wallrun') {
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      roll = Math.sign(p.wallNx * rightX + p.wallNz * rightZ) * -0.14;
    } else if (p.mode === 'slide') roll = 0.035;
    this.roll += (roll - this.roll) * k(8);

    const over = THREE.MathUtils.clamp((speed - TUNING.walkSpeed) / 7, 0, 1.4);
    this.fovKick += (over * 11 - this.fovKick) * k(5);

    const m = this.motion;
    const sin = Math.sin(this.yaw);
    const cos = Math.cos(this.yaw);
    this.camera.position.set(
      x + cos * bobX * m,
      y + this.eye + this.stepOffset + (bobY + this.dip.value * 0.62) * m,
      z - sin * bobX * m,
    );
    this.camera.rotation.set(
      this.pitch + this.nod.value * 0.55 * m,
      this.yaw,
      (this.roll + this.strafeLean + this.sway.value * 0.5 + Math.sin(phase) * 0.0035 * this.bobAmount) * m,
    );
    const fov = this.baseFov + this.fovKick * (0.25 + 0.75 * m);
    if (Math.abs(fov - this.camera.fov) > 0.01) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }
  }
}

/** Continuous running phase in radians; advances by pi per footstep. */
export function stridePhase(p: PlayerState): number {
  const stride = p.mode === 'wallrun' ? 2.1 : 1.35 + p.speed * 0.115;
  return (p.foot + Math.min(1, p.strideDistance / stride)) * Math.PI;
}
