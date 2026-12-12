import * as THREE from 'three';

export interface AABB {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export interface CollisionBox extends AABB {
  wallRunnable?: boolean;
  wallRunSide?: 'left' | 'right' | 'both';
  vaultable?: boolean;
  slideUnder?: boolean;
}

export class CollisionWorld {
  boxes: CollisionBox[] = [];
  private _tempVec = new THREE.Vector3();

  addBox(min: THREE.Vector3, max: THREE.Vector3, opts?: Partial<CollisionBox>) {
    const box: CollisionBox = { min: min.clone(), max: max.clone(), ...opts };
    this.boxes.push(box);
    return box;
  }

  addFromMesh(mesh: THREE.Mesh, opts?: Partial<CollisionBox>) {
    const geo = mesh.geometry;
    geo.computeBoundingBox();
    const bb = geo.boundingBox!;
    const min = bb.min.clone().applyMatrix4(mesh.matrixWorld);
    const max = bb.max.clone().applyMatrix4(mesh.matrixWorld);
    const realMin = new THREE.Vector3(
      Math.min(min.x, max.x), Math.min(min.y, max.y), Math.min(min.z, max.z)
    );
    const realMax = new THREE.Vector3(
      Math.max(min.x, max.x), Math.max(min.y, max.y), Math.max(min.z, max.z)
    );
    return this.addBox(realMin, realMax, opts);
  }

  resolveCollision(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    halfHeight: number
  ): { grounded: boolean; hitWall: boolean; wallNormal: THREE.Vector3 | null; ceiling: boolean } {
    let grounded = false;
    let hitWall = false;
    let ceiling = false;
    let wallNormal: THREE.Vector3 | null = null;

    // Pass 1: resolve vertical (Y) contacts — ground and ceiling.
    // Done first so standing on a surface clears the overlap before the
    // horizontal pass, preventing the solver from pushing the player back
    // at platform edges where the Z overlap is momentarily thinner.
    for (const box of this.boxes) {
      const pMin_x = pos.x - radius, pMin_y = pos.y, pMin_z = pos.z - radius;
      const pMax_x = pos.x + radius, pMax_y = pos.y + halfHeight * 2, pMax_z = pos.z + radius;

      if (pMax_x <= box.min.x || pMin_x >= box.max.x ||
          pMax_y <= box.min.y || pMin_y >= box.max.y ||
          pMax_z <= box.min.z || pMin_z >= box.max.z) continue;

      const overlapFromAbove = pMax_y - box.min.y;
      const overlapFromBelow = box.max.y - pMin_y;

      if (overlapFromBelow <= 0 || overlapFromAbove <= 0) continue;

      if (overlapFromBelow < overlapFromAbove && overlapFromBelow < halfHeight) {
        pos.y = box.max.y;
        if (vel.y < 0) vel.y = 0;
        grounded = true;
      } else if (overlapFromAbove < overlapFromBelow && overlapFromAbove < halfHeight) {
        pos.y = box.min.y - halfHeight * 2;
        if (vel.y > 0) vel.y = 0;
        ceiling = true;
      }
    }

    // Pass 2: resolve horizontal (X / Z) contacts — walls.
    for (const box of this.boxes) {
      const pMin_x = pos.x - radius, pMin_y = pos.y, pMin_z = pos.z - radius;
      const pMax_x = pos.x + radius, pMax_y = pos.y + halfHeight * 2, pMax_z = pos.z + radius;

      if (pMax_x <= box.min.x || pMin_x >= box.max.x ||
          pMax_y <= box.min.y || pMin_y >= box.max.y ||
          pMax_z <= box.min.z || pMin_z >= box.max.z) continue;

      const overlapX1 = pMax_x - box.min.x;
      const overlapX2 = box.max.x - pMin_x;
      const overlapZ1 = pMax_z - box.min.z;
      const overlapZ2 = box.max.z - pMin_z;

      const minOverlapX = overlapX1 < overlapX2 ? -overlapX1 : overlapX2;
      const minOverlapZ = overlapZ1 < overlapZ2 ? -overlapZ1 : overlapZ2;

      const absX = Math.abs(minOverlapX);
      const absZ = Math.abs(minOverlapZ);

      if (absX <= absZ) {
        pos.x += minOverlapX;
        hitWall = true;
        wallNormal = new THREE.Vector3(Math.sign(minOverlapX), 0, 0);
        if (Math.sign(vel.x) !== Math.sign(minOverlapX)) vel.x = 0;
      } else {
        pos.z += minOverlapZ;
        hitWall = true;
        wallNormal = new THREE.Vector3(0, 0, Math.sign(minOverlapZ));
        if (Math.sign(vel.z) !== Math.sign(minOverlapZ)) vel.z = 0;
      }
    }

    return { grounded, hitWall, wallNormal, ceiling };
  }

