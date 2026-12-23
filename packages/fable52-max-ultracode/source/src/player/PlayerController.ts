/**
 * The player simulation: owns PlayerState, the timers and input buffers, and the mode state
 * machine. Hull movement is delegated to PlayerPhysics and the parkour moves to ParkourSystem.
 *
 * Pure and deterministic: no DOM, no Three.js, no clock, no randomness. `step` advances exactly
 * one fixed tick, so the game, the course check and the mechanics tests all run the same code.
 *
 * One tick, in order:
 *   1. timers and input buffers
 *   2. a vault or mantle in progress simply advances; otherwise
 *   3. E (vault / climb), then the update of the current mode: stance changes, jumps, velocity,
 *      the hull move, and the transitions that follow from its contacts
 *   4. bookkeeping shared by all modes: flow, footsteps, derived state fields
 */
import { copyVec3, damp, lerp, unlerp, vec3, yawForwardX, yawForwardZ, yawRightX, yawRightZ } from '../core/math';
import type { Vec3 } from '../core/math';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { Solid } from '../world/LevelTypes';
import { ParkourSystem } from './ParkourSystem';
import { PlayerPhysics } from './PlayerPhysics';
import type { MoveReport } from './PlayerPhysics';
import type { InputFrame, MoveMode, PlayerEvent, PlayerState, SurfaceType, WallRunEndReason } from './PlayerTypes';
import { TUNING } from './Tuning';
import type { Tuning } from './Tuning';

/** The E hint is refreshed at least this often (ticks); every tick while a press is buffered. */
const HINT_REFRESH_TICKS = 3;
/**
 * Slack for timers that add up or count down tick lengths, so a time that is a whole number of
 * ticks lasts exactly that many however the additions round.
 */
const TIMER_EPSILON = 1e-9;
/** A spawn point at most this far above a floor starts grounded on it. */
const SPAWN_GROUND_SNAP = 0.05;
const DEFAULT_SURFACE: SurfaceType = 'concrete';

export class PlayerController {
  readonly state: PlayerState;

  private readonly tuning: Tuning;
  private readonly physics: PlayerPhysics;
  private readonly parkour: ParkourSystem;
  private events: PlayerEvent[] = [];

  // ---- input of the current tick, in world space
  private wishX = 0;
  private wishZ = 0;
  /** 0 with no movement input, otherwise up to 1. */
  private wishStrength = 0;

  // ---- buffers and cooldowns: seconds left
  private jumpBuffer = 0;
  private interactBuffer = 0;
  private wallCoyote = 0;
  private slideBoostCooldown = 0;
  private mantleCooldown = 0;
  /** After a jump off the floor: while this runs, the jump key does not kick off a wall. */
  private doubleTapGuard = 0;

  /** The feet left the ground by walking or sliding off it, so a late jump is still owed. */
  private coyoteAvailable = false;
  /** A jump is rising and its key has not been released yet (variable jump height). */
  private jumpCutArmed = false;
  /** In the air from a jump off the floor, with no wall run, wall jump, vault or mantle since. */
  private jumped = false;
  /** Height of the feet where that jump started. */
  private takeoffY = 0;
  private groundSolid: Solid | null = null;
  /** Side of the last wall run, for a wall jump made just after leaving the wall. */
  private lastWallSide: -1 | 1 = 1;
  private ticksSinceHint = 0;

  constructor(world: CollisionWorld, tuning: Tuning = TUNING) {
    this.tuning = tuning;
    this.physics = new PlayerPhysics(world, tuning);
    this.parkour = new ParkourSystem(world, this.physics, tuning);
    this.state = {
      pos: vec3(),
      prevPos: vec3(),
      vel: vec3(),
      yaw: 0,
      pitch: 0,
      mode: 'air',
      modeTime: 0,
      grounded: false,
      airTime: 0,
      hullHeight: tuning.HULL_HEIGHT,
      eyeHeightTarget: tuning.EYE_HEIGHT,
      speed: 0,
      flow: 0,
      wallSide: 0,
      wallNormalX: 0,
      wallNormalZ: 0,
      moveProgress: 0,
      moveDuration: 0,
      moveHeight: 0,
      stridePhase: 0,
      surface: DEFAULT_SURFACE,
      stepOffset: 0,
      interactHint: 'none',
      tick: 0,
    };
  }

