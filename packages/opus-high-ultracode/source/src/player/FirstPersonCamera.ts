/**
 * FirstPersonCamera – turns the simulated player into a camera transform,
 * layering readable but restrained feedback on top:
 *
 *  - smoothed eye height (slide / crouch / vault / mantle transitions)
 *  - head bob driven by the stride phase (distance based, so it matches footsteps)
 *  - speed-dependent FOV
 *  - strafe roll, wall-run tilt, landing dip (spring), jump kick, vault/mantle pitch nods
 *
 * Everything is scaled by `motionScale` ("reduced camera motion" setting).
 */
import * as THREE from 'three';
import { MOVE, PlayerController } from './PlayerController';

/** Critically damped spring for one scalar. */
class Spring {
  value = 0;
  velocity = 0;
  constructor(private stiffness: number, private damping: number) {}
  update(target: number, dt: number): number {
    // Fixed sub-steps keep the integration stable at any frame rate (even ~10 fps).
    let remaining = Math.min(dt, 0.25);
    while (remaining > 1e-6) {
      const h = Math.min(remaining, 1 / 120);
      const a = (target - this.value) * this.stiffness - this.velocity * this.damping;
      this.velocity += a * h;
      this.value += this.velocity * h;
      remaining -= h;
    }
    return this.value;
  }
  kick(v: number): void {
    this.velocity += v;
  }
  reset(): void {
    this.value = 0;
    this.velocity = 0;
  }
}

function damp(current: number, target: number, lambda: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-lambda * dt));
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  baseFov = 80;
  motionScale = 1;
  sensitivity = 1;

  private eyeHeight = 1.64;
  private fov = 80;
  private roll = 0;
  private bobAmount = 0;
  private landSpring = new Spring(140, 16);
  private pitchSpring = new Spring(120, 15);
  private lastState = '';
  private actionPitch = 0;
  private time = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(80, aspect, 0.05, 3000);
    this.camera.rotation.order = 'YXZ';
  }

  /** Applies raw mouse movement to the controller's yaw/pitch. */
  applyLook(player: PlayerController, dx: number, dy: number): void {
    const k = 0.0022 * this.sensitivity;
    player.yaw -= dx * k;
    player.pitch -= dy * k;
    const lim = Math.PI / 2 - 0.02;
    player.pitch = Math.max(-lim, Math.min(lim, player.pitch));
    // keep yaw bounded for numeric hygiene
    if (player.yaw > Math.PI) player.yaw -= Math.PI * 2;
    else if (player.yaw < -Math.PI) player.yaw += Math.PI * 2;
  }

  /** Instantly snap smoothing state (after respawn / teleport). */
  snap(player: PlayerController): void {
    this.eyeHeight = player.eyeHeightTarget;
    this.landSpring.reset();
    this.pitchSpring.reset();
    this.roll = 0;
    this.bobAmount = 0;
    this.actionPitch = 0;
    this.fov = this.baseFov;
  }

  /** Called from Game when a landing happens, impact 0..1. */
  onLand(impact: number): void {
    this.landSpring.kick(-(0.6 + impact * 3.2) * this.motionScale);
    this.pitchSpring.kick(-(0.15 + impact * 0.9) * this.motionScale);
  }

  onJump(): void {
    this.landSpring.kick(0.35 * this.motionScale);
    this.pitchSpring.kick(0.12 * this.motionScale);
  }

  /**
   * Updates the camera every rendered frame.
   * @param px/py/pz interpolated feet position
   */
  update(dt: number, player: PlayerController, px: number, py: number, pz: number, strafe: number): void {
    const m = this.motionScale;
    this.time += dt;
    const state = player.state;
    const speed = player.speed;
    const speed01 = Math.min(1.3, speed / MOVE.sprintSpeed);

    // ---- Eye height (fast when going down into a slide, a bit softer standing up)
    const targetEye = player.eyeHeightTarget;
    const lambda = targetEye < this.eyeHeight ? 16 : 10;
    this.eyeHeight = damp(this.eyeHeight, targetEye, lambda, dt);

    // ---- Head bob (only on the ground, scaled by speed)
    const bobTarget = state === 'ground' && !player.crouched ? Math.min(1, speed / MOVE.walkSpeed) : state === 'wallrun' ? 0.6 : 0;
    this.bobAmount = damp(this.bobAmount, bobTarget, 8, dt);
    const ph = player.stridePhase;
    const sprintK = 0.6 + 0.4 * Math.min(1, speed01);
    const bobY = Math.abs(Math.sin(ph)) * 0.05 * this.bobAmount * sprintK * m - 0.025 * this.bobAmount * m;
    const bobX = Math.cos(ph) * 0.03 * this.bobAmount * sprintK * m;
    const bobRoll = Math.cos(ph) * 0.006 * this.bobAmount * m;

    // ---- Roll: strafe lean + wall-run tilt toward the wall + slide lean
    let rollTarget = -strafe * 0.022 * Math.min(1, speed01 + 0.3);
    if (state === 'wallrun') rollTarget = -player.wallSide * 0.13;
    if (state === 'slide') rollTarget += 0.03;
    this.roll = damp(this.roll, rollTarget * m, state === 'wallrun' ? 6 : 8, dt);

    // ---- Action pitch: vault nods down onto the obstacle, mantle looks up then down
    let actionPitchTarget = 0;
    if (state === 'vault') {
      const t = player.actionT;
      actionPitchTarget = -Math.sin(t * Math.PI) * 0.16;
    } else if (state === 'mantle') {
      const t = player.actionT;
      actionPitchTarget = t < 0.55 ? Math.sin((t / 0.55) * Math.PI) * 0.1 : -Math.sin(((t - 0.55) / 0.45) * Math.PI) * 0.12;
    }
    this.actionPitch = damp(this.actionPitch, actionPitchTarget * m, 14, dt);

    // ---- Springs
    const land = this.landSpring.update(0, dt);
    const pitchKick = this.pitchSpring.update(0, dt);

    // ---- FOV: widen with speed (sprint, slide, wall run)
    let fovTarget = this.baseFov + Math.max(0, speed01 - 0.55) * 18 * m;
    if (state === 'slide') fovTarget += 3 * m;
    if (state === 'wallrun') fovTarget += 2 * m;
    this.fov = damp(this.fov, fovTarget, 4, dt);

    // ---- Compose
    const cam = this.camera;
    const yaw = player.yaw;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    cam.position.set(
      px + rightX * bobX,
      py + this.eyeHeight + bobY + land * 0.08,
      pz + rightZ * bobX,
    );
    cam.rotation.set(player.pitch + pitchKick * 0.08 + this.actionPitch, yaw, this.roll + bobRoll);
    if (Math.abs(cam.fov - this.fov) > 0.01) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    this.lastState = state;
  }

  /** Current state name of the last update (debug). */
  get debugState(): string {
    return this.lastState;
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }
}
