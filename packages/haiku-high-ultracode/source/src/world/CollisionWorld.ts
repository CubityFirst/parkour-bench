/** Material keys understood by the level builder. */
export type MaterialKey = 'white' | 'concrete' | 'red' | 'dark' | 'glass';

/** Axis-aligned solid. All level collision is built from these boxes. */
export interface Box {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  material: MaterialKey;
  /** A vertical surface the player may wall-run along. */
  wallRun?: boolean;
}

export type Axis = 'x' | 'y' | 'z';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Player collision shape: half width around the vertical axis, height measured up from the feet. */
export interface BodyShape {
  halfWidth: number;
  height: number;
}

export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

const EPS = 1e-5;
const MIN_KEY = { x: 'minX', y: 'minY', z: 'minZ' } as const;
const MAX_KEY = { x: 'maxX', y: 'maxY', z: 'maxZ' } as const;

/** Bounds of a body whose feet sit at `p`. */
export function bodyBounds(p: Vec3, shape: BodyShape): AABB {
  return {
    minX: p.x - shape.halfWidth,
    maxX: p.x + shape.halfWidth,
    minY: p.y,
    maxY: p.y + shape.height,
    minZ: p.z - shape.halfWidth,
    maxZ: p.z + shape.halfWidth,
  };
}

/** Strict overlap test: faces that merely touch do not count. */
export function overlaps(a: AABB, b: Box): boolean {
  return (
    a.minX < b.maxX - EPS && a.maxX > b.minX + EPS &&
    a.minY < b.maxY - EPS && a.maxY > b.minY + EPS &&
    a.minZ < b.maxZ - EPS && a.maxZ > b.minZ + EPS
  );
}

/** Overlap on the two axes perpendicular to `axis`. */
function overlapsPerpendicular(a: AABB, b: Box, axis: Axis): boolean {
  const xOk = axis === 'x' || (a.minX < b.maxX - EPS && a.maxX > b.minX + EPS);
  const yOk = axis === 'y' || (a.minY < b.maxY - EPS && a.maxY > b.minY + EPS);
  const zOk = axis === 'z' || (a.minZ < b.maxZ - EPS && a.maxZ > b.minZ + EPS);
  return xOk && yOk && zOk;
}

/**
 * Static world collision. The player is resolved one axis at a time against every box that
 * the full displacement crosses, so fast movement cannot tunnel through thin geometry.
 */
export class CollisionWorld {
  readonly boxes: Box[] = [];

  add(box: Box): void {
    this.boxes.push(box);
  }

  /** True if a body at `p` intersects any solid. */
  isBlocked(p: Vec3, shape: BodyShape): boolean {
    const a = bodyBounds(p, shape);
    return this.boxes.some((b) => overlaps(a, b));
  }

  /**
   * Moves `p` along one axis by `delta`, stopping at the first solid face in the way.
   * @returns -1 or +1 when the move was stopped in the negative or positive direction, otherwise 0.
   */
  moveAxis(p: Vec3, shape: BodyShape, axis: Axis, delta: number): number {
    if (delta === 0) return 0;
    const lo = axis === 'y' ? 0 : -shape.halfWidth;
    const hi = axis === 'y' ? shape.height : shape.halfWidth;
    const minK = MIN_KEY[axis];
    const maxK = MAX_KEY[axis];
    const before = bodyBounds(p, shape);
    const after: AABB = { ...before };
    after[minK] += delta;
    after[maxK] += delta;

    let result = p[axis] + delta;
    let hit = 0;
    for (const b of this.boxes) {
      if (!overlapsPerpendicular(after, b, axis)) continue;
      if (delta > 0) {
        const face = b[minK];
        if (face < before[maxK] - EPS) continue; // already behind or level with us
        const candidate = face - hi;
        if (after[maxK] > face + EPS && candidate < result) {
          result = candidate;
          hit = 1;
        }
      } else {
        const face = b[maxK];
        if (face > before[minK] + EPS) continue;
        const candidate = face - lo;
        if (after[minK] < face - EPS && candidate > result) {
          result = candidate;
          hit = -1;
        }
      }
    }
    p[axis] = result;
    return hit;
  }

  /**
   * First solid that touches the body within `dist` on one axis-aligned horizontal side.
   * `dir` must be one of (±1,0) or (0,±1).
   */
  probe(
    p: Vec3,
    shape: BodyShape,
    dir: { x: number; z: number },
    dist: number,
    filter?: (b: Box) => boolean,
  ): Box | null {
    const a = bodyBounds(p, shape);
    if (dir.x > 0) a.maxX += dist;
    else if (dir.x < 0) a.minX -= dist;
    if (dir.z > 0) a.maxZ += dist;
    else if (dir.z < 0) a.minZ -= dist;
    for (const b of this.boxes) {
      if (filter && !filter(b)) continue;
      if (overlaps(a, b)) return b;
    }
    return null;
  }
}