  /** Puts the player at rest at `pos`, facing `yaw`, with nothing left over from before. */
  respawn(pos: Vec3, yaw: number, pitch = 0): void {
    const t = this.tuning;
    const state = this.state;
    copyVec3(state.pos, pos);
    state.vel.x = 0;
    state.vel.y = 0;
    state.vel.z = 0;
    state.yaw = yaw;
    state.pitch = Math.max(-t.PITCH_LIMIT, Math.min(t.PITCH_LIMIT, pitch));
    state.hullHeight = t.HULL_HEIGHT;
    state.eyeHeightTarget = t.EYE_HEIGHT;
    state.speed = 0;
    state.flow = 0;
    state.wallSide = 0;
    state.wallNormalX = 0;
    state.wallNormalZ = 0;
    state.moveProgress = 0;
    state.moveDuration = 0;
    state.moveHeight = 0;
    state.stridePhase = 0;
    state.stepOffset = 0;
    state.interactHint = 'none';
    state.tick = 0;
    state.airTime = 0;
    state.modeTime = 0;

    // A spawn point on (or a hair above) a floor starts grounded, so the first tick is not a landing.
    const floor = this.physics.groundBelow(state.pos, state.hullHeight, SPAWN_GROUND_SNAP);
    if (floor) state.pos.y = floor.maxY;
    state.grounded = floor !== null;
    state.mode = floor ? 'ground' : 'air';
    state.surface = floor ? floor.surface : DEFAULT_SURFACE;
    copyVec3(state.prevPos, state.pos);
    this.groundSolid = floor;

    this.wishX = 0;
    this.wishZ = 0;
    this.wishStrength = 0;
    this.jumpBuffer = 0;
    this.interactBuffer = 0;
    this.wallCoyote = 0;
    this.slideBoostCooldown = 0;
    this.mantleCooldown = 0;
    this.doubleTapGuard = 0;
    this.coyoteAvailable = false;
    this.jumpCutArmed = false;
    this.jumped = false;
    this.lastWallSide = 1;
    this.ticksSinceHint = 0;
    this.physics.dropCarried();
    this.parkour.reset();
    this.events.length = 0;
  }

  /** Turns the view. Radians; positive `dyaw` turns left, positive `dpitch` looks up. */
  addLook(dyaw: number, dpitch: number): void {
    const limit = this.tuning.PITCH_LIMIT;
    const state = this.state;
    state.yaw += dyaw;
    state.pitch = Math.max(-limit, Math.min(limit, state.pitch + dpitch));
  }

  /** Advances the simulation by exactly one fixed tick. */
  step(input: InputFrame, dt: number = this.tuning.FIXED_DT): void {
    // A tick without length is no tick: nothing may move, and the scripted moves divide by it.
    if (!(dt > 0)) return;
    const t = this.tuning;
    const state = this.state;
    state.tick++;
    copyVec3(state.prevPos, state.pos);
    state.modeTime += dt;
    state.stepOffset = damp(state.stepOffset, 0, t.STEP_OFFSET_DECAY, dt);

    // A fresh press arms its buffer; otherwise the buffer runs down.
    this.jumpBuffer = input.jumpPressed ? t.JUMP_BUFFER : Math.max(0, this.jumpBuffer - dt);
    this.interactBuffer = input.interactPressed ? t.VAULT_BUFFER : Math.max(0, this.interactBuffer - dt);
    this.wallCoyote = Math.max(0, this.wallCoyote - dt);
    this.slideBoostCooldown = Math.max(0, this.slideBoostCooldown - dt);
    this.mantleCooldown = Math.max(0, this.mantleCooldown - dt);
    this.doubleTapGuard = Math.max(0, this.doubleTapGuard - dt);

    if (state.mode === 'vault' || state.mode === 'mantle') {
      this.updateScriptedMove(input, dt);
    } else {
      // What a face withheld from a rising jump on the previous tick is back in play.
      this.physics.restoreCarried(state.vel);
      this.updateWish(input);
      if (!this.updateInteract(input, dt)) {
        if (state.mode === 'wallrun') this.updateWallRun(input, dt);
        else if (state.mode === 'air') this.updateAir(input, dt);
        else this.updateGrounded(input, dt);
      }
    }
    this.finishTick(dt);
  }

  /** Events since the last call, as a fresh array. */
  drainEvents(): PlayerEvent[] {
    const drained = this.events;
    this.events = [];
    return drained;
  }

