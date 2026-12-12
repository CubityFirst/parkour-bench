import * as THREE from "three";

export type SurfaceKind = "solid" | "wall" | "vault" | "finish" | "trigger";

export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  kind: SurfaceKind;
  // Optional tag for checkpoints / triggers
  tag?: string;
}

export interface MoveResult {
  grounded: boolean;
  hitWallNormal: THREE.Vector3 | null; // horizontal normal of a wall we pushed against
  hitCeiling: boolean;
}

/**
 * Simple but robust AABB collision world.
 * The player is modelled as an axis-aligned box: feet at `pos`, radius `r`,
 * height `h`. Movement is resolved one axis at a time with sub-stepping so
 * fast movement cannot tunnel through thin geometry.
 */
export class CollisionWorld {
  readonly solids: Collider[] = [];
  readonly triggers: Collider[] = [];
  // Vertical wall-run candidate surfaces, stored as line-ish planes via boxes.
  readonly walls: Collider[] = [];

  addBox(box: THREE.Box3, kind: SurfaceKind = "solid", tag?: string) {
    const c: Collider = { min: box.min.clone(), max: box.max.clone(), kind, tag };
    if (kind === "finish" || kind === "trigger") this.triggers.push(c);
    else {
      this.solids.push(c);
      if (kind === "wall" || kind === "vault" || kind === "solid") this.walls.push(c);
    }
  }

  /** Register a solid from center + size. */
  addSolid(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, kind: SurfaceKind = "solid", tag?: string) {
    const half = new THREE.Vector3(sx / 2, sy / 2, sz / 2);
    const center = new THREE.Vector3(cx, cy, cz);
    this.addBox(new THREE.Box3(center.clone().sub(half), center.clone().add(half)), kind, tag);
  }

  private overlaps(pMin: THREE.Vector3, pMax: THREE.Vector3, c: Collider): boolean {
    return (
      pMin.x < c.max.x && pMax.x > c.min.x &&
      pMin.y < c.max.y && pMax.y > c.min.y &&
      pMin.z < c.max.z && pMax.z > c.min.z
    );
  }

  /**
   * Resolve movement. `pos` is the feet position (mutated). `vel` mutated on hits.
   */
  move(pos: THREE.Vector3, vel: THREE.Vector3, r: number, h: number, dt: number): MoveResult {
    const result: MoveResult = { grounded: false, hitWallNormal: null, hitCeiling: false };

    const disp = new THREE.Vector3(vel.x * dt, vel.y * dt, vel.z * dt);
    const maxStep = r * 0.5 + 0.01;
    const steps = Math.max(1, Math.ceil(disp.length() / maxStep));
    const step = disp.multiplyScalar(1 / steps);

    for (let s = 0; s < steps; s++) {
      // X axis
      pos.x += step.x;
      this.resolveAxis(pos, vel, r, h, 0, result);
      // Z axis
      pos.z += step.z;
      this.resolveAxis(pos, vel, r, h, 2, result);
      // Y axis
      pos.y += step.y;
      this.resolveAxis(pos, vel, r, h, 1, result);
    }
    return result;
  }

  private tmpMin = new THREE.Vector3();
  private tmpMax = new THREE.Vector3();

  private resolveAxis(pos: THREE.Vector3, vel: THREE.Vector3, r: number, h: number, axis: number, result: MoveResult) {
    const pMin = this.tmpMin.set(pos.x - r, pos.y, pos.z - r);
    const pMax = this.tmpMax.set(pos.x + r, pos.y + h, pos.z + r);

    for (const c of this.solids) {
      if (!this.overlaps(pMin, pMax, c)) continue;

      if (axis === 1) {
        // moving down -> land on top; moving up -> bonk ceiling
        if (vel.y <= 0) {
          pos.y = c.max.y;
          vel.y = 0;
          result.grounded = true;
        } else {
          pos.y = c.min.y - h;
          vel.y = 0;
          result.hitCeiling = true;
        }
        pMin.y = pos.y; pMax.y = pos.y + h;
      } else if (axis === 0) {
        const pen = vel.x > 0 ? pMax.x - c.min.x : pMin.x - c.max.x;
        pos.x -= pen;
        if (vel.x !== 0) result.hitWallNormal = new THREE.Vector3(vel.x > 0 ? -1 : 1, 0, 0);
        vel.x = 0;
        pMin.x = pos.x - r; pMax.x = pos.x + r;
      } else {
        const pen = vel.z > 0 ? pMax.z - c.min.z : pMin.z - c.max.z;
        pos.z -= pen;
        if (vel.z !== 0) result.hitWallNormal = new THREE.Vector3(0, 0, vel.z > 0 ? -1 : 1);
        vel.z = 0;
        pMin.z = pos.z - r; pMax.z = pos.z + r;
      }
    }
  }

  /** Ground probe: highest solid top directly beneath feet within `reach`. */
  groundBelow(pos: THREE.Vector3, r: number, reach: number): number | null {
    let best: number | null = null;
    const minX = pos.x - r, maxX = pos.x + r, minZ = pos.z - r, maxZ = pos.z + r;
    for (const c of this.solids) {
      if (maxX <= c.min.x || minX >= c.max.x || maxZ <= c.min.z || minZ >= c.max.z) continue;
      if (c.max.y <= pos.y + 0.05 && c.max.y >= pos.y - reach) {
        if (best === null || c.max.y > best) best = c.max.y;
      }
    }
    return best;
  }

  /** Would the player (box) collide at a hypothetical position? Used for headroom / mantle checks. */
  collidesAt(pos: THREE.Vector3, r: number, h: number): boolean {
    const pMin = new THREE.Vector3(pos.x - r, pos.y, pos.z - r);
    const pMax = new THREE.Vector3(pos.x + r, pos.y + h, pos.z + r);
    for (const c of this.solids) if (this.overlaps(pMin, pMax, c)) return true;
    return false;
  }

  /**
   * Find a wall for wall-running. Checks a point to the side of the player.
   * Returns the outward normal (pointing away from wall toward player) if a
   * vertical wall surface is found on `side` (-1 left, +1 right) relative to
   * the look direction.
   */
  findWall(pos: THREE.Vector3, forward: THREE.Vector3, side: number, r: number, h: number): THREE.Vector3 | null {
    const rightDir = new THREE.Vector3(forward.z, 0, -forward.x).normalize().multiplyScalar(side);
    const probe = pos.clone().add(rightDir.clone().multiplyScalar(r + 0.35));
    probe.y += h * 0.5;
    const half = 0.1;
    const pMin = new THREE.Vector3(probe.x - half, probe.y - 0.3, probe.z - half);
    const pMax = new THREE.Vector3(probe.x + half, probe.y + 0.3, probe.z + half);
    for (const c of this.walls) {
      // require a reasonably tall wall
      if (c.max.y - c.min.y < 1.2) continue;
      if (this.overlaps(pMin, pMax, c)) {
        return rightDir.clone().multiplyScalar(-1).normalize();
      }
    }
    return null;
  }

  triggerAt(pos: THREE.Vector3, r: number, h: number, kind: SurfaceKind): Collider | null {
    const pMin = new THREE.Vector3(pos.x - r, pos.y, pos.z - r);
    const pMax = new THREE.Vector3(pos.x + r, pos.y + h, pos.z + r);
    for (const c of this.triggers) {
      if (c.kind !== kind) continue;
      if (this.overlaps(pMin, pMax, c)) return c;
    }
    return null;
  }
}
