/**
 * ROOFTOP FLOW - parkour state machine.
 *
 * Exactly one of none/slide/wallrun/vault/mantle is active at any time. Entry
 * and exit are centralised in the small helpers at the bottom of the file so a
 * transition can never leave half of the state behind.
 *
 * Slide and wall run adjust velocity and let the controller integrate normally
 * (they need real collision). Vault and mantle are scripted: they write the
 * position directly, which is why `parkourPreMove` returns true for them and
 * why their destination is verified clear *before* the move is committed.
 *
 * Three-free, DOM-free, deterministic, allocation-free per step.
 */

import type { InputState, LedgeHit, PlayerEvent, WallHit } from '../core/Types.ts';
import type { CollisionWorld } from '../world/CollisionWorld.ts';
import type { PlayerPhysicsState } from './PlayerPhysics.ts';
import { accelerateGround, applyFriction, applyGravity } from './PlayerPhysics.ts';
import { clamp, damp, len2, lerp, smoothstep } from '../core/MathUtils.ts';
import {
  JUMP_BUFFER_TIME,
  GROUND_ACCEL,
  JUMP_SPEED,
  MANTLE_DURATION,
  MANTLE_EXIT_SPEED,
  MANTLE_MAX_HEIGHT,
  MANTLE_MAX_RISE_SPEED,
  MANTLE_MIN_HEIGHT,
  MANTLE_REACH,
  PLAYER_HEIGHT_SLIDE,
  PLAYER_HEIGHT_STAND,
  PLAYER_RADIUS,
  SLIDE_BOOST,
  SLIDE_COOLDOWN,
  SLIDE_END_SPEED,
  SLIDE_ENTRY_MIN,
  SLIDE_FRICTION,
  SLIDE_MAX_SPEED,
  SLIDE_MAX_TIME,
  SLIDE_MIN_SPEED,
  SLIDE_STEER,
  VAULT_DURATION,
  VAULT_MAX_HEIGHT,
  VAULT_MIN_HEIGHT,
  VAULT_MIN_SPEED,
  VAULT_OVERSHOOT,
  VAULT_REACH,
  VAULT_SPEED_KEEP,
  WALK_SPEED,
  WALLJUMP_NORMAL,
  WALLJUMP_TANGENT,
  WALLJUMP_UP,
  WALLRUN_COYOTE,
  WALLRUN_ENTRY_LIFT,
  WALLRUN_GRAVITY_END,
  WALLRUN_GRAVITY_START,
  WALLRUN_MAX_FACING_DOT,
  WALLRUN_MAX_FALL,
  WALLRUN_MAX_RISE,
  WALLRUN_MAX_TIME,
  WALLRUN_MIN_SPEED,
  WALLRUN_PROBE_DIST,
  WALLRUN_SAME_WALL_LOCKOUT,
  WALLRUN_SPEED,
} from '../core/Constants.ts';

/**
 * How long a slide or vault press is remembered. Matches the jump buffer so all
 * three actions are equally forgiving at sprint speed.
 */
const ACTION_BUFFER_TIME = JUMP_BUFFER_TIME;

export interface ParkourState {
  mode: 'none' | 'slide' | 'wallrun' | 'vault' | 'mantle';
  slideTime: number;
  slideCooldown: number;
  wallrunTime: number;
  wallSide: -1 | 0 | 1;
  wallNormalX: number;
  wallNormalZ: number;
  wallId: number;
  lastWallId: number;
  lastWallTime: number;
  wallCoyote: number;
  /** Buffered E press, mirroring the jump buffer. */
  vaultBuffer: number;
  /** Buffered slide press, mirroring the jump buffer. */
  slideBuffer: number;
  /** 0..1 progress of a vault or mantle. */
  actionProgress: number;
  actionDuration: number;
  /** Interpolation endpoints for vault/mantle. */
  fromX: number;
  fromY: number;
  fromZ: number;
  toX: number;
  toY: number;
  toZ: number;
  /** Arc height for the scripted move. */
  arc: number;
  /** Speed to restore on exit. */
  exitSpeed: number;
}

/**
 * Headroom and destination checks lift the test cylinder by this much so the
 * surface the player is standing on never counts as "something in the way".
 */
