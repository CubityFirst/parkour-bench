import * as THREE from 'three';
import { Collider, CollisionWorld } from '../world/CollisionWorld';

/**
 * Tunable movement values. Distances/jump heights are consistent with the
 * level design in world/Level.ts (gap widths etc).
 */
export const MOVE = {
  walkSpeed: 6.2,
  sprintSpeed: 10.6,
  groundAccel: 60, // acceleration toward wish velocity (m/s^2)
  airAccel: 12,
  friction: 12, // deceleration when no input
  gravity: 24,
  jumpVelocity: 8.5, // ≈1.5 m jump height, ≈0.71 s hang time
  jumpCutFactor: 0.42, // variable jump height: velocity kept on early release
  coyoteTime: 0.12,
  jumpBufferTime: 0.14,
  maxFallSpeed: 40,
  stepHeight: 0.45, // automatic step-up over small lips
  standHeight: 1.8,
  slideHeight: 0.95,
  slideMinSpeed: 3.2,
  slideFriction: 0.5, // exponential decay rate while sliding
  slideMaxTime: 1.6,
  slideEyeHeight: 0.78,
  standEyeHeight: 1.62,
  maxHorizSpeed: 13, // hard cap (wall-run push can exceed slightly, then clamps)
} as const;

export interface WallContact {
  collider: Collider;
  /** Unit normal pointing away from the wall surface (toward the player). */
  normal: THREE.Vector3;
  time: number;
}

/**
 * Player body integration + AABB collision resolution.
 *
 * The player is modelled as an axis-aligned box (feet at `position`).
 * Movement is resolved one axis at a time at a fixed 120 Hz timestep, which
 * keeps per-step travel far below the player's dimensions — no tunneling at
 * sprint speeds.
 */
export class PlayerPhysics {
  public position = new THREE.Vector3();
  public velocity = new THREE.Vector3();

  public halfWidth = 0.35;
  /** Current body height — shrinks while sliding. */
  public height: number = MOVE.standHeight;

  public grounded = false;
  /** Simulation time at which the player was last grounded. */
  public lastGroundedTime = -100;
  public ceilingHit = false;

  public wallContact: WallContact | null = null;
  public wallContactTime = -100;

  public simTime = 0;

  /** Set for one step when the player touches down; carries impact speed. */
  public landedThisStep = false;
  public lastImpactSpeed = 0;

  /** Set for one step when the player begins falling (left a ledge). */
  public fellOffThisStep = false;

  private scratch: Collider[] = [];

  constructor(public world: CollisionWorld) {}

  public get speedXZ(): number {
    const vx = this.velocity.x;
    const vz = this.velocity.z;
    return Math.sqrt(vx * vx + vz * vz);
  }

  public playerBox(min: THREE.Vector3, max: THREE.Vector3): void {
    min.set(
      this.position.x - this.halfWidth,
      this.position.y,
      this.position.z - this.halfWidth
    );
    max.set(
      this.position.x + this.halfWidth,
      this.position.y + this.height,
      this.position.z + this.halfWidth
    );
  }

  private overlapsAt(x: number, y: number, z: number, height: number): boolean {
    const hw = this.halfWidth;
    return this.world.anyOverlap(x - hw, y, z - hw, x + hw, y + height, z + hw);
  }

  /**
   * Advance the simulation by one fixed step.
   * @param gravityScale 0..1 multiplier on gravity (reduced while wall-running)
   */
  public integrate(dt: number, gravityScale: number): void {
    this.simTime += dt;
    this.landedThisStep = false;
    this.ceilingHit = false;

    const wasGrounded = this.grounded;

    // --- gravity ---
    this.velocity.y -= MOVE.gravity * gravityScale * dt;
    if (this.velocity.y < -MOVE.maxFallSpeed) this.velocity.y = -MOVE.maxFallSpeed;
    const preMoveVy = this.velocity.y;

    // --- vertical move + resolve ---
    this.moveY(dt);

    // --- horizontal move + resolve ---
    this.moveX(dt);
    this.moveZ(dt);

    // --- ground probe (keeps `grounded` stable while running on flats) ---
    if (this.velocity.y <= 0.001) {
      const minY = this.position.y - 0.14;
      const maxY = this.position.y + 0.02;
      const hits = this.world.query(
        this.position.x - this.halfWidth + 0.02,
        minY,
        this.position.z - this.halfWidth + 0.02,
        this.position.x + this.halfWidth - 0.02,
        maxY,
        this.position.z + this.halfWidth - 0.02,
        this.scratch
      );
      let onGround = false;
      for (const c of hits) {
        if (c.max.y <= this.position.y + 0.14 && c.max.y >= minY) {
          onGround = true;
          break;
        }
      }
      this.grounded = onGround;
    } else {
      this.grounded = false;
    }

    if (this.grounded) this.lastGroundedTime = this.simTime;
    if (!wasGrounded && this.grounded) {
      this.landedThisStep = true;
      this.lastImpactSpeed = Math.max(0, -preMoveVy);
    }
    if (wasGrounded && !this.grounded && this.velocity.y <= 0) {
      this.fellOffThisStep = true;
    }
  }

