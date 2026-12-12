import * as THREE from 'three';

export interface Box {
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallRun?: boolean;
  vault?: boolean;
}

export class CollisionWorld {
  boxes: Box[] = [];

  addAABB(center: THREE.Vector3, size: THREE.Vector3, opts: { wallRun?: boolean; vault?: boolean } = {}) {
    const half = size.clone().multiplyScalar(0.5);
    this.boxes.push({
      min: center.clone().sub(half),
      max: center.clone().add(half),
      wallRun: opts.wallRun,
      vault: opts.vault
    });
  }

  // Resolve a capsule (vertical) of given radius/height against world AABBs.
  // Returns adjusted position, ground contact info, and horizontal normal if wall hit.
  resolve(pos: THREE.Vector3, radius: number, height: number): {
    pos: THREE.Vector3;
    grounded: boolean;
    groundY: number;
    hitWall: boolean;
    wallNormal: THREE.Vector3 | null;
    wallBox: Box | null;
    ceilingHit: boolean;
  } {
    const p = pos.clone();
    let grounded = false;
    let groundY = -Infinity;
    let hitWall = false;
    let wallNormal: THREE.Vector3 | null = null;
    let wallBox: Box | null = null;
    let ceilingHit = false;

    // Capsule modeled as vertical segment from (p.y) feet to (p.y + height) head,
    // with horizontal radius for side collisions.
    const feet = p.y;
    const head = p.y + height;

    // Horizontal collision pass: push out of any box whose vertical span overlaps capsule.
    for (let iter = 0; iter < 3; iter++) {
      for (const b of this.boxes) {
        if (b.max.y <= feet + 0.01) continue; // below feet
        if (b.min.y >= head - 0.01) continue; // above head

        // Horizontal overlap test with inflated box (by radius)
        const dx1 = (b.min.x - radius) - p.x;
        const dx2 = p.x - (b.max.x + radius);
        const dz1 = (b.min.z - radius) - p.z;
        const dz2 = p.z - (b.max.z + radius);

        if (dx1 > 0 || dx2 > 0 || dz1 > 0 || dz2 > 0) continue;

        // Compute penetration on each axis (closest exit)
        const penXpos = (b.max.x + radius) - p.x; // push +x
        const penXneg = p.x - (b.min.x - radius); // push -x
        const penZpos = (b.max.z + radius) - p.z;
        const penZneg = p.z - (b.min.z - radius);

        const pxMin = Math.min(penXpos, penXneg);
        const pzMin = Math.min(penZpos, penZneg);

        if (pxMin < pzMin) {
          if (penXpos < penXneg) p.x += penXpos; else p.x -= penXneg;
          wallNormal = new THREE.Vector3(penXpos < penXneg ? 1 : -1, 0, 0);
        } else {
          if (penZpos < penZneg) p.z += penZpos; else p.z -= penZneg;
          wallNormal = new THREE.Vector3(0, 0, penZpos < penZneg ? 1 : -1);
        }
        hitWall = true;
        wallBox = b;
      }
    }

    // Ground check (vertical)
    const probeFeet = p.y;
    for (const b of this.boxes) {
      // Horizontal overlap with the box
      if (p.x < b.min.x - radius * 0.5) continue;
      if (p.x > b.max.x + radius * 0.5) continue;
      if (p.z < b.min.z - radius * 0.5) continue;
      if (p.z > b.max.z + radius * 0.5) continue;

      // If box top is at or below our feet (within small tol), consider as ground
      if (b.max.y <= probeFeet + 0.05 && b.max.y > groundY) {
        groundY = b.max.y;
      }
    }
    if (groundY !== -Infinity && probeFeet - groundY < 0.08) {
      p.y = groundY;
      grounded = true;
    }

    // Ceiling check: if head is inside a box above, push down
    for (const b of this.boxes) {
      if (p.x < b.min.x - radius * 0.5) continue;
      if (p.x > b.max.x + radius * 0.5) continue;
      if (p.z < b.min.z - radius * 0.5) continue;
      if (p.z > b.max.z + radius * 0.5) continue;
      const headTop = p.y + height;
      if (b.min.y < headTop && b.min.y > p.y + height * 0.5) {
        p.y = b.min.y - height;
        ceilingHit = true;
      }
    }

    return { pos: p, grounded, groundY: grounded ? groundY : p.y, hitWall, wallNormal, wallBox, ceilingHit };
  }

  // Find a wall-runnable box next to the player (left/right side).
  findWallRun(pos: THREE.Vector3, forward: THREE.Vector3, radius: number): {
    side: 'left' | 'right';
    normal: THREE.Vector3;
    box: Box;
  } | null {
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const checkDist = radius + 0.5;

    for (const b of this.boxes) {
      if (!b.wallRun) continue;
      if (b.max.y < pos.y + 0.5) continue;
      if (b.min.y > pos.y + 1.5) continue;

      const rightPoint = pos.clone().addScaledVector(right, checkDist);
      const leftPoint = pos.clone().addScaledVector(right, -checkDist);

      if (this.pointInBoxXZ(rightPoint, b)) {
        const n = right.clone().multiplyScalar(-1); // normal points away from wall
        return { side: 'right', normal: n, box: b };
      }
      if (this.pointInBoxXZ(leftPoint, b)) {
        const n = right.clone();
        return { side: 'left', normal: n, box: b };
      }
    }
    return null;
  }

  private pointInBoxXZ(p: THREE.Vector3, b: Box): boolean {
    return p.x >= b.min.x && p.x <= b.max.x && p.z >= b.min.z && p.z <= b.max.z;
  }

  // Find a vault-eligible box right in front of the player.
  findVault(pos: THREE.Vector3, forward: THREE.Vector3): Box | null {
    const probe = pos.clone().addScaledVector(forward, 0.9);
    for (const b of this.boxes) {
      if (!b.vault) continue;
      const topRel = b.max.y - pos.y;
      if (topRel < 0.3 || topRel > 1.3) continue;
      if (this.pointInBoxXZ(probe, b)) return b;
    }
    return null;
  }

  // Find a ledge just above the player (mantle target)
  findLedge(pos: THREE.Vector3, forward: THREE.Vector3, playerHeight: number): number | null {
    const probe = pos.clone().addScaledVector(forward, 0.7);
    let best: number | null = null;
    for (const b of this.boxes) {
      const topRel = b.max.y - pos.y;
      if (topRel < 0.5 || topRel > playerHeight + 0.3) continue;
      if (this.pointInBoxXZ(probe, b)) {
        if (best === null || b.max.y > best) best = b.max.y;
      }
    }
    return best;
  }
}
