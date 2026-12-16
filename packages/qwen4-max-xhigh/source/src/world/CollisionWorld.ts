import * as THREE from 'three';

/** Axis-aligned box used for all static collision. */
export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  tag?: string;
}

export interface RayHit {
  dist: number;
  point: THREE.Vector3;
  normal: THREE.Vector3;
  box: AABB;
}

const CELL = 8;

/**
 * Static collision world: a list of AABBs bucketed into a uniform spatial
 * hash so player queries only touch nearby geometry.
 */
export class CollisionWorld {
  readonly boxes: AABB[] = [];
  private grid = new Map<string, AABB[]>();

  addBox(min: THREE.Vector3, max: THREE.Vector3, tag?: string): AABB {
    const box: AABB = {
      minX: min.x,
      minY: min.y,
      minZ: min.z,
      maxX: max.x,
      maxY: max.y,
      maxZ: max.z,
      tag,
    };
    this.boxes.push(box);
    const x0 = Math.floor(box.minX / CELL);
    const x1 = Math.floor(box.maxX / CELL);
    const y0 = Math.floor(box.minY / CELL);
    const y1 = Math.floor(box.maxY / CELL);
    const z0 = Math.floor(box.minZ / CELL);
    const z1 = Math.floor(box.maxZ / CELL);
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++) {
          const key = `${x},${y},${z}`;
          let cell = this.grid.get(key);
          if (!cell) {
            cell = [];
            this.grid.set(key, cell);
          }
          cell.push(box);
        }
    return box;
  }

  addCenterSize(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, tag?: string): AABB {
    return this.addBox(
      new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2),
      new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2),
      tag,
    );
  }

  /** All boxes whose cells intersect the query region (deduplicated). */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): AABB[] {
    const out: AABB[] = [];
    const seen = new Set<AABB>();
    const x0 = Math.floor(minX / CELL);
    const x1 = Math.floor(maxX / CELL);
    const y0 = Math.floor(minY / CELL);
    const y1 = Math.floor(maxY / CELL);
    const z0 = Math.floor(minZ / CELL);
    const z1 = Math.floor(maxZ / CELL);
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++)
        for (let z = z0; z <= z1; z++) {
          const cell = this.grid.get(`${x},${y},${z}`);
          if (!cell) continue;
          for (const box of cell) {
            if (seen.has(box)) continue;
            seen.add(box);
            if (
              box.maxX > minX &&
              box.minX < maxX &&
              box.maxY > minY &&
              box.minY < maxY &&
              box.maxZ > minZ &&
              box.minZ < maxZ
            )
              out.push(box);
          }
        }
    return out;
  }

  overlaps(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean {
    return this.query(minX, minY, minZ, maxX, maxY, maxZ).length > 0;
  }

  /** Highest box top below `fromY` in a small column around (x, z). */
  groundTopAt(x: number, z: number, fromY: number, radius = 0.3): number {
    let best = -Infinity;
    for (const b of this.query(x - radius, fromY - 60, z - radius, x + radius, fromY, z + radius)) {
      if (b.maxY <= fromY && b.maxY > best && b.maxX > x - radius && b.minX < x + radius && b.maxZ > z - radius && b.minZ < z + radius)
        best = b.maxY;
    }
    return best;
  }

  /** Nearest ray hit against static boxes (slab test). */
  raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist: number): RayHit | null {
    const ex = origin.x + dir.x * maxDist;
    const ey = origin.y + dir.y * maxDist;
    const ez = origin.z + dir.z * maxDist;
    const candidates = this.query(
      Math.min(origin.x, ex) - 0.01,
      Math.min(origin.y, ey) - 0.01,
      Math.min(origin.z, ez) - 0.01,
      Math.max(origin.x, ex) + 0.01,
      Math.max(origin.y, ey) + 0.01,
      Math.max(origin.z, ez) + 0.01,
    );
    let best: RayHit | null = null;
    for (const box of candidates) {
      const hit = rayBox(origin, dir, box, maxDist);
      if (hit && (!best || hit.dist < best.dist)) best = hit;
    }
    return best;
  }
}

function rayBox(o: THREE.Vector3, d: THREE.Vector3, b: AABB, maxDist: number): RayHit | null {
  let tmin = 0;
  let tmax = maxDist;
  let nAxis = -1;
  let nSign = 0;
  const oArr = [o.x, o.y, o.z];
  const dArr = [d.x, d.y, d.z];
  const minArr = [b.minX, b.minY, b.minZ];
  const maxArr = [b.maxX, b.maxY, b.maxZ];
  for (let i = 0; i < 3; i++) {
    if (Math.abs(dArr[i]) < 1e-8) {
      if (oArr[i] < minArr[i] || oArr[i] > maxArr[i]) return null;
      continue;
    }
    const inv = 1 / dArr[i];
    let t1 = (minArr[i] - oArr[i]) * inv;
    let t2 = (maxArr[i] - oArr[i]) * inv;
    let sign = -1;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
      sign = 1;
    }
    if (t1 > tmin) {
      tmin = t1;
      nAxis = i;
      nSign = sign;
    }
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }
  if (nAxis < 0) return null; // origin inside box
  const normal = new THREE.Vector3();
  if (nAxis === 0) normal.x = nSign;
  else if (nAxis === 1) normal.y = nSign;
  else normal.z = nSign;
  return {
    dist: tmin,
    point: new THREE.Vector3(o.x + d.x * tmin, o.y + d.y * tmin, o.z + d.z * tmin),
    normal,
    box: b,
  };
}
