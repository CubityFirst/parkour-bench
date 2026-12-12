import * as THREE from 'three';

export interface Box {
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallrun?: boolean;
  vault?: boolean;
}

export class CollisionWorld {
  boxes: Box[] = [];

  addBox(min: THREE.Vector3, max: THREE.Vector3, opts: { wallrun?: boolean; vault?: boolean } = {}) {
    this.boxes.push({ min: min.clone(), max: max.clone(), wallrun: opts.wallrun, vault: opts.vault });
  }

  addFromMesh(mesh: THREE.Mesh, opts: { wallrun?: boolean; vault?: boolean } = {}) {
    mesh.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(mesh);
    this.addBox(bb.min, bb.max, opts);
  }

  // Swept AABB against static boxes, axis separated, with step-up for small ledges.
  resolve(pos: THREE.Vector3, vel: THREE.Vector3, half: THREE.Vector3, dt: number): { onGround: boolean; hitWall: Box | null; hitWallNormal: THREE.Vector3 } {
    let onGround = false;
    let hitWall: Box | null = null;
    const normal = new THREE.Vector3();

    // X
    pos.x += vel.x * dt;
    for (const b of this.boxes) {
      if (this.overlaps(pos, half, b)) {
        if (vel.x > 0) { pos.x = b.min.x - half.x - 1e-4; normal.set(-1,0,0); }
        else if (vel.x < 0) { pos.x = b.max.x + half.x + 1e-4; normal.set(1,0,0); }
        hitWall = b;
        vel.x = 0;
      }
    }

    // Z
    pos.z += vel.z * dt;
    for (const b of this.boxes) {
      if (this.overlaps(pos, half, b)) {
        if (vel.z > 0) { pos.z = b.min.z - half.z - 1e-4; normal.set(0,0,-1); }
        else if (vel.z < 0) { pos.z = b.max.z + half.z + 1e-4; normal.set(0,0,1); }
        hitWall = b;
        vel.z = 0;
      }
    }

    // Y
    pos.y += vel.y * dt;
    for (const b of this.boxes) {
      if (this.overlaps(pos, half, b)) {
        if (vel.y > 0) { pos.y = b.min.y - half.y - 1e-4; }
        else if (vel.y <= 0) { pos.y = b.max.y + half.y + 1e-4; onGround = true; }
        vel.y = 0;
      }
    }

    return { onGround, hitWall, hitWallNormal: normal };
  }

  private overlaps(pos: THREE.Vector3, half: THREE.Vector3, b: Box): boolean {
    return (
      pos.x - half.x < b.max.x && pos.x + half.x > b.min.x &&
      pos.y - half.y < b.max.y && pos.y + half.y > b.min.y &&
      pos.z - half.z < b.max.z && pos.z + half.z > b.min.z
    );
  }

  // Ground probe: is there a surface within probeDist below pos?
  groundBelow(pos: THREE.Vector3, half: THREE.Vector3, probeDist: number): number | null {
    let best: number | null = null;
    const minY = pos.y - half.y - probeDist;
    const maxY = pos.y - half.y + 0.05;
    for (const b of this.boxes) {
      if (b.max.y < minY || b.max.y > maxY) continue;
      if (pos.x + half.x <= b.min.x || pos.x - half.x >= b.max.x) continue;
      if (pos.z + half.z <= b.min.z || pos.z - half.z >= b.max.z) continue;
      if (best === null || b.max.y > best) best = b.max.y;
    }
    return best;
  }

  // Find a nearby runnable wall within `reach` lateral of pos on left/right of a given forward dir.
  findWallRun(pos: THREE.Vector3, half: THREE.Vector3, forward: THREE.Vector3, reach: number):
    { box: Box; side: 1 | -1; normal: THREE.Vector3 } | null {
    const right = new THREE.Vector3(forward.z, 0, -forward.x).normalize();
    for (const side of [1, -1] as (1 | -1)[]) {
      const probe = pos.clone().addScaledVector(right, side * (half.x + reach));
      for (const b of this.boxes) {
        if (!b.wallrun) continue;
        if (probe.y < b.min.y + 0.5 || probe.y > b.max.y - 0.2) continue;
        if (probe.x < b.min.x || probe.x > b.max.x) continue;
        if (probe.z < b.min.z || probe.z > b.max.z) continue;
        // Normal points from wall toward player (approx): reverse of side*right
        const n = right.clone().multiplyScalar(-side);
        return { box: b, side, normal: n };
      }
    }
    return null;
  }

  // Detect a vault obstacle directly in front, between knee and chest height.
  findVault(pos: THREE.Vector3, half: THREE.Vector3, forward: THREE.Vector3): Box | null {
    const feetY = pos.y - half.y;
    for (const b of this.boxes) {
      if (!b.vault) continue;
      const top = b.max.y;
      if (top - feetY < 0.3 || top - feetY > 1.4) continue;
      // Is the box in front within reach?
      const centerXZ = new THREE.Vector3((b.min.x+b.max.x)/2, 0, (b.min.z+b.max.z)/2);
      const d = centerXZ.clone().sub(new THREE.Vector3(pos.x, 0, pos.z));
      const dist = d.length();
      if (dist > 1.6) continue;
      d.normalize();
      if (d.dot(new THREE.Vector3(forward.x,0,forward.z).normalize()) < 0.4) continue;
      return b;
    }
    return null;
  }

  // Ledge above head, in front: return top-Y if reachable, else null.
  findLedge(pos: THREE.Vector3, half: THREE.Vector3, forward: THREE.Vector3): number | null {
    const headY = pos.y + half.y;
    const probe = pos.clone().addScaledVector(forward, half.x + 0.4);
    for (const b of this.boxes) {
      const top = b.max.y;
      if (top < headY - 0.4 || top > headY + 1.0) continue;
      if (probe.x < b.min.x - 0.1 || probe.x > b.max.x + 0.1) continue;
      if (probe.z < b.min.z - 0.1 || probe.z > b.max.z + 0.1) continue;
      return top;
    }
    return null;
  }
}
