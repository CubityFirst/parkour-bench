/**
 * Axis-aligned solids used for all collision. Rendering meshes are created
 * from the same numbers in Level.ts, so what you see is what you collide with.
 */
export interface Solid {
  readonly id: number;
  readonly minX: number;
  readonly minY: number;
  readonly minZ: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly maxZ: number;
  /** Tall vertical surface the player can run along. */
  readonly wallRun: boolean;
}

export interface SolidOptions {
  wallRun?: boolean;
}

export class CollisionWorld {
  readonly solids: Solid[] = [];

  add(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    options: SolidOptions = {},
  ): Solid {
    const solid: Solid = {
      id: this.solids.length,
      minX, minY, minZ,
      maxX, maxY, maxZ,
      wallRun: options.wallRun === true,
    };
    this.solids.push(solid);
    return solid;
  }

  /**
   * Highest top surface of any solid that contains the point (x, z) and whose
   * top lies within [minY, maxY]. Returns null when there is none.
   */
  floorTopAt(x: number, z: number, maxY: number, minY: number): number | null {
    let best: number | null = null;
    for (const s of this.solids) {
      if (x < s.minX || x > s.maxX || z < s.minZ || z > s.maxZ) continue;
      if (s.maxY > maxY || s.maxY < minY) continue;
      if (best === null || s.maxY > best) best = s.maxY;
    }
    return best;
  }
}
