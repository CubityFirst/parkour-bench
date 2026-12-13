import * as THREE from 'three';
import type { BoxCollider, CollisionWorld } from '../world/CollisionWorld';
import { PHYS } from './PlayerPhysics';

export interface WallCandidate {
  box: BoxCollider;
  /** Normal pointing from the wall toward the player. */
  nx: number;
  nz: number;
  /** Unit tangent along the wall, matching the player's current velocity. */
  tx: number;
  tz: number;
  side: number; // -1 left of player, +1 right
}

export interface VaultTarget {
  box: BoxCollider;
  to: THREE.Vector3;
  kind: 'vault' | 'mantle';
  /** Peak height of the little hop over the obstacle. */
  arc: number;
  duration: number;
}

/**
 * Geometry probes for parkour moves. Kept separate from the movement integrator
 * so vault / wall-run tuning can be reasoned about independently.
 */
export class ParkourSystem {
  constructor(private world: CollisionWorld) {}

  /**
   * Looks for a runnable wall on either side of the player's chest.
   * `dirX/dirZ` is the current horizontal travel direction and decides which way
   * along the wall the player will be carried.
   */
  findWall(
    pos: THREE.Vector3,
    yaw: number,
    height: number,
    dirX: number,
    dirZ: number,
  ): WallCandidate | null {
    void height;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const chestY = pos.y + 0.35;

    for (const side of [-1, 1]) {
      const cx = pos.x + rightX * side * (PHYS.radius + 0.22);
      const cz = pos.z + rightZ * side * (PHYS.radius + 0.22);
      const box = this.world.findWallRunSurface(
        cx - 0.22,
        chestY,
        cz - 0.22,
        cx + 0.22,
        chestY + 0.95,
        cz + 0.22,
      );
      if (!box) continue;

      // Work out which face of the box the player is next to.
      let nx = 0;
      let nz = 0;
      const dxMax = Math.abs(pos.x - box.maxX);
      const dxMin = Math.abs(pos.x - box.minX);
      const dzMax = Math.abs(pos.z - box.maxZ);
      const dzMin = Math.abs(pos.z - box.minZ);
      const best = Math.min(dxMax, dxMin, dzMax, dzMin);
      if (best === dxMax) nx = 1;
      else if (best === dxMin) nx = -1;
      else if (best === dzMax) nz = 1;
      else nz = -1;
      if (nx === 0 && nz === 0) nz = 1;

      // Two possible tangents; pick the one matching travel direction.
      let tx = -nz;
      let tz = nx;
      if (tx * dirX + tz * dirZ < 0) {
        tx = -tx;
        tz = -tz;
      }
      return { box, nx, nz, tx, tz, side };
    }
    return null;
  }

  /**
   * Finds a low obstacle the player can vault over. `kind` distinguishes a true
   * vault (forward over a chest-high crate) from a mantle (pull up onto a ledge
   * while falling just under its lip).
   */
  findVaultTarget(
    pos: THREE.Vector3,
    yaw: number,
    height: number,
    airborne: boolean,
  ): VaultTarget | null {
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const origin = new THREE.Vector3(pos.x, pos.y + (airborne ? 0.5 : 0.7), pos.z);
    const dir = new THREE.Vector3(fx, 0, fz);

    const hit = this.world.raycast(origin, dir, 1.35);
    if (!hit) return null;
    if (Math.abs(hit.ny) > 0.1) return null;

    const box = hit.box;
    const top = box.maxY;
    const rel = top - pos.y;

    // Mantle: the lip is around head height while falling past it.
    if (airborne && rel > 0.35 && rel < 1.95) {
      const target = this.mantleTarget(pos, fx, fz, top, height, box);
      if (target) return target;
    }

    // Vault: waist-to-chest high obstacle, short enough to clear.
    if (rel > 0.3 && rel < 1.42) {
      const depth = forwardDepth(box, fx, fz, hit.t);
      if (depth > 0 && depth < 2.6) {
        const to = new THREE.Vector3(
          pos.x + fx * (hit.t + depth + 0.55),
          top + 0.02,
          pos.z + fz * (hit.t + depth + 0.55),
        );
        if (this.isClear(to, height)) {
          return {
            box,
            to,
            kind: 'vault',
            arc: Math.min(1.15, Math.max(0.55, rel + 0.35)),
            duration: 0.34,
          };
        }
      }
    }

    if (airborne) {
      const target = this.mantleTarget(pos, fx, fz, top, height, box);
      if (target) return target;
    }

    return null;
  }

  private mantleTarget(
    pos: THREE.Vector3,
    fx: number,
    fz: number,
    top: number,
    height: number,
    box: BoxCollider,
  ): VaultTarget | null {
    if (top - pos.y > 1.9) return null;
    // Require an actual surface: the box must have room to stand on.
    const to = new THREE.Vector3(pos.x + fx * 0.95, top + 0.02, pos.z + fz * 0.95);
    if (!this.isClear(to, height)) return null;
    return {
      box,
      to,
      kind: 'mantle',
      arc: 0.35,
      duration: 0.42,
    };
  }

  /** True when a standing body at `feet` does not intersect world geometry. */
  private isClear(feet: THREE.Vector3, height: number): boolean {
    const r = PHYS.radius * 0.8;
    return !this.world.overlaps(
      feet.x - r,
      feet.y + 0.06,
      feet.z - r,
      feet.x + r,
      feet.y + height - 0.05,
      feet.z + r,
    );
  }
}

/** How far the box extends past the entry point along the forward vector. */
function forwardDepth(box: BoxCollider, fx: number, fz: number, t: number): number {
  if (Math.abs(fz) >= Math.abs(fx)) {
    const far = fz > 0 ? box.maxZ : box.minZ;
    const near = fz > 0 ? box.minZ : box.maxZ;
    // depth measured in world units along Z (forward is unit length)
    const entry = t;
    return Math.abs(far - near) - entry;
  }
  const far = fx > 0 ? box.maxX : box.minX;
  const near = fx > 0 ? box.minX : box.maxX;
  return Math.abs(far - near) - t;
}
