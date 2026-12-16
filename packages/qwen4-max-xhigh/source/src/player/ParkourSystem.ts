import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { PHYS } from './PlayerPhysics';

export interface WallRunCandidate {
  normal: THREE.Vector3;
  tangent: THREE.Vector3;
  /** +1 when the wall is on the player's right, -1 on the left. */
  side: number;
}

export interface VaultPlan {
  from: THREE.Vector3;
  to: THREE.Vector3;
  /** Peak height of the procedural arc above the start feet position. */
  arc: number;
  duration: number;
  forward: THREE.Vector3;
  speed: number;
}

const UP = new THREE.Vector3(0, 1, 0);
const tmpOrigin = new THREE.Vector3();
const tmpDir = new THREE.Vector3();
const tmpVel = new THREE.Vector3();
const tmpTangent = new THREE.Vector3();
const tmpRight = new THREE.Vector3();

/**
 * Detection helpers for the parkour moves. Everything here is a pure query
 * against the collision world; the controller owns the resulting state.
 */
export class ParkourSystem {
  constructor(private world: CollisionWorld) {}

  /**
   * Find a runnable wall beside an airborne, fast-moving player.
   * The wall must be vertical, tall enough, and roughly parallel to velocity.
   */
  findWallRun(pos: THREE.Vector3, vel: THREE.Vector3, facing: THREE.Vector3): WallRunCandidate | null {
    tmpVel.set(vel.x, 0, vel.z);
    const speed = tmpVel.length();
    if (speed < PHYS.wallRunMinSpeed) return null;
    tmpVel.divideScalar(speed);
    // Player's right in a right-handed Y-up system: cross(forward, up).
    tmpRight.crossVectors(tmpVel, UP).normalize();

    for (const side of [1, -1]) {
      tmpDir.copy(tmpRight).multiplyScalar(side);
      tmpOrigin.copy(pos).addScaledVector(UP, 1.0);
      const hit = this.world.raycast(tmpOrigin, tmpDir, PHYS.wallRunProbe);
      if (!hit) continue;
      if (Math.abs(hit.normal.y) > 0.1) continue; // floors/ceilings are not runnable
      if (hit.box.maxY - hit.box.minY < 2.2) continue; // needs a real wall
      const into = tmpVel.dot(hit.normal);
      if (into > 0.3 || into < -0.8) continue; // moving away, or head-on into the wall
      tmpTangent.copy(tmpVel).addScaledVector(hit.normal, -into);
      if (tmpTangent.lengthSq() < 1e-6) continue;
      tmpTangent.normalize();
      if (tmpTangent.dot(facing) < 0.2) continue; // must be running forwards along it
      return { normal: hit.normal.clone(), tangent: tmpTangent.clone(), side };
    }
    return null;
  }

  /** Is there still a wall on the given side? (used to stay attached) */
  wallStillThere(pos: THREE.Vector3, normal: THREE.Vector3): boolean {
    tmpOrigin.copy(pos).addScaledVector(UP, 1.0);
    tmpDir.copy(normal).multiplyScalar(-1);
    const hit = this.world.raycast(tmpOrigin, tmpDir, PHYS.wallRunProbe + 0.25);
    return !!hit && Math.abs(hit.normal.y) < 0.1;
  }