  // ------------------------------------------------------------------ input

  /** World-space wish direction from the movement keys and the view yaw; diagonals normalised. */
  private updateWish(input: InputFrame): void {
    const length = Math.hypot(input.moveX, input.moveZ);
    if (length < 1e-6) {
      this.wishX = 0;
      this.wishZ = 0;
      this.wishStrength = 0;
      return;
    }
    const yaw = this.state.yaw;
    this.wishX = (yawRightX(yaw) * input.moveX + yawForwardX(yaw) * input.moveZ) / length;
    this.wishZ = (yawRightZ(yaw) * input.moveX + yawForwardZ(yaw) * input.moveZ) / length;
    this.wishStrength = Math.min(1, length);
  }

  /** Top speed the current input asks for on the ground. */
  private groundTargetSpeed(input: InputFrame): number {
    const t = this.tuning;
    const state = this.state;
    const directionFactor = input.moveZ < 0 ? t.BACKWARD_FACTOR : input.moveZ > 0 ? 1 : t.STRAFE_FACTOR;
    if (state.mode === 'crouch') return t.CROUCH_SPEED * directionFactor;
    if (input.sprint && input.moveZ > 0) return t.SPRINT_SPEED + state.flow * t.FLOW_BONUS_SPEED;
    return t.RUN_SPEED * directionFactor;
  }

  // ------------------------------------------------------------------ E: vault / climb

  /**
   * Keeps the E hint current and starts a vault or climb when a press is buffered. E works from
   * the ground, during a slide, and for a moment after the feet have left the ground (the same
   * grace as a late jump), so a vault asked for a touch late still happens. After a jump the
   * obstacle is measured from where the jump started and E climbs no higher than it vaults: a hop
   * followed by E must not carry the player up walls far above vault height.
   * Returns true if a scripted move took over this tick.
   */
  private updateInteract(input: InputFrame, dt: number): boolean {
    const t = this.tuning;
    const state = this.state;
    const justLeftGround = state.mode === 'air' && (this.coyoteAvailable || this.jumped) && state.airTime < t.COYOTE_TIME;
    if (!state.grounded && !justLeftGround) {
      state.interactHint = 'none';
      this.ticksSinceHint = HINT_REFRESH_TICKS;
      return false;
    }
    const pressed = this.interactBuffer > TIMER_EPSILON;
    this.ticksSinceHint++;
    if (!pressed && this.ticksSinceHint < HINT_REFRESH_TICKS) return false;
    this.ticksSinceHint = 0;
    const baseY = this.jumped ? Math.min(state.pos.y, this.takeoffY) : state.pos.y;
    const maxClimb = this.jumped ? t.VAULT_MAX_HEIGHT : t.MANTLE_MAX_HEIGHT;
    state.interactHint = this.parkour.planInteract(state, this.wishX, this.wishZ, baseY, maxClimb);
    if (!pressed || state.interactHint === 'none') return false;
    // A climb waits out the pause after the previous mantle; the press stays buffered meanwhile.
    if (state.interactHint === 'climb' && this.mantleCooldown > TIMER_EPSILON) return false;

    this.interactBuffer = 0;
    if (state.interactHint === 'vault') this.startVault(input, dt);
    else this.startMantle(input, dt);
    return true;
  }

  private startVault(input: InputFrame, dt: number): void {
    const state = this.state;
    this.leaveCurrentMode();
    this.parkour.beginVault(state);
    this.enterScriptedMove('vault');
    this.events.push({ type: 'vault', height: state.moveHeight, duration: state.moveDuration });
    this.updateScriptedMove(input, dt);
  }

  private startMantle(input: InputFrame, dt: number): void {
    const state = this.state;
    this.leaveCurrentMode();
    this.parkour.beginMantle(state);
    this.enterScriptedMove('mantle');
    this.events.push({ type: 'mantle', height: state.moveHeight, duration: state.moveDuration });
    this.updateScriptedMove(input, dt);
  }

  private enterScriptedMove(mode: 'vault' | 'mantle'): void {
    const state = this.state;
    this.setMode(mode);
    this.jumped = false;
    state.grounded = false;
    state.interactHint = 'none';
    this.coyoteAvailable = false;
    this.jumpCutArmed = false;
    this.wallCoyote = 0;
  }

