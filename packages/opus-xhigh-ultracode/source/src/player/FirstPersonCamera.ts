import * as THREE from 'three';
import type { PlayerPose, Settings } from '../game/types';
import type { PlayerController } from './PlayerController';
import { PHYS } from './PlayerPhysics';

/** Mouse radians per pixel at sensitivity 1. */
const BASE_SENSITIVITY = 0.0021;
const MAX_PITCH = THREE.MathUtils.degToRad(88);

/** A damped spring used for camera impacts (value returns to 0). */
class Spring {
  value = 0;
  velocity = 0;
  constructor(
    private readonly stiffness: number,
    private readonly damping: number,
  ) {}
  impulse(v: number): void {
    this.velocity += v;
  }
  update(dt: number): number {
    // Semi-implicit Euler, sub-stepped for stability at low frame rates.
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.velocity += (-this.stiffness * this.value - this.damping * this.velocity) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }
  reset(): void {
    this.value = 0;
    this.velocity = 0;
  }
}

/**
 * Turns player state into a camera transform with movement feedback:
 * smoothed eye height (crouch / slide), head bob, speed FOV, strafe and wall-run roll,
 * landing impacts, takeoff kick, vault / mantle animation and the landing roll.
 * All effects scale down with the "reduced" camera motion setting.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  private settings: Settings;

  private eyeHeight: number = PHYS.EYE_STAND;
  private stepOffset = 0;
  private bobBlend = 0;
  private fovKick = 0;
  private roll = 0;
  private actionPitch = 0;
  private actionRoll = 0;
  private rollAnim = -1; // landing roll progress (0..1), -1 when inactive

  private readonly dip = new Spring(140, 17);
  private readonly pitchKick = new Spring(110, 14);
  private aspect = 16 / 9;

  constructor(camera: THREE.PerspectiveCamera, settings: Settings) {
    this.camera = camera;
    this.camera.rotation.order = 'YXZ';
    this.settings = settings;
  }

  setSettings(settings: Settings): void {
    this.settings = settings;
  }

  setAspect(aspect: number): void {
    this.aspect = aspect;
    this.camera.aspect = aspect;
  }

  private get motionScale(): number {
    return this.settings.cameraMotion === 'reduced' ? 0.3 : 1;
  }

  /** Applies mouse movement to the controller's look angles (render rate, for minimal latency). */
  applyMouse(dx: number, dy: number, player: PlayerController): void {
    // Raw pointer-lock deltas applied once per rendered frame: smooth and lag-free.
    // (Mouse smoothing filters add latency, which hurts precise parkour aiming.)
    const sens = BASE_SENSITIVITY * this.settings.sensitivity;
    player.yaw -= dx * sens;
    player.pitch -= dy * sens * (this.settings.invertY ? -1 : 1);
    player.pitch = Math.max(-MAX_PITCH, Math.min(MAX_PITCH, player.pitch));
    // Keep yaw bounded to avoid precision loss in very long sessions.
    if (player.yaw > Math.PI * 4 || player.yaw < -Math.PI * 4) player.yaw = Math.atan2(Math.sin(player.yaw), Math.cos(player.yaw));
  }

  // --- Event hooks ----------------------------------------------------------

  onJump(kind: string): void {
    const m = this.motionScale;
    this.dip.impulse(kind === 'wall' ? 0.25 * m : -0.35 * m);
    this.pitchKick.impulse(0.25 * m);
  }

  onLand(impact01: number, kind: 'soft' | 'medium' | 'hard' | 'roll'): void {
    const m = this.settings.cameraMotion === 'reduced' ? 0.45 : 1;
    if (kind === 'roll' && this.settings.cameraMotion === 'full') {
      this.rollAnim = 0;
      this.dip.impulse(-1.2);
      return;
    }
    const strength = kind === 'hard' ? 3.2 : kind === 'medium' ? 1.4 + impact01 * 0.8 : kind === 'roll' ? 1.6 : 0.25 + impact01 * 1.0;
    this.dip.impulse(-strength * m);
    this.pitchKick.impulse(-(kind === 'hard' ? 1.6 : strength * 0.35) * m);
  }

  onStepUp(height: number): void {
    // The body popped up; let the camera catch up smoothly.
    this.stepOffset -= height;
  }

  onRespawn(): void {
    this.dip.reset();
    this.pitchKick.reset();
    this.stepOffset = 0;
    this.rollAnim = -1;
    this.fovKick = 0;
    this.roll = 0;
    this.actionPitch = 0;
    this.actionRoll = 0;
    this.eyeHeight = PHYS.EYE_STAND;
  }

  // --- Per-frame update -------------------------------------------------------

  update(dt: number, player: PlayerController, feet: THREE.Vector3, pose: PlayerPose): void {
    const m = this.motionScale;
    const cam = this.camera;

    // Eye height (crouch / slide transitions), smoothed.
    let targetEye = player.targetEyeHeight;
    if (pose.mode === 'mantle') targetEye = PHYS.EYE_STAND - 0.35 * Math.sin(Math.PI * pose.actionProgress);
    if (pose.mode === 'vault') targetEye = PHYS.EYE_STAND - 0.25 * Math.sin(Math.PI * pose.actionProgress);
    const eyeRate = pose.mode === 'slide' ? 14 : 10;
    this.eyeHeight += (targetEye - this.eyeHeight) * (1 - Math.exp(-eyeRate * dt));
    this.stepOffset *= Math.exp(-16 * dt);

    // Head bob: tied to the stride so it matches the footsteps.
    const bobTarget = pose.mode === 'ground' && pose.grounded ? Math.min(1, pose.speed / 7) : pose.mode === 'wallrun' ? 0.5 : 0;
    this.bobBlend += (bobTarget - this.bobBlend) * (1 - Math.exp(-8 * dt));
    const sprintAmp = 0.022 + Math.min(1, pose.speed / PHYS.SPRINT_SPEED) * 0.022;
    const phase = pose.stridePhase;
    const bobY = -sprintAmp * this.bobBlend * m * (1 + Math.cos(2 * phase)) * 0.5;
    const bobX = 0.018 * this.bobBlend * m * Math.sin(phase);
    const bobRoll = 0.006 * this.bobBlend * m * Math.sin(phase);

    // Springs.
    const dipY = this.dip.update(dt) * 0.12;
    const kickPitch = this.pitchKick.update(dt) * 0.05;

    // FOV: widen with speed (horizontal FOV setting, converted to vertical for the current aspect).
    const speedT = THREE.MathUtils.smoothstep(pose.speed, 6.5, 12);
    let kickTarget = speedT * 10;
    if (pose.mode === 'slide') kickTarget += 3;
    if (pose.mode === 'wallrun') kickTarget += 2;
    if (pose.verticalSpeed < -14) kickTarget += Math.min(6, (-pose.verticalSpeed - 14) * 0.6);
    this.fovKick += (kickTarget * m - this.fovKick) * (1 - Math.exp(-4 * dt));
    const hfov = THREE.MathUtils.degToRad(this.settings.fov + this.fovKick);
    const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(hfov / 2) / this.aspect));
    const clampedV = Math.min(100, Math.max(40, vfov));
    if (Math.abs(cam.fov - clampedV) > 0.01) {
      cam.fov = clampedV;
      cam.updateProjectionMatrix();
    }

    // Roll: lean into strafing, tilt toward the wall while wall running, slight lean in slides.
    let rollTarget = -pose.strafeSpeed * 0.0032;
    if (pose.mode === 'wallrun') rollTarget = -pose.wallSide * 0.13;
    if (pose.mode === 'slide') rollTarget += 0.035;
    rollTarget *= m;
    this.roll += (rollTarget - this.roll) * (1 - Math.exp(-(pose.mode === 'wallrun' ? 9 : 6) * dt));

    // Vault / mantle procedural animation.
    let aPitch = 0;
    let aRoll = 0;
    if (pose.mode === 'vault') {
      const s = Math.sin(Math.PI * pose.actionProgress);
      aPitch = -0.13 * s;
      aRoll = 0.06 * s;
    } else if (pose.mode === 'mantle') {
      const p = pose.actionProgress;
      aPitch = -0.2 * Math.sin(Math.PI * Math.min(1, p * 1.2)) + 0.05 * Math.sin(Math.PI * p);
      aRoll = -0.03 * Math.sin(Math.PI * p);
    }
    const aRate = 1 - Math.exp(-14 * dt);
    this.actionPitch += (aPitch * m - this.actionPitch) * aRate;
    this.actionRoll += (aRoll * m - this.actionRoll) * aRate;

    // Landing roll: one quick forward somersault of the view.
    let rollPitch = 0;
    if (this.rollAnim >= 0) {
      this.rollAnim += dt / 0.55;
      if (this.rollAnim >= 1) this.rollAnim = -1;
      else {
        const t = this.rollAnim;
        const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        rollPitch = -eased * Math.PI * 2;
      }
    }
    const rollDip = this.rollAnim >= 0 ? -0.55 * Math.sin(Math.PI * this.rollAnim) : 0;

    // Compose.
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);
    cam.position.set(
      feet.x + rightX * bobX,
      feet.y + this.eyeHeight + this.stepOffset + bobY + dipY + rollDip,
      feet.z + rightZ * bobX,
    );
    cam.rotation.set(player.pitch + kickPitch + this.actionPitch + rollPitch, player.yaw, this.roll + bobRoll + this.actionRoll, 'YXZ');
  }

  /** 0..1 amount for the screen-edge speed effect. */
  speedEffect(pose: PlayerPose): number {
    if (this.settings.cameraMotion === 'reduced') return 0;
    const t = THREE.MathUtils.smoothstep(pose.speed, 8, 12.5);
    const fall = THREE.MathUtils.smoothstep(-pose.verticalSpeed, 14, 30);
    return Math.min(1, Math.max(t * 0.85, fall));
  }
}
