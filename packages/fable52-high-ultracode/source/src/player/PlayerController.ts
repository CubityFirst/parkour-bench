/**
 * The runner's state machine. It turns one InputFrame per fixed step into
 * movement by combining the kinematic body (PlayerPhysics) with the parkour
 * moves (ParkourSystem), and it owns what the rest of the game sees: the live
 * PlayerSnapshot and the queue of PlayerEvents.
 *
 * States: ground, air, slide, crouch, wallrun, vault, mantle (see MoveState).
 *
 * Pure TypeScript (no three.js, no DOM): the same code runs in the browser
 * and in the Node tests.
 */
import type { InputFrame, MoveState, PlayerEvent, PlayerSnapshot, SpawnPoint, Vec3Like } from '../core/types';
import type { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem, sampleScriptedMove } from './ParkourSystem';
import type { ScriptedMove } from './ParkourSystem';
import { PlayerPhysics, accelerateAir, accelerateGround, applyFriction } from './PlayerPhysics';
import { TUNING } from './Tuning';
import type { Tuning } from './Tuning';

/** Input below this magnitude counts as "no movement input". */
const INPUT_DEADZONE = 0.05;
/** Sprint needs the wish direction to point at least this much along the view direction. */
const SPRINT_MIN_FORWARD = 0.7;
/**
 * A wall jump can fire only this long after attaching. Presses before that are
 * dropped (not buffered): they are the take-off press arriving a moment late,
 * or a nervous double tap, and a wall jump right at the start of a wall run
 * throws away the run the player just set up. (A later press is dropped too
 * where it would waste a safe crossing: see ParkourSystem.wallJumpWastesCrossing.)
 */
const WALL_JUMP_MIN_TIME = 0.25;
/** The eye stays at least this far below a ceiling over the player's head. */
const EYE_CEILING_MARGIN = 0.12;
/** After a vault / mantle ends this close above a floor, the player is put straight onto it. */
const SCRIPTED_END_SNAP = 0.12;
/** Deceleration of a crouched player who is still faster than crouch speed (m/s^2). */
const CROUCH_OVERSPEED_DECAY = 12;
/** An automatic mantle needs the stick to point at least this much into the wall when the body is not already pushing into it. */
const MANTLE_STEER_THRESHOLD = 0.5;
/** A press of E can start a vault in a direction up to roughly 60 degrees off the travel direction. */
const VAULT_MIN_ALIGNMENT = 0.5;
/** With no keys held, a jump still grabs the ledge of a wall the body rests against when the view is within ~35 degrees of square to it. */
const MANTLE_FACING_MIN = 0.8;
/**
 * The vault prompt shows this long before a runner comes within vault reach,
 * so there is time to react at a sprint. Shorter than interactBufferTime: E
 * pressed the moment the prompt appears is still buffered when reach comes.
 */
const VAULT_PROMPT_LEAD_TIME = 0.3;
/** How far the head rises above its standing height in the middle of a vault. */
const VAULT_HEAD_ARC = 0.12;
/**
 * Catching a ledge out of a fall: the eye keeps (up to this much of) its downward
 * speed for a moment and is then pulled up by a critically damped spring (rad/s),
 * so the view decelerates into the climb instead of reversing within one frame.
 * The dip is at most CATCH_SAG_MAX_SPEED / (e * CATCH_SAG_SPRING) = 0.22 m deep.
 */
const CATCH_SAG_MAX_SPEED = 12;
const CATCH_SAG_SPRING = 20;

export class PlayerController {
  /** One live object, mutated in place each step. Treat as read-only. */
  readonly snapshot: PlayerSnapshot;
  /**
   * Exact point where the feet touched down at the latest landing (dt
   * independent, unlike the position at the end of the landing step).
   * Used by the tests and the capability measurements.
   */
  readonly lastLandingPoint: Vec3Like = { x: 0, y: 0, z: 0 };

  private readonly tuning: Tuning;
  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;
  private events: PlayerEvent[] = [];

  private state: MoveState = 'air';
  private stateTime = 0;

  // --- Timers (seconds, counting down unless noted) --------------------------
  private jumpBufferTimer = 0;
  private interactBufferTimer = 0;
  private coyoteTimer = 0;
  private landingGraceTimer = 0;

  // --- Jump / air bookkeeping -------------------------------------------------
  /** What kind of jump a coyote jump would be (the surface that was just left). */
  private coyoteKind: 'ground' | 'slide' = 'ground';
  /** True while the current rise came from a jump that can still be cut short by releasing the button. */
  private jumpCutAvailable = false;
  /** Air control can never build more horizontal speed than this (max of takeoff speed and airMaxSpeed). */
  private airSpeedCap: number;
  /** The slide key was pressed (or is held in the air) and has not started a slide yet. */
  private slideRequested = false;
  private sprinting = false;

  // --- Scripted move (vault / mantle) ----------------------------------------
  private scripted: ScriptedMove | null = null;
  private scriptedTime = 0;

  // --- Camera height ----------------------------------------------------------
  /** Eye height for the current stance, eased between stand / slide / vault. */
  private stanceEyeHeight: number;
  /** Rate of change of `stanceEyeHeight` (it follows its target on a critically damped spring). */
  private stanceEyeVelocity = 0;
  /** What is left of the stance offset the player had when a vault began (decays during the vault). */
  private vaultEyeError = 0;
  /** Short dip of the eye when the hands catch a ledge out of a fall, and its rate of change. */
  private catchOffset = 0;
  private catchVelocity = 0;
  /** Fall speed (negative) of a ledge catch whose first climbing step has not run yet. */
  private catchFallSpeed = 0;
  /** Offset that hides the instant height change of a step-up / step-down, decays to zero. */
  private stepEyeOffset = 0;

