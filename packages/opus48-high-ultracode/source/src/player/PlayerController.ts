import * as THREE from 'three';
import { CONFIG } from '../config';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import type { FirstPersonCamera } from './FirstPersonCamera';
import type { CollisionWorld } from '../world/CollisionWorld';
import type { InputState, MovementState, WallSide } from '../types';

/** Hooks the game wires up for audio + feedback. All optional no-ops by default. */
export interface PlayerEvents {
  onJump(): void;
  onLand(impact: number): void;
  onFootstep(): void;
  onSlideStart(): void;
  onWallRunStart(): void;
  onVault(): void;
  onMantle(): void;
}

const NOOP_EVENTS: PlayerEvents = {
  onJump() {},
  onLand() {},
  onFootstep() {},
  onSlideStart() {},
  onWallRunStart() {},
  onVault() {},
  onMantle() {},
};

/**
 * The player: owns kinematic state and runs the fixed-timestep movement state
 * machine. Specialised modes (slide / wall-run / vault / mantle) are delegated
 * to {@link ParkourSystem}; base ground/air movement lives here.
 */
export class PlayerController {
  position = new THREE.Vector3();
  prevPosition = new THREE.Vector3();
  velocity = new THREE.Vector3();

  state: MovementState = 'ground';
  onGround = false;
  wallSide: WallSide = null;
  currentHeight: number = CONFIG.STAND_HEIGHT;

  /** +1 strafing right, -1 left — read by the camera for roll. */
  strafeSign = 0;

  /** Render interpolation factor [0,1], set by the game each frame. */
  renderAlpha = 1;

  events: PlayerEvents = NOOP_EVENTS;

  readonly parkour: ParkourSystem;

  // Timers / flags.
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpedRising = false;
  private jumpedThisTick = false;
  private didCut = false;
  private stepDist = 0;

  private tmpWish = new THREE.Vector3();

  constructor(
    readonly cam: FirstPersonCamera,
    private readonly world: CollisionWorld,
  ) {
    this.parkour = new ParkourSystem(this, world);
  }

  setEvents(events: PlayerEvents): void {
    this.events = events;
  }

  /** Place the player and reset all motion state (used on spawn/respawn). */
  respawn(position: THREE.Vector3, yaw: number): void {
    this.position.copy(position);
    this.prevPosition.copy(position);
    this.velocity.set(0, 0, 0);
    this.state = 'ground';
    this.onGround = true;
    this.wallSide = null;
    this.currentHeight = CONFIG.STAND_HEIGHT;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.jumpedRising = false;
    this.didCut = false;
    this.stepDist = 0;
    this.parkour.reset();
    this.cam.setInitialYaw(yaw);
  }

  /** Interpolated feet position for smooth rendering between physics ticks. */
  getInterpolatedPosition(out = new THREE.Vector3()): THREE.Vector3 {
    return out.lerpVectors(this.prevPosition, this.position, this.renderAlpha);
  }

