import { type BodyShape, type CollisionWorld, type Vec3 } from '../world/CollisionWorld';

/** Tuning values. Units are metres and seconds. */
export const MOVE = {
  halfWidth: 0.32,
  standHeight: 1.75,
  slideHeight: 0.85,
  eyeOffset: 0.16, // eye sits this far below the top of the body
  walkSpeed: 7.0,
  sprintSpeed: 11.5,
  groundAccel: 30, // m/s² toward the target speed
  overspeedDecay: 2.5, // m/s² bleed when above target, so momentum survives
  lateralFriction: 12, // 1/s, removes sideways drift while steering
  stopFriction: 5, // 1/s when there is no input
  airAccel: 9, // m/s² of limited air steering
  gravity: 30,
  maxFallSpeed: 42,
  jumpVelocity: 8.4, // apex ≈ 1.18 m
  jumpCut: 0.5, // velocity kept when jump is released early
  coyoteTime: 0.12,
  jumpBuffer: 0.12,
  stepHeight: 0.45,
  slideMinSpeed: 4.5,
  slideEndSpeed: 1.8,
  slideFriction: 0.55, // exponential decay per second while sliding
  slideMaxTime: 3.0,
  standRiseSpeed: 7, // metres per second of height recovery
  wallRunMinSpeed: 6.5,
  wallRunGravity: 0.25, // apex of a wall-run jump stays under the 7 m wall top
  wallRunMaxTime: 1.6,
  wallStick: 2.5,
  wallJumpSide: 7.5,
  wallJumpUp: 8.0,
  wallProbe: 0.12,
} as const;

export interface PhysicsInput {
  /** World-space move intent, length 0..1. */
  wishX: number;
  wishZ: number;
  sprint: boolean;
  slideHeld: boolean;
  jumpHeld: boolean;
  /** Edge-triggered: the key went down since the last step. */
  jumpPressed: boolean;
}

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impact: number }
  | { type: 'slide' }
  | { type: 'footstep'; sprint: boolean }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'wallrun' }
  | { type: 'walljump' };

/**
 * Fixed-step character physics: ground and air control, jumping with coyote time and buffering,
 * gravity, sliding, height changes and step-up. Wall running and vaulting live in ParkourSystem.
 */
export class PlayerPhysics {
  readonly pos: Vec3 = { x: 0, y: 0, z: 0 };
  readonly vel: Vec3 = { x: 0, y: 0, z: 0 };
  readonly shape: BodyShape = { halfWidth: MOVE.halfWidth, height: MOVE.standHeight };

  onGround = false;
  sliding = false;
  /** Multiplies gravity. ParkourSystem lowers it while wall running. */
  gravityScale = 1;

  // Per-step events, valid after step() returns.
  jumped = false;
  landedImpact = 0;
  slideStarted = false;

  private coyote = 0;
  private jumpBuffer = 0;
  private jumpCutArmed = false;
  private slideTimer = 0;

  constructor(private readonly world: CollisionWorld) {}

  reset(x: number, y: number, z: number): void {
    this.pos.x = x;
    this.pos.y = y;
    this.pos.z = z;
    this.vel.x = 0;
    this.vel.y = 0;
    this.vel.z = 0;
    this.shape.height = MOVE.standHeight;
    this.onGround = false;
    this.sliding = false;
    this.gravityScale = 1;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCutArmed = false;
    this.slideTimer = 0;
  }

  horizontalSpeed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  step(dt: number, input: PhysicsInput): void {
    this.jumped = false;
    this.landedImpact = 0;
    this.slideStarted = false;

    if (input.jumpPressed) this.jumpBuffer = MOVE.jumpBuffer;
    this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    const wasOnGround = this.onGround;
    this.updateSlide(dt, input);

    if (this.onGround && !this.sliding) this.groundControl(dt, input);
    else if (this.onGround) {
      // Sliding keeps its momentum and only loses speed to friction.
      const f = Math.exp(-MOVE.slideFriction * dt);
      this.vel.x *= f;
      this.vel.z *= f;
    } else this.airControl(dt, input);

    if (this.jumpBuffer > 0 && (this.onGround || this.coyote > 0)) this.startJump();

    // Variable jump height: releasing early cuts the rising velocity once.
    if (this.jumpCutArmed && this.vel.y > 0 && !input.jumpHeld) {
      this.vel.y *= MOVE.jumpCut;
      this.jumpCutArmed = false;
    }
    if (this.vel.y <= 0) this.jumpCutArmed = false;

    if (this.onGround) {
      // Keep pressing into the ground every step, so ground contact never flickers.
      this.vel.y = -2;
    } else {
      this.vel.y = Math.max(-MOVE.maxFallSpeed, this.vel.y - MOVE.gravity * this.gravityScale * dt);
    }

    this.updateHeight(dt);
    this.moveHorizontal(dt, wasOnGround);
    this.moveVertical(dt, wasOnGround);

    this.coyote = this.onGround ? MOVE.coyoteTime : Math.max(0, this.coyote - dt);
  }