  // --- Footsteps --------------------------------------------------------------
  private strideDistance = 0;
  private nextFoot: 0 | 1 = 0;

  // --- Scratch ----------------------------------------------------------------
  private wishX = 0;
  private wishZ = 0;
  private wishMagnitude = 0;
  private wishForward = 0;
  private readonly scratchPoint: Vec3Like = { x: 0, y: 0, z: 0 };

  constructor(world: CollisionWorld, tuning: Tuning = TUNING) {
    this.tuning = tuning;
    this.physics = new PlayerPhysics(world, tuning);
    this.parkour = new ParkourSystem(world, this.physics, tuning);
    this.airSpeedCap = tuning.airMaxSpeed;
    this.stanceEyeHeight = tuning.standEyeHeight;
    this.snapshot = {
      position: { x: 0, y: 0, z: 0 },
      prevPosition: { x: 0, y: 0, z: 0 },
      velocity: { x: 0, y: 0, z: 0 },
      yaw: 0,
      pitch: 0,
      state: 'air',
      stateTime: 0,
      grounded: false,
      height: tuning.standHeight,
      eyeHeight: tuning.standEyeHeight,
      prevEyeHeight: tuning.standEyeHeight,
      speed: 0,
      sprinting: false,
      wallSide: 0,
      wallNormal: { x: 0, y: 0, z: 0 },
      actionProgress: 0,
      actionHeight: 0,
      stride: 0,
      canVault: false,
    };
  }

  /** How often the physics safety net had to push the body out of geometry. Stays 0 in normal play; read by the tests. */
  get depenetrationCount(): number {
    return this.physics.depenetrationCount;
  }

  /** Returns the events since the last drain and clears the queue. */
  drainEvents(): PlayerEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  /** Teleports to a spawn point and resets every bit of movement state. */
  respawn(spawn: SpawnPoint): void {
    const t = this.tuning;
    // Close whatever was going on, so loops (slide sound, wall-run tilt) are released.
    if (this.state === 'slide') this.events.push({ type: 'slideEnd' });
    else if (this.state === 'wallrun') this.events.push({ type: 'wallrunEnd' });
    else if (this.state === 'vault') this.events.push({ type: 'vaultEnd' });
    else if (this.state === 'mantle') this.events.push({ type: 'mantleEnd' });

    const physics = this.physics;
    physics.position.x = spawn.position[0];
    physics.position.y = spawn.position[1];
    physics.position.z = spawn.position[2];
    physics.velocity.x = 0;
    physics.velocity.y = 0;
    physics.velocity.z = 0;
    physics.height = t.standHeight;
    this.parkour.reset();

    this.jumpBufferTimer = 0;
    this.interactBufferTimer = 0;
    this.coyoteTimer = 0;
    this.landingGraceTimer = 0;
    this.coyoteKind = 'ground';
    this.jumpCutAvailable = false;
    this.airSpeedCap = t.airMaxSpeed;
    this.slideRequested = false;
    this.sprinting = false;
    this.scripted = null;
    this.scriptedTime = 0;
    this.stanceEyeHeight = t.standEyeHeight;
    this.stanceEyeVelocity = 0;
    this.vaultEyeError = 0;
    this.catchOffset = 0;
    this.catchVelocity = 0;
    this.catchFallSpeed = 0;
    this.stepEyeOffset = 0;
    this.strideDistance = 0;
    this.nextFoot = 0;

    // Spawn points sit on a floor; if there is one right below, start grounded.
    const onGround = physics.snapToGround(0.1);
    physics.stepDelta = 0;
    this.state = onGround ? 'ground' : 'air';
    this.stateTime = 0;

    const s = this.snapshot;
    s.yaw = spawn.yaw;
    s.pitch = 0;
    s.stride = 0;
    s.actionProgress = 0;
    s.actionHeight = 0;
    s.canVault = false;
    this.lastLandingPoint.x = physics.position.x;
    this.lastLandingPoint.y = physics.position.y;
    this.lastLandingPoint.z = physics.position.z;
    this.writeSnapshot();
    s.eyeHeight = t.standEyeHeight;
    s.prevEyeHeight = s.eyeHeight;
    s.prevPosition.x = s.position.x;
    s.prevPosition.y = s.position.y;
    s.prevPosition.z = s.position.z;

    this.events.push({ type: 'respawn' });
  }