  /**
   * Advances the vault or mantle in progress and hands back to normal movement when it ends. A
   * vault ends in the air just above its landing spot, so the landing decides the stance; a
   * mantle ends on its feet and decides it here, by the same rule.
   */
  private updateScriptedMove(input: InputFrame, dt: number): void {
    const t = this.tuning;
    const state = this.state;
    if (state.mode === 'vault') {
      if (!this.parkour.updateVault(state, dt)) return;
      // Leaves the player just above the landing spot, moving: the next tick lands or falls.
      state.flow += t.FLOW_GAIN_VAULT;
      this.setMode('air');
      return;
    }
    if (!this.parkour.updateMantle(state, dt)) return;
    state.flow += t.FLOW_GAIN_MANTLE;
    this.mantleCooldown = t.MANTLE_COOLDOWN;
    this.touchGround(this.parkour.mantleLedge);
    this.settleOnGround(input.slide);
  }

  // ------------------------------------------------------------------ ground, crouch, slide

  private updateGrounded(input: InputFrame, dt: number): void {
    const t = this.tuning;
    const state = this.state;
    const vel = state.vel;
    const speed = Math.hypot(vel.x, vel.z);

    // --- stance
    if (state.mode === 'slide') {
      const released = !input.slide && state.modeTime >= t.SLIDE_MIN_TIME - TIMER_EPSILON;
      if (speed < t.SLIDE_END_SPEED || state.modeTime >= t.SLIDE_MAX_TIME - TIMER_EPSILON || released) this.endSlide(input.slide);
    } else if (state.mode === 'crouch') {
      if (!input.slide && this.tryStandUp()) this.setMode('ground');
    } else if (input.slidePressed) {
      if (speed >= t.SLIDE_MIN_ENTRY_SPEED) this.startSlide();
      else this.startCrouch();
    }

    // --- jump (from a slide or crouch only when there is room to stand up)
    if (this.jumpBuffer > TIMER_EPSILON && this.tryStandUp()) {
      const fromSlide = state.mode === 'slide';
      if (fromSlide) this.events.push({ type: 'slideEnd' });
      this.startJump(fromSlide, false);
      this.updateAir(input, dt);
      return;
    }

    // --- velocity
    if (state.mode === 'slide') {
      this.parkour.updateSlideVelocity(state, dt);
    } else {
      // Pushing into a wall must not fight the motion along it: only the part of the wish that
      // is free to act counts, and it asks for proportionally less speed.
      this.physics.clipWishToWalls(state, this.wishX, this.wishZ);
      const clippedX = this.physics.clippedWishX;
      const clippedZ = this.physics.clippedWishZ;
      const free = Math.hypot(clippedX, clippedZ) * this.wishStrength;
      if (free > 1e-4) {
        const target = this.groundTargetSpeed(input) * free;
        const scale = this.wishStrength / free;
        // Crouched speed above the crouch pace (a slide let go under a low ceiling) is braked as
        // hard as the slide would have been: letting go of the key is not the faster way through.
        const overspeedDecay = state.mode === 'crouch' ? Math.max(t.OVERSPEED_DECAY, t.SLIDE_FRICTION) : t.OVERSPEED_DECAY;
        this.physics.applyGroundControl(vel, clippedX * scale, clippedZ * scale, target, dt, overspeedDecay);
      } else {
        this.physics.applyFriction(vel, t.GROUND_FRICTION, dt);
      }
    }

    // --- move
    const speedBefore = Math.hypot(vel.x, vel.z);
    const report = this.physics.move(state, dt, input.jump, true, true);
    this.applyWallImpact(report, speedBefore);
    if (report.ground) {
      this.groundSolid = report.ground;
      return;
    }
    // Ran or slid off an edge. The low hull is kept until there is room to stand.
    if (state.mode === 'slide') this.events.push({ type: 'slideEnd' });
    state.grounded = false;
    this.coyoteAvailable = true;
    this.setMode('air');
  }

  private startSlide(): void {
    const t = this.tuning;
    const state = this.state;
    const boostReady = this.slideBoostCooldown <= TIMER_EPSILON;
    this.parkour.beginSlide(state, boostReady);
    if (boostReady) {
      // One cooldown paces both rewards of a slide, so tapping the key repeatedly gains nothing.
      this.slideBoostCooldown = t.SLIDE_BOOST_COOLDOWN;
      state.flow += t.FLOW_GAIN_SLIDE;
    }
    this.setMode('slide');
    this.events.push({ type: 'slideStart', speed: Math.hypot(state.vel.x, state.vel.z) });
  }

