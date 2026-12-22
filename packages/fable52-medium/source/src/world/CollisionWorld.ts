/**
 * Static collision world made of axis-aligned boxes.
 * Deliberately free of rendering/DOM code so it can run in a headless simulation.
 */
export interface Box {
  id: number;
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export class CollisionWorld {
  readonly boxes: Box[] = [];

  add(minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number): Box {
    const box: Box = { id: this.boxes.length, minX, maxX, minY, maxY, minZ, maxZ };
    this.boxes.push(box);
    return box;
  }

  /** True when the given AABB overlaps no solid box. */
  isFree(minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number): boolean {
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (minX < b.maxX && maxX > b.minX && minY < b.maxY && maxY > b.minY && minZ < b.maxZ && maxZ > b.minZ) {
        return false;
      }
    }
    return true;
  }

  /** Highest top among boxes overlapping the AABB, or null when nothing overlaps. */
  highestTop(minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number): number | null {
    const boxes = this.boxes;
    let top: number | null = null;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (minX < b.maxX && maxX > b.minX && minY < b.maxY && maxY > b.minY && minZ < b.maxZ && maxZ > b.minZ) {
        if (top === null || b.maxY > top) top = b.maxY;
      }
    }
    return top;
  }

  /** All boxes overlapping the AABB (allocates; use for occasional queries only). */
  query(minX: number, maxX: number, minY: number, maxY: number, minZ: number, maxZ: number): Box[] {
    const out: Box[] = [];
    for (const b of this.boxes) {
      if (minX < b.maxX && maxX > b.minX && minY < b.maxY && maxY > b.minY && minZ < b.maxZ && maxZ > b.minZ) {
        out.push(b);
      }
    }
    return out;
  }
}