  private moveY(dt: number): void {
    const prevFeet = this.position.y;
    this.position.y += this.velocity.y * dt;

    const hw = this.halfWidth;
    const hits = this.world.query(
      this.position.x - hw,
      this.position.y,
      this.position.z - hw,
      this.position.x + hw,
      this.position.y + this.height,
      this.position.z + hw,
      this.scratch
    );
    if (hits.length === 0) return;

    if (this.velocity.y <= 0) {
      // Falling: land on the highest surface that was below our previous feet.
      let bestTop = -Infinity;
      for (const c of hits) {
        if (c.max.y <= prevFeet + 0.001 && c.max.y > bestTop) bestTop = c.max.y;
      }
      if (bestTop > -Infinity) {
        this.position.y = bestTop;
        this.velocity.y = 0;
      }
    } else {
      // Rising: bump the ceiling at the lowest underside that was above
      // our head before the move (small tolerance for floating point).
      let bestBottom = Infinity;
      for (const c of hits) {
        if (c.min.y >= prevFeet + this.height - 0.05 && c.min.y < bestBottom) bestBottom = c.min.y;
      }
      if (bestBottom < Infinity) {
        this.position.y = bestBottom - this.height - 0.001;
        this.velocity.y = 0;
        this.ceilingHit = true;
      }
    }
  }

  private moveX(dt: number): void {
    const dx = this.velocity.x * dt;
    if (dx === 0) return;
    this.position.x += dx;

    const hw = this.halfWidth;
    const hits = this.world.query(
      this.position.x - hw,
      this.position.y + 0.02,
      this.position.z - hw,
      this.position.x + hw,
      this.position.y + this.height,
      this.position.z + hw,
      this.scratch
    );
    for (const c of hits) {
      // Automatic step-up over small lips while grounded or falling.
      const stepTop = c.max.y - this.position.y;
      if (stepTop > 0 && stepTop <= MOVE.stepHeight && this.velocity.y <= 0.01) {
        const oldY = this.position.y;
        this.position.y = c.max.y + 0.002;
        if (!this.overlapsAt(this.position.x, this.position.y, this.position.z, this.height)) {
          continue;
        }
        this.position.y = oldY;
      }
      if (dx > 0) {
        this.position.x = c.min.x - hw - 0.001;
        this.recordWallContact(c, new THREE.Vector3(-1, 0, 0));
      } else {
        this.position.x = c.max.x + hw + 0.001;
        this.recordWallContact(c, new THREE.Vector3(1, 0, 0));
      }
      this.velocity.x = 0;
    }
  }

  private moveZ(dt: number): void {
    const dz = this.velocity.z * dt;
    if (dz === 0) return;
    this.position.z += dz;

    const hw = this.halfWidth;
    const hits = this.world.query(
      this.position.x - hw,
      this.position.y + 0.02,
      this.position.z - hw,
      this.position.x + hw,
      this.position.y + this.height,
      this.position.z + hw,
      this.scratch
    );
    for (const c of hits) {
      const stepTop = c.max.y - this.position.y;
      if (stepTop > 0 && stepTop <= MOVE.stepHeight && this.velocity.y <= 0.01) {
        const oldY = this.position.y;
        this.position.y = c.max.y + 0.002;
        if (!this.overlapsAt(this.position.x, this.position.y, this.position.z, this.height)) {
          continue;
        }
        this.position.y = oldY;
      }
      if (dz > 0) {
        this.position.z = c.min.z - hw - 0.001;
        this.recordWallContact(c, new THREE.Vector3(0, 0, -1));
      } else {
        this.position.z = c.max.z + hw + 0.001;
        this.recordWallContact(c, new THREE.Vector3(0, 0, 1));
      }
      this.velocity.z = 0;
    }
  }

  private recordWallContact(collider: Collider, normal: THREE.Vector3): void {
    this.wallContact = { collider, normal, time: this.simTime };
    this.wallContactTime = this.simTime;
  }
}