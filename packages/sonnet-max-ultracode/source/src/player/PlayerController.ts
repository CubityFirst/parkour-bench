/**
 * PlayerController - the player's movement state machine.
 *
 * Modes: ground | air | slide | wallrun | vault | mantle. Each fixed step (1/120 s):
 *   1. timers/buffers tick, the wish direction is derived from input + yaw,
 *   2. the active mode sets the velocity (acceleration, friction, gravity, wall run lock...),
 *   3. PhysicsBody moves it through the world with exact swept collision,
 *   4. transitions (landing, leaving the ground, ledge grabs) and events are resolved.
 *
 * Feel principles (see config.ts for the numbers):
 *   - momentum: speed is only ever bled by friction/landing/collisions, never clamped back to a "run speed";
 *     sprinting for a while raises the top speed (momentum meter) and jumps/slides/vaults keep what you have.
 *   - forgiveness: coyote time, jump buffering, slide buffering, wall-jump grace, auto ledge-grab, step-ups.
 *   - no exploits: wall runs are limited per wall / per airtime, air steering can never add speed beyond
 *     max(current, AIR_SPEED_CAP), hard landings cost speed, absolute horizontal speed cap.
 *
 * `PlayerState` (src/types.ts) is the read-only view for camera / audio / HUD.
 */
import { Vector3 } from 'three';
import { CAMERA, MANTLE, MOVE, PLAYER, SLIDE, VAULT, WALL_RUN } from '../config';
import type { PlayerEvents, PlayerInput, PlayerState, SpawnPoint } from '../types';
import { Emitter } from '../utils/Emitter';
import { clamp, clamp01, damp, wrapAngle } from '../utils/math';
import type { CollisionWorld } from '../world/CollisionWorld';
import { createWallHit, KinematicPath, ParkourSystem } from './ParkourSystem';
import { PhysicsBody } from './PlayerPhysics';

/** How long a slide press is remembered while airborne (lets you press Ctrl just before touchdown). */
const SLIDE_BUFFER = 0.22;
/** After leaving a wall (timeout / wall end) a jump press still counts as a wall jump for this long. */
const WALL_JUMP_GRACE = 0.14;
/** Rotation rate used to steer velocity while above top speed on the ground (rad/s). */
const OVERSPEED_TURN_RATE = 7;
/** Longest drop that is walked down (no air phase) when stepping off a ledge. */
const STEP_DOWN = 0.3;

export class PlayerController {
  readonly events = new Emitter<PlayerEvents>();
  readonly body: PhysicsBody;
  readonly state: PlayerState;
  /** Position at the start of the latest step (for render interpolation). */
  readonly prevPosition = new Vector3();
  /** Height of the last place the player was supported (ground / wall run / mantle); used for fall respawns. */
  lastSupportedY = 0;

  private readonly parkour: ParkourSystem;
  private readonly path = new KinematicPath();
  private readonly wall = createWallHit();
  private readonly tmp = new Vector3();

  private coyote = 0;
  private jumpBuffer = 0;
  private slideBuffer = 0;
  /** Remaining time during which an early E press keeps trying to vault / climb. */
  private actionBuffer = 0;
  private slideCooldown = 0;
  private wallCooldown = 0;
  private wallGrace = 0;
  private mantleCooldown = 0;
  private jumping = false;
  private jumpedSinceGround = false;
  private wallRunTime = 0;
  private wallTotalTime = 0;
  private wallAttaches = 0;
  private lastWallBoxId = -1;
  private wallLost = 0;
  private runSpeed = 0;
  private wallUsable = false; // wall info valid for a grace jump

  constructor(world: CollisionWorld) {
    this.body = new PhysicsBody(world);
    this.parkour = new ParkourSystem(world, this.body);
    this.state = {
      position: this.body.pos,
      velocity: this.body.vel,
      yaw: 0,
      pitch: 0,
      mode: 'air',
      grounded: false,
      speed: 0,
      height: PLAYER.STAND_HEIGHT,
      eyeHeight: PLAYER.EYE_STAND,
      wallSide: 0,
      wallRunProgress: 0,
      slideTime: 0,
      vaultProgress: 0,
      mantleProgress: 0,
      inputX: 0,
      inputY: 0,
      sprinting: false,
      momentum: 0,
      stridePhase: 0,
      stepOffset: 0,
      lastLandImpact: 0,
      timeSinceLanding: 10,
      airTime: 0,
    };
  }