const CLEAR_LIFT = 0.06;
/** A vault may still be triggered this long after stepping off the ledge. */
const VAULT_AIR_GRACE = 0.25;
/** Extra slack on the hold probe so wall jitter does not drop a wall run. */
const WALLRUN_HOLD_SLACK = 1.8;
/** Inward bias (m/s) that keeps the player glued to the wall face. */
const WALLRUN_STICK = 0.6;
/** How fast the along-wall speed eases towards WALLRUN_SPEED. */
const WALLRUN_SPEED_RATE = 8.0;
/** How far past the near face of a ledge a mantle puts the player down. */
const MANTLE_STAND_IN = 0.25;
/** A mantle is a pull-up, not a hop: only a hint of arc. */
const MANTLE_ARC = 0.1;

/* Reused scratch - rule 7: nothing is allocated inside a step. */
const wallHitRight: WallHit = { nx: 0, nz: 0, distance: 0, id: -1 };
const wallHitLeft: WallHit = { nx: 0, nz: 0, distance: 0, id: -1 };
const wallHitHold: WallHit = { nx: 0, nz: 0, distance: 0, id: -1 };
const ledge: LedgeHit = { topY: 0, nearDist: 0, farDist: 0, vault: false, id: -1 };
const tangent = { x: 0, z: 0 };
const wish = { x: 0, z: 0, len: 0 };

export function createParkourState(): ParkourState {
  return {
    mode: 'none',
    slideTime: 0,
    slideCooldown: 0,
    wallrunTime: 0,
    wallSide: 0,
    wallNormalX: 0,
    wallNormalZ: 0,
    wallId: -1,
    lastWallId: -1,
    lastWallTime: 0,
    wallCoyote: 0,
    vaultBuffer: 0,
    slideBuffer: 0,
    actionProgress: 0,
    actionDuration: VAULT_DURATION,
    fromX: 0,
    fromY: 0,
    fromZ: 0,
    toX: 0,
    toY: 0,
    toZ: 0,
    arc: 0,
    exitSpeed: 0,
  };
}

/**
 * Run the parkour rules for one fixed step.
 *
 * Returns true when it moved the player itself (scripted vault/mantle), in
 * which case the controller must not run locomotion or integrate.
 */
export function parkourPreMove(
  p: ParkourState,
  s: PlayerPhysicsState,
  world: CollisionWorld,
  input: InputState,
  yaw: number,
  dt: number,
  events: PlayerEvent[],
): boolean {
  tickTimers(p, s, dt);

  // Three.js yaw convention: yaw 0 looks down -Z.
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);

  switch (p.mode) {
    case 'vault':
    case 'mantle':
      advanceScripted(p, s, yaw, dt);
      return true;
    case 'slide':
      updateSlide(p, s, world, input, fx, fz, dt, events);
      return false;
    case 'wallrun':
      updateWallrun(p, s, world, input, fx, fz, dt, events);
      return false;
    default:
      break;
  }

  // --- mode === 'none' ---------------------------------------------------

  // A jump inside the wall-coyote window still counts as a wall jump, so
  // dropping off the end of a wall does not eat the input.
  if (p.wallCoyote > 0 && input.jumpPressed && !s.grounded) {
    wallJump(p, s, fx, fz, events);
    return false;
  }

  // Slide gets the same forgiveness as jump: a press made just before touching
  // down is remembered and spent on the first grounded step that qualifies,
  // instead of being silently dropped mid-air.
  if (input.slidePressed) p.slideBuffer = ACTION_BUFFER_TIME;
  if (p.slideBuffer > 0 && tryStartSlide(p, s, events)) {
    p.slideBuffer = 0;
    return false;
  }

  // Same for E. Without a buffer the usable window at sprint speed is about a
  // tenth of a second, and missing it means running face-first into the
  // obstacle and losing all momentum.
  if (input.interactPressed) p.vaultBuffer = ACTION_BUFFER_TIME;
  if (p.vaultBuffer > 0 || input.interact) {
    // E is the explicit "get over this" key: vault first (it keeps far more
    // speed), fall back to a mantle for anything taller.
    if (tryVault(p, s, world, fx, fz, events)) {
      p.vaultBuffer = 0;
      advanceScripted(p, s, yaw, dt);
      return true;
    }
    if (tryMantle(p, s, world, fx, fz, events)) {
      p.vaultBuffer = 0;
      advanceScripted(p, s, yaw, dt);
      return true;
    }
  }

  return false;
}