  private startCrouch(): void {
    this.state.hullHeight = this.tuning.HULL_HEIGHT_LOW;
    this.setMode('crouch');
  }

  /**
   * A slide that has run its course. With the slide key still down the body stays low and goes on
   * crouched, and stands when the key is let go, as from any crouch: whoever keeps the key down
   * for the next duct must not be stood up in front of it. Without the key: back on the feet, or
   * crouched if something is overhead.
   */
  private endSlide(slideHeld: boolean): void {
    this.events.push({ type: 'slideEnd' });
    this.setMode(!slideHeld && this.tryStandUp() ? 'ground' : 'crouch');
  }

  /**
   * The stance of a body whose feet have just come onto a floor (a landing, the end of a pull-up).
   * A held slide key keeps it low: in a slide when it has the pace for one, crouched otherwise.
   * Without the key it stands, if there is room. The key is read as held, not as a press: it
   * usually went down in the air or during the pull-up, where a press has nothing to act on.
   */
  private settleOnGround(slideHeld: boolean): void {
    const state = this.state;
    if (!slideHeld) this.setMode(this.tryStandUp() ? 'ground' : 'crouch');
    else if (Math.hypot(state.vel.x, state.vel.z) >= this.tuning.SLIDE_MIN_ENTRY_SPEED) this.startSlide();
    else this.startCrouch();
  }

  /**
   * Restores the standing hull if there is headroom, where the body is or a few centimetres to
   * one side. Returns true if the hull is standing.
   */
  private tryStandUp(): boolean {
    const t = this.tuning;
    const state = this.state;
    if (state.hullHeight >= t.HULL_HEIGHT) return true;
    if (!this.physics.makeStandingRoom(state.pos, state.hullHeight)) return false;
    state.hullHeight = t.HULL_HEIGHT;
    return true;
  }

  // ------------------------------------------------------------------ air

  private startJump(fromSlide: boolean, fromCoyote: boolean): void {
    const state = this.state;
    state.vel.y = this.tuning.JUMP_SPEED;
    state.grounded = false;
    this.jumpBuffer = 0;
    this.coyoteAvailable = false;
    this.jumpCutArmed = true;
    this.jumped = true;
    this.doubleTapGuard = this.tuning.WALLJUMP_DOUBLE_TAP_GUARD;
    this.takeoffY = state.pos.y;
    this.setMode('air');
    this.events.push({ type: 'jump', fromSlide, fromCoyote });
  }

  /**
   * One airborne tick: late jumps, the jump cut, ledge grab and wall run, then steering and the
   * hull move.
   */
  private updateAir(input: InputFrame, dt: number): void {
    const t = this.tuning;
    const state = this.state;
    const vel = state.vel;
    this.tryStandUp();

    // --- late jumps: off a wall just left, or off the edge just run over
    if (this.jumpBuffer > TIMER_EPSILON) {
      if (this.wallCoyote > TIMER_EPSILON) {
        this.wallJump();
      } else if (this.coyoteAvailable && state.airTime <= t.COYOTE_TIME && this.tryStandUp()) {
        this.startJump(false, true);
      }
    }

    // --- variable jump height: letting go early caps the rise
    if (this.jumpCutArmed) {
      if (vel.y <= 0) {
        this.jumpCutArmed = false;
      } else if (!input.jump) {
        if (vel.y > t.JUMP_CUT_SPEED) vel.y = t.JUMP_CUT_SPEED;
        this.jumpCutArmed = false;
      }
    }

    // --- ledge grab, then wall run
    if (this.tryAutoMantle(input, dt)) return;
    if (this.parkour.findWallRun(state, input.moveZ > 0, dt)) {
      this.startWallRun();
      this.updateWallRun(input, dt);
      return;
    }

    // --- steer and move
    if (this.wishStrength > 0) this.physics.applyAirControl(vel, this.wishX, this.wishZ, this.wishStrength, dt);
    const speedBefore = Math.hypot(vel.x, vel.z);
    const report = this.physics.move(state, dt, input.jump, false, false);
    if (report.airStepped) this.events.push({ type: 'airStep' });
    this.applyWallImpact(report, speedBefore);
    if (report.ground) this.land(report, input);
  }

