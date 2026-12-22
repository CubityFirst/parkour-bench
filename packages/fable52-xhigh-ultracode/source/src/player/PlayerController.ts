/**
 * The simulated player: owns `PlayerState`, advances it one fixed tick at a time and
 * emits `PlayerEvent`s. Contains no rendering, DOM or audio code, so it runs in Node.
 *
 * The controller is the state machine (ground / air / slide / wallrun / vault / mantle)
 * and the feel layer: acceleration model, jump forgiveness, slide, flow. Collision is
 * delegated to `PlayerPhysics`, parkour detection and scripted paths to `ParkourSystem`.
 *
 * Everything is deterministic: the same sequence of inputs always produces bit-identical
 * state, at any `fixedDt`.
 */
import { Vector3 } from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { SpawnPoint } from '../world/types';
import {
  createActionPose,
  createMantlePlan,
  createVaultPlan,
  createWallContact,
  ParkourSystem,
  type WallContact,
} from './ParkourSystem';
import { createPlayerConfig, type PlayerConfig } from './PlayerConfig';
import { createMoveResult, PlayerPhysics } from './PlayerPhysics';
import type { ContextAction, InputFrame, MoveMode, PlayerEvent, PlayerState } from './PlayerTypes';

export type PlayerEventListener = (event: PlayerEvent) => void;

/** Move input shorter than this is treated as "no keys held". */
const INPUT_DEADZONE = 0.05;
/** Share of the move input that must point forward for sprinting (W, or W plus a strafe key). */
const SPRINT_FORWARD_SHARE = 0.7;
/** Forward share above which "forward is held" for wall running. */
const FORWARD_HELD_SHARE = 0.1;
/** Below this speed a vault follows the view direction instead of the movement direction. */
const ACTION_MIN_MOVE_SPEED = 2;
/** cos(60 deg): how far off an axis the heading may be and still count as "into" that wall. */
const AXIS_ALIGNMENT = 0.5;
/** A slide can only be steered toward a view direction within 120 degrees of its heading. */
const SLIDE_STEER_MIN_DOT = -0.5;

// --- mantle triggering ---
/** cos(~63 deg): how squarely the player must head or push into a wall for an automatic mantle. */
const MANTLE_MIN_INTENT = 0.45;
/** Steering away from the wall harder than this cancels the automatic mantle. */
const MANTLE_STEER_AWAY = -0.3;
/** Above this closing speed the approach is extrapolated; below it the player must be at the wall. */
const MANTLE_MIN_CLOSING_SPEED = 1;
const MANTLE_PRESS_GAP = 0.12;
const MANTLE_CLEAR_MARGIN = 0.03;
const MANTLE_APEX_MARGIN = 0.08;
/** How long the direction and speed of a wall impact are remembered as "heading into that wall". */
const BUMP_MEMORY_TIME = 0.12;
/** How long after sliding along a wall the velocity is still the wall's doing: about what the run takes to turn back to where the keys point. */
const DEFLECTION_MEMORY_TIME = 0.15;

// --- wall run ---
/**
 * cos(60 deg): the view must point this much along the wall to start a run. Bumping into a
 * wall nearly head-on leaves the velocity parallel to it; the view tells that apart from
 * a deliberate run along it.
 */
const WALL_RUN_START_LOOK = 0.5;
/** Wall planes closer than this (same facing) are the same wall for the re-attach lockout. */
const WALL_SAME_PLANE_DISTANCE = 0.6;
/** 1/s response and m/s cap of the sidestep away from a panel that stands proud of the wall ahead. */
const WALL_STEP_OUT_RATE = 40;
const WALL_STEP_OUT_MAX_SPEED = 8;

// --- eye ---
/** The eye is kept at least this far below the top of the box (or below a ceiling). */
const EYE_TOP_MARGIN = 0.1;
const EYE_MIN_HEIGHT = 0.3;
/** Seconds looked ahead for a low ceiling while the eye is still coming down into a slide. */
const EYE_LOOK_AHEAD = 0.12;
const EYE_HURRY = 3;
/** 1/s response with which the eye catches up after a step up or down... */
const EYE_STEP_RATE = 22;
/** ...and the furthest it may trail behind the body on stairs. */
const EYE_MAX_STEP_LAG = 0.45;

/** Slower than this on the ground the player is not sprinting, whatever is held: they are pushing against a wall. */
const SPRINT_MIN_GROUND_SPEED = 1;
/** Below this speed no strides are taken. */
const STRIDE_MIN_SPEED = 0.8;
/** A spawn point this close above a floor is put straight onto it (no landing thump on respawn). */
const SPAWN_SNAP_DISTANCE = 0.25;

const AXIS_X = [1, -1, 0, 0] as const;
const AXIS_Z = [0, 0, 1, -1] as const;

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

export class PlayerController {
  /** Live state object; mutated in place by `step` (never replaced). */
  readonly state: PlayerState;
  readonly config: PlayerConfig;

  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;
  private readonly listeners: PlayerEventListener[] = [];
  private readonly moveResult = createMoveResult();
  private readonly wall: WallContact = createWallContact();
  private readonly wallProbe: WallContact = createWallContact();
  private readonly vaultPlan = createVaultPlan();
  private readonly mantlePlan = createMantlePlan();
  private readonly pose = createActionPose();

  // --- derived from the input, refreshed every tick ---
  private lookX = 0;
  private lookZ = -1;
  /** Unit direction the move keys ask for (zero when none are held). */
  private wishX = 0;
  private wishZ = 0;
  /** 0..1 length of the move input. */
  private wishStrength = 0;
  /** -1..1: how much of the move input points forward. */
  private forwardShare = 0;
  private slideHeld = false;

  // --- timers, all in seconds counting down to zero ---
  private jumpBuffer = 0;
  private slideBuffer = 0;
  private interactBuffer = 0;
  private coyoteTimer = 0;
  private landingGrace = 0;
  private slideBoostTimer = 0;
  private actionCooldown = 0;
  private wallJumpGrace = 0;
  private bumpMemory = 0;
  private flowHold = 0;

  /** The current rise came from a jump that can still be cut short by releasing the key. */
  private jumpCutArmed = false;
  /** Slide was pressed in the air and is still held: slide on touchdown. */
  private slideQueued = false;
  private slideTime = 0;
  /** Horizontal speed that air steering may not exceed (speed at take-off, at least `airMaxWishSpeed`). */
  private airSpeedCap = 0;
  /** Part of `eyeHeight` owed to recent steps: positive after stepping down, negative after stepping up. */
  private stepLag = 0;

  // Direction and speed of the latest wall impact (see BUMP_MEMORY_TIME).
  private bumpDirX = 0;
  private bumpDirZ = 0;
  private bumpSpeed = 0;

