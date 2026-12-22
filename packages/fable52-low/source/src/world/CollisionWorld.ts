/**
 * Axis-aligned box collision world. Pure data + queries: no rendering or DOM,
 * so the same code runs in the browser and in the headless simulation test.
 */
export interface Box {
  id: number;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Material key used by the renderer. */
  mat: string;
  /** Optional gameplay tag, e.g. 'railing' (not wall-runnable). */
  kind?: string;
}

const EPS = 1e-4;

export class CollisionWorld {
  readonly boxes: Box[];
  private scratch: Box[] = [];

  constructor(boxes: Box[]) {
    this.boxes = boxes;
  }

  /** All boxes strictly overlapping the given region. The returned array is reused. */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Box[] {
    const out = this.scratch;
    out.length = 0;
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        minZ < b.maxZ - EPS && maxZ > b.minZ + EPS &&
        minX < b.maxX - EPS && maxX > b.minX + EPS &&
        minY < b.maxY - EPS && maxY > b.minY + EPS
      ) {
        out.push(b);
      }
    }
    return out;
  }

  isFree(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    const boxes = this.boxes;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (
        minZ < b.maxZ - EPS && maxZ > b.minZ + EPS &&
        minX < b.maxX - EPS && maxX > b.minX + EPS &&
        minY < b.maxY - EPS && maxY > b.minY + EPS
      ) {
        return false;
      }
    }
    return true;
  }
}

export function overlaps(
  b: Box, minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number,
): boolean {
  return (
    minX < b.maxX - EPS && maxX > b.minX + EPS &&
    minY < b.maxY - EPS && maxY > b.minY + EPS &&
    minZ < b.maxZ - EPS && maxZ > b.minZ + EPS
  );
}