  /** Grabs a ledge the airborne player is pushing toward. Returns true if a mantle started. */
  private tryAutoMantle(input: InputFrame, dt: number): boolean {
    if (input.moveZ <= 0 || this.mantleCooldown > TIMER_EPSILON) return false;
    if (!this.parkour.planAutoMantle(this.state, this.wishX, this.wishZ, input.jump, true)) return false;
    this.startMantle(input, dt);
    return true;
  }

  /** Touchdown: landing event, the speed kept, and the stance to land in. */
  private land(report: MoveReport, input: InputFrame): void {
    const t = this.tuning;
    const state = this.state;
    const vel = state.vel;
    const impact = report.landingSpeed;
    const severity = impact >= t.LAND_HARD_SPEED ? 'hard' : impact >= t.LAND_MEDIUM_SPEED ? 'medium' : 'soft';
    // Holding slide on touchdown rolls the landing out: straight into a slide, all speed kept.
    const intoSlide = input.slide && Math.hypot(vel.x, vel.z) >= t.SLIDE_MIN_ENTRY_SPEED;
    // A roll saves the speed of a hard landing, not the flow.
    if (severity === 'hard') state.flow = Math.max(0, state.flow - t.FLOW_LOSS_HARD_LANDING);
    if (!intoSlide && severity !== 'soft') {
      const keep = severity === 'hard' ? t.LAND_HARD_KEEP : t.LAND_MEDIUM_KEEP;
      vel.x *= keep;
      vel.z *= keep;
    }

    this.touchGround(report.ground);
    this.events.push({ type: 'land', impact, severity, surface: state.surface, intoSlide });
    this.settleOnGround(input.slide);
  }

  /** The feet are on a floor again: everything that only lasts until then is reset. */
  private touchGround(ground: Solid | null): void {
    const state = this.state;
    state.grounded = true;
    this.groundSolid = ground;
    if (ground) state.surface = ground.surface;
    this.coyoteAvailable = false;
    this.jumpCutArmed = false;
    this.wallCoyote = 0;
    this.jumped = false;
    this.doubleTapGuard = 0;
    this.parkour.clearWallMemory();
  }

  // ------------------------------------------------------------------ wall run

  private startWallRun(): void {
    const t = this.tuning;
    const state = this.state;
    // The wall has caught a body that ran off the lip with no jump, ahead of the press that was on
    // its way. That press is the take-off the player meant, not a kick: it gets the same guard.
    if (this.coyoteAvailable) this.doubleTapGuard = t.WALLJUMP_DOUBLE_TAP_GUARD;
    this.parkour.beginWallRun(state);
    this.setMode('wallrun');
    this.jumped = false;
    this.jumpCutArmed = false;
    this.coyoteAvailable = false;
    if (state.wallSide !== 0) this.lastWallSide = state.wallSide;
    state.flow += t.FLOW_GAIN_WALLRUN;
    this.events.push({ type: 'wallRunStart', side: this.lastWallSide });
  }

  private updateWallRun(input: InputFrame, dt: number): void {
    const t = this.tuning;
    const state = this.state;
    // The second press of a double tap at the take-off, or a late first press after the wall has
    // caught the body by itself, is not a wish to leave the wall just reached: it is dropped, not
    // kept for later.
    if (this.doubleTapGuard > TIMER_EPSILON) this.jumpBuffer = 0;
    if (this.jumpBuffer > TIMER_EPSILON) {
      this.endWallRun('jump');
      this.wallJump();
      this.updateAir(input, dt);
      return;
    }
    // Let go, or out of time: the rest of the tick is an ordinary fall, so the body never pauses.
    // After a timeout (as after the end of the wall) a late jump is still a wall jump.
    const released = this.parkour.wallRunRelease(state, input, dt);
    if (released) {
      this.endWallRun(released);
      if (released === 'timeout') this.wallCoyote = t.WALL_COYOTE_TIME;
      this.updateAir(input, dt);
      return;
    }
    // A ledge ahead is grabbed rather than run into.
    if (input.moveZ > 0 && this.mantleCooldown <= TIMER_EPSILON) {
      if (this.parkour.planAutoMantle(state, this.wishX, this.wishZ, true, false)) {
        this.endWallRun('blocked');
        this.startMantle(input, dt);
        return;
      }
    }

    const speedBefore = Math.hypot(state.vel.x, state.vel.z);
    const reason = this.parkour.updateWallRun(state, dt);
    const report = this.physics.report;
    if (report.airStepped) this.events.push({ type: 'airStep' });
    if (reason === null) return;
    this.endWallRun(reason);
    if (reason === 'landed') this.land(report, input);
    else if (reason === 'blocked') this.applyWallImpact(report, speedBefore);
    else if (reason === 'wallEnd') this.wallCoyote = t.WALL_COYOTE_TIME;
  }

