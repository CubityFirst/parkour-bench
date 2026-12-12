import * as THREE from 'three';

export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallRunnable: boolean;
  vaultable: boolean;
}

export interface WallHit {
  normal: THREE.Vector3;
  distance: number;
  wallDir: THREE.Vector3;
  side: 'left' | 'right';
}

export interface VaultTarget {
  topY: number;
  center: THREE.Vector3;
  depth: number;
}

export interface LedgeTarget {
  topY: number;
  pushDir: THREE.Vector3;
}

export class CollisionWorld {
  private boxes: CollisionBox[] = [];

  addBox(
    minX: number, minY: number, minZ: number,
    maxX: number, maxY: number, maxZ: number,
    opts?: { wallRunnable?: boolean; vaultable?: boolean }
  ): void {
    this.boxes.push({
      min: new THREE.Vector3(minX, minY, minZ),
      max: new THREE.Vector3(maxX, maxY, maxZ),
      wallRunnable: opts?.wallRunnable ?? false,
      vaultable: opts?.vaultable ?? false,
    });
  }

  moveAndResolve(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    dt: number,
    radius: number,
    height: number
  ): { grounded: boolean; hitCeiling: boolean } {
    let grounded = false;
    let hitCeiling = false;

    pos.y += vel.y * dt;
    const yResult = this.resolveAxis(pos, vel, radius, height, 'y');
    if (yResult === 'floor') grounded = true;
    if (yResult === 'ceiling') hitCeiling = true;

    pos.x += vel.x * dt;
    this.resolveAxis(pos, vel, radius, height, 'x');

    pos.z += vel.z * dt;
    this.resolveAxis(pos, vel, radius, height, 'z');

    return { grounded, hitCeiling };
  }

  private resolveAxis(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    height: number,
    axis: 'x' | 'y' | 'z'
  ): 'floor' | 'ceiling' | null {
    const pMin = new THREE.Vector3(pos.x - radius, pos.y, pos.z - radius);
    const pMax = new THREE.Vector3(pos.x + radius, pos.y + height, pos.z + radius);
    let result: 'floor' | 'ceiling' | null = null;

    for (const box of this.boxes) {
      if (pMin.x >= box.max.x || pMax.x <= box.min.x ||
          pMin.y >= box.max.y || pMax.y <= box.min.y ||
          pMin.z >= box.max.z || pMax.z <= box.min.z) {
        continue;
      }

      if (axis === 'x') {
        if (vel.x > 0) pos.x = box.min.x - radius - 0.001;
        else if (vel.x < 0) pos.x = box.max.x + radius + 0.001;
        else {
          const dLeft = Math.abs(pos.x - (box.min.x - radius));
          const dRight = Math.abs(pos.x - (box.max.x + radius));
          pos.x = dLeft < dRight ? box.min.x - radius - 0.001 : box.max.x + radius + 0.001;
        }
        vel.x = 0;
      } else if (axis === 'z') {
        if (vel.z > 0) pos.z = box.min.z - radius - 0.001;
        else if (vel.z < 0) pos.z = box.max.z + radius + 0.001;
        else {
          const dFront = Math.abs(pos.z - (box.min.z - radius));
          const dBack = Math.abs(pos.z - (box.max.z + radius));
          pos.z = dFront < dBack ? box.min.z - radius - 0.001 : box.max.z + radius + 0.001;
        }
        vel.z = 0;
      } else {
        if (vel.y <= 0) {
          pos.y = box.max.y + 0.001;
          vel.y = 0;
          result = 'floor';
        } else {
          pos.y = box.min.y - height - 0.001;
          vel.y = 0;
          result = 'ceiling';
        }
      }

      pMin.set(pos.x - radius, pos.y, pos.z - radius);
      pMax.set(pos.x + radius, pos.y + height, pos.z + radius);
    }

    return result;
  }

