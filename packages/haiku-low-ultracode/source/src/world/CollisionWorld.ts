// Axis-aligned box collision world. Every solid in the level is an AABB.
// Movement is resolved one axis at a time (sweep-free, with substeps) which
// keeps the code simple while preventing tunneling at our speeds.

export interface Box {
  min: { x: number; y: number; z: number };
  max: { x: number; y: number; z: number };
  /** Surfaces with these flags get special handling in ParkourSystem. */
  tag?: 'wallrun' | 'vault' | 'ledge' | 'floor' | 'hazard' | 'deco';
  /** Red accent used for runner vision (purely visual, drives nothing). */
  red?: boolean;
}

export function makeBox(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tag?: Box['tag'], red = false): Box {
  return { min: { x: Math.min(x0, x1), y: Math.min(y0, y1), z: Math.min(z0, z1) }, max: { x: Math.max(x0, x1), y: Math.max(y0, y1), z: Math.max(z0, z1) }, tag, red };
}

export class CollisionWorld {
  readonly solids: Box[] = [];

  add(box: Box): void { this.solids.push(box); }

  /** True if an axis-aligned box (center x,z; feet y; size) overlaps any solid. */
  overlaps(cx: number, feetY: number, cz: number, halfW: number, height: number): boolean {
    const minX = cx - halfW, maxX = cx + halfW;
    const minZ = cz - halfW, maxZ = cz + halfW;
    const minY = feetY, maxY = feetY + height;
    for (const b of this.solids) {
      if (b.tag === 'deco') continue;
      if (maxX > b.min.x && minX < b.max.x && maxY > b.min.y && minY < b.max.y && maxZ > b.min.z && minZ < b.max.z) return true;
    }
    return false;
  }
}
