import * as THREE from 'three';
import type { CollisionWorld } from '../world/CollisionWorld';

export const PLAYER_RADIUS = 0.42;
export const STAND_HEIGHT = 1.78;
export const SLIDE_HEIGHT = 0.95;
export const EYE_OFFSET = 1.62;     // eyes relative to feet (standing)
export const EYE_OFFSET_SLIDE = 0.65;

export const GRAVITY = 28;
export const MAX_FALL_SPEED = 55;

export const WALK_SPEED = 5.2;
export const SPRINT_SPEED = 9.4;
export const AIR_ACCEL = 18;
export const GROUND_ACCEL = 65;
export const GROUND_FRICTION = 10;
export const AIR_FRICTION = 0.4;
export const SLIDE_FRICTION = 2.1;
export const SLIDE_MIN_SPEED = 3.5;
export const SLIDE_BOOST = 2.4;

export const JUMP_VELOCITY = 9.4;
export const JUMP_CUT_MULT = 0.45;
export const COYOTE_TIME = 0.12;
export const JUMP_BUFFER = 0.14;

export const WALLRUN_SPEED = 10;
export const WALLRUN_GRAVITY = 3.8;
export const WALLRUN_MIN_SPEED = 5.5;
export const WALLRUN_MAX_TIME = 1.6;
export const WALLRUN_JUMP_H = 7.6;
export const WALLRUN_JUMP_V = 7.4;
export const WALLRUN_COOLDOWN = 0.18;

export const VAULT_REACH = 0.55;
export const VAULT_MAX_H = 1.5;
export const MANTLE_MAX_H = 2.1;
export const VAULT_DURATION = 0.32;

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault';

export interface PlayerState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  mode: MoveMode;
  grounded: boolean;
  wasGrounded: boolean;
  height: number;
  radius: number;
  // Timers
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpHeld: boolean;
  slideTimer: number;
  wallRunTimer: number;
  wallRunCooldown: number;
  vaultTimer: number;
  vaultStart: THREE.Vector3;
  vaultEnd: THREE.Vector3;
  // Wall-run info
  wallNormal: THREE.Vector3;
  wallSide: -1 | 1;
  wallForward: THREE.Vector3;
  // Camera feedback accumulators
  landingImpact: number;        // decays, seeds landing dip
  cameraRoll: number;           // strafe-induced roll
  wallTilt: number;             // wall-run tilt target
  headBobPhase: number;
  // Stats
  distanceTravelled: number;
  speed: number;
  topSpeed: number;
  fellToDeath: boolean;
  // Input snapshot — set by controller before physics step
  inputForward: number;
  inputRight: number;
  wantJump: boolean;
  wantSlide: boolean;
  wantSprint: boolean;
  wantVault: boolean;
  yaw: number;
}

export function createState(spawnPos: THREE.Vector3, yaw: number): PlayerState {
  return {
    position: spawnPos.clone(),
    velocity: new THREE.Vector3(),
    mode: 'air',
    grounded: false,
    wasGrounded: false,
    height: STAND_HEIGHT,
    radius: PLAYER_RADIUS,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpHeld: false,
    slideTimer: 0,
    wallRunTimer: 0,
    wallRunCooldown: 0,
    vaultTimer: 0,
    vaultStart: new THREE.Vector3(),
    vaultEnd: new THREE.Vector3(),
    wallNormal: new THREE.Vector3(),
    wallSide: 1,
    wallForward: new THREE.Vector3(),
    landingImpact: 0,
    cameraRoll: 0,
    wallTilt: 0,
    headBobPhase: 0,
    distanceTravelled: 0,
    speed: 0,
    topSpeed: 0,
    fellToDeath: false,
    inputForward: 0,
    inputRight: 0,
    wantJump: false,
    wantSlide: false,
    wantSprint: false,
    wantVault: false,
    yaw: yaw,
  };
}