export function parkourPostMove(
  p: ParkourState,
  s: PlayerPhysicsState,
  world: CollisionWorld,
  input: InputState,
  yaw: number,
  _dt: number,
  events: PlayerEvent[],
): void {
  // Both post-move moves are airborne reactions to where the step ended up.
  if (p.mode !== 'none' || s.grounded) return;

  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);

  if (tryStartWallrun(p, s, world, input, fx, fz, events)) return;

  // Automatic ledge recovery: falling (or barely rising) into a reachable top
  // while holding forward.
  if (input.forward && s.vy <= MANTLE_MAX_RISE_SPEED) {
    tryMantle(p, s, world, fx, fz, events);
  }
}

/** Target collider height for the current parkour mode. */
export function parkourColliderHeight(p: ParkourState): number {
  return p.mode === 'slide' ? PLAYER_HEIGHT_SLIDE : PLAYER_HEIGHT_STAND;
}

/* ------------------------------------------------------------------ */
/* Timers                                                              */
/* ------------------------------------------------------------------ */

function tickTimers(p: ParkourState, s: PlayerPhysicsState, dt: number): void {
  if (p.slideCooldown > 0) {
    p.slideCooldown -= dt;
    if (p.slideCooldown < 0) p.slideCooldown = 0;
  }
  if (p.wallCoyote > 0) {
    p.wallCoyote -= dt;
    if (p.wallCoyote < 0) p.wallCoyote = 0;
  }
  if (p.vaultBuffer > 0) {
    p.vaultBuffer -= dt;
    if (p.vaultBuffer < 0) p.vaultBuffer = 0;
  }
  if (p.slideBuffer > 0) {
    p.slideBuffer -= dt;
    if (p.slideBuffer < 0) p.slideBuffer = 0;
  }
  if (s.grounded) {
    // Back on solid ground: the wall-jump grace period is over. Leaving it
    // armed turns the next ordinary jump into a wall jump off a wall the
    // player has already landed from.
    p.wallCoyote = 0;
    p.wallSide = 0;
  }
  if (p.lastWallId >= 0) {
    if (s.grounded) {
      // Touching the ground clears the same-wall lockout.
      p.lastWallId = -1;
      p.lastWallTime = 0;
    } else {
      p.lastWallTime += dt;
    }
  }
}

/* ------------------------------------------------------------------ */
/* Slide                                                               */
/* ------------------------------------------------------------------ */

function tryStartSlide(
  p: ParkourState,
  s: PlayerPhysicsState,
  events: PlayerEvent[],
): boolean {
  if (!s.grounded || p.slideCooldown > 0) return false;
  const speed = len2(s.vx, s.vz);
  if (speed < SLIDE_MIN_SPEED) return false;

  // Entry speed = clamp(currentSpeed * SLIDE_BOOST, SLIDE_ENTRY_MIN, SLIDE_MAX_SPEED).
  const entry = clamp(speed * SLIDE_BOOST, SLIDE_ENTRY_MIN, SLIDE_MAX_SPEED);
  const scale = entry / speed;
  s.vx *= scale;
  s.vz *= scale;

  p.mode = 'slide';
  p.slideTime = 0;
  events.push({ type: 'slideStart' });
  return true;
}