  /* ------------------------------------------------------------------------ */
  /*  Public API                                                               */
  /* ------------------------------------------------------------------------ */

  /** Apply mouse look (radians). Called at render rate so there is no added latency. */
  addLook(dYaw: number, dPitch: number): void {
    const s = this.state;
    s.yaw = wrapAngle(s.yaw + dYaw);
    s.pitch = clamp(s.pitch + dPitch, -CAMERA.MAX_PITCH, CAMERA.MAX_PITCH);
  }

  /** Teleport to a spawn point and reset every movement state (start, checkpoint respawn). */
  respawn(spawn: SpawnPoint): void {
    const b = this.body;
    const s = this.state;
    b.pos.set(spawn.x, spawn.y + 0.001, spawn.z);
    b.vel.set(0, 0, 0);
    b.halfW = PLAYER.HALF_WIDTH;
    b.setHeight(PLAYER.STAND_HEIGHT);
    b.depenetrate();
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.slideBuffer = 0;
    this.actionBuffer = 0;
    this.slideCooldown = 0;
    this.wallCooldown = 0;
    this.wallGrace = 0;
    this.mantleCooldown = 0.2;
    this.jumping = false;
    this.jumpedSinceGround = false;
    this.wallRunTime = 0;
    this.wallTotalTime = 0;
    this.wallAttaches = 0;
    this.lastWallBoxId = -1;
    this.wallLost = 0;
    this.wallUsable = false;
    this.path.elapsed = 0;
    s.yaw = spawn.yaw;
    s.pitch = 0;
    s.mode = 'air';
    s.wallSide = 0;
    s.wallRunProgress = 0;
    s.slideTime = 0;
    s.vaultProgress = 0;
    s.mantleProgress = 0;
    s.momentum = 0;
    s.stepOffset = 0;
    s.lastLandImpact = 0;
    s.timeSinceLanding = 10;
    s.airTime = 0;
    s.sprinting = false;
    s.stridePhase = 0;
    s.eyeHeight = PLAYER.EYE_STAND;
    s.height = PLAYER.STAND_HEIGHT;
    const grounded = b.probeGround();
    s.mode = grounded ? 'ground' : 'air';
    s.grounded = grounded;
    s.speed = 0;
    this.lastSupportedY = b.pos.y;
    this.prevPosition.copy(b.pos);
    this.events.emit('respawn', {});
  }

  /** Advance the simulation by one fixed step. */
  step(dt: number, input: PlayerInput): void {
    const s = this.state;
    const b = this.body;
    this.prevPosition.copy(b.pos);

    // --- timers ---------------------------------------------------------------
    this.coyote = Math.max(0, this.coyote - dt);
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
    this.slideBuffer = Math.max(0, this.slideBuffer - dt);
    this.actionBuffer = Math.max(0, this.actionBuffer - dt);
    this.slideCooldown = Math.max(0, this.slideCooldown - dt);
    this.wallCooldown = Math.max(0, this.wallCooldown - dt);
    this.wallGrace = Math.max(0, this.wallGrace - dt);
    this.mantleCooldown = Math.max(0, this.mantleCooldown - dt);
    s.timeSinceLanding += dt;
    s.stepOffset = damp(s.stepOffset, 0, 16, dt);
    if (Math.abs(s.stepOffset) < 1e-4) s.stepOffset = 0;

    if (input.jumpPressed) this.jumpBuffer = MOVE.JUMP_BUFFER;
    if (input.slidePressed) this.slideBuffer = SLIDE_BUFFER;
    if (input.vaultPressed) this.actionBuffer = VAULT.BUFFER;
    s.inputX = input.moveX;
    s.inputY = input.moveY;

    // --- wish direction (unit length at most) ----------------------------------------
    const sin = Math.sin(s.yaw);
    const cos = Math.cos(s.yaw);
    let wx = -sin * input.moveY + cos * input.moveX;
    let wz = -cos * input.moveY - sin * input.moveX;
    const wl = Math.hypot(wx, wz);
    if (wl > 1) {
      wx /= wl;
      wz /= wl;
    }

    // --- contextual action (E): vault, else climb ----------------------------------------
    // An E press made a little early keeps trying for VAULT.BUFFER seconds, so it works as soon as the obstacle is in reach.
    if (this.actionBuffer > 0 && (s.mode === 'ground' || s.mode === 'air') && this.tryContextAction()) this.actionBuffer = 0;

    // --- mode update -------------------------------------------------------------------
    switch (s.mode) {
      case 'ground':
        this.stepGround(dt, input, wx, wz);
        break;
      case 'air':
        this.stepAir(dt, input, wx, wz);
        break;
      case 'slide':
        this.stepSlide(dt, input, wx, wz);
        break;
      case 'wallrun':
        this.stepWallRun(dt, input);
        break;
      case 'vault':
      case 'mantle':
        this.stepPath(dt);
        break;
    }

    this.postStep(dt, input);
  }

