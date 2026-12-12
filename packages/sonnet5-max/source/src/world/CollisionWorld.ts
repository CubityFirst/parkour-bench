import * as THREE from 'three';

export type SurfaceType = 'solid' | 'wallrun' | 'vault' | 'hazard';

export interface ColliderBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  type: SurfaceType;
  id: string;
  /** Outward-facing horizontal normals this box can be wall-run on (unit vectors). */
  wallNormals?: THREE.Vector3[];
}

export interface AabbQuery {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export function boxesOverlap(a: AabbQuery, b: AabbQuery): boolean {
  return (
    a.min.x < b.max.x &&
    a.max.x > b.min.x &&
    a.min.y < b.max.y &&
    a.max.y > b.min.y &&
    a.min.z < b.max.z &&
    a.max.z > b.min.z
  );
}

export interface AxisCollisionResult {
  position: number;
  collided: boolean;
  box: ColliderBox | null;
}

/**
 * Simple static AABB world used for both broad- and narrow-phase queries.
 * Box count stays small (level geometry only; decorative city meshes are never added),
 * so brute-force iteration is fast enough at fixed-timestep rates.
 */
export class CollisionWorld {
  readonly solids: ColliderBox[] = [];
  readonly wallrunSurfaces: ColliderBox[] = [];
  readonly vaultSurfaces: ColliderBox[] = [];
  readonly hazards: ColliderBox[] = [];

  private nextId = 0;

  addBox(
    min: THREE.Vector3,
    max: THREE.Vector3,
    type: SurfaceType = 'solid',
    wallNormals?: THREE.Vector3[],
  ): ColliderBox {
    const box: ColliderBox = { min, max, type, id: `box_${this.nextId++}`, wallNormals };
    if (type === 'hazard') {
      this.hazards.push(box);
      return box;
    }
    // Hazards aside, every tagged surface is also solid geometry for collision resolution.
    this.solids.push(box);
    if (type === 'wallrun') this.wallrunSurfaces.push(box);
    if (type === 'vault') this.vaultSurfaces.push(box);
    return box;
  }

  addBoxFromCenter(
    center: THREE.Vector3,
    size: THREE.Vector3,
    type: SurfaceType = 'solid',
    wallNormals?: THREE.Vector3[],
  ): ColliderBox {
    const half = size.clone().multiplyScalar(0.5);
    return this.addBox(center.clone().sub(half), center.clone().add(half), type, wallNormals);
  }

  clear(): void {
    this.solids.length = 0;
    this.wallrunSurfaces.length = 0;
    this.vaultSurfaces.length = 0;
    this.hazards.length = 0;
  }

  /** Moves `query` along a single world axis by `delta`, resolving against all solids. */
  sweepAxis(query: AabbQuery, axis: 'x' | 'y' | 'z', delta: number): AxisCollisionResult {
    if (delta === 0) {
      return { position: axis === 'y' ? query.min.y : axis === 'x' ? query.min.x : query.min.z, collided: false, box: null };
    }
    query.min[axis] += delta;
    query.max[axis] += delta;

    let collided = false;
    let hitBox: ColliderBox | null = null;

    for (const box of this.solids) {
      if (!boxesOverlap(query, box)) continue;
      if (delta > 0) {
        const overlap = query.max[axis] - box.min[axis];
        query.min[axis] -= overlap;
        query.max[axis] -= overlap;
      } else {
        const overlap = box.max[axis] - query.min[axis];
        query.min[axis] += overlap;
        query.max[axis] += overlap;
      }
      collided = true;
      hitBox = box;
    }

    return { position: query.min[axis], collided, box: hitBox };
  }

  overlapsAny(query: AabbQuery): ColliderBox | null {
    for (const box of this.solids) {
      if (boxesOverlap(query, box)) return box;
    }
    return null;
  }

  overlapsHazard(query: AabbQuery): boolean {
    for (const box of this.hazards) {
      if (boxesOverlap(query, box)) return true;
    }
    return false;
  }

  /** Finds the first wallrun surface whose face (given by wallNormals) is within `maxDist` of `point`, facing it. */
  findWallRunSurface(
    point: THREE.Vector3,
    halfHeight: number,
    maxDist: number,
  ): { box: ColliderBox; normal: THREE.Vector3; distance: number } | null {
    let best: { box: ColliderBox; normal: THREE.Vector3; distance: number } | null = null;

    for (const box of this.wallrunSurfaces) {
      if (point.y + halfHeight < box.min.y || point.y - halfHeight > box.max.y) continue;
      if (!box.wallNormals) continue;

      for (const normal of box.wallNormals) {
        // Plane position of the face this normal points away from.
        const faceCoord = normal.x !== 0 ? (normal.x > 0 ? box.max.x : box.min.x) : normal.z > 0 ? box.max.z : box.min.z;
        const pointCoord = normal.x !== 0 ? point.x : point.z;
        const distance = (pointCoord - faceCoord) * Math.sign(normal.x !== 0 ? normal.x : normal.z);
        if (distance < -0.05 || distance > maxDist) continue;

        // Must also be within the box's other horizontal extent (the wall's length).
        const otherMin = normal.x !== 0 ? box.min.z : box.min.x;
        const otherMax = normal.x !== 0 ? box.max.z : box.max.x;
        const otherPoint = normal.x !== 0 ? point.z : point.x;
        if (otherPoint < otherMin - 0.2 || otherPoint > otherMax + 0.2) continue;

        if (!best || distance < best.distance) {
          best = { box, normal, distance };
        }
      }
    }

    return best;
  }

  findVaultSurface(query: AabbQuery, maxTopHeight: number): ColliderBox | null {
    for (const box of this.vaultSurfaces) {
      if (box.max.y > maxTopHeight) continue;
      if (!boxesOverlap(query, box)) continue;
      return box;
    }
    return null;
  }
}