function updateSlide(
  p: ParkourState,
  s: PlayerPhysicsState,
  world: CollisionWorld,
  input: InputState,
  fx: number,
  fz: number,
  dt: number,
  events: PlayerEvent[],
): void {
  p.slideTime += dt;
  const speed = len2(s.vx, s.vz);

  // Jumping out of a slide is allowed and keeps the horizontal speed. The
  // collider only grows back when the controller finds headroom, so this is
  // safe even under a duct.
  if (input.jumpPressed && (s.grounded || s.coyote > 0)) {
    endSlide(p, events);
    s.vy = JUMP_SPEED;
    s.grounded = false;
    s.coyote = 0;
    events.push({ type: 'jump' });
    return;
  }

  const falling = !s.grounded && s.coyote <= 0;
  const wantEnd =
    falling || !input.slide || p.slideTime > SLIDE_MAX_TIME || speed < SLIDE_END_SPEED;

  // Never stand up into a ceiling: keep crouching until there is room.
  if (wantEnd && hasHeadroom(world, s)) {
    endSlide(p, events);
    return;
  }

  buildWish(input, fx, fz);
  if (wish.len > 0) {
    // Limited steering: the cap is the speed we already carry (carving
    // redirects momentum instead of creating it) but never under WALK_SPEED,
    // so a slide that stalls under a duct can always crawl back out.
    accelerateGround(
      s,
      wish.x,
      wish.z,
      Math.max(speed, WALK_SPEED),
      GROUND_ACCEL * SLIDE_STEER,
      dt,
    );
  }
  if (s.grounded) applyFriction(s, SLIDE_FRICTION, dt);
  applyGravity(s, 1, dt);
}

function endSlide(p: ParkourState, events: PlayerEvent[]): void {
  p.mode = 'none';
  p.slideTime = 0;
  p.slideCooldown = SLIDE_COOLDOWN;
  events.push({ type: 'slideEnd' });
}

/* ------------------------------------------------------------------ */
/* Wall run                                                            */
/* ------------------------------------------------------------------ */

function tryStartWallrun(
  p: ParkourState,
  s: PlayerPhysicsState,
  world: CollisionWorld,
  input: InputState,
  fx: number,
  fz: number,
  events: PlayerEvent[],
): boolean {
  if (!input.forward) return false;
  const speed = len2(s.vx, s.vz);
  if (speed < WALLRUN_MIN_SPEED) return false;

  // Right-hand side vector for this yaw (forward rotated -90 deg about Y).
  const rx = -fz;
  const rz = fx;
  const right = world.probeWall(
    s.x,
    s.y,
    s.z,
    PLAYER_RADIUS,
    s.colliderHeight,
    rx,
    rz,
    WALLRUN_PROBE_DIST,
    wallHitRight,
  );
  const left = world.probeWall(
    s.x,
    s.y,
    s.z,
    PLAYER_RADIUS,
    s.colliderHeight,
    -rx,
    -rz,
    WALLRUN_PROBE_DIST,
    wallHitLeft,
  );

  let side: -1 | 1 = 1;
  let hit = right;
  if (left !== null && (right === null || left.distance < right.distance)) {
    side = -1;
    hit = left;
  }
  if (hit === null) return false;

  // Not head-on: the view may not point into (or straight away from) the face.
  if (Math.abs(fx * hit.nx + fz * hit.nz) > WALLRUN_MAX_FACING_DOT) return false;

  // Anti-exploit: the same wall cannot be re-latched until the lockout
  // expires, unless the player touched the ground in between (which clears
  // lastWallId). Without this you can zig-zag up a single wall for ever.
  if (hit.id === p.lastWallId && p.lastWallTime < WALLRUN_SAME_WALL_LOCKOUT) return false;

  p.mode = 'wallrun';
  p.wallrunTime = 0;
  p.wallSide = side;
  p.wallNormalX = hit.nx;
  p.wallNormalZ = hit.nz;
  p.wallId = hit.id;
  p.wallCoyote = 0;

  // Entry kick when arriving level or rising; a descending catch just gets the
  // reduced gravity.
  if (s.vy >= 0 && s.vy < WALLRUN_ENTRY_LIFT) s.vy = WALLRUN_ENTRY_LIFT;

  // Start the run already running along the wall.
  pickTangent(p, s, fx, fz);
  const along = Math.max(s.vx * tangent.x + s.vz * tangent.z, 0);
  s.vx = tangent.x * along;
  s.vz = tangent.z * along;

  events.push({ type: 'wallrunStart', side });
  return true;
}

