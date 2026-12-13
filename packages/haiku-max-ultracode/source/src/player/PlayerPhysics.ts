import type { Bounds, CollisionWorld } from '../world/CollisionWorld.js';

/** Player body dimensions in metres. The body is an axis-aligned box whose origin is the feet centre. */
export const BODY_HALF_WIDTH = 0.32;
export const STAND_HEIGHT = 1.8;
export const CROUCH_HEIGHT = 0.9;
/** Camera eye height as a fraction of the current body height. */
export const EYE_RATIO = 0.9;

/** Largest displacement applied per collision substep. Walls thicker than this cannot be tunnelled. */
const MAX_SUBSTEP = 0.08;
const GROUND_PROBE_DEPTH = 0.06;

export interface BodyState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  height: number;
}

export interface MoveReport {
  hitX: boolean;
  hitZ: boolean;
  hitFloor: boolean;
  hitCeiling: boolean;
}

export function createBody(x: number, y: number, z: number): BodyState {
  return { x, y, z, vx: 0, vy: 0, vz: 0, height: STAND_HEIGHT };
}

export function boundsOf(body: BodyState, height = body.height): Bounds {
  return {
    minX: body.x - BODY_HALF_WIDTH,
    minY: body.y,
    minZ: body.z - BODY_HALF_WIDTH,
    maxX: body.x + BODY_HALF_WIDTH,
    maxY: body.y + height,
    maxZ: body.z + BODY_HALF_WIDTH,
  };
}

/**
 * Moves the body by (dx, dy, dz) against the static world. Movement is split into substeps and
 * each axis is resolved separately, so the body slides along walls and stops on floors.
 */
export function moveBody(body: BodyState, world: CollisionWorld, dx: number, dy: number, dz: number): MoveReport {
  const report: MoveReport = { hitX: false, hitZ: false, hitFloor: false, hitCeiling: false };
  const largest = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  const steps = Math.max(1, Math.ceil(largest / MAX_SUBSTEP));
  const sx = dx / steps;
  const sy = dy / steps;
  const sz = dz / steps;
  for (let i = 0; i < steps; i++) {
    if (sx !== 0) {
      body.x += sx;
      if (resolveX(body, world, Math.sign(sx))) {
        report.hitX = true;
        body.vx = 0;
      }
    }
    if (sz !== 0) {
      body.z += sz;
      if (resolveZ(body, world, Math.sign(sz))) {
        report.hitZ = true;
        body.vz = 0;
      }
    }
    if (sy !== 0) {
      body.y += sy;
      if (resolveY(body, world, Math.sign(sy))) {
        if (sy < 0) report.hitFloor = true;
        else report.hitCeiling = true;
        body.vy = 0;
      }
    }
  }
  return report;
}

function resolveX(body: BodyState, world: CollisionWorld, dir: number): boolean {
  let hit = false;
  for (let iter = 0; iter < 4; iter++) {
    const b = boundsOf(body);
    const list = world.query(b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ);
    if (list.length === 0) break;
    hit = true;
    if (dir > 0) {
      let face = Infinity;
      for (const s of list) if (s.minX < face) face = s.minX;
      body.x = face - BODY_HALF_WIDTH;
    } else {
      let face = -Infinity;
      for (const s of list) if (s.maxX > face) face = s.maxX;
      body.x = face + BODY_HALF_WIDTH;
    }
  }
  return hit;
}

function resolveZ(body: BodyState, world: CollisionWorld, dir: number): boolean {
  let hit = false;
  for (let iter = 0; iter < 4; iter++) {
    const b = boundsOf(body);
    const list = world.query(b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ);
    if (list.length === 0) break;
    hit = true;
    if (dir > 0) {
      let face = Infinity;
      for (const s of list) if (s.minZ < face) face = s.minZ;
      body.z = face - BODY_HALF_WIDTH;
    } else {
      let face = -Infinity;
      for (const s of list) if (s.maxZ > face) face = s.maxZ;
      body.z = face + BODY_HALF_WIDTH;
    }
  }
  return hit;
}

function resolveY(body: BodyState, world: CollisionWorld, dir: number): boolean {
  let hit = false;
  for (let iter = 0; iter < 4; iter++) {
    const b = boundsOf(body);
    const list = world.query(b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ);
    if (list.length === 0) break;
    hit = true;
    if (dir > 0) {
      let face = Infinity;
      for (const s of list) if (s.minY < face) face = s.minY;
      body.y = face - body.height;
    } else {
      let face = -Infinity;
      for (const s of list) if (s.maxY > face) face = s.maxY;
      body.y = face;
    }
  }
  return hit;
}

/** True when a solid top sits directly under the feet (within a thin probe below them). */
export function isGrounded(body: BodyState, world: CollisionWorld): boolean {
  const e = BODY_HALF_WIDTH - 0.03;
  const list = world.query(body.x - e, body.y - GROUND_PROBE_DEPTH, body.z - e, body.x + e, body.y, body.z + e);
  for (const s of list) {
    if (s.maxY <= body.y + 1e-3) return true;
  }
  return false;
}

/** True when a body of the given height fits at its current position. */
export function hasHeadroom(body: BodyState, world: CollisionWorld, height: number): boolean {
  return !world.isBlocked(boundsOf(body, height));
}
