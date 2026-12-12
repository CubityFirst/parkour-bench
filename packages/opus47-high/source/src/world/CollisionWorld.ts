import * as THREE from 'three';

export type BoxSurface = 'walk' | 'wall' | 'vault' | 'finish' | 'checkpoint' | 'slide-under';

export interface CollisionBox {
  min: THREE.Vector3;
  max: THREE.Vector3;
  // Flags on how the player may interact with this box.
  walkable: boolean;    // top surface counts as ground
  solid: boolean;       // resolves player movement collision
  wallrun: boolean;     // vertical sides may be wall-run
  vaultable: boolean;   // short box the player may vault
  tag?: BoxSurface;     // for debug / special triggers
}

export interface Trigger {
  min: THREE.Vector3;
  max: THREE.Vector3;
  id: string;
  kind: 'checkpoint' | 'finish' | 'kill';
}

export class CollisionWorld {
  readonly boxes: CollisionBox[] = [];
  readonly triggers: Trigger[] = [];
  killY = -40;

  addBox(
    center: THREE.Vector3,
    size: THREE.Vector3,
    opts: Partial<Omit<CollisionBox, 'min' | 'max'>> = {}
  ): CollisionBox {
    const half = size.clone().multiplyScalar(0.5);
    const box: CollisionBox = {
      min: center.clone().sub(half),
      max: center.clone().add(half),
      walkable: opts.walkable ?? true,
      solid: opts.solid ?? true,
      wallrun: opts.wallrun ?? true,
      vaultable: opts.vaultable ?? false,
      tag: opts.tag
    };
    this.boxes.push(box);
    return box;
  }

  addTrigger(center: THREE.Vector3, size: THREE.Vector3, id: string, kind: Trigger['kind']) {
    const half = size.clone().multiplyScalar(0.5);
    this.triggers.push({
      min: center.clone().sub(half),
      max: center.clone().add(half),
      id,
      kind
    });
  }

  // Query: all solid boxes overlapping an AABB.
  overlaps(min: THREE.Vector3, max: THREE.Vector3, out: CollisionBox[] = []): CollisionBox[] {
    out.length = 0;
    for (const b of this.boxes) {
      if (!b.solid) continue;
      if (b.min.x > max.x || b.max.x < min.x) continue;
      if (b.min.y > max.y || b.max.y < min.y) continue;
      if (b.min.z > max.z || b.max.z < min.z) continue;
      out.push(b);
    }
    return out;
  }

  // Resolve movement of an AABB (player) along one axis against solid world boxes.
  // Returns the resolved delta and whether a collision stopped motion on that axis.
  resolveAxis(
    pos: THREE.Vector3,
    halfExt: THREE.Vector3,
    delta: number,
    axis: 'x' | 'y' | 'z'
  ): { delta: number; hit: boolean; hitBox: CollisionBox | null } {
    if (delta === 0) return { delta: 0, hit: false, hitBox: null };

    const probeMin = pos.clone().sub(halfExt);
    const probeMax = pos.clone().add(halfExt);
    if (axis === 'x') { if (delta > 0) probeMax.x += delta; else probeMin.x += delta; }
    if (axis === 'y') { if (delta > 0) probeMax.y += delta; else probeMin.y += delta; }
    if (axis === 'z') { if (delta > 0) probeMax.z += delta; else probeMin.z += delta; }

    let moved = delta;
    let hit = false;
    let hitBox: CollisionBox | null = null;

    for (const b of this.boxes) {
      if (!b.solid) continue;
      // Perpendicular overlap test (other two axes).
      if (axis !== 'x' && (probeMin.x >= b.max.x || probeMax.x <= b.min.x)) continue;
      if (axis !== 'y' && (probeMin.y >= b.max.y || probeMax.y <= b.min.y)) continue;
      if (axis !== 'z' && (probeMin.z >= b.max.z || probeMax.z <= b.min.z)) continue;

      if (axis === 'x') {
        if (delta > 0) {
          const allowed = b.min.x - (pos.x + halfExt.x);
          if (allowed >= 0 && allowed < moved) { moved = allowed; hit = true; hitBox = b; }
        } else {
          const allowed = b.max.x - (pos.x - halfExt.x);
          if (allowed <= 0 && allowed > moved) { moved = allowed; hit = true; hitBox = b; }
        }
      } else if (axis === 'y') {
        if (delta > 0) {
          const allowed = b.min.y - (pos.y + halfExt.y);
          if (allowed >= 0 && allowed < moved) { moved = allowed; hit = true; hitBox = b; }
        } else {
          const allowed = b.max.y - (pos.y - halfExt.y);
          if (allowed <= 0 && allowed > moved) { moved = allowed; hit = true; hitBox = b; }
        }
      } else {
        if (delta > 0) {
          const allowed = b.min.z - (pos.z + halfExt.z);
          if (allowed >= 0 && allowed < moved) { moved = allowed; hit = true; hitBox = b; }
        } else {
          const allowed = b.max.z - (pos.z - halfExt.z);
          if (allowed <= 0 && allowed > moved) { moved = allowed; hit = true; hitBox = b; }
        }
      }
    }
    return { delta: moved, hit, hitBox };
  }