  // --- wall run ---
  private wallAlongSpeed = 0;
  private wallTargetSpeed = 0;
  private wallRunLimit = 0;
  private wallReleaseTime = 0;
  /** Runs started since the feet last touched the ground. */
  private wallChain = 0;
  // The wall that may not be re-attached to (the one run on last).
  private wallLocked = false;
  private wallLockNormalX = 0;
  private wallLockNormalZ = 0;
  private wallLockPlane = 0;

  // --- vault / mantle ---
  private actionTime = 0;
  private actionDirX = 0;
  private actionDirZ = -1;

  constructor(
    readonly world: CollisionWorld,
    config: PlayerConfig = createPlayerConfig(),
  ) {
    this.config = config;
    this.physics = new PlayerPhysics(world, config);
    this.parkour = new ParkourSystem(world, config);
    this.state = {
      position: new Vector3(),
      prevPosition: new Vector3(),
      velocity: new Vector3(),
      mode: 'air',
      grounded: false,
      sprinting: false,
      crouching: false,
      height: config.standHeight,
      eyeHeight: config.standEyeHeight,
      prevEyeHeight: config.standEyeHeight,
      speed: 0,
      flow: 0,
      wallSide: 0,
      wallNormal: new Vector3(),
      modeTime: 0,
      actionProgress: 0,
      airTime: 0,
      stridePhase: 0,
      context: 'none',
    };
  }

  /** Advances the simulation by exactly `config.fixedDt` seconds. */
  step(input: InputFrame): void {
    const state = this.state;
    const dt = this.config.fixedDt;
    state.prevPosition.copy(state.position);
    state.prevEyeHeight = state.eyeHeight;

    this.readInput(input);
    this.tickTimers(input, dt);
    state.modeTime += dt;
    if (!state.grounded) state.airTime += dt;

    if (state.mode === 'vault' || state.mode === 'mantle') this.stepAction(input, dt);
    else if (state.mode === 'wallrun') this.stepWallRun(input, dt);
    else this.stepLocomotion(input, dt);

    const velocity = state.velocity;
    state.speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (state.grounded) state.airTime = 0;
    this.updateFlow(dt);
    this.updateStride(dt);
    this.updateEyeHeight(dt);
    state.sprinting =
      input.sprint &&
      this.forwardShare >= SPRINT_FORWARD_SHARE &&
      !state.crouching &&
      (state.mode === 'ground' || state.mode === 'air' || state.mode === 'wallrun') &&
      state.speed > (state.grounded ? SPRINT_MIN_GROUND_SPEED : this.config.runSpeed);
    state.context = this.findContext();
  }

  /**
   * Places the player at a spawn point and clears velocity, timers and every movement state.
   * Silent: a slide, wall run, vault or mantle that was under way is dropped without its end event.
   */
  respawn(spawn: SpawnPoint): void {
    const state = this.state;
    const config = this.config;
    state.position.set(spawn.x, spawn.y, spawn.z);
    state.velocity.set(0, 0, 0);
    state.height = config.standHeight;
    state.crouching = false;

    const ground = this.physics.groundBelow(state.position, SPAWN_SNAP_DISTANCE);
    state.grounded = ground !== -Infinity;
    if (state.grounded) state.position.y = ground;
    state.prevPosition.copy(state.position);
    state.mode = state.grounded ? 'ground' : 'air';
    state.sprinting = false;
    state.eyeHeight = config.standEyeHeight;
    state.prevEyeHeight = config.standEyeHeight;
    state.speed = 0;
    state.flow = 0;
    state.wallSide = 0;
    state.wallNormal.set(0, 0, 0);
    state.modeTime = 0;
    state.actionProgress = 0;
    state.airTime = 0;
    state.stridePhase = 0;
    state.context = 'none';

    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.interactBuffer = 0;
    this.coyoteTimer = 0;
    this.landingGrace = 0;
    this.slideBoostTimer = 0;
    this.actionCooldown = 0;
    this.wallJumpGrace = 0;
    this.bumpMemory = 0;
    this.flowHold = 0;
    this.jumpCutArmed = false;
    this.fellOff = false;
    this.slideQueued = false;
    this.slideTime = 0;
    this.airSpeedCap = config.airMaxWishSpeed;
    this.stepLag = 0;
    this.bumpDirX = 0;
    this.bumpDirZ = 0;
    this.bumpSpeed = 0;
    this.wallPressX = 0;
    this.wallPressZ = 0;
    this.deflection = 0;
    this.wallAlongSpeed = 0;
    this.wallTargetSpeed = 0;
    this.wallRunLimit = 0;
    this.wallReleaseTime = 0;
    this.wallChain = 0;
    this.wallLocked = false;
    this.actionTime = 0;
  }