function updateWallrun(
  p: ParkourState,
  s: PlayerPhysicsState,
  world: CollisionWorld,
  input: InputState,
  fx: number,
  fz: number,
  dt: number,
  events: PlayerEvent[],
): void {
  p.wallrunTime += dt;

  // A jump leaves the wall; this beats every exit test below.
  if (input.jumpPressed) {
    wallJump(p, s, fx, fz, events);
    return;
  }
  if (s.grounded || !input.forward || p.wallrunTime > WALLRUN_MAX_TIME || p.wallSide === 0) {
    endWallrun(p, events);
    return;
  }

  // Probe straight at the stored face (so looking around cannot drop the run)
  // with a little extra slack over the latch distance.
  const hit = world.probeWall(
    s.x,
    s.y,
    s.z,
    PLAYER_RADIUS,
    s.colliderHeight,
    -p.wallNormalX,
    -p.wallNormalZ,
    WALLRUN_PROBE_DIST * WALLRUN_HOLD_SLACK,
    wallHitHold,
  );
  if (hit === null) {
    endWallrun(p, events);
    return;
  }
  p.wallNormalX = hit.nx;
  p.wallNormalZ = hit.nz;
  p.wallId = hit.id;

  // Velocity is projected onto the wall tangent, then eased towards the run
  // speed, plus a small inward bias that keeps the probe in contact.
  pickTangent(p, s, fx, fz);
  const along = Math.max(s.vx * tangent.x + s.vz * tangent.z, 0);
  const runSpeed = damp(along, WALLRUN_SPEED, WALLRUN_SPEED_RATE, dt);
  s.vx = tangent.x * runSpeed - p.wallNormalX * WALLRUN_STICK;
  s.vz = tangent.z * runSpeed - p.wallNormalZ * WALLRUN_STICK;

  // Gravity ramps back in over the run so the end of a long wall sags.
  const t = clamp(p.wallrunTime / WALLRUN_MAX_TIME, 0, 1);
  applyGravity(s, lerp(WALLRUN_GRAVITY_START, WALLRUN_GRAVITY_END, t), dt);
  if (s.vy > WALLRUN_MAX_RISE) s.vy = WALLRUN_MAX_RISE;
  if (s.vy < -WALLRUN_MAX_FALL) s.vy = -WALLRUN_MAX_FALL;
}

function endWallrun(p: ParkourState, events: PlayerEvent[]): void {
  p.mode = 'none';
  p.wallrunTime = 0;
  p.wallSide = 0;
  p.lastWallId = p.wallId;
  p.lastWallTime = 0;
  p.wallCoyote = WALLRUN_COYOTE;
  events.push({ type: 'wallrunEnd' });
}

function wallJump(
  p: ParkourState,
  s: PlayerPhysicsState,
  fx: number,
  fz: number,
  events: PlayerEvent[],
): void {
  pickTangent(p, s, fx, fz);
  const along = Math.max(s.vx * tangent.x + s.vz * tangent.z, 0);
  // Along the wall, away from it, and up.
  s.vx = tangent.x * along * WALLJUMP_TANGENT + p.wallNormalX * WALLJUMP_NORMAL;
  s.vz = tangent.z * along * WALLJUMP_TANGENT + p.wallNormalZ * WALLJUMP_NORMAL;
  s.vy = WALLJUMP_UP;
  s.grounded = false;
  s.coyote = 0;

  const wasRunning = p.mode === 'wallrun';
  p.mode = 'none';
  p.wallrunTime = 0;
  p.wallSide = 0;
  p.lastWallId = p.wallId;
  p.lastWallTime = 0;
  p.wallCoyote = 0;
  if (wasRunning) events.push({ type: 'wallrunEnd' });
  events.push({ type: 'walljump' });
}

/**
 * Choose the along-wall direction that matches the way the player is actually
 * travelling, falling back to the view direction when the tangential speed is
 * too small to be a reliable signal.
 */
function pickTangent(p: ParkourState, s: PlayerPhysicsState, fx: number, fz: number): void {
  // Both tangents of a vertical face: (-nz, nx) and its negation.
  let tx = -p.wallNormalZ;
  let tz = p.wallNormalX;
  let sign = tx * s.vx + tz * s.vz;
  if (Math.abs(sign) < 0.25) sign = tx * fx + tz * fz;
  if (sign < 0) {
    tx = -tx;
    tz = -tz;
  }
  tangent.x = tx;
  tangent.z = tz;
}

/* ------------------------------------------------------------------ */
/* Vault & mantle (scripted)                                           */
/* ------------------------------------------------------------------ */

