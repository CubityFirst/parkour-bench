/**
 * Low level character physics: a vertical cylinder moved through a world of AABBs.
 *
 * `moveAndCollide` is the only place where the player's position is integrated during
 * normal movement, so every guarantee about collision lives here:
 *
 *  - The vertical move is resolved first using *swept* tests against box tops and
 *    bottoms. A floor is only "landed on" when the feet were above it at the start of
 *    the step, so thin platforms can never be skipped and walls are never mistaken for
 *    floors.
 *  - The horizontal move is resolved by pushing the cylinder out of the deepest
 *    penetration first and re-testing. Resolving the deepest contact first is what makes
 *    walls built from several flush boxes behave like one smooth surface (no snagging on
 *    internal seams), and the round footprint lets the player glance off box corners
 *    while keeping most of their speed.
 *  - Small ledges (<= stepHeight) are stepped onto instead of blocking, both on the
 *    ground and as a "toe catch" at the end of a jump that came up a few centimetres short.
 *
 * The step is always called with the fixed timestep, which together with the player's
 * 0.68 m footprint keeps the maximum travel per step far below anything that could tunnel.
 */
import { TUNING } from './Tuning.ts';
import { footprintDist2 } from '../world/CollisionWorld.ts';
import type { CollisionWorld, Solid } from '../world/CollisionWorld.ts';

export interface Body {
  /** Position of the centre of the cylinder's base (the feet). */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Current collider height (standing or crouched). */
  height: number;
  onGround: boolean;
  ground: Solid | null;
}

export interface MoveResult {
  /** True when this step took the body from the air onto a surface. */
  landed: boolean;
  /** Downward speed just before touching down. */
  impactSpeed: number;
  hitCeiling: boolean;
  hitWall: boolean;
  wallNx: number;
  wallNz: number;
  wallSolid: Solid | null;
  /** Horizontal speed that was removed by wall contacts this step. */
  wallImpact: number;
  /** Net vertical snap from step-up / step-down, used to smooth the camera. */
  stepDelta: number;
}

export interface MoveOptions {
  allowStep: boolean;
  snapToGround: boolean;
}

export function createBody(): Body {
  return { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, height: TUNING.heightStand, onGround: false, ground: null };
}

export function createMoveResult(): MoveResult {
  return {
    landed: false,
    impactSpeed: 0,
    hitCeiling: false,
    hitWall: false,
    wallNx: 0,
    wallNz: 0,
    wallSolid: null,
    wallImpact: 0,
    stepDelta: 0,
  };
}

const R = TUNING.radius;
/** Gap left between the cylinder and a wall after a push-out, so resting contact is not overlap. */
const SKIN = 0.001;
/** Vertical tolerance: tops within this of the feet count as "level" (floor seams). */
const Y_SKIN = 0.001;
/** Rising faster than this, the player is mid-jump and should not be snapped onto steps. */
const STEP_MAX_RISE_SPEED = 2.2;
const MAX_ITERATIONS = 6;

const candidates: Solid[] = [];

