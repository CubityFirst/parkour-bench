/**
 * Low-level player physics: tuning values, the kinematic body and the
 * collide-and-slide mover. Runs at a fixed 120 Hz step (see Game.ts), so jump
 * heights and distances are identical at any frame rate.
 *
 * Jump numbers that the level is built around (verified by the route test):
 *   full-hold jump apex  = v^2 / 2g = 8^2 / 48 = 1.33 m, flat air time 0.67 s
 *   sprint jump (10 m/s) = ~6.7 m on the flat, ~8.2 m onto a roof 1.5 m lower
 *   run jump   (6.2 m/s) = ~4.1 m on the flat
 */
import * as THREE from 'three';
import { makeBox, SurfaceFlag, type Collider, type CollisionWorld, type SweepResult } from '../world/CollisionWorld';

export const TUNING = {
  // --- body -------------------------------------------------------------
  radius: 0.3,
  standHeight: 1.8,
  crouchHeight: 0.95,
  eyeStand: 1.62,
  eyeCrouch: 0.82,
  eyeSlide: 0.72,
  /** Ledges up to this height are climbed automatically while walking. */
  stepHeight: 0.42,
  /**
   * Airborne, the feet hop onto an obstacle whose top is at most this far above them, so a
   * slightly late jump over a pipe keeps its speed instead of stalling against the pipe.
   */
  airStepHeight: 0.45,
  /** No air lip step while falling faster than this (m/s): a fast fall hits the face instead. */
  airStepMaxFall: 6,

  // --- gravity & jumping ----------------------------------------------
  gravity: 24,
  jumpVelocity: 8,
  /** Gravity multiplier while rising after the jump key is released (variable jump height). */
  jumpCutGravity: 2.6,
  maxFallSpeed: 45,
  coyoteTime: 0.12,
  jumpBufferTime: 0.15,

  // --- ground movement --------------------------------------------------
  runSpeed: 6.2,
  sprintSpeed: 10,
  backwardScale: 0.65,
  crouchSpeed: 2.8,
  /** Acceleration toward the wished velocity (turning, starting, stopping with input). */
  groundAccel: 50,
  /** Slower build-up from run speed to sprint speed: gives the run a sense of momentum. */
  sprintBuildUp: 9,
  /** Deceleration with no input. */
  groundFriction: 32,
  /** While faster than the target speed but still pushing forward, momentum bleeds off gently. */
  overspeedDecay: 3.0,
  maxGroundSpeed: 13,

  // --- air -------------------------------------------------------------
  airAccel: 9,
  /** Air control can always reach at least this horizontal speed (standing jumps can be steered). */
  airSpeedFloor: 3.6,

  // --- landing -----------------------------------------------------------
  /** Downward speed (m/s) above which a landing is "hard" (a ~4.7 m drop). */
  hardLandingSpeed: 15,
  hardLandingKeep: 0.6,
  hardLandingStumble: 0.3,

  // --- slide -------------------------------------------------------------
  slideMinStartSpeed: 4.2,
  slideBoost: 1.6,
  slideBoostCooldown: 0.9,
  slideMaxSpeed: 12.5,
  slideFriction: 4.2,
  slideMinTime: 0.45,
  slideMaxTime: 1.45,
  slideEndSpeed: 3.2,
  /** rad/s the slide direction can bend toward the look direction. */
  slideTurnRate: 1.5,
  slideBufferTime: 0.12,

  // --- wall-run ----------------------------------------------------------
  /** Max gap between the player's side and a wall for it to count as "beside" the player. */
  wallProbe: 0.35,
  /** Probe distance for walls marked as run walls (SurfaceFlag.WallRun): a forgiving approach line. */
  wallMagnetProbe: 1.0,
  /** How fast a magnet-caught wall-run closes the gap to the wall (1/s), capped speed (m/s). */
  wallMagnetPull: 8,
  wallMagnetMaxPull: 8,
  wallRunMinEntrySpeed: 4.5,
  wallRunMaxEntryFall: 8,
  /** Speed along the wall is clamped into [min, max] when the run starts. */
  wallRunMinSpeed: 8.5,
  wallRunMaxSpeed: 12.5,
  wallRunMinKeepSpeed: 5,
  wallRunMaxTime: 1.6,
  wallRunGravity: 7,
  /** Upward speed when a run starts: wallRunUpBoost + wallRunUpCarry * min(upward speed, wallRunMaxUpCarry). */
  wallRunUpBoost: 3.2,
  wallRunUpCarry: 0.35,
  wallRunMaxUpCarry: 6,
  wallRunMaxSink: 6,
  wallRunDecay: 0.4,
  /** Small velocity into the wall that keeps contact. */
  wallRunStick: 0.8,
  /** |cos| between velocity and the wall tangent needed to start (0.5 = within 60 degrees). */
  wallRunMinAlign: 0.5,
  /** To start a run, a wall not marked as a run wall must reach this far above the head (no micro-runs on boxes). */
  wallRunPlainHeadroom: 0.5,
  wallRunCooldown: 0.25,
  wallRunReleaseGrace: 0.12,
  wallRunMaxPerAir: 4,
  /**
   * A jump pressed within wallRunJumpGrace of a wall-run starting, or within wallRunTakeoffGrace
   * of leaving the ground, belongs to the take-off (pressed a moment late, or a second tap toward
   * the wall), never a wall jump that would throw the runner back into the gap being crossed.
   * The take-off window matters when the wall is caught right at the edge: there the run starts
   * a few hundredths of a second after leaving the roof.
   */
  wallRunJumpGrace: 0.2,
  wallRunTakeoffGrace: 0.5,
  /** Jump presses shortly after leaving a wall still count as wall jumps. */
  wallCoyoteTime: 0.12,
  wallJumpUp: 7.6,
  wallJumpOut: 4.5,
  wallJumpMinSpeed: 7.5,

  // --- vault & mantle --------------------------------------------------
  vaultReach: 1.15,
  vaultMinRise: 0.3,
  vaultMaxRise: 1.35,
  vaultMaxDepth: 2.4,
  vaultMinSpeed: 6.5,
  /** Average upward speed of the vault's rise (m/s): caps how fast the body pops up to the top. */
  vaultRiseSpeed: 9,
  /** Downward acceleration of the vault's drop behind the obstacle (m/s², a little snappier than gravity). */
  vaultDropAccel: 30,
  vaultBufferTime: 0.2,
  mantleReach: 0.45,
  mantleMinRise: 0.4,
  mantleMaxRiseAir: 1.95,
  mantleMaxRiseGround: 2.05,
  /** Obstacles thinner than this are vaulted, never mantled onto. */
  mantleMinDepth: 0.7,
  /** Share of the approach speed a mantle carries onto the ledge, and its minimum exit speed (m/s). */
  mantleSpeedCarry: 0.75,
  mantleMinExitSpeed: 3.2,

  // --- zipline -----------------------------------------------------------
  /** Feet hang this far below the cable (hands on the cable, arms up). */
  zipHang: 2.2,
  /** Grab when the hands (feet + 2.2 m) come within this distance of the cable while airborne. */
  zipReach: 1.0,
  /** Grabbing is not allowed this close to either anchor (m). */
  zipEndClear: 3,
  /** Automatic release this far before the end anchor (m). */
  zipEndMargin: 1.4,
  zipMinSpeed: 8,
  zipMaxSpeed: 17,
  /** Quadratic air drag along the cable (sets the terminal speed with the slope). */
  zipDrag: 0.0095,
  /** Upward speed when letting go with jump. */
  zipJumpUp: 4.5,
  /**
   * Within this distance of the end anchor, letting go is a plain drop without the upward hop,
   * so the head stays clear of the end gantry above the cable.
   */
  zipHopMinRemaining: 8.5,
  /** No re-grab for this long after a ride ends (s); letting go with jump blocks it until the next landing. */
  zipCooldown: 0.5,
  /** Rate at which the grab offset (hands to cable) closes (1/s). */
  zipSnapRate: 12,

  // --- safety ------------------------------------------------------------
  /** Falling this far below the last solid ground triggers a respawn. */
  fallRespawnDepth: 12,
} as const;

