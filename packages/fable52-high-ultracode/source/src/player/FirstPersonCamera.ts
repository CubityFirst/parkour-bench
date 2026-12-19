import * as THREE from 'three';
import type { PlayerEvent, PlayerSnapshot } from '../core/types';
import { TUNING } from './Tuning';

/**
 * First-person camera "feel".
 *
 * The look direction is taken straight from the snapshot (snap.yaw / snap.pitch)
 * every rendered frame with NO smoothing, so mouse look never lags. Everything
 * else in this file is a small additive offset layered on top of that exact
 * look direction: FOV widening with speed, head bob locked to the footsteps,
 * strafe roll, wall-run tilt, landing dip, jump kick, slide lean and the short
 * vault / mantle motions.
 *
 * Frame-rate independence: every effect is either a pure function of the
 * snapshot (bob from stride, vault / mantle from actionProgress), an exact
 * closed-form spring (see DampedSpring) or exponential smoothing on dt, so the
 * result is the same at 30, 60 or 144 rendered frames per second.
 */

const DEG = Math.PI / 180;
const TWO_PI = Math.PI * 2;

/** All camera-feel numbers in one place. Angles in degrees, distances in meters. */
export const CAMERA_FEEL = {
  baseFov: 80,
  near: 0.05,
  far: 3000,

  // --- Field of view ---------------------------------------------------------
  /** FOV added when running at TUNING.sprintSpeed. */
  fovSprint: 10,
  /** Extra FOV between sprint speed and the slide speed cap (momentum moves). */
  fovOverspeed: 2,
  /** Extra FOV while the slide pose is active. */
  fovSlide: 2.5,
  /** Extra FOV during long, fast falls. */
  fovFall: 2.5,
  /** The speed + slide part of the FOV change never exceeds this. */
  fovMaxSpeedOffset: 13,
  /** Exponential smoothing rate of the FOV (1/s). Slow enough to never pop. */
  fovRate: 4.5,
  /** Reduce-motion: fraction of the FOV change that is kept. */
  fovReduceScale: 0.25,

  // --- Head bob --------------------------------------------------------------
  bobVerticalWalk: 0.014,
  bobVerticalSprint: 0.022,
  bobLateralWalk: 0.007,
  bobLateralSprint: 0.011,
  bobRollDeg: 0.2,
  /** Bob weight while wall running (the steps are lighter there). */
  bobWallRunWeight: 0.45,
  bobFadeRate: 9,
  /** Footstep length assumed by a StrideTracker that is not told the speed, until it has measured real footsteps. */
  defaultStepLength: 2.0,
  /**
   * The footstep phase may run at most this fraction faster or slower than the distance run
   * says while it is being pulled onto a footstep, so the bob never races or runs backwards.
   */
  stridePullLimit: 0.5,

  // --- Roll ------------------------------------------------------------------
  strafeRollDeg: 1.2,
  strafeRollRate: 9,
  wallRunTiltDeg: 10,
  /** Natural frequency (rad/s) of the critically damped wall-run tilt. */
  wallRunTiltOmega: 11,
  /** How far the eye is pulled away from the wall while wall running. */
  wallRunEyePull: 0.06,

  // --- Slide -----------------------------------------------------------------
  slideRollDeg: 2.4,
  slidePitchDeg: 1.2,
  slideOmega: 12,

  // --- Landing / jump --------------------------------------------------------
  /** Impact speeds below this produce no dip at all. */
  landMinImpact: 2.5,
  /** Impact speeds above this are capped (big falls do not slam the view). */
  landMaxImpact: 18,
  /** Downward velocity impulse (m/s) on the dip spring at the capped impact. */
  landDipImpulse: 3.6,
  /** Pitch-down velocity impulse (rad/s) at the capped impact. */
  landPitchImpulse: 1.25,
  jumpKickImpulse: 0.5,
  jumpPitchImpulse: 0.22,

  // --- Vault / mantle --------------------------------------------------------
  vaultDip: 0.06,
  vaultRollDeg: 3.5,
  vaultPitchDeg: 2.5,
  mantlePitchDownDeg: 5,
  mantlePitchUpDeg: 2,
  /** Smoothing of the scripted vault / mantle offsets (1/s), hides any step in actionProgress. */
  actionRate: 28,

  /** Soft limits of the summed vertical eye offset (m). */
  maxHeightDip: 0.2,
  maxHeightRise: 0.04,

  /** Reduce-motion: fraction of roll / tilt / kicks / dips that is kept (bob is switched off). */
  reduceScale: 0.2,
} as const;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Frame-rate independent exponential approach of `current` towards `target`. */
function damp(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

/**
 * Exponential approach towards a target that MOVED during the frame (from `previousTarget`
 * to `target`). Plain `damp` treats the target as if it had been at its new value for the
 * whole frame, which makes the lag behind a moving target depend on the frame length; this
 * is the exact solution for a target moving linearly, so scripted motions (vault, mantle)
 * look the same at any refresh rate.
 */
function dampTracking(current: number, previousTarget: number, target: number, rate: number, dt: number): number {
  const x = rate * dt;
  if (x < 1e-6) return current;
  const decay = Math.exp(-x);
  return target - ((target - previousTarget) * (1 - decay)) / x + (current - previousTarget) * decay;
}

/** Smooth 0 -> 1 -> 0 bump (sin^2) over [start, end], zero outside. C1 continuous. */
function bump(p: number, start: number, end: number): number {
  if (p <= start || p >= end) return 0;
  const s = Math.sin((Math.PI * (p - start)) / (end - start));
  return s * s;
}

/**
 * Damped spring pulled towards a target, integrated with the exact closed-form
 * solution of the damped harmonic oscillator. Unlike Euler integration the
 * result does not depend on how the time is cut into frames.
 */
export class DampedSpring {
  value = 0;
  velocity = 0;

  /**
   * @param omega natural frequency in rad/s (higher = faster)
   * @param zeta damping ratio: 1 = critically damped (no overshoot), below 1 = slight overshoot
   */
  constructor(
    private readonly omega: number,
    private readonly zeta: number = 1,
  ) {}

  reset(value = 0): void {
    this.value = value;
    this.velocity = 0;
  }

  /** Instant change of velocity (a "kick"). */
  impulse(deltaVelocity: number): void {
    this.velocity += deltaVelocity;
  }

  step(dt: number, target = 0): number {
    if (dt <= 0) return this.value;
    const w = this.omega;
    const y0 = this.value - target;
    const v0 = this.velocity;
    if (this.zeta < 0.999) {
      // Under-damped: y = e^(-a t) (A cos(wd t) + B sin(wd t))
      const a = this.zeta * w;
      const wd = w * Math.sqrt(1 - this.zeta * this.zeta);
      const decay = Math.exp(-a * dt);
      const c = Math.cos(wd * dt);
      const s = Math.sin(wd * dt);
      const b = (v0 + a * y0) / wd;
      this.value = target + decay * (y0 * c + b * s);
      this.velocity = decay * (v0 * c - ((a * v0 + w * w * y0) / wd) * s);
    } else {
      // Critically damped: y = e^(-w t) (y0 + (v0 + w y0) t)
      const decay = Math.exp(-w * dt);
      const k = v0 + w * y0;
      this.value = target + decay * (y0 + k * dt);
      this.velocity = decay * (v0 - w * k * dt);
    }
    return this.value;
  }
}

/**
 * Converts the snapshot's `stride` (meters run) into a footstep phase.
 *
 * `phase` counts footsteps: integer values are foot strikes, even integers are
 * foot 0 (treated as the left foot), odd integers foot 1 (right). Between
 * footsteps the phase advances with the distance run, so the bob slows down and
 * stops exactly with the player.
 *
 * The controller decides where footsteps really happen: one every
 * `strideBase + stridePerSpeed * speed` meters, starting with foot 0 one stride
 * after a respawn. The tracker follows the same rule (when it is told the
 * speed), so it arrives at each foot strike together with the controller, and
 * whenever a 'footstep' event is forwarded it gently pulls its phase onto the
 * event (a small phase-locked loop), so head bob, arm swing and legs stay
 * locked to the audible footsteps without ever jumping.
 */
export class StrideTracker {
  phase = -1;
  stepLength: number = CAMERA_FEEL.defaultStepLength;

  private lastStride = Number.NaN;
  private lastFootstepStride = Number.NaN;
  /**
   * Foot of the latest foot strike. Standing at a spawn counts as a strike of foot 1,
   * because the controller's first footstep after a respawn is foot 0.
   */
  private lastFoot: 0 | 1 = 1;
  /** Phase error still to be blended in. */
  private pendingCorrection = 0;
  /** True once `advance` has been given the speed: the step length then follows the controller's rule. */
  private speedDriven = false;

  reset(stride: number): void {
    this.phase = -1;
    this.pendingCorrection = 0;
    this.lastStride = stride;
    this.lastFootstepStride = Number.NaN;
    this.lastFoot = 1;
  }

  /**
   * Advance to the given (render-interpolated) stride value. Pass the horizontal `speed`
   * to use the controller's own stride length instead of a measured one.
   */
  advance(dt: number, stride: number, speed?: number): void {
    if (Number.isNaN(this.lastStride)) this.lastStride = stride;
    let delta = stride - this.lastStride;
    this.lastStride = stride;
    // A stride reset (respawn) or a huge jump is not running: ignore it.
    if (delta < -0.5 || delta > 4) delta = 0;
    if (speed !== undefined && Number.isFinite(speed)) {
      this.speedDriven = true;
      this.stepLength = TUNING.strideBase + TUNING.stridePerSpeed * Math.max(0, speed);
    }
    const advance = delta / this.stepLength;
    this.phase += advance;

    // Pull towards the footsteps, limited to a fraction of the real advance: the phase speeds
    // up or slows down a little, but it never races ahead, stalls or runs backwards.
    const limit = Math.max(0, advance) * CAMERA_FEEL.stridePullLimit;
    const correction = clamp(this.pendingCorrection * (1 - Math.exp(-14 * dt)), -limit, limit);
    this.phase += correction;
    this.pendingCorrection -= correction;
  }

  /**
   * Call when the feet touch down after being airborne (landing, end of a vault / mantle).
   * A touch-down is a foot strike and the controller starts a fresh stride there, so the
   * phase is moved onto the nearest foot strike - the one of the foot that stepped last,
   * because the next footstep (one stride later) will be the other foot. `instant` snaps
   * (use it while the bob is faded out and nothing can be seen); otherwise it is eased in.
   */
  onTouchDown(instant: boolean): void {
    const predicted = this.phase + this.pendingCorrection;
    // Nearest integer with the parity of lastFoot.
    const target = Math.round((predicted - this.lastFoot) / 2) * 2 + this.lastFoot;
    if (instant) {
      this.phase = target;
      this.pendingCorrection = 0;
    } else {
      this.pendingCorrection = target - this.phase;
    }
    // The stride between the last footstep and this touch-down is not a full step: do not measure it.
    this.lastFootstepStride = Number.NaN;
  }

  /** Call for every 'footstep' event with the snapshot's stride at that moment. */
  onFootstep(foot: 0 | 1, stride: number): void {
    if (!this.speedDriven && !Number.isNaN(this.lastFootstepStride)) {
      const measured = stride - this.lastFootstepStride;
      if (measured > 0.6 && measured < 3.5) this.stepLength += (measured - this.stepLength) * 0.5;
    }
    this.lastFootstepStride = stride;
    this.lastFoot = foot;

    // Where the phase will be once the stride of this event has been consumed.
    const unconsumed = Number.isNaN(this.lastStride) ? 0 : (stride - this.lastStride) / this.stepLength;
    const predicted = this.phase + this.pendingCorrection + clamp(unconsumed, -0.25, 0.25);
    // Nearest phase with the parity of this foot (foot + 2n).
    let error = (foot - predicted) % 2;
    if (error > 1) error -= 2;
    if (error < -1) error += 2;
    this.pendingCorrection += error;
  }
}

/**
 * Data the camera publishes for the player body every rendered frame (stored in
 * `camera.userData[CAMERA_RIG_KEY]`), so the body uses exactly the same
 * interpolated position and footstep phase as the view and never jitters
 * against it.
 */
export interface CameraRigState {
  /** Render-interpolated feet position (no camera offsets). */
  readonly feet: THREE.Vector3;
  /** Render-interpolated eye height above the feet (no camera offsets). */
  eyeHeight: number;
  /** Footstep phase, see StrideTracker.phase. */
  stepPhase: number;
}

export const CAMERA_RIG_KEY = 'rooftopFlowRig';

export function getCameraRigState(camera: THREE.Object3D): CameraRigState | null {
  const state = camera.userData[CAMERA_RIG_KEY] as CameraRigState | undefined;
  return state ?? null;
}

/** Current additive offsets, exposed read-only for tests and debugging overlays. */
export interface CameraOffsets {
  /** Degrees added to the base FOV. */
  fov: number;
  /** Radians of roll (camera.rotation.z). Negative leans the view to the right. */
  roll: number;
  /** Radians added to the look pitch. */
  pitch: number;
  /** Meters added to the eye height. */
  height: number;
  /** Meters of sideways head bob (along the view's right vector). */
  lateral: number;
}

/** A teleport (respawn) moves further than this in one fixed step; do not interpolate across it. */
const TELEPORT_DISTANCE_SQ = 4 * 4;
/** The eye never gets closer than this to the feet plane, whatever the offsets do. */
const MIN_EYE_ABOVE_FEET = 0.3;
const MAX_PITCH = Math.PI / 2 - 0.001;
/** Below this bob weight the footstep phase can be re-synchronised instantly without a visible pop. */
const BOB_INVISIBLE_WEIGHT = 0.08;

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;

  /** Additive offsets applied in the latest update (after reduce-motion scaling). */
  readonly offsets: CameraOffsets = { fov: 0, roll: 0, pitch: 0, height: 0, lateral: 0 };

  private reduceMotion = false;

  private readonly stride = new StrideTracker();
  private readonly rig: CameraRigState = { feet: new THREE.Vector3(), eyeHeight: TUNING.standEyeHeight, stepPhase: 0 };

  // Smoothed effect state (all unscaled; reduce-motion is applied when composing).
  private fovOffset = 0;
  private bobWeight = 0;
  private bobSprintBlend = 0;
  private strafeRoll = 0;
  private readonly wallTilt = new DampedSpring(CAMERA_FEEL.wallRunTiltOmega, 1);
  private readonly slideBlend = new DampedSpring(CAMERA_FEEL.slideOmega, 1);
  /** Vertical eye offset driven by landing / jump impulses. */
  private readonly dip = new DampedSpring(15, 0.72);
  /** Pitch offset driven by landing / jump impulses. */
  private readonly pitchKick = new DampedSpring(14, 0.8);
  private actionHeightOffset = 0;
  private actionRoll = 0;
  private actionPitch = 0;
  /** Targets of the previous frame for the three scripted offsets (see dampTracking). */
  private actionHeightTarget = 0;
  private actionRollTarget = 0;
  private actionPitchTarget = 0;
  /** Last non-zero wall normal, kept so the eye pull can ease out after the wall run ends. */
  private readonly lastWallNormal = new THREE.Vector3();

  constructor() {
    this.camera = new THREE.PerspectiveCamera(CAMERA_FEEL.baseFov, 16 / 9, CAMERA_FEEL.near, CAMERA_FEEL.far);
    this.camera.rotation.order = 'YXZ';
    this.camera.userData[CAMERA_RIG_KEY] = this.rig;
  }

  setAspect(aspect: number): void {
    if (!Number.isFinite(aspect) || aspect <= 0) return;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** "Reduce camera motion" option: bob off, roll / tilt / kicks / dips and FOV change strongly reduced. */
  setReduceMotion(reduce: boolean): void {
    this.reduceMotion = reduce;
  }

  handleEvent(event: PlayerEvent, snap: PlayerSnapshot): void {
    switch (event.type) {
      case 'jump':
        // Tiny upward kick that settles back: the push-off.
        this.dip.impulse(CAMERA_FEEL.jumpKickImpulse);
        this.pitchKick.impulse(CAMERA_FEEL.jumpPitchImpulse);
        break;
      case 'land': {
        // Dip proportional to the impact speed, capped so long falls do not slam the view.
        const impact = Math.abs(event.impactSpeed);
        const strength = clamp(
          (impact - CAMERA_FEEL.landMinImpact) / (CAMERA_FEEL.landMaxImpact - CAMERA_FEEL.landMinImpact),
          0,
          1,
        );
        this.dip.impulse(-CAMERA_FEEL.landDipImpulse * strength);
        this.pitchKick.impulse(-CAMERA_FEEL.landPitchImpulse * strength);
        this.stride.onTouchDown(this.bobWeight < BOB_INVISIBLE_WEIGHT);
        break;
      }
      case 'vaultEnd':
      case 'mantleEnd':
        if (snap.grounded) this.stride.onTouchDown(this.bobWeight < BOB_INVISIBLE_WEIGHT);
        break;
      case 'footstep':
        this.stride.onFootstep(event.foot, snap.stride);
        break;
      case 'respawn':
        this.reset(snap);
        break;
      default:
        // Slide, wall run, vault and mantle are read from the snapshot state every frame.
        break;
    }
  }

  /** Snap to the player with all springs / offsets cleared (respawn, start). */
  reset(snap: PlayerSnapshot): void {
    this.fovOffset = 0;
    this.bobWeight = 0;
    this.bobSprintBlend = 0;
    this.strafeRoll = 0;
    this.wallTilt.reset();
    this.slideBlend.reset();
    this.dip.reset();
    this.pitchKick.reset();
    this.actionHeightOffset = 0;
    this.actionRoll = 0;
    this.actionPitch = 0;
    this.actionHeightTarget = 0;
    this.actionRollTarget = 0;
    this.actionPitchTarget = 0;
    this.lastWallNormal.set(0, 0, 0);
    this.stride.reset(snap.stride);

    this.rig.feet.set(snap.position.x, snap.position.y, snap.position.z);
    this.rig.eyeHeight = snap.eyeHeight;
    this.rig.stepPhase = this.stride.phase;

    this.offsets.fov = 0;
    this.offsets.roll = 0;
    this.offsets.pitch = 0;
    this.offsets.height = 0;
    this.offsets.lateral = 0;

    this.camera.position.set(snap.position.x, snap.position.y + snap.eyeHeight, snap.position.z);
    this.camera.rotation.set(clamp(snap.pitch, -MAX_PITCH, MAX_PITCH), snap.yaw, 0);
    this.setFov(CAMERA_FEEL.baseFov);
  }

  /**
   * Called once per RENDERED frame. `alpha` (0..1) interpolates between the
   * previous and the latest fixed simulation step.
   */
  update(dt: number, snap: PlayerSnapshot, alpha: number): void {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    const feel = CAMERA_FEEL;

    // --- Interpolated body position ------------------------------------------
    const dx = snap.position.x - snap.prevPosition.x;
    const dy = snap.position.y - snap.prevPosition.y;
    const dz = snap.position.z - snap.prevPosition.z;
    const teleported = dx * dx + dy * dy + dz * dz > TELEPORT_DISTANCE_SQ;
    const a = teleported ? 1 : clamp(alpha, 0, 1);
    const feetX = snap.prevPosition.x + dx * a;
    const feetY = snap.prevPosition.y + dy * a;
    const feetZ = snap.prevPosition.z + dz * a;
    const eyeHeight = lerp(snap.prevEyeHeight, snap.eyeHeight, a);

    // View basis from the exact look yaw (see the conventions in core/types.ts).
    const sinYaw = Math.sin(snap.yaw);
    const cosYaw = Math.cos(snap.yaw);
    const rightX = cosYaw;
    const rightZ = -sinYaw;
    const lateralSpeed = snap.velocity.x * rightX + snap.velocity.z * rightZ;

    const state = snap.state;
    const onFeet = state === 'ground' || state === 'crouch';

    // --- Footstep phase --------------------------------------------------------
    // snap.stride only changes on fixed steps; while it is advancing, shift it
    // back by the part of the last step that has not been shown yet so the bob
    // moves smoothly at any refresh rate.
    let stride = snap.stride;
    if (!teleported && (onFeet || state === 'wallrun')) {
      stride -= (1 - a) * Math.hypot(dx, dz);
    }
    this.stride.advance(dt, stride, snap.speed);
    const phase = this.stride.phase;

    // --- Speed-dependent FOV ---------------------------------------------------
    const sprintSpeed = TUNING.sprintSpeed;
    let fovTarget = feel.fovSprint * smoothstep(TUNING.walkSpeed * 0.9, sprintSpeed, snap.speed);
    fovTarget += feel.fovOverspeed * clamp((snap.speed - sprintSpeed) / (TUNING.slideMaxSpeed - sprintSpeed), 0, 1);

    // --- Slide lean ------------------------------------------------------------
    const slide = this.slideBlend.step(dt, state === 'slide' ? 1 : 0);
    fovTarget = Math.min(fovTarget + feel.fovSlide * slide, feel.fovMaxSpeedOffset);
    fovTarget += feel.fovFall * smoothstep(12, 30, -snap.velocity.y);
    this.fovOffset = damp(this.fovOffset, fovTarget, feel.fovRate, dt);

    // --- Head bob --------------------------------------------------------------
    let bobTarget = 0;
    if (onFeet) bobTarget = smoothstep(1, TUNING.walkSpeed * 0.9, snap.speed);
    else if (state === 'wallrun') bobTarget = feel.bobWallRunWeight;
    this.bobWeight = damp(this.bobWeight, bobTarget, feel.bobFadeRate, dt);
    this.bobSprintBlend = damp(
      this.bobSprintBlend,
      smoothstep(TUNING.walkSpeed, sprintSpeed, snap.speed),
      feel.bobFadeRate,
      dt,
    );
    // Vertical: one dip per footstep, lowest just after the foot strikes.
    // Lateral: one sway per two footsteps, towards the foot that carries the weight.
    const bobPhase = phase - 0.1;
    const bobVertical =
      -Math.cos(TWO_PI * bobPhase) *
      lerp(feel.bobVerticalWalk, feel.bobVerticalSprint, this.bobSprintBlend) *
      this.bobWeight;
    const bobSway = -Math.sin(Math.PI * bobPhase) * this.bobWeight;
    const bobLateral = bobSway * lerp(feel.bobLateralWalk, feel.bobLateralSprint, this.bobSprintBlend);
    const bobRoll = bobSway * feel.bobRollDeg * DEG;

    // --- Strafe roll -----------------------------------------------------------
    // Lean into the strafe: moving right rolls the view to the right (negative rotation.z).
    let strafeTarget = 0;
    if (state === 'ground' || state === 'air') {
      strafeTarget = -clamp(lateralSpeed / TUNING.walkSpeed, -1, 1) * feel.strafeRollDeg * DEG;
    }
    this.strafeRoll = damp(this.strafeRoll, strafeTarget, feel.strafeRollRate, dt);

    // --- Wall-run tilt ---------------------------------------------------------
    // The view leans TOWARDS the wall: wall on the right (wallSide +1) -> the
    // head tips to the right, which is a negative rotation about the view axis.
    const tiltTarget = state === 'wallrun' ? -snap.wallSide * feel.wallRunTiltDeg * DEG : 0;
    const wallTilt = this.wallTilt.step(dt, tiltTarget);
    const wallNormalLengthSq =
      snap.wallNormal.x * snap.wallNormal.x + snap.wallNormal.y * snap.wallNormal.y + snap.wallNormal.z * snap.wallNormal.z;
    if (state === 'wallrun' && wallNormalLengthSq > 0.25) {
      this.lastWallNormal.set(snap.wallNormal.x, 0, snap.wallNormal.z).normalize();
    }
    // Pull the eye a little away from the wall, eased with the tilt, so the near plane never cuts into it.
    const wallPullAmount = clamp(Math.abs(wallTilt) / (feel.wallRunTiltDeg * DEG), 0, 1) * feel.wallRunEyePull;

    // --- Landing dip / jump kick springs ----------------------------------------
    const dip = this.dip.step(dt, 0);
    const pitchKick = this.pitchKick.step(dt, 0);

    // --- Vault / mantle (scripted from actionProgress) ---------------------------
    let actionHeightTarget = 0;
    let actionRollTarget = 0;
    let actionPitchTarget = 0;
    const p = clamp(snap.actionProgress, 0, 1);
    if (state === 'vault') {
      // Dip as the hand plants, rise as the body swings over, with a little roll
      // towards the supporting (left) hand and a glance down at the obstacle.
      // (the rise is half as big as the dip, so the view never bumps into a ceiling over the obstacle).
      actionHeightTarget = -feel.vaultDip * Math.sin(TWO_PI * p) * (1 - 0.5 * smoothstep(0.35, 0.65, p));
      actionRollTarget = feel.vaultRollDeg * DEG * Math.sin(Math.PI * p);
      actionPitchTarget = -feel.vaultPitchDeg * DEG * bump(p, 0, 1);
    } else if (state === 'mantle') {
      // Look down at the ledge while pulling up, then lift the view as the body comes over it.
      const heightScale = clamp(snap.actionHeight / 1.6, 0.45, 1);
      actionPitchTarget =
        (-feel.mantlePitchDownDeg * bump(p, 0, 0.65) + feel.mantlePitchUpDeg * bump(p, 0.55, 1)) * DEG * heightScale;
    }
    this.actionHeightOffset = dampTracking(this.actionHeightOffset, this.actionHeightTarget, actionHeightTarget, feel.actionRate, dt);
    this.actionRoll = dampTracking(this.actionRoll, this.actionRollTarget, actionRollTarget, feel.actionRate, dt);
    this.actionPitch = dampTracking(this.actionPitch, this.actionPitchTarget, actionPitchTarget, feel.actionRate, dt);
    this.actionHeightTarget = actionHeightTarget;
    this.actionRollTarget = actionRollTarget;
    this.actionPitchTarget = actionPitchTarget;

    // --- Compose -----------------------------------------------------------------
    const motion = this.reduceMotion ? feel.reduceScale : 1;
    const bobScale = this.reduceMotion ? 0 : 1;
    const fovScale = this.reduceMotion ? feel.fovReduceScale : 1;

    // Softly limited so no combination of kicks can push the eye (and the near plane) into a
    // low ceiling or the floor. The controller keeps the eye at least 0.12 m below any ceiling.
    const rawHeightOffset = (dip + this.actionHeightOffset) * motion + bobVertical * bobScale;
    const heightLimit = rawHeightOffset > 0 ? feel.maxHeightRise : feel.maxHeightDip;
    const heightOffset = heightLimit * Math.tanh(rawHeightOffset / heightLimit);
    const wallPull = wallPullAmount * motion;
    const lateralOffset = bobLateral * bobScale;
    const pitchOffset = (pitchKick + this.actionPitch + slide * feel.slidePitchDeg * DEG) * motion;
    const roll =
      (this.strafeRoll + wallTilt + this.actionRoll + slide * feel.slideRollDeg * DEG) * motion + bobRoll * bobScale;

    const eyeAboveFeet = Math.max(MIN_EYE_ABOVE_FEET, eyeHeight + heightOffset);
    this.camera.position.set(
      feetX + rightX * lateralOffset + this.lastWallNormal.x * wallPull,
      feetY + eyeAboveFeet,
      feetZ + rightZ * lateralOffset + this.lastWallNormal.z * wallPull,
    );
    // Exact look direction + offsets. Order 'YXZ': yaw, then pitch, then roll about the view axis.
    this.camera.rotation.set(clamp(snap.pitch + pitchOffset, -MAX_PITCH, MAX_PITCH), snap.yaw, roll);
    this.setFov(feel.baseFov + this.fovOffset * fovScale);

    this.offsets.fov = this.fovOffset * fovScale;
    this.offsets.roll = roll;
    this.offsets.pitch = pitchOffset;
    this.offsets.height = eyeAboveFeet - eyeHeight;
    this.offsets.lateral = lateralOffset;

    this.rig.feet.set(feetX, feetY, feetZ);
    this.rig.eyeHeight = eyeHeight;
    this.rig.stepPhase = phase;
  }

  private setFov(fov: number): void {
    if (Math.abs(this.camera.fov - fov) < 1e-4) return;
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
  }
}
