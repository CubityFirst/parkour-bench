/**
 * PlayerPhysics - the player's collision hull and its swept movement.
 *
 * The hull is an AABB (0.6 m wide, 1.8 m tall standing / 0.85 m sliding) whose origin is the
 * centre of its bottom face. Movement is resolved one axis at a time (X, Z, then Y) in small
 * sub-steps so that even at terminal velocity the hull can never skip over a wall or floor:
 *
 *   - each sub-step moves at most MAX_SUBSTEP metres on any axis (< half the hull width),
 *   - after moving along an axis the hull is pushed back out of whatever it overlapped,
 *   - a low lip (<= PLAYER.stepHeight) is stepped onto instead of blocking when grounded,
 *   - if the hull ever ends up inside geometry (respawn on a prop, bad teleport) it is
 *     pushed out along the axis of least penetration so it can never get stuck.
 *
 * It knows nothing about input or parkour moves - those live in PlayerController / ParkourSystem.
 */
import * as THREE from 'three';
import { PLAYER } from '../config';
import type { AABB } from '../types';
import { CollisionWorld, EPS, type SolidBox } from '../world/CollisionWorld';

/** Largest distance covered by a single collision sub-step (m). Must stay below the hull half-width. */
const MAX_SUBSTEP = 0.18;
/** How far below the feet a surface still counts as "standing on it". */
const GROUND_PROBE = 0.05;

export class PlayerPhysics {
  /** Feet position: centre of the hull's bottom face. */
  readonly pos = new THREE.Vector3();
  readonly vel = new THREE.Vector3();
  hullHeight: number = PLAYER.standHeight;
  grounded = false;
  /** Top of the surface we stand on (valid while grounded). */
  groundY = 0;

  /* Results of the most recent move() call. */
  /** Downward speed (m/s, positive) when the hull hit a floor this step; 0 otherwise. */
  landedImpact = 0;
  blockedX = false;
  blockedZ = false;
  hitCeiling = false;

  private readonly hull: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  private readonly probeBox: AABB = { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 };
  private readonly hits: SolidBox[] = [];

  constructor(private readonly world: CollisionWorld) {}

  /** Teleport (does not touch velocity). Resolves any penetration and refreshes ground state. */
  setPosition(x: number, y: number, z: number): void {
    this.pos.set(x, y, z);
    this.depenetrate();
    this.updateGrounded();
  }

  /** Change hull height keeping the feet fixed. Callers must check canFit() before growing. */
  setHullHeight(h: number): void {
    this.hullHeight = h;
  }

  /** True if a hull of the given height fits at the current position without touching anything. */
  canFit(height: number): boolean {
    this.fillHull(this.pos.x, this.pos.y, this.pos.z, height, 0.0);
    return this.world.isFree(this.hull);
  }

  /** True if a hull of the given height fits at an arbitrary position (shrunk slightly for tolerance). */
  fitsAt(x: number, y: number, z: number, height: number, shrink = 0.02): boolean {
    this.fillHull(x, y, z, height, shrink);
    return this.world.isFree(this.hull);
  }