export function moveAndCollide(
  b: Body,
  world: CollisionWorld,
  dt: number,
  options: MoveOptions,
  out: MoveResult,
): MoveResult {
  out.landed = false;
  out.impactSpeed = 0;
  out.hitCeiling = false;
  out.hitWall = false;
  out.wallNx = 0;
  out.wallNz = 0;
  out.wallSolid = null;
  out.wallImpact = 0;
  out.stepDelta = 0;

  const wasGrounded = b.onGround;
  const h = b.height;

  // One broad-phase query covers everything this step can touch.
  const pad = R + 0.25 + Math.hypot(b.vx, b.vz) * dt;
  world.query(b.x - pad, b.z - pad, b.x + pad, b.z + pad, candidates);

  // ---------------------------------------------------------------- vertical move
  const prevY = b.y;
  let newY = prevY + b.vy * dt;
  const footR2 = (R - 1e-4) * (R - 1e-4);
  b.onGround = false;
  b.ground = null;

  if (b.vy <= 0) {
    // Moving down: land on the highest top that the feet sweep through.
    let land: Solid | null = null;
    for (let i = 0; i < candidates.length; i++) {
      const s = candidates[i];
      if (s.maxY > prevY + Y_SKIN || s.maxY <= newY) continue;
      if (footprintDist2(b.x, b.z, s) >= footR2) continue;
      if (!land || s.maxY > land.maxY) land = s;
    }
    if (land) {
      out.impactSpeed = -b.vy;
      newY = land.maxY;
      b.vy = 0;
      b.onGround = true;
      b.ground = land;
    }
  } else {
    // Moving up: stop under the lowest bottom that the head sweeps through.
    const prevHead = prevY + h;
    const newHead = newY + h;
    let ceiling = Infinity;
    for (let i = 0; i < candidates.length; i++) {
      const s = candidates[i];
      if (s.minY < prevHead - Y_SKIN || s.minY >= newHead) continue;
      if (footprintDist2(b.x, b.z, s) >= footR2) continue;
      if (s.minY < ceiling) ceiling = s.minY;
    }
    if (ceiling !== Infinity) {
      newY = ceiling - h;
      b.vy = 0;
      out.hitCeiling = true;
    }
  }
  b.y = newY;

  // -------------------------------------------------------------- horizontal move
  const startX = b.x;
  const startZ = b.z;
  let nx = b.x + b.vx * dt;
  let nz = b.z + b.vz * dt;
  let resolved = false;

  for (let iter = 0; iter < MAX_ITERATIONS; iter++) {
    const lo = b.y + Y_SKIN;
    const hi = b.y + h - Y_SKIN;
    let best: Solid | null = null;
    let bestDepth = 1e-7;
    let bux = 0;
    let buz = 0;

    for (let i = 0; i < candidates.length; i++) {
      const s = candidates[i];
      if (s.maxY <= lo || s.minY >= hi) continue;
      const cx = nx < s.minX ? s.minX : nx > s.maxX ? s.maxX : nx;
      const cz = nz < s.minZ ? s.minZ : nz > s.maxZ ? s.maxZ : nz;
      const dx = nx - cx;
      const dz = nz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;

      let depth: number;
      let ux: number;
      let uz: number;
      if (d2 > 1e-12) {
        const d = Math.sqrt(d2);
        depth = R - d;
        ux = dx / d;
        uz = dz / d;
      } else {
        // The centre is inside the footprint: leave through the nearest face.
        const toMinX = nx - s.minX;
        const toMaxX = s.maxX - nx;
        const toMinZ = nz - s.minZ;
        const toMaxZ = s.maxZ - nz;
        const m = Math.min(toMinX, toMaxX, toMinZ, toMaxZ);
        if (m === toMinX) {
          ux = -1;
          uz = 0;
        } else if (m === toMaxX) {
          ux = 1;
          uz = 0;
        } else if (m === toMinZ) {
          ux = 0;
          uz = -1;
        } else {
          ux = 0;
          uz = 1;
        }
        depth = m + R;
      }
      if (depth > bestDepth) {
        bestDepth = depth;
        best = s;
        bux = ux;
        buz = uz;
      }
    }

    if (!best) {
      resolved = true;
      break;
    }

    // Step up onto low ledges instead of being stopped by them.
    if (options.allowStep) {
      const rise = best.maxY - b.y;
      if (rise > 0 && rise <= TUNING.stepHeight && b.vy <= STEP_MAX_RISE_SPEED) {
        if (world.cylinderFree(nx, best.maxY, nz, R, h)) {
          if (!wasGrounded && !b.onGround) out.impactSpeed = Math.max(out.impactSpeed, -b.vy);
          out.stepDelta += rise;
          b.y = best.maxY;
          b.vy = 0;
          b.onGround = true;
          b.ground = best;
          continue;
        }
      }
    }

    nx += bux * (bestDepth + SKIN);
    nz += buz * (bestDepth + SKIN);
    const vn = b.vx * bux + b.vz * buz;
    if (vn < 0) {
      b.vx -= vn * bux;
      b.vz -= vn * buz;
      out.wallImpact = Math.max(out.wallImpact, -vn);
    }
    if (!out.hitWall || -vn >= out.wallImpact) {
      out.wallNx = bux;
      out.wallNz = buz;
      out.wallSolid = best;
    }
    out.hitWall = true;
  }

  if (!resolved) {
    // Wedged between solids: refuse the move rather than accept a penetrating position.
    nx = startX;
    nz = startZ;
    b.vx = 0;
    b.vz = 0;
  }
  b.x = nx;
  b.z = nz;

  // --------------------------------------------------------------- ground snapping
  // Keeps the player glued to the floor when running down a small step.
  if (options.snapToGround && wasGrounded && !b.onGround && b.vy <= 0) {
    const g = world.groundBelow(b.x, b.z, R - 1e-4, b.y, TUNING.stepHeight);
    if (g) {
      out.stepDelta -= b.y - g.maxY;
      b.y = g.maxY;
      b.vy = 0;
      b.onGround = true;
      b.ground = g;
    }
  }

  out.landed = !wasGrounded && b.onGround;
  return out;
}
