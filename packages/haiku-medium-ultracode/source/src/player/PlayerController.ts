import type { CollisionWorld } from '../world/CollisionWorld';
import type { PlayerIntent } from '../input/InputManager';
import {
  CROUCH_HEIGHT,
  STAND_HEIGHT,
  STEP_HEIGHT,
  PlayerPhysics,
  createBody,
  type Body,
} from './PlayerPhysics';
import { ParkourSystem, WALLRUN, type ClimbKind } from './ParkourSystem';

/** Movement tuning. Metres and seconds. */
export const TUNING = {
  walkSpeed: 6.5,
  sprintSpeed: 10.5,
  /** Air control stops steering above this speed, so momentum is kept but cannot snowball. */
  airSpeedCap: 12.5,
  groundAccel: 55,
  airAccel: 11,
  groundFriction: 9,
  slideFriction: 1.3,
  slideMinSpeed: 5,
  slideMaxTime: 1.2,
  slideEndSpeed: 2.5,
  gravity: 26,
  maxFallSpeed: 48,
  jumpSpeed: 9.2,
  /** Vertical speed multiplier when jump is released early (variable jump height). */
  jumpCut: 0.5,
  coyoteTime: 0.12,
  jumpBuffer: 0.12,
} as const;

export interface ControllerEvents {
  onJump?: () => void;
  onLand?: (impact: number) => void;
  onSlide?: () => void;
  onVault?: (kind: ClimbKind) => void;
  onWallRun?: () => void;
  onFootstep?: () => void;
}

interface Dir2 {
  x: number;
  z: number;
}

/**
 * Turns player intent into physics. Runs at a fixed step (see Game.ts).
 * Order each step: timers, slide/vault/mantle/wall-run decisions, horizontal
 * acceleration, gravity, jump, integration with step-up, stance.
 */
export class PlayerController {
  readonly body: Body;
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  events: ControllerEvents = {};
  sliding = false;
  yaw = 0;

  private slideTime = 0;
  private coyote = 0;
  private jumpBuffer = 0;
  private jumpCutArmed = false;
  private slideRequested = false;
  private vaultRequested = false;
  private lastFallSpeed = 0;
  private stepDistance = 0;

  constructor(world: CollisionWorld) {
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
    this.body = createBody(0, 0, 0);
  }

  get speed(): number {
    return Math.hypot(this.body.vx, this.body.vz);
  }

  respawn(x: number, y: number, z: number, yaw: number): void {
    const b = this.body;
    b.x = x;
    b.y = y;
    b.z = z;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    b.grounded = false;
    b.height = STAND_HEIGHT;
    this.yaw = yaw;
    this.sliding = false;
    this.slideTime = 0;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCutArmed = false;
    this.slideRequested = false;
    this.vaultRequested = false;
    this.lastFallSpeed = 0;
    this.stepDistance = 0;
    this.parkour.reset();
  }

  /** Latches one-shot presses so a press is not lost between fixed steps. Call once per frame. */
  queuePresses(intent: PlayerIntent): void {
    if (intent.jumpPressed) this.jumpBuffer = TUNING.jumpBuffer;
    if (intent.slidePressed) this.slideRequested = true;
    if (intent.vaultPressed) this.vaultRequested = true;
  }

