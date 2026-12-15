import { Collider, CollisionWorld } from '../world/CollisionWorld';

export const STAND_HEIGHT = 1.8;
export const SLIDE_HEIGHT = 0.88;
export const PLAYER_RADIUS = 0.33;

export interface BodyState {
  /** Feet position, centre of the AABB footprint. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius: number;
  height: number;
  grounded: boolean;
  groundCollider: Collider | null;
}

export interface HorizontalResult {
  hitX: boolean;
  hitZ: boolean;
  collider: Collider | null;
}

export interface VerticalResult {
  landed: boolean;
  hitCeiling: boolean;
  ceilingCollider: Collider | null;
  groundCollider: Collider | null;
  landingSpeed: number;
}

const V_EPS = 0.02;
const H_EPS = 0.012;

/** Axis-separated AABB movement against the box collision world. */
export class PlayerPhysics {
  constructor(private readonly world: CollisionWorld) {}

  createBody(x: number, y: number, z: number): BodyState {
    return {
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      radius: PLAYER_RADIUS,
      height: STAND_HEIGHT,
      grounded: false,
      groundCollider: null,
    };
  }

  /** Move horizontally in two resolved axis passes, preventing tunnelling through walls. */
  moveHorizontal(body: BodyState, dx: number, dz: number): HorizontalResult {
    let hitX = false;
    let hitZ = false;
    let collider: Collider | null = null;

    if (dx !== 0) {
      body.x += dx;
      for (let pass = 0; pass < 2; pass++) {
        for (const c of this.world.boxes) {
          if (!this.overlapsVertical(body, c)) continue;
          if (body.z + body.radius <= c.minZ + H_EPS || body.z - body.radius >= c.maxZ - H_EPS) continue;
          if (body.x + body.radius <= c.minX + H_EPS || body.x - body.radius >= c.maxX - H_EPS) continue;
          if (dx > 0) {
            body.x = Math.min(body.x, c.minX - body.radius);
          } else {
            body.x = Math.max(body.x, c.maxX + body.radius);
          }
          hitX = true;
          collider = c;
        }
      }
    }

    if (dz !== 0) {
      body.z += dz;
      for (let pass = 0; pass < 2; pass++) {
        for (const c of this.world.boxes) {
          if (!this.overlapsVertical(body, c)) continue;
          if (body.x + body.radius <= c.minX + H_EPS || body.x - body.radius >= c.maxX - H_EPS) continue;
          if (body.z + body.radius <= c.minZ + H_EPS || body.z - body.radius >= c.maxZ - H_EPS) continue;
          if (dz > 0) {
            body.z = Math.min(body.z, c.minZ - body.radius);
          } else {
            body.z = Math.max(body.z, c.maxZ + body.radius);
          }
          hitZ = true;
          collider = c;
        }
      }
    }

    return { hitX, hitZ, collider };
  }

  private overlapsVertical(body: BodyState, c: Collider): boolean {
    return body.y + body.height > c.minY + V_EPS && body.y < c.maxY - V_EPS;
  }

  /**
   * Move vertically. Downward motion lands on the highest valid floor crossed this tick;
   * upward motion stops at the lowest ceiling.
   */
  moveVertical(body: BodyState, dy: number, wasGrounded: boolean): VerticalResult {
    const result: VerticalResult = {
      landed: false,
      hitCeiling: false,
      ceilingCollider: null,
      groundCollider: null,
      landingSpeed: 0,
    };
    const oldY = body.y;
    const oldTop = oldY + body.height;
    const fallSpeed = -body.vy;
    body.y += dy;
    const newTop = body.y + body.height;
    const r = body.radius;

    if (dy <= 0) {
      let bestTop = -Infinity;
      let best: Collider | null = null;
      for (const c of this.world.boxes) {
        if (c.kind === 'overhead') continue;
        if (body.x + r <= c.minX + H_EPS || body.x - r >= c.maxX - H_EPS) continue;
        if (body.z + r <= c.minZ + H_EPS || body.z - r >= c.maxZ - H_EPS) continue;
        if (oldY < c.maxY - 0.06) continue; // we were already below this top
        if (body.y > c.maxY + 0.001) continue; // did not reach it this tick
        if (c.maxY > bestTop) {
          bestTop = c.maxY;
          best = c;
        }
      }
      if (best) {
        body.y = best.maxY;
        body.vy = 0;
        body.grounded = true;
        body.groundCollider = best;
        result.landed = true;
        result.groundCollider = best;
        result.landingSpeed = wasGrounded ? 0 : Math.max(0, fallSpeed);
      } else {
        body.grounded = false;
        body.groundCollider = null;
      }
    } else {
      let lowestCeil = Infinity;
      let bestCeil: Collider | null = null;
      for (const c of this.world.boxes) {
        if (c.kind === 'roof' || c.kind === 'rail') continue;
        if (body.x + r <= c.minX + H_EPS || body.x - r >= c.maxX - H_EPS) continue;
        if (body.z + r <= c.minZ + H_EPS || body.z - r >= c.maxZ - H_EPS) continue;
        if (oldTop > c.minY + 0.08) continue; // we were not below this ceiling
        if (newTop <= c.minY) continue;
        if (body.y >= c.maxY - 0.02) continue;
        if (c.minY < lowestCeil) {
          lowestCeil = c.minY;
          bestCeil = c;
        }
      }
      if (bestCeil) {
        body.y = bestCeil.minY - body.height;
        body.vy = 0;
        result.hitCeiling = true;
        result.ceilingCollider = bestCeil;
      }
      body.grounded = false;
      body.groundCollider = null;
    }

    return result;
  }

  /** True when the player's body would overlap something while standing at the given position. */
  blockedAt(x: number, y: number, z: number, radius: number, height: number): boolean {
    return this.world.collidesAt(x, y + 0.03, z, radius, height - 0.06);
  }
}