const _collOut = { grounded: false, groundY: -Infinity, ceilingHit: false, wallHits: [] as any[] };
const _tmpV1 = new THREE.Vector3();
const _tmpV2 = new THREE.Vector3();
const _tmpV3 = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _wish = new THREE.Vector3();

export function stepPhysics(
  st: PlayerState,
  world: CollisionWorld,
  dt: number,
  deathY: number
): void {
  if (st.mode === 'vault') return stepVault(st, dt);

  const prevPos = _tmpV3.copy(st.position);
  st.wasGrounded = st.grounded;

  // Build camera-relative movement basis from yaw.
  _forward.set(-Math.sin(st.yaw), 0, -Math.cos(st.yaw));
  _right.set(_forward.z, 0, -_forward.x); // right of forward (horizontal)

  // Wall-run handling (ends first, then regular movement if still active).
  if (st.mode === 'wallrun') {
    stepWallRun(st, world, dt);
  }

  // Timers advance always.
  st.coyoteTimer = Math.max(0, st.coyoteTimer - dt);
  st.jumpBufferTimer = Math.max(0, st.jumpBufferTimer - dt);
  st.wallRunCooldown = Math.max(0, st.wallRunCooldown - dt);

  // Begin wall-run attempt (airborne, moving fast).
  if (
    st.mode === 'air' &&
    st.wallRunCooldown === 0 &&
    horizontalSpeed(st.velocity) > WALLRUN_MIN_SPEED &&
    st.inputForward > 0.3
  ) {
    const wall = world.findWallNear(
      st.position,
      _tmpV1.set(st.radius, st.height / 2, st.radius),
      _forward,
      st.radius + 0.15
    );
    if (wall) {
      st.mode = 'wallrun';
      st.wallNormal.copy(wall.normal);
      st.wallSide = wall.side;
      // Wall-forward = projection of player's forward onto the wall plane.
      st.wallForward.copy(_forward).addScaledVector(wall.normal, -_forward.dot(wall.normal)).normalize();
      // Preserve horizontal momentum into wall-forward direction.
      const hs = horizontalSpeed(st.velocity);
      st.velocity.x = st.wallForward.x * hs;
      st.velocity.z = st.wallForward.z * hs;
      if (st.velocity.y < 0) st.velocity.y *= 0.3;
      st.wallRunTimer = 0;
    }
  }

  // Jump handling (ground/coyote and wall-run jumps).
  if (st.wantJump) {
    st.jumpBufferTimer = JUMP_BUFFER;
    st.wantJump = false;
  }

  if (st.mode === 'wallrun' && st.jumpBufferTimer > 0) {
    // Jump off wall: push away from wall + forward + up.
    const away = _tmpV1.copy(st.wallNormal);
    const fwd = _tmpV2.copy(st.wallForward);
    st.velocity.x = away.x * WALLRUN_JUMP_H + fwd.x * WALLRUN_JUMP_H * 0.9;
    st.velocity.z = away.z * WALLRUN_JUMP_H + fwd.z * WALLRUN_JUMP_H * 0.9;
    st.velocity.y = WALLRUN_JUMP_V;
    st.mode = 'air';
    st.wallRunCooldown = WALLRUN_COOLDOWN;
    st.jumpBufferTimer = 0;
  } else if (
    (st.mode === 'ground' || (st.mode === 'air' && st.coyoteTimer > 0)) &&
    st.jumpBufferTimer > 0
  ) {
    st.velocity.y = JUMP_VELOCITY;
    st.mode = 'air';
    st.grounded = false;
    st.jumpBufferTimer = 0;
    st.coyoteTimer = 0;
  } else if (st.mode === 'slide' && st.jumpBufferTimer > 0) {
    // Jump out of slide if we have headroom.
    const probe = _tmpV1.copy(st.position);
    const half = _tmpV2.set(st.radius, STAND_HEIGHT / 2, st.radius);
    if (world.hasHeadroom(probe, half)) {
      st.height = STAND_HEIGHT;
      st.velocity.y = JUMP_VELOCITY * 0.95;
      st.mode = 'air';
      st.slideTimer = 0;
      st.jumpBufferTimer = 0;
      st.coyoteTimer = 0;
    }
  }

  // Variable jump height: if the player releases jump during ascent, cut it.
  if (!st.jumpHeld && st.velocity.y > 0 && st.mode === 'air') {
    st.velocity.y *= 1 - (1 - JUMP_CUT_MULT) * dt * 6;
  }

  // Slide start/transition.
  if (st.wantSlide && st.mode === 'ground' && !st.wasGrounded) st.wantSlide = false;
  if (
    st.wantSlide &&
    (st.mode === 'ground' || st.mode === 'air') &&
    horizontalSpeed(st.velocity) > WALK_SPEED * 0.8
  ) {
    st.mode = 'slide';
    st.height = SLIDE_HEIGHT;
    st.slideTimer = 0;
    // Boost along current velocity direction.
    const hs = horizontalSpeed(st.velocity);
    if (hs > 0.01) {
      const boost = SLIDE_BOOST;
      st.velocity.x += (st.velocity.x / hs) * boost;
      st.velocity.z += (st.velocity.z / hs) * boost;
    }
    st.wantSlide = false;
  }

  if (st.mode === 'slide') {
    st.slideTimer += dt;
    const hs = horizontalSpeed(st.velocity);
    if (hs < SLIDE_MIN_SPEED || st.slideTimer > 1.8) {
      // Try to stand up.
      const probe = _tmpV1.copy(st.position);
      const half = _tmpV2.set(st.radius, STAND_HEIGHT / 2, st.radius);
      if (world.hasHeadroom(probe, half)) {
        st.height = STAND_HEIGHT;
        st.mode = st.grounded ? 'ground' : 'air';
        st.slideTimer = 0;
      }
    }
  }

  // Compute wish velocity from WASD.
  const wantSprint = st.wantSprint && st.mode !== 'slide';
  const maxSpeed =
    st.mode === 'slide' ? Math.max(horizontalSpeed(st.velocity), SLIDE_MIN_SPEED) :
    wantSprint ? SPRINT_SPEED : WALK_SPEED;

  _wish.set(0, 0, 0);
  _wish.addScaledVector(_forward, st.inputForward);
  _wish.addScaledVector(_right, st.inputRight);
  if (_wish.lengthSq() > 1) _wish.normalize();
  _wish.multiplyScalar(maxSpeed);

  // Apply acceleration (quake-style for air, strong for ground).
  const accel =
    st.mode === 'slide' ? 2 :
    st.grounded ? GROUND_ACCEL :
    AIR_ACCEL;

  const vxz = _tmpV1.set(st.velocity.x, 0, st.velocity.z);
  const delta = _tmpV2.copy(_wish).sub(vxz);
  const dSpeed = delta.length();
  if (dSpeed > 0.0001) {
    const step = Math.min(accel * dt, dSpeed);
    delta.multiplyScalar(step / dSpeed);
    st.velocity.x += delta.x;
    st.velocity.z += delta.z;
  }

  // Friction.
  if (st.mode === 'slide') {
    applyFriction(st.velocity, SLIDE_FRICTION, dt);
  } else if (st.grounded) {
    const wishMag = _wish.length();
    if (wishMag < 0.1) applyFriction(st.velocity, GROUND_FRICTION, dt);
    else applyFriction(st.velocity, GROUND_FRICTION * 0.25, dt);
  } else if (st.mode === 'air') {
    applyFriction(st.velocity, AIR_FRICTION, dt);
  }

  // Gravity.
  if (st.mode !== 'wallrun') {
    st.velocity.y -= GRAVITY * dt;
    if (st.velocity.y < -MAX_FALL_SPEED) st.velocity.y = -MAX_FALL_SPEED;
  }

  // Try vaulting if requested and grounded, or auto-mantle on walls.
  let vaultStarted = false;
  if (st.wantVault) {
    st.wantVault = false;
    vaultStarted = tryVaultOrMantle(st, world, _forward);
  } else if (st.mode === 'air' && st.velocity.y < 2 && st.inputForward > 0.3) {
    vaultStarted = tryMantleOnly(st, world, _forward);
  }

  if (vaultStarted) return;

  // Capture pre-integration vertical velocity for landing impact.
  const preVy = st.velocity.y;

  // Integrate position.
  st.position.addScaledVector(st.velocity, dt);

  // Resolve collisions.
  _collOut.grounded = false;
  _collOut.ceilingHit = false;
  _collOut.groundY = -Infinity;
  _collOut.wallHits.length = 0;

  world.resolve(
    st.position,
    _tmpV1.set(st.radius, st.height / 2, st.radius),
    st.velocity,
    _collOut
  );

  // Landing impact feedback: the harder the pre-impact fall velocity, the
  // bigger the camera dip. Scale into a 0..1 range.
  if (!st.wasGrounded && _collOut.grounded && preVy < -2) {
    const impact = THREE.MathUtils.clamp((-preVy - 2) / 15, 0, 1);
    st.landingImpact = Math.max(st.landingImpact, impact);
  }

  st.grounded = _collOut.grounded;

  if (st.grounded && st.mode === 'air') {
    st.mode = 'ground';
    st.coyoteTimer = 0;
  }
  if (!st.grounded && (st.mode === 'ground')) {
    st.mode = 'air';
    st.coyoteTimer = COYOTE_TIME;
  }

  // Wall-run continuation: if wall just vanished, exit.
  if (st.mode === 'wallrun') {
    const stillWall = world.findWallNear(
      st.position,
      _tmpV1.set(st.radius, st.height / 2, st.radius),
      st.wallForward,
      st.radius + 0.25
    );
    if (!stillWall || stillWall.side !== st.wallSide) {
      st.mode = 'air';
      st.wallRunCooldown = WALLRUN_COOLDOWN;
    } else {
      // Keep latest wall data.
      st.wallNormal.copy(stillWall.normal);
    }
  }

  // Track distance and speeds.
  const hs = horizontalSpeed(st.velocity);
  st.speed = hs;
  if (hs > st.topSpeed) st.topSpeed = hs;
  st.distanceTravelled += st.position.distanceTo(prevPos);

  // Camera feedback.
  const strafeAmt = THREE.MathUtils.clamp(_right.dot(_wish) / Math.max(maxSpeed, 0.1), -1, 1);
  const rollTarget = -strafeAmt * 0.04;
  st.cameraRoll = THREE.MathUtils.damp(st.cameraRoll, rollTarget, 8, dt);

  // Head-bob advances with ground speed.
  if (st.grounded && hs > 0.5 && st.mode !== 'slide') {
    const freq = wantSprint ? 9 : 6.5;
    st.headBobPhase += freq * dt;
  } else {
    st.headBobPhase *= 1 - Math.min(1, dt * 2);
  }

  st.landingImpact = Math.max(0, st.landingImpact - dt * 3);

  if (st.position.y < deathY) {
    st.fellToDeath = true;
  }
}