  /* ------------------------------------------------------------------------ */
  /*  Ground                                                                   */
  /* ------------------------------------------------------------------------ */

  private stepGround(dt: number, input: PlayerInput, wx: number, wz: number): void {
    const b = this.body;
    const s = this.state;
    const v = b.vel;

    if (this.jumpBuffer > 0) {
      this.startJump(false);
      this.stepAir(dt, input, wx, wz);
      return;
    }
    if ((input.slidePressed || this.slideBuffer > 0) && this.slideCooldown <= 0) {
      this.startSlide();
      this.stepSlide(dt, input, wx, wz);
      return;
    }

    const speedBefore = Math.hypot(v.x, v.z);
    const sprinting = input.sprint && input.moveY > 0.1;
    const top = sprinting ? MOVE.SPRINT_SPEED + MOVE.MOMENTUM_BONUS * s.momentum : MOVE.WALK_SPEED;
    const landingFriction = s.timeSinceLanding < MOVE.LANDING_FRICTION_TIME && !sprinting ? 2.2 : 1;
    const wlen = Math.hypot(wx, wz);

    if (wlen > 0.01) {
      const target = top * Math.min(1, wlen);
      if (speedBefore > target + 0.3) {
        // Faster than we may run: keep the momentum, bleed it slowly and let the player steer.
        const newSpeed = Math.max(target, speedBefore - MOVE.OVERSPEED_DECEL * landingFriction * dt);
        this.steerVelocity(wx, wz, OVERSPEED_TURN_RATE, dt, newSpeed);
      } else {
        // Accelerate toward the wish velocity (vector approach: direction changes cost speed).
        const dvx = wx * target - v.x;
        const dvz = wz * target - v.z;
        const dl = Math.hypot(dvx, dvz);
        if (dl > 1e-6) {
          const stepLen = Math.min(dl, MOVE.GROUND_ACCEL * dt);
          v.x += (dvx / dl) * stepLen;
          v.z += (dvz / dl) * stepLen;
        }
      }
    } else if (speedBefore > 0) {
      const newSpeed = Math.max(0, speedBefore - MOVE.GROUND_DECEL * landingFriction * dt);
      const k = newSpeed / speedBefore;
      v.x *= k;
      v.z *= k;
    }

    b.move(dt, true);
    this.registerStep(speedBefore);
    if (b.stepUp > 0) s.stepOffset -= b.stepUp;

    if (!b.probeGround() && !b.stickToGround(STEP_DOWN)) {
      // Walked off an edge.
      s.mode = 'air';
      this.coyote = MOVE.COYOTE_TIME;
      this.jumping = false;
    } else {
      this.lastSupportedY = b.pos.y;
    }
  }

  /** Rotate the horizontal velocity toward (wx, wz) at most `rate` rad/s and set its speed. */
  private steerVelocity(wx: number, wz: number, rate: number, dt: number, newSpeed: number): void {
    const v = this.body.vel;
    const cur = Math.atan2(v.z, v.x);
    const want = Math.atan2(wz, wx);
    const delta = wrapAngle(want - cur);
    const maxTurn = rate * dt;
    const a = cur + clamp(delta, -maxTurn, maxTurn);
    v.x = Math.cos(a) * newSpeed;
    v.z = Math.sin(a) * newSpeed;
  }

  /* ------------------------------------------------------------------------ */
  /*  Jump / air                                                               */
  /* ------------------------------------------------------------------------ */

  private startJump(fromSlide: boolean): void {
    const b = this.body;
    const s = this.state;
    b.vel.y = MOVE.JUMP_SPEED;
    b.grounded = false;
    s.mode = 'air';
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumping = true;
    this.jumpedSinceGround = true;
    this.events.emit('jump', { fromSlide, fromWall: false });
  }