  findWall(
    pos: THREE.Vector3,
    forward: THREE.Vector3,
    right: THREE.Vector3,
    maxDist: number,
    playerHeight: number
  ): WallHit | null {
    let best: WallHit | null = null;

    for (const box of this.boxes) {
      if (!box.wallRunnable) continue;
      if (pos.y + playerHeight < box.min.y || pos.y > box.max.y) continue;

      const faces: Array<{ val: number; axis: 'x' | 'z'; sign: number; rangeAxis: 'z' | 'x'; rangeMin: number; rangeMax: number }> = [
        { val: box.min.x, axis: 'x', sign: -1, rangeAxis: 'z', rangeMin: box.min.z, rangeMax: box.max.z },
        { val: box.max.x, axis: 'x', sign: 1, rangeAxis: 'z', rangeMin: box.min.z, rangeMax: box.max.z },
        { val: box.min.z, axis: 'z', sign: -1, rangeAxis: 'x', rangeMin: box.min.x, rangeMax: box.max.x },
        { val: box.max.z, axis: 'z', sign: 1, rangeAxis: 'x', rangeMin: box.min.x, rangeMax: box.max.x },
      ];

      for (const face of faces) {
        const posOnAxis = face.axis === 'x' ? pos.x : pos.z;
        const posOnRange = face.rangeAxis === 'x' ? pos.x : pos.z;
        const dist = Math.abs(posOnAxis - face.val);

        if (dist > maxDist) continue;
        if (posOnRange < face.rangeMin - 0.5 || posOnRange > face.rangeMax + 0.5) continue;

        const normal = new THREE.Vector3();
        if (face.axis === 'x') normal.x = face.sign;
        else normal.z = face.sign;

        const dotFwd = Math.abs(normal.dot(forward));
        if (dotFwd > 0.6) continue;

        const dotRight = normal.dot(right);
        const side: 'left' | 'right' = dotRight > 0 ? 'right' : 'left';

        const wallDir = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), normal).normalize();
        if (wallDir.dot(forward) < 0) wallDir.negate();

        if (!best || dist < best.distance) {
          best = { normal, distance: dist, wallDir, side };
        }
      }
    }

    return best;
  }

  findVaultTarget(pos: THREE.Vector3, forward: THREE.Vector3, radius: number): VaultTarget | null {
    let best: VaultTarget | null = null;
    let bestDist = Infinity;

    for (const box of this.boxes) {
      if (!box.vaultable) continue;

      const height = box.max.y - pos.y;
      if (height < 0.2 || height > 1.3) continue;

      const cx = (box.min.x + box.max.x) / 2;
      const cz = (box.min.z + box.max.z) / 2;
      const toBox = new THREE.Vector3(cx - pos.x, 0, cz - pos.z);
      const dist = toBox.length();
      if (dist > 2.5) continue;

      toBox.normalize();
      if (toBox.dot(forward) < 0.4) continue;

      const depthX = box.max.x - box.min.x;
      const depthZ = box.max.z - box.min.z;
      const fwdDepth = Math.abs(forward.x) * depthX + Math.abs(forward.z) * depthZ;
      if (fwdDepth > 3) continue;

      if (dist < bestDist) {
        bestDist = dist;
        best = { topY: box.max.y, center: new THREE.Vector3(cx, box.max.y, cz), depth: fwdDepth };
      }
    }

    return best;
  }

  findLedge(pos: THREE.Vector3, forward: THREE.Vector3, velY: number, playerHeight: number): LedgeTarget | null {
    if (velY > 0) return null;

    for (const box of this.boxes) {
      const topY = box.max.y;
      if (topY < pos.y + playerHeight * 0.3 || topY > pos.y + playerHeight + 0.4) continue;

      const closest = new THREE.Vector3(
        THREE.MathUtils.clamp(pos.x, box.min.x, box.max.x),
        topY,
        THREE.MathUtils.clamp(pos.z, box.min.z, box.max.z)
      );
      const toClosest = new THREE.Vector3(closest.x - pos.x, 0, closest.z - pos.z);
      const dist = toClosest.length();
      if (dist > 1.0 || dist < 0.05) continue;

      toClosest.normalize();
      if (toClosest.dot(forward) < 0.2) continue;

      return { topY, pushDir: toClosest };
    }

    return null;
  }

  hasHeadroom(pos: THREE.Vector3, radius: number, height: number): boolean {
    const pMin = new THREE.Vector3(pos.x - radius, pos.y, pos.z - radius);
    const pMax = new THREE.Vector3(pos.x + radius, pos.y + height, pos.z + radius);

    for (const box of this.boxes) {
      if (pMin.x >= box.max.x || pMax.x <= box.min.x ||
          pMin.y >= box.max.y || pMax.y <= box.min.y ||
          pMin.z >= box.max.z || pMax.z <= box.min.z) {
        continue;
      }
      return false;
    }
    return true;
  }

  isPositionInKillZone(pos: THREE.Vector3, levelFloorY: number): boolean {
    return pos.y < levelFloorY;
  }
}
