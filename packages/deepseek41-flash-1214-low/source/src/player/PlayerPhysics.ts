import * as THREE from 'three';
import type { Collider, CollisionWorld } from '../world/CollisionWorld';

export const PLAYER_RADIUS = 0.36;
export const MAX_STEP_HEIGHT = 0.32;
const MAX_SUBSTEP_DISTANCE = 0.18;

export interface MoveResult {
  onGround: boolean;
  groundId: number | null;
  hitCeiling: boolean;
  hitWallX: boolean;
  hitWallZ: boolean;
  stepped: boolean;
}

/**
 * Lightweight AABB player-vs-world collision.
 *
 * The player is treated as an upright box (radius on X/Z, variable height).
 * Movement is split into short substeps on every axis, so even a slide-jump
 * boosted well past sprint speed cannot tunnel through thin platforms.
 */
export class PlayerPhysics {
  private readonly hits: Collider[] = [];

  constructor(private readonly world: CollisionWorld) {}

  moveAndCollide(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    height: number,
    dt: number,
    allowStep: boolean,
  ): MoveResult {
    const result: MoveResult = {
      onGround: false,
      groundId: null,
      hitCeiling: false,
      hitWallX: false,
      hitWallZ: false,
      stepped: false,
    };

    const maxSpeed = Math.max(Math.abs(velocity.x), Math.abs(velocity.z), Math.abs(velocity.y), 1);
    const substeps = Math.min(16, Math.max(1, Math.ceil((maxSpeed * dt) / MAX_SUBSTEP_DISTANCE)));
    const subDt = dt / substeps;

    for (let i = 0; i < substeps; i++) {
      const dx = velocity.x * subDt;
      const dz = velocity.z * subDt;
      const dy = velocity.y * subDt;

      if (dx !== 0) {
        this.moveHorizontalAxis(position, velocity, height, dx, 0, allowStep || result.onGround, result);
      }
      if (dz !== 0) {
        this.moveHorizontalAxis(position, velocity, height, dz, 1, allowStep || result.onGround, result);
      }

      if (dy !== 0) {
        this.moveVertical(position, velocity, height, dy, result);
      }
    }

    // A landing early in the tick can be undone by later horizontal substeps
    // carrying the player off the edge. Never report stale ground.
    if (result.onGround) {
      const support = this.world.findSupport(position.x, position.z, PLAYER_RADIUS, position.y - 0.08, position.y + 0.06);
      if (!support) {
        result.onGround = false;
        result.groundId = null;
      }
    }

    return result;
  }

  /**
   * Probe-only call used by parkour systems that need to know whether a solid
   * top is directly under the player without moving them.
   */
  isSupportedAt(position: THREE.Vector3, height = 0.02): boolean {
    return this.world.hasSupportAt(position.x, position.z, PLAYER_RADIUS, position.y + height);
  }

  private moveHorizontalAxis(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    height: number,
    delta: number,
    axis: 0 | 1,
    allowStep: boolean,
    result: MoveResult,
  ): void {
    const oldComponent = axis === 0 ? position.x : position.z;
    if (axis === 0) position.x += delta;
    else position.z += delta;

    this.collectOverlaps(position.x, position.y, position.z, height);
    if (this.hits.length === 0) return;

    // Auto-step low curbs and deck seams while grounded. This is restricted to
    // obstacles no taller than MAX_STEP_HEIGHT, so vault barriers and walls
    // still require a real vault or jump.
    if (allowStep) {
      const stepped = this.tryStepUp(position, height, allowStep, result);
      if (stepped) return;
    }

    if (axis === 0) {
      if (delta > 0) {
        let limit = Infinity;
        for (const c of this.hits) limit = Math.min(limit, c.min.x);
        position.x = limit - PLAYER_RADIUS;
      } else {
        let limit = -Infinity;
        for (const c of this.hits) limit = Math.max(limit, c.max.x);
        position.x = limit + PLAYER_RADIUS;
      }
      // Never get pushed back through the face we started on if geometry is
      // already overlapping at rest; a tiny nudge keeps us flush and stable.
      if (delta > 0 && position.x < oldComponent) position.x = oldComponent;
      if (delta < 0 && position.x > oldComponent) position.x = oldComponent;
      velocity.x = 0;
      result.hitWallX = true;
    } else {
      if (delta > 0) {
        let limit = Infinity;
        for (const c of this.hits) limit = Math.min(limit, c.min.z);
        position.z = limit - PLAYER_RADIUS;
      } else {
        let limit = -Infinity;
        for (const c of this.hits) limit = Math.max(limit, c.max.z);
        position.z = limit + PLAYER_RADIUS;
      }
      if (delta > 0 && position.z < oldComponent) position.z = oldComponent;
      if (delta < 0 && position.z > oldComponent) position.z = oldComponent;
      velocity.z = 0;
      result.hitWallZ = true;
    }
  }

