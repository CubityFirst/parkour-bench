import * as THREE from 'three';

export type BoxType = 'solid' | 'wallrun' | 'vault' | 'checkpoint' | 'finish' | 'killzone' | 'hint';

export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  type: BoxType;
  wallNormal?: THREE.Vector3;
  checkpointId?: number;
  hintMessage?: string;
}

export interface MoveResult {
  grounded: boolean;
  hitCeiling: boolean;
  wallContacts: { normal: THREE.Vector3; box: CollisionBox }[];
}

export interface RayHit {
  point: THREE.Vector3;
  normal: THREE.Vector3;
  distance: number;
  box: CollisionBox;
}

const EPSILON = 0.001;

export class CollisionWorld {
  boxes: CollisionBox[] = [];

  addBox(box: CollisionBox) {
    this.boxes.push(box);
  }

  addSolid(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number) {
    this.boxes.push({
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      type: 'solid',
    });
  }

  addWallRun(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, normal: THREE.Vector3) {
    this.boxes.push({
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      type: 'wallrun',
      wallNormal: normal.clone().normalize(),
    });
  }

  addCheckpoint(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, id: number) {
    this.boxes.push({
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      type: 'checkpoint',
      checkpointId: id,
    });
  }

  addFinish(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number) {
    this.boxes.push({
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      type: 'finish',
    });
  }

  addHint(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, message: string) {
    this.boxes.push({
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      type: 'hint',
      hintMessage: message,
    });
  }

  private aabbOverlap(aMin: THREE.Vector3, aMax: THREE.Vector3, bMin: THREE.Vector3, bMax: THREE.Vector3): boolean {
    return aMin.x < bMax.x && aMax.x > bMin.x &&
           aMin.y < bMax.y && aMax.y > bMin.y &&
           aMin.z < bMax.z && aMax.z > bMin.z;
  }

  moveAndSlide(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    halfWidth: number,
    height: number,
    dt: number,
  ): MoveResult {
    const result: MoveResult = { grounded: false, hitCeiling: false, wallContacts: [] };
    const solidBoxes = this.boxes.filter(b => b.type === 'solid' || b.type === 'wallrun');

    const pMin = new THREE.Vector3();
    const pMax = new THREE.Vector3();

    const computeAABB = () => {
      pMin.set(position.x - halfWidth, position.y, position.z - halfWidth);
      pMax.set(position.x + halfWidth, position.y + height, position.z + halfWidth);
    };

    // Y axis
    position.y += velocity.y * dt;
    computeAABB();
    for (const box of solidBoxes) {
      if (!this.aabbOverlap(pMin, pMax, box.min, box.max)) continue;
      const overlapUp = box.max.y - pMin.y;
      const overlapDown = pMax.y - box.min.y;
      if (overlapUp > 0 && overlapDown > 0) {
        if (overlapUp < overlapDown) {
          position.y = box.max.y;
          if (velocity.y < 0) { result.grounded = true; velocity.y = 0; }
        } else {
          position.y = box.min.y - height;
          if (velocity.y > 0) { result.hitCeiling = true; velocity.y = 0; }
        }
        computeAABB();
      }
    }

    // X axis
    position.x += velocity.x * dt;
    computeAABB();
    for (const box of solidBoxes) {
      if (!this.aabbOverlap(pMin, pMax, box.min, box.max)) continue;
      const overlapRight = box.max.x - pMin.x;
      const overlapLeft = pMax.x - box.min.x;
      if (overlapRight > 0 && overlapLeft > 0) {
        if (overlapRight < overlapLeft) {
          position.x = box.max.x + halfWidth;
          result.wallContacts.push({ normal: new THREE.Vector3(1, 0, 0), box });
        } else {
          position.x = box.min.x - halfWidth;
          result.wallContacts.push({ normal: new THREE.Vector3(-1, 0, 0), box });
        }
        velocity.x = 0;
        computeAABB();
      }
    }

    // Z axis
    position.z += velocity.z * dt;
    computeAABB();
    for (const box of solidBoxes) {
      if (!this.aabbOverlap(pMin, pMax, box.min, box.max)) continue;
      const overlapFront = box.max.z - pMin.z;
      const overlapBack = pMax.z - box.min.z;
      if (overlapFront > 0 && overlapBack > 0) {
        if (overlapFront < overlapBack) {
          position.z = box.max.z + halfWidth;
          result.wallContacts.push({ normal: new THREE.Vector3(0, 0, 1), box });
        } else {
          position.z = box.min.z - halfWidth;
          result.wallContacts.push({ normal: new THREE.Vector3(0, 0, -1), box });
        }
        velocity.z = 0;
        computeAABB();
      }
    }

    return result;
  }

