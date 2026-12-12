import * as THREE from 'three';
import { PlayerPhysics, PHYSICS, MoveInput } from './PlayerPhysics';
import { CollisionWorld, SolidCollider, boxesOverlap } from '../world/CollisionWorld';
import { clamp } from '../utils/math';

export type ParkourAction = 'none' | 'wallrun' | 'vault' | 'mantle';

export interface ParkourEvents {
  wallRunStarted: boolean;
  wallRunEnded: boolean;
  wallRunSide: -1 | 0 | 1;
  vaultStarted: boolean;
  mantleStarted: boolean;
  justJumped: boolean;
  justLanded: boolean;
  landedImpactSpeed: number;
  justStartedSlide: boolean;
  justEndedSlide: boolean;
  hitWall: boolean;
}

function yawBasis(yaw: number) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  return { fx: -s, fz: -c, rx: c, rz: -s };
}

const WALLRUN_MIN_SPEED = 4.2;
const WALLRUN_PROBE = 0.6;
const WALLRUN_GRAVITY_SCALE = 0.16;
const WALLRUN_MAX_DURATION = 1.5;
const WALLRUN_MIN_AIR_TIME = 0.06;
const WALLRUN_REATTACH_COOLDOWN = 0.35;
const WALLRUN_JUMP_UP_SPEED = 9.8;
const WALLRUN_JUMP_OUTWARD = 5.5;
const WALLRUN_MAX_FALL = -4;
const WALLRUN_PROPULSION = 2.5;

const VAULT_PROBE_DIST = 0.85;
const VAULT_MIN_HEIGHT = 0.25;
const VAULT_MAX_HEIGHT = 1.2;
const VAULT_DURATION = 0.36;
const VAULT_TRAVEL = 2.0;
const VAULT_ARC_HEIGHT = 0.55;

const MANTLE_MIN_LEDGE = 0.15;
const MANTLE_MAX_LEDGE = 1.4;
const MANTLE_DURATION = 0.4;
const MANTLE_ARC_HEIGHT = 0.3;

function emptyEvents(): ParkourEvents {
  return {
    wallRunStarted: false, wallRunEnded: false, wallRunSide: 0,
    vaultStarted: false, mantleStarted: false,
    justJumped: false, justLanded: false, landedImpactSpeed: 0,
    justStartedSlide: false, justEndedSlide: false, hitWall: false,
  };
}

/** Drives the special traversal moves (wall running, vaulting, ledge mantling) on top of the
 *  baseline locomotion in PlayerPhysics. Only one of these actions is ever active at a time;
 *  everything else falls through to PlayerPhysics.integrate for normal run/jump/slide handling. */
export class ParkourSystem {
  action: ParkourAction = 'none';
  wallRunSide: -1 | 1 = 1;

  private wallRunTimer = 0;
  private wallRunNormal = new THREE.Vector3();
  private airTimer = 0;
  private wallRunCooldown = 0;

  private actionTimer = 0;
  private actionFrom = new THREE.Vector3();
  private actionTo = new THREE.Vector3();
  private actionHoldVelocity = new THREE.Vector3();

  constructor(private physics: PlayerPhysics) {}

  reset(): void {
    this.action = 'none';
    this.wallRunTimer = 0;
    this.airTimer = 0;
    this.wallRunCooldown = 0;
  }

  update(dt: number, input: MoveInput, world: CollisionWorld): ParkourEvents {
    const events = emptyEvents();

    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);
    this.airTimer = this.physics.grounded ? 0 : this.airTimer + dt;

    if (this.action === 'vault' || this.action === 'mantle') {
      this.updateScriptedAction(dt, events);
      return events;
    }

    if (this.action === 'wallrun') {
      this.updateWallRun(dt, input, world, events);
      return events;
    }

    if (input.vaultPressed) {
      const vaultBox = this.findVaultCandidate(world, input);
      if (vaultBox) {
        this.startVault(vaultBox, input, events);
        return events;
      }
    }

    const phy = this.physics.integrate(dt, input, world);
    events.justJumped = phy.justJumped;
    events.justLanded = phy.justLanded;
    events.landedImpactSpeed = phy.landedImpactSpeed;
    events.justStartedSlide = phy.justStartedSlide;
    events.justEndedSlide = phy.justEndedSlide;
    events.hitWall = phy.hitWall;

    if (phy.hitWall && phy.wallNormal && !this.physics.grounded) {
      const ledge = this.findMantleLedge(world, phy.wallNormal);
      if (ledge) {
        this.startMantle(ledge, events);
        return events;
      }
    }

    if (!this.physics.grounded && this.airTimer > WALLRUN_MIN_AIR_TIME && this.wallRunCooldown <= 0 &&
        this.physics.horizontalSpeed > WALLRUN_MIN_SPEED) {
      const found = this.findWallRunCandidate(world, input);
      if (found) {
        this.action = 'wallrun';
        this.wallRunSide = found.side;
        this.wallRunNormal.copy(found.normal);
        this.wallRunTimer = 0;
        events.wallRunStarted = true;
        events.wallRunSide = found.side;
      }
    }

