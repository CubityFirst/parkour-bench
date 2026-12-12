import * as THREE from 'three';
import { CollisionWorld, boxesOverlap } from '../world/CollisionWorld';
import { damp, moveToward } from '../utils/math';

/** Tuned movement constants. Distances in meters, speeds in meters/second. */
export const PHYSICS = {
  RADIUS: 0.35,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.95,
  EYE_DROP: 0.2,

  GRAVITY: 27,
  WALK_SPEED: 6.2,
  SPRINT_SPEED: 11,
  GROUND_ACCEL: 48,
  GROUND_DECEL: 38,
  AIR_ACCEL: 20,
  AIR_MAX_SPEED: 13,

  JUMP_SPEED: 10.6,
  JUMP_CUT_MULTIPLIER: 0.45,
  COYOTE_TIME: 0.13,
  JUMP_BUFFER: 0.13,

  SLIDE_ENTER_MIN_SPEED: 3,
  SLIDE_FRICTION: 2.4,
  SLIDE_MIN_EXIT_SPEED: 1.6,
  HEIGHT_EASE_RATE: 12,

  STEP_HEIGHT: 0.36,
  MAX_SUBSTEP: 0.2,
} as const;

export interface MoveInput {
  forward: number;
  right: number;
  sprint: boolean;
  jumpPressed: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  vaultPressed: boolean;
  yaw: number;
}

export interface PhysicsEvents {
  justJumped: boolean;
  justLanded: boolean;
  landedImpactSpeed: number;
  justStartedSlide: boolean;
  justEndedSlide: boolean;
  hitWall: boolean;
  wallNormal: THREE.Vector3 | null;
}

export interface MoveResult {
  hitWall: boolean;
  wallNormal: THREE.Vector3 | null;
  hitCeiling: boolean;
}

export class PlayerPhysics {
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  grounded = false;
  sliding = false;
  height: number = PHYSICS.STAND_HEIGHT;

  private targetHeight: number = PHYSICS.STAND_HEIGHT;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private fallSpeed = 0;

  constructor(spawn: THREE.Vector3) {
    this.position.copy(spawn);
  }

  get radius(): number {
    return PHYSICS.RADIUS;
  }

  get eyeHeight(): number {
    return Math.max(0.3, this.height - PHYSICS.EYE_DROP);
  }

  get horizontalSpeed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  teleport(pos: THREE.Vector3): void {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.grounded = false;
    this.sliding = false;
    this.height = PHYSICS.STAND_HEIGHT;
    this.targetHeight = PHYSICS.STAND_HEIGHT;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.fallSpeed = 0;
  }

  /** Checks whether there is clear headroom to stand up at the current position. */
  tryStandUp(world: CollisionWorld): boolean {
    const r = this.radius;
    const min = new THREE.Vector3(this.position.x - r, this.position.y + 0.02, this.position.z - r);
    const max = new THREE.Vector3(this.position.x + r, this.position.y + PHYSICS.STAND_HEIGHT, this.position.z + r);
    for (const s of world.solids) {
      if (boxesOverlap(min, max, s.min, s.max)) return false;
    }
    return true;
  }

  forceSlide(): void {
    this.sliding = true;
    this.targetHeight = PHYSICS.SLIDE_HEIGHT;
  }

