import * as THREE from 'three';

export interface BoxFlags {
  wallRunnable?: boolean;
  vaultable?: boolean;
  isKillZone?: boolean;
}

export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  flags: BoxFlags;
}

export interface RayHit {
  t: number;
  normal: THREE.Vector3;
  box: CollisionBox;
}

export class CollisionWorld {
  readonly boxes: CollisionBox[] = [];

  addBox(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    flags: BoxFlags = {}
  ): CollisionBox {
    const b: CollisionBox = {
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      flags,
    };
    this.boxes.push(b);
    return b;
  }

  // Returns all boxes that overlap the given AABB
  queryAABB(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number
  ): CollisionBox[] {
    const result: CollisionBox[] = [];
    for (const b of this.boxes) {
      if (b.flags.isKillZone) continue;
      if (
        maxX > b.min.x && minX < b.max.x &&
        maxY > b.min.y && minY < b.max.y &&
        maxZ > b.min.z && minZ < b.max.z
      ) {
        result.push(b);
      }
    }
    return result;
  }

  // Slab-method ray cast against all boxes, returns nearest hit
  raycast(
    origin: THREE.Vector3,
    direction: THREE.Vector3,
    maxDist: number,
    flags?: Partial<BoxFlags>
  ): RayHit | null {
    let nearest: RayHit | null = null;

    for (const b of this.boxes) {
      if (flags?.wallRunnable !== undefined && b.flags.wallRunnable !== flags.wallRunnable) continue;

      const invX = 1 / direction.x;
      const invY = 1 / direction.y;
      const invZ = 1 / direction.z;

      let tMin = -Infinity;
      let tMax = Infinity;

      let nx = 0, ny = 0, nz = 0;

      const checkAxis = (orig: number, inv: number, bMin: number, bMax: number, normalAxis: 'x'|'y'|'z') => {
        let t0 = (bMin - orig) * inv;
        let t1 = (bMax - orig) * inv;
        let flip = false;
        if (t0 > t1) { const tmp = t0; t0 = t1; t1 = tmp; flip = true; }
        if (t0 > tMin) {
          tMin = t0;
          if (normalAxis === 'x') { nx = flip ? 1 : -1; ny = 0; nz = 0; }
          else if (normalAxis === 'y') { nx = 0; ny = flip ? 1 : -1; nz = 0; }
          else { nx = 0; ny = 0; nz = flip ? 1 : -1; }
        }
        if (t1 < tMax) tMax = t1;
      };

      checkAxis(origin.x, invX, b.min.x, b.max.x, 'x');
      checkAxis(origin.y, invY, b.min.y, b.max.y, 'y');
      checkAxis(origin.z, invZ, b.min.z, b.max.z, 'z');

      if (tMin > tMax || tMax < 0 || tMin > maxDist) continue;

      const t = tMin > 0 ? tMin : tMax;
      if (t < 0 || t > maxDist) continue;

      if (!nearest || t < nearest.t) {
        nearest = {
          t,
          normal: new THREE.Vector3(nx, ny, nz),
          box: b,
        };
      }
    }

    return nearest;
  }
}