  checkWallRun(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    halfHeight: number
  ): { canWallRun: boolean; wallNormal: THREE.Vector3; wallBox: CollisionBox } | null {
    const speed = Math.sqrt(vel.x * vel.x + vel.z * vel.z);
    if (speed < 4) return null;

    const probeRadius = radius + 0.4;
    const probeMin = new THREE.Vector3(pos.x - probeRadius, pos.y + 0.3, pos.z - probeRadius);
    const probeMax = new THREE.Vector3(pos.x + probeRadius, pos.y + halfHeight * 1.5, pos.z + probeRadius);

    for (const box of this.boxes) {
      if (!box.wallRunnable) continue;
      if (probeMax.x <= box.min.x || probeMin.x >= box.max.x ||
          probeMax.y <= box.min.y || probeMin.y >= box.max.y ||
          probeMax.z <= box.min.z || probeMin.z >= box.max.z) continue;

      const wallHeight = box.max.y - box.min.y;
      if (wallHeight < 2) continue;

      let nx = 0, nz = 0;
      const cx = (box.min.x + box.max.x) / 2;
      const cz = (box.min.z + box.max.z) / 2;
      const sx = box.max.x - box.min.x;
      const sz = box.max.z - box.min.z;

      if (sx < sz) {
        nx = pos.x < cx ? -1 : 1;
      } else {
        nz = pos.z < cz ? -1 : 1;
      }

      const wallNormal = new THREE.Vector3(nx, 0, nz);
      const velDir = new THREE.Vector3(vel.x, 0, vel.z).normalize();
      const dot = velDir.dot(wallNormal);
      if (dot > -0.3) {
        return { canWallRun: true, wallNormal, wallBox: box };
      }
    }
    return null;
  }

  checkVault(
    pos: THREE.Vector3,
    forward: THREE.Vector3,
    radius: number
  ): { canVault: boolean; vaultTarget: THREE.Vector3 } | null {
    const probeStart = pos.clone().add(forward.clone().multiplyScalar(radius + 0.3));
    const probeMin = new THREE.Vector3(probeStart.x - 0.2, pos.y, probeStart.z - 0.2);
    const probeMax = new THREE.Vector3(probeStart.x + 0.2, pos.y + 1.2, probeStart.z + 0.2);

    for (const box of this.boxes) {
      if (!box.vaultable) continue;
      if (probeMax.x <= box.min.x || probeMin.x >= box.max.x ||
          probeMax.y <= box.min.y || probeMin.y >= box.max.y ||
          probeMax.z <= box.min.z || probeMin.z >= box.max.z) continue;

      const obstacleHeight = box.max.y - pos.y;
      if (obstacleHeight > 1.2 || obstacleHeight < 0.2) continue;

      const target = pos.clone().add(forward.clone().multiplyScalar(1.5));
      target.y = box.max.y + 0.1;
      return { canVault: true, vaultTarget: target };
    }
    return null;
  }

  checkLedge(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    halfHeight: number
  ): { canMantle: boolean; ledgeY: number; ledgeNormal: THREE.Vector3 } | null {
    if (vel.y > 0) return null;

    const headY = pos.y + halfHeight * 2;
    const probeRadius = radius + 0.5;

    for (const box of this.boxes) {
      const edgeY = box.max.y;
      if (edgeY < headY - 0.8 || edgeY > headY + 0.5) continue;

      const closestX = Math.max(box.min.x, Math.min(pos.x, box.max.x));
      const closestZ = Math.max(box.min.z, Math.min(pos.z, box.max.z));
      const dx = pos.x - closestX;
      const dz = pos.z - closestZ;
      const dist = Math.sqrt(dx * dx + dz * dz);

      if (dist > probeRadius || dist < 0.1) continue;

      const normal = new THREE.Vector3(dx, 0, dz).normalize();
      return { canMantle: true, ledgeY: edgeY, ledgeNormal: normal };
    }
    return null;
  }

  isOnGround(pos: THREE.Vector3, radius: number): boolean {
    const checkMin = new THREE.Vector3(pos.x - radius, pos.y - 0.15, pos.z - radius);
    const checkMax = new THREE.Vector3(pos.x + radius, pos.y + 0.05, pos.z + radius);

    for (const box of this.boxes) {
      if (checkMax.x <= box.min.x || checkMin.x >= box.max.x ||
          checkMax.y <= box.min.y || checkMin.y >= box.max.y ||
          checkMax.z <= box.min.z || checkMin.z >= box.max.z) continue;

      if (Math.abs(pos.y - box.max.y) < 0.15) return true;
    }
    return false;
  }
}
