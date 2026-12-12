import type { CollisionWorld, Solid } from '../world/CollisionWorld';

/** Half-width of the player's box collider, in metres. */
export const PLAYER_RADIUS = 0.35;
export const STAND_HEIGHT = 1.75;
export const CROUCH_HEIGHT = 0.85;
/** Ledges this low are walked up automatically instead of stopping the player. */
export const STEP_HEIGHT = 0.42;
/** Small gap kept between the player and surfaces to avoid re-penetration. */
export const EPS = 0.002;

/** Player body. (x, y, z) is the centre of the feet. */
export interface Body {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  height: number;
  grounded: boolean;
}

export function createBody(x: number, y: number, z: number): Body {
  return { x, y, z, vx: 0, vy: 0, vz: 0, height: STAND_HEIGHT, grounded: false };
}

/** Strict AABB overlap between the player's box and a solid. */
function overlaps(s: Solid, x: number, y: number, z: number, height: number): boolean {
  const r = PLAYER_RADIUS;
  return x + r > s.minX + EPS && x - r < s.maxX - EPS &&
    z + r > s.minZ + EPS && z - r < s.maxZ - EPS &&
    y + height > s.minY + EPS && y < s.maxY - EPS;
}

/**
 * Discrete, axis-separated collision. Each axis is moved on its own and
 * pushed back out of any solid it enters. Callers keep steps small
 * (a fixed 120 Hz step at sprint speed is ~9 cm) so thin geometry cannot be
 * tunnelled through.
 */
export class PlayerPhysics {
  constructor(private readonly world: CollisionWorld) {}

  /** True when a body of `height` at (x, y, z) overlaps no solid. */
  fits(x: number, y: number, z: number, height: number): boolean {
    for (const s of this.world.solids) {
      if (overlaps(s, x, y, z, height)) return false;
    }
    return true;
  }

  /** Moves the body horizontally. Reports which horizontal axes were blocked. */
  moveHorizontal(b: Body, dx: number, dz: number): { blockedX: boolean; blockedZ: boolean } {
    const r = PLAYER_RADIUS;
    let blockedX = false;
    let blockedZ = false;

    if (dx !== 0) {
      b.x += dx;
      for (const s of this.world.solids) {
        if (!overlaps(s, b.x, b.y, b.z, b.height)) continue;
        blockedX = true;
        b.x = dx > 0 ? s.minX - r - EPS : s.maxX + r + EPS;
      }
    }

    if (dz !== 0) {
      b.z += dz;
      for (const s of this.world.solids) {
        if (!overlaps(s, b.x, b.y, b.z, b.height)) continue;
        blockedZ = true;
        b.z = dz > 0 ? s.minZ - r - EPS : s.maxZ + r + EPS;
      }
    }

    return { blockedX, blockedZ };
  }

  /** Moves the body vertically. Landing on a top surface or hitting a ceiling zeroes vy. */
  moveVertical(b: Body, dy: number): { landed: boolean; hitCeiling: boolean } {
    let landed = false;
    let hitCeiling = false;
    b.y += dy;

    for (const s of this.world.solids) {
      if (!overlaps(s, b.x, b.y, b.z, b.height)) continue;
      if (dy <= 0) {
        b.y = s.maxY + EPS;
        landed = true;
      } else {
        b.y = s.minY - b.height - EPS;
        hitCeiling = true;
      }
    }

    if (landed || hitCeiling) b.vy = 0;
    return { landed, hitCeiling };
  }

  /** Grounded when a surface top sits right under the feet and the footprint overlaps it. */
  updateGrounded(b: Body): void {
    b.grounded = false;
    const r = PLAYER_RADIUS;
    for (const s of this.world.solids) {
      if (Math.abs(s.maxY - b.y) > 0.05) continue;
      if (b.x + r > s.minX + EPS && b.x - r < s.maxX - EPS &&
        b.z + r > s.minZ + EPS && b.z - r < s.maxZ - EPS) {
        b.grounded = true;
        return;
      }
    }
  }
}