  /** Advances the simulation by ONE fixed step. */
  step(dt: number, input: InputFrame): void {
    if (!(dt > 0)) return;
    const t = this.tuning;
    const s = this.snapshot;
    const physics = this.physics;

    // Remember where we were, for render interpolation.
    s.prevPosition.x = s.position.x;
    s.prevPosition.y = s.position.y;
    s.prevPosition.z = s.position.z;
    s.prevEyeHeight = s.eyeHeight;
    s.yaw = input.yaw;
    s.pitch = input.pitch;

    // --- Timers and buffered presses -----------------------------------------
    this.stateTime += dt;
    this.parkour.tick(dt);
    if (this.coyoteTimer > 0) this.coyoteTimer -= dt;
    if (this.landingGraceTimer > 0) this.landingGraceTimer -= dt;
    this.jumpBufferTimer = input.jumpPressed ? t.jumpBufferTime : this.jumpBufferTimer - dt;
    this.interactBufferTimer = input.interactPressed ? t.interactBufferTime : this.interactBufferTimer - dt;
    if (input.slidePressed) this.slideRequested = true;
    if (!input.slideHeld && !input.slidePressed) this.slideRequested = false;

    this.computeWish(input);

    const startX = physics.position.x;
    const startZ = physics.position.z;

    // --- State machine --------------------------------------------------------
    // A state that hands over to another one inside the same step (jumping off
    // the ground, a wall run that ends...) calls the next state's update
    // directly, so no step is ever lost in a transition.
    switch (this.state) {
      case 'ground':
      case 'crouch':
        this.updateGround(dt, input);
        break;
      case 'slide':
        this.updateSlide(dt, input);
        break;
      case 'air':
        this.updateAir(dt, input);
        break;
      case 'wallrun':
        this.updateWallRun(dt, input);
        break;
      case 'vault':
      case 'mantle':
        this.updateScripted(dt);
        break;
    }

    // Safety net; never needed by normal movement (the tests assert it stays idle).
    if (this.state !== 'vault' && this.state !== 'mantle') physics.resolvePenetration();

    // --- Footsteps and stride --------------------------------------------------
    const travelled = Math.hypot(physics.position.x - startX, physics.position.z - startZ);
    this.updateStride(travelled);

    this.updateEyeHeight(dt);
    // The prompt: E would vault right now, or (from the ground) climb the ledge ahead,
    // or a runner is about to come within reach of a vault (E pressed now is buffered
    // until then). In the air E can also grab a ledge early or hop onto a roof edge,
    // but that is not worth a prompt: the ledge grab happens by itself on contact.
    const interactMove = this.planInteractMove();
    if (interactMove) {
      s.canVault = this.state === 'ground' || (interactMove.kind === 'vault' && !interactMove.onto);
    } else {
      s.canVault = this.state === 'ground' && this.isVaultComingUp();
    }
    this.writeSnapshot();
  }

  // ---------------------------------------------------------------------------
  // Input helpers
  // ---------------------------------------------------------------------------

  /** Wish direction in world space from the move axes and the view yaw. */
  private computeWish(input: InputFrame): void {
    const sinYaw = Math.sin(input.yaw);
    const cosYaw = Math.cos(input.yaw);
    // forward = (-sin, -cos), right = (cos, -sin)
    let x = -sinYaw * input.moveZ + cosYaw * input.moveX;
    let z = -cosYaw * input.moveZ - sinYaw * input.moveX;
    const length = Math.hypot(x, z);
    if (length < INPUT_DEADZONE) {
      this.wishX = 0;
      this.wishZ = 0;
      this.wishMagnitude = 0;
      this.wishForward = 0;
      return;
    }
    x /= length;
    z /= length;
    this.wishX = x;
    this.wishZ = z;
    this.wishMagnitude = Math.min(1, length);
    this.wishForward = x * -sinYaw + z * -cosYaw;
  }

  private setState(next: MoveState): void {
    if (this.state === next) return;
    this.state = next;
    this.stateTime = 0;
  }

  // ---------------------------------------------------------------------------
  // Ground / crouch
  // ---------------------------------------------------------------------------

  private updateGround(dt: number, input: InputFrame): void {
    const t = this.tuning;
    const physics = this.physics;
    const v = physics.velocity;
    const crouching = this.state === 'crouch';
    this.parkour.onGrounded();
    v.y = 0;

    // Crouch ends as soon as the key is up and there is room to stand.
    if (crouching && !input.slideHeld && physics.canFit(t.standHeight)) {
      physics.height = t.standHeight;
      this.setState('ground');
      this.updateGround(dt, input);
      return;
    }

    // E: vault / mantle.
    if (!crouching && this.interactBufferTimer > 0 && this.tryStartInteractMove(dt)) return;

    // Jump (needs headroom when crouched under something).
    if (this.jumpBufferTimer > 0 && (!crouching || physics.canFit(t.standHeight))) {
      physics.height = t.standHeight;
      this.startJump('ground');
      this.updateAir(dt, input);
      return;
    }

    if (!crouching) {
      // Slide: a fresh press of the key at running speed.
      if (this.slideRequested && input.slideHeld && this.parkour.canStartSlide()) {
        this.startSlide();
        this.updateSlide(dt, input);
        return;
      }
      // Holding the key while slow: crouch (lets the player get under a duct without a run-up).
      if (input.slideHeld && Math.hypot(v.x, v.z) < t.slideMinStartSpeed) {
        physics.height = t.slideHeight;
        this.setState('crouch');
        this.updateGround(dt, input);
        return;
      }
    }

    // --- Horizontal velocity --------------------------------------------------
    this.sprinting =
      !crouching && this.wishMagnitude > 0 && input.sprint && this.wishForward >= SPRINT_MIN_FORWARD;
    const maxSpeed = crouching ? t.crouchSpeed : this.sprinting ? t.sprintSpeed : t.walkSpeed;
    // Right after a landing friction is reduced, so the landing keeps its flow.
    const grace = this.landingGraceTimer > 0 ? t.landingGraceFriction : 1;
    // Pushing into a wall means "run along it": only the part of the wish that
    // points along the wall counts, so the speed along it is what the angle
    // gives (full when grazing it, a crawl when nearly facing it).
    const wishScale = this.projectWishAlongWalls();
    if (wishScale > 0) {
      const overspeedDecay = (crouching ? CROUCH_OVERSPEED_DECAY : t.overspeedDecay) * grace;
      accelerateGround(
        v,
        this.wishX,
        this.wishZ,
        maxSpeed * this.wishMagnitude * wishScale,
        dt,
        t.groundAccel,
        t.sprintAccel,
        t.walkSpeed,
        overspeedDecay,
      );
    } else {
      applyFriction(v, t.groundFriction * grace, dt);
    }

    // --- Move, step, stay on the ground ----------------------------------------
    physics.cornerAssistMinHeight = 0;
    physics.move(v.x * dt, 0, v.z * dt, true, false);
    this.absorbWallHits();
    const grounded = physics.snapToGround(t.stepHeight);
    // Step-ups and step-downs move the feet instantly; the eye catches up smoothly.
    this.stepEyeOffset -= physics.stepDelta;

    if (!grounded) {
      // Walked off an edge.
      if (crouching && physics.canFit(t.standHeight)) physics.height = t.standHeight;
      this.leaveGround('ground');
    }
  }

