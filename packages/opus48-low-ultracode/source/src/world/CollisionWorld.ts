import * as THREE from 'three';

/**
 * Axis-aligned bounding box collider. The whole world is built from these.
 * `tag` carries gameplay semantics (wall-run surfaces, vault obstacles, etc.)
 * so the parkour system can query nearby geometry cheaply.
 */
export interface Collider {
  min: THREE.Vector3;
  max: THREE.Vector3;
  wallRun?: boolean; // a tall thin surface the player may wall-run on
  vault?: boolean; // a low obstacle that can be vaulted with E
  solid?: boolean; // participates in movement collision (default true)
}

export interface SweepResult {
  grounded: boolean;
  hitWall: boolean;
  ceiling: boolean;
}

const EPS = 1e-4;

/**
 * Player is modelled as an axis-aligned box: footprint radius `r`, height `h`,
 * origin at the feet. Collision is resolved axis-by-axis which is simple and
 * extremely robust for a boxy city — no tunnelling as long as sub-steps keep
 * displacement below collider size.
 */
export class CollisionWorld {
  colliders: Collider[] = [];

  add(c: Collider): Collider {
    if (c.solid === undefined) c.solid = true;
    this.colliders.push(c);
    return c;
  }

  addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    opts: Partial<Collider> = {}
  ): Collider {
    return this.add({
      min: new THREE.Vector3(cx - sx / 2, cy - sy / 2, cz - sz / 2),
      max: new THREE.Vector3(cx + sx / 2, cy + sy / 2, cz + sz / 2),
      ...opts,
    });
  }

  /**
   * Move an AABB player by `vel * dt` (already scaled) and resolve collisions.
   * Mutates `pos`. Returns contact flags. Velocity cancelling is done by caller.
   */
  moveAndCollide(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    r: number,
    h: number,
    dt: number
  ): SweepResult {
    const res: SweepResult = { grounded: false, hitWall: false, ceiling: false };

    // --- Y axis ---
    pos.y += vel.y * dt;
    for (const c of this.colliders) {
      if (!c.solid) continue;
      if (!this.overlaps(pos, r, h, c)) continue;
      if (vel.y <= 0) {
        // moving down -> land on top of collider
        pos.y = c.max.y + EPS;
        res.grounded = true;
        vel.y = 0;
      } else {
        // moving up -> bonk head
        pos.y = c.min.y - h - EPS;
        res.ceiling = true;
        vel.y = 0;
      }
    }

    // --- X axis ---
    pos.x += vel.x * dt;
    for (const c of this.colliders) {
      if (!c.solid) continue;
      if (!this.overlaps(pos, r, h, c)) continue;
      if (vel.x > 0) pos.x = c.min.x - r - EPS;
      else if (vel.x < 0) pos.x = c.max.x + r + EPS;
      vel.x = 0;
      res.hitWall = true;
    }

    // --- Z axis ---
    pos.z += vel.z * dt;
    for (const c of this.colliders) {
      if (!c.solid) continue;
      if (!this.overlaps(pos, r, h, c)) continue;
      if (vel.z > 0) pos.z = c.min.z - r - EPS;
      else if (vel.z < 0) pos.z = c.max.z + r + EPS;
      vel.z = 0;
      res.hitWall = true;
    }

    return res;
  }

  private overlaps(pos: THREE.Vector3, r: number, h: number, c: Collider): boolean {
    return (
      pos.x - r < c.max.x &&
      pos.x + r > c.min.x &&
      pos.y < c.max.y &&
      pos.y + h > c.min.y &&
      pos.z - r < c.max.z &&
      pos.z + r > c.min.z
    );
  }

  /** Is there solid ground within `dist` directly beneath the feet? */
  groundBelow(pos: THREE.Vector3, r: number, dist: number): boolean {
    for (const c of this.colliders) {
      if (!c.solid) continue;
      if (
        pos.x - r < c.max.x &&
        pos.x + r > c.min.x &&
        pos.z - r < c.max.z &&
        pos.z + r > c.min.z &&
        pos.y >= c.max.y - 0.05 &&
        pos.y - dist <= c.max.y
      ) {
        return true;
      }
    }
    return false;
  }

  /** Would a box of height `h` at `pos` collide with anything (headroom test)? */
  blocked(pos: THREE.Vector3, r: number, h: number): boolean {
    for (const c of this.colliders) {
      if (!c.solid) continue;
      if (this.overlaps(pos, r, h, c)) return true;
    }
    return false;
  }

  /**
   * Probe for a wall-runnable surface beside the player.
   * `dir` is the sideways probe direction (unit). Returns the collider + the
   * outward normal (pointing away from the wall toward the player) if found.
   */
  probeWall(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    eyeY: number,
    reach: number
  ): { collider: Collider; normal: THREE.Vector3 } | null {
    const px = pos.x + dir.x * reach;
    const pz = pos.z + dir.z * reach;
    const y = pos.y + eyeY;
    for (const c of this.colliders) {
      if (!c.solid || !c.wallRun) continue;
      if (y < c.min.y || y > c.max.y) continue;
      if (px < c.min.x || px > c.max.x || pz < c.min.z || pz > c.max.z) continue;
      // Determine outward normal: push back along the dominant probe axis.
      const normal = new THREE.Vector3(-dir.x, 0, -dir.z).normalize();
      return { collider: c, normal };
    }
    return null;
  }

  /** Find a vaultable obstacle in front of the player at `dir`. */
  probeVault(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    r: number,
    reach: number
  ): Collider | null {
    const px = pos.x + dir.x * reach;
    const pz = pos.z + dir.z * reach;
    for (const c of this.colliders) {
      if (!c.solid || !c.vault) continue;
      const topHeight = c.max.y - pos.y;
      if (topHeight < 0.3 || topHeight > 1.5) continue; // only waist-high
      if (
        px + r > c.min.x &&
        px - r < c.max.x &&
        pz + r > c.min.z &&
        pz - r < c.max.z
      ) {
        return c;
      }
    }
    return null;
  }

  /**
   * Ledge/mantle probe: when the player is just below the top of a nearby
   * ledge and pressing into it, return the Y to snap up to.
   */
  probeLedge(
    pos: THREE.Vector3,
    dir: THREE.Vector3,
    r: number,
    h: number,
    reach: number
  ): number | null {
    const px = pos.x + dir.x * reach;
    const pz = pos.z + dir.z * reach;
    for (const c of this.colliders) {
      if (!c.solid) continue;
      const top = c.max.y;
      const grab = top - pos.y;
      if (grab < 0.6 || grab > 1.9) continue; // reachable band
      if (px < c.min.x || px > c.max.x || pz < c.min.z || pz > c.max.z) continue;
      // Ensure there is room to stand on top.
      const standPos = new THREE.Vector3(px, top + EPS, pz);
      if (!this.blocked(standPos, r, h)) return top + EPS;
    }
    return null;
  }
}