/** The player's collision body. Position is the bottom-centre of the box (the feet). */
export class KinematicBody {
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  radius: number = TUNING.radius;
  height: number = TUNING.standHeight;
  grounded = false;
  /** Horizontal contacts produced by the last move. */
  hitX: Collider | null = null;
  hitZ: Collider | null = null;
  /** Height gained by an automatic step-up (ground step or air lip step) during the last move. */
  steppedUp = 0;

  speedH(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }
}

/**
 * How moveBody treats a small ledge that blocks the horizontal move:
 *  - 'ground': step up onto it (up to stepHeight) and stick to the floor when running down steps;
 *  - 'air':    lip step onto it (up to airStepHeight above the feet; never onto NoMantle colliders);
 *  - 'none':   plain collide-and-slide.
 */
export type StepMode = 'ground' | 'air' | 'none';

interface StepRule {
  maxRise: number;
  /** The step must end at least this far above the start height. */
  minRise: number;
  /** Colliders with any of these flags are never stepped onto. */
  rejectFlags: number;
}

const GROUND_STEP: StepRule = { maxRise: TUNING.stepHeight, minRise: -1e-6, rejectFlags: 0 };
const AIR_STEP: StepRule = { maxRise: TUNING.airStepHeight, minRise: 1e-4, rejectFlags: SurfaceFlag.NoMantle };