function stepWallRun(st: PlayerState, world: CollisionWorld, dt: number): void {
  st.wallRunTimer += dt;
  if (st.wallRunTimer > WALLRUN_MAX_TIME || st.inputForward < 0.1) {
    st.mode = 'air';
    st.wallRunCooldown = WALLRUN_COOLDOWN;
    // slight push away from wall when timing out
    st.velocity.addScaledVector(st.wallNormal, 2);
    return;
  }

  // Hold speed along wall-forward direction.
  st.velocity.x = st.wallForward.x * WALLRUN_SPEED;
  st.velocity.z = st.wallForward.z * WALLRUN_SPEED;

  // Reduced gravity while clinging.
  st.velocity.y -= WALLRUN_GRAVITY * dt;
  if (st.velocity.y < -6) st.velocity.y = -6;

  // Camera tilt target (positive = right side wall).
  st.wallTilt = THREE.MathUtils.damp(st.wallTilt, st.wallSide * 0.22, 10, dt);
}

function stepVault(st: PlayerState, dt: number): void {
  st.vaultTimer += dt;
  const t = Math.min(1, st.vaultTimer / VAULT_DURATION);
  // Ease out cubic for smooth landing.
  const k = 1 - Math.pow(1 - t, 3);
  const nx = THREE.MathUtils.lerp(st.vaultStart.x, st.vaultEnd.x, k);
  const ny = THREE.MathUtils.lerp(st.vaultStart.y, st.vaultEnd.y, k) + Math.sin(t * Math.PI) * 0.18;
  const nz = THREE.MathUtils.lerp(st.vaultStart.z, st.vaultEnd.z, k);
  st.position.set(nx, ny, nz);
  st.velocity.set(0, 0, 0);
  st.cameraRoll = THREE.MathUtils.damp(st.cameraRoll, 0, 5, dt);
  st.wallTilt = THREE.MathUtils.damp(st.wallTilt, 0, 5, dt);
  if (st.vaultTimer >= VAULT_DURATION) {
    st.mode = 'air';
    // Preserve a bit of forward momentum into the vault direction.
    const dir = _tmpV1.subVectors(st.vaultEnd, st.vaultStart);
    dir.y = 0;
    if (dir.lengthSq() > 0.001) {
      dir.normalize().multiplyScalar(SPRINT_SPEED * 0.8);
      st.velocity.x = dir.x;
      st.velocity.z = dir.z;
    }
  }
}

