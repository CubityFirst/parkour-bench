import { AABB, CollisionWorld } from '../world/CollisionWorld';

export const PLAYER_RADIUS = 0.42;
export const PLAYER_STAND_HEIGHT = 1.82;
export const PLAYER_SLIDE_HEIGHT = 0.86;
export const EYE_STAND_OFFSET = 1.62;
export const EYE_SLIDE_OFFSET = 0.66;

export const GRAVITY = 26.0;
export const WALK_SPEED = 7.6;
export const SPRINT_SPEED = 12.6;
export const JUMP_VELOCITY = 10.8;
export const COYOTE_TIME = 0.13;
export const JUMP_BUFFER_TIME = 0.14;
export const SLIDE_MIN_DURATION = 0.25;
export const SLIDE_INITIAL_BOOST = 14.0;
export const SLIDE_FRICTION = 7.2;
export const WALL_RUN_MAX_TIME = 1.85;
export const WALL_RUN_MIN_SPEED = 6.2;
export const WALL_RUN_GRAVITY_SCALE = 0.16;

export interface PlayerKinematics {
  x: number;
  y: number; // feet height
  z: number;
  vx: number;
  vy: number;
  vz: number;
  height: number;
  grounded: boolean;
  wasGrounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  onRampBoost: boolean;
  lastLandingSpeed: number;
}

export function createInitialKinematics(x = 0, y = 0, z = 0): PlayerKinematics {
  return {
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    height: PLAYER_STAND_HEIGHT,
    grounded: false,
    wasGrounded: false,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    onRampBoost: false,
    lastLandingSpeed: 0,
  };
}

/**
 * Resolves movement using axis-separated swept substeps to prevent tunneling
 * through thin walls or floors even at high sprint/slide speeds.
 */
