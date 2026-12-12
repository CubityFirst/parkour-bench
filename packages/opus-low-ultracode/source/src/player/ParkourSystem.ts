import * as THREE from 'three';
import { CollisionWorld, Solid } from '../world/CollisionWorld';
import { PlayerPhysics, PLAYER_RADIUS, STAND_HEIGHT } from './PlayerPhysics';

export interface WallContact {
  solid: Solid;
  /** Outward wall normal (axis aligned, horizontal). */
  normal: THREE.Vector3;
  /** -1 = wall on player's left, +1 = right. */
  side: number;
}

export interface ClimbTarget {
  kind: 'vault' | 'mantle';
  /** Final feet position. */
  end: THREE.Vector3;
  /** Obstacle top height. */
  top: number;
}

/**
 * Environment queries for parkour moves. All geometry is axis-aligned boxes so
 * wall normals are always one of ±X / ±Z.
 */
export class ParkourSystem {
  private tmp: Solid[] = [];
  constructor(private world: CollisionWorld, private body: PlayerPhysics) {}

  /**
   * Find a runnable wall beside the player. `right` is the player's right vector.
   * We probe a thin box offset to each side and choose the wall the velocity runs along.
   */
  findWall(right: THREE.Vector3, reach = 0.55): WallContact | null {
    const p = this.body.pos;
    const r = PLAYER_RADIUS;
    const probes: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    let best: WallContact | null = null;
    let bestScore = 0.25;
    for (const [dx, dz] of probes) {
      const box = {
        minX: p.x - r + Math.min(0, dx * reach), maxX: p.x + r + Math.max(0, dx * reach),
        minY: p.y + 0.4, maxY: p.y + 1.5,
        minZ: p.z - r + Math.min(0, dz * reach), maxZ: p.z + r + Math.max(0, dz * reach),
      };
      for (const s of this.world.overlapping(box, this.tmp)) {
        if (!s.wallRun) continue;
        // The wall must span the probe height (a real wall, not a ledge).
        if (s.minY > p.y + 0.4 || s.maxY < p.y + 1.5) continue;
        const sideDot = dx * right.x + dz * right.z; // >0 => wall on the right
        const score = Math.abs(sideDot);
        if (score > bestScore) {
          bestScore = score;
          best = { solid: s, normal: new THREE.Vector3(-dx, 0, -dz), side: Math.sign(sideDot) };
        }
      }
    }
    return best;
  }

  /**
   * Look for something to vault over or mantle onto directly ahead.
   * `dir` is the horizontal facing direction (normalized). Feet height is body.pos.y.
   */
  findClimb(dir: THREE.Vector3, maxRise: number): ClimbTarget | null {
    const p = this.body.pos;
    const r = PLAYER_RADIUS;
    // Snap to the dominant axis: geometry is axis-aligned.
    const ax = Math.abs(dir.x) > Math.abs(dir.z);
    const fx = ax ? Math.sign(dir.x) : 0;
    const fz = ax ? 0 : Math.sign(dir.z);
    // Probe column just in front of the player.
    const reach = 0.7;
    const probe = {
      minX: p.x - r + Math.min(0, fx * reach), maxX: p.x + r + Math.max(0, fx * reach),
      minY: p.y + 0.25, maxY: p.y + maxRise,
      minZ: p.z - r + Math.min(0, fz * reach), maxZ: p.z + r + Math.max(0, fz * reach),
    };
    const hits = this.world.overlapping(probe, this.tmp);
    if (hits.length === 0) return null;
    let top = -Infinity;
    let front: Solid | null = null;
    for (const s of hits) if (s.maxY > top) { top = s.maxY; front = s; }
    if (!front) return null;
    // Anything rising higher than maxRise inside the column? Then it is a wall.
    const tall = this.world.overlapping({ ...probe, minY: p.y + maxRise, maxY: p.y + maxRise + 0.5 }, []);
    if (tall.length > 0) return null;

    const rise = top - p.y;
    if (rise < 0.3 || rise > maxRise) return null;

    // Distance from the player's front face to the obstacle's near face.
    const near = fx > 0 ? front.minX - (p.x + r) : fx < 0 ? (p.x - r) - front.maxX : fz > 0 ? front.minZ - (p.z + r) : (p.z - r) - front.maxZ;
    if (near < -0.05 || near > reach) return null; // must be in front, not overhead
    const depth = fx !== 0 ? front.maxX - front.minX : front.maxZ - front.minZ;

    // Vault: low and thin obstacle with free landing on the far side.
    if (rise <= 1.25 && depth <= 1.6) {
      const dist = Math.max(0, near) + depth + 2 * r + 0.25;
      const ex = p.x + fx * dist, ez = p.z + fz * dist;
      // Land at the same height (or drop to the floor below if lower).
      if (this.body.fits(ex, p.y + 0.01, ez, STAND_HEIGHT) && this.body.fits(p.x + fx * (dist * 0.5), top + 0.05, p.z + fz * (dist * 0.5), 1.2)) {
        const b = this.body.box(ex, p.y + 0.01, ez, STAND_HEIGHT);
        const g = this.world.groundHeight(b.minX, b.maxX, b.minZ, b.maxZ, p.y + 0.01);
        if (g < p.y - 1.6) return null; // never vault into a drop (e.g. over a railing)
        const ey = g + 0.001;
        return { kind: 'vault', end: new THREE.Vector3(ex, ey, ez), top };
      }
    }
    // Mantle: step up onto the top surface.
    const d2 = Math.max(0, near) + r + 0.35;
    const mx = p.x + fx * d2, mz = p.z + fz * d2;
    if (this.body.fits(mx, top + 0.002, mz, STAND_HEIGHT)) {
      return { kind: 'mantle', end: new THREE.Vector3(mx, top + 0.002, mz), top };
    }
    // Low ceiling above ledge: allow a crouched mantle (slide height) isn't supported; reject.
    return null;
  }
}