function tryVaultOrMantle(st: PlayerState, world: CollisionWorld, forward: THREE.Vector3): boolean {
  const reach = st.radius + VAULT_REACH;
  const maxH = st.mode === 'air' ? MANTLE_MAX_H : VAULT_MAX_H;
  const half = _tmpV1.set(st.radius, STAND_HEIGHT / 2, st.radius);
  const target = world.findVaultTarget(st.position, half, forward, reach, maxH);
  if (!target) return false;
  const end = _tmpV2
    .copy(st.position)
    .addScaledVector(forward, reach * 2.2);
  end.y = target.topY + 0.01;
  if (!world.hasHeadroom(end, half)) return false;
  st.vaultStart.copy(st.position);
  st.vaultEnd.copy(end);
  st.mode = 'vault';
  st.height = STAND_HEIGHT;
  st.vaultTimer = 0;
  return true;
}

function tryMantleOnly(st: PlayerState, world: CollisionWorld, forward: THREE.Vector3): boolean {
  const reach = st.radius + 0.45;
  const half = _tmpV1.set(st.radius, STAND_HEIGHT / 2, st.radius);
  const target = world.findVaultTarget(st.position, half, forward, reach, MANTLE_MAX_H);
  if (!target) return false;
  if (target.topY - st.position.y < 0.6) return false;
  const end = _tmpV2
    .copy(st.position)
    .addScaledVector(forward, reach * 2);
  end.y = target.topY + 0.01;
  if (!world.hasHeadroom(end, half)) return false;
  st.vaultStart.copy(st.position);
  st.vaultEnd.copy(end);
  st.mode = 'vault';
  st.height = STAND_HEIGHT;
  st.vaultTimer = 0;
  return true;
}

function horizontalSpeed(v: THREE.Vector3): number {
  return Math.sqrt(v.x * v.x + v.z * v.z);
}

function applyFriction(v: THREE.Vector3, coeff: number, dt: number): void {
  const hs = Math.sqrt(v.x * v.x + v.z * v.z);
  if (hs < 1e-4) return;
  const drop = hs * coeff * dt;
  const next = Math.max(0, hs - drop);
  const k = next / hs;
  v.x *= k;
  v.z *= k;
}
