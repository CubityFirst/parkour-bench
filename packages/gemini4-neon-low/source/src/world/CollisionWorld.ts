import * as THREE from 'three';

export interface ColliderBox {
  id: number;
  min: THREE.Vector3;
  max: THREE.Vector3;
  vaultable?: boolean;
  wallRunnable?: boolean;
  ledgeable?: boolean;
}

export interface WallRunHit {
  collider: ColliderBox;
  side: 'left' | 'right';
  normal: THREE.Vector3;
  distance: number;
}

export class CollisionWorld {
  public colliders: ColliderBox[] = [];
  private nextId = 1;

  public addBox(
    center: THREE.Vector3,
    size: THREE.Vector3,
    flags: { vaultable?: boolean; wallRunnable?: boolean; ledgeable?: boolean } = {}
  ): ColliderBox {
    const half = size.clone().multiplyScalar(0.5);
    const box: ColliderBox = {
      id: this.nextId++,
      min: center.clone().sub(half),
      max: center.clone().add(half),
      vaultable: flags.vaultable,
      wallRunnable: flags.wallRunnable,
      ledgeable: flags.ledgeable ?? true,
    };
    this.colliders.push(box);
    return box;
  }

  /**
   * Check if a player AABB (feet at pos.y, height h, half-width r) overlaps any collider.
   */
  public overlapsPlayer(pos: THREE.Vector3, radius: number, height: number, ignoreId?: number): boolean {
    const pMinX = pos.x - radius;
    const pMaxX = pos.x + radius;
    const pMinY = pos.y;
    const pMaxY = pos.y + height;
    const pMinZ = pos.z - radius;
    const pMaxZ = pos.z + radius;

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.id === ignoreId) continue;
      if (
        pMaxX > c.min.x &&
        pMinX < c.max.x &&
        pMaxY > c.min.y &&
        pMinY < c.max.y &&
        pMaxZ > c.min.z &&
        pMinZ < c.max.z
      ) {
        return true;
      }
    }
    return false;
  }

  /**
   * Detect a runnable wall to the left or right of the player.
   */
  public findRunnableWall(
    pos: THREE.Vector3,
    rightDir: THREE.Vector3,
    radius: number,
    height: number,
    reach: number,
    ignoreId: number | null
  ): WallRunHit | null {
    const midY = pos.y + height * 0.55;
    let best: WallRunHit | null = null;

    const sides: Array<{ side: 'left' | 'right'; dir: THREE.Vector3 }> = [
      { side: 'right', dir: rightDir },
      { side: 'left', dir: rightDir.clone().negate() },
    ];

    for (const s of sides) {
      const probeX = pos.x + s.dir.x * (radius + reach);
      const probeZ = pos.z + s.dir.z * (radius + reach);
      const minX = Math.min(pos.x, probeX) - 0.15;
      const maxX = Math.max(pos.x, probeX) + 0.15;
      const minZ = Math.min(pos.z, probeZ) - 0.15;
      const maxZ = Math.max(pos.z, probeZ) + 0.15;

      for (let i = 0; i < this.colliders.length; i++) {
        const c = this.colliders[i];
        if (!c.wallRunnable || c.id === ignoreId) continue;
        if (midY < c.min.y + 0.3 || midY > c.max.y - 0.2) continue;

        if (maxX >= c.min.x && minX <= c.max.x && maxZ >= c.min.z && minZ <= c.max.z) {
          // Determine outward normal from wall toward player
          const cx = Math.max(c.min.x, Math.min(pos.x, c.max.x));
          const cz = Math.max(c.min.z, Math.min(pos.z, c.max.z));
          const dx = pos.x - cx;
          const dz = pos.z - cz;
          const dist = Math.hypot(dx, dz);

          if (dist <= radius + reach + 0.05) {
            const normal = new THREE.Vector3();
            if (Math.abs(dx) >= Math.abs(dz)) {
              normal.set(dx >= 0 ? 1 : -1, 0, 0);
            } else {
              normal.set(0, 0, dz >= 0 ? 1 : -1);
            }

            if (!best || dist < best.distance) {
              best = { collider: c, side: s.side, normal, distance: dist };
            }
          }
        }
      }
    }

    return best;
  }

  /**
   * Find a vaultable obstacle directly in front of the player.
   */
  public findVaultTarget(
    pos: THREE.Vector3,
    forwardDir: THREE.Vector3,
    radius: number
  ): { collider: ColliderBox; targetPos: THREE.Vector3 } | null {
    const probeDist = 1.45;
    const probeX = pos.x + forwardDir.x * probeDist;
    const probeZ = pos.z + forwardDir.z * probeDist;
    const minX = Math.min(pos.x, probeX) - radius;
    const maxX = Math.max(pos.x, probeX) + radius;
    const minZ = Math.min(pos.z, probeZ) - radius;
    const maxZ = Math.max(pos.z, probeZ) + radius;

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (!c.vaultable) continue;

      const relTop = c.max.y - pos.y;
      if (relTop < 0.35 || relTop > 1.6) continue;

      if (maxX >= c.min.x && minX <= c.max.x && maxZ >= c.min.z && minZ <= c.max.z) {
        // Compute landing position just past the obstacle
        const obsDepthX = c.max.x - c.min.x;
        const obsDepthZ = c.max.z - c.min.z;
        const travel =
          Math.abs(forwardDir.x) * (obsDepthX + radius * 2.2) +
          Math.abs(forwardDir.z) * (obsDepthZ + radius * 2.2);
        const targetPos = new THREE.Vector3(
          pos.x + forwardDir.x * Math.max(1.8, travel),
          c.max.y + 0.05,
          pos.z + forwardDir.z * Math.max(1.8, travel)
        );
        return { collider: c, targetPos };
      }
    }
    return null;
  }

  /**
   * Find a reachable ledge just above the player's feet while airborne.
   */
  public findLedgeTarget(
    pos: THREE.Vector3,
    forwardDir: THREE.Vector3,
    radius: number,
    standingHeight: number
  ): THREE.Vector3 | null {
    const reach = radius + 0.65;
    const probeX = pos.x + forwardDir.x * reach;
    const probeZ = pos.z + forwardDir.z * reach;

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (!c.ledgeable) continue;

      // Player feet must be slightly below top of ledge
      const dy = c.max.y - pos.y;
      if (dy < 0.15 || dy > 1.45) continue;

      if (probeX >= c.min.x && probeX <= c.max.x && probeZ >= c.min.z && probeZ <= c.max.z) {
        // Candidate landing spot on top of the ledge
        const landPos = new THREE.Vector3(
          THREE.MathUtils.clamp(pos.x + forwardDir.x * (radius + 0.55), c.min.x + radius, c.max.x - radius),
          c.max.y + 0.02,
          THREE.MathUtils.clamp(pos.z + forwardDir.z * (radius + 0.55), c.min.z + radius, c.max.z - radius)
        );

        // Ensure headroom on top of ledge
        if (!this.overlapsPlayer(landPos, radius * 0.9, standingHeight, c.id)) {
          return landPos;
        }
      }
    }
    return null;
  }
}