  checkOverlap(position: THREE.Vector3, halfWidth: number, height: number, type: BoxType): CollisionBox | null {
    const pMin = new THREE.Vector3(position.x - halfWidth, position.y, position.z - halfWidth);
    const pMax = new THREE.Vector3(position.x + halfWidth, position.y + height, position.z + halfWidth);
    for (const box of this.boxes) {
      if (box.type !== type) continue;
      if (this.aabbOverlap(pMin, pMax, box.min, box.max)) return box;
    }
    return null;
  }

  checkAllOverlaps(position: THREE.Vector3, halfWidth: number, height: number, type: BoxType): CollisionBox[] {
    const pMin = new THREE.Vector3(position.x - halfWidth, position.y, position.z - halfWidth);
    const pMax = new THREE.Vector3(position.x + halfWidth, position.y + height, position.z + halfWidth);
    const hits: CollisionBox[] = [];
    for (const box of this.boxes) {
      if (box.type !== type) continue;
      if (this.aabbOverlap(pMin, pMax, box.min, box.max)) hits.push(box);
    }
    return hits;
  }

  canStand(position: THREE.Vector3, halfWidth: number, standHeight: number): boolean {
    const pMin = new THREE.Vector3(position.x - halfWidth, position.y, position.z - halfWidth);
    const pMax = new THREE.Vector3(position.x + halfWidth, position.y + standHeight, position.z + halfWidth);
    const solidBoxes = this.boxes.filter(b => b.type === 'solid' || b.type === 'wallrun');
    for (const box of solidBoxes) {
      if (this.aabbOverlap(pMin, pMax, box.min, box.max)) return false;
    }
    return true;
  }

  raycast(origin: THREE.Vector3, direction: THREE.Vector3, maxDist: number, filterType?: BoxType): RayHit | null {
    let closest: RayHit | null = null;
    const invDir = new THREE.Vector3(
      direction.x !== 0 ? 1 / direction.x : 1e10,
      direction.y !== 0 ? 1 / direction.y : 1e10,
      direction.z !== 0 ? 1 / direction.z : 1e10,
    );

    for (const box of this.boxes) {
      if (filterType && box.type !== filterType) continue;
      if (box.type === 'checkpoint' || box.type === 'finish' || box.type === 'killzone' || box.type === 'hint') continue;

      const t1x = (box.min.x - origin.x) * invDir.x;
      const t2x = (box.max.x - origin.x) * invDir.x;
      const t1y = (box.min.y - origin.y) * invDir.y;
      const t2y = (box.max.y - origin.y) * invDir.y;
      const t1z = (box.min.z - origin.z) * invDir.z;
      const t2z = (box.max.z - origin.z) * invDir.z;

      const tmin = Math.max(Math.min(t1x, t2x), Math.min(t1y, t2y), Math.min(t1z, t2z));
      const tmax = Math.min(Math.max(t1x, t2x), Math.max(t1y, t2y), Math.max(t1z, t2z));

      if (tmax < 0 || tmin > tmax || tmin > maxDist) continue;

      const t = tmin > 0 ? tmin : tmax;
      if (t < EPSILON || t > maxDist) continue;
      if (closest && t >= closest.distance) continue;

      const point = origin.clone().addScaledVector(direction, t);
      const normal = new THREE.Vector3();
      const center = new THREE.Vector3().addVectors(box.min, box.max).multiplyScalar(0.5);
      const diff = point.clone().sub(center);
      const halfSize = new THREE.Vector3().subVectors(box.max, box.min).multiplyScalar(0.5);
      const nx = Math.abs(diff.x / halfSize.x);
      const ny = Math.abs(diff.y / halfSize.y);
      const nz = Math.abs(diff.z / halfSize.z);
      if (nx > ny && nx > nz) normal.set(Math.sign(diff.x), 0, 0);
      else if (ny > nz) normal.set(0, Math.sign(diff.y), 0);
      else normal.set(0, 0, Math.sign(diff.z));

      closest = { point, normal, distance: t, box };
    }
    return closest;
  }

