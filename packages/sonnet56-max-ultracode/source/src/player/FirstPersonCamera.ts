/**
 * Turns player state into a camera pose: mouse look plus the procedural motion (eye height, head bob,
 * roll, field of view, landing dip, vault lean). Pure maths; the game copies the pose into three.js.
 */
import { clamp, damp, lerp, type Vec3 } from '../core/math.ts';
import type { PlayerEvent } from '../game/events.ts';
import type { MoveState } from './PlayerController.ts';
import { TUNING } from './tuning.ts';

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  /** Positive tilts the head to the left. */
  roll: number;
  /** Vertical field of view in degrees. */
  fov: number;
}

export interface CameraInput {
  /** Interpolated feet position. */
  feet: Vec3;
  /** Body height of the collision box (shrinks while sliding). */
  height: number;
  state: MoveState;
  speed: number;
  /** -1..1 */
  strafe: number;
  stridePhase: number;
  foot: -1 | 1;
  wallSide: -1 | 0 | 1;
  actionProgress: number;
  /** Something overhead leaves no room to stand. */
  lowCeiling: boolean;
  reduceMotion: boolean;
}

/** Radians per pixel of mouse movement at sensitivity 1. */
export const MOUSE_SCALE = 0.0022;
const PITCH_LIMIT = (89 * Math.PI) / 180;

/** Vertical degrees: about 101 horizontal on a 16:9 screen, widening to about 111 at top speed. */
export const BASE_FOV = 68;
const MAX_FOV_KICK = 11;

export class FirstPersonCamera {
  yaw = 0;
  pitch = 0;

  private eye: number = TUNING.eyeHeight;
  private roll = 0;
  private fov = BASE_FOV;
  private bobWeight = 0;
  /** Spring offset used for landing dips and step smoothing. */
  private dip = 0;
  private dipVelocity = 0;
  private nod = 0;
  private nodVelocity = 0;
  private lastFeetY: number | null = null;
  private rollTime = 1;

  reset(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.eye = TUNING.eyeHeight;
    this.roll = 0;
    this.fov = BASE_FOV;
    this.bobWeight = 0;
    this.dip = this.dipVelocity = this.nod = this.nodVelocity = 0;
    this.lastFeetY = null;
    this.rollTime = 1;
  }

  /** Apply raw mouse movement. */
  look(dx: number, dy: number, sensitivity: number): void {
    this.yaw -= dx * MOUSE_SCALE * sensitivity;
    this.pitch = clamp(this.pitch - dy * MOUSE_SCALE * sensitivity, -PITCH_LIMIT, PITCH_LIMIT);
    this.yaw = Math.atan2(Math.sin(this.yaw), Math.cos(this.yaw));
  }

  handleEvent(event: PlayerEvent): void {
    if (event.type === 'land') {
      const strength = clamp((event.impact - 5) / 18, 0, 1);
      if (event.kind === 'roll') this.rollTime = 0;
      this.dipVelocity -= 1.1 + strength * (event.kind === 'hard' ? 3.4 : 2.2);
      this.nodVelocity -= event.kind === 'hard' ? 1.3 : strength * 0.55;
    } else if (event.type === 'jump') {
      this.dipVelocity -= event.kind === 'springboard' ? 1.4 : 0.55;
    } else if (event.type === 'bonk') {
      this.nodVelocity += 0.6;
    }
  }