  /** One fixed physics tick. `input` edge flags should only be set on the
   *  first subtick of a frame (the game clears them for later subticks). */
  fixedUpdate(input: InputState, dt: number): void {
    this.prevPosition.copy(this.position);
    this.jumpedThisTick = false;

    // Scripted moves (vault/mantle) fully own the tick.
    if (this.parkour.isScripted) {
      this.parkour.updateScripted(dt);
      return;
    }

    // Coyote + jump-buffer timers.
    if (this.onGround && this.state === 'ground') {
      this.coyoteTimer = CONFIG.COYOTE_TIME;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;
    if (input.jumpPressed) this.jumpBufferTimer = CONFIG.JUMP_BUFFER;
    this.parkour.tickTimers(dt);

    // Begin a vault/mantle if conditions are met.
    if (this.parkour.tryStartScripted(input)) {
      return;
    }

    switch (this.state) {
      case 'slide':
        this.parkour.updateSlide(input, dt);
        break;
      case 'wallrun':
        this.parkour.updateWallRun(input, dt);
        break;
      case 'ground':
      case 'air':
        if (this.parkour.tryEnterSlide(input)) {
          this.parkour.updateSlide(input, dt);
        } else if (this.parkour.tryEnterWallRun(input)) {
          this.parkour.updateWallRun(input, dt);
        } else {
          this.moveGroundAir(input, dt);
        }
        break;
      default:
        this.moveGroundAir(input, dt);
    }
  }

  /** Base ground + air movement. */
  private moveGroundAir(input: InputState, dt: number): void {
    const grounded = this.onGround;

    // Restore standing height as soon as there is headroom. Without this, a
    // slide that ends under a low beam (no headroom) would leave the player
    // permanently crouched after they move back into the open.
    if (
      this.currentHeight < CONFIG.STAND_HEIGHT &&
      this.world.hasHeadroom(this.position, CONFIG.PLAYER_RADIUS, CONFIG.STAND_HEIGHT)
    ) {
      this.currentHeight = CONFIG.STAND_HEIGHT;
    }
    const forwardIn = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
    const rightIn = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    this.strafeSign = rightIn;

    const wish = PlayerPhysics.wishDir(forwardIn, rightIn, this.cam.yaw, this.tmpWish);
    const sprinting = input.sprint && forwardIn >= 0 && (forwardIn !== 0 || rightIn !== 0);
    const desired = sprinting ? CONFIG.SPRINT_SPEED : CONFIG.WALK_SPEED;

    if (grounded) {
      if (!this.jumpedThisTick) {
        PlayerPhysics.applyFriction(this.velocity, CONFIG.GROUND_FRICTION, dt);
      }
      PlayerPhysics.accelerate(this.velocity, wish, desired, CONFIG.GROUND_ACCEL, dt);
    } else {
      PlayerPhysics.accelerate(
        this.velocity,
        wish,
        desired,
        CONFIG.AIR_ACCEL * CONFIG.AIR_CONTROL,
        dt,
      );
    }

    PlayerPhysics.applyGravity(this.velocity, CONFIG.GRAVITY, dt);
    this.handleJump(input);
    this.integrateAndCollide(dt, grounded && !this.jumpedThisTick);

    // Resolve state from the collision result.
    if (this.onGround) {
      this.state = 'ground';
      this.jumpedRising = false;
      this.accumulateFootsteps(dt);
    } else {
      this.state = 'air';
    }
  }

  private handleJump(input: InputState): void {
    const canJump = this.onGround || this.coyoteTimer > 0;
    if (this.jumpBufferTimer > 0 && canJump) {
      this.doJump();
      this.jumpBufferTimer = 0;
    }
    // Variable jump height: releasing jump early cuts the ascent once.
    if (!input.jump && this.jumpedRising && this.velocity.y > 0 && !this.didCut) {
      this.velocity.y *= CONFIG.JUMP_CUT;
      this.didCut = true;
    }
  }

  /** Cancel any pending buffered jump (used when a scripted move begins so it
   *  doesn't fire an unintended hop when the move ends). */
  cancelBufferedJump(): void {
    this.jumpBufferTimer = 0;
  }

  /** Apply a jump impulse. Public so the slide-jump-out can call it. */
  doJump(): void {
    this.velocity.y = CONFIG.JUMP_SPEED;
    this.onGround = false;
    this.state = 'air';
    this.jumpedRising = true;
    this.jumpedThisTick = true;
    this.didCut = false;
    this.coyoteTimer = 0;
    this.events.onJump();
  }

  /**
   * Integrate velocity and resolve collisions for this tick.
   * Public because the parkour system reuses it for slide/wall-run.
   */
  integrateAndCollide(dt: number, allowStep: boolean): void {
    const wasGround = this.onGround;
    const vyBefore = this.velocity.y;

    const disp = this.velocity.clone().multiplyScalar(dt);
    const res = this.world.move(
      this.position,
      disp,
      CONFIG.PLAYER_RADIUS,
      this.currentHeight,
      allowStep,
    );
    this.position.copy(res.position);

    if (res.onGround && this.velocity.y < 0) this.velocity.y = 0;
    if (res.hitCeiling && this.velocity.y > 0) this.velocity.y = 0;
    this.onGround = res.onGround;

    if (res.onGround && !wasGround) {
      const impact = Math.max(0, -vyBefore);
      if (impact > 1.5) {
        this.cam.triggerLanding(impact);
        this.events.onLand(impact);
      }
      this.jumpedRising = false;
    }
  }

  private accumulateFootsteps(dt: number): void {
    const speed = PlayerPhysics.horizontalSpeed(this.velocity);
    if (speed < 1.2) {
      this.stepDist = 0;
      return;
    }
    this.stepDist += speed * dt;
    const stride = speed > CONFIG.WALK_SPEED + 1 ? 2.3 : 1.8;
    if (this.stepDist >= stride) {
      this.stepDist = 0;
      this.events.onFootstep();
    }
  }

  /** Horizontal speed, for the HUD. */
  get speed(): number {
    return PlayerPhysics.horizontalSpeed(this.velocity);
  }
}