  /**
   * Removes from the wish direction the components that push straight into a
   * wall the body is touching, and re-normalizes it. Returns how much of the
   * wish is left (1 = untouched, 0 = pushing squarely into a wall or no input).
   */
  private projectWishAlongWalls(): number {
    if (this.wishMagnitude <= 0) return 0;
    const physics = this.physics;
    let x = this.wishX;
    let z = this.wishZ;
    if (x !== 0 && physics.touchesWall(x > 0 ? 1 : -1, 0)) x = 0;
    if (z !== 0 && physics.touchesWall(0, z > 0 ? 1 : -1)) z = 0;
    const length = Math.hypot(x, z);
    if (length < INPUT_DEADZONE) return 0;
    this.wishX = x / length;
    this.wishZ = z / length;
    return length;
  }

  /** Removes the velocity component that pushes into a wall the latest move ran into. */
  private absorbWallHits(): void {
    const physics = this.physics;
    const v = physics.velocity;
    if (physics.blockedX !== 0 && v.x * physics.blockedX > 0) v.x = 0;
    if (physics.blockedZ !== 0 && v.z * physics.blockedZ > 0) v.z = 0;
  }

  /** Grounded -> airborne without a jump (ran or slid off an edge): coyote time starts. */
  private leaveGround(from: 'ground' | 'slide'): void {
    const v = this.physics.velocity;
    this.coyoteTimer = this.tuning.coyoteTime;
    this.coyoteKind = from;
    this.jumpCutAvailable = false;
    this.airSpeedCap = Math.max(this.tuning.airMaxSpeed, Math.hypot(v.x, v.z));
    this.setState('air');
  }

  private startJump(kind: 'ground' | 'slide'): void {
    const t = this.tuning;
    const v = this.physics.velocity;
    v.y = t.jumpSpeed;
    this.jumpBufferTimer = 0;
    this.coyoteTimer = 0;
    this.landingGraceTimer = 0;
    this.jumpCutAvailable = true;
    this.airSpeedCap = Math.max(t.airMaxSpeed, Math.hypot(v.x, v.z));
    this.events.push({ type: 'jump', kind });
    this.setState('air');
  }

  // ---------------------------------------------------------------------------
  // Slide
  // ---------------------------------------------------------------------------

  private startSlide(): void {
    this.parkour.beginSlide();
    this.slideRequested = false;
    this.sprinting = false;
    this.events.push({ type: 'slideStart' });
    this.setState('slide');
  }