  private endWallRun(reason: WallRunEndReason): void {
    this.events.push({ type: 'wallRunEnd', reason });
    this.setMode('air');
  }

  private wallJump(): void {
    this.parkour.wallJump(this.state);
    this.jumped = false;
    this.jumpBuffer = 0;
    this.wallCoyote = 0;
    this.coyoteAvailable = false;
    this.events.push({ type: 'wallJump', side: this.lastWallSide });
  }

  // ------------------------------------------------------------------ shared

  private setMode(mode: MoveMode): void {
    const state = this.state;
    if (state.mode === mode) return;
    state.mode = mode;
    state.modeTime = 0;
    if (mode !== 'wallrun') state.wallSide = 0;
  }

  /** Closes whatever the current mode had open before a scripted move takes over. */
  private leaveCurrentMode(): void {
    if (this.state.mode === 'slide') this.events.push({ type: 'slideEnd' });
  }

  /** Running into a wall: a hard stop is reported and costs flow in proportion to the speed lost. */
  private applyWallImpact(report: MoveReport, speedBefore: number): void {
    if (report.removedSpeed < this.tuning.BONK_MIN_SPEED) return;
    const state = this.state;
    state.flow *= Math.max(0, 1 - report.removedSpeed / speedBefore);
    this.events.push({ type: 'bonk', speed: report.removedSpeed });
  }

  /** Bookkeeping common to all modes, done once the tick's movement is final. */
  private finishTick(dt: number): void {
    const t = this.tuning;
    const state = this.state;
    const mode = state.mode;
    const speed = Math.hypot(state.vel.x, state.vel.z);
    state.speed = speed;
    const scripted = mode === 'vault' || mode === 'mantle';
    state.airTime = state.grounded || scripted ? 0 : state.airTime + dt;
    state.eyeHeightTarget = state.hullHeight < t.HULL_HEIGHT ? t.EYE_HEIGHT_LOW : t.EYE_HEIGHT;

    // Flow: earned by staying fast on a surface, lost by slowing down on the ground. Time in the
    // air is neutral, so a long jump neither pays nor costs.
    if (speed >= t.FLOW_KEEP_SPEED) {
      if (mode === 'ground' || mode === 'slide' || mode === 'wallrun') state.flow += t.FLOW_BUILD_RATE * dt;
    } else if (state.grounded) {
      state.flow -= t.FLOW_DECAY_RATE * dt;
    }
    state.flow = Math.max(0, Math.min(1, state.flow));

    // The surface under the feet, or under the hand and foot on a wall; kept while in the air.
    const onWall = mode === 'wallrun';
    const contact = onWall ? this.parkour.wallSolid : state.grounded ? this.groundSolid : null;
    if (contact) state.surface = contact.surface;

    // Footsteps: on the ground and along walls, one per stride. The stride phase runs 0..1 over
    // two steps (footfalls at 0.5 and at the wrap) and simply stops advancing in the air.
    if (onWall || mode === 'ground' || mode === 'crouch') {
      let stride = lerp(t.STRIDE_LENGTH_RUN, t.STRIDE_LENGTH_SPRINT, unlerp(t.RUN_SPEED, t.SPRINT_SPEED, speed));
      if (mode === 'crouch') stride *= t.STRIDE_CROUCH_FACTOR;
      const travelled = Math.hypot(state.pos.x - state.prevPos.x, state.pos.z - state.prevPos.z);
      const before = state.stridePhase;
      let phase = before + travelled / (2 * stride);
      if (before < 0.5 && phase >= 0.5) {
        this.events.push({ type: 'footstep', foot: -1, surface: state.surface, speed, onWall });
      }
      if (phase >= 1) {
        phase -= Math.floor(phase);
        this.events.push({ type: 'footstep', foot: 1, surface: state.surface, speed, onWall });
      }
      state.stridePhase = phase;
    }
  }
}