const candidates: Collider[] = [];
const sweep: SweepResult = { moved: 0, hit: null };
const tmpBox = makeBox(0, 0, 0, 0, 0, 0);

export function setBodyBox(
  out: { min: [number, number, number]; max: [number, number, number] },
  x: number,
  y: number,
  z: number,
  r: number,
  h: number,
): void {
  out.min[0] = x - r;
  out.min[1] = y;
  out.min[2] = z - r;
  out.max[0] = x + r;
  out.max[1] = y + h;
  out.max[2] = z + r;
}

/** True if a box of the given height fits at (x, y, z) without overlapping anything. */
export function fitsAt(world: CollisionWorld, x: number, y: number, z: number, r: number, h: number): boolean {
  setBodyBox(tmpBox, x, y, z, r, h);
  return !world.overlapsAny(tmpBox);
}

function sweepBody(world: CollisionWorld, body: KinematicBody, axis: 0 | 1 | 2, delta: number): SweepResult {
  setBodyBox(tmpBox, body.pos.x, body.pos.y, body.pos.z, body.radius, body.height);
  return world.sweepAxis(tmpBox, axis, delta, candidates, sweep);
}

/** Horizontal collide-and-slide: X and Z are swept independently (larger component first). */
function slideHorizontal(world: CollisionWorld, body: KinematicBody, dx: number, dz: number): void {
  const xFirst = Math.abs(dx) >= Math.abs(dz);
  for (let pass = 0; pass < 2; pass++) {
    const doX = xFirst ? pass === 0 : pass === 1;
    if (doX) {
      if (dx === 0) continue;
      const r = sweepBody(world, body, 0, dx);
      body.pos.x += r.moved;
      if (r.hit) body.hitX = r.hit;
    } else {
      if (dz === 0) continue;
      const r = sweepBody(world, body, 2, dz);
      body.pos.z += r.moved;
      if (r.hit) body.hitZ = r.hit;
    }
  }
}

function hasFlags(c: Collider | null, flags: number): boolean {
  return c !== null && (c.flags & flags) !== 0;
}

/**
 * Retries a blocked horizontal move from (sx, sy, sz) with the body raised by up to `rule.maxRise`,
 * then settles it back down onto whatever is underneath. The step is kept only if it got further
 * than the blocked move and ends on a top between minRise and maxRise above the start; otherwise
 * the blocked result is restored. A successful step leaves the body grounded on the new top.
 */
function tryStepUp(
  world: CollisionWorld,
  body: KinematicBody,
  sx: number,
  sy: number,
  sz: number,
  dx: number,
  dz: number,
  rule: StepRule,
): void {
  if (hasFlags(body.hitX, rule.rejectFlags) || hasFlags(body.hitZ, rule.rejectFlags)) return;
  const p = body.pos;
  const plainX = p.x;
  const plainZ = p.z;
  const plainHitX = body.hitX;
  const plainHitZ = body.hitZ;
  const plainDist = (plainX - sx) ** 2 + (plainZ - sz) ** 2;

  p.set(sx, sy, sz);
  body.hitX = null;
  body.hitZ = null;
  const up = sweepBody(world, body, 1, rule.maxRise).moved;
  p.y += up;
  slideHorizontal(world, body, dx, dz);
  const down = sweepBody(world, body, 1, -(up + 0.02));
  p.y += down.moved;
  const stepDist = (p.x - sx) ** 2 + (p.z - sz) ** 2;
  if (down.hit && !hasFlags(down.hit, rule.rejectFlags) && stepDist > plainDist + 1e-6 && p.y >= sy + rule.minRise) {
    body.grounded = true;
    body.steppedUp = p.y - sy;
    body.vel.y = 0;
    return;
  }
  p.set(plainX, sy, plainZ);
  body.hitX = plainHitX;
  body.hitZ = plainHitZ;
}