  // Is there a walkable surface right below the given AABB bottom?
  groundSupport(pos: THREE.Vector3, halfExt: THREE.Vector3, tolerance = 0.05): CollisionBox | null {
    const footY = pos.y - halfExt.y;
    const minX = pos.x - halfExt.x;
    const maxX = pos.x + halfExt.x;
    const minZ = pos.z - halfExt.z;
    const maxZ = pos.z + halfExt.z;
    let best: CollisionBox | null = null;
    let bestTop = -Infinity;
    for (const b of this.boxes) {
      if (!b.walkable) continue;
      if (b.max.x <= minX || b.min.x >= maxX) continue;
      if (b.max.z <= minZ || b.min.z >= maxZ) continue;
      if (b.max.y > footY + tolerance) continue; // only surfaces at or below feet
      if (b.max.y < footY - tolerance) continue; // and within tolerance
      if (b.max.y > bestTop) { bestTop = b.max.y; best = b; }
    }
    return best;
  }

  // Does the given box overlap any solid world box?
  anyOverlap(pos: THREE.Vector3, halfExt: THREE.Vector3): boolean {
    const min = pos.clone().sub(halfExt);
    const max = pos.clone().add(halfExt);
    for (const b of this.boxes) {
      if (!b.solid) continue;
      if (b.min.x >= max.x || b.max.x <= min.x) continue;
      if (b.min.y >= max.y || b.max.y <= min.y) continue;
      if (b.min.z >= max.z || b.max.z <= min.z) continue;
      return true;
    }
    return false;
  }

  // Closest wall-runnable wall near the player (within radius) on either side.
  // Returns normal pointing from wall toward player.
  wallCheck(
    pos: THREE.Vector3,
    halfExt: THREE.Vector3,
    radius: number
  ): { box: CollisionBox; normal: THREE.Vector3; side: 'left' | 'right'; distance: number } | null {
    const probeMin = new THREE.Vector3(pos.x - halfExt.x - radius, pos.y - halfExt.y + 0.3, pos.z - halfExt.z - radius);
    const probeMax = new THREE.Vector3(pos.x + halfExt.x + radius, pos.y + halfExt.y - 0.3, pos.z + halfExt.z + radius);
    let best: { box: CollisionBox; normal: THREE.Vector3; side: 'left' | 'right'; distance: number } | null = null;
    for (const b of this.boxes) {
      if (!b.wallrun || !b.solid) continue;
      if (b.min.x > probeMax.x || b.max.x < probeMin.x) continue;
      if (b.min.z > probeMax.z || b.max.z < probeMin.z) continue;
      if (b.min.y > probeMax.y || b.max.y < probeMin.y) continue;
      // Pick the axis of closest face (horizontal only).
      const dxLeft = pos.x - b.max.x;   // wall to the west
      const dxRight = b.min.x - pos.x;  // wall to the east
      const dzBack = pos.z - b.max.z;   // wall to the north
      const dzFront = b.min.z - pos.z;  // wall to the south
      const candidates: { d: number; normal: THREE.Vector3 }[] = [];
      if (dxLeft >= 0 && dxLeft <= radius + halfExt.x) candidates.push({ d: dxLeft, normal: new THREE.Vector3(1, 0, 0) });
      if (dxRight >= 0 && dxRight <= radius + halfExt.x) candidates.push({ d: dxRight, normal: new THREE.Vector3(-1, 0, 0) });
      if (dzBack >= 0 && dzBack <= radius + halfExt.z) candidates.push({ d: dzBack, normal: new THREE.Vector3(0, 0, 1) });
      if (dzFront >= 0 && dzFront <= radius + halfExt.z) candidates.push({ d: dzFront, normal: new THREE.Vector3(0, 0, -1) });
      for (const c of candidates) {
        if (!best || c.d < best.distance) {
          best = { box: b, normal: c.normal, side: 'left', distance: c.d };
        }
      }
    }
    return best;
  }

  triggerAt(pos: THREE.Vector3, halfExt: THREE.Vector3): Trigger | null {
    const min = pos.clone().sub(halfExt);
    const max = pos.clone().add(halfExt);
    for (const t of this.triggers) {
      if (t.min.x >= max.x || t.max.x <= min.x) continue;
      if (t.min.y >= max.y || t.max.y <= min.y) continue;
      if (t.min.z >= max.z || t.max.z <= min.z) continue;
      return t;
    }
    return null;
  }
}