  private stepAir(dt: number, input: PlayerInput, wx: number, wz: number): void {
    const b = this.body;
    const v = b.vel;

    // Stand back up in the air as soon as there is room (slid off a ledge).
    if (b.height < PLAYER.STAND_HEIGHT - 1e-6 && b.canStandUp()) this.standUp();

    // Coyote jump / wall-jump grace.
    if (this.jumpBuffer > 0) {
      if (this.wallGrace > 0 && this.wallUsable) {
        this.wallJump();
      } else if (this.coyote > 0 && !this.jumpedSinceGround) {
        this.startJump(false);
      }
    }

    // Contextual traversal starts.
    if (this.tryStartWallRun()) {
      this.stepWallRun(dt, input);
      return;
    }
    if (this.tryAutoMantle(input)) {
      this.stepPath(dt);
      return;
    }

    // Variable jump height: releasing the button while rising cuts the ascent.
    if (this.jumping) {
      if (v.y <= 0) this.jumping = false;
      else if (!input.jumpHeld && v.y > MOVE.JUMP_CUT_SPEED) {
        v.y = MOVE.JUMP_CUT_SPEED;
        this.jumping = false;
      }
    }

    // Gravity (heavier when falling so jumps feel athletic, not floaty).
    const g = v.y > 0 ? MOVE.GRAVITY_UP : MOVE.GRAVITY_DOWN;
    v.y = Math.max(v.y - g * dt, -MOVE.TERMINAL_FALL);

    // Limited air control: steer / brake, never gain speed beyond max(current, AIR_SPEED_CAP).
    if (Math.hypot(wx, wz) > 0.01) {
      const speed = Math.hypot(v.x, v.z);
      let nvx = v.x + wx * MOVE.AIR_ACCEL * dt;
      let nvz = v.z + wz * MOVE.AIR_ACCEL * dt;
      const nspeed = Math.hypot(nvx, nvz);
      const limit = Math.max(speed, MOVE.AIR_SPEED_CAP);
      if (nspeed > limit) {
        const k = limit / nspeed;
        nvx *= k;
        nvz *= k;
      }
      v.x = nvx;
      v.z = nvz;
    }

    const speedBefore = Math.hypot(v.x, v.z);
    b.move(dt, false);
    this.registerStep(speedBefore);

    if (v.y <= 0.01 && b.probeGround()) this.land(Math.max(0, -b.preMoveVy), input);
  }

  /** Touchdown: events, hard-landing cost, landing slide. */
  private land(impact: number, input: PlayerInput): void {
    const b = this.body;
    const s = this.state;
    const v = b.vel;
    s.mode = 'ground';
    s.lastLandImpact = impact;
    s.timeSinceLanding = 0;
    s.airTime = 0;
    this.jumping = false;
    this.jumpedSinceGround = false;
    this.wallTotalTime = 0;
    this.wallAttaches = 0;
    this.lastWallBoxId = -1;
    this.wallGrace = 0;
    this.wallUsable = false;
    this.lastSupportedY = b.pos.y;

    const speed = Math.hypot(v.x, v.z);
    const wantSlide = input.slideHeld || this.slideBuffer > 0;
    const hard = impact > MOVE.HARD_LANDING_SPEED;
    if (impact > 3) this.events.emit('land', { impact, hard });

    if (hard && !(wantSlide && speed >= SLIDE.MIN_SPEED)) {
      // Rolling out of a hard landing (slide) keeps momentum; otherwise it costs speed.
      const loss = clamp01((impact - MOVE.HARD_LANDING_SPEED) / (30 - MOVE.HARD_LANDING_SPEED)) * MOVE.HARD_LANDING_MAX_LOSS;
      v.x *= 1 - loss;
      v.z *= 1 - loss;
    }
    if (wantSlide && this.slideCooldown <= 0) this.startSlide();
  }

  /* ------------------------------------------------------------------------ */
  /*  Slide / crouch                                                           */
  /* ------------------------------------------------------------------------ */

