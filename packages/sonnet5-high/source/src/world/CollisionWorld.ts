import * as THREE from 'three';

export interface SolidBox {
  box: THREE.Box3;
  wallrun: boolean;
  vaultable: boolean;
}

/**
 * Minimal static-AABB collision world. The level is entirely built from
 * axis-aligned boxes, which keeps sweep/resolve math cheap and robust
 * (required for reliable high-speed parkour collision).
 */
export class CollisionWorld {
  solids: SolidBox[] = [];

  addBox(box: THREE.Box3, opts: { wallrun?: boolean; vaultable?: boolean } = {}): SolidBox {
    const entry: SolidBox = { box, wallrun: !!opts.wallrun, vaultable: !!opts.vaultable };
    this.solids.push(entry);
    return entry;
  }

  /** Broadphase: solids whose box intersects a sphere of `radius` around `center`. */
  queryNearby(center: THREE.Vector3, radius: number): SolidBox[] {
    const out: SolidBox[] = [];
    for (const s of this.solids) {
      const b = s.box;
      const cx = THREE.MathUtils.clamp(center.x, b.min.x, b.max.x);
      const cy = THREE.MathUtils.clamp(center.y, b.min.y, b.max.y);
      const cz = THREE.MathUtils.clamp(center.z, b.min.z, b.max.z);
      const dx = center.x - cx;
      const dy = center.y - cy;
      const dz = center.z - cz;
      if (dx * dx + dy * dy + dz * dz <= radius * radius) out.push(s);
    }
    return out;
  }

  /** True if the given AABB overlaps any solid. */
  overlapsAny(box: THREE.Box3, ignore?: SolidBox): boolean {
    for (const s of this.solids) {
      if (s === ignore) continue;
      if (s.box.intersectsBox(box)) return true;
    }
    return false;
  }
}