  /** Advances the simulation by one fixed step. */
  step(dt: number, intent: PlayerIntent): void {
    const b = this.body;
    const p = this.physics;
    const pk = this.parkour;
    this.yaw = intent.yaw;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    // A vault or mantle arc drives the body directly until it lands.
    if (pk.isClimbing) {
      pk.updateClimb(dt, b);
      this.slideRequested = false;
      this.vaultRequested = false;
      this.jumpBuffer = 0;
      return;
    }

    const wasGrounded = b.grounded;
    this.coyote = b.grounded ? TUNING.coyoteTime : Math.max(0, this.coyote - dt);
    if (b.grounded) pk.onGrounded();

    // Slide: only from the ground, at speed.
    if (this.slideRequested) {
      this.slideRequested = false;
      if (b.grounded && !this.sliding && this.speed >= TUNING.slideMinSpeed) {
        this.sliding = true;
        this.slideTime = 0;
        b.height = CROUCH_HEIGHT;
        this.events.onSlide?.();
      }
    }

    // Vault on E, wherever the player is.
    if (this.vaultRequested) {
      this.vaultRequested = false;
      const d = this.forwardDir();
      if (pk.tryClimb(b, d.x, d.z, 'vault')) {
        this.sliding = false;
        this.events.onVault?.('vault');
        return;
      }
    }

    // Mantle: falling and pushing toward a ledge that is just below the roof edge.
    if (!b.grounded && b.vy < 1 && (intent.forward > 0 || this.speed > 3)) {
      const d = this.speed > 1.5 ? { x: b.vx / this.speed, z: b.vz / this.speed } : this.forwardDir();
      if (pk.tryClimb(b, d.x, d.z, 'mantle')) {
        this.sliding = false;
        this.events.onVault?.('mantle');
        return;
      }
    }

    // Wall run: airborne only.
    const wall = pk.updateWallRun(dt, b, this.yaw, this.jumpBuffer > 0);
    if (wall === 'started') this.events.onWallRun?.();
    if (wall === 'jumped') {
      this.jumpBuffer = 0;
      this.jumpCutArmed = true;
      this.events.onJump?.();
    }

    const wishing = this.wishDir(intent);

    // Horizontal velocity. Wall runs set their own velocity in updateWallRun.
    if (!pk.isWallRunning) {
      if (b.grounded) {
        if (this.sliding) {
          // Slide keeps momentum and bleeds it slowly. No steering.
          const f = Math.max(0, 1 - TUNING.slideFriction * dt);
          b.vx *= f;
          b.vz *= f;
          this.slideTime += dt;
          if (this.slideTime > TUNING.slideMaxTime || this.speed < TUNING.slideEndSpeed) {
            this.sliding = false;
          }
        } else {
          const cap = intent.sprint ? TUNING.sprintSpeed : TUNING.walkSpeed;
          if (wishing.mag > 0.01) {
            accelerate(b, wishing.x, wishing.z, cap * wishing.mag, TUNING.groundAccel * dt);
          } else {
            const f = Math.max(0, 1 - TUNING.groundFriction * dt);
            b.vx *= f;
            b.vz *= f;
          }
          // Bleed speed gently when above the cap, so landing speed is kept but releasing Shift slows you.
          if (this.speed > cap) {
            const f = Math.max(0, 1 - 2.2 * dt);
            b.vx *= f;
            b.vz *= f;
          }
        }
      } else if (wishing.mag > 0.01) {
        accelerate(b, wishing.x, wishing.z, TUNING.airSpeedCap * wishing.mag, TUNING.airAccel * dt);
      }

      if (!b.grounded && this.speed > TUNING.airSpeedCap + 1) {
        const k = (TUNING.airSpeedCap + 1) / this.speed;
        b.vx *= k;
        b.vz *= k;
      }
    }

    // Gravity.
    if (pk.isWallRunning) {
      b.vy = Math.max(b.vy - TUNING.gravity * WALLRUN.gravityScale * dt, -WALLRUN.maxFall);
    } else if (b.grounded) {
      b.vy = -2; // keeps the body pressed to the floor
    } else {
      b.vy = Math.max(b.vy - TUNING.gravity * dt, -TUNING.maxFallSpeed);
    }
    this.lastFallSpeed = b.vy;

    // Jump: ground, coyote time, or a buffered press.
    const canJump = this.jumpBuffer > 0 && (b.grounded || this.coyote > 0) && !pk.isWallRunning;
    if (canJump) {
      b.vy = TUNING.jumpSpeed;
      b.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.sliding = false;
      this.jumpCutArmed = true;
      this.events.onJump?.();
    }
    if (this.jumpCutArmed) {
      if (!intent.jumpHeld && b.vy > 0) {
        b.vy *= TUNING.jumpCut;
        this.jumpCutArmed = false;
      } else if (b.vy <= 0) {
        this.jumpCutArmed = false;
      }
    }

    // Horizontal integration with automatic step-up over low ledges.
    const sx = b.x;
    const sy = b.y;
    const sz = b.z;
    const dx = b.vx * dt;
    const dz = b.vz * dt;
    const first = p.moveHorizontal(b, dx, dz);
    let stepped = false;
    if ((first.blockedX || first.blockedZ) && wasGrounded && !pk.isWallRunning) {
      const fx = b.x;
      const fz = b.z;
      b.x = sx;
      b.z = sz;
      b.y = sy + STEP_HEIGHT;
      if (p.fits(b.x, b.y, b.z, b.height)) {
        const again = p.moveHorizontal(b, dx, dz);
        stepped = !again.blockedX && !again.blockedZ;
      }
      if (stepped) {
        // Snap down onto the ledge top.
        p.moveVertical(b, -(STEP_HEIGHT + 0.05));
      } else {
        b.x = fx;
        b.z = fz;
        b.y = sy;
      }
    }
    if (!stepped) {
      if (first.blockedX) b.vx = 0;
      if (first.blockedZ) b.vz = 0;
    }

    // Vertical integration and ground probe.
    p.moveVertical(b, b.vy * dt);
    p.updateGrounded(b);

    // Stance: crouch while sliding; stand when there is headroom.
    if (this.sliding) {
      b.height = CROUCH_HEIGHT;
    } else {
      b.height = p.fits(b.x, b.y, b.z, STAND_HEIGHT) ? STAND_HEIGHT : CROUCH_HEIGHT;
    }

    // Events.
    if (!wasGrounded && b.grounded) {
      const impact = -this.lastFallSpeed;
      if (impact > 3) this.events.onLand?.(impact);
    }
    if (b.grounded && !this.sliding && this.speed > 1.5) {
      this.stepDistance += this.speed * dt;
      if (this.stepDistance > 2.1) {
        this.stepDistance = 0;
        this.events.onFootstep?.();
      }
    }
  }

  /** Unit forward direction on the ground plane for the current yaw. */
  forwardDir(): Dir2 {
    return { x: -Math.sin(this.yaw), z: -Math.cos(this.yaw) };
  }

  /** Wish direction from WASD relative to yaw. `mag` is 0..1 (less than 1 for partial input). */
  private wishDir(intent: PlayerIntent): Dir2 & { mag: number } {
    const f = this.forwardDir();
    const r = { x: Math.cos(this.yaw), z: -Math.sin(this.yaw) };
    const x = f.x * intent.forward + r.x * intent.strafe;
    const z = f.z * intent.forward + r.z * intent.strafe;
    const len = Math.hypot(x, z);
    if (len < 1e-6) return { x: 0, z: 0, mag: 0 };
    return { x: x / len, z: z / len, mag: Math.min(1, len) };
  }
}

/** Quake-style acceleration: adds speed along the wish direction up to `wishSpeed`. Keeps momentum. */
function accelerate(b: Body, dirX: number, dirZ: number, wishSpeed: number, maxGain: number): void {
  const current = b.vx * dirX + b.vz * dirZ;
  const add = wishSpeed - current;
  if (add <= 0) return;
  const gain = Math.min(add, maxGain);
  b.vx += dirX * gain;
  b.vz += dirZ * gain;
}