  private startSlide(): void {
    const b = this.body;
    const s = this.state;
    s.mode = 'slide';
    b.setHeight(PLAYER.SLIDE_HEIGHT);
    s.height = PLAYER.SLIDE_HEIGHT;
    s.eyeHeight = PLAYER.EYE_SLIDE;
    s.slideTime = 0;
    this.slideBuffer = 0;
    this.events.emit('slideStart', { speed: Math.hypot(b.vel.x, b.vel.z) });
  }

  private standUp(): void {
    const s = this.state;
    this.body.setHeight(PLAYER.STAND_HEIGHT);
    s.height = PLAYER.STAND_HEIGHT;
    s.eyeHeight = PLAYER.EYE_STAND;
  }

  private endSlide(): void {
    this.standUp();
    this.slideCooldown = SLIDE.COOLDOWN;
    this.events.emit('slideEnd', {});
  }

  private stepSlide(dt: number, input: PlayerInput, wx: number, wz: number): void {
    const b = this.body;
    const s = this.state;
    const v = b.vel;
    s.slideTime += dt;
    const canStand = b.canStandUp();

    // Jump out of the slide (needs headroom).
    if (this.jumpBuffer > 0 && canStand) {
      this.endSlide();
      this.startJump(true);
      this.stepAir(dt, input, wx, wz);
      return;
    }

    const speedBefore = Math.hypot(v.x, v.z);
    const wlen = Math.hypot(wx, wz);
    if (speedBefore > SLIDE.END_SPEED) {
      // Sliding: friction + gentle steering, momentum otherwise preserved.
      const newSpeed = Math.max(0, speedBefore - SLIDE.FRICTION * dt);
      if (wlen > 0.01) this.steerVelocity(wx, wz, SLIDE.STEER_RATE, dt, newSpeed);
      else {
        const k = newSpeed / speedBefore;
        v.x *= k;
        v.z *= k;
      }
    } else {
      // Crouch walking.
      const target = MOVE.CROUCH_SPEED * Math.min(1, wlen);
      const dvx = wx * target - v.x;
      const dvz = wz * target - v.z;
      const dl = Math.hypot(dvx, dvz);
      if (dl > 1e-6) {
        const stepLen = Math.min(dl, MOVE.GROUND_ACCEL * 0.5 * dt);
        v.x += (dvx / dl) * stepLen;
        v.z += (dvz / dl) * stepLen;
      }
    }

    b.move(dt, true);
    this.registerStep(speedBefore);
    if (b.stepUp > 0) s.stepOffset -= b.stepUp;

    if (!b.probeGround() && !b.stickToGround(STEP_DOWN)) {
      // Slid off an edge: airborne (stand up as soon as there is room).
      this.events.emit('slideEnd', {});
      s.mode = 'air';
      this.coyote = MOVE.COYOTE_TIME;
      this.jumping = false;
      this.slideCooldown = SLIDE.COOLDOWN;
      return;
    }
    this.lastSupportedY = b.pos.y;

    // Released the key (or no more crouch input) and there is room: stand up.
    if (!input.slideHeld && b.canStandUp()) {
      s.mode = 'ground';
      this.endSlide();
    }
  }

  /* ------------------------------------------------------------------------ */
  /*  Wall run                                                                 */
  /* ------------------------------------------------------------------------ */

  private tryStartWallRun(): boolean {
    const b = this.body;
    const s = this.state;
    const v = b.vel;
    if (this.wallCooldown > 0 || this.wallAttaches >= WALL_RUN.MAX_ATTACHES || this.wallTotalTime >= WALL_RUN.MAX_TOTAL_TIME) return false;
    const speed = Math.hypot(v.x, v.z);
    if (speed < WALL_RUN.MIN_SPEED || s.airTime < 0.06) return false;
    if (b.heightAboveGround(WALL_RUN.MIN_HEIGHT_ABOVE_GROUND + 0.05) < WALL_RUN.MIN_HEIGHT_ABOVE_GROUND) return false;
    if (!this.parkour.detectWall(v.x, v.z, this.wall)) return false;
    if (this.wall.box && this.wall.box.id === this.lastWallBoxId) return false;

    const w = this.wall;
    s.mode = 'wallrun';
    s.wallSide = w.side;
    this.wallRunTime = 0;
    this.wallAttaches++;
    this.lastWallBoxId = w.box ? w.box.id : -1;
    this.wallLost = 0;
    this.wallUsable = true;
    this.runSpeed = Math.max(WALL_RUN.HOLD_SPEED, speed * 0.98);
    this.jumping = false;
    // Lock onto the wall: velocity along it, upward motion capped so a wall run can never climb.
    v.x = w.tx * this.runSpeed;
    v.z = w.tz * this.runSpeed;
    v.y = clamp(v.y, -WALL_RUN.MAX_FALL_SPEED, WALL_RUN.ATTACH_LIFT);
    this.lastSupportedY = Math.max(this.lastSupportedY, b.pos.y - 2);
    this.events.emit('wallRunStart', { side: w.side });
    return true;
  }

