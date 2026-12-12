/**
 * Parkour affordance detection: wall-run surfaces, vaultable obstacles and
 * mantleable ledges.
 *
 * All probes are box overlap queries against the AABB world. Each probe returns
 * a reused result object so the per-step cost is allocation-free.
 */

import * as THREE from 'three';
import { CollisionWorld, ColliderFlags } from '../world/CollisionWorld';

export interface WallProbe {
  found: boolean;
  /** Outward normal of the wall (points away from the wall, towards the player). */
  normal: THREE.Vector3;
  /** Unit direction to run along the wall, chosen to match the player's facing. */
  along: THREE.Vector3;
  /** +1 when the wall is on the player's right, -1 on the left. */
  side: number;
  index: number;
  /** Distance from the player's centre to the wall surface. */
  distance: number;
}

export interface VaultProbe {
  found: boolean;
  /** Height of the obstacle top in world space. */
  top: number;
  /** Where the player ends up after the vault (feet position). */
  landing: THREE.Vector3;
  /** Mid-point used to arc the camera over the obstacle. */
  apex: THREE.Vector3;
  index: number;
}

export interface LedgeProbe {
  found: boolean;
  top: number;
  target: THREE.Vector3;
  index: number;
}

/** Snaps a horizontal direction to the dominant world axis. */
function snapAxis(dir: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
  if (Math.abs(dir.x) >= Math.abs(dir.z)) out.set(Math.sign(dir.x) || 1, 0, 0);
  else out.set(0, 0, Math.sign(dir.z) || 1);
  return out;
}

export class ParkourSystem {
  private readonly min = new THREE.Vector3();
  private readonly max = new THREE.Vector3();
  private readonly scratch: number[] = [];
  private readonly scratch2: number[] = [];
  private readonly tmpNormal = new THREE.Vector3();
  private readonly tmpAxis = new THREE.Vector3();
  private readonly tmpPoint = new THREE.Vector3();

  readonly wall: WallProbe = {
    found: false, normal: new THREE.Vector3(), along: new THREE.Vector3(),
    side: 1, index: -1, distance: 0,
  };
  readonly vault: VaultProbe = {
    found: false, top: 0, landing: new THREE.Vector3(), apex: new THREE.Vector3(), index: -1,
  };
  readonly ledge: LedgeProbe = {
    found: false, top: 0, target: new THREE.Vector3(), index: -1,
  };

  constructor(private readonly world: CollisionWorld) {}

  private free(x: number, y: number, z: number, radius: number, height: number): boolean {
    this.min.set(x - radius, y + 0.02, z - radius);
    this.max.set(x + radius, y + height - 0.02, z + radius);
    return this.world.query(this.min, this.max, this.scratch2).length === 0;
  }

  /** True when there is solid ground within `depth` below the given feet point. */
  private groundBelow(x: number, y: number, z: number, radius: number, depth: number): boolean {
    this.min.set(x - radius * 0.8, y - depth, z - radius * 0.8);
    this.max.set(x + radius * 0.8, y + 0.02, z + radius * 0.8);
    return this.world.query(this.min, this.max, this.scratch2).length > 0;
  }

  /**
   * Looks for a wall-runnable surface beside the player.
   * `forward` is the player's horizontal facing, `right` its horizontal right.
   */
  probeWall(
    pos: THREE.Vector3,
    radius: number,
    forward: THREE.Vector3,
    right: THREE.Vector3,
    reach: number,
  ): WallProbe {
    const w = this.wall;
    w.found = false;
    w.index = -1;

    const yLow = pos.y + 0.55;
    const yHigh = pos.y + 1.45;

    for (const side of [1, -1]) {
      const ox = right.x * side, oz = right.z * side;
      const cx = pos.x + ox * (radius + reach * 0.5);
      const cz = pos.z + oz * (radius + reach * 0.5);
      const half = reach * 0.5 + 0.08;

      this.min.set(cx - half, yLow, cz - half);
      this.max.set(cx + half, yHigh, cz + half);
      const hits = this.world.query(this.min, this.max, this.scratch);
      if (!hits.length) continue;

      for (const idx of hits) {
        const c = this.world.colliders[idx];
        if (c.flags & ColliderFlags.NoWallRun) continue;
        // The surface must extend well above the player's shoulders.
        if (c.max.y < pos.y + 1.9) continue;

        this.tmpPoint.set(pos.x, (yLow + yHigh) * 0.5, pos.z);
        this.world.faceNormal(idx, this.tmpPoint, this.tmpNormal);
        // The wall must face back towards the player.
        const facing = this.tmpNormal.x * -ox + this.tmpNormal.z * -oz;
        if (facing < 0.6) continue;

        w.found = true;
        w.index = idx;
        w.side = side;
        w.normal.copy(this.tmpNormal);
        // Run direction: along the wall, matching where the player is looking.
        w.along.set(-w.normal.z, 0, w.normal.x);
        if (w.along.dot(forward) < 0) w.along.multiplyScalar(-1);
        w.distance = Math.abs(w.normal.x) > 0.5
          ? Math.abs(pos.x - (w.normal.x > 0 ? c.max.x : c.min.x))
          : Math.abs(pos.z - (w.normal.z > 0 ? c.max.z : c.min.z));
        return w;
      }
    }
    return w;
  }

