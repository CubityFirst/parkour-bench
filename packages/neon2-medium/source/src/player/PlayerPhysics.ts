import * as THREE from 'three';
import type { BoxCollider, CollisionWorld } from '../world/CollisionWorld';

export const PHYSICS = {
  FIXED_DT: 1 / 120,
  RADIUS: 0.38,
  STAND_HEIGHT: 1.8,
  SLIDE_HEIGHT: 0.85,
  WALK_SPEED: 6.4,
  SPRINT_SPEED: 10.9,
  GROUND_ACCEL: 58.0,
  GROUND_DECEL: 46.0,
  AIR_ACCEL: 17.5,
  GRAVITY: 22.0,
  JUMP_CUT_MULT: 2.05,
  JUMP_VELOCITY: 8.85,
  COYOTE_TIME: 0.13,
  JUMP_BUFFER: 0.14,
  STEP_HEIGHT: 0.35,
  MAX_FALL_SPEED: 38.0,
} as const;

export interface PhysicsState {
  position: THREE.Vector3; // feet center position
  velocity: THREE.Vector3;
  height: number;
  grounded: boolean;
  wasGrounded: boolean;
  groundSurface: 'concrete' | 'metal' | 'red';
  coyoteTimer: number;
  jumpBufferTimer: number;
  lastLandingSpeed: number;
}

export function createPhysicsState(spawnPos: THREE.Vector3): PhysicsState {
  return {
    position: spawnPos.clone(),
    velocity: new THREE.Vector3(),
    height: PHYSICS.STAND_HEIGHT,
    grounded: false,
    wasGrounded: false,
    groundSurface: 'concrete',
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    lastLandingSpeed: 0,
  };
}

/** Check whether the player can safely stand up to STAND_HEIGHT at current position. */
export function hasStandingHeadroom(state: PhysicsState, world: CollisionWorld): boolean {
  const r = PHYSICS.RADIUS - 0.02;
  const p = state.position;
  return !world.overlapsSolid(
    p.x - r,
    p.y + state.height + 0.02,
    p.z - r,
    p.x + r,
    p.y + PHYSICS.STAND_HEIGHT + 0.03,
    p.z + r
  );
}

/**
 * Integrates velocity into position with separated axis AABB collision resolution,
 * ramp support, and step-up handling so the player never tunnels or snags on seams.
 */
