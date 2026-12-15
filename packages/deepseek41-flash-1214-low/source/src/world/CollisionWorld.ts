import * as THREE from 'three';

export type ColliderKind = 'platform' | 'bridge' | 'wallrun' | 'vault' | 'obstacle' | 'railing' | 'ceiling';

export interface Collider {
  id: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
  kind: ColliderKind;
  label: string;
  vaultable: boolean;
  mantle: boolean;
  wallRun: boolean;
}

export interface ColliderOptions {
  kind?: ColliderKind;
  label?: string;
  vaultable?: boolean;
  mantle?: boolean;
  wallRun?: boolean;
}

export interface SupportHit {
  y: number;
  collider: Collider;
}

const EPS = 0.0005;

/**
 * The single source of truth for everything the player can stand on, bump into,
 * vault over, mantle onto, or wall-run along. Geometry is a compact list of
 * axis-aligned boxes, which keeps collision deterministic and fast.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];
  private nextId = 1;

  addBox(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    options: ColliderOptions = {},
  ): Collider {
    const collider: Collider = {
      id: this.nextId++,
      min: new THREE.Vector3(Math.min(minX, maxX), Math.min(minY, maxY), Math.min(minZ, maxZ)),
      max: new THREE.Vector3(Math.max(minX, maxX), Math.max(minY, maxY), Math.max(minZ, maxZ)),
      kind: options.kind ?? 'obstacle',
      label: options.label ?? '',
      vaultable: options.vaultable ?? false,
      mantle: options.mantle ?? true,
      wallRun: options.wallRun ?? false,
    };
    this.colliders.push(collider);
    return collider;
  }

  addCenteredBox(
    cx: number,
    cy: number,
    cz: number,
    sizeX: number,
    sizeY: number,
    sizeZ: number,
    options: ColliderOptions = {},
  ): Collider {
    return this.addBox(
      cx - sizeX / 2,
      cy - sizeY / 2,
      cz - sizeZ / 2,
      cx + sizeX / 2,
      cy + sizeY / 2,
      cz + sizeZ / 2,
      options,
    );
  }

  /**
   * True when a player-sized box at this position does not intersect any solid
   * geometry. A tiny inset avoids false positives when resting flush on a floor.
   */
  isFree(x: number, feetY: number, z: number, radius: number, height: number): boolean {
    const pMinX = x - radius + 0.015;
    const pMaxX = x + radius - 0.015;
    const pMinY = feetY + 0.025;
    const pMaxY = feetY + height - 0.025;
    const pMinZ = z - radius + 0.015;
    const pMaxZ = z + radius - 0.015;

    for (const c of this.colliders) {
      if (c.max.x <= pMinX || c.min.x >= pMaxX) continue;
      if (c.max.y <= pMinY || c.min.y >= pMaxY) continue;
      if (c.max.z <= pMinZ || c.min.z >= pMaxZ) continue;
      return false;
    }
    return true;
  }

  /**
   * Highest walkable top within [minY, maxY] under the given footprint.
   * Uses a slightly reduced radius so grazing an edge does not count as support.
   */
  findSupport(
    x: number,
    z: number,
    radius: number,
    minY = -Infinity,
    maxY = Infinity,
  ): SupportHit | null {
    const r = radius * 0.74;
    const pMinX = x - r;
    const pMaxX = x + r;
    const pMinZ = z - r;
    const pMaxZ = z + r;
    let best: SupportHit | null = null;

    for (const c of this.colliders) {
      const top = c.max.y;
      if (top < minY - 1e-4 || top > maxY + 1e-4) continue;
      if (c.max.x <= pMinX || c.min.x >= pMaxX) continue;
      if (c.max.z <= pMinZ || c.min.z >= pMaxZ) continue;
      if (!best || top > best.y) best = { y: top, collider: c };
    }
    return best;
  }

  /** Finds any solid box overlapping a pristine player AABB. Used for validation. */
  firstOverlap(x: number, feetY: number, z: number, radius: number, height: number): Collider | null {
    const pMinX = x - radius + 0.02;
    const pMaxX = x + radius - 0.02;
    const pMinY = feetY + 0.03;
    const pMaxY = feetY + height - 0.03;
    const pMinZ = z - radius + 0.02;
    const pMaxZ = z + radius - 0.02;

    for (const c of this.colliders) {
      if (c.max.x <= pMinX || c.min.x >= pMaxX) continue;
      if (c.max.y <= pMinY || c.min.y >= pMaxY) continue;
      if (c.max.z <= pMinZ || c.min.z >= pMaxZ) continue;
      return c;
    }
    return null;
  }

  /** True when some solid top sits just under the footprint (used for grounding). */
  hasSupportAt(x: number, z: number, radius: number, feetY: number): boolean {
    return this.findSupport(x, z, radius, feetY - 0.08, feetY + 0.06) !== null;
  }
}

export { EPS as COLLISION_EPS };