  private stepWallRun(dt: number, input: PlayerInput): void {
    const b = this.body;
    const s = this.state;
    const v = b.vel;
    const w = this.wall;
    this.wallRunTime += dt;
    this.wallTotalTime += dt;
    s.wallRunProgress = clamp01(this.wallRunTime / WALL_RUN.MAX_TIME);

    if (this.parkour.trackWall(w)) this.wallLost = 0;
    else {
      this.wallLost += dt;
      if (this.wallLost > 0.12) {
        this.endWallRun('lost');
        return;
      }
    }

    if (this.jumpBuffer > 0) {
      this.wallJump();
      return;
    }
    if (input.slidePressed) {
      v.x += w.nx * 1.5;
      v.z += w.nz * 1.5;
      this.endWallRun('cancel');
      return;
    }
    if (this.wallRunTime >= WALL_RUN.MAX_TIME || this.wallTotalTime >= WALL_RUN.MAX_TOTAL_TIME) {
      v.x = w.tx * this.runSpeed + w.nx * 1.5;
      v.z = w.tz * this.runSpeed + w.nz * 1.5;
      this.endWallRun('timeout');
      return;
    }

    // Keep the speed (gently decaying toward HOLD_SPEED); no forward input bleeds it quickly.
    if (input.moveY < 0.1) this.runSpeed -= 7 * dt;
    else this.runSpeed = Math.max(WALL_RUN.HOLD_SPEED, this.runSpeed - 0.35 * dt);
    if (this.runSpeed < 5) {
      this.endWallRun('lost');
      return;
    }

    // Pull onto the wall face (closes the entry gap), then a light constant pressure to stay in contact.
    const pull = w.gap > 0.01 ? Math.min(w.gap / dt, 6) : 0.5;
    v.x = w.tx * this.runSpeed - w.nx * pull;
    v.z = w.tz * this.runSpeed - w.nz * pull;
    v.y = Math.max(v.y - MOVE.GRAVITY_DOWN * WALL_RUN.GRAVITY_SCALE * dt, -WALL_RUN.MAX_FALL_SPEED);

    b.move(dt, false);
    const blockedAlong = (Math.abs(w.tx) > 0.5 && b.blockedX) || (Math.abs(w.tz) > 0.5 && b.blockedZ);
    if (blockedAlong) {
      this.endWallRun('lost');
      return;
    }
    if (v.y <= 0.01 && b.probeGround()) {
      this.endWallRun('landed');
      this.land(Math.max(0, -b.preMoveVy), input);
    } else {
      this.lastSupportedY = Math.max(this.lastSupportedY, b.pos.y - 2);
    }
  }

  private endWallRun(reason: PlayerEvents['wallRunEnd']['reason']): void {
    const s = this.state;
    if (s.mode === 'wallrun') s.mode = 'air';
    s.wallSide = 0;
    s.wallRunProgress = 0;
    this.wallCooldown = WALL_RUN.COOLDOWN;
    if (reason === 'lost' || reason === 'timeout') this.wallGrace = WALL_JUMP_GRACE;
    this.events.emit('wallRunEnd', { reason });
  }

  /** Jump away from the wall: along the wall at run speed, outward, and up. */
  private wallJump(): void {
    const b = this.body;
    const s = this.state;
    const w = this.wall;
    const speed = Math.max(this.runSpeed, 7.5, Math.hypot(b.vel.x, b.vel.z) * 0.9);
    b.vel.x = w.tx * speed + w.nx * WALL_RUN.JUMP_OUT;
    b.vel.z = w.tz * speed + w.nz * WALL_RUN.JUMP_OUT;
    b.vel.y = WALL_RUN.JUMP_UP;
    const wasRunning = s.mode === 'wallrun';
    s.mode = 'air';
    s.wallSide = 0;
    s.wallRunProgress = 0;
    this.jumping = false;
    this.jumpBuffer = 0;
    this.wallGrace = 0;
    this.wallUsable = false;
    this.wallCooldown = WALL_RUN.COOLDOWN;
    this.events.emit('jump', { fromSlide: false, fromWall: true });
    if (wasRunning) this.events.emit('wallRunEnd', { reason: 'jump' });
  }

