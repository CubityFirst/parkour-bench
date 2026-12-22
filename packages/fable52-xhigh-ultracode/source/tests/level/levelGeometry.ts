/**
 * Small box-geometry helpers for the level tests. Deliberately independent of
 * `CollisionWorld`: the tests check the blueprint itself, not the collision code.
 */
import { Euler, Vector3 } from 'three';
import { PLAYER } from '../../src/player/PlayerConfig';
import { ColliderFlags } from '../../src/world/types';
import type { AABB, LevelBlueprint, Part } from '../../src/world/types';
import type { RouteLeg, RoutePoint } from '../support/RouteGuide';

export interface Solid extends AABB {
  flags: number;
}

export const EPS = 1e-6;
export const BODY_RADIUS = PLAYER.radius;
export const STAND_HEIGHT = PLAYER.standHeight;
export const SLIDE_HEIGHT = PLAYER.slideHeight;
export const STEP_HEIGHT = PLAYER.stepHeight;

export function partBox(part: Part): AABB {
  return {
    minX: part.x - part.sx / 2,
    maxX: part.x + part.sx / 2,
    minY: part.y - part.sy / 2,
    maxY: part.y + part.sy / 2,
    minZ: part.z - part.sz / 2,
    maxZ: part.z + part.sz / 2,
  };
}

/** World-space bounds of a part including its rotation (cylinders are treated as their bounding box). */
export function rotatedPartBox(part: Part): AABB {
  if (!part.rotX && !part.rotY && !part.rotZ) return partBox(part);
  const euler = new Euler(part.rotX ?? 0, part.rotY ?? 0, part.rotZ ?? 0, 'YXZ');
  const box: AABB = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
  const corner = new Vector3();
  for (const sx of [-0.5, 0.5]) {
    for (const sy of [-0.5, 0.5]) {
      for (const sz of [-0.5, 0.5]) {
        corner.set(part.sx * sx, part.sy * sy, part.sz * sz).applyEuler(euler);
        box.minX = Math.min(box.minX, part.x + corner.x);
        box.maxX = Math.max(box.maxX, part.x + corner.x);
        box.minY = Math.min(box.minY, part.y + corner.y);
        box.maxY = Math.max(box.maxY, part.y + corner.y);
        box.minZ = Math.min(box.minZ, part.z + corner.z);
        box.maxZ = Math.max(box.maxZ, part.z + corner.z);
      }
    }
  }
  return box;
}

/** Every collision box of the level: colliding parts plus the collision-only boxes. */
export function collectSolids(level: LevelBlueprint): Solid[] {
  const solids: Solid[] = [];
  for (const part of level.parts) {
    if (part.collide) solids.push({ ...partBox(part), flags: part.flags ?? 0 });
  }
  for (const spec of level.colliders) {
    solids.push({ minX: spec.minX, minY: spec.minY, minZ: spec.minZ, maxX: spec.maxX, maxY: spec.maxY, maxZ: spec.maxZ, flags: spec.flags ?? 0 });
  }
  return solids;
}

/** True when the two boxes share volume (touching faces do not count). */
export function overlaps(a: AABB, b: AABB): boolean {
  return (
    a.minX < b.maxX - EPS &&
    a.maxX > b.minX + EPS &&
    a.minY < b.maxY - EPS &&
    a.maxY > b.minY + EPS &&
    a.minZ < b.maxZ - EPS &&
    a.maxZ > b.minZ + EPS
  );
}

export function containsPoint(box: AABB, x: number, y: number, z: number, slack = 0): boolean {
  return (
    x >= box.minX - slack && x <= box.maxX + slack && y >= box.minY - slack && y <= box.maxY + slack && z >= box.minZ - slack && z <= box.maxZ + slack
  );
}