export function moveAndCollide(
  state: PhysicsState,
  world: CollisionWorld,
  dt: number
): void {
  const r = PHYSICS.RADIUS;
  const h = state.height;
  const p = state.position;
  const v = state.velocity;

  state.wasGrounded = state.grounded;
  state.lastLandingSpeed = 0;

  // 1. Horizontal X axis
  const dx = v.x * dt;
  p.x += dx;
  for (let i = 0; i < world.boxes.length; i++) {
    const b = world.boxes[i];
    if (b.tag === 'ramp') continue;
    if (
      p.x + r > b.minX &&
      p.x - r < b.maxX &&
      p.y + h > b.minY + 0.02 &&
      p.y < b.maxY - 0.02 &&
      p.z + r > b.minZ &&
      p.z - r < b.maxZ
    ) {
      // Allow smooth step-up for low lips/curbs when grounded
      const stepDelta = b.maxY - p.y;
      if (state.grounded && stepDelta > 0 && stepDelta <= PHYSICS.STEP_HEIGHT) {
        if (
          !world.overlapsSolid(
            p.x - r,
            b.maxY + 0.01,
            p.z - r,
            p.x + r,
            b.maxY + h,
            p.z + r,
            b.id
          )
        ) {
          p.y = b.maxY;
          continue;
        }
      }
      if (dx > 0) {
        p.x = b.minX - r;
      } else if (dx < 0) {
        p.x = b.maxX + r;
      } else {
        const pushLeft = b.minX - (p.x + r);
        const pushRight = b.maxX - (p.x - r);
        p.x += Math.abs(pushLeft) < Math.abs(pushRight) ? pushLeft : pushRight;
      }
      v.x = 0;
    }
  }

  // 2. Horizontal Z axis
  const dz = v.z * dt;
  p.z += dz;
  for (let i = 0; i < world.boxes.length; i++) {
    const b = world.boxes[i];
    if (b.tag === 'ramp') continue;
    if (
      p.x + r > b.minX &&
      p.x - r < b.maxX &&
      p.y + h > b.minY + 0.02 &&
      p.y < b.maxY - 0.02 &&
      p.z + r > b.minZ &&
      p.z - r < b.maxZ
    ) {
      const stepDelta = b.maxY - p.y;
      if (state.grounded && stepDelta > 0 && stepDelta <= PHYSICS.STEP_HEIGHT) {
        if (
          !world.overlapsSolid(
            p.x - r,
            b.maxY + 0.01,
            p.z - r,
            p.x + r,
            b.maxY + h,
            p.z + r,
            b.id
          )
        ) {
          p.y = b.maxY;
          continue;
        }
      }
      if (dz > 0) {
        p.z = b.minZ - r;
      } else if (dz < 0) {
        p.z = b.maxZ + r;
      } else {
        const pushBack = b.minZ - (p.z + r);
        const pushFwd = b.maxZ - (p.z - r);
        p.z += Math.abs(pushBack) < Math.abs(pushFwd) ? pushBack : pushFwd;
      }
      v.z = 0;
    }
  }

  // 3. Vertical Y axis
  const prevVy = v.y;
  const dy = v.y * dt;
  p.y += dy;
  let landed = false;
  let groundSurface: 'concrete' | 'metal' | 'red' = state.groundSurface;

  for (let i = 0; i < world.boxes.length; i++) {
    const b = world.boxes[i];
    if (b.tag === 'ramp') continue;
    if (
      p.x + r > b.minX + 0.001 &&
      p.x - r < b.maxX - 0.001 &&
      p.z + r > b.minZ + 0.001 &&
      p.z - r < b.maxZ - 0.001 &&
      p.y + h > b.minY &&
      p.y < b.maxY
    ) {
      if (dy <= 0) {
        p.y = b.maxY;
        v.y = 0;
        landed = true;
        groundSurface = b.surface;
      } else {
        p.y = b.minY - h;
        v.y = 0;
      }
    }
  }

  // 4. Ramp surface resolution (smooth uphill launch ramps!)
  for (let i = 0; i < world.boxes.length; i++) {
    const b = world.boxes[i];
    if (b.tag !== 'ramp') continue;
    if (
      p.x + r > b.minX &&
      p.x - r < b.maxX &&
      p.z + r > b.minZ &&
      p.z - r < b.maxZ
    ) {
      const surfaceY = world.getRampSurfaceY(b, p.x, p.z);
      if (p.y <= surfaceY + 0.14 && p.y >= b.minY - 0.5 && v.y <= 1.5) {
        p.y = Math.max(p.y, surfaceY);
        if (v.y < 0) v.y = 0;
        landed = true;
        groundSurface = b.surface;
      }
    }
  }

  // Ground snap check (within 0.04m of a floor when not moving upward)
  if (!landed && v.y <= 0.01) {
    const probe = findFloorBeneath(p, r, world, 0.05);
    if (probe) {
      p.y = probe.y;
      v.y = 0;
      landed = true;
      groundSurface = probe.surface;
    }
  }

  if (landed && !state.wasGrounded && prevVy < -2.5) {
    state.lastLandingSpeed = Math.abs(prevVy);
  }

  state.grounded = landed;
  state.groundSurface = groundSurface;
}

function findFloorBeneath(
  p: THREE.Vector3,
  r: number,
  world: CollisionWorld,
  maxDist: number
): { y: number; surface: 'concrete' | 'metal' | 'red' } | null {
  let bestY = -Infinity;
  let bestSurface: 'concrete' | 'metal' | 'red' = 'concrete';

  for (let i = 0; i < world.boxes.length; i++) {
    const b: BoxCollider = world.boxes[i];
    if (p.x + r <= b.minX || p.x - r >= b.maxX || p.z + r <= b.minZ || p.z - r >= b.maxZ) {
      continue;
    }
    const topY = b.tag === 'ramp' ? world.getRampSurfaceY(b, p.x, p.z) : b.maxY;
    const dist = p.y - topY;
    if (dist >= -0.02 && dist <= maxDist && topY > bestY) {
      bestY = topY;
      bestSurface = b.surface;
    }
  }

  return bestY > -Infinity ? { y: bestY, surface: bestSurface } : null;
}