  private updateSlide(dt: number, input: PhysicsInput): void {
    if (!this.sliding && this.onGround && input.slideHeld && this.horizontalSpeed() > MOVE.slideMinSpeed) {
      this.sliding = true;
      this.slideTimer = 0;
      this.slideStarted = true;
    }
    if (!this.sliding) return;

    this.slideTimer += dt;
    const released = !input.slideHeld && this.slideTimer > 0.1;
    const tooSlow = this.horizontalSpeed() < MOVE.slideEndSpeed;
    if (!this.onGround || released || tooSlow || this.slideTimer > MOVE.slideMaxTime) {
      this.sliding = false;
    }
  }

  private groundControl(dt: number, input: PhysicsInput): void {
    const wishLen = Math.hypot(input.wishX, input.wishZ);
    if (wishLen < 0.01) {
      const f = Math.exp(-MOVE.stopFriction * dt);
      this.vel.x *= f;
      this.vel.z *= f;
      return;
    }
    const dx = input.wishX / wishLen;
    const dz = input.wishZ / wishLen;
    const target = input.sprint ? MOVE.sprintSpeed : MOVE.walkSpeed;
    const along = this.vel.x * dx + this.vel.z * dz;
    const lateralX = this.vel.x - dx * along;
    const lateralZ = this.vel.z - dz * along;

    // Accelerate toward the target along the input direction. Above the target, decay slowly
    // so a sprint-jump landing keeps its speed.
    const newAlong =
      along < target
        ? Math.min(target, along + MOVE.groundAccel * dt)
        : Math.max(target, along - MOVE.overspeedDecay * dt);
    const keepLateral = Math.exp(-MOVE.lateralFriction * dt);
    this.vel.x = dx * newAlong + lateralX * keepLateral;
    this.vel.z = dz * newAlong + lateralZ * keepLateral;
  }

  private airControl(dt: number, input: PhysicsInput): void {
    const wishLen = Math.hypot(input.wishX, input.wishZ);
    if (wishLen < 0.01) return;
    const dx = input.wishX / wishLen;
    const dz = input.wishZ / wishLen;
    // Air steering can add speed up to the current speed, but never removes it.
    const cap = Math.max(input.sprint ? MOVE.sprintSpeed : MOVE.walkSpeed, this.horizontalSpeed());
    const along = this.vel.x * dx + this.vel.z * dz;
    if (along < cap) {
      const add = Math.min(MOVE.airAccel * dt, cap - along);
      this.vel.x += dx * add;
      this.vel.z += dz * add;
    }
  }

  private startJump(): void {
    this.vel.y = MOVE.jumpVelocity;
    this.onGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpCutArmed = true;
    this.jumped = true;
    this.sliding = false;
  }

  /** Crouches instantly, stands up gradually, and never stands into a low ceiling. */
  private updateHeight(dt: number): void {
    const target = this.sliding ? MOVE.slideHeight : MOVE.standHeight;
    if (target <= this.shape.height) {
      this.shape.height = target;
      return;
    }
    const next = Math.min(target, this.shape.height + MOVE.standRiseSpeed * dt);
    const probe: BodyShape = { halfWidth: MOVE.halfWidth, height: next };
    if (!this.world.isBlocked(this.pos, probe)) this.shape.height = next;
  }

  private moveHorizontal(dt: number, wasOnGround: boolean): void {
    const dx = this.vel.x * dt;
    const dz = this.vel.z * dt;
    const startX = this.pos.x;
    const startY = this.pos.y;
    const startZ = this.pos.z;
    const hitX = this.world.moveAxis(this.pos, this.shape, 'x', dx);
    const hitZ = this.world.moveAxis(this.pos, this.shape, 'z', dz);
    if (!(hitX || hitZ) || !wasOnGround) return;

    // Blocked on the ground: try again raised by a small step, so curbs and stairs are walkable.
    const flatX = this.pos.x;
    const flatZ = this.pos.z;
    const up = { x: startX, y: startY + MOVE.stepHeight, z: startZ };
    if (this.world.isBlocked(up, this.shape)) return;
    this.world.moveAxis(up, this.shape, 'x', dx);
    this.world.moveAxis(up, this.shape, 'z', dz);
    const gainUp = (up.x - startX) ** 2 + (up.z - startZ) ** 2;
    const gainFlat = (flatX - startX) ** 2 + (flatZ - startZ) ** 2;
    if (gainUp > gainFlat + 1e-8) {
      this.pos.x = up.x;
      this.pos.z = up.z;
      this.pos.y = up.y;
      // Snap back down to the step surface so there is no hover.
      this.world.moveAxis(this.pos, this.shape, 'y', -(MOVE.stepHeight + 0.02));
    } else {
      this.pos.x = flatX;
      this.pos.z = flatZ;
    }
  }

  private moveVertical(dt: number, wasOnGround: boolean): void {
    const fallSpeed = this.vel.y;
    const hit = this.world.moveAxis(this.pos, this.shape, 'y', this.vel.y * dt);
    if (hit > 0) this.vel.y = 0; // bumped head
    this.onGround = hit < 0;
    if (this.onGround) {
      this.vel.y = 0;
      if (!wasOnGround && fallSpeed < 0) this.landedImpact = -fallSpeed;
    }
  }
}