export function moveAndCollide(
  k: PlayerKinematics,
  world: CollisionWorld,
  dt: number
): void {
  k.wasGrounded = k.grounded;
  k.onRampBoost = false;

  const horizontalSpeed = Math.hypot(k.vx, k.vz);
  const totalDisp = Math.max(horizontalSpeed * dt, Math.abs(k.vy * dt));
  const substeps = Math.max(1, Math.min(6, Math.ceil(totalDisp / 0.22)));
  const sdt = dt / substeps;

  let landedThisStep = false;
  let maxFallSpeed = 0;

  for (let s = 0; s < substeps; s++) {
    // 1. X axis
    k.x += k.vx * sdt;
    resolveHorizontalAxis(k, world.boxes, 'x');

    // 2. Z axis
    k.z += k.vz * sdt;
    resolveHorizontalAxis(k, world.boxes, 'z');

    // 3. Y axis
    const prevVy = k.vy;
    k.y += k.vy * sdt;
    let groundedSub = false;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (
        k.x + PLAYER_RADIUS <= b.minX ||
        k.x - PLAYER_RADIUS >= b.maxX ||
        k.z + PLAYER_RADIUS <= b.minZ ||
        k.z - PLAYER_RADIUS >= b.maxZ
      ) {
        continue;
      }
      if (k.y + k.height <= b.minY || k.y >= b.maxY) {
        continue;
      }

      if (k.vy <= 0 && k.y - k.vy * sdt >= b.maxY - 0.18) {
        // Landing on top of box
        if (!k.wasGrounded && prevVy < -1.5) {
          maxFallSpeed = Math.max(maxFallSpeed, Math.abs(prevVy));
          landedThisStep = true;
        }
        k.y = b.maxY;
        k.vy = 0;
        groundedSub = true;
      } else if (k.vy > 0 && k.y + k.height - k.vy * sdt <= b.minY + 0.18) {
        // Hitting ceiling / overhead duct
        k.y = b.minY - k.height;
        k.vy = 0;
      } else {
        // Embedded edge fallback: push up if tiny step, else down
        const overlapTop = b.maxY - k.y;
        const overlapBot = k.y + k.height - b.minY;
        if (overlapTop < 0.36 && overlapTop < overlapBot) {
          k.y = b.maxY;
          if (k.vy < 0) k.vy = 0;
          groundedSub = true;
        } else {
          k.y = b.minY - k.height;
          if (k.vy > 0) k.vy = 0;
        }
      }
    }

    // Check sloped launch ramps
    const rampSample = world.sampleRampHeight(k.x, k.z, PLAYER_RADIUS * 0.7);
    if (rampSample) {
      const surfaceY = rampSample.y;
      if (k.vy <= 0.25 && k.y <= surfaceY + 0.12 && k.y >= surfaceY - 0.75) {
        if (!k.wasGrounded && prevVy < -2.0) {
          maxFallSpeed = Math.max(maxFallSpeed, Math.abs(prevVy));
          landedThisStep = true;
        }
        k.y = surfaceY;
        // Give natural upward slope velocity when running forward (-Z) on ramp
        const ramp = rampSample.ramp;
        const slope = (ramp.yEnd - ramp.yStart) / Math.max(0.01, ramp.maxZ - ramp.minZ);
        if (k.vz < -1.5) {
          k.vy = Math.max(0, -k.vz * slope);
          if (ramp.boostSpeed && Math.hypot(k.vx, k.vz) < ramp.boostSpeed) {
            const scale = ramp.boostSpeed / Math.max(0.1, Math.hypot(k.vx, k.vz));
            k.vx *= scale;
            k.vz *= scale;
            k.onRampBoost = true;
          }
        } else {
          k.vy = 0;
        }
        groundedSub = true;
      }
    }

    k.grounded = groundedSub;
  }

  // Ground snap probe (keeps player glued on gentle steps/ramps when moving fast)
  if (!k.grounded && k.wasGrounded && k.vy <= 0 && k.vy > -6) {
    let bestY = -Infinity;
    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (
        k.x + PLAYER_RADIUS <= b.minX ||
        k.x - PLAYER_RADIUS >= b.maxX ||
        k.z + PLAYER_RADIUS <= b.minZ ||
        k.z - PLAYER_RADIUS >= b.maxZ
      ) {
        continue;
      }
      if (b.maxY <= k.y + 0.02 && b.maxY >= k.y - 0.22 && b.maxY > bestY) {
        bestY = b.maxY;
      }
    }
    const rampSnap = world.sampleRampHeight(k.x, k.z, PLAYER_RADIUS * 0.7);
    if (rampSnap && rampSnap.y <= k.y + 0.08 && rampSnap.y >= k.y - 0.28 && rampSnap.y > bestY) {
      bestY = rampSnap.y;
    }
    if (bestY > -Infinity) {
      k.y = bestY;
      k.vy = 0;
      k.grounded = true;
    }
  }

  k.lastLandingSpeed = landedThisStep ? maxFallSpeed : 0;
}

function resolveHorizontalAxis(
  k: PlayerKinematics,
  boxes: AABB[],
  axis: 'x' | 'z'
): void {
  const footTolerance = 0.26;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    // Ignore boxes we're standing cleanly above or underneath
    if (k.y + footTolerance >= b.maxY || k.y + k.height - 0.04 <= b.minY) {
      continue;
    }
    if (
      k.x + PLAYER_RADIUS <= b.minX ||
      k.x - PLAYER_RADIUS >= b.maxX ||
      k.z + PLAYER_RADIUS <= b.minZ ||
      k.z - PLAYER_RADIUS >= b.maxZ
    ) {
      continue;
    }

    if (axis === 'x') {
      const pushLeft = k.x + PLAYER_RADIUS - b.minX;
      const pushRight = b.maxX - (k.x - PLAYER_RADIUS);
      if (pushLeft < pushRight) {
        k.x = b.minX - PLAYER_RADIUS - 0.0005;
        if (k.vx > 0) k.vx = 0;
      } else {
        k.x = b.maxX + PLAYER_RADIUS + 0.0005;
        if (k.vx < 0) k.vx = 0;
      }
    } else {
      const pushBack = k.z + PLAYER_RADIUS - b.minZ;
      const pushFront = b.maxZ - (k.z - PLAYER_RADIUS);
      if (pushBack < pushFront) {
        k.z = b.minZ - PLAYER_RADIUS - 0.0005;
        if (k.vz > 0) k.vz = 0;
      } else {
        k.z = b.maxZ + PLAYER_RADIUS + 0.0005;
        if (k.vz < 0) k.vz = 0;
      }
    }
  }
}