  /* ------------------------------------------------------------------------ */
  /*  Vault / mantle                                                           */
  /* ------------------------------------------------------------------------ */

  /** E pressed: vault a low obstacle, otherwise climb a ledge within reach. Returns true when a move started. */
  private tryContextAction(): boolean {
    const b = this.body;
    const s = this.state;
    const speed = Math.hypot(b.vel.x, b.vel.z);
    const fx = -Math.sin(s.yaw);
    const fz = -Math.cos(s.yaw);
    // Try the direction of travel first, then where the player is looking.
    const dirs: [number, number][] = [];
    if (speed > 2) dirs.push([b.vel.x / speed, b.vel.z / speed]);
    dirs.push([fx, fz]);
    for (const [dx, dz] of dirs) {
      if (this.parkour.planVault(dx, dz, speed, this.path)) {
        this.beginPath('vault');
        return true;
      }
    }
    for (const [dx, dz] of dirs) {
      if (this.parkour.planMantle(dx, dz, speed, this.path)) {
        this.beginPath('mantle');
        return true;
      }
    }
    return false;
  }

  /** Airborne next to a ledge just above the hands while pushing forward: grab and climb. */
  private tryAutoMantle(input: PlayerInput): boolean {
    if (this.mantleCooldown > 0) return false;
    if (!(input.moveY > 0.1 || input.jumpHeld)) return false;
    const b = this.body;
    const s = this.state;
    const v = b.vel;
    if (v.y > MANTLE.MAX_RISE_SPEED || v.y < -MANTLE.MAX_FALL_SPEED) return false;
    const speed = Math.hypot(v.x, v.z);
    const dx = speed > 1 ? v.x / speed : -Math.sin(s.yaw);
    const dz = speed > 1 ? v.z / speed : -Math.cos(s.yaw);
    if (this.parkour.planMantle(dx, dz, speed, this.path)) {
      this.beginPath('mantle');
      return true;
    }
    return false;
  }

  private beginPath(kind: 'vault' | 'mantle'): void {
    const s = this.state;
    const b = this.body;
    // Stand up for the move (vault/mantle plans assume a standing body).
    if (b.height < PLAYER.STAND_HEIGHT) this.standUp();
    s.mode = kind;
    s.vaultProgress = 0;
    s.mantleProgress = 0;
    b.grounded = false;
    this.coyote = 0;
    this.jumping = false;
    this.wallGrace = 0;
    this.events.emit(kind, { height: this.path.height });
  }

  private stepPath(dt: number): void {
    const s = this.state;
    const b = this.body;
    const p = this.path;
    p.elapsed += dt;
    p.sample(this.tmp);
    b.vel.set((this.tmp.x - b.pos.x) / dt, (this.tmp.y - b.pos.y) / dt, (this.tmp.z - b.pos.z) / dt);
    b.pos.copy(this.tmp);
    if (p.kind === 'vault') s.vaultProgress = p.progress;
    else s.mantleProgress = p.progress;
    if (p.done) this.finishPath();
  }

  private finishPath(): void {
    const s = this.state;
    const b = this.body;
    const p = this.path;
    b.pos.set(p.endX, p.endY, p.endZ);
    b.vel.copy(p.exitVelocity);
    b.depenetrate();
    const wasMantle = p.kind === 'mantle';
    s.vaultProgress = 0;
    s.mantleProgress = 0;
    this.mantleCooldown = 0.25;
    if (b.probeGround()) {
      s.mode = 'ground';
      this.lastSupportedY = b.pos.y;
      this.jumpedSinceGround = false;
      this.wallTotalTime = 0;
      this.wallAttaches = 0;
      this.lastWallBoxId = -1;
    } else {
      s.mode = 'air';
      this.coyote = MOVE.COYOTE_TIME;
      this.jumpedSinceGround = true;
    }
    if (wasMantle) s.timeSinceLanding = MOVE.LANDING_FRICTION_TIME; // no landing friction after a climb
  }

