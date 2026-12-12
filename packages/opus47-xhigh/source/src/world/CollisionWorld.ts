import * as THREE from 'three';

export type SurfaceKind = 'floor' | 'wall' | 'obstacle' | 'vault' | 'wallrun';

export interface Box {
  min: THREE.Vector3;
  max: THREE.Vector3;
  kind: SurfaceKind;
  wallRunnable: boolean;
  vaultable: boolean;
  topY: number;
}

export interface SweepHit {
  box: Box;
  normal: THREE.Vector3;
  depth: number;
  axis: 'x' | 'y' | 'z';
}

// Axis-aligned collision world. The player is a vertical capsule that we
// approximate with a bounding box (radius × radius × height). Fast, robust,
// and matches the geometric nature of a city made of boxes.
export class CollisionWorld {
  readonly boxes: Box[] = [];
  readonly wallRunBoxes: Box[] = [];
  readonly vaultBoxes: Box[] = [];

  addBox(min: THREE.Vector3, max: THREE.Vector3, opts?: Partial<Omit<Box, 'min' | 'max' | 'topY'>>): Box {
    const box: Box = {
      min: min.clone(),
      max: max.clone(),
      kind: opts?.kind ?? 'obstacle',
      wallRunnable: opts?.wallRunnable ?? false,
      vaultable: opts?.vaultable ?? false,
      topY: max.y,
    };
    this.boxes.push(box);
    if (box.wallRunnable) this.wallRunBoxes.push(box);
    if (box.vaultable) this.vaultBoxes.push(box);
    return box;
  }

  addFromMesh(mesh: THREE.Mesh, opts?: Partial<Omit<Box, 'min' | 'max' | 'topY'>>): Box {
    const g = mesh.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const local = g.boundingBox!.clone();
    mesh.updateMatrixWorld(true);
    local.applyMatrix4(mesh.matrixWorld);
    return this.addBox(local.min, local.max, opts);
  }