/**
 * Moves the body by vel*dt against the world.
 *  1. vertical sweep  -> grounded / ceiling
 *  2. horizontal collide-and-slide; a blocked move tries a step-up according to `mode`
 *  3. 'ground' mode: ground snap so running down small steps does not launch the player
 * Blocked velocity components are zeroed.
 */
export function moveBody(world: CollisionWorld, body: KinematicBody, dt: number, mode: StepMode): void {
  const dx = body.vel.x * dt;
  const dy = body.vel.y * dt;
  const dz = body.vel.z * dt;
  const wasGrounded = body.grounded;
  body.hitX = null;
  body.hitZ = null;
  body.steppedUp = 0;

  const r = body.radius;
  const m = Math.max(TUNING.stepHeight, TUNING.airStepHeight) + 0.6;
  const p = body.pos;
  world.query(
    p.x - r - Math.abs(dx) - m,
    p.y - Math.abs(dy) - m,
    p.z - r - Math.abs(dz) - m,
    p.x + r + Math.abs(dx) + m,
    p.y + body.height + Math.abs(dy) + m,
    p.z + r + Math.abs(dz) + m,
    candidates,
  );

  // 1. Vertical.
  const vr = sweepBody(world, body, 1, dy);
  p.y += vr.moved;
  body.grounded = vr.hit !== null && dy < 0;
  if (vr.hit) body.vel.y = 0;

  // 2. Horizontal.
  const sx = p.x;
  const sy = p.y;
  const sz = p.z;
  slideHorizontal(world, body, dx, dz);
  if (body.hitX || body.hitZ) {
    if (mode === 'ground' && (body.grounded || wasGrounded)) tryStepUp(world, body, sx, sy, sz, dx, dz, GROUND_STEP);
    else if (mode === 'air') tryStepUp(world, body, sx, sy, sz, dx, dz, AIR_STEP);
  }
  if (body.hitX) body.vel.x = 0;
  if (body.hitZ) body.vel.z = 0;

  // 3. Ground snap.
  if (!body.grounded && mode === 'ground' && wasGrounded && body.vel.y <= 0) {
    const sn = sweepBody(world, body, 1, -TUNING.stepHeight);
    if (sn.hit) {
      p.y += sn.moved;
      body.grounded = true;
      body.vel.y = 0;
    }
  }
}

/**
 * Pushes the body out of any collider it overlaps (after standing up, teleports or
 * scripted moves). Prefers stepping up onto small lips, otherwise the shortest exit.
 */
export function resolvePenetration(world: CollisionWorld, body: KinematicBody): boolean {
  let moved = false;
  for (let iter = 0; iter < 6; iter++) {
    setBodyBox(tmpBox, body.pos.x, body.pos.y, body.pos.z, body.radius, body.height);
    const c = world.firstOverlap(tmpBox);
    if (!c) return moved;
    const up = c.max[1] - tmpBox.min[1];
    const options: Array<[number, number, number, number]> = [
      // [cost, dx, dy, dz]
      [up <= TUNING.stepHeight + 0.15 ? up * 0.5 : up * 1.5, 0, up, 0],
      [c.max[0] - tmpBox.min[0], c.max[0] - tmpBox.min[0], 0, 0],
      [tmpBox.max[0] - c.min[0], -(tmpBox.max[0] - c.min[0]), 0, 0],
      [c.max[2] - tmpBox.min[2], 0, 0, c.max[2] - tmpBox.min[2]],
      [tmpBox.max[2] - c.min[2], 0, 0, -(tmpBox.max[2] - c.min[2])],
      [(tmpBox.max[1] - c.min[1]) * 3, 0, -(tmpBox.max[1] - c.min[1]), 0],
    ];
    let best = options[0];
    for (const o of options) if (o[0] < best[0]) best = o;
    const e = 1e-3;
    body.pos.x += best[1] + Math.sign(best[1]) * e;
    body.pos.y += best[2] + Math.sign(best[2]) * e;
    body.pos.z += best[3] + Math.sign(best[3]) * e;
    if (best[2] < 0 && body.vel.y > 0) body.vel.y = 0;
    moved = true;
  }
  return moved;
}
