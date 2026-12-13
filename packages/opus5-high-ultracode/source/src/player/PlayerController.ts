/**
 * ROOFTOP FLOW - the player controller.
 *
 * Owns the authoritative `PlayerState`, reads the `Input`, and orchestrates
 * `ParkourSystem` (slide / wall run / vault / mantle) and `PlayerPhysics`
 * (acceleration / friction / gravity / collision) on a strictly fixed timestep.
 *
 * Frame contract (see docs/ARCHITECTURE.md):
 *   camera.updateLook()  ->  N x player.fixedUpdate(FIXED_DT)  ->  render
 *
 * Nothing in here reads the clock, calls Math.random(), or touches three.js.
 */

import {
  AIR_ACCEL,
  AIR_CONTROL,
  COYOTE_TIME,
  CROUCH_SPEED,
  EYE_HEIGHT_SLIDE,
  EYE_HEIGHT_STAND,
  GROUND_ACCEL,
  GROUND_FRICTION,
  JUMP_BUFFER_TIME,
  JUMP_MIN_SPEED,
  JUMP_SPEED,
  LANDING_FRICTION_BONUS,
  LANDING_FRICTION_TIME,
  PLAYER_HEIGHT_STAND,
  PLAYER_RADIUS,
  SPRINT_SPEED,
  WALK_SPEED,
} from '../core/Constants.ts';
import { damp } from '../core/MathUtils.ts';
import { Vec3 } from '../core/Vec3.ts';
import type { Input } from '../core/Input.ts';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import { clearEvents, type Settings } from '../game/GameState.ts';
import { ParkourSystem, type MoveIntent } from './ParkourSystem.ts';
import {
  accelerateAir,
  accelerateGround,
  applyFriction,
  applyGravity,
  BONK_ABSORB_SPEED,
  cancelWallVelocity,
  gravityFor,
  HARD_LANDING_SPEED,
  integrate,
  landImpactFromSpeed,
} from './PlayerPhysics.ts';
import {
  createPlayerState,
  forwardX,
  forwardZ,
  rightX,
  rightZ,
  type PlayerState,
} from './PlayerState.ts';

/* --------------------------------------------------------- local constants */

/**
 * Fraction of GROUND_FRICTION that still applies while the player is actively
 * driving. Full friction only kicks in when there is no input (as specified),
 * but a small amount while running is what lets overspeed from a slide, a vault
 * or a wall jump bleed away over about a second instead of lasting forever.
 */
const DRIVE_FRICTION_SCALE = 0.3;
/** How quickly `landImpact` falls back to zero (units per second). */
const LAND_IMPACT_DECAY = 2.2;
/** Eye height smoothing rate - the camera glides between stances. */
const EYE_HEIGHT_LAMBDA = 13.0;
/** Distance between footsteps, metres. */
const FOOTSTEP_STRIDE_WALK = 2.0;
const FOOTSTEP_STRIDE_SPRINT = 2.6;
/** Speed under which no footsteps are produced. */
const FOOTSTEP_MIN_SPEED = 0.8;
/** How long a vault press stays live (so it can be pressed slightly early). */
const VAULT_BUFFER_TIME = 0.22;
/** Minimum forward-ness of the wish direction for sprinting to apply. */
const SPRINT_FORWARD_DOT = 0.3;

export class PlayerController {
  readonly state: PlayerState = createPlayerState();

  private world: CollisionWorld;
  private input: Input;
  private parkour: ParkourSystem;

  /** Last position we know for certain was valid (NaN recovery). */
  private lastSafe = new Vec3();
  /** Distance accumulator for the footstep cadence. */
  private footAccum = 0;
  /** Counts down the extra friction applied after a hard landing. */
  private landingFrictionTimer = 0;
  /** Buffered vault press. */
  private vaultBuffer = 0;
  /** Edge detection for the jump / vault keys (robust to 0-step frames). */
  private prevJumpDown = false;
  private prevVaultDown = false;
  /** True while the current jump can still be cut short for a lower hop. */
  private jumpCutPending = false;

  private intent: MoveIntent = {
    wishX: 0,
    wishZ: 0,
    hasInput: false,
    forwardHeld: false,
    sprintHeld: false,
    slideHeld: false,
    jumpHeld: false,
    vaultRequested: false,
  };

  constructor(world: CollisionWorld, input: Input, _settings: Settings) {
    this.world = world;
    this.input = input;
    this.parkour = new ParkourSystem(world);
  }

  /** True while a scripted move (vault/mantle) owns the player. */
  get inScriptedMove(): boolean {
    return this.parkour.inScriptedMove;
  }

  /* ------------------------------------------------------------- respawn */