  /** Standard ground/air locomotion including slide and jump handling. Skipped while the
   *  ParkourSystem is driving a wall run, vault or mantle. */
  integrate(dt: number, input: MoveInput, world: CollisionWorld): PhysicsEvents {
    const wasGrounded = this.grounded;
    const events: PhysicsEvents = {
      justJumped: false, justLanded: false, landedImpactSpeed: 0,
      justStartedSlide: false, justEndedSlide: false, hitWall: false, wallNormal: null,
    };

    const horizSpeed = this.horizontalSpeed;

    if (input.slideHeld && this.grounded && !this.sliding && horizSpeed > PHYSICS.SLIDE_ENTER_MIN_SPEED) {
      this.sliding = true;
      this.targetHeight = PHYSICS.SLIDE_HEIGHT;
      events.justStartedSlide = true;
    }
    if (this.sliding && (!input.slideHeld || horizSpeed < PHYSICS.SLIDE_MIN_EXIT_SPEED || !this.grounded)) {
      if (this.tryStandUp(world)) {
        this.sliding = false;
        this.targetHeight = PHYSICS.STAND_HEIGHT;
        events.justEndedSlide = true;
      }
    }

    // forward/right basis for yaw (camera looks down -Z at yaw 0)
    const sinY = Math.sin(input.yaw), cosY = Math.cos(input.yaw);
    const fx = -sinY, fz = -cosY;
    const rx = cosY, rz = -sinY;
    let wishX = fx * input.forward + rx * input.right;
    let wishZ = fz * input.forward + rz * input.right;
    const wishLen = Math.hypot(wishX, wishZ);
    if (wishLen > 1e-4) {
      wishX /= wishLen;
      wishZ /= wishLen;
    }

    if (this.sliding) {
      const speed = this.horizontalSpeed;
      if (speed > 0.01) {
        const newSpeed = Math.max(0, speed - PHYSICS.SLIDE_FRICTION * dt);
        const scale = newSpeed / speed;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      }
    } else if (this.grounded) {
      const maxSpeed = input.sprint ? PHYSICS.SPRINT_SPEED : PHYSICS.WALK_SPEED;
      const targetX = wishX * maxSpeed * Math.min(wishLen, 1);
      const targetZ = wishZ * maxSpeed * Math.min(wishLen, 1);
      const rate = wishLen > 0.01 ? PHYSICS.GROUND_ACCEL : PHYSICS.GROUND_DECEL;
      this.velocity.x = moveToward(this.velocity.x, targetX, rate * dt);
      this.velocity.z = moveToward(this.velocity.z, targetZ, rate * dt);
    } else {
      const maxSpeed = input.sprint ? PHYSICS.SPRINT_SPEED : PHYSICS.WALK_SPEED;
      this.velocity.x += wishX * PHYSICS.AIR_ACCEL * wishLen * dt;
      this.velocity.z += wishZ * PHYSICS.AIR_ACCEL * wishLen * dt;
      const horiz = Math.hypot(this.velocity.x, this.velocity.z);
      const cap = Math.max(maxSpeed, PHYSICS.AIR_MAX_SPEED);
      if (horiz > cap) {
        const scale = cap / horiz;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      }
    }

    this.velocity.y -= PHYSICS.GRAVITY * dt;

    this.coyoteTimer = this.grounded ? PHYSICS.COYOTE_TIME : Math.max(0, this.coyoteTimer - dt);
    this.jumpBufferTimer = input.jumpPressed ? PHYSICS.JUMP_BUFFER : Math.max(0, this.jumpBufferTimer - dt);

    if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
      if (this.sliding) {
        this.sliding = false;
        this.targetHeight = PHYSICS.STAND_HEIGHT;
      }
      this.velocity.y = PHYSICS.JUMP_SPEED;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      events.justJumped = true;
    } else if (!input.jumpHeld && this.velocity.y > 0) {
      this.velocity.y *= Math.pow(PHYSICS.JUMP_CUT_MULTIPLIER, dt * 60);
    }

    this.height = damp(this.height, this.targetHeight, PHYSICS.HEIGHT_EASE_RATE, dt);

    const result = this.moveAndCollide(dt, world);
    events.hitWall = result.hitWall;
    events.wallNormal = result.wallNormal;

    if (!wasGrounded && this.grounded) {
      events.justLanded = true;
      events.landedImpactSpeed = this.fallSpeed;
    }
    if (this.grounded) this.fallSpeed = 0;