  update(dt: number, input: CameraInput): CameraPose {
    const reduced = input.reduceMotion;
    const motion = reduced ? 0 : 1;

    // Eye height follows the body, so sliding lowers the view smoothly. Vaults and mantles use a small
    // collision box but the head stays up, only tucking a little, so the view never dives into the
    // obstacle.
    let eyeTarget: number = TUNING.eyeHeight;
    if (input.state === 'vault') eyeTarget = 1.3;
    else if (input.state === 'mantle') eyeTarget = 1.15;
    else if (input.height < TUNING.standHeight - 0.01) eyeTarget = TUNING.crouchEyeHeight;
    // A slide started right in front of a duct has to duck faster than usual, or the view clips into it.
    this.eye = damp(this.eye, eyeTarget, input.lowCeiling && eyeTarget === TUNING.crouchEyeHeight ? 40 : 16, dt);

    // Absorb sudden step-ups so climbing a lip does not snap the view.
    if (this.lastFeetY !== null && input.state !== 'vault' && input.state !== 'mantle') {
      const rise = input.feet.y - this.lastFeetY;
      if (rise > 0.08 && rise <= TUNING.stepHeight + 0.01 && (input.state === 'ground' || input.state === 'slide')) {
        this.dip -= rise;
      }
    }
    this.lastFeetY = input.feet.y;

    // Critically damped springs for landing impact.
    const stiffness = 190;
    const damping = 2 * Math.sqrt(stiffness) * 0.82;
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.dipVelocity += (-stiffness * this.dip - damping * this.dipVelocity) * h;
      this.dip += this.dipVelocity * h;
      this.nodVelocity += (-stiffness * this.nod - damping * this.nodVelocity) * h;
      this.nod += this.nodVelocity * h;
    }
    const impactScale = reduced ? 0.3 : 1;

    // Head bob, one dip per footfall.
    const running = input.state === 'ground' && input.speed > 1.2;
    this.bobWeight = damp(this.bobWeight, running ? clamp(input.speed / TUNING.sprintSpeed, 0, 1.15) : 0, 9, dt);
    const bobY = -Math.abs(Math.sin(input.stridePhase * Math.PI)) * 0.062 * this.bobWeight * motion + 0.028 * this.bobWeight * motion;
    const bobX = Math.sin(input.stridePhase * Math.PI) * input.foot * 0.024 * this.bobWeight * motion;

    // Roll: lean into strafes, tilt toward a wall being run, small sway on vaults.
    let rollTarget = -input.strafe * 0.02 * motion * (input.state === 'ground' || input.state === 'air' ? 1 : 0);
    if (input.wallSide !== 0) rollTarget = -input.wallSide * (reduced ? 0.04 : 0.17);
    if (input.state === 'slide') rollTarget += 0.045 * motion;
    if (input.state === 'vault') rollTarget += Math.sin(input.actionProgress * Math.PI) * 0.1 * motion;
    this.roll = damp(this.roll, rollTarget, 10, dt);

    let pitchOffset = this.nod * impactScale * 0.5;
    if (input.state === 'vault') pitchOffset -= Math.sin(input.actionProgress * Math.PI) * (reduced ? 0.03 : 0.12);
    if (input.state === 'mantle') pitchOffset -= Math.sin(input.actionProgress * Math.PI) * (reduced ? 0.04 : 0.17);
    if (this.rollTime < 1) {
      // Landing roll: a quick tuck of the head rather than a full spin, which would nauseate.
      this.rollTime = Math.min(1, this.rollTime + dt / 0.55);
      pitchOffset -= Math.sin(this.rollTime * Math.PI) * (reduced ? 0.08 : 0.55);
    }

    const excess = clamp((input.speed - TUNING.walkSpeed) / (TUNING.sprintSpeed + TUNING.flowBonus - TUNING.walkSpeed), 0, 1.25);
    let fovTarget = BASE_FOV + excess * MAX_FOV_KICK * (reduced ? 0.25 : 1);
    if (input.state === 'zipline') fovTarget += reduced ? 2 : 6;
    this.fov = damp(this.fov, fovTarget, 5, dt);

    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    return {
      x: input.feet.x + rightX * bobX,
      y: input.feet.y + this.eye + bobY + lerp(0, this.dip, impactScale),
      z: input.feet.z + rightZ * bobX,
      yaw: this.yaw,
      pitch: clamp(this.pitch + pitchOffset, -PITCH_LIMIT, PITCH_LIMIT),
      roll: this.roll,
      fov: this.fov,
    };
  }
}