  /** Hard reset: zeroes velocity and every timer / state machine. */
  respawn(x: number, y: number, z: number, yaw: number): void {
    const s = this.state;
    s.position.set(x, y, z);
    s.prevPosition.set(x, y, z);
    s.velocity.zero();
    s.yaw = yaw;
    s.pitch = 0;
    // Every spawn point in the level sits exactly on a roof deck, so asserting
    // `grounded = false` here made the first step register a 2 mm fall and fire
    // a spurious landing event, thud and camera dip over the respawn sound.
    s.grounded = this.world.groundUnder(s.position, PLAYER_RADIUS, 0.06) !== null;
    s.mode = s.grounded ? 'ground' : 'air';
    s.stance = 'stand';
    s.height = PLAYER_HEIGHT_STAND;
    s.eyeHeight = EYE_HEIGHT_STAND;
    s.speed = 0;
    s.sprinting = false;
    s.moving = false;
    s.wallSide = 0;
    s.wallNormalX = 0;
    s.wallNormalZ = 0;
    s.wallRunTime = 0;
    s.slideTime = 0;
    s.airTime = 0;
    s.coyoteTimer = 0;
    s.jumpBufferTimer = 0;
    s.actionProgress = 0;
    s.landImpact = 0;
    s.alive = true;
    clearEvents(s.events);

    this.parkour.reset();
    this.footAccum = 0;
    this.landingFrictionTimer = 0;
    this.vaultBuffer = 0;
    this.jumpCutPending = false;
    // Treat keys that are already held as "not freshly pressed" so the player
    // does not instantly jump or vault on the step after a respawn.
    this.prevJumpDown = this.input.isDown('jump');
    this.prevVaultDown = this.input.isDown('vault');
    this.lastSafe.set(x, y, z);
  }

  /* ---------------------------------------------------------- the update */

  /** One fixed physics step. `dt` is always FIXED_DT. */
  fixedUpdate(dt: number): void {
    const s = this.state;
    s.prevPosition.copy(s.position);
    clearEvents(s.events);

    if (!s.position.isFinite() || !s.velocity.isFinite()) this.recover();

    const intent = this.readIntent();
    s.moving = intent.hasInput;
    s.sprinting = this.computeSprinting(intent);

    // Timers that tick no matter which state machine owns the player.
    s.landImpact = Math.max(0, s.landImpact - LAND_IMPACT_DECAY * dt);
    this.vaultBuffer = Math.max(0, this.vaultBuffer - dt);
    s.jumpBufferTimer = Math.max(0, s.jumpBufferTimer - dt);
    this.landingFrictionTimer = Math.max(0, this.landingFrictionTimer - dt);
    if (this.jumpPressed()) s.jumpBufferTimer = JUMP_BUFFER_TIME;
    if (this.vaultPressed()) this.vaultBuffer = VAULT_BUFFER_TIME;
    intent.vaultRequested = this.vaultBuffer > 0;

    /* --- scripted moves own the player completely --------------------- */
    if (this.parkour.inScriptedMove) {
      this.parkour.updateScriptedMove(s, dt);
      this.finishStep(dt);
      return;
    }

    if (s.grounded) s.coyoteTimer = COYOTE_TIME;
    else s.coyoteTimer = Math.max(0, s.coyoteTimer - dt);

    // Variable jump height: releasing the key early cuts the rise short.
    if (this.jumpCutPending && !intent.jumpHeld) {
      this.jumpCutPending = false;
      if (s.velocity.y > JUMP_MIN_SPEED) s.velocity.y = JUMP_MIN_SPEED;
    }
    if (s.velocity.y <= 0) this.jumpCutPending = false;

    /* --- stance + wall run -------------------------------------------- */
    this.parkour.updateSlide(s, intent, dt);
    s.stance = this.parkour.stance();
    s.height = this.parkour.collisionHeight();
    this.parkour.updateWallRun(s, dt);

    /* --- scripted move entry ------------------------------------------- */
    if (!this.parkour.wallRunning) {
      if (this.parkour.tryVault(s, intent) || this.parkour.tryMantle(s, intent)) {
        this.vaultBuffer = 0;
        this.parkour.updateScriptedMove(s, dt);
        this.finishStep(dt);
        return;
      }
    }

    /* --- jump ----------------------------------------------------------- */
    // While wall running the jump belongs to the wall run, which consumes the
    // buffer itself on the next step.
    if (!this.parkour.wallRunning) this.tryJump();

    /* --- horizontal movement + gravity ---------------------------------- */
    if (this.parkour.wallRunning) {
      // Wall run drives its own velocity and its own (reduced) gravity.
    } else if (this.parkour.sliding) {
      this.parkour.driveSlide(s, intent, dt);
      applyGravity(s.velocity, gravityFor(s.velocity.y, intent.jumpHeld), dt);
    } else {
      this.groundOrAirMove(intent, dt);
      applyGravity(s.velocity, gravityFor(s.velocity.y, intent.jumpHeld), dt);
    }

    /* --- integrate ------------------------------------------------------ */
    const wasGrounded = s.grounded;
    const impactSpeed = -s.velocity.y;
    const result = integrate(this.world, s, dt, !this.parkour.wallRunning);
    if (this.parkour.wallRunning) this.parkour.projectWallVelocity(s);

    /* --- resolve contacts ------------------------------------------------ */
    if (result.ceiling) {
      if (s.velocity.y > 0) s.velocity.y = 0;
      s.events.bonk = true;
    }
    const absorbed = cancelWallVelocity(s.velocity, result);
    if (absorbed > BONK_ABSORB_SPEED && !result.stepped) s.events.bonk = true;

    s.grounded = result.grounded;
    if (result.grounded) {
      if (s.velocity.y < 0) s.velocity.y = 0;
      this.parkour.onGrounded();
      if (!wasGrounded) this.onLanded(impactSpeed);
      s.airTime = 0;
      s.coyoteTimer = COYOTE_TIME;
      this.jumpCutPending = false;
    } else {
      s.airTime += dt;
    }

    this.updateFootsteps(s);
    this.finishStep(dt);
  }