function tryVault(
  p: ParkourState,
  s: PlayerPhysicsState,
  world: CollisionWorld,
  fx: number,
  fz: number,
  events: PlayerEvent[],
): boolean {
  if (!s.grounded && s.airTime > VAULT_AIR_GRACE) return false;
  // Must actually be running *at* the obstacle.
  if (s.vx * fx + s.vz * fz < VAULT_MIN_SPEED) return false;

  const hit = world.probeLedge(
    s.x,
    s.y,
    s.z,
    PLAYER_RADIUS,
    fx,
    fz,
    VAULT_REACH,
    VAULT_MIN_HEIGHT,
    VAULT_MAX_HEIGHT,
    PLAYER_HEIGHT_SLIDE,
    ledge,
  );
  if (hit === null) return false;

  // The exit point has to clear the obstacle by a whole radius, otherwise the
  // cylinder footprint used by groundBelow still overlaps the thing we are
  // vaulting and reports ITS top as the landing surface - which would end the
  // vault standing on the lid, with a full obstacle-height arc stacked on top
  // of a full obstacle-height climb.
  let ahead = hit.farDist + PLAYER_RADIUS + VAULT_OVERSHOOT;
  const maxAhead = hit.farDist + PLAYER_RADIUS + VAULT_OVERSHOOT + 1.2;
  let toX = s.x + fx * ahead;
  let toZ = s.z + fz * ahead;
  let ground = world.groundBelow(toX, hit.topY + 0.05, toZ, PLAYER_RADIUS, PLAYER_HEIGHT_STAND);

  // probeLedge clamps farDist to its probe extent, so on a deeper obstacle the
  // first guess can still sit over it. Step out until we are past it.
  while (ground.id === hit.id && ahead < maxAhead) {
    ahead += PLAYER_RADIUS * 0.75;
    toX = s.x + fx * ahead;
    toZ = s.z + fz * ahead;
    ground = world.groundBelow(toX, hit.topY + 0.05, toZ, PLAYER_RADIUS, PLAYER_HEIGHT_STAND);
  }
  // Still on top of it: this is not a vaultable prop, it is a platform. Let the
  // mantle handle it rather than inventing a destination.
  if (ground.id === hit.id) return false;

  // Land on whatever surface is under the exit point - the far side of a
  // cabinet is usually the roof deck. When there is nothing there (vaulting a
  // parapet off the edge of a roof) keep the obstacle's top and let gravity
  // take over.
  const toY = ground.y > -Infinity ? ground.y : hit.topY;

  // Scripted moves bypass collision, so the destination must be clear first.
  if (!isClear(world, toX, toY, toZ)) return false;

  // Size the arc against the DESTINATION, not the start: going up onto
  // something needs no extra hop, going over and down onto the deck needs
  // enough that the feet skim the top.
  const clearance = hit.topY - Math.max(s.y, toY);
  const speed = len2(s.vx, s.vz);
  beginScripted(
    p,
    s,
    'vault',
    toX,
    toY,
    toZ,
    VAULT_DURATION,
    Math.max(0.12, clearance * 0.9 + 0.12),
    speed * VAULT_SPEED_KEEP,
  );
  events.push({ type: 'vault' });
  return true;
}

function tryMantle(
  p: ParkourState,
  s: PlayerPhysicsState,
  world: CollisionWorld,
  fx: number,
  fz: number,
  events: PlayerEvent[],
): boolean {
  const hit = world.probeLedge(
    s.x,
    s.y,
    s.z,
    PLAYER_RADIUS,
    fx,
    fz,
    MANTLE_REACH,
    MANTLE_MIN_HEIGHT,
    MANTLE_MAX_HEIGHT,
    PLAYER_HEIGHT_STAND,
    ledge,
  );
  if (hit === null) return false;

  // End up standing a little way in from the edge.
  const ahead = hit.nearDist + PLAYER_RADIUS + MANTLE_STAND_IN;
  const toX = s.x + fx * ahead;
  const toZ = s.z + fz * ahead;
  if (!isClear(world, toX, hit.topY, toZ)) return false;

  beginScripted(p, s, 'mantle', toX, hit.topY, toZ, MANTLE_DURATION, MANTLE_ARC, MANTLE_EXIT_SPEED);
  events.push({ type: 'mantle' });
  return true;
}