  /**
   * Re-checks that a wall is still beside the player, probing in a fixed world
   * direction rather than by body side. Used to sustain an active wall run so
   * that looking around does not drop the player off the wall.
   */
  probeWallAt(pos: THREE.Vector3, radius: number, normal: THREE.Vector3, reach: number): WallProbe {
    const w = this.wall;
    w.found = false;
    w.index = -1;

    const ox = -normal.x, oz = -normal.z;
    const cx = pos.x + ox * (radius + reach * 0.5);
    const cz = pos.z + oz * (radius + reach * 0.5);
    const half = reach * 0.5 + 0.1;

    this.min.set(cx - half, pos.y + 0.5, cz - half);
    this.max.set(cx + half, pos.y + 1.5, cz + half);
    const hits = this.world.query(this.min, this.max, this.scratch);
    for (const idx of hits) {
      const c = this.world.colliders[idx];
      if (c.flags & ColliderFlags.NoWallRun) continue;
      if (c.max.y < pos.y + 1.9) continue;
      this.tmpPoint.set(pos.x, pos.y + 1.0, pos.z);
      this.world.faceNormal(idx, this.tmpPoint, this.tmpNormal);
      if (this.tmpNormal.dot(normal) < 0.75) continue;
      w.found = true;
      w.index = idx;
      w.normal.copy(this.tmpNormal);
      return w;
    }
    return w;
  }

  /**
   * Looks for a waist-high obstacle directly ahead that can be vaulted.
   * Requires a clear landing on the far side.
   */
  probeVault(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    forward: THREE.Vector3,
    maxHeight = 1.35,
  ): VaultProbe {
    const v = this.vault;
    v.found = false;
    v.index = -1;

    const axis = snapAxis(forward, this.tmpAxis);
    const reach = radius + 0.75;
    const cx = pos.x + axis.x * reach * 0.5;
    const cz = pos.z + axis.z * reach * 0.5;
    const halfX = Math.abs(axis.x) > 0.5 ? reach * 0.5 : radius * 0.95;
    const halfZ = Math.abs(axis.z) > 0.5 ? reach * 0.5 : radius * 0.95;

    this.min.set(cx - halfX, pos.y + 0.25, cz - halfZ);
    this.max.set(cx + halfX, pos.y + maxHeight, cz + halfZ);
    const hits = this.world.query(this.min, this.max, this.scratch);
    if (!hits.length) return v;

    let top = -Infinity, idx = -1;
    for (const i of hits) {
      const c = this.world.colliders[i];
      if (c.flags & ColliderFlags.NoVault) return v;   // a wall is in the way
      if (c.max.y > top) { top = c.max.y; idx = i; }
    }
    if (idx < 0 || top > pos.y + maxHeight || top < pos.y + 0.3) return v;

    const c = this.world.colliders[idx];
    // Far edge of the obstacle along the travel axis.
    const farEdge = axis.x > 0.5 ? c.max.x
      : axis.x < -0.5 ? c.min.x
        : axis.z > 0.5 ? c.max.z : c.min.z;
    const nearEdge = axis.x > 0.5 ? c.min.x
      : axis.x < -0.5 ? c.max.x
        : axis.z > 0.5 ? c.min.z : c.max.z;
    const depth = Math.abs(farEdge - nearEdge);
    if (depth > 2.6) return v;   // too deep to vault — it is a building, not a box

    const lx = Math.abs(axis.x) > 0.5 ? farEdge + axis.x * (radius + 0.3) : pos.x;
    const lz = Math.abs(axis.z) > 0.5 ? farEdge + axis.z * (radius + 0.3) : pos.z;

    // The landing must be clear, and either on the ground or over a gap we can fall into.
    if (!this.free(lx, top + 0.05, lz, radius, height)) return v;

    v.found = true;
    v.index = idx;
    v.top = top;
    // Land on whatever surface is beyond the obstacle, not on the obstacle's
    // own height — otherwise the player finishes the vault hanging in the air.
    v.landing.set(lx, this.landingHeight(lx, lz, top, radius), lz);
    v.apex.set((pos.x + lx) * 0.5, top + 0.35, (pos.z + lz) * 0.5);
    return v;
  }