/** The player's collision box with the feet at (x, y, z), lifted a hair so the floor itself is not hit. */
export function bodyBox(x: number, y: number, z: number, height: number = STAND_HEIGHT): AABB {
  return { minX: x - BODY_RADIUS, maxX: x + BODY_RADIUS, minY: y + 0.01, maxY: y + height, minZ: z - BODY_RADIUS, maxZ: z + BODY_RADIUS };
}

export function firstOverlap(solids: readonly Solid[], box: AABB): Solid | null {
  for (const solid of solids) if (overlaps(solid, box)) return solid;
  return null;
}

/**
 * Height of the surface the body stands on at (x, z): the highest collider top under the
 * body's footprint that is no higher than `maxY`. Null over a void.
 */
export function floorUnder(solids: readonly Solid[], x: number, z: number, maxY: number): number | null {
  let floor: number | null = null;
  for (const solid of solids) {
    if (solid.maxY > maxY + EPS) continue;
    if (x + BODY_RADIUS <= solid.minX + EPS || x - BODY_RADIUS >= solid.maxX - EPS) continue;
    if (z + BODY_RADIUS <= solid.minZ + EPS || z - BODY_RADIUS >= solid.maxZ - EPS) continue;
    if (floor === null || solid.maxY > floor) floor = solid.maxY;
  }
  return floor;
}

/** Height of the collider top exactly under the point (x, z) (not the whole footprint), at most `maxY`. */
export function floorAtPoint(solids: readonly Solid[], x: number, z: number, maxY: number): number | null {
  let floor: number | null = null;
  for (const solid of solids) {
    if (solid.maxY > maxY + EPS) continue;
    if (x < solid.minX - EPS || x > solid.maxX + EPS || z < solid.minZ - EPS || z > solid.maxZ + EPS) continue;
    if (floor === null || solid.maxY > floor) floor = solid.maxY;
  }
  return floor;
}

/** True when a standing player fits at (x, y, z) with the feet exactly on a collider top. */
export function canStandAt(solids: readonly Solid[], x: number, y: number, z: number, height: number = STAND_HEIGHT): boolean {
  const floor = floorAtPoint(solids, x, z, y + 1e-3);
  if (floor === null || Math.abs(floor - y) > 1e-3) return false;
  return firstOverlap(solids, bodyBox(x, y, z, height)) === null;
}

export function horizontalDistance(a: RoutePoint, b: RoutePoint): number {
  return Math.hypot(b[0] - a[0], b[2] - a[2]);
}

/** Unit direction of a leg on the ground plane. */
export function legDirection(leg: RouteLeg): { x: number; z: number } {
  const length = horizontalDistance(leg.from, leg.to);
  return { x: (leg.to[0] - leg.from[0]) / length, z: (leg.to[2] - leg.from[2]) / length };
}

/** Points along a leg every `step` metres (both ends included), with linearly interpolated height. */
export function sampleLeg(leg: RouteLeg, step = 0.2): RoutePoint[] {
  const length = horizontalDistance(leg.from, leg.to);
  const count = Math.max(1, Math.ceil(length / step));
  const points: RoutePoint[] = [];
  for (let i = 0; i <= count; i++) {
    const t = i / count;
    points.push([
      leg.from[0] + (leg.to[0] - leg.from[0]) * t,
      leg.from[1] + (leg.to[1] - leg.from[1]) * t,
      leg.from[2] + (leg.to[2] - leg.from[2]) * t,
    ]);
  }
  return points;
}

/** Sprint-jump reach in metres for a landing `rise` metres above (+) or below (-) the take-off. */
export function jumpReach(rise: number, speed: number = PLAYER.sprintSpeed): number {
  const discriminant = PLAYER.jumpSpeed * PLAYER.jumpSpeed - 2 * PLAYER.gravity * rise;
  if (discriminant < 0) return 0;
  return (speed * (PLAYER.jumpSpeed + Math.sqrt(discriminant))) / PLAYER.gravity;
}

export function isRunnable(solid: Solid): boolean {
  return (solid.flags & ColliderFlags.NoWallRun) === 0;
}
