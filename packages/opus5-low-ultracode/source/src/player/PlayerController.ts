import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { Input } from './Input';
import { ParkourSystem, MoveIntent, PlayerState } from './ParkourSystem';
import {
  TUNE,
  accelerate,
  applyFriction,
  clampHorizontal,
  horizontalSpeed,
} from './PlayerPhysics';

export type PlayerEvent =
  | 'jump'
  | 'land-soft'
  | 'land-hard'
  | 'slide-start'
  | 'slide-end'
  | 'step'
  | 'wallrun-start'
  | 'wallrun-jump'
  | 'wallrun-end'
  | 'vault'
  | 'mantle';

/**
 * The player: a vertical AABB driven by a fixed-timestep state machine.
 *
 * Update order per tick is deliberate:
 *   1. read input into an intent
 *   2. scripted moves (vault/mantle) take over everything if active
 *   3. wall-run (overrides normal air physics)
 *   4. ground / air acceleration + gravity
 *   5. collision resolution
 *   6. post-move state (grounded, coyote, auto-vault, auto-mantle)
 */
export class PlayerController {
  readonly state: PlayerState = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    height: TUNE.STAND_HEIGHT,
    grounded: false,
    sliding: false,
    sprinting: false,
  };

  readonly parkour = new ParkourSystem();
  readonly events: PlayerEvent[] = [];

  /** Horizontal speed in m/s, for HUD + camera. */
  speed = 0;
  /** 0..1, decays after landing — drives the camera dip. */
  landImpact = 0;
  /** Seconds since spawn with movement, drives head bob. */
  bobPhase = 0;
  /** True when the player has fallen below the respawn plane. */
  fellOff = false;
  strafeInput = 0;

  private coyote = 0;
  private jumpBuffer = 0;
  private jumpHeld = false;
  private slideTimer = 0;
  private slideCooldown = 0;
  private landingFrictionTimer = 0;
  private stepAccumulator = 0;
  private wasGrounded = false;
  private respawnFloor = -Infinity;

  private intent: MoveIntent = {
    forward: new THREE.Vector3(),
    right: new THREE.Vector3(),
    moveX: 0,
    moveZ: 0,
    jumpPressed: false,
    jumpHeld: false,
    actionPressed: false,
  };

  constructor(
    private world: CollisionWorld,
    private camera: FirstPersonCamera,
    private input: Input
  ) {}

  // ===================================================================

  respawn(pos: THREE.Vector3, yaw: number): void {
    this.state.pos.copy(pos);
    this.state.vel.set(0, 0, 0);
    this.state.height = TUNE.STAND_HEIGHT;
    this.state.grounded = false;
    this.state.sliding = false;
    this.state.sprinting = false;
    this.parkour.reset();
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpHeld = false;
    this.slideTimer = 0;
    this.slideCooldown = 0;
    this.landingFrictionTimer = 0;
    this.landImpact = 0;
    this.speed = 0;
    this.fellOff = false;
    this.wasGrounded = false;
    this.respawnFloor = pos.y - TUNE.FALL_RESPAWN_DROP;
    this.camera.reset(yaw);
    this.events.length = 0;
  }

  get eyePosition(): THREE.Vector3 {
    const offset = this.state.sliding ? TUNE.SLIDE_EYE_OFFSET : TUNE.EYE_OFFSET;
    return _eye.set(this.state.pos.x, this.state.pos.y + offset, this.state.pos.z);
  }

  get wallSide(): number {
    return this.parkour.wallActive ? this.parkour.wallSide : 0;
  }

  get isSliding(): boolean {
    return this.state.sliding;
  }

  /** Human-readable state for the HUD tag. */
  get stateLabel(): string {
    if (this.parkour.wallActive) return 'WALL RUN';
    if (this.parkour.scripted) return this.parkour.vaultProgress > 0 ? 'VAULT' : 'MANTLE';
    if (this.state.sliding) return 'SLIDE';
    if (!this.state.grounded) return 'AIR';
    if (this.state.sprinting && this.speed > 7) return 'SPRINT';
    return '';
  }

  // ===================================================================
  // Fixed-timestep tick
  // ===================================================================

  fixedUpdate(dt: number): void {
    this.input.beginStep();
    this.readIntent();

    // --- timers ---
    if (this.slideCooldown > 0) this.slideCooldown -= dt;
    if (this.landingFrictionTimer > 0) this.landingFrictionTimer -= dt;
    if (this.jumpBuffer > 0) this.jumpBuffer -= dt;
    if (this.landImpact > 0) this.landImpact = Math.max(0, this.landImpact - dt * 3.4);

    if (this.intent.jumpPressed) this.jumpBuffer = TUNE.JUMP_BUFFER;

    // --- 2. scripted move owns everything ---
    if (this.parkour.updateScripted(this.state, dt)) {
      this.drainParkourEvents();
      this.speed = horizontalSpeed(this.state.vel);
      return;
    }

    // Manual vault / mantle on E.
    if (this.intent.actionPressed) {
      if (this.parkour.tryVaultOrMantle(this.world, this.state, this.intent, true)) {
        this.drainParkourEvents();
        return;
      }
    }

    // --- 3. wall run ---
    this.parkour.updateWallrun(this.world, this.state, this.intent, dt);
    const onWall = this.parkour.wallActive;

    // --- slide state ---
    this.updateSlide(dt);

    // --- 4. acceleration + gravity ---
    const wish = _wish.set(0, 0, 0);
    wish.addScaledVector(this.intent.forward, this.intent.moveZ);
    wish.addScaledVector(this.intent.right, this.intent.moveX);
    const wishLen = wish.length();
    if (wishLen > 1e-5) wish.divideScalar(wishLen);

    if (onWall) {
      // Velocity is fully driven by ParkourSystem while on a wall.
    } else if (this.state.grounded) {
      if (this.state.sliding) {
        // Sliding: friction only, plus gentle steering.
        applyFriction(this.state.vel, TUNE.SLIDE_FRICTION, dt);
        if (wishLen > 1e-5) {
          this.state.vel.x += this.intent.right.x * this.intent.moveX * TUNE.SLIDE_STEER * dt;
          this.state.vel.z += this.intent.right.z * this.intent.moveX * TUNE.SLIDE_STEER * dt;
        }
        clampHorizontal(this.state.vel, TUNE.SLIDE_MAX_SPEED);
      } else {
        const maxSpeed = this.state.sprinting ? TUNE.SPRINT_SPEED : TUNE.WALK_SPEED;
        if (wishLen > 1e-5) {
          // Only brake when there is no input, or when over the cap — this is
          // what lets a fast landing keep its speed instead of snapping down.
          if (this.speed > maxSpeed) {
            applyFriction(this.state.vel, TUNE.GROUND_FRICTION * 0.35, dt);
          }
          accelerate(this.state.vel, wish, maxSpeed, TUNE.GROUND_ACCEL, dt);
        } else {
          const f =
            this.landingFrictionTimer > 0 ? TUNE.LANDING_FRICTION : TUNE.GROUND_FRICTION;
          applyFriction(this.state.vel, f, dt);
        }
      }
      this.state.vel.y = Math.min(this.state.vel.y, 0);
    } else {
      // Air: limited directional control, momentum preserved.
      if (wishLen > 1e-5) {
        const maxAir = (this.state.sprinting ? TUNE.SPRINT_SPEED : TUNE.WALK_SPEED) *
          TUNE.AIR_CONTROL;
        accelerate(this.state.vel, wish, Math.max(maxAir, 4.5), TUNE.AIR_ACCEL, dt);
      }
      let g = TUNE.GRAVITY;
      // Variable jump height: holding the key lightens gravity while rising.
      if (this.jumpHeld && this.state.vel.y > 0) g *= TUNE.JUMP_HOLD_GRAVITY_SCALE;
      this.state.vel.y -= g * dt;
      if (this.state.vel.y < -TUNE.TERMINAL_VELOCITY) {
        this.state.vel.y = -TUNE.TERMINAL_VELOCITY;
      }
    }

    // --- jump (buffered + coyote) ---
    if (!onWall) {
      if (this.state.grounded) this.coyote = TUNE.COYOTE_TIME;
      else if (this.coyote > 0) this.coyote -= dt;

      if (this.jumpBuffer > 0 && this.coyote > 0) {
        this.doJump();
      }
    }

    // Early release cuts the jump short.
    if (!this.jumpHeld && this.state.vel.y > TUNE.MIN_JUMP_SPEED && !this.state.grounded) {
      this.state.vel.y = Math.max(TUNE.MIN_JUMP_SPEED, this.state.vel.y * 0.72);
    }

    // --- 5. move + collide ---
    const delta = _delta.copy(this.state.vel).multiplyScalar(dt);
    const before = _before.copy(this.state.pos);
    const result = this.world.moveAABB(
      this.state.pos,
      TUNE.RADIUS,
      this.state.height,
      delta
    );

    if (result.hitCeiling && this.state.vel.y > 0) this.state.vel.y = 0;

    // Kill the velocity component that was absorbed by a wall, so the player
    // doesn't "store" speed while pressed against geometry.
    if (result.hitWall && !onWall) {
      const actual = _actual.subVectors(this.state.pos, before);
      if (Math.abs(delta.x) > 1e-6 && Math.sign(actual.x) !== Math.sign(delta.x)) {
        this.state.vel.x = 0;
      } else if (Math.abs(actual.x) < Math.abs(delta.x) * 0.4) {
        this.state.vel.x *= 0.1;
      }
      if (Math.abs(delta.z) > 1e-6 && Math.sign(actual.z) !== Math.sign(delta.z)) {
        this.state.vel.z = 0;
      } else if (Math.abs(actual.z) < Math.abs(delta.z) * 0.4) {
        this.state.vel.z *= 0.1;
      }
    }

    // --- 6. post-move ---
    this.updateGrounded(result.grounded, dt);

    // Auto-vault: sprinting straight into a low obstacle vaults it. Keeps the
    // flow going without demanding a perfectly timed E press.
    if (
      result.hitWall &&
      !onWall &&
      !this.state.sliding &&
      this.state.grounded &&
      this.speed > 5.5
    ) {
      this.parkour.tryVaultOrMantle(this.world, this.state, this.intent, false);
    }

    // Auto-mantle: airborne, drifting into a ledge at head height.
    if (!this.state.grounded && !onWall && this.state.vel.y < 1.0) {
      this.parkour.tryVaultOrMantle(this.world, this.state, this.intent, false);
    }

    this.speed = horizontalSpeed(this.state.vel);

    // --- head bob / footsteps ---
    if (this.state.grounded && !this.state.sliding && this.speed > 1.2) {
      const rate = 1.05 + (this.speed / TUNE.SPRINT_SPEED) * 7.6;
      this.bobPhase += rate * dt;
      this.stepAccumulator += rate * dt;
      if (this.stepAccumulator > Math.PI) {
        this.stepAccumulator -= Math.PI;
        this.events.push('step');
      }
    } else {
      this.stepAccumulator = 0;
    }

    if (this.state.pos.y < this.respawnFloor) this.fellOff = true;

    this.drainParkourEvents();
  }

  // ===================================================================

  private readIntent(): void {
    const i = this.intent;
    this.camera.getForward(i.forward);
    this.camera.getRight(i.right);

    let mx = 0;
    let mz = 0;
    if (this.input.isDown('KeyW', 'ArrowUp')) mz += 1;
    if (this.input.isDown('KeyS', 'ArrowDown')) mz -= 1;
    if (this.input.isDown('KeyD', 'ArrowRight')) mx += 1;
    if (this.input.isDown('KeyA', 'ArrowLeft')) mx -= 1;
    i.moveX = mx;
    i.moveZ = mz;
    this.strafeInput = mx;

    i.jumpPressed = this.input.wasPressed('Space');
    i.jumpHeld = this.input.isDown('Space');
    i.actionPressed = this.input.wasPressed('KeyE');
    this.jumpHeld = i.jumpHeld;

    // Sprint is the default for forward motion — this is a runner, after all.
    // Shift is still required to reach top speed.
    this.state.sprinting =
      this.input.isDown('ShiftLeft', 'ShiftRight') && mz >= 0 && (mx !== 0 || mz !== 0);
  }

  private doJump(): void {
    this.jumpBuffer = 0;
    this.coyote = 0;
    let vy = TUNE.JUMP_SPEED;
    if (this.state.sliding) {
      vy += TUNE.SLIDE_JUMP_BONUS;
      this.endSlide();
    }
    this.state.vel.y = vy;
    this.state.grounded = false;
    this.landingFrictionTimer = 0;
    this.events.push('jump');
  }

  private updateSlide(dt: number): void {
    const wantSlide = this.input.isDown('ControlLeft', 'ControlRight', 'KeyC');

    if (!this.state.sliding) {
      if (
        wantSlide &&
        this.state.grounded &&
        this.slideCooldown <= 0 &&
        this.speed >= TUNE.SLIDE_MIN_SPEED
      ) {
        this.startSlide();
      }
      return;
    }

    this.slideTimer += dt;
    const tooSlow = this.speed < 3.2;
    const expired = this.slideTimer > TUNE.SLIDE_MAX_TIME;
    if (!wantSlide || tooSlow || expired || !this.state.grounded) {
      // Only stand back up when there is headroom; otherwise stay low and
      // keep sliding, which is what stops players getting stuck under ducts.
      if (this.canStandUp()) this.endSlide();
    }
  }

  private canStandUp(): boolean {
    const probe = _probe.copy(this.state.pos);
    return this.world.isFree(probe, TUNE.RADIUS * 0.95, TUNE.STAND_HEIGHT);
  }

  private startSlide(): void {
    this.state.sliding = true;
    this.state.height = TUNE.SLIDE_HEIGHT;
    this.slideTimer = 0;
    const speed = this.speed;
    if (speed > 0.001) {
      const boosted = Math.min(TUNE.SLIDE_MAX_SPEED, speed + TUNE.SLIDE_BOOST);
      const s = boosted / speed;
      this.state.vel.x *= s;
      this.state.vel.z *= s;
    }
    this.events.push('slide-start');
  }

  private endSlide(): void {
    if (!this.state.sliding) return;
    this.state.sliding = false;
    this.state.height = TUNE.STAND_HEIGHT;
    this.slideCooldown = TUNE.SLIDE_COOLDOWN;
    this.events.push('slide-end');
  }

  private updateGrounded(collidedGround: boolean, dt: number): void {
    let grounded = collidedGround;

    if (!grounded && this.state.vel.y <= 0.001) {
      // Snap-to-ground over small seams and tiny steps.
      const check = this.world.groundCheck(this.state.pos, TUNE.RADIUS, 0.18);
      if (check.hit && this.state.pos.y - check.y < 0.18) {
        this.state.pos.y = check.y;
        grounded = true;
      }
    }

    if (grounded && !this.wasGrounded) {
      const impactSpeed = -Math.min(0, this.state.vel.y);
      this.landImpact = Math.min(1, impactSpeed / 18);
      this.landingFrictionTimer = 0.12;
      this.events.push(impactSpeed > 13 ? 'land-hard' : 'land-soft');
      this.parkour.onLanded();
      // Auto-crouch into a slide if the player is holding slide on landing.
      if (
        this.input.isDown('ControlLeft', 'ControlRight', 'KeyC') &&
        this.speed >= TUNE.SLIDE_MIN_SPEED &&
        this.slideCooldown <= 0
      ) {
        this.startSlide();
      }
    }

    if (grounded) this.state.vel.y = Math.min(this.state.vel.y, 0);
    this.state.grounded = grounded;
    this.wasGrounded = grounded;

    // If standing height is blocked (ran under a duct), force the low profile.
    if (!this.state.sliding && !this.canStandUp()) {
      this.state.height = TUNE.SLIDE_HEIGHT;
      this.state.sliding = true;
      this.slideTimer = Math.max(0, TUNE.SLIDE_MAX_TIME - 0.4);
    }

    void dt;
  }

  private drainParkourEvents(): void {
    const evs = this.parkour.events;
    for (let i = 0; i < evs.length; i++) this.events.push(evs[i] as PlayerEvent);
    evs.length = 0;
  }

  /** Drains accumulated events for the audio/HUD layer. */
  takeEvents(out: PlayerEvent[]): PlayerEvent[] {
    out.length = 0;
    for (let i = 0; i < this.events.length; i++) out.push(this.events[i]);
    this.events.length = 0;
    return out;
  }
}

const _eye = new THREE.Vector3();
const _wish = new THREE.Vector3();
const _delta = new THREE.Vector3();
const _before = new THREE.Vector3();
const _actual = new THREE.Vector3();
const _probe = new THREE.Vector3();