  /* ------------------------------------------------------------------------ */
  /*  Bookkeeping                                                              */
  /* ------------------------------------------------------------------------ */

  /** Collision feedback after a move: bump event + momentum loss when we hit something hard. */
  private registerStep(speedBefore: number): void {
    const b = this.body;
    const s = this.state;
    const speedAfter = Math.hypot(b.vel.x, b.vel.z);
    if (speedBefore > 6 && speedBefore - speedAfter > 4.5) {
      this.events.emit('bump', { speed: speedBefore - speedAfter });
      s.momentum = 0;
    }
  }

  private postStep(dt: number, input: PlayerInput): void {
    const s = this.state;
    const b = this.body;
    const v = b.vel;

    // Absolute speed cap (kinematic moves are exempt: their speed is the path speed).
    if (s.mode !== 'vault' && s.mode !== 'mantle') {
      const h = Math.hypot(v.x, v.z);
      if (h > MOVE.MAX_HORIZONTAL_SPEED) {
        const k = MOVE.MAX_HORIZONTAL_SPEED / h;
        v.x *= k;
        v.z *= k;
      }
    }

    // Robustness: never continue with a corrupted state.
    if (!Number.isFinite(b.pos.x + b.pos.y + b.pos.z + v.x + v.y + v.z)) {
      b.pos.copy(this.prevPosition);
      v.set(0, 0, 0);
    }

    const speed = Math.hypot(v.x, v.z);
    s.speed = speed;
    s.grounded = b.grounded && (s.mode === 'ground' || s.mode === 'slide');
    s.height = b.height;
    s.eyeHeight = b.height <= PLAYER.SLIDE_HEIGHT + 1e-3 ? PLAYER.EYE_SLIDE : PLAYER.EYE_STAND;
    s.sprinting = input.sprint && input.moveY > 0.1 && (s.mode === 'ground' || s.mode === 'air') && speed > 1;

    if (s.mode === 'air' || s.mode === 'wallrun') s.airTime += dt;
    else if (s.mode === 'ground' || s.mode === 'slide') s.airTime = 0;

    // Momentum meter: earned by sustained forward sprinting on the ground, kept through jumps.
    if (s.mode === 'ground') {
      if (s.sprinting && speed >= MOVE.SPRINT_SPEED * 0.85) s.momentum += dt / MOVE.MOMENTUM_FILL_TIME;
      else s.momentum -= dt * (s.sprinting ? 0.6 : 1.6);
    } else if (s.mode === 'wallrun') {
      s.momentum += dt / (MOVE.MOMENTUM_FILL_TIME * 2);
    } else if (s.mode === 'slide') {
      s.momentum -= dt * 0.15;
    }
    s.momentum = clamp01(s.momentum);

    // Stride phase: one half cycle (PI) per footstep, driven by distance covered.
    const striding = ((s.mode === 'ground' && b.grounded) || s.mode === 'wallrun') && speed > 0.8;
    if (striding) {
      const stepLen = 1.1 + 0.14 * speed;
      const prevIdx = Math.floor(s.stridePhase / Math.PI);
      s.stridePhase += (Math.PI * speed * dt) / stepLen;
      const idx = Math.floor(s.stridePhase / Math.PI);
      if (idx > prevIdx) {
        this.events.emit('footstep', {
          foot: (idx & 1) as 0 | 1,
          intensity: clamp(speed / 12, 0.25, 1),
          onWall: s.mode === 'wallrun',
        });
      }
      if (s.stridePhase > 2000 * Math.PI) s.stridePhase -= 2000 * Math.PI;
    }
  }

  /** Axis aligned bounds of the player (shared object). */
  getBounds(): ReturnType<PhysicsBody['getBounds']> {
    return this.body.getBounds();
  }

  /** Plain-data snapshot for debugging / tests. */
  snapshot(): Record<string, number | string | boolean> {
    const s = this.state;
    const b = this.body;
    return {
      x: b.pos.x,
      y: b.pos.y,
      z: b.pos.z,
      vx: b.vel.x,
      vy: b.vel.y,
      vz: b.vel.z,
      speed: s.speed,
      mode: s.mode,
      grounded: s.grounded,
      yaw: s.yaw,
      pitch: s.pitch,
      height: b.height,
      momentum: s.momentum,
      wallSide: s.wallSide,
    };
  }
}