  // Resolve player AABB against the world, pushing out on the smallest
  // penetrating axis. Runs iteratively to resolve stacks of contacts.
  // Mutates `position` and `velocity`.
  resolve(
    position: THREE.Vector3,
    halfExtents: THREE.Vector3,
    velocity: THREE.Vector3,
    out: { grounded: boolean; groundY: number; ceilingHit: boolean; wallHits: SweepHit[] }
  ): void {
    out.grounded = false;
    out.ceilingHit = false;
    out.wallHits.length = 0;

    const pMin = _vA;
    const pMax = _vB;

    for (let iter = 0; iter < 4; iter++) {
      let hit = false;
      pMin.set(position.x - halfExtents.x, position.y, position.z - halfExtents.z);
      pMax.set(position.x + halfExtents.x, position.y + halfExtents.y * 2, position.z + halfExtents.z);

      let best: { depth: number; axis: 'x' | 'y' | 'z'; sign: number; box: Box } | null = null;

      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (pMax.x <= b.min.x || pMin.x >= b.max.x) continue;
        if (pMax.y <= b.min.y || pMin.y >= b.max.y) continue;
        if (pMax.z <= b.min.z || pMin.z >= b.max.z) continue;

        const dx1 = b.max.x - pMin.x;
        const dx2 = pMax.x - b.min.x;
        const dy1 = b.max.y - pMin.y;
        const dy2 = pMax.y - b.min.y;
        const dz1 = b.max.z - pMin.z;
        const dz2 = pMax.z - b.min.z;

        const dx = dx1 < dx2 ? dx1 : -dx2;
        const dy = dy1 < dy2 ? dy1 : -dy2;
        const dz = dz1 < dz2 ? dz1 : -dz2;

        const adx = Math.abs(dx);
        const ady = Math.abs(dy);
        const adz = Math.abs(dz);

        let axis: 'x' | 'y' | 'z';
        let depth: number;
        let sign: number;

        if (ady <= adx && ady <= adz) {
          axis = 'y';
          depth = ady;
          sign = dy >= 0 ? 1 : -1;
        } else if (adx <= adz) {
          axis = 'x';
          depth = adx;
          sign = dx >= 0 ? 1 : -1;
        } else {
          axis = 'z';
          depth = adz;
          sign = dz >= 0 ? 1 : -1;
        }

        if (!best || depth > best.depth) {
          best = { depth, axis, sign, box: b };
        }
        hit = true;
      }

      if (!best) break;

      if (best.axis === 'y') {
        position.y += best.depth * best.sign;
        if (best.sign > 0) {
          out.grounded = true;
          out.groundY = Math.max(out.groundY, position.y);
          if (velocity.y < 0) velocity.y = 0;
        } else {
          out.ceilingHit = true;
          if (velocity.y > 0) velocity.y = 0;
        }
      } else if (best.axis === 'x') {
        position.x += best.depth * best.sign;
        velocity.x = 0;
        out.wallHits.push({
          box: best.box,
          normal: new THREE.Vector3(best.sign, 0, 0),
          depth: best.depth,
          axis: 'x',
        });
      } else {
        position.z += best.depth * best.sign;
        velocity.z = 0;
        out.wallHits.push({
          box: best.box,
          normal: new THREE.Vector3(0, 0, best.sign),
          depth: best.depth,
          axis: 'z',
        });
      }

      if (!hit) break;
    }
  }

  // Ray-ish downward check: is there a box top within `dist` units below
  // the given AABB footprint? Returns the highest matching topY or null.
  groundBelow(
    position: THREE.Vector3,
    halfExtents: THREE.Vector3,
    dist: number
  ): number | null {
    const minX = position.x - halfExtents.x;
    const maxX = position.x + halfExtents.x;
    const minZ = position.z - halfExtents.z;
    const maxZ = position.z + halfExtents.z;
    const footY = position.y;
    const limit = footY - dist;
    let best: number | null = null;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.max.x <= minX || b.min.x >= maxX) continue;
      if (b.max.z <= minZ || b.min.z >= maxZ) continue;
      const top = b.max.y;
      if (top > footY + 0.01) continue;
      if (top < limit) continue;
      if (best === null || top > best) best = top;
    }
    return best;
  }

  // Checks whether the capsule has headroom at the given position.
  hasHeadroom(position: THREE.Vector3, halfExtents: THREE.Vector3): boolean {
    const minX = position.x - halfExtents.x;
    const maxX = position.x + halfExtents.x;
    const minZ = position.z - halfExtents.z;
    const maxZ = position.z + halfExtents.z;
    const minY = position.y;
    const maxY = position.y + halfExtents.y * 2;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.max.x <= minX || b.min.x >= maxX) continue;
      if (b.max.y <= minY || b.min.y >= maxY) continue;
      if (b.max.z <= minZ || b.min.z >= maxZ) continue;
      return false;
    }
    return true;
  }

  // Finds a wall-runnable box the player is touching sideways.
  findWallNear(
    position: THREE.Vector3,
    halfExtents: THREE.Vector3,
    forward: THREE.Vector3,
    reach: number
  ): { box: Box; normal: THREE.Vector3; side: -1 | 1 } | null {
    const right = _vB.set(forward.z, 0, -forward.x).normalize();
    const checkOffsets: Array<{ off: THREE.Vector3; side: -1 | 1 }> = [
      { off: _vA.copy(right).multiplyScalar(reach), side: 1 },
      { off: _vA.copy(right).multiplyScalar(-reach), side: -1 },
    ];

    let bestDist = Infinity;
    let result: { box: Box; normal: THREE.Vector3; side: -1 | 1 } | null = null;

    for (const probe of checkOffsets) {
      const px = position.x + probe.off.x;
      const pz = position.z + probe.off.z;
      const minX = px - halfExtents.x;
      const maxX = px + halfExtents.x;
      const minZ = pz - halfExtents.z;
      const maxZ = pz + halfExtents.z;
      const minY = position.y + 0.3;
      const maxY = position.y + halfExtents.y * 2 - 0.1;

      for (let i = 0; i < this.wallRunBoxes.length; i++) {
        const b = this.wallRunBoxes[i];
        if (b.max.x <= minX || b.min.x >= maxX) continue;
        if (b.max.y <= minY || b.min.y >= maxY) continue;
        if (b.max.z <= minZ || b.min.z >= maxZ) continue;

        const dxTowards = Math.min(Math.abs(b.max.x - px), Math.abs(b.min.x - px));
        const dzTowards = Math.min(Math.abs(b.max.z - pz), Math.abs(b.min.z - pz));
        let normal = new THREE.Vector3();

        if (dxTowards < dzTowards) {
          normal.x = probe.side === 1 ? -Math.sign(right.x) : Math.sign(right.x);
        } else {
          normal.z = probe.side === 1 ? -Math.sign(right.z) : Math.sign(right.z);
        }
        normal.normalize();
        if (normal.lengthSq() < 0.01) continue;

        const d = Math.min(dxTowards, dzTowards);
        if (d < bestDist) {
          bestDist = d;
          result = { box: b, normal, side: probe.side };
        }
      }
    }
    return result;
  }

  // Detects a short obstacle immediately in front for vaulting / mantling.
  // Returns the top Y of the obstacle if the top is clear.
  findVaultTarget(
    position: THREE.Vector3,
    halfExtents: THREE.Vector3,
    forward: THREE.Vector3,
    reach: number,
    maxHeight: number
  ): { topY: number; box: Box } | null {
    const ahead = position.clone().addScaledVector(forward, reach);
    const minX = ahead.x - halfExtents.x * 0.9;
    const maxX = ahead.x + halfExtents.x * 0.9;
    const minZ = ahead.z - halfExtents.z * 0.9;
    const maxZ = ahead.z + halfExtents.z * 0.9;

    let best: { topY: number; box: Box } | null = null;
    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (b.max.x <= minX || b.min.x >= maxX) continue;
      if (b.max.z <= minZ || b.min.z >= maxZ) continue;
      const topY = b.max.y;
      const dH = topY - position.y;
      if (dH < 0.3 || dH > maxHeight) continue;
      // Top must be clear for player.
      const probe = _vA.set(ahead.x, topY + 0.02, ahead.z);
      if (!this.hasHeadroom(probe, halfExtents)) continue;
      if (!best || topY > best.topY) best = { topY, box: b };
    }
    return best;
  }
}

const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();