  /* ----------------------------------------------------------- internals */

  /** Builds this step's movement wish in the yaw frame. */
  private readIntent(): MoveIntent {
    const i = this.input;
    const s = this.state;
    const intent = this.intent;

    const fwd = (i.isDown('forward') ? 1 : 0) - (i.isDown('back') ? 1 : 0);
    const side = (i.isDown('right') ? 1 : 0) - (i.isDown('left') ? 1 : 0);
    let wx = forwardX(s.yaw) * fwd + rightX(s.yaw) * side;
    let wz = forwardZ(s.yaw) * fwd + rightZ(s.yaw) * side;
    const len = Math.sqrt(wx * wx + wz * wz);
    if (len > 1e-6) {
      wx /= len;
      wz /= len;
    } else {
      wx = 0;
      wz = 0;
    }

    intent.wishX = wx;
    intent.wishZ = wz;
    intent.hasInput = len > 1e-6;
    intent.forwardHeld = fwd > 0;
    intent.sprintHeld = i.isDown('sprint');
    intent.slideHeld = i.isDown('slide');
    intent.jumpHeld = i.isDown('jump');
    intent.vaultRequested = this.vaultBuffer > 0;
    return intent;
  }

  /**
   * Rising edge of the jump key.
   *
   * `Input.wasPressed` is cleared once per *render* frame, and a render frame
   * can contain zero fixed steps, so the controller tracks the edge itself from
   * the held state. That makes jumps impossible to drop at any frame rate.
   */
  private jumpPressed(): boolean {
    const down = this.input.isDown('jump');
    const pressed = down && !this.prevJumpDown;
    this.prevJumpDown = down;
    return pressed;
  }

  private vaultPressed(): boolean {
    const down = this.input.isDown('vault');
    const pressed = down && !this.prevVaultDown;
    this.prevVaultDown = down;
    return pressed;
  }

  private computeSprinting(intent: MoveIntent): boolean {
    if (!intent.sprintHeld || !intent.hasInput) return false;
    if (this.parkour.lowered) return false;
    const s = this.state;
    // Only forward-ish movement sprints; back-pedalling stays at walk speed.
    const dot = intent.wishX * forwardX(s.yaw) + intent.wishZ * forwardZ(s.yaw);
    return dot > SPRINT_FORWARD_DOT;
  }

  private groundTargetSpeed(intent: MoveIntent): number {
    if (this.parkour.crouching) return CROUCH_SPEED;
    if (this.state.sprinting) return SPRINT_SPEED;
    return intent.hasInput ? WALK_SPEED : 0;
  }

  private groundOrAirMove(intent: MoveIntent, dt: number): void {
    const s = this.state;
    const v = s.velocity;

    if (s.grounded) {
      let decel = GROUND_FRICTION;
      if (this.landingFrictionTimer > 0) decel += LANDING_FRICTION_BONUS;
      // Full friction only when the player is not driving (see the comment on
      // DRIVE_FRICTION_SCALE); a crouch always drags at the full rate.
      if (intent.hasInput && !this.parkour.crouching) decel *= DRIVE_FRICTION_SCALE;
      applyFriction(v, decel, dt);
      if (intent.hasInput) {
        accelerateGround(
          v,
          intent.wishX,
          intent.wishZ,
          this.groundTargetSpeed(intent),
          GROUND_ACCEL,
          dt,
        );
      }
    } else if (intent.hasInput) {
      // Air steering: limited authority, and never a net gain in speed.
      accelerateAir(v, intent.wishX, intent.wishZ, SPRINT_SPEED, AIR_ACCEL * AIR_CONTROL, dt);
    }
  }

