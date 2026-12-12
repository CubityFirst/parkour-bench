import * as THREE from 'three';
import { CollisionWorld, SolidBox } from '../world/CollisionWorld';
import { PlayerPhysics, MoveInput, PHYSICS } from './PlayerPhysics';

const WALLRUN_MAX_TIME = 1.3;
const WALLRUN_MIN_SPEED = 4.2;
// Distance (from player center) used both to *find* a wall from open air and
// to confirm it's *still there* once collision has pinned the player flush
// against it (~HALF_WIDTH away). Must clear the pinned gap (~HALF_WIDTH) but
// stay short of punching through to the far side of the (thin) wall slab.
const WALLRUN_PROBE_DIST = PHYSICS.HALF_WIDTH + 0.45;
const WALLRUN_COOLDOWN = 0.28;
const WALL_JUMP_UP = 7.6;
const WALL_JUMP_AWAY = 6.2;

const VAULT_PROBE_DIST = 0.85;
const VAULT_DURATION = 0.3;
const VAULT_MAX_HEIGHT = 1.35;

const MANTLE_PROBE_DIST = 0.75;
const MANTLE_DURATION = 0.38;

/** Slab-method ray/AABB intersection; returns entry & exit distances along the ray, or null if it misses. */
function rayBoxIntersect(origin: THREE.Vector3, dir: THREE.Vector3, box: THREE.Box3): { tNear: number; tFar: number } | null {
  let tMin = -Infinity;
  let tMax = Infinity;
  const axes: ('x' | 'y' | 'z')[] = ['x', 'y', 'z'];
  for (const axis of axes) {
    const d = dir[axis];
    const o = origin[axis];
    const min = box.min[axis];
    const max = box.max[axis];
    if (Math.abs(d) < 1e-8) {
      if (o < min || o > max) return null;
      continue;
    }
    let t1 = (min - o) / d;
    let t2 = (max - o) / d;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }
  if (tMax < 0) return null;
  return { tNear: Math.max(tMin, 0), tFar: tMax };
}

interface VaultState {
  elapsed: number;
  duration: number;
  start: THREE.Vector3;
  end: THREE.Vector3;
  peakOffset: number;
  exitVelocity: THREE.Vector3;
}

export interface ParkourEvents {
  vaultPulse: number;
  wallRunTiltSign: number;
}

export class ParkourSystem {
  private wallRunTime = 0;
  private wallRunCooldown = 0;
  private activeWallSide: 1 | -1 = 1; // +1 = wall on player's right, -1 = wall on player's left

  private vault: VaultState | null = null;
  private mantle: VaultState | null = null;

  events: ParkourEvents = { vaultPulse: 0, wallRunTiltSign: 0 };

  constructor(private world: CollisionWorld, private physics: PlayerPhysics) {}

  reset() {
    this.wallRunTime = 0;
    this.wallRunCooldown = 0;
    this.vault = null;
    this.mantle = null;
    this.events = { vaultPulse: 0, wallRunTiltSign: 0 };
  }

  /** Call once per fixed tick, BEFORE physics.fixedUpdate(). */
  preStep(dt: number, input: MoveInput) {
    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);
    this.events.vaultPulse = Math.max(0, this.events.vaultPulse - dt * 3);

    if (input.slideHeld) this.physics.requestSlide(input);
    else this.physics.releaseSlide();

    if (this.physics.isWallRunning) {
      this.updateActiveWallRun(dt, input);
    } else if (!this.physics.vaulting && !this.physics.mantling) {
      this.tryStartWallRun(input);
    }