function beginScripted(
  p: ParkourState,
  s: PlayerPhysicsState,
  mode: 'vault' | 'mantle',
  toX: number,
  toY: number,
  toZ: number,
  duration: number,
  arc: number,
  exitSpeed: number,
): void {
  p.mode = mode;
  p.fromX = s.x;
  p.fromY = s.y;
  p.fromZ = s.z;
  p.toX = toX;
  p.toY = toY;
  p.toZ = toZ;
  p.actionProgress = 0;
  p.actionDuration = duration;
  p.arc = arc;
  p.exitSpeed = exitSpeed;
  // A scripted move supersedes everything else.
  p.slideTime = 0;
  p.wallrunTime = 0;
  p.wallSide = 0;
  p.wallCoyote = 0;
}

function advanceScripted(
  p: ParkourState,
  s: PlayerPhysicsState,
  yaw: number,
  dt: number,
): void {
  p.actionProgress += dt / p.actionDuration;

  if (p.actionProgress >= 1) {
    s.x = p.toX;
    s.y = p.toY;
    s.z = p.toZ;
    // Restore momentum along the direction the player is facing *now*, so the
    // exit of a vault can be steered.
    s.vx = -Math.sin(yaw) * p.exitSpeed;
    s.vz = -Math.cos(yaw) * p.exitSpeed;
    s.vy = 0;
    p.mode = 'none';
    p.actionProgress = 0;
    return;
  }

  const px = s.x;
  const py = s.y;
  const pz = s.z;
  const t = p.actionProgress;

  // Smoothstep across the ground, so the move eases in and out instead of
  // snapping; a parabola on top of the vertical gives it the hop.
  const h = smoothstep(0, 1, t);
  s.x = lerp(p.fromX, p.toX, h);
  s.z = lerp(p.fromZ, p.toZ, h);
  // Climbing leads with the vertical (hands up first, then step over);
  // dropping trails it.
  const v = p.toY >= p.fromY ? Math.sin(t * Math.PI * 0.5) : h;
  s.y = lerp(p.fromY, p.toY, v) + p.arc * 4 * t * (1 - t);

  // Report the real velocity of the scripted path so the HUD, FOV and audio
  // keep reading a moving player.
  const inv = 1 / dt;
  s.vx = (s.x - px) * inv;
  s.vy = (s.y - py) * inv;
  s.vz = (s.z - pz) * inv;
  s.grounded = false;
  s.airTime = 0;
  // integrate() - the only place coyote decays - is skipped while a scripted
  // move owns the player, so decay it here. Otherwise the player exits a vault
  // in mid-air still holding a full coyote window and gets a free, full-height
  // jump out of nothing.
  if (s.coyote > 0) {
    s.coyote -= dt;
    if (s.coyote < 0) s.coyote = 0;
  }
}

/* ------------------------------------------------------------------ */
/* Shared helpers                                                      */
/* ------------------------------------------------------------------ */

/** Is there room to stand up where the player is right now? */
function hasHeadroom(world: CollisionWorld, s: PlayerPhysicsState): boolean {
  return !world.overlaps(
    s.x,
    s.y + CLEAR_LIFT,
    s.z,
    PLAYER_RADIUS,
    PLAYER_HEIGHT_STAND - CLEAR_LIFT,
  );
}

/** Could the player stand, un-stuck, at this destination? */
function isClear(world: CollisionWorld, x: number, y: number, z: number): boolean {
  return !world.overlaps(x, y + CLEAR_LIFT, z, PLAYER_RADIUS, PLAYER_HEIGHT_STAND - CLEAR_LIFT);
}

/** Unit wish direction from the movement keys, in world space. */
function buildWish(input: InputState, fx: number, fz: number): void {
  const f = (input.forward ? 1 : 0) - (input.back ? 1 : 0);
  const r = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (f === 0 && r === 0) {
    wish.x = 0;
    wish.z = 0;
    wish.len = 0;
    return;
  }
  // Right-hand side vector for this yaw.
  const x = fx * f - fz * r;
  const z = fz * f + fx * r;
  const len = len2(x, z);
  wish.x = x / len;
  wish.z = z / len;
  wish.len = len;
}
