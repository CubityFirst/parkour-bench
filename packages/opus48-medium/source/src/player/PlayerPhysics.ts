import * as THREE from "three";
import { CFG } from "../config";
import { CollisionWorld, Collider } from "../world/CollisionWorld";

export interface MoveResult {
  grounded: boolean;
  ceiling: boolean;
  hitWallX: boolean;
  hitWallZ: boolean;
}

const _min = new THREE.Vector3();
const _max = new THREE.Vector3();

/**
 * Swept AABB-style movement with axis separation. The player is treated as a
 * box (feet position + height). Moving one axis at a time and resolving
 * penetration gives robust "collide and slide" behaviour: hitting a wall on
 * one axis still lets the other axes carry the player along it.
 */
export class PlayerPhysics {
  constructor(private world: CollisionWorld) {}

  private buildAABB(pos: THREE.Vector3, height: number, radius: number) {
    _min.set(pos.x - radius, pos.y, pos.z - radius);
    _max.set(pos.x + radius, pos.y + height, pos.z + radius);
  }

  /**
   * Integrate velocity against the world for a single fixed step.
   * Mutates `pos` and `vel`. Returns collision flags.
   */
  move(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    dt: number,
    height: number,
    radius: number
  ): MoveResult {
    const result: MoveResult = {
      grounded: false,
      ceiling: false,
      hitWallX: false,
      hitWallZ: false,
    };

    // Sub-step so fast movement never tunnels through thin geometry.
    const dist = Math.max(
      Math.abs(vel.x),
      Math.abs(vel.y),
      Math.abs(vel.z)
    ) * dt;
    const steps = Math.min(
      CFG.maxSubSteps,
      Math.max(1, Math.ceil(dist / (radius * 0.75)))
    );
    const sdt = dt / steps;

    for (let s = 0; s < steps; s++) {
      this.moveAxis(pos, vel, "y", vel.y * sdt, height, radius, result);
      this.moveAxis(pos, vel, "x", vel.x * sdt, height, radius, result);
      this.moveAxis(pos, vel, "z", vel.z * sdt, height, radius, result);
    }

    return result;
  }

  private moveAxis(
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    axis: "x" | "y" | "z",
    delta: number,
    height: number,
    radius: number,
    result: MoveResult
  ) {
    if (delta === 0) return;
    pos[axis] += delta;
    this.buildAABB(pos, height, radius);

    for (const c of this.world.colliders) {
      if (!this.overlap(c)) continue;

      if (delta > 0) {
        // Moving positive: push back to the collider's near face.
        pos[axis] -= _max[axis] - c.min[axis];
      } else {
        pos[axis] += c.max[axis] - _min[axis];
      }
      this.buildAABB(pos, height, radius);

      if (axis === "y") {
        if (delta < 0) result.grounded = true;
        else result.ceiling = true;
        vel.y = 0;
      } else if (axis === "x") {
        result.hitWallX = true;
        vel.x = 0;
      } else {
        result.hitWallZ = true;
        vel.z = 0;
      }
    }
  }

  private overlap(c: Collider): boolean {
    return (
      _min.x < c.max.x &&
      _max.x > c.min.x &&
      _min.y < c.max.y &&
      _max.y > c.min.y &&
      _min.z < c.max.z &&
      _max.z > c.min.z
    );
  }

  /**
   * Probe just below the feet to keep "grounded" stable when walking over
   * seams between platforms (where the resolved Y move alone might miss).
   */
  groundCheck(pos: THREE.Vector3, radius: number): boolean {
    _min.set(pos.x - radius, pos.y - 0.08, pos.z - radius);
    _max.set(pos.x + radius, pos.y + 0.02, pos.z + radius);
    for (const c of this.world.colliders) {
      if (this.overlap(c)) return true;
    }
    return false;
  }

  /** Is there headroom for the player to stand up at `pos`? */
  hasHeadroom(pos: THREE.Vector3, standHeight: number, radius: number): boolean {
    _min.set(pos.x - radius, pos.y + CFG.slideHeight, pos.z - radius);
    _max.set(pos.x + radius, pos.y + standHeight, pos.z + radius);
    for (const c of this.world.colliders) {
      if (this.overlap(c)) return false;
    }
    return true;
  }
}
