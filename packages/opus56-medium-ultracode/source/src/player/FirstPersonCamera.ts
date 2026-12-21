import type { PerspectiveCamera } from 'three';
import { BODY, MOVE } from '../config';
import type { CameraMotion } from '../game/Settings';
import { approach, clamp, smoothstep, Spring } from './motion';
import type { PlayerEvent, PlayerState } from './PlayerState';

const BASE_FOV = 78;
const SPEED_FOV = 13;
/** Share of the speed widening that stays when camera motion is off. */
const MIN_FOV_MOTION = 0.12;

const BOB_HEIGHT = 0.05;
const BOB_SWAY = 0.022;
/** Stride phase, after a foot lands, at which the body is at its lowest. */
const BOB_LOWEST = 0.75;

const WALL_ROLL = 0.13;
const STRAFE_ROLL = 0.013;

/**
 * How much of a vault's climb the head skips by tucking down, and how far it
 * tucks in a mantle: low over the edge, so the hands on it stay in view.
 */
const VAULT_TUCK = 0.8;
const MANTLE_TUCK = BODY.standEye - BODY.crouchEye;

const PITCH_LIMIT = Math.PI / 2 - 0.01;

/**
 * Turns the simulated state into a view. Position is interpolated between the
 * last two fixed steps; every effect on top is a small spring or blend, scaled
 * by one motion factor so players can turn it all down.
 */
export class FirstPersonCamera {
  private motion = 1;
  /** Critically damped: the head sinks into a slide and rises without a jolt. */
  private readonly eyeHeight = new Spring(BODY.standEye, 21, 1);
  /** Take-off and landing weight, driven by velocity kicks from events. */
  private readonly dip = new Spring(0, 13.8, 0.76);
  private stepOffset = 0;
  private roll = 0;
  private pitchKick = 0;
  private bobAmount = 0;
  private fov = BASE_FOV;
  /** Feet height before the current vault, to measure its climb. */
  private takeoffY = 0;

  constructor(readonly camera: PerspectiveCamera) {
    camera.rotation.order = 'YXZ';
  }

  setMotion(motion: CameraMotion): void {
    this.motion = motion === 'full' ? 1 : motion === 'reduced' ? 0.3 : 0;
  }

  reset(): void {
    this.eyeHeight.reset(BODY.standEye);
    this.dip.reset(0);
    this.stepOffset = this.roll = this.pitchKick = this.bobAmount = 0;
    this.fov = BASE_FOV;
  }

  handleEvent(event: PlayerEvent): void {
    if (event.type === 'land') this.dip.velocity -= Math.min(3.2, 0.35 + event.impact * 0.16);
    else if (event.type === 'jump') this.dip.velocity += 0.6;
    else if (event.type === 'zipStart') this.dip.velocity -= 1.1; // The cable takes the weight.
  }

  update(state: PlayerState, yaw: number, pitch: number, strafe: number, alpha: number, dt: number): void {
    const { camera, motion } = this;
    const { mode, horizontalSpeed: speed } = state;

    this.eyeHeight.step(this.eyeTarget(state), dt);
    this.dip.step(0, dt);
    this.stepOffset = approach(this.stepOffset + state.pendingStepOffset, 0, 16, dt);
    state.pendingStepOffset = 0;

    const onFeet = mode === 'ground' || mode === 'wallrun' || mode === 'crouch';
    const bobTarget = onFeet && speed > 0.6 ? Math.min(1, speed / MOVE.sprintSpeed) : 0;
    this.bobAmount = approach(this.bobAmount, bobTarget, 9, dt);
    // Down once per step, over the foot that carries the weight. Pure cosines,
    // because a bob with corners in it reads as shaking.
    const sinceStep = state.stridePhase - BOB_LOWEST;
    const bobY = -0.5 * (1 + Math.cos(2 * sinceStep)) * BOB_HEIGHT * this.bobAmount * motion;
    const bobX = -Math.cos(sinceStep) * BOB_SWAY * this.bobAmount * motion;

    this.roll = approach(this.roll, this.rollTarget(state, strafe), 9, dt);
    const nod = Math.sin(state.actionProgress * Math.PI);
    const kick = mode === 'vault' ? -0.09 * nod : mode === 'mantle' ? -0.12 * nod : 0;
    this.pitchKick = approach(this.pitchKick, kick, 14, dt);
    this.updateFov(mode === 'zip' ? state.velocity.length() : speed, dt);

    const { previousPosition: a, position: b } = state;
    const lift = this.eyeHeight.value + this.stepOffset + bobY + this.dip.value * motion;
    camera.position.set(
      a.x + (b.x - a.x) * alpha + Math.cos(yaw) * bobX,
      a.y + (b.y - a.y) * alpha + lift,
      a.z + (b.z - a.z) * alpha - Math.sin(yaw) * bobX,
    );
    const lookPitch = pitch + (this.pitchKick + this.dip.value * 0.12) * motion;
    camera.rotation.set(clamp(lookPitch, -PITCH_LIMIT, PITCH_LIMIT), yaw, this.roll * motion);
  }

  /** Height of the eyes above the feet that the current move asks for. */
  private eyeTarget(state: PlayerState): number {
    if (state.mode === 'vault') {
      // The feet clear the obstacle but the head should barely rise: tuck.
      const climb = Math.max(0, state.position.y - this.takeoffY);
      return Math.max(BODY.crouchEye, BODY.standEye - climb * VAULT_TUCK);
    }
    if (state.mode === 'mantle') return BODY.standEye - MANTLE_TUCK * smoothstep(-0.1, 0.25, state.actionProgress);
    this.takeoffY = state.position.y;
    return state.height === BODY.crouchHeight ? BODY.crouchEye : BODY.standEye;
  }

  /** Negative roll leans the head to the right. */
  private rollTarget(state: PlayerState, strafe: number): number {
    switch (state.mode) {
      case 'wallrun': return -state.wallSide * WALL_ROLL; // Lean in towards the wall.
      case 'slide': return 0.04;
      case 'vault': return 0.06 * Math.sin(state.actionProgress * Math.PI);
      case 'zip': return 0.014 * Math.sin(state.modeTime * 2.3); // A slow swing under the cable.
      default: return -strafe * STRAFE_ROLL * Math.min(1, state.horizontalSpeed / 5);
    }
  }

  private updateFov(speed: number, dt: number): void {
    const rush = clamp((speed - MOVE.walkSpeed) / (MOVE.sprintSpeed - MOVE.walkSpeed), 0, 1.25);
    this.fov = approach(this.fov, BASE_FOV + SPEED_FOV * rush * Math.max(this.motion, MIN_FOV_MOTION), 6, dt);
    const { camera } = this;
    if (Math.abs(camera.fov - this.fov) < 0.01) return;
    camera.fov = this.fov;
    camera.updateProjectionMatrix();
  }
}