    return events;
  }

  // ---------------------------------------------------------------- vault

  private findVaultCandidate(world: CollisionWorld, input: MoveInput): SolidCollider | null {
    const { fx, fz } = yawBasis(input.yaw);
    const r = this.physics.radius;
    const p = this.physics.position;
    const probeCenterX = p.x + fx * (r + VAULT_PROBE_DIST * 0.5);
    const probeCenterZ = p.z + fz * (r + VAULT_PROBE_DIST * 0.5);
    const halfX = Math.max(r * 1.2, Math.abs(fz) * (VAULT_PROBE_DIST * 0.5) + r);
    const halfZ = Math.max(r * 1.2, Math.abs(fx) * (VAULT_PROBE_DIST * 0.5) + r);
    const min = new THREE.Vector3(probeCenterX - halfX, p.y + VAULT_MIN_HEIGHT, probeCenterZ - halfZ);
    const max = new THREE.Vector3(probeCenterX + halfX, p.y + VAULT_MAX_HEIGHT, probeCenterZ + halfZ);

    let best: SolidCollider | null = null;
    let bestDist = Infinity;
    for (const s of world.solids) {
      if (s.kind !== 'vault') continue;
      if (!boxesOverlap(min, max, s.min, s.max)) continue;
      const cx = (s.min.x + s.max.x) / 2;
      const cz = (s.min.z + s.max.z) / 2;
      const d = (cx - p.x) ** 2 + (cz - p.z) ** 2;
      if (d < bestDist) { bestDist = d; best = s; }
    }
    return best;
  }

  private startVault(box: SolidCollider, input: MoveInput, events: ParkourEvents): void {
    const { fx, fz } = yawBasis(input.yaw);
    this.actionFrom.copy(this.physics.position);
    this.actionTo.set(this.physics.position.x + fx * VAULT_TRAVEL, this.physics.position.y, this.physics.position.z + fz * VAULT_TRAVEL);
    const speed = Math.max(this.physics.horizontalSpeed, PHYSICS.WALK_SPEED);
    this.actionHoldVelocity.set(fx * speed, 0, fz * speed);
    this.action = 'vault';
    this.actionTimer = 0;
    this.physics.velocity.set(0, 0, 0);
    events.vaultStarted = true;
  }

  // --------------------------------------------------------------- mantle

  private findMantleLedge(world: CollisionWorld, wallNormal: THREE.Vector3): { x: number; y: number; z: number } | null {
    const into = wallNormal.clone().multiplyScalar(-1);
    const r = this.physics.radius;
    const p = this.physics.position;
    const probeX = p.x + into.x * (r + 0.4);
    const probeZ = p.z + into.z * (r + 0.4);

    let best: SolidCollider | null = null;
    for (const s of world.solids) {
      if (s.kind !== 'ground' && s.kind !== 'vault') continue;
      if (probeX < s.min.x - 0.15 || probeX > s.max.x + 0.15) continue;
      if (probeZ < s.min.z - 0.15 || probeZ > s.max.z + 0.15) continue;
      const ledgeHeight = s.max.y - p.y;
      if (ledgeHeight < MANTLE_MIN_LEDGE || ledgeHeight > MANTLE_MAX_LEDGE) continue;

      const clearMin = new THREE.Vector3(probeX - r, s.max.y + 0.02, probeZ - r);
      const clearMax = new THREE.Vector3(probeX + r, s.max.y + PHYSICS.STAND_HEIGHT, probeZ + r);
      let clear = true;
      for (const s2 of world.solids) {
        if (boxesOverlap(clearMin, clearMax, s2.min, s2.max)) { clear = false; break; }
      }
      if (!clear) continue;
      if (!best || s.max.y > best.max.y) best = s;
    }
    if (!best) return null;
    return { x: probeX, y: best.max.y, z: probeZ };
  }

  private startMantle(ledge: { x: number; y: number; z: number }, events: ParkourEvents): void {
    this.actionFrom.copy(this.physics.position);
    this.actionTo.set(ledge.x, ledge.y, ledge.z);
    const dir = new THREE.Vector3(ledge.x - this.physics.position.x, 0, ledge.z - this.physics.position.z);
    if (dir.lengthSq() > 1e-5) dir.normalize();
    const speed = Math.max(this.physics.horizontalSpeed * 0.6, 2.5);
    this.actionHoldVelocity.set(dir.x * speed, 0, dir.z * speed);
    this.action = 'mantle';
    this.actionTimer = 0;
    this.physics.velocity.set(0, 0, 0);
    events.mantleStarted = true;
  }

  // ---------------------------------------------------- scripted playback

  private updateScriptedAction(dt: number, events: ParkourEvents): void {
    this.actionTimer += dt;
    const duration = this.action === 'vault' ? VAULT_DURATION : MANTLE_DURATION;
    const arcHeight = this.action === 'vault' ? VAULT_ARC_HEIGHT : MANTLE_ARC_HEIGHT;
    const t = clamp(this.actionTimer / duration, 0, 1);
    const eased = t * t * (3 - 2 * t);

    const pos = this.actionFrom.clone().lerp(this.actionTo, eased);
    pos.y += Math.sin(t * Math.PI) * arcHeight;
    this.physics.position.copy(pos);

    if (t >= 1) {
      this.physics.position.copy(this.actionTo);
      this.physics.velocity.copy(this.actionHoldVelocity);
      this.physics.grounded = false;
      this.action = 'none';
    }
  }

  // -------------------------------------------------------------- wallrun

  private findWallRunCandidate(world: CollisionWorld, input: MoveInput): { side: -1 | 1; normal: THREE.Vector3 } | null {
    const { rx, rz } = yawBasis(input.yaw);
    const p = this.physics.position;
    const r = this.physics.radius;

    for (const side of [1, -1] as const) {
      const probeX = p.x + rx * side * (r + WALLRUN_PROBE);
      const probeZ = p.z + rz * side * (r + WALLRUN_PROBE);
      for (const s of world.solids) {
        if (s.kind !== 'wallrun') continue;
        if (probeX < s.min.x || probeX > s.max.x || probeZ < s.min.z || probeZ > s.max.z) continue;
        if (p.y + 0.15 > s.max.y || p.y + this.physics.height - 0.15 < s.min.y) continue;
        const normal = new THREE.Vector3(-rx * side, 0, -rz * side);
        return { side, normal };
      }
    }
    return null;
  }

  private wallStillPresent(world: CollisionWorld, side: -1 | 1): boolean {
    const p = this.physics.position;
    const n = this.wallRunNormal;
    const probeX = p.x - n.x * (this.physics.radius + WALLRUN_PROBE + 0.1);
    const probeZ = p.z - n.z * (this.physics.radius + WALLRUN_PROBE + 0.1);
    for (const s of world.solids) {
      if (s.kind !== 'wallrun') continue;
      if (probeX < s.min.x || probeX > s.max.x || probeZ < s.min.z || probeZ > s.max.z) continue;
      if (p.y + 0.15 > s.max.y || p.y + this.physics.height - 0.15 < s.min.y) continue;
      return true;
    }
    return false;
  }

  private endWallRun(events: ParkourEvents, cooldown = WALLRUN_REATTACH_COOLDOWN): void {
    this.action = 'none';
    this.wallRunCooldown = cooldown;
    events.wallRunEnded = true;
  }

  private updateWallRun(dt: number, input: MoveInput, world: CollisionWorld, events: ParkourEvents): void {
    this.wallRunTimer += dt;

    if (input.jumpPressed) {
      const n = this.wallRunNormal;
      this.physics.velocity.x += n.x * WALLRUN_JUMP_OUTWARD;
      this.physics.velocity.z += n.z * WALLRUN_JUMP_OUTWARD;
      this.physics.velocity.y = WALLRUN_JUMP_UP_SPEED;
      this.endWallRun(events);
      events.justJumped = true;
      return;
    }

    if (this.wallRunTimer > WALLRUN_MAX_DURATION || !this.wallStillPresent(world, this.wallRunSide)) {
      this.endWallRun(events);
      const phy = this.physics.integrate(dt, input, world);
      events.justJumped = phy.justJumped;
      events.justLanded = phy.justLanded;
      events.landedImpactSpeed = phy.landedImpactSpeed;
      return;
    }

    const n = this.wallRunNormal;
    let tangentX = -n.z;
    let tangentZ = n.x;
    let tangentSpeed = this.physics.velocity.x * tangentX + this.physics.velocity.z * tangentZ;
    if (tangentSpeed < 0) { tangentX *= -1; tangentZ *= -1; tangentSpeed *= -1; }
    tangentSpeed = Math.max(tangentSpeed, WALLRUN_MIN_SPEED) + WALLRUN_PROPULSION * dt;
    this.physics.velocity.x = tangentX * tangentSpeed;
    this.physics.velocity.z = tangentZ * tangentSpeed;

    this.physics.velocity.y -= PHYSICS.GRAVITY * WALLRUN_GRAVITY_SCALE * dt;
    this.physics.velocity.y = Math.max(this.physics.velocity.y, WALLRUN_MAX_FALL);

    const preVy = this.physics.velocity.y;
    const result = this.physics.moveAndCollide(dt, world);

    if (this.physics.grounded) {
      events.justLanded = true;
      events.landedImpactSpeed = Math.max(0, -preVy);
      this.endWallRun(events, WALLRUN_REATTACH_COOLDOWN * 0.3);
    } else if (result.hitCeiling) {
      this.endWallRun(events);
    }
  }
}