  findNearbyWall(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    maxDist: number,
  ): { box: CollisionBox; normal: THREE.Vector3; distance: number; side: 'left' | 'right' } | null {
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const left = right.clone().negate();

    const checkSide = (dir: THREE.Vector3, side: 'left' | 'right') => {
      const wallBoxes = this.boxes.filter(b => b.type === 'wallrun' || b.type === 'solid');
      let best: { box: CollisionBox; normal: THREE.Vector3; distance: number; side: 'left' | 'right' } | null = null;

      for (const box of wallBoxes) {
        const hit = this.raycastSingle(position, dir, maxDist, box);
        if (hit && (!best || hit.distance < best.distance)) {
          best = { box, normal: hit.normal, distance: hit.distance, side };
        }
      }
      return best;
    };

    const leftHit = checkSide(left, 'left');
    const rightHit = checkSide(right, 'right');

    if (leftHit && rightHit) return leftHit.distance < rightHit.distance ? leftHit : rightHit;
    return leftHit || rightHit;
  }

  private raycastSingle(origin: THREE.Vector3, direction: THREE.Vector3, maxDist: number, box: CollisionBox): RayHit | null {
    const invDir = new THREE.Vector3(
      direction.x !== 0 ? 1 / direction.x : 1e10,
      direction.y !== 0 ? 1 / direction.y : 1e10,
      direction.z !== 0 ? 1 / direction.z : 1e10,
    );
    const t1x = (box.min.x - origin.x) * invDir.x;
    const t2x = (box.max.x - origin.x) * invDir.x;
    const t1y = (box.min.y - origin.y) * invDir.y;
    const t2y = (box.max.y - origin.y) * invDir.y;
    const t1z = (box.min.z - origin.z) * invDir.z;
    const t2z = (box.max.z - origin.z) * invDir.z;

    const tmin = Math.max(Math.min(t1x, t2x), Math.min(t1y, t2y), Math.min(t1z, t2z));
    const tmax = Math.min(Math.max(t1x, t2x), Math.max(t1y, t2y), Math.max(t1z, t2z));

    if (tmax < 0 || tmin > tmax || tmin > maxDist) return null;
    const t = tmin > 0 ? tmin : tmax;
    if (t < EPSILON || t > maxDist) return null;

    const point = origin.clone().addScaledVector(direction, t);
    const center = new THREE.Vector3().addVectors(box.min, box.max).multiplyScalar(0.5);
    const diff = point.clone().sub(center);
    const halfSize = new THREE.Vector3().subVectors(box.max, box.min).multiplyScalar(0.5);
    const normal = new THREE.Vector3();
    const nx = Math.abs(diff.x / halfSize.x);
    const ny = Math.abs(diff.y / halfSize.y);
    const nz = Math.abs(diff.z / halfSize.z);
    if (nx > ny && nx > nz) normal.set(Math.sign(diff.x), 0, 0);
    else if (ny > nz) normal.set(0, Math.sign(diff.y), 0);
    else normal.set(0, 0, Math.sign(diff.z));

    return { point, normal, distance: t, box };
  }
}