  private tryStepUp(
    position: THREE.Vector3,
    height: number,
    allowStep: boolean,
    result: MoveResult,
  ): boolean {
    // Only step while there is actual floor underneath the current footprint.
    if (!this.world.hasSupportAt(position.x, position.z, PLAYER_RADIUS, position.y) && !result.onGround) {
      return false;
    }
    if (!allowStep) return false;

    // Gather distinct candidate tops from obstacles we just bumped into.
    const tops: number[] = [];
    for (const c of this.hits) {
      const top = c.max.y;
      if (top > position.y + 0.012 && top <= position.y + MAX_STEP_HEIGHT + 0.006) {
        if (!tops.some((t) => Math.abs(t - top) < 0.004)) tops.push(top);
      }
    }
    tops.sort((a, b) => b - a);

    // Temporarily lift the feet to each candidate top and test the full box.
    for (const top of tops) {
      if (this.world.isFree(position.x, top, position.z, PLAYER_RADIUS, height)) {
        position.y = top;
        result.stepped = true;
        result.onGround = true;
        // Find which collider we stepped onto for ground bookkeeping.
        const support = this.world.findSupport(position.x, position.z, PLAYER_RADIUS, top - 0.03, top + 0.03);
        if (support) result.groundId = support.collider.id;
        return true;
      }
    }
    return false;
  }

  private moveVertical(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    height: number,
    delta: number,
    result: MoveResult,
  ): void {
    const oldY = position.y;
    position.y += delta;
    // Falling probes from the exact feet plane so a floor that is only a
    // fraction of a millimetre below us still counts as ground. Rising keeps
    // a small feet inset so the floor we just left is never a "ceiling".
    this.collectOverlaps(position.x, position.y, position.z, height, delta <= 0 ? 0 : 0.025);

    if (this.hits.length === 0) return;

    if (delta <= 0) {
      // Landing: snap to the highest top we crossed from above.
      let landing: Collider | null = null;
      for (const c of this.hits) {
        if (c.max.y > oldY + 0.075) continue;
        if (!landing || c.max.y > landing.max.y) landing = c;
      }
      if (landing) {
        position.y = landing.max.y;
        velocity.y = 0;
        result.onGround = true;
        result.groundId = landing.id;
      } else {
        // Extremely rare: we are inside geometry while moving down. Push out
        // upward only as far as the shallowest escape, otherwise leave gravity
        // to carry the player past the obstacle.
        position.y = oldY;
        velocity.y = 0;
      }
    } else {
      // Head bump.
      let ceiling: Collider | null = null;
      for (const c of this.hits) {
        if (!ceiling || c.min.y < ceiling.min.y) ceiling = c;
      }
      if (ceiling) {
        position.y = ceiling.min.y - height;
        velocity.y = 0;
        result.hitCeiling = true;
      }
    }
  }

  private collectOverlaps(x: number, feetY: number, z: number, height: number, feetInset = 0.025): void {
    this.hits.length = 0;
    const pMinX = x - PLAYER_RADIUS;
    const pMaxX = x + PLAYER_RADIUS;
    const pMinY = feetY + feetInset;
    const pMaxY = feetY + height - 0.02;
    const pMinZ = z - PLAYER_RADIUS;
    const pMaxZ = z + PLAYER_RADIUS;

    for (const c of this.world.colliders) {
      if (c.max.x <= pMinX + 1e-5 || c.min.x >= pMaxX - 1e-5) continue;
      if (c.max.y <= pMinY + 1e-5 || c.min.y >= pMaxY - 1e-5) continue;
      if (c.max.z <= pMinZ + 1e-5 || c.min.z >= pMaxZ - 1e-5) continue;
      this.hits.push(c);
    }
  }
}
