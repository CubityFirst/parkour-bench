import * as THREE from 'three';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  tag?: 'normal' | 'wallrun' | 'vault' | 'slide-ceiling' | 'ramp';
}

export interface PlayerAABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export class CollisionWorld {
  public readonly boxes: ColliderBox[] = [];

  public clear(): void {
    this.boxes.length = 0;
  }

  public addBox(
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    tag: ColliderBox['tag'] = 'normal'
  ): ColliderBox {
    const box: ColliderBox = {
      minX: cx - sx * 0.5,
      maxX: cx + sx * 0.5,
      minY: cy - sy * 0.5,
      maxY: cy + sy * 0.5,
      minZ: cz - sz * 0.5,
      maxZ: cz + sz * 0.5,
      tag,
    };
    this.boxes.push(box);
    return box;
  }

  public addFromBounds(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    tag: ColliderBox['tag'] = 'normal'
  ): ColliderBox {
    const box: ColliderBox = { minX, maxX, minY, maxY, minZ, maxZ, tag };
    this.boxes.push(box);
    return box;
  }

  public makePlayerAABB(pos: THREE.Vector3, radius: number, height: number): PlayerAABB {
    return {
      minX: pos.x - radius,
      maxX: pos.x + radius,
      minY: pos.y,
      maxY: pos.y + height,
      minZ: pos.z - radius,
      maxZ: pos.z + radius,
    };
  }

  public overlaps(a: PlayerAABB, b: ColliderBox): boolean {
    return (
      a.minX < b.maxX &&
      a.maxX > b.minX &&
      a.minY < b.maxY &&
      a.maxY > b.minY &&
      a.minZ < b.maxZ &&
      a.maxZ > b.minZ
    );
  }

  /**
   * Check whether the player has headroom to stand up from a slide.
   */
  public canStandUp(pos: THREE.Vector3, radius: number, standHeight: number): boolean {
    const aabb = this.makePlayerAABB(pos, radius * 0.9, standHeight);
    for (let i = 0; i < this.boxes.length; i++) {
      if (this.overlaps(aabb, this.boxes[i])) {
        return false;
      }
    }
    return true;
  }

  /**
   * Resolve horizontal X/Z movement and vertical Y movement independently
   * to prevent corner snagging and tunneling.
   */
  public moveAndCollide(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    radius: number,
    height: number,
    dt: number
  ): { grounded: boolean; hitWallX: boolean; hitWallZ: boolean; hitCeiling: boolean } {
    let grounded = false;
    let hitWallX = false;
    let hitWallZ = false;
    let hitCeiling = false;

    const maxStepDist = radius * 0.5;
    const totalMove = Math.max(Math.abs(vel.x * dt), Math.abs(vel.y * dt), Math.abs(vel.z * dt));
    const substeps = Math.max(1, Math.min(4, Math.ceil(totalMove / maxStepDist)));
    const sdt = dt / substeps;

    for (let s = 0; s < substeps; s++) {
      // X axis
      pos.x += vel.x * sdt;
      let aabb = this.makePlayerAABB(pos, radius, height);
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (!this.overlaps(aabb, b)) continue;
        // Small step-up allowance for ledges / lips
        if (b.maxY - pos.y <= 0.28 && vel.y <= 0.5 && b.tag !== 'slide-ceiling') {
          pos.y = b.maxY;
        } else if (vel.x > 0) {
          pos.x = b.minX - radius;
          vel.x = 0;
          hitWallX = true;
        } else if (vel.x < 0) {
          pos.x = b.maxX + radius;
          vel.x = 0;
          hitWallX = true;
        }
        aabb = this.makePlayerAABB(pos, radius, height);
      }

      // Z axis
      pos.z += vel.z * sdt;
      aabb = this.makePlayerAABB(pos, radius, height);
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (!this.overlaps(aabb, b)) continue;
        if (b.maxY - pos.y <= 0.28 && vel.y <= 0.5 && b.tag !== 'slide-ceiling') {
          pos.y = b.maxY;
        } else if (vel.z > 0) {
          pos.z = b.minZ - radius;
          vel.z = 0;
          hitWallZ = true;
        } else if (vel.z < 0) {
          pos.z = b.maxZ + radius;
          vel.z = 0;
          hitWallZ = true;
        }
        aabb = this.makePlayerAABB(pos, radius, height);
      }

      // Y axis
      pos.y += vel.y * sdt;
      aabb = this.makePlayerAABB(pos, radius, height);
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (!this.overlaps(aabb, b)) continue;
        if (vel.y <= 0) {
          pos.y = b.maxY;
          vel.y = 0;
          grounded = true;
        } else {
          pos.y = b.minY - height;
          vel.y = 0;
          hitCeiling = true;
        }
        aabb = this.makePlayerAABB(pos, radius, height);
      }
    }

    // Ground probe (prevents grounded flickering)
    if (!grounded && vel.y <= 0.1) {
      const probe: PlayerAABB = {
        minX: pos.x - radius * 0.85,
        maxX: pos.x + radius * 0.85,
        minY: pos.y - 0.08,
        maxY: pos.y + 0.02,
        minZ: pos.z - radius * 0.85,
        maxZ: pos.z + radius * 0.85,
      };
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (this.overlaps(probe, b) && b.maxY <= pos.y + 0.05) {
          grounded = true;
          break;
        }
      }
    }

    return { grounded, hitWallX, hitWallZ, hitCeiling };
  }
}