  /** Height of the surface the player will stand on just past an obstacle. */
  private landingHeight(x: number, z: number, top: number, radius: number): number {
    this.min.set(x - radius * 0.9, top - 1.6, z - radius * 0.9);
    this.max.set(x + radius * 0.9, top + 0.05, z + radius * 0.9);
    const hits = this.world.query(this.min, this.max, this.scratch2);
    let best = -Infinity;
    for (const i of hits) {
      const c = this.world.colliders[i];
      if (c.max.y > best && c.max.y <= top + 0.05) best = c.max.y;
    }
    return best === -Infinity ? top : best;
  }

  /**
   * Looks for a ledge in front of the player that can be mantled onto.
   * Used both when hanging below a rooftop edge and when running into one.
   */
  probeLedge(
    pos: THREE.Vector3,
    radius: number,
    height: number,
    forward: THREE.Vector3,
    minRise: number,
    maxRise: number,
  ): LedgeProbe {
    const l = this.ledge;
    l.found = false;
    l.index = -1;

    const axis = snapAxis(forward, this.tmpAxis);
    // Generous forward reach: this doubles as the "just missed the edge"
    // recovery grab, which should feel forgiving rather than precise.
    const reach = radius + 0.8;
    const cx = pos.x + axis.x * reach * 0.6;
    const cz = pos.z + axis.z * reach * 0.6;
    const halfX = Math.abs(axis.x) > 0.5 ? reach * 0.6 : radius;
    const halfZ = Math.abs(axis.z) > 0.5 ? reach * 0.6 : radius;

    this.min.set(cx - halfX, pos.y + minRise - 0.6, cz - halfZ);
    this.max.set(cx + halfX, pos.y + maxRise, cz + halfZ);
    const hits = this.world.query(this.min, this.max, this.scratch);
    if (!hits.length) return l;

    let top = -Infinity, idx = -1;
    for (const i of hits) {
      const c = this.world.colliders[i];
      if (c.flags & ColliderFlags.NoMantle) continue;
      if (c.max.y > top) { top = c.max.y; idx = i; }
    }
    if (idx < 0) return l;
    const rise = top - pos.y;
    if (rise < minRise || rise > maxRise) return l;

    const c = this.world.colliders[idx];
    // Land a little way in from the edge so the player is not balancing on it.
    let tx = pos.x, tz = pos.z;
    if (Math.abs(axis.x) > 0.5) {
      const nearEdge = axis.x > 0 ? c.min.x : c.max.x;
      tx = nearEdge + axis.x * (radius + 0.3);
      tz = THREE.MathUtils.clamp(pos.z, c.min.z + radius * 0.6, c.max.z - radius * 0.6);
      if (c.max.z - c.min.z < radius * 2) tz = (c.min.z + c.max.z) * 0.5;
    } else {
      const nearEdge = axis.z > 0 ? c.min.z : c.max.z;
      tz = nearEdge + axis.z * (radius + 0.3);
      tx = THREE.MathUtils.clamp(pos.x, c.min.x + radius * 0.6, c.max.x - radius * 0.6);
      if (c.max.x - c.min.x < radius * 2) tx = (c.min.x + c.max.x) * 0.5;
    }

    if (!this.free(tx, top + 0.03, tz, radius * 0.95, height)) return l;
    if (!this.groundBelow(tx, top + 0.03, tz, radius, 0.3)) return l;

    l.found = true;
    l.index = idx;
    l.top = top;
    l.target.set(tx, top, tz);
    return l;
  }
}
