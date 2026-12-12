import * as THREE from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';

export interface MoveResult {
  grounded: boolean;
  /** Surface the player is standing on, if any. */
  groundY: number;
  hitCeiling: boolean;
  hitWall: boolean;
  /** Vertical speed at the moment of a landing this frame (negative), else 0. */
  landingImpact: number;
}

const EPS = 1e-3;

/**
 * Swept AABB body. The player is a vertical box whose origin sits at the feet.
 * Movement is resolved axis by axis in small substeps, which keeps the behaviour
 * identical at any frame rate and makes tunnelling at high speed impossible.
 */
export class PlayerBodyPhysics {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  radius = 0.36;
  height = 1.8;
  stepHeight = 0.52;

  readonly min = new THREE.Vector3();
  readonly max = new THREE.Vector3();
  private hits: Collider[] = [];
  private probeMin = new THREE.Vector3();
  private probeMax = new THREE.Vector3();

  aabb(target: { min: THREE.Vector3; max: THREE.Vector3 }, height = this.height, pos = this.position) {
    target.min.set(pos.x - this.radius, pos.y, pos.z - this.radius);
    target.max.set(pos.x + this.radius, pos.y + height, pos.z + this.radius);
  }

  /** True when a box of `height` fits at the current (or given) position. */
  hasRoom(world: CollisionWorld, height: number, pos = this.position): boolean {
    this.probeMin.set(pos.x - this.radius + EPS, pos.y + EPS, pos.z - this.radius + EPS);
    this.probeMax.set(pos.x + this.radius - EPS, pos.y + height - EPS, pos.z + this.radius - EPS);
    return world.isFree(this.probeMin, this.probeMax);
  }

  move(world: CollisionWorld, dt: number, allowStepUp: boolean): MoveResult {
    const result: MoveResult = {
      grounded: false, groundY: this.position.y, hitCeiling: false, hitWall: false, landingImpact: 0,
    };

    const travel = this.velocity.length() * dt;
    const steps = Math.min(16, Math.max(1, Math.ceil(travel / 0.25)));
    const sdt = dt / steps;

    for (let i = 0; i < steps; i++) {
      this.sweepAxis(world, 0, this.velocity.x * sdt, allowStepUp, result);
      this.sweepAxis(world, 2, this.velocity.z * sdt, allowStepUp, result);
      this.sweepVertical(world, this.velocity.y * sdt, result);
    }
    return result;
  }

  /** Horizontal sweep on axis 0 (x) or 2 (z), with automatic step-up over small ledges. */
  private sweepAxis(world: CollisionWorld, axis: 0 | 2, amount: number, allowStepUp: boolean, result: MoveResult) {
    if (amount === 0) return;
    const key = axis === 0 ? 'x' : 'z';
    const startY = this.position.y;
    this.position[key] += amount;

    this.aabb(this);
    const hits = world.query(this.min, this.max, this.hits);
    if (hits.length === 0) return;

    if (allowStepUp) {
      // Find the lowest surface we could step onto that clears every obstacle hit.
      let top = -Infinity;
      for (const c of hits) top = Math.max(top, c.max.y);
      const rise = top - startY;
      if (rise > 0 && rise <= this.stepHeight) {
        const candidate = this.position.clone();
        candidate.y = top + EPS;
        if (this.hasRoom(world, this.height, candidate)) {
          this.position.y = candidate.y;
          return; // stepped up, movement preserved
        }
      }
    }

    // Blocked: push back out along the movement axis.
    let push = 0;
    for (const c of hits) {
      if (amount > 0) push = Math.min(push, (c.min[key] - this.radius) - this.position[key]);
      else push = Math.max(push, (c.max[key] + this.radius) - this.position[key]);
    }
    this.position[key] += push;
    this.position.y = startY;
    this.velocity[key] = 0;
    result.hitWall = true;
  }

  private sweepVertical(world: CollisionWorld, amount: number, result: MoveResult) {
    this.position.y += amount;
    this.aabb(this);
    const hits = world.query(this.min, this.max, this.hits);

    if (hits.length === 0) {
      // Even without movement we need to know whether the ground is still right below.
      if (amount <= 0) this.checkGroundContact(world, result);
      return;
    }

    if (amount <= 0) {
      let top = -Infinity;
      for (const c of hits) top = Math.max(top, c.max.y);
      if (top > -Infinity) {
        this.position.y = top;
        if (this.velocity.y < 0) result.landingImpact = Math.min(result.landingImpact, this.velocity.y);
        this.velocity.y = 0;
        result.grounded = true;
        result.groundY = top;
      }
    } else {
      let bottom = Infinity;
      for (const c of hits) bottom = Math.min(bottom, c.min.y);
      if (bottom < Infinity) {
        this.position.y = bottom - this.height - EPS;
        this.velocity.y = Math.min(this.velocity.y, 0);
        result.hitCeiling = true;
      }
    }
  }

  /** Thin probe just under the feet so that walking along a flat roof stays "grounded". */
  private checkGroundContact(world: CollisionWorld, result: MoveResult) {
    this.probeMin.set(this.position.x - this.radius + EPS, this.position.y - 0.06, this.position.z - this.radius + EPS);
    this.probeMax.set(this.position.x + this.radius - EPS, this.position.y + EPS, this.position.z + this.radius - EPS);
    const hits = world.query(this.probeMin, this.probeMax, this.hits);
    let top = -Infinity;
    for (const c of hits) top = Math.max(top, c.max.y);
    if (top > -Infinity && top <= this.position.y + 0.06) {
      this.position.y = top;
      result.grounded = true;
      result.groundY = top;
    }
  }
}