  /**
   * Plan a vault over a small obstacle directly ahead.
   * Returns null when the obstacle is too tall, too deep, or blocked above.
   */
  planVault(pos: THREE.Vector3, facing: THREE.Vector3, speed: number): VaultPlan | null {
    tmpOrigin.copy(pos).addScaledVector(UP, 0.55);
    const hit = this.world.raycast(tmpOrigin, facing, PHYS.vaultReach);
    if (!hit) return null;
    const top = hit.box.maxY;
    const rise = top - pos.y;
    if (rise < PHYS.vaultMinHeight || rise > PHYS.vaultMaxHeight) return null;
    if (Math.abs(hit.normal.y) > 0.1) return null;

    // Depth of the obstacle along the travel direction.
    const depth = depthAlong(hit.box, facing);
    if (depth > PHYS.vaultMaxDepth) return null;

    // Where do we land: on top of a deep obstacle, or on the floor beyond it?
    const beyondX = hit.point.x + facing.x * (depth + 0.75);
    const beyondZ = hit.point.z + facing.z * (depth + 0.75);
    const floorBeyond = this.world.groundTopAt(beyondX, beyondZ, top + 0.05, 0.3);
    const landOnTop = depth >= 0.8 && floorBeyond < top - 0.4;
    const toY = landOnTop ? top : Math.max(floorBeyond, pos.y - 0.6);
    const to = new THREE.Vector3(
      landOnTop ? hit.point.x + facing.x * depth * 0.5 : beyondX,
      toY,
      landOnTop ? hit.point.z + facing.z * depth * 0.5 : beyondZ,
    );

    // Headroom along the whole arc, and standing room at the destination.
    // The arc must lift the body clear of the obstacle top, not just reach
    // the destination height, otherwise the sweep clips the obstacle lip.
    const arcTop = Math.max(top, toY) + 0.35;
    const amp = arcTop - pos.y;
    const steps = 5;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = pos.x + (to.x - pos.x) * t;
      const z = pos.z + (to.z - pos.z) * t;
      const y = pos.y + (toY - pos.y) * t + Math.sin(Math.PI * t) * amp;
      if (this.world.overlaps(x - 0.3, y + 0.1, z - 0.3, x + 0.3, y + PHYS.standHeight, z + 0.3)) return null;
    }
    if (this.world.overlaps(to.x - 0.3, toY + 0.05, to.z - 0.3, to.x + 0.3, toY + PHYS.standHeight, to.z + 0.3))
      return null;

    return {
      from: pos.clone(),
      to,
      arc: amp,
      duration: PHYS.vaultTime,
      forward: facing.clone(),
      speed: Math.max(speed, 6.5),
    };
  }

  /**
   * Plan a ledge mantle: player is just below a rooftop edge with free space
   * above it. Works while falling (auto) or on demand.
   */
  planMantle(pos: THREE.Vector3, facing: THREE.Vector3, speed: number): VaultPlan | null {
    tmpOrigin.copy(pos).addScaledVector(UP, 1.45);
    const hit = this.world.raycast(tmpOrigin, facing, PHYS.mantleReach);
    if (!hit || Math.abs(hit.normal.y) > 0.1) return null;
    const top = hit.box.maxY;
    const reach = top - pos.y;
    if (reach < PHYS.mantleMinReach || reach > PHYS.mantleMaxReach) return null;

    const to = new THREE.Vector3(hit.point.x + facing.x * 0.6, top, hit.point.z + facing.z * 0.6);
    // The landing column must be free and actually supported.
    if (this.world.overlaps(to.x - 0.3, top + 0.05, to.z - 0.3, to.x + 0.3, top + PHYS.standHeight, to.z + 0.3))
      return null;
    if (this.world.groundTopAt(to.x, to.z, top + 0.05, 0.3) < top - 0.01) return null;
    // Headroom above the lip during the pull-up.
    if (
      this.world.overlaps(
        hit.point.x - 0.3,
        top + 0.05,
        hit.point.z - 0.3,
        hit.point.x + 0.3,
        top + PHYS.standHeight,
        hit.point.z + 0.3,
      )
    )
      return null;

    return {
      from: pos.clone(),
      to,
      arc: reach + 0.3,
      duration: PHYS.mantleTime,
      forward: facing.clone(),
      speed: Math.max(speed * 0.6, 3),
    };
  }

  /** Standing headroom at a feet position (used when exiting a slide). */
  canStand(pos: THREE.Vector3): boolean {
    return !this.world.overlaps(
      pos.x - PHYS.radius,
      pos.y + PHYS.slideHeight + 0.02,
      pos.z - PHYS.radius,
      pos.x + PHYS.radius,
      pos.y + PHYS.standHeight,
      pos.z + PHYS.radius,
    );
  }
}

function depthAlong(box: { minX: number; maxX: number; minZ: number; maxZ: number }, dir: THREE.Vector3): number {
  return Math.abs(dir.x) * (box.maxX - box.minX) + Math.abs(dir.z) * (box.maxZ - box.minZ);
}