  private tryJump(): void {
    const s = this.state;
    if (s.jumpBufferTimer <= 0) return;
    if (!s.grounded && s.coyoteTimer <= 0) return;
    // Standing up out of a slide/crouch is a precondition for jumping, so you
    // cannot pop up through the duct you are currently sliding under.
    if (!this.parkour.releaseLowStanceForJump(s)) return;

    s.stance = this.parkour.stance();
    s.height = this.parkour.collisionHeight();
    s.velocity.y = JUMP_SPEED;
    s.grounded = false;
    s.coyoteTimer = 0;
    s.jumpBufferTimer = 0;
    s.airTime = 0;
    this.jumpCutPending = true;
    s.events.jumped = true;
  }

  private onLanded(impactSpeed: number): void {
    const s = this.state;
    const fall = Math.max(0, impactSpeed);
    s.events.landed = true;
    s.events.landingSpeed = fall;
    s.landImpact = Math.max(s.landImpact, landImpactFromSpeed(fall));
    if (fall > HARD_LANDING_SPEED) this.landingFrictionTimer = LANDING_FRICTION_TIME;
    this.footAccum = 0;
  }

  /** Distance based footstep cadence. */
  private updateFootsteps(s: PlayerState): void {
    if (!s.grounded || s.stance !== 'stand') return;
    const dx = s.position.x - s.prevPosition.x;
    const dz = s.position.z - s.prevPosition.z;
    const travelled = Math.sqrt(dx * dx + dz * dz);
    if (s.velocity.horizontalLength() < FOOTSTEP_MIN_SPEED) return;
    this.footAccum += travelled;
    const stride = s.sprinting ? FOOTSTEP_STRIDE_SPRINT : FOOTSTEP_STRIDE_WALK;
    if (this.footAccum >= stride) {
      this.footAccum -= stride;
      s.events.footstep = true;
    }
  }

  /** Derived state every other module reads, plus the NaN safety net. */
  private finishStep(dt: number): void {
    const s = this.state;

    if (!s.position.isFinite() || !s.velocity.isFinite()) {
      this.recover();
      return;
    }

    // During a vault/mantle the velocity is the derivative of an eased path and
    // swings wildly; publish the move's carried momentum instead so the HUD,
    // FOV, wind and arms stay sane.
    s.speed = this.parkour.inScriptedMove
      ? this.parkour.scriptedSpeed
      : s.velocity.horizontalLength();
    s.stance = this.parkour.stance();
    s.height = this.parkour.collisionHeight();

    if (!this.parkour.inScriptedMove) {
      if (this.parkour.wallRunning) s.mode = 'wallrun';
      else if (s.grounded) s.mode = 'ground';
      else s.mode = 'air';
    }

    const eyeTarget = s.stance === 'slide' ? EYE_HEIGHT_SLIDE : EYE_HEIGHT_STAND;
    s.eyeHeight = damp(s.eyeHeight, eyeTarget, EYE_HEIGHT_LAMBDA, dt);

    if (s.grounded) this.lastSafe.copy(s.position);
  }

  /** Last line of defence: something produced a NaN, so rewind. */
  private recover(): void {
    const s = this.state;
    s.position.copy(this.lastSafe);
    s.prevPosition.copy(this.lastSafe);
    s.velocity.zero();
    // lastSafe is only ever written while grounded, so probe rather than
    // assume - the same reasoning as respawn().
    s.grounded = this.world.groundUnder(s.position, PLAYER_RADIUS, 0.06) !== null;
    s.mode = s.grounded ? 'ground' : 'air';
    s.stance = 'stand';
    s.height = PLAYER_HEIGHT_STAND;
    s.eyeHeight = EYE_HEIGHT_STAND;
    s.speed = 0;
    s.airTime = 0;
    s.slideTime = 0;
    s.wallRunTime = 0;
    s.wallSide = 0;
    s.wallNormalX = 0;
    s.wallNormalZ = 0;
    s.actionProgress = 0;
    s.landImpact = 0;
    this.parkour.reset();
    this.footAccum = 0;
    this.landingFrictionTimer = 0;
    this.vaultBuffer = 0;
    this.jumpCutPending = false;
  }
}