  /**
   * Advance the hull by vel * dt with collision. `canStep` enables automatic stepping onto
   * low lips (only used while walking on the ground).
   */
  move(dt: number, canStep: boolean): void {
    this.landedImpact = 0;
    this.blockedX = false;
    this.blockedZ = false;
    this.hitCeiling = false;

    // Rescue the hull if something (spawn, mantle end, moving the hull) left it inside a solid.
    this.depenetrate();

    const v = this.vel;
    const maxDisp = Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) * dt;
    const steps = Math.max(1, Math.ceil(maxDisp / MAX_SUBSTEP));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      const dx = v.x * h;
      if (dx !== 0) {
        this.pos.x += dx;
        this.resolveHorizontal(true, dx, canStep);
      }
      const dz = v.z * h;
      if (dz !== 0) {
        this.pos.z += dz;
        this.resolveHorizontal(false, dz, canStep);
      }
      const dy = v.y * h;
      if (dy !== 0) {
        this.pos.y += dy;
        this.resolveVertical(dy);
      }
    }
    this.updateGrounded();
  }

  /** Recompute `grounded` / `groundY` from the world (no movement). */
  updateGrounded(): void {
    const p = this.probeBox;
    p.minX = this.pos.x - PLAYER.halfWidth + 0.02;
    p.maxX = this.pos.x + PLAYER.halfWidth - 0.02;
    p.minZ = this.pos.z - PLAYER.halfWidth + 0.02;
    p.maxZ = this.pos.z + PLAYER.halfWidth - 0.02;
    p.minY = this.pos.y - GROUND_PROBE;
    p.maxY = this.pos.y + EPS * 2;
    const hits = this.world.query(p, this.hits);
    let top = -Infinity;
    for (let i = 0; i < hits.length; i++) {
      if (hits[i].maxY > top) top = hits[i].maxY;
    }
    // A rising hull (jump take-off) is never "grounded", even while still touching the floor.
    this.grounded = hits.length > 0 && this.vel.y <= 0.5;
    if (this.grounded) this.groundY = top;
  }

  /** Vertical distance from the feet down to the nearest surface (Infinity if none within `maxDrop`). */
  distanceToGround(maxDrop: number): number {
    const g = this.world.groundHeight(
      {
        minX: this.pos.x - PLAYER.halfWidth + 0.02,
        maxX: this.pos.x + PLAYER.halfWidth - 0.02,
        minZ: this.pos.z - PLAYER.halfWidth + 0.02,
        maxZ: this.pos.z + PLAYER.halfWidth - 0.02,
        minY: 0,
        maxY: 0,
      },
      this.pos.y,
      maxDrop,
    );
    return g === null ? Infinity : this.pos.y - g;
  }

  /* ---------------------------------------------------------------------- */

  private fillHull(x: number, y: number, z: number, height: number, shrink: number): void {
    const hw = PLAYER.halfWidth - shrink;
    const hl = this.hull;
    hl.minX = x - hw;
    hl.maxX = x + hw;
    hl.minZ = z - hw;
    hl.maxZ = z + hw;
    hl.minY = y + shrink * 0.5;
    hl.maxY = y + height - shrink * 0.5;
  }

  private overlapping(): SolidBox[] {
    this.fillHull(this.pos.x, this.pos.y, this.pos.z, this.hullHeight, 0);
    return this.world.query(this.hull, this.hits);
  }

  private resolveHorizontal(isX: boolean, delta: number, canStep: boolean): void {
    let boxes = this.overlapping();
    if (boxes.length === 0) return;

    if (canStep) {
      let maxTop = -Infinity;
      for (let i = 0; i < boxes.length; i++) maxTop = Math.max(maxTop, boxes[i].maxY);
      const rise = maxTop - this.pos.y;
      if (rise > EPS && rise <= PLAYER.stepHeight) {
        const oldY = this.pos.y;
        this.pos.y = maxTop;
        if (this.overlapping().length === 0) return; // stepped up onto the lip
        this.pos.y = oldY;
        boxes = this.overlapping();
      }
    }

    const hw = PLAYER.halfWidth;
    if (isX) {
      if (delta > 0) {
        let limit = Infinity;
        for (let i = 0; i < boxes.length; i++) limit = Math.min(limit, boxes[i].minX);
        this.pos.x = limit - hw;
      } else {
        let limit = -Infinity;
        for (let i = 0; i < boxes.length; i++) limit = Math.max(limit, boxes[i].maxX);
        this.pos.x = limit + hw;
      }
      this.vel.x = 0;
      this.blockedX = true;
    } else {
      if (delta > 0) {
        let limit = Infinity;
        for (let i = 0; i < boxes.length; i++) limit = Math.min(limit, boxes[i].minZ);
        this.pos.z = limit - hw;
      } else {
        let limit = -Infinity;
        for (let i = 0; i < boxes.length; i++) limit = Math.max(limit, boxes[i].maxZ);
        this.pos.z = limit + hw;
      }
      this.vel.z = 0;
      this.blockedZ = true;
    }
  }

  private resolveVertical(delta: number): void {
    const boxes = this.overlapping();
    if (boxes.length === 0) return;

    if (delta < 0) {
      // Moving down: land on the highest surface we sank into.
      let top = -Infinity;
      for (let i = 0; i < boxes.length; i++) top = Math.max(top, boxes[i].maxY);
      this.pos.y = top;
      if (this.vel.y < 0) {
        this.landedImpact = Math.max(this.landedImpact, -this.vel.y);
        this.vel.y = 0;
      }
    } else {
      // Moving up: bump the head on the lowest ceiling.
      let bottom = Infinity;
      for (let i = 0; i < boxes.length; i++) bottom = Math.min(bottom, boxes[i].minY);
      this.pos.y = bottom - this.hullHeight;
      if (this.vel.y > 0) this.vel.y = 0;
      this.hitCeiling = true;
    }
  }

  /**
   * Safety net: if the hull overlaps solids, push it out along the axis of least penetration.
   * Normal movement never produces overlap, so this only triggers after teleports / path ends.
   */
  private depenetrate(): void {
    for (let iter = 0; iter < 6; iter++) {
      const boxes = this.overlapping();
      if (boxes.length === 0) return;
      const b = boxes[0];
      const hl = this.hull;
      const pushes = [
        { axis: 0, amount: b.maxX - hl.minX }, // +X
        { axis: 1, amount: -(hl.maxX - b.minX) }, // -X
        { axis: 2, amount: b.maxZ - hl.minZ }, // +Z
        { axis: 3, amount: -(hl.maxZ - b.minZ) }, // -Z
        { axis: 4, amount: b.maxY - hl.minY }, // up
        { axis: 5, amount: -(hl.maxY - b.minY) }, // down
      ];
      let best = pushes[0];
      for (const p of pushes) if (Math.abs(p.amount) < Math.abs(best.amount)) best = p;
      const a = best.amount + Math.sign(best.amount) * EPS * 2;
      if (best.axis <= 1) this.pos.x += a;
      else if (best.axis <= 3) this.pos.z += a;
      else this.pos.y += a;
    }
  }
}