    if (!this.physics.vaulting && !this.physics.mantling) {
      // Ledge recovery is automatic (no key): it only fires when the player is
      // airborne and genuinely falls just short of a ledge they're running at.
      this.tryMantle(input);
    }
    if (input.vaultPressed && !this.physics.vaulting && !this.physics.mantling) {
      this.tryVault(input);
    }
  }

  /** Call once per fixed tick, AFTER physics.fixedUpdate(). Drives vault/mantle tweens. */
  postStep(dt: number) {
    if (this.vault) this.stepTween(this.vault, dt, () => (this.physics.vaulting = false));
    if (this.mantle) this.stepTween(this.mantle, dt, () => (this.physics.mantling = false));
  }

  private stepTween(state: VaultState, dt: number, onDone: () => void) {
    state.elapsed += dt;
    const t = Math.min(1, state.elapsed / state.duration);
    const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    const pos = new THREE.Vector3().lerpVectors(state.start, state.end, eased);
    pos.y += Math.sin(Math.PI * t) * state.peakOffset;
    this.physics.position.copy(pos);
    if (t >= 1) {
      this.physics.velocity.copy(state.exitVelocity);
      onDone();
      if (state === this.vault) this.vault = null;
      if (state === this.mantle) this.mantle = null;
    }
  }

  // ---------------- Wall Run ----------------

  private tryStartWallRun(input: MoveInput) {
    if (this.physics.onGround) return;
    if (this.physics.isSliding) return;
    if (this.wallRunCooldown > 0) return;
    if (this.physics.horizontalSpeed < WALLRUN_MIN_SPEED) return;

    const { right } = this.physics.getBasis();
    const forwardDir = this.movementDir();

    for (const side of [1, -1] as const) {
      const probePos = this.physics.position.clone();
      probePos.y += this.physics.currentHeight * 0.55;
      probePos.addScaledVector(right, side * WALLRUN_PROBE_DIST);
      const hit = this.findWallRunSurfaceAt(probePos);
      if (!hit) continue;

      const normal = right.clone().multiplyScalar(-side);
      const tangentRaw = forwardDir.clone().projectOnPlane(normal).normalize();
      if (tangentRaw.lengthSq() < 0.001) continue;
      const vel2 = new THREE.Vector3(this.physics.velocity.x, 0, this.physics.velocity.z);
      if (vel2.lengthSq() > 0.01 && tangentRaw.dot(vel2) < 0) tangentRaw.negate();

      this.physics.startWallRun(normal, tangentRaw);
      this.activeWallSide = side;
      this.wallRunTime = 0;
      return;
    }
  }

  private updateActiveWallRun(dt: number, input: MoveInput) {
    this.wallRunTime += dt;
    this.events.wallRunTiltSign = this.activeWallSide;

    const { right } = this.physics.getBasis();
    const probePos = this.physics.position.clone();
    probePos.y += this.physics.currentHeight * 0.55;
    probePos.addScaledVector(right, this.activeWallSide * WALLRUN_PROBE_DIST);
    const stillValid = !!this.findWallRunSurfaceAt(probePos);

    const shouldEnd =
      this.wallRunTime >= WALLRUN_MAX_TIME ||
      this.physics.onGround ||
      !stillValid ||
      this.physics.horizontalSpeed < WALLRUN_MIN_SPEED * 0.5;

    if (input.jumpPressed) {
      const impulse = this.physics.wallRunNormal
        .clone()
        .multiplyScalar(WALL_JUMP_AWAY)
        .add(new THREE.Vector3(0, WALL_JUMP_UP, 0));
      this.physics.wallJump(impulse);
      this.wallRunCooldown = WALLRUN_COOLDOWN;
      this.events.wallRunTiltSign = 0;
      return;
    }

    if (shouldEnd) {
      this.physics.endWallRun();
      this.wallRunCooldown = WALLRUN_COOLDOWN;
      this.events.wallRunTiltSign = 0;
    }
  }

  private findWallRunSurfaceAt(point: THREE.Vector3): SolidBox | null {
    const nearby = this.world.queryNearby(point, 0.3);
    for (const s of nearby) {
      if (s.wallrun && this.pointNearBox(point, s.box)) return s;
    }
    return null;
  }

  /** Any solid at `point`, excluding vault props — used for ledge/mantle detection. */
  private findLedgeWallAt(point: THREE.Vector3): SolidBox | null {
    const nearby = this.world.queryNearby(point, 0.3);
    for (const s of nearby) {
      if (!s.vaultable && this.pointNearBox(point, s.box)) return s;
    }
    return null;
  }

  private pointNearBox(point: THREE.Vector3, b: THREE.Box3): boolean {
    const m = 0.05;
    return (
      point.x >= b.min.x - m && point.x <= b.max.x + m &&
      point.y >= b.min.y - m && point.y <= b.max.y + m &&
      point.z >= b.min.z - m && point.z <= b.max.z + m
    );
  }

  private movementDir(): THREE.Vector3 {
    const vel2 = new THREE.Vector3(this.physics.velocity.x, 0, this.physics.velocity.z);
    if (vel2.lengthSq() > 0.25) return vel2.normalize();
    return this.physics.getBasis().forward;
  }

  // ---------------- Vault ----------------

  private tryVault(input: MoveInput): boolean {
    if (!this.physics.onGround) return false;
    if (this.physics.horizontalSpeed < 1.5) return false;

    const dir = this.movementDir();
    const origin = this.physics.position.clone();
    origin.y += 0.5;

    let best: { box: THREE.Box3; tFar: number } | null = null;
    for (const s of this.world.queryNearby(origin, VAULT_PROBE_DIST + 1)) {
      if (!s.vaultable) continue;
      const hit = rayBoxIntersect(origin, dir, s.box);
      if (!hit) continue;
      if (hit.tNear > VAULT_PROBE_DIST) continue;
      if (s.box.max.y - this.physics.position.y > VAULT_MAX_HEIGHT) continue;
      if (!best || hit.tNear < best.tFar) best = { box: s.box, tFar: hit.tFar };
    }
    if (!best) return false;

    const start = this.physics.position.clone();
    const exitDist = best.tFar + PHYSICS.HALF_WIDTH + 0.25;
    const end = start.clone().addScaledVector(dir, exitDist);
    end.y = start.y;
    const peakOffset = Math.max(0, best.box.max.y - start.y) + 0.25;

    const speed = Math.max(this.physics.horizontalSpeed, PHYSICS.WALK_SPEED);
    this.vault = {
      elapsed: 0,
      duration: VAULT_DURATION,
      start,
      end,
      peakOffset,
      exitVelocity: dir.clone().multiplyScalar(speed),
    };
    this.physics.vaulting = true;
    this.events.vaultPulse = 1;
    return true;
  }

  // ---------------- Ledge Mantle ----------------

  private tryMantle(_input: MoveInput): boolean {
    if (this.physics.onGround) return false;

    const dir = this.movementDir();
    const feet = this.physics.position;

    const chestPoint = feet.clone().addScaledVector(dir, MANTLE_PROBE_DIST);
    chestPoint.y += this.physics.currentHeight * 0.6;
    const headPoint = feet.clone().addScaledVector(dir, MANTLE_PROBE_DIST);
    headPoint.y += this.physics.currentHeight + 0.15;

    const chestBlocked = !!this.findLedgeWallAt(chestPoint);
    if (!chestBlocked) return false;
    const headBlocked = !!this.findLedgeWallAt(headPoint);
    if (headBlocked) return false;

    // Find a floor top beneath the clear head point, within mantle reach.
    const downOrigin = feet.clone().addScaledVector(dir, MANTLE_PROBE_DIST);
    downOrigin.y = feet.y + 2.3;
    let ledgeY: number | null = null;
    for (const s of this.world.queryNearby(downOrigin, 2.5)) {
      const b = s.box;
      if (downOrigin.x < b.min.x - 0.1 || downOrigin.x > b.max.x + 0.1) continue;
      if (downOrigin.z < b.min.z - 0.1 || downOrigin.z > b.max.z + 0.1) continue;
      if (b.max.y > downOrigin.y) continue;
      if (b.max.y < feet.y + 0.05 || b.max.y > feet.y + 2.1) continue;
      if (ledgeY === null || b.max.y > ledgeY) ledgeY = b.max.y;
    }
    if (ledgeY === null) return false;

    const start = feet.clone();
    const end = feet.clone().addScaledVector(dir, MANTLE_PROBE_DIST + 0.4);
    end.y = ledgeY;
    const peakOffset = Math.max(0.1, ledgeY - feet.y) * 0.3;

    this.mantle = {
      elapsed: 0,
      duration: MANTLE_DURATION,
      start,
      end,
      peakOffset,
      exitVelocity: dir.clone().multiplyScalar(PHYSICS.WALK_SPEED * 0.7),
    };
    this.physics.mantling = true;
    return true;
  }
}
