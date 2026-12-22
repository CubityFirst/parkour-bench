import type { CollisionWorld } from '../../world/CollisionWorld';
import type { Vec3, Zipline } from '../../world/types';

/** The upper front edge of an obstacle, where the hands go. */
export interface Edge {
  x: number;
  /** Height of the top surface. */
  y: number;
  z: number;
  /** Horizontal unit normal, pointing back at the runner. */
  nx: number;
  nz: number;
}

/** Closest point of a cable, and the direction of travel. */
export interface CablePoint {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
}

/** How far a hand can be from the feet when it touches a wall. */
const WALL_REACH = 1.5;

/** Finds the places in the world that hands and feet touch. Purely visual: it never moves the runner. */
export class Contacts {
  constructor(
    private readonly world: CollisionWorld,
    private readonly ziplines: readonly Zipline[],
  ) {}

  /**
   * Nearest climbable edge ahead. Looks along `yaw` and, for `fan` > 0, up to that many radians to
   * both sides, because a ledge can be grabbed at an angle.
   */
  findEdge(feet: Vec3, yaw: number, distance: number, fan: number, out: Edge): boolean {
    let nearest = distance;
    let found = false;
    for (const turn of fan > 0 ? [0, -0.5 * fan, 0.5 * fan, -fan, fan] : [0]) {
      const dx = -Math.sin(yaw + turn);
      const dz = -Math.cos(yaw + turn);
      for (let height = -0.9; height <= 2.2; height += 0.2) {
        const hit = this.world.raycast(feet.x, feet.y + height, feet.z, dx, 0, dz, nearest);
        if (!hit || hit.ny !== 0 || !hit.collider.climb || hit.distance >= nearest) continue;
        const rise = hit.collider.y1 - feet.y;
        if (rise < -0.3 || rise > 2.4) continue;
        nearest = hit.distance;
        found = true;
        out.x = hit.x;
        out.y = hit.collider.y1;
        out.z = hit.z;
        out.nx = hit.nx;
        out.nz = hit.nz;
      }
    }
    return found;
  }

  /** Distance from the body axis to the wall with the given normal, at chest height. */
  wallDistance(feet: Vec3, nx: number, nz: number, fallback: number): number {
    return this.world.raycast(feet.x, feet.y + 1.2, feet.z, -nx, 0, -nz, WALL_REACH)?.distance ?? fallback;
  }

  /** Free distance from a point in a horizontal direction (unit), at most `max`. */
  clearance(x: number, y: number, z: number, dx: number, dz: number, max: number): number {
    return this.world.raycast(x, y, z, dx, 0, dz, max)?.distance ?? max;
  }

  /** Height of the ground under a foot relative to `y`; 0 where there is none within a step. */
  groundOffset(x: number, y: number, z: number): number {
    const support = this.world.supportBelow(x, z, 0.05, y + 0.45, y - 0.45);
    return support ? support.y - y : 0;
  }

  /** The point of the closest cable to `at`, moved `ahead` metres along it. */
  cableNear(at: Vec3, ahead: number, out: CablePoint): void {
    let best = Infinity;
    for (const { from, to } of this.ziplines) {
      const length = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z);
      const dx = (to.x - from.x) / length;
      const dy = (to.y - from.y) / length;
      const dz = (to.z - from.z) / length;
      const along = (at.x - from.x) * dx + (at.y - from.y) * dy + (at.z - from.z) * dz;
      const x = from.x + dx * along;
      const y = from.y + dy * along;
      const z = from.z + dz * along;
      const distance = Math.hypot(at.x - x, at.y - y, at.z - z);
      if (distance >= best) continue;
      best = distance;
      out.x = x + dx * ahead;
      out.y = y + dy * ahead;
      out.z = z + dz * ahead;
      out.dx = dx;
      out.dy = dy;
      out.dz = dz;
    }
  }
}
