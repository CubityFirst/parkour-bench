import { TUNING } from '../src/player/tuning';
import type { PlayerState } from '../src/player/PlayerState';
import type { CollisionWorld, Solid } from '../src/world/CollisionWorld';

/**
 * Looks at the body from the outside. Nothing here goes through the game's own
 * collision queries, so a mistake in those cannot hide itself.
 */

export const RADIUS: number = TUNING.body.radius;

/** How far a circle on the ground plane reaches into a solid's footprint. Negative when clear of it. */
export function depthInto(solid: Solid, x: number, z: number, radius = RADIUS): number {
  const dx = x - solid.x;
  const dz = z - solid.z;
  if (solid.shape === 'cylinder') return solid.hx + radius - Math.hypot(dx, dz);
  const beyondX = Math.abs(dx * solid.cos - dz * solid.sin) - solid.hx;
  const beyondZ = Math.abs(dx * solid.sin + dz * solid.cos) - solid.hz;
  if (beyondX <= 0 && beyondZ <= 0) return radius + Math.min(-beyondX, -beyondZ);
  return radius - Math.hypot(Math.max(0, beyondX), Math.max(0, beyondZ));
}

export function isOnFoot(body: PlayerState): boolean {
  return body.mode === 'ground' || body.mode === 'crouch' || body.mode === 'slide';
}

export function isScripted(body: PlayerState): boolean {
  return body.mode === 'vault' || body.mode === 'mantle';
}

export interface Overlap {
  depth: number;
  solid: Solid | null;
}

/** Deepest overlap with anything solid. Edges low enough to step over do not count: the feet pass through those by design. */
export function worstOverlap(world: CollisionWorld, body: PlayerState, radius = RADIUS): Overlap {
  const worst: Overlap = { depth: 0, solid: null };
  for (const solid of world.solids) {
    const depth = overlapWith(solid, body, radius);
    if (depth > worst.depth) {
      worst.depth = depth;
      worst.solid = solid;
    }
  }
  return worst;
}

/**
 * True when the body touches things on nearly opposite sides, as in a slot
 * narrower than itself. There is no right place for it to be then.
 */
export function isSqueezed(world: CollisionWorld, body: PlayerState): boolean {
  const normals: { x: number; z: number }[] = [];
  for (const solid of world.solids) {
    if (overlapWith(solid, body, RADIUS + 0.012) > 0) normals.push(outwardNormal(solid, body.x, body.z));
  }
  return normals.some((a) => normals.some((b) => a.x * b.x + a.z * b.z < -0.2));
}

/** Everything about the body that has to stay a number. */
export function isFinite(body: PlayerState): boolean {
  return [body.x, body.y, body.z, body.vx, body.vy, body.vz, body.momentum, body.stride].every(Number.isFinite);
}

export function describeSolid(solid: Solid | null): string {
  if (!solid) return 'nothing';
  const size = `${(solid.hx * 2).toFixed(2)} x ${(solid.hz * 2).toFixed(2)}`;
  return `${solid.shape} #${solid.id} at (${solid.x.toFixed(2)}, ${solid.z.toFixed(2)}), ${size}, `
    + `y ${solid.bottom.toFixed(2)} to ${solid.top.toFixed(2)}, yaw ${Math.atan2(solid.sin, solid.cos).toFixed(2)}`;
}

export function describeBody(body: PlayerState): string {
  return `${body.mode} at (${body.x.toFixed(3)}, ${body.y.toFixed(3)}, ${body.z.toFixed(3)}), `
    + `velocity (${body.vx.toFixed(2)}, ${body.vy.toFixed(2)}, ${body.vz.toFixed(2)})`;
}

function overlapWith(solid: Solid, body: PlayerState, radius: number): number {
  const reach = radius + 0.5;
  if (solid.minX > body.x + reach || solid.maxX < body.x - reach) return 0;
  if (solid.minZ > body.z + reach || solid.maxZ < body.z - reach) return 0;
  const above = solid.topAt(body.x, body.z) - body.y;
  const below = body.y + body.height - solid.bottom;
  const step = isOnFoot(body) ? TUNING.body.stepHeight : TUNING.body.airStepHeight;
  if (above <= step + 0.001 || below <= 0.001) return 0;
  return Math.min(depthInto(solid, body.x, body.z, radius), above, below);
}

function outwardNormal(solid: Solid, x: number, z: number): { x: number; z: number } {
  const h = 1e-4;
  return {
    x: (depthInto(solid, x - h, z) - depthInto(solid, x + h, z)) / (2 * h),
    z: (depthInto(solid, x, z - h) - depthInto(solid, x, z + h)) / (2 * h),
  };
}