  private updateSlide(dt: number, input: InputFrame): void {
    const t = this.tuning;
    const physics = this.physics;
    const v = physics.velocity;
    this.parkour.onGrounded();
    v.y = 0;

    // Jump out of the slide: keeps the slide's speed. Needs room to stand up.
    if (this.jumpBufferTimer > 0 && physics.canFit(t.standHeight)) {
      this.parkour.endSlide();
      this.events.push({ type: 'slideEnd' });
      physics.height = t.standHeight;
      this.startJump('slide');
      this.updateAir(dt, input);
      return;
    }

    this.parkour.updateSlide(dt, this.wishX, this.wishZ, this.wishMagnitude > 0);
    physics.cornerAssistMinHeight = 0;
    physics.move(v.x * dt, 0, v.z * dt, true, false);
    this.absorbWallHits();
    const grounded = physics.snapToGround(t.stepHeight);
    // Step-ups and step-downs move the feet instantly; the eye catches up smoothly.
    this.stepEyeOffset -= physics.stepDelta;

    if (!grounded) {
      // Slid off an edge: becomes a fall, standing up if there is room.
      this.parkour.endSlide();
      this.events.push({ type: 'slideEnd' });
      if (physics.canFit(t.standHeight)) physics.height = t.standHeight;
      this.leaveGround('slide');
      return;
    }

    if (this.parkour.slideShouldEnd(input.slideHeld)) {
      this.parkour.endSlide();
      this.events.push({ type: 'slideEnd' });
      // Stand up only when there is headroom and the key is up; otherwise stay low.
      if (!input.slideHeld && physics.canFit(t.standHeight)) {
        physics.height = t.standHeight;
        this.setState('ground');
      } else {
        this.setState('crouch');
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Air
  // ---------------------------------------------------------------------------

  private updateAir(dt: number, input: InputFrame): void {
    const t = this.tuning;
    const physics = this.physics;
    const v = physics.velocity;

    // A body that left the ground low (slid off an edge under a roof) stands up when it can.
    if (physics.height < t.standHeight && physics.canFit(t.standHeight)) physics.height = t.standHeight;
    // Holding the slide key through the air asks for a slide on landing.
    if (input.slideHeld) this.slideRequested = true;

    // E: vault / mantle.
    if (this.interactBufferTimer > 0 && physics.height === t.standHeight && this.tryStartInteractMove(dt)) return;

    // Coyote jump: the ground was left moments ago without jumping.
    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      this.startJump(this.coyoteKind);
    }

    // Variable jump height: letting go of the button early cuts the rise.
    if (this.jumpCutAvailable) {
      if (v.y <= 0) {
        this.jumpCutAvailable = false;
      } else if (!input.jumpHeld) {
        v.y *= t.jumpCutFactor;
        this.jumpCutAvailable = false;
      }
    }

    // Limited air control: redirects, never builds speed past the cap.
    if (this.wishMagnitude > 0) {
      accelerateAir(v, this.wishX, this.wishZ, t.airAccel * this.wishMagnitude, this.airSpeedCap, dt, t.airBrakeScale);
    }
    if (!input.sprint) this.sprinting = false;

    const beforeX = v.x;
    const beforeZ = v.z;
    const dy = physics.integrateGravity(dt, t.gravity, t.gravity * t.fallGravityScale);
    // Step-up stays on in the air: a jump that arrives a few centimetres too
    // low still lands on the ledge instead of bouncing off its edge.
    // Corners are only slipped around when the obstacle is too tall to grab.
    physics.cornerAssistMinHeight = t.mantleMaxHeight;
    physics.move(v.x * dt, dy, v.z * dt, true, true);
    const blockedX = physics.blockedX;
    const blockedZ = physics.blockedZ;
    this.absorbWallHits();
    if (physics.hitCeiling && v.y > 0) v.y = 0; // head bump
    this.stepEyeOffset -= physics.stepDelta;

    if (physics.hitFloor) {
      this.land(input);
      return;
    }

    // Wall run: fast, airborne, moving along a tall wall right beside the body.
    const wall = this.parkour.findWallToRun();
    if (wall) {
      this.parkour.beginWallRun(wall);
      this.jumpCutAvailable = false;
      this.coyoteTimer = 0;
      this.events.push({ type: 'wallrunStart', side: this.parkour.wallSide });
      this.setState('wallrun');
      return;
    }

    // Mantle: pushing (or steering) into a wall with a reachable ledge on top.
    if (physics.height === t.standHeight) this.tryAutoMantle(blockedX, blockedZ, beforeX, beforeZ);
  }

  /** Touch-down: land event, optional speed scrub on heavy impacts, straight into a slide when asked. */
  private land(input: InputFrame): void {
    const t = this.tuning;
    const physics = this.physics;
    const v = physics.velocity;
    const impactSpeed = Math.max(0, -v.y);
    v.y = 0;
    this.lastLandingPoint.x = physics.floorContactX;
    this.lastLandingPoint.y = physics.position.y;
    this.lastLandingPoint.z = physics.floorContactZ;
    this.events.push({ type: 'land', impactSpeed });

    // Only a really heavy landing costs speed.
    if (impactSpeed > t.hardLandingSpeed) {
      const severity = Math.min(1, (impactSpeed - t.hardLandingSpeed) / (t.hardLandingMaxSpeed - t.hardLandingSpeed));
      const keep = 1 - t.hardLandingScrub * severity;
      v.x *= keep;
      v.z *= keep;
    }

    this.parkour.onGrounded();
    this.landingGraceTimer = t.landingGraceTime;
    this.jumpCutAvailable = false;
    this.coyoteTimer = 0;
    this.strideDistance = 0;

    if (physics.height < t.standHeight) {
      // Landed while still tucked under something.
      this.setState('crouch');
    } else if (this.slideRequested && input.slideHeld && this.parkour.canStartSlide()) {
      this.startSlide();
    } else {
      this.setState('ground');
    }
  }

  /**
   * Automatic ledge grab while airborne. A direction qualifies when the body
   * was just stopped by a wall on that side, or the player steers into a wall
   * that is practically touching.
   */
  private tryAutoMantle(blockedX: number, blockedZ: number, velocityX: number, velocityZ: number): void {
    const t = this.tuning;
    let steerX = this.wishMagnitude > 0 ? this.wishX : 0;
    let steerZ = this.wishMagnitude > 0 ? this.wishZ : 0;
    // No keys held (ran up to a wall, stopped, jumped): the wall the body rests
    // against counts as steered into when the player is looking at it.
    let facingOnly = false;
    if (this.wishMagnitude <= 0) {
      const yaw = this.snapshot.yaw;
      const forwardX = -Math.sin(yaw);
      const forwardZ = -Math.cos(yaw);
      if (Math.abs(forwardX) >= MANTLE_FACING_MIN) {
        const direction = forwardX > 0 ? 1 : -1;
        if (this.physics.touchesWall(direction, 0)) {
          steerX = direction;
          facingOnly = true;
        }
      } else if (Math.abs(forwardZ) >= MANTLE_FACING_MIN) {
        const direction = forwardZ > 0 ? 1 : -1;
        if (this.physics.touchesWall(0, direction)) {
          steerZ = direction;
          facingOnly = true;
        }
      }
    }
    for (let axis = 0; axis < 2; axis++) {
      const alongX = axis === 0;
      const blocked = alongX ? blockedX : blockedZ;
      const steer = alongX ? steerX : steerZ;
      let direction = 0;
      if (blocked !== 0) direction = blocked;
      else if (Math.abs(steer) >= MANTLE_STEER_THRESHOLD) direction = steer > 0 ? 1 : -1;
      if (direction === 0) continue;
      const axisX = alongX ? direction : 0;
      const axisZ = alongX ? 0 : direction;
      if (this.parkour.blocksMantleTowards(axisX, axisZ, velocityX, velocityZ)) continue;
      const approachSpeed = Math.max(0, velocityX * axisX + velocityZ * axisZ);
      // A hop on the spot does not climb onto the rim of the roof; a body that was moving into it does.
      const allowNarrow = blocked !== 0 || !facingOnly;
      const move = this.parkour.planMantle(axisX, axisZ, t.mantleContactReach, approachSpeed, allowNarrow);
      if (!move) continue;
      this.startScripted(move);
      return;
    }
  }

  // ---------------------------------------------------------------------------
  // Wall run
  // ---------------------------------------------------------------------------

  private updateWallRun(dt: number, input: InputFrame): void {
    const parkour = this.parkour;
    const v = this.physics.velocity;

    // A press in the first moments of the run is dropped (see WALL_JUMP_MIN_TIME), and
    // so is one that would throw the runner off the wall into empty space while the
    // run itself reaches the far side: the run simply carries on.
    if (this.jumpBufferTimer > 0 && (parkour.wallTime < WALL_JUMP_MIN_TIME || parkour.wallJumpWastesCrossing())) {
      this.jumpBufferTimer = 0;
    }

    // Wall jump: along the wall + away from it + up.
    if (this.jumpBufferTimer > 0) {
      parkour.wallJump();
      this.jumpBufferTimer = 0;
      this.jumpCutAvailable = false;
      this.airSpeedCap = Math.max(this.tuning.airMaxSpeed, Math.hypot(v.x, v.z));
      this.events.push({ type: 'wallrunEnd' });
      this.events.push({ type: 'jump', kind: 'wall' });
      this.setState('air');
      this.updateAir(dt, input);
      return;
    }

    // Slide key: let go of the wall.
    if (input.slidePressed) {
      this.endWallRunIntoAir(true);
      this.updateAir(dt, input);
      return;
    }

    const tangentX = parkour.wallTangentX;
    const tangentZ = parkour.wallTangentZ;
    const speedBefore = parkour.wallSpeed;
    const result = parkour.stepWallRun(dt);
    switch (result) {
      case 'running':
        break;
      case 'landed':
        parkour.cancelWallRun();
        this.events.push({ type: 'wallrunEnd' });
        this.land(input);
        break;
      case 'timeout':
      case 'wallEnded':
        // The body has not moved yet this step: carry on as a normal fall.
        this.endWallRunIntoAir(true);
        this.updateAir(dt, input);
        break;
      case 'blocked': {
        // Ran into something at the end of the wall: grab its ledge if it has one.
        this.endWallRunIntoAir(false);
        const move = parkour.planMantle(tangentX, tangentZ, this.tuning.mantleContactReach, speedBefore);
        if (move) this.startScripted(move);
        break;
      }
    }
  }

  private endWallRunIntoAir(keepSpeed: boolean): void {
    const v = this.physics.velocity;
    this.parkour.endWallRun(keepSpeed);
    this.jumpCutAvailable = false;
    this.airSpeedCap = Math.max(this.tuning.airMaxSpeed, Math.hypot(v.x, v.z));
    this.events.push({ type: 'wallrunEnd' });
    this.setState('air');
  }

  // ---------------------------------------------------------------------------
  // Vault / mantle (scripted moves)
  // ---------------------------------------------------------------------------

  /**
   * What pressing E would do right now: a vault over / onto a low obstacle
   * ahead, or a pull-up onto a ledge the player is standing in front of.
   * Returns null when neither is possible. Also drives `snapshot.canVault`.
   */
  private planInteractMove(): ScriptedMove | null {
    const t = this.tuning;
    const physics = this.physics;
    if (this.state !== 'ground' && this.state !== 'air') return null;
    if (physics.height !== t.standHeight) return null;
    const v = physics.velocity;
    const yaw = this.snapshot.yaw;
    const forwardX = -Math.sin(yaw);
    const forwardZ = -Math.cos(yaw);
    const speed = Math.hypot(v.x, v.z);

    // 1. Vault along the view direction.
    const entrySpeed = Math.max(0, v.x * forwardX + v.z * forwardZ);
    let move = this.parkour.planVault(forwardX, forwardZ, entrySpeed);
    if (move) return move;

    // 2. Vault along the travel direction (running past while looking slightly aside).
    if (speed > 2) {
      const travelX = v.x / speed;
      const travelZ = v.z / speed;
      if (travelX * forwardX + travelZ * forwardZ >= VAULT_MIN_ALIGNMENT) {
        move = this.parkour.planVault(travelX, travelZ, speed);
        if (move) return move;
      }
    }

    // 3. Straight at the obstacle (nearest axis to the view direction), then a ledge pull-up.
    const axisX = Math.abs(forwardX) >= Math.abs(forwardZ) ? (forwardX > 0 ? 1 : -1) : 0;
    const axisZ = axisX === 0 ? (forwardZ > 0 ? 1 : -1) : 0;
    const axisSpeed = Math.max(0, v.x * axisX + v.z * axisZ);
    move = this.parkour.planVault(axisX, axisZ, axisSpeed);
    if (move) return move;
    if (this.parkour.blocksMantleTowards(axisX, axisZ, v.x, v.z)) return null;
    // Not onto a parapet or railing with nothing behind it (no prompt at the rim of a roof).
    return this.parkour.planMantle(axisX, axisZ, t.mantleReach, axisSpeed, false);
  }

  /**
   * True when a grounded runner will be within reach of a vault in a moment:
   * the same plan as for E, looking further ahead along the direction of travel
   * by the distance covered in VAULT_PROMPT_LEAD_TIME.
   */
  private isVaultComingUp(): boolean {
    const t = this.tuning;
    const physics = this.physics;
    if (physics.height !== t.standHeight) return false;
    const v = physics.velocity;
    const speed = Math.hypot(v.x, v.z);
    if (speed < 2) return false;
    const travelX = v.x / speed;
    const travelZ = v.z / speed;
    const yaw = this.snapshot.yaw;
    if (travelX * -Math.sin(yaw) + travelZ * -Math.cos(yaw) < VAULT_MIN_ALIGNMENT) return false;
    return this.parkour.planVault(travelX, travelZ, speed, speed * VAULT_PROMPT_LEAD_TIME) !== null;
  }

  /** Starts the vault / mantle E asks for, if any, and runs its first step. */
  private tryStartInteractMove(dt: number): boolean {
    const move = this.planInteractMove();
    if (!move) return false;
    this.interactBufferTimer = 0;
    this.startScripted(move);
    this.updateScripted(dt);
    return true;
  }

  private startScripted(move: ScriptedMove): void {
    this.scripted = move;
    this.scriptedTime = 0;
    if (move.kind === 'vault') {
      this.vaultEyeError = this.stanceEyeHeight - this.tuning.standEyeHeight;
    } else if (this.state === 'air' && this.physics.velocity.y < 0) {
      // The hands take the weight of a falling body: the eye dips for a moment (see updateScripted).
      this.catchFallSpeed = this.physics.velocity.y;
    }
    this.physics.height = move.bodyHeight;
    this.physics.velocity.y = 0;
    this.jumpCutAvailable = false;
    this.coyoteTimer = 0;
    this.snapshot.actionHeight = move.height;
    this.snapshot.actionProgress = 0;
    if (move.kind === 'vault') this.events.push({ type: 'vaultStart' });
    else this.events.push({ type: 'mantleStart', height: move.height });
    this.setState(move.kind);
  }

  /**
   * During a vault / mantle the controller owns the position: the body follows
   * the pre-checked path. The velocity reported is the real motion along it.
   */
  private updateScripted(dt: number): void {
    const move = this.scripted;
    const physics = this.physics;
    if (!move) {
      this.setState('air');
      return;
    }
    const t = this.tuning;
    const p = physics.position;
    const v = physics.velocity;
    this.scriptedTime += dt;
    const progress = Math.min(1, this.scriptedTime / move.duration);
    const point = this.scratchPoint;
    sampleScriptedMove(move, progress, point);
    v.x = (point.x - p.x) / dt;
    v.y = (point.y - p.y) / dt;
    v.z = (point.z - p.z) / dt;
    p.x = point.x;
    p.y = point.y;
    p.z = point.z;
    this.snapshot.actionProgress = progress;
    if (this.catchFallSpeed < 0) {
      // First step of a climb that began in a fall: the eye carries on at the speed
      // it had (capped) while the body already rises, and the spring takes it from there.
      this.catchVelocity += Math.max(this.catchFallSpeed - v.y, -CATCH_SAG_MAX_SPEED);
      this.catchFallSpeed = 0;
    }
    if (progress < 1) return;

    // --- Finished: hand back to normal movement with the exit speed ------------
    this.scripted = null;
    if (move.kind === 'vault') {
      // The eye spring takes over from exactly where the vault leaves the head.
      this.stanceEyeHeight = this.vaultStanceEye(move, 1);
      this.stanceEyeVelocity = 0;
    }
    physics.height = t.standHeight; // the end pose was checked with the standing box
    v.x = move.dirX * move.exitSpeed;
    v.y = 0;
    v.z = move.dirZ * move.exitSpeed;
    this.events.push(move.kind === 'vault' ? { type: 'vaultEnd' } : { type: 'mantleEnd' });
    this.snapshot.actionProgress = 0;
    this.snapshot.actionHeight = 0;
    this.airSpeedCap = Math.max(t.airMaxSpeed, move.exitSpeed);

    physics.stepDelta = 0;
    if (physics.snapToGround(SCRIPTED_END_SNAP)) {
      this.stepEyeOffset -= physics.stepDelta;
      this.parkour.onGrounded();
      this.landingGraceTimer = t.landingGraceTime;
      this.strideDistance = 0;
      this.setState('ground');
    } else {
      this.setState('air');
    }
  }

  // ---------------------------------------------------------------------------
  // Footsteps, eye height, snapshot
  // ---------------------------------------------------------------------------

  /**
   * Accumulates distance run and emits footsteps. The stride grows with speed
   * (longer steps when sprinting), so the cadence rises less than the speed.
   */
  private updateStride(travelled: number): void {
    const state = this.state;
    const running = state === 'ground' || state === 'crouch' || state === 'wallrun';
    if (!running || travelled <= 0) return;
    const t = this.tuning;
    const v = this.physics.velocity;
    this.snapshot.stride += travelled;
    this.strideDistance += travelled;
    const strideLength = t.strideBase + t.stridePerSpeed * Math.hypot(v.x, v.z);
    if (this.strideDistance >= strideLength) {
      this.strideDistance -= strideLength;
      this.events.push({ type: 'footstep', surface: state === 'wallrun' ? 'wall' : 'ground', foot: this.nextFoot });
      this.nextFoot = this.nextFoot === 0 ? 1 : 0;
    }
  }

  /** Eye height above the feet at `progress` of a vault (the feet are at their place on the path). */
  private vaultStanceEye(move: ScriptedMove, progress: number): number {
    const t = this.tuning;
    const blend = progress * progress * (3 - 2 * progress);
    const lift = this.physics.position.y - (move.startY + move.groundRise * blend);
    const swing = Math.sin(Math.PI * progress);
    const arc = VAULT_HEAD_ARC * swing * swing; // leaves and rejoins the run height without a kink
    const tucked = Math.min(t.standEyeHeight, Math.max(t.vaultEyeHeight, t.standEyeHeight - lift + arc));
    return tucked + this.vaultEyeError;
  }

  private updateEyeHeight(dt: number): void {
    const t = this.tuning;
    const state = this.state;
    const move = this.scripted;
    if (state === 'vault' && move) {
      // The body tucks by as much as the feet are lifted over the obstacle, so the
      // head glides from its height before the vault to its height after it on a
      // low arc. The eye is back at standing height when the feet touch down.
      this.vaultEyeError *= Math.exp(-t.eyeHeightLerp * dt);
      this.stanceEyeHeight = this.vaultStanceEye(move, this.snapshot.actionProgress);
      this.stanceEyeVelocity = 0;
    } else {
      const target =
        state === 'slide' || state === 'crouch' || this.physics.height < t.standHeight ? t.slideEyeHeight : t.standEyeHeight;
      // Critically damped spring, integrated exactly: eases in as well as out (a body
      // lowering itself, not a snap) and gives the same curve at any step rate.
      const stiffness = t.eyeHeightLerp;
      const offset = this.stanceEyeHeight - target;
      const decay = Math.exp(-stiffness * dt);
      const drive = this.stanceEyeVelocity + stiffness * offset;
      this.stanceEyeHeight = target + (offset + drive * dt) * decay;
      this.stanceEyeVelocity = (this.stanceEyeVelocity - drive * stiffness * dt) * decay;
    }
    if (this.catchOffset !== 0 || this.catchVelocity !== 0) {
      const decay = Math.exp(-CATCH_SAG_SPRING * dt);
      const drive = this.catchVelocity + CATCH_SAG_SPRING * this.catchOffset;
      this.catchOffset = (this.catchOffset + drive * dt) * decay;
      this.catchVelocity = (this.catchVelocity - drive * CATCH_SAG_SPRING * dt) * decay;
      if (Math.abs(this.catchOffset) < 1e-4 && Math.abs(this.catchVelocity) < 1e-3) {
        this.catchOffset = 0;
        this.catchVelocity = 0;
      }
    }
    this.stepEyeOffset *= Math.exp(-t.stepSmoothLerp * dt);
    if (Math.abs(this.stepEyeOffset) < 1e-4) this.stepEyeOffset = 0;
    // A step can never pull the eye further than a step is high.
    const maxOffset = t.stepHeight * 1.5;
    if (this.stepEyeOffset > maxOffset) this.stepEyeOffset = maxOffset;
    else if (this.stepEyeOffset < -maxOffset) this.stepEyeOffset = -maxOffset;

    let eye = this.stanceEyeHeight + this.stepEyeOffset + this.catchOffset;
    // Never let the camera poke into a ceiling (sliding under a duct while the eye is still easing down).
    const ceiling = this.physics.ceilingHeight(t.standHeight + 0.3);
    if (eye > ceiling - EYE_CEILING_MARGIN) eye = ceiling - EYE_CEILING_MARGIN;
    if (eye < 0.2) eye = 0.2;
    this.snapshot.eyeHeight = eye;
  }

  private writeSnapshot(): void {
    const s = this.snapshot;
    const physics = this.physics;
    const parkour = this.parkour;
    const state = this.state;
    s.position.x = physics.position.x;
    s.position.y = physics.position.y;
    s.position.z = physics.position.z;
    s.velocity.x = physics.velocity.x;
    s.velocity.y = physics.velocity.y;
    s.velocity.z = physics.velocity.z;
    s.state = state;
    s.stateTime = this.stateTime;
    s.grounded = state === 'ground' || state === 'slide' || state === 'crouch';
    s.height = physics.height;
    s.speed = Math.hypot(physics.velocity.x, physics.velocity.z);
    s.sprinting = this.sprinting && (state === 'ground' || state === 'air' || state === 'wallrun');
    if (state === 'wallrun') {
      s.wallSide = parkour.wallSide;
      s.wallNormal.x = parkour.wallNormalX;
      s.wallNormal.y = 0;
      s.wallNormal.z = parkour.wallNormalZ;
    } else {
      s.wallSide = 0;
      s.wallNormal.x = 0;
      s.wallNormal.y = 0;
      s.wallNormal.z = 0;
    }
    if (state !== 'vault' && state !== 'mantle') {
      s.actionProgress = 0;
      s.actionHeight = 0;
    }
  }
}
