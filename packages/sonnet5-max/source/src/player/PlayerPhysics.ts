import * as THREE from 'three';
import { AabbQuery, CollisionWorld } from '../world/CollisionWorld';

export interface PhysicsStepResult {
  grounded: boolean;
  justLanded: boolean;
  hitCeiling: boolean;
  hitWallX: boolean;
  hitWallZ: boolean;
}

/**
 * Kinematic AABB body. Owns position (tracked at the feet / bottom-center) and velocity,
 * and resolves movement against the CollisionWorld one axis at a time so collisions on
 * one axis never erase intended motion on another (lets the player slide along walls).
 */
export class PlayerPhysics {
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();

  readonly radius = 0.35;
  readonly standHeight = 1.8;
  readonly crouchHeight = 0.95;
  height = this.standHeight;

  grounded = false;
  private wasGrounded = false;

  constructor(private readonly world: CollisionWorld) {}

  teleport(position: THREE.Vector3): void {
    this.position.copy(position);
    this.velocity.set(0, 0, 0);
    this.height = this.standHeight;
    this.grounded = false;
  }

  getAabb(heightOverride?: number): AabbQuery {
    const h = heightOverride ?? this.height;
    return {
      min: new THREE.Vector3(this.position.x - this.radius, this.position.y, this.position.z - this.radius),
      max: new THREE.Vector3(this.position.x + this.radius, this.position.y + h, this.position.z + this.radius),
    };
  }

  /** Can the body grow from its current height to `targetHeight` without intersecting geometry? */
  canChangeHeightTo(targetHeight: number): boolean {
    if (targetHeight <= this.height) return true;
    const query = this.getAabb(targetHeight);
    return this.world.overlapsAny(query) === null;
  }

  /** Resolves `this.velocity * dt` against the world, mutating `this.position`. */
  step(dt: number): PhysicsStepResult {
    const query = this.getAabb();

    const dx = this.velocity.x * dt;
    const xResult = this.world.sweepAxis(query, 'x', dx);
    if (xResult.collided) this.velocity.x = 0;

    const dz = this.velocity.z * dt;
    const zResult = this.world.sweepAxis(query, 'z', dz);
    if (zResult.collided) this.velocity.z = 0;

    const dy = this.velocity.y * dt;
    const yResult = this.world.sweepAxis(query, 'y', dy);
    let hitCeiling = false;
    this.wasGrounded = this.grounded;
    this.grounded = false;
    if (yResult.collided) {
      if (dy < 0) {
        this.grounded = true;
      } else {
        hitCeiling = true;
      }
      this.velocity.y = 0;
    }

    this.position.set(query.min.x + this.radius, query.min.y, query.min.z + this.radius);

    return {
      grounded: this.grounded,
      justLanded: this.grounded && !this.wasGrounded,
      hitCeiling,
      hitWallX: xResult.collided,
      hitWallZ: zResult.collided,
    };
  }
}