    return events;
  }

  /** Low-level substepped AABB movement against world solids. Also used directly by the
   *  ParkourSystem while it is driving a wall run (vault/mantle bypass collision — see ParkourSystem). */
  moveAndCollide(dt: number, world: CollisionWorld): MoveResult {
    const speed = this.velocity.length();
    const steps = Math.max(1, Math.min(8, Math.ceil((speed * dt) / PHYSICS.MAX_SUBSTEP)));
    const subDt = dt / steps;
    const r = this.radius;

    let hitWall = false;
    let hitCeiling = false;
    let wallNormal: THREE.Vector3 | null = null;
    this.grounded = false;

    for (let i = 0; i < steps; i++) {
      // --- Y axis ---
      {
        const before = this.position.y;
        let newY = before + this.velocity.y * subDt;
        const nearby = world.solidsNear(this.position, this.height + Math.abs(this.velocity.y * subDt) + 1);

        if (this.velocity.y <= 0) {
          let floorY: number | null = null;
          for (const s of nearby) {
            if (this.position.x + r <= s.min.x || this.position.x - r >= s.max.x) continue;
            if (this.position.z + r <= s.min.z || this.position.z - r >= s.max.z) continue;
            if (s.max.y <= before + 1e-3 && s.max.y >= newY - 1e-3) {
              if (floorY === null || s.max.y > floorY) floorY = s.max.y;
            }
          }
          if (floorY !== null) {
            if (this.velocity.y < -1) this.fallSpeed = -this.velocity.y;
            newY = floorY;
            this.velocity.y = 0;
            this.grounded = true;
          }
        } else {
          let ceilY: number | null = null;
          for (const s of nearby) {
            if (this.position.x + r <= s.min.x || this.position.x - r >= s.max.x) continue;
            if (this.position.z + r <= s.min.z || this.position.z - r >= s.max.z) continue;
            const headBefore = before + this.height;
            const headAfter = newY + this.height;
            if (s.min.y >= headBefore - 1e-3 && s.min.y <= headAfter + 1e-3) {
              if (ceilY === null || s.min.y < ceilY) ceilY = s.min.y;
            }
          }
          if (ceilY !== null) {
            newY = ceilY - this.height;
            this.velocity.y = 0;
            hitCeiling = true;
          }
        }
        this.position.y = newY;
      }

      // --- horizontal axes, each with a small step-up allowance ---
      for (const axis of ['x', 'z'] as const) {
        const delta = (axis === 'x' ? this.velocity.x : this.velocity.z) * subDt;
        if (delta === 0) continue;

        const candidate = this.position.clone();
        if (axis === 'x') candidate.x += delta;
        else candidate.z += delta;

        const blockers = world.solidsNear(candidate, this.height + r + Math.abs(delta) + 0.5);
        const min = new THREE.Vector3(candidate.x - r, this.position.y + 0.02, candidate.z - r);
        const max = new THREE.Vector3(candidate.x + r, this.position.y + this.height, candidate.z + r);

        let anyOverlap = false;
        let hardBlock = false;
        let stepTargetY: number | null = null;

        for (const s of blockers) {
          if (!boxesOverlap(min, max, s.min, s.max)) continue;
          anyOverlap = true;
          const stepUpHeight = s.max.y - this.position.y;
          if (stepUpHeight > 0.001 && stepUpHeight <= PHYSICS.STEP_HEIGHT) {
            if (stepTargetY === null || s.max.y > stepTargetY) stepTargetY = s.max.y;
          } else {
            hardBlock = true;
          }
        }

        if (!anyOverlap) {
          if (axis === 'x') this.position.x = candidate.x;
          else this.position.z = candidate.z;
          continue;
        }

        if (!hardBlock && stepTargetY !== null) {
          const clearMin = new THREE.Vector3(candidate.x - r, stepTargetY + 0.02, candidate.z - r);
          const clearMax = new THREE.Vector3(candidate.x + r, stepTargetY + this.height, candidate.z + r);
          let clear = true;
          for (const s2 of blockers) {
            if (boxesOverlap(clearMin, clearMax, s2.min, s2.max)) {
              clear = false;
              break;
            }
          }
          if (clear) {
            this.position.y = stepTargetY;
            if (axis === 'x') this.position.x = candidate.x;
            else this.position.z = candidate.z;
            continue;
          }
        }

        if (axis === 'x') this.velocity.x = 0;
        else this.velocity.z = 0;
        hitWall = true;
        wallNormal = axis === 'x' ? new THREE.Vector3(-Math.sign(delta), 0, 0) : new THREE.Vector3(0, 0, -Math.sign(delta));
      }
    }

    return { hitWall, wallNormal, hitCeiling };
  }
}