  /** Subscribes to player events. Returns an unsubscribe function. */
  onEvent(listener: PlayerEventListener): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index >= 0) this.listeners.splice(index, 1);
    };
  }

  // ---------------------------------------------------------------- tick setup

  private readInput(input: InputFrame): void {
    this.lookX = -Math.sin(input.yaw);
    this.lookZ = -Math.cos(input.yaw);
    this.slideHeld = input.slideHeld;

    const length = Math.sqrt(input.moveX * input.moveX + input.moveZ * input.moveZ);
    if (!(length >= INPUT_DEADZONE)) {
      this.wishX = 0;
      this.wishZ = 0;
      this.wishStrength = 0;
      this.forwardShare = 0;
      return;
    }
    // Normalised, so holding two keys is not faster than holding one.
    const strafe = input.moveX / length;
    const forward = input.moveZ / length;
    // right = (cos yaw, -sin yaw) = (-lookZ, lookX)
    this.wishX = this.lookX * forward - this.lookZ * strafe;
    this.wishZ = this.lookZ * forward + this.lookX * strafe;
    this.wishStrength = Math.min(1, length);
    this.forwardShare = forward;
  }

  private tickTimers(input: InputFrame, dt: number): void {
    const config = this.config;
    this.jumpBuffer = input.jumpPressed ? config.jumpBufferTime : Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = input.slidePressed ? config.slideBufferTime : Math.max(0, this.slideBuffer - dt);
    this.interactBuffer = input.interactPressed
      ? config.interactBufferTime
      : Math.max(0, this.interactBuffer - dt);
    this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    this.landingGrace = Math.max(0, this.landingGrace - dt);
    this.slideBoostTimer = Math.max(0, this.slideBoostTimer - dt);
    this.actionCooldown = Math.max(0, this.actionCooldown - dt);
    this.wallJumpGrace = Math.max(0, this.wallJumpGrace - dt);
    this.bumpMemory = Math.max(0, this.bumpMemory - dt);
    this.deflection = Math.max(0, this.deflection - dt);

    if (input.slidePressed && !this.state.grounded) this.slideQueued = true;
    if (!input.slideHeld) this.slideQueued = false;
  }

  // ------------------------------------------------- ground / slide / air tick

  private stepLocomotion(input: InputFrame, dt: number): void {
    const state = this.state;
    if (this.interactBuffer > 0 && this.tryInteract()) {
      this.stepAction(input, dt);
      return;
    }
    this.tryJump();
    if (state.mode === 'air' && this.tryAutoMantle()) {
      this.stepAction(input, dt);
      return;
    }
    this.updateStance(input);

    if (state.mode === 'slide') this.steerSlide(dt);
    else if (state.grounded) this.accelerateOnGround(input, dt);
    else this.accelerateInAir(dt);

    this.moveWithGravity(input, dt);

    if (state.mode === 'slide') this.endSlideIfDone(input);
    else if (state.mode === 'air') this.tryStartWallRun();
  }

  /** Jump, coyote jump, slide jump, and the forgiving wall jump just after a wall run. */
  private tryJump(): void {
    if (this.jumpBuffer <= 0) return;
    const state = this.state;
    const config = this.config;

    if (state.mode === 'air' && this.wallJumpGrace > 0) {
      this.wallJump();
      return;
    }
    if (!state.grounded && this.coyoteTimer <= 0) return;
    // No jumping without room to stand up; the press stays buffered until there is.
    if (state.crouching && !this.physics.canGrow(state.position, state.height, config.standHeight)) return;

    const fromSlide = state.mode === 'slide';
    if (fromSlide) this.emit({ type: 'slideEnd' });
    state.height = config.standHeight;
    state.crouching = false;
    // Horizontal velocity is left alone: a sprint jump is long because the speed is kept.
    state.velocity.y = config.jumpSpeed;
    state.grounded = false;
    this.setMode('air');
    this.jumpBuffer = 0;
    this.coyoteTimer = 0;
    this.landingGrace = 0;
    this.jumpCutArmed = true;
    this.fellOff = false;
    this.captureAirSpeedCap();
    this.emit({ type: 'jump', kind: fromSlide ? 'slide' : 'ground' });
  }

  /** Slide start, and standing back up whenever the body is low without needing to be. */
  private updateStance(input: InputFrame): void {
    const state = this.state;
    const config = this.config;

    if (state.crouching && state.mode !== 'slide') {
      // In the air (slid off an edge) the tuck is kept for as long as the key is held.
      const keepLow = state.mode === 'air' && input.slideHeld;
      if (!keepLow && this.physics.canGrow(state.position, state.height, config.standHeight)) {
        state.height = config.standHeight;
        state.crouching = false;
      }
    }

    if (state.mode !== 'ground' || state.crouching) return;
    const wantsSlide = this.slideBuffer > 0 || (this.slideQueued && input.slideHeld);
    const velocity = state.velocity;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (wantsSlide && speed >= config.slideMinSpeed) this.startSlide(speed);
    this.slideQueued = false;
  }

  private startSlide(speed: number): void {
    const state = this.state;
    const config = this.config;
    let slideSpeed = speed;
    if (this.slideBoostTimer <= 0 && speed > 0) {
      // The boost may lift the speed up to slideMaxSpeed, never beyond (and never lowers it).
      slideSpeed = Math.min(speed + config.slideBoost, Math.max(speed, config.slideMaxSpeed));
      const scale = slideSpeed / speed;
      state.velocity.x *= scale;
      state.velocity.z *= scale;
      this.slideBoostTimer = config.slideBoostCooldown;
    }
    state.height = config.slideHeight;
    state.crouching = true;
    this.setMode('slide');
    this.slideTime = 0;
    this.slideBuffer = 0;
    this.slideQueued = false;
    this.emit({ type: 'slideStart', speed: slideSpeed });
  }

  /** Slide velocity: bend the heading toward the view, then let friction eat the speed. */
  private steerSlide(dt: number): void {
    const config = this.config;
    const velocity = this.state.velocity;
    this.slideTime += dt;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (speed < 1e-6) return;

    let dirX = velocity.x / speed;
    let dirZ = velocity.z / speed;
    const dot = dirX * this.lookX + dirZ * this.lookZ;
    if (dot > SLIDE_STEER_MIN_DOT) {
      const cross = dirX * this.lookZ - dirZ * this.lookX;
      const turn = clamp(Math.atan2(cross, dot), -config.slideSteer * dt, config.slideSteer * dt);
      const cos = Math.cos(turn);
      const sin = Math.sin(turn);
      const turnedX = dirX * cos - dirZ * sin;
      dirZ = dirX * sin + dirZ * cos;
      dirX = turnedX;
    }
    const slowed = Math.max(0, speed - config.slideFriction * dt);
    velocity.x = dirX * slowed;
    velocity.z = dirZ * slowed;
  }

  private endSlideIfDone(input: InputFrame): void {
    const state = this.state;
    const config = this.config;
    const velocity = state.velocity;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    const canStand = this.physics.canGrow(state.position, state.height, config.standHeight);
    // Releasing the key under a low obstacle does not end the slide: it carries on until
    // there is room to stand, or until it runs out of speed and becomes a crawl.
    const released = !input.slideHeld && this.slideTime >= config.slideMinTime && canStand;
    if (speed >= config.slideStopSpeed && !released) return;

    this.emit({ type: 'slideEnd' });
    this.setMode('ground');
    if (canStand) {
      state.height = config.standHeight;
      state.crouching = false;
    }
  }

  /**
   * Walls the latest move ran into: the direction (-1 / +1) in which each axis was blocked, 0
   * for none. While the move keys keep pushing that way, the ground model slides the player
   * along the wall instead of steering into it.
   */
  private wallPressX = 0;
  private wallPressZ = 0;
  /**
   * Seconds for which the velocity still counts as what such a wall left of it. Past the end
   * of the wall the body is free again, but for a moment it is still going the way the wall
   * sent it, not the way the player is steering (see `updateActionDirection`).
   */
  private deflection = 0;

  /**
   * Ground velocity. In the open the move keys steer freely. Pressed against a wall, only the
   * share of the input that lies along the wall can move the player: the wish direction and
   * the speed it asks for are projected onto the wall, so the player slides along it at
   * `target x sin(angle off head-on)` and stops dead only when meeting it squarely, or in a
   * corner. Without the projection the model below would treat whatever speed the wall leaves
   * as sideways drift and erase it every tick.
   */
  private accelerateOnGround(input: InputFrame, dt: number): void {
    const config = this.config;
    const target = this.targetSpeed(input);
    const pressingX = this.wallPressX * this.wishX > 0;
    const pressingZ = this.wallPressZ * this.wishZ > 0;
    if (!pressingX && !pressingZ) {
      this.steerOnGround(this.wishX, this.wishZ, target, config.overspeedDecel, dt);
      return;
    }

    // What is left of the unit wish direction along the wall (nothing at all in a corner).
    const alongX = pressingX ? 0 : this.wishX;
    const alongZ = pressingZ ? 0 : this.wishZ;
    const share = Math.abs(alongX) + Math.abs(alongZ);
    // The push spent on the wall grips: speed above what the input still asks for is braked
    // harder the more squarely the player leans in - head-on like letting go of the keys, at a
    // glancing angle as gently as in the open.
    const brake = config.overspeedDecel + (config.groundDecel - config.overspeedDecel) * (1 - share);
    this.steerOnGround(Math.sign(alongX), Math.sign(alongZ), target * share, brake, dt);

    // Keep leaning on the wall with one tick of acceleration, the way a push from rest does:
    // the move tests the wall again, and where the wall ends the player walks on past it.
    const lean = Math.min(config.groundAccel * dt, target);
    const velocity = this.state.velocity;
    if (pressingX) velocity.x = this.wishX * lean;
    if (pressingZ) velocity.z = this.wishZ * lean;
  }

  /**
   * Steers the ground velocity toward a unit wish direction (zero: no input) and a target
   * speed. Works on the velocity relative to the wish direction:
   *  - the sideways part is removed at `turnAccel`, and (when not reversing) fed back into
   *    the forward part, so a turn redirects speed instead of braking;
   *  - below the target speed the player accelerates (hard up to run speed, then the
   *    gentler sprint build-up);
   *  - above it the excess only bleeds away at `excessDecel`: slowly in the open, so speed
   *    earned from a slide, a drop or a wall jump is carried for a while.
   */
  private steerOnGround(wishX: number, wishZ: number, target: number, excessDecel: number, dt: number): void {
    const config = this.config;
    const velocity = this.state.velocity;
    // Just after touchdown friction is relaxed so the landing does not eat the momentum.
    const friction = this.landingGrace > 0 ? config.landingGraceFriction : 1;
    let speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);

    if (wishX === 0 && wishZ === 0) {
      if (speed <= 0) return;
      const slowed = Math.max(0, speed - config.groundDecel * friction * dt);
      velocity.x *= slowed / speed;
      velocity.z *= slowed / speed;
      return;
    }

    let forward = velocity.x * wishX + velocity.z * wishZ;
    const sideX = velocity.x - forward * wishX;
    const sideZ = velocity.z - forward * wishZ;
    const side = Math.sqrt(sideX * sideX + sideZ * sideZ);
    const sideLeft = Math.max(0, side - config.turnAccel * dt);

    if (forward < 0) {
      // Reversing: brake hard first.
      forward = Math.min(0, forward + config.turnAccel * dt);
    } else if (speed > 0) {
      // Up to 60 degrees off the heading all speed is kept; toward 90 degrees less and less.
      const keep = clamp((2 * forward) / speed, 0, 1);
      const redirected = Math.sqrt(Math.max(0, speed * speed - sideLeft * sideLeft));
      forward += (redirected - forward) * keep;
    }
    const sideScale = side > 0 ? sideLeft / side : 0;
    velocity.x = forward * wishX + sideX * sideScale;
    velocity.z = forward * wishZ + sideZ * sideScale;
    if (forward < 0) return;

    speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (speed < target) {
      let gain = 0;
      let timeLeft = dt;
      const quickLimit = Math.min(target, config.runSpeed);
      if (speed < quickLimit) {
        const quickGain = config.groundAccel * dt;
        if (quickGain <= quickLimit - speed) {
          gain = quickGain;
          timeLeft = 0;
        } else {
          gain = quickLimit - speed;
          timeLeft = dt * (1 - gain / quickGain);
        }
      }
      if (timeLeft > 0) gain += Math.min(config.sprintAccel * timeLeft, target - speed - gain);
      // Pushing along the wish direction raises the speed by at most `gain`: no overshoot.
      velocity.x += wishX * gain;
      velocity.z += wishZ * gain;
    } else if (speed > target) {
      const slowed = Math.max(target, speed - excessDecel * friction * dt);
      velocity.x *= slowed / speed;
      velocity.z *= slowed / speed;
    }
  }

  private targetSpeed(input: InputFrame): number {
    const config = this.config;
    const state = this.state;
    let target = config.runSpeed;
    if (state.crouching) {
      target = config.crouchSpeed;
    } else if (input.sprint && this.forwardShare >= SPRINT_FORWARD_SHARE) {
      target = config.sprintSpeed + state.flow * config.flowBonusSpeed;
    } else if (this.forwardShare < 0) {
      target = config.runSpeed * (1 + (config.backpedalScale - 1) * -this.forwardShare);
    }
    return target * this.wishStrength;
  }

  /**
   * Air steering: accelerate toward the wish direction, but never beyond the speed the
   * player took off with. Steering sideways therefore turns the velocity, steering back
   * brakes, and doing nothing changes nothing (no air drag).
   */
  private accelerateInAir(dt: number): void {
    if (this.wishStrength === 0) return;
    const velocity = this.state.velocity;
    const before = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    const gain = this.config.airAccel * this.wishStrength * dt;
    velocity.x += this.wishX * gain;
    velocity.z += this.wishZ * gain;
    const after = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    const limit = Math.max(before, this.airSpeedCap);
    if (after > limit) {
      velocity.x *= limit / after;
      velocity.z *= limit / after;
    }
  }

  /**
   * The body is in the air without having jumped: it ran or slid off an edge, or a vault or a
   * climb let go of it there. Such a fall is still the run it came out of, so the rim of a roof
   * stops it as it stops a walk. A jump is the player's own, rim or not.
   */
  private fellOff = false;

  /** Gravity, variable jump height, the collision move and everything that follows from it. */
  private moveWithGravity(input: InputFrame, dt: number): void {
    const state = this.state;
    const config = this.config;
    const velocity = state.velocity;
    const position = state.position;

    if (this.jumpCutArmed) {
      if (velocity.y <= config.jumpCutSpeed) {
        this.jumpCutArmed = false;
      } else if (!input.jumpHeld) {
        // Variable jump height: letting go early caps the remaining rise.
        velocity.y = config.jumpCutSpeed;
        this.jumpCutArmed = false;
      }
    }

    const walking = state.grounded && velocity.y <= 0;
    const startY = position.y;
    const startVelocityY = velocity.y;
    let dy = 0;
    if (walking) {
      velocity.y = 0;
    } else {
      // Exact for constant acceleration, so a jump arcs the same at any tick rate.
      const endVelocityY = Math.max(-config.terminalSpeed, velocity.y - config.gravity * dt);
      dy = (velocity.y + endVelocityY) * 0.5 * dt;
      velocity.y = endVelocityY;
    }

    const speedBefore = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    const result = this.moveResult;
    this.physics.move(position, velocity.x * dt, dy, velocity.z * dt, state.height, walking, result, walking || this.fellOff);

    const blockedX = result.blockedX ? velocity.x : 0;
    const blockedZ = result.blockedZ ? velocity.z : 0;
    this.wallPressX = Math.sign(blockedX);
    this.wallPressZ = Math.sign(blockedZ);
    if (this.wallPressX * this.wishX > 0 || this.wallPressZ * this.wishZ > 0) this.deflection = DEFLECTION_MEMORY_TIME;
    if (result.blockedX || result.blockedZ) {
      if (result.blockedX) velocity.x = 0;
      if (result.blockedZ) velocity.z = 0;
      this.registerImpact(blockedX, blockedZ, speedBefore);
    }
    if (result.hitCeiling && velocity.y > 0) velocity.y = 0;
    this.absorbStep(result.stepOffset);

    if (walking) {
      if (!result.grounded) this.leaveGround();
    } else if (result.landed) {
      // Impact speed from the height actually fallen this tick (steps taken do not count).
      const fallen = startY - (position.y - result.stepOffset);
      const impact = Math.sqrt(Math.max(0, startVelocityY * startVelocityY + 2 * config.gravity * fallen));
      this.land(Math.min(impact, config.terminalSpeed));
    }
  }

  /** Remembers a wall impact (for the mantle) and reports it when it cost real speed. */
  private registerImpact(blockedX: number, blockedZ: number, speedBefore: number): void {
    const velocity = this.state.velocity;
    const blocked = Math.sqrt(blockedX * blockedX + blockedZ * blockedZ);
    if (blocked > MANTLE_MIN_CLOSING_SPEED) {
      // The heading before the impact (a blocked axis has been zeroed, the other is untouched):
      // a glancing touch must not count as heading straight into the wall.
      this.bumpDirX = (blockedX !== 0 ? blockedX : velocity.x) / speedBefore;
      this.bumpDirZ = (blockedZ !== 0 ? blockedZ : velocity.z) / speedBefore;
      this.bumpSpeed = speedBefore;
      this.bumpMemory = BUMP_MEMORY_TIME;
    }
    const speedLost = speedBefore - Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (speedLost >= this.config.bumpSpeedLoss) {
      this.state.flow = 0;
      this.emit({ type: 'bump', speedLost });
    }
  }

  /** Walked (or slid) off an edge. */
  private leaveGround(): void {
    const state = this.state;
    // A slide that leaves the ground stays tucked in the air, but it is no longer a slide.
    if (state.mode === 'slide') this.emit({ type: 'slideEnd' });
    state.grounded = false;
    this.setMode('air');
    this.coyoteTimer = this.config.coyoteTime;
    this.jumpCutArmed = false;
    this.fellOff = true;
    this.captureAirSpeedCap();
  }

  private land(impact: number): void {
    const state = this.state;
    const config = this.config;
    const velocity = state.velocity;
    velocity.y = 0;
    state.grounded = true;

    const hard = impact >= config.hardLandingSpeed;
    if (hard) {
      velocity.x *= config.hardLandingSlow;
      velocity.z *= config.hardLandingSlow;
      state.flow = 0;
    }
    this.emit({ type: 'land', impact, hard });
    this.touchGround();

    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    if (state.crouching && this.slideHeld && speed >= config.slideStopSpeed) {
      // Came down still tucked from a slide that had left the ground: keep sliding.
      this.setMode('slide');
      this.slideTime = 0;
      this.emit({ type: 'slideStart', speed });
    } else {
      this.setMode('ground');
    }
  }

  /** Bookkeeping shared by every way of arriving on the ground. */
  private touchGround(): void {
    this.landingGrace = this.config.landingGraceTime;
    this.coyoteTimer = 0;
    this.jumpCutArmed = false;
    this.fellOff = false;
    this.wallJumpGrace = 0;
    this.wallChain = 0;
    this.wallLocked = false;
  }

  private captureAirSpeedCap(): void {
    const velocity = this.state.velocity;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    this.airSpeedCap = Math.max(speed, this.config.airMaxWishSpeed);
  }

  // ------------------------------------------------------------------ wall run

  private tryStartWallRun(): void {
    const state = this.state;
    const config = this.config;
    const velocity = state.velocity;
    const position = state.position;
    if (state.airTime < config.wallRunMinAirTime) return;
    // Just off an edge, a late jump press must still be the coyote jump: attaching here would
    // turn that press into a wall jump and throw the player away from the wall into the gap.
    if (this.coyoteTimer > 0) return;
    if (this.forwardShare <= FORWARD_HELD_SHARE) return;
    if (this.wallChain >= config.wallRunMaxChain) return;
    if (velocity.y < -config.wallRunMaxEntryFall) return;

    const probe = this.wallProbe;
    if (!this.parkour.findWallRun(position.x, position.y, position.z, velocity.x, velocity.z, probe)) return;
    if (this.lookX * probe.dirX + this.lookZ * probe.dirZ < WALL_RUN_START_LOOK) return;
    if (this.isLockedWall(probe)) return;
    if (state.crouching) {
      if (!this.physics.canGrow(position, state.height, config.standHeight)) return;
      state.height = config.standHeight;
      state.crouching = false;
    }

    const wall = this.wall;
    wall.normalX = probe.normalX;
    wall.normalZ = probe.normalZ;
    wall.dirX = probe.dirX;
    wall.dirZ = probe.dirZ;
    wall.plane = probe.plane;
    wall.gap = probe.gap;
    wall.side = probe.side;

    // Every further run without touching the ground is shorter and lifts less.
    const chainScale = Math.pow(config.wallRunChainScale, this.wallChain);
    this.wallRunLimit = config.wallRunMaxTime * chainScale;
    this.wallChain++;

    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    this.wallAlongSpeed = velocity.x * wall.dirX + velocity.z * wall.dirZ;
    this.wallTargetSpeed = Math.max(speed, config.wallRunSpeed);
    // A minimum lift gives the run its arc; the cap stops a jump being carried up the wall.
    velocity.y = Math.min(Math.max(velocity.y, config.wallRunEntryLift * chainScale), config.wallRunEntryMaxUp);
    velocity.x = wall.dirX * this.wallAlongSpeed;
    velocity.z = wall.dirZ * this.wallAlongSpeed;

    this.wallReleaseTime = 0;
    this.wallJumpGrace = 0;
    this.coyoteTimer = 0;
    this.jumpCutArmed = false;
    // The wall carries the body from here: wherever the run lets go of it, that is no walk off an edge.
    this.fellOff = false;
    // A run moves the body itself: what the last free move ran into is history by its end.
    this.wallPressX = 0;
    this.wallPressZ = 0;
    state.wallSide = wall.side;
    state.wallNormal.set(wall.normalX, 0, wall.normalZ);
    this.setMode('wallrun');
    this.emit({ type: 'wallRunStart', side: wall.side });
  }

  private isLockedWall(contact: WallContact): boolean {
    return (
      this.wallLocked &&
      contact.normalX === this.wallLockNormalX &&
      contact.normalZ === this.wallLockNormalZ &&
      Math.abs(contact.plane - this.wallLockPlane) < WALL_SAME_PLANE_DISTANCE
    );
  }

  private stepWallRun(input: InputFrame, dt: number): void {
    const state = this.state;
    const config = this.config;
    const wall = this.wall;
    const velocity = state.velocity;
    const position = state.position;

    if (this.jumpBuffer > 0) {
      if (state.modeTime >= config.wallJumpMinTime) {
        this.wallJump();
        this.stepAirborne(input, dt);
        return;
      }
      // Too soon: the run has carried the player nowhere yet, and a leap from here drops short
      // of whatever the wall was meant to cross. The request is kept and honoured in a moment.
      this.jumpBuffer = config.jumpBufferTime;
    }

    this.wallReleaseTime = this.forwardShare > FORWARD_HELD_SHARE ? 0 : this.wallReleaseTime + dt;
    const lookAlong = this.lookX * wall.dirX + this.lookZ * wall.dirZ;
    const timedOut = state.modeTime > this.wallRunLimit;
    const letGo =
      this.wallReleaseTime > config.wallRunReleaseTime ||
      lookAlong < Math.cos((config.wallRunMaxLookAngle * Math.PI) / 180);
    if (timedOut || letGo) {
      this.endWallRun(timedOut);
      this.stepAirborne(input, dt);
      return;
    }

    // Speed along the wall eases up to the run speed (or the speed brought in, if higher).
    this.wallAlongSpeed = Math.min(this.wallTargetSpeed, this.wallAlongSpeed + config.wallRunAccel * dt);
    const along = this.wallAlongSpeed;

    // Light gravity for most of the run, ramping back to full toward the end: a shallow arc.
    const progress = state.modeTime / this.wallRunLimit;
    const ramp = clamp((progress - config.wallRunRampStart) / (1 - config.wallRunRampStart), 0, 1);
    const gravity = config.gravity * (config.wallRunGravityScale + (1 - config.wallRunGravityScale) * ramp);
    const endVelocityY = Math.max(-config.terminalSpeed, velocity.y - gravity * dt);
    const dy = (velocity.y + endVelocityY) * 0.5 * dt;
    velocity.y = endVelocityY;

    // A gentle pull keeps the body at a constant distance from the wall face. Stepping out
    // for a panel that stands proud of the wall has to be done before the body gets there,
    // so that way it is brisk. (Exponential approach: the same path at any tick rate.)
    const offset = wall.gap - config.wallRunGap;
    const steppingOut = offset < 0;
    const holdRate = steppingOut ? WALL_STEP_OUT_RATE : config.wallRunHoldRate;
    const holdLimit = (steppingOut ? WALL_STEP_OUT_MAX_SPEED : config.wallRunHoldMaxSpeed) * dt;
    const pull = clamp(offset * (1 - Math.exp(-holdRate * dt)), -holdLimit, holdLimit);
    const result = this.moveResult;
    this.physics.move(
      position,
      wall.dirX * along * dt - wall.normalX * pull,
      dy,
      wall.dirZ * along * dt - wall.normalZ * pull,
      state.height,
      false,
      result,
      false,
    );
    this.absorbStep(result.stepOffset);
    if (result.hitCeiling && velocity.y > 0) velocity.y = 0;

    const blockedAlong = wall.dirX !== 0 ? result.blockedX : result.blockedZ;
    if (blockedAlong) {
      this.wallAlongSpeed = 0;
      velocity.x = 0;
      velocity.z = 0;
      this.registerImpact(wall.dirX * along, wall.dirZ * along, along);
    } else {
      velocity.x = wall.dirX * along;
      velocity.z = wall.dirZ * along;
    }

    if (result.landed) {
      this.endWallRun(false);
      this.land(Math.min(-endVelocityY, config.terminalSpeed));
      return;
    }
    const wallContinues = this.parkour.probeWall(
      position.x,
      position.y,
      position.z,
      wall.normalX,
      wall.normalZ,
      wall.dirX,
      wall.dirZ,
      wall,
    );
    if (!wallContinues) this.endWallRun(true);
    else if (this.wallAlongSpeed < config.wallRunMinSpeed) this.endWallRun(false);
  }

  /** The rest of a tick for a player who has just come off a wall. */
  private stepAirborne(input: InputFrame, dt: number): void {
    this.accelerateInAir(dt);
    this.moveWithGravity(input, dt);
  }

  /**
   * @param forgiving the run ended on its own (wall ran out, time was up): a jump pressed
   *                  a moment too late still counts as a wall jump.
   */
  private endWallRun(forgiving: boolean): void {
    this.releaseWall();
    if (forgiving) this.wallJumpGrace = this.config.wallJumpGraceTime;
    this.emit({ type: 'wallRunEnd', jumped: false });
  }

  private releaseWall(): void {
    const wall = this.wall;
    // This wall cannot be used again until the feet touch the ground or another wall is run.
    this.wallLocked = true;
    this.wallLockNormalX = wall.normalX;
    this.wallLockNormalZ = wall.normalZ;
    this.wallLockPlane = wall.plane;
    this.state.wallSide = 0;
    this.setMode('air');
    this.captureAirSpeedCap();
  }

  private wallJump(): void {
    const state = this.state;
    const config = this.config;
    const wall = this.wall;
    const fromRun = state.mode === 'wallrun';
    // Speed along the wall is kept; the push is added straight out from the wall.
    state.velocity.set(
      wall.dirX * this.wallAlongSpeed + wall.normalX * config.wallJumpPush,
      config.wallJumpUp,
      wall.dirZ * this.wallAlongSpeed + wall.normalZ * config.wallJumpPush,
    );
    if (fromRun) this.releaseWall();
    else this.captureAirSpeedCap();
    this.jumpBuffer = 0;
    this.wallJumpGrace = 0;
    this.jumpCutArmed = false;
    this.fellOff = false;
    if (fromRun) this.emit({ type: 'wallRunEnd', jumped: true });
    this.emit({ type: 'jump', kind: 'wall' });
  }

  // ------------------------------------------------------------ vault / mantle

  /**
   * Direction a vault would go: where the player is moving when that is roughly where
   * they look, otherwise where they look. Returns the speed carried in that direction.
   */
  private updateActionDirection(): number {
    const state = this.state;
    const velocity = state.velocity;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);
    const alongLook = velocity.x * this.lookX + velocity.z * this.lookZ;
    // Sliding along something the move keys push into is the obstacle's doing, not a heading:
    // the player is still asking to go where they look, over it. That holds for a moment past
    // the end of it too, or a press there would be a hop along the wall over its last corner.
    const deflected = state.mode === 'ground' && this.deflection > 0;
    if (!deflected && speed >= ACTION_MIN_MOVE_SPEED && alongLook >= AXIS_ALIGNMENT * speed) {
      this.actionDirX = velocity.x / speed;
      this.actionDirZ = velocity.z / speed;
      return speed;
    }
    this.actionDirX = this.lookX;
    this.actionDirZ = this.lookZ;
    // Sideways or backward motion is not momentum toward the obstacle.
    return Math.max(0, alongLook);
  }

  private planVaultAhead(): boolean {
    const state = this.state;
    const position = state.position;
    const speed = this.updateActionDirection();
    return this.parkour.planVault(
      position.x,
      position.y,
      position.z,
      this.actionDirX,
      this.actionDirZ,
      speed,
      state.eyeHeight,
      state.grounded,
      this.vaultPlan,
    );
  }

  /**
   * Plans a climb onto a ledge ahead, trying the axis the heading favours first. Only a climb
   * that leads somewhere: the prompt is never an offer to go over a wall with nothing behind it.
   */
  private planClimbAhead(): boolean {
    const position = this.state.position;
    const plan = this.mantlePlan;
    const dirX = this.actionDirX;
    const dirZ = this.actionDirZ;
    const xFirst = Math.abs(dirX) >= Math.abs(dirZ);
    for (let attempt = 0; attempt < 2; attempt++) {
      const alongX = xFirst === (attempt === 0);
      const component = alongX ? dirX : dirZ;
      if (Math.abs(component) < AXIS_ALIGNMENT) continue;
      const axisX = alongX ? Math.sign(component) : 0;
      const axisZ = alongX ? 0 : Math.sign(component);
      if (
        this.parkour.planMantle(position.x, position.y, position.z, axisX, axisZ, this.state.speed, plan) &&
        this.parkour.mantleHasLanding(plan)
      ) {
        return true;
      }
    }
    return false;
  }

  /** The interact key: vault what can be vaulted, otherwise climb what can be climbed. */
  private tryInteract(): boolean {
    if (this.planVaultAhead()) {
      this.startVault();
      return true;
    }
    if (this.planClimbAhead()) {
      this.startMantle();
      return true;
    }
    return false;
  }

  private findContext(): ContextAction {
    const mode = this.state.mode;
    if (mode !== 'ground' && mode !== 'slide' && mode !== 'air') return 'none';
    if (this.planVaultAhead()) return 'vault';
    return this.planClimbAhead() ? 'climb' : 'none';
  }

  /**
   * Ledge recovery: while airborne and heading (or pushing) into a wall whose top is
   * within reach, grab it - unless the current arc gets the feet up there anyway.
   */
  private tryAutoMantle(): boolean {
    const velocity = this.state.velocity;
    if (this.actionCooldown > 0 || velocity.y < -this.config.mantleMaxFallSpeed) return false;
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.z * velocity.z);

    let tried = -1;
    for (let attempt = 0; attempt < 2; attempt++) {
      let best = -1;
      let bestIntent = MANTLE_MIN_INTENT;
      for (let i = 0; i < 4; i++) {
        if (i === tried) continue;
        const intent = this.mantleIntent(AXIS_X[i], AXIS_Z[i], speed);
        if (intent > bestIntent) {
          bestIntent = intent;
          best = i;
        }
      }
      if (best < 0) return false;
      tried = best;
      if (this.tryMantleAlong(AXIS_X[best], AXIS_Z[best], speed)) return true;
    }
    return false;
  }

  /** 0..1: how clearly the player is heading into a wall that faces against this axis direction. */
  private mantleIntent(axisX: number, axisZ: number, speed: number): number {
    const velocity = this.state.velocity;
    let intent = 0;
    if (this.wishStrength > 0) {
      intent = this.wishX * axisX + this.wishZ * axisZ;
      if (intent < MANTLE_STEER_AWAY) return 0;
    }
    const closing = velocity.x * axisX + velocity.z * axisZ;
    if (closing > MANTLE_MIN_CLOSING_SPEED) intent = Math.max(intent, closing / speed);
    // Having just hit the wall counts too: the impact took the closing speed away.
    if (this.bumpMemory > 0) intent = Math.max(intent, this.bumpDirX * axisX + this.bumpDirZ * axisZ);
    return intent;
  }

  private tryMantleAlong(axisX: number, axisZ: number, speed: number): boolean {
    const state = this.state;
    const config = this.config;
    const position = state.position;
    const velocity = state.velocity;
    const plan = this.mantlePlan;
    // A wall met a moment ago took the closing speed away: the climb keeps its share of that.
    const approachSpeed = this.bumpMemory > 0 ? Math.max(speed, this.bumpSpeed) : speed;
    if (!this.parkour.planMantle(position.x, position.y, position.z, axisX, axisZ, approachSpeed, plan)) return false;
    // This grab is a recovery nobody pressed a key for: it never lifts the body over a wall
    // with nothing behind it (the parapet beside a take-off, met by a jump pressed too early).
    if (!this.parkour.mantleHasFooting(plan)) return false;

    // Feet at or above this height get onto the ledge without help (step-up).
    const clearHeight = plan.endY - config.stepHeight;
    const closing = velocity.x * axisX + velocity.z * axisZ;
    if (closing > MANTLE_MIN_CLOSING_SPEED) {
      const timeToWall = plan.wallGap / closing;
      const feetAtWall =
        position.y + velocity.y * timeToWall - 0.5 * config.gravity * timeToWall * timeToWall;
      if (feetAtWall >= clearHeight + MANTLE_CLEAR_MARGIN) return false;
    } else {
      if (plan.wallGap > MANTLE_PRESS_GAP) return false;
      const apex = velocity.y > 0 ? position.y + (velocity.y * velocity.y) / (2 * config.gravity) : position.y;
      if (apex >= clearHeight + MANTLE_APEX_MARGIN) return false;
    }

    this.startMantle();
    return true;
  }

  private startVault(): void {
    const state = this.state;
    const plan = this.vaultPlan;
    if (state.mode === 'slide') this.emit({ type: 'slideEnd' });
    this.beginAction('vault');
    state.velocity.set(plan.dirX * plan.exitSpeed, 0, plan.dirZ * plan.exitSpeed);
    this.emit({ type: 'vaultStart', kind: plan.kind, duration: plan.duration });
  }

  private startMantle(): void {
    const state = this.state;
    const plan = this.mantlePlan;
    if (state.mode === 'slide') this.emit({ type: 'slideEnd' });
    this.beginAction('mantle');
    state.height = this.config.standHeight;
    state.velocity.set(0, 0, 0);
    this.emit({ type: 'mantleStart', duration: plan.duration, height: plan.height });
  }

  private beginAction(mode: 'vault' | 'mantle'): void {
    const state = this.state;
    state.grounded = false;
    state.crouching = false;
    state.actionProgress = 0;
    this.setMode(mode);
    this.actionTime = 0;
    this.stepLag = 0;
    // The scripted path leaves the wall behind: it is no longer something to slide along.
    this.wallPressX = 0;
    this.wallPressZ = 0;
    this.interactBuffer = 0;
    this.jumpBuffer = 0;
    this.coyoteTimer = 0;
    this.wallJumpGrace = 0;
    this.jumpCutArmed = false;
  }

  /**
   * Plays back the scripted path of the current vault or mantle. A path does not last a
   * whole number of ticks: what is left of the tick it ends in is spent moving on at the
   * exit velocity, or every vault and climb would end with part of a tick standing still.
   */
  private stepAction(input: InputFrame, dt: number): void {
    const state = this.state;
    const pose = this.pose;
    this.actionTime += dt;

    if (state.mode === 'vault') {
      const plan = this.vaultPlan;
      const progress = Math.min(1, this.actionTime / plan.duration);
      this.parkour.sampleVault(plan, progress, pose);
      state.position.set(pose.x, pose.y, pose.z);
      state.height = pose.height;
      state.eyeHeight = pose.eyeHeight;
      state.actionProgress = progress;
      if (progress >= 1) {
        this.finishVault();
        this.moveWithGravity(input, this.actionTime - plan.duration);
      }
    } else {
      const plan = this.mantlePlan;
      const progress = Math.min(1, this.actionTime / plan.duration);
      this.parkour.sampleMantle(plan, progress, pose);
      state.position.set(pose.x, pose.y, pose.z);
      state.actionProgress = progress;
      if (progress >= 1) {
        this.finishMantle();
        this.moveWithGravity(input, this.actionTime - plan.duration);
      }
    }
  }

  private finishVault(): void {
    const state = this.state;
    const config = this.config;
    const plan = this.vaultPlan;
    state.height = plan.endHeight;
    state.crouching = plan.endHeight < config.standHeight;
    state.eyeHeight = plan.eyeEnd;
    // Momentum is kept: out of the vault at the speed it was entered with (or the minimum).
    state.velocity.set(plan.dirX * plan.exitSpeed, plan.exitVelocityY, plan.dirZ * plan.exitSpeed);
    this.finishAction();
    this.emit({ type: 'vaultEnd' });
  }

  private finishMantle(): void {
    const state = this.state;
    const plan = this.mantlePlan;
    // The speed the path itself arrives with: the plan shaped its last step to end at it.
    state.velocity.set(plan.axisX * plan.exitSpeed, 0, plan.axisZ * plan.exitSpeed);
    this.finishAction();
    this.emit({ type: 'mantleEnd' });
  }

  /** Hands a finished vault or mantle back to the normal movement modes. */
  private finishAction(): void {
    const state = this.state;
    state.actionProgress = 0;
    this.actionCooldown = this.config.mantleCooldown;
    const ground = state.velocity.y <= 0 ? this.physics.groundBelow(state.position, this.config.groundProbe) : -Infinity;
    if (ground !== -Infinity) {
      state.position.y = ground;
      state.velocity.y = 0;
      state.grounded = true;
      this.setMode('ground');
      this.touchGround();
    } else {
      state.grounded = false;
      this.setMode('air');
      this.fellOff = true;
      this.captureAirSpeedCap();
    }
  }

  // ------------------------------------------------------ flow, stride and eye

  private updateFlow(dt: number): void {
    const state = this.state;
    const config = this.config;
    if (state.mode === 'vault' || state.mode === 'mantle') {
      // A vault or a climb is part of the run, not a break in it: the meter waits, and keeps
      // waiting for a moment afterwards so the speed the move cost can be made up.
      this.flowHold = config.flowHoldTime;
    } else if (state.speed > config.flowMinSpeed) {
      state.flow = Math.min(1, state.flow + dt / config.flowGainTime);
    } else if (this.flowHold > 0) {
      this.flowHold -= dt;
    } else {
      state.flow = Math.max(0, state.flow - dt / config.flowDrainTime);
    }
  }

  /** Advances the stride and emits one footstep per PI of phase. Strides lengthen with speed. */
  private updateStride(dt: number): void {
    const state = this.state;
    const config = this.config;
    const running = (state.mode === 'ground' && state.grounded) || state.mode === 'wallrun';
    if (!running || state.speed < STRIDE_MIN_SPEED) return;

    const strideLength = config.strideBase + config.stridePerSpeed * state.speed;
    const before = state.stridePhase;
    let phase = before + (Math.PI * state.speed * dt) / strideLength;
    const step = Math.floor(phase / Math.PI);
    if (step > Math.floor(before / Math.PI)) {
      this.emit({ type: 'footstep', foot: step % 2 === 0 ? 0 : 1, speed: state.speed });
    }
    if (phase >= 2 * Math.PI) phase -= 2 * Math.PI;
    state.stridePhase = phase;
  }

  /**
   * A step up or down moves the feet instantly; shifting the eye the other way keeps the
   * view where it was, and the eye smoothing then eases it back. Stairs feel like a ramp.
   */
  private absorbStep(offset: number): void {
    if (offset === 0) return;
    const state = this.state;
    // The offset owed to steps is capped: on steep stairs taken at speed the eye follows
    // closely instead of trailing ever further behind the body.
    const lag = clamp(this.stepLag - offset, -EYE_MAX_STEP_LAG, EYE_MAX_STEP_LAG);
    let eye = state.eyeHeight + (lag - this.stepLag);
    const boxTop = state.height - EYE_TOP_MARGIN;
    // Stepping down lifts the eye above the box for a moment: fine as long as nothing is there.
    if (
      eye > boxTop &&
      eye > state.eyeHeight &&
      !this.physics.canGrow(state.position, state.height, eye + EYE_TOP_MARGIN)
    ) {
      eye = Math.max(boxTop, state.eyeHeight);
    }
    eye = Math.max(eye, EYE_MIN_HEIGHT);
    this.stepLag += eye - state.eyeHeight;
    state.eyeHeight = eye;
  }

  private updateEyeHeight(dt: number): void {
    const state = this.state;
    const config = this.config;
    // A vault drives the eye along its own path.
    if (state.mode === 'vault') return;

    const target = state.crouching ? config.slideEyeHeight : config.standEyeHeight;
    let rate = config.eyeHeightRate;
    const boxTop = state.height - EYE_TOP_MARGIN;
    if (state.eyeHeight > boxTop) {
      // The box is already low but the eye is still coming down (slide start): it must be
      // under any ceiling before the body gets there.
      const position = state.position;
      const velocity = state.velocity;
      const reach = state.eyeHeight + EYE_TOP_MARGIN;
      if (!this.physics.canGrow(position, state.height, reach)) {
        state.eyeHeight = boxTop;
        this.stepLag = 0;
      } else if (
        !this.physics.isBoxFree(
          position.x + velocity.x * EYE_LOOK_AHEAD,
          position.y + state.height,
          position.z + velocity.z * EYE_LOOK_AHEAD,
          reach - state.height,
        )
      ) {
        rate *= EYE_HURRY;
      }
    }
    // Two parts: the stance height eases toward its target, the offset left by steps fades faster.
    const lag = this.stepLag * Math.exp(-EYE_STEP_RATE * dt);
    const stance = state.eyeHeight - this.stepLag;
    state.eyeHeight = stance + (target - stance) * (1 - Math.exp(-rate * dt)) + lag;
    this.stepLag = lag;
  }

  // ------------------------------------------------------------------- helpers

  private setMode(mode: MoveMode): void {
    const state = this.state;
    if (state.mode === mode) return;
    state.mode = mode;
    state.modeTime = 0;
  }

  private emit(event: PlayerEvent): void {
    const listeners = this.listeners;
    for (let i = 0; i < listeners.length; i++) listeners[i](event);
  }
}
