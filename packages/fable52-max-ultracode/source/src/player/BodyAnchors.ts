/**
 * Where the things are that the hands touch: the spot on top of the obstacle being vaulted, the
 * edge of the ledge being climbed, the plane of the wall being run, and the body's own left
 * thigh, which a slide rests a hand on.
 *
 * The body is not given the collision world, only the player state, so these are worked out from
 * how the simulation moves the hull during each move:
 *  - a vault lifts the feet to just above the obstacle before the hull reaches it, so the obstacle
 *    top is the start height plus `moveHeight`, and its near edge is where the rise ends;
 *  - a mantle closes the gap to the face at a steady pace while it rises, then steps onto the
 *    ledge during the last MANTLE_OVER_TIME, so the gap is the closing speed times the rise time;
 *  - a wall run holds the hull against the wall, so the wall is half a hull width from its centre.
 * The thigh is not worked out at all: the legs write down where they have drawn it.
 */
import * as THREE from 'three';
import { yawForwardX, yawForwardZ } from '../core/math';
import type { PlayerState } from './PlayerTypes';
import { TUNING } from './Tuning';

/** The vault hand lands this far past the hull's leading face as the hull arrives over the obstacle. */
const VAULT_PLANT_AHEAD = TUNING.HULL_HALF_WIDTH + 0.08;
/** ...and this far to the left of the line the body travels. */
const VAULT_PLANT_SIDE = 0.17;
/** While the feet still climb faster than this, the obstacle has not been reached. */
const VAULT_RISE_MIN_SPEED = 0.5;
/** The hull is level with the crossing height once it is this close to it. */
const VAULT_LEVEL_TOLERANCE = 0.004;
/** Slower than this, the hull's motion says nothing about which way a move is heading. */
const HEADING_MIN_SPEED = 0.05;

export class BodyAnchors {
  // ---- vault
  /** True once a vault has given `vaultPlant` a meaning; it stays valid while the hand lets go. */
  vaultKnown = false;
  /** Where the left palm goes: on top of the obstacle, just past its near edge. World space. */
  readonly vaultPlant = new THREE.Vector3();
  /** Unit direction of the vault on the ground plane. */
  vaultDirX = 0;
  vaultDirZ = -1;
  private vaultTopY = 0;
  private vaultSettled = false;

  // ---- mantle
  mantleKnown = false;
  /** Point on the ledge's edge straight ahead of where the hull started, at the height of its top. */
  readonly mantleEdge = new THREE.Vector3();
  /** Unit direction from the player into the ledge (always along a world axis). */
  mantleInX = 0;
  mantleInZ = -1;

  // ---- wall run
  wallKnown = false;
  /** Unit normal of the wall, pointing away from it. */
  wallNormalX = 1;
  wallNormalZ = 0;
  /** The wall's surface is the plane normal . p = wallOffset. */
  wallOffset = 0;
  /** Unit direction of travel along the wall. */
  wallAlongX = 0;
  wallAlongZ = -1;

  // ---- the left thigh
  /** True once the legs have been drawn: the thigh below is then where this frame shows it. */
  thighKnown = false;
  /** The two joints of the left thigh as drawn. World space. */
  readonly thighHip = new THREE.Vector3();
  readonly thighKnee = new THREE.Vector3();
  /** Unit direction on the ground plane from the middle of the body out past its left leg. */
  thighOutX = -1;
  thighOutZ = 0;

  reset(): void {
    this.vaultKnown = false;
    this.mantleKnown = false;
    this.wallKnown = false;
    this.thighKnown = false;
  }

  /**
   * Call when a vault starts, with the state as it is after the vault's first tick.
   * `fallbackX/Z` is the direction to assume while the hull only moves straight up.
   */
  beginVault(state: Readonly<PlayerState>, height: number, fallbackX: number, fallbackZ: number): void {
    this.vaultKnown = true;
    this.vaultSettled = false;
    this.vaultTopY = state.prevPos.y + height;
    this.vaultDirX = fallbackX;
    this.vaultDirZ = fallbackZ;
    this.placeVaultPlant(state, 0);
    this.trackVault(state);
  }

  /** Call when a mantle starts, with the state as it is after the mantle's first tick. */
  beginMantle(state: Readonly<PlayerState>, height: number, duration: number): void {
    this.mantleKnown = true;
    const closingSpeed = Math.hypot(state.vel.x, state.vel.z);
    let inX: number;
    let inZ: number;
    if (closingSpeed > HEADING_MIN_SPEED) {
      inX = state.vel.x;
      inZ = state.vel.z;
    } else {
      // Already against the face: the ledge is the one the player is looking at.
      inX = yawForwardX(state.yaw);
      inZ = yawForwardZ(state.yaw);
    }
    // Ledge faces are axis-aligned, so the heading snaps to the nearest world axis.
    if (Math.abs(inX) >= Math.abs(inZ)) {
      this.mantleInX = Math.sign(inX);
      this.mantleInZ = 0;
    } else {
      this.mantleInX = 0;
      this.mantleInZ = Math.sign(inZ);
    }
    const riseTime = Math.max(duration - TUNING.MANTLE_OVER_TIME, 0);
    const gap = closingSpeed > HEADING_MIN_SPEED ? closingSpeed * riseTime : 0;
    const reach = gap + TUNING.HULL_HALF_WIDTH;
    this.mantleEdge.set(
      state.prevPos.x + this.mantleInX * reach,
      state.prevPos.y + height,
      state.prevPos.z + this.mantleInZ * reach,
    );
  }

  /** Call once per frame with the current state. */
  update(state: Readonly<PlayerState>): void {
    if (state.mode === 'vault' && this.vaultKnown) this.trackVault(state);
    if (state.mode === 'mantle' && this.mantleKnown) this.trackMantle(state);
    if (state.mode === 'wallrun' && state.wallSide !== 0) this.trackWall(state);
  }

  /**
   * Refines the plant point while the hull is still rising toward the obstacle, then freezes it.
   * The distance still to go is estimated from how long the rest of the climb will take at the
   * current pace; the estimate tightens as the hull closes in and is exact when the climb ends.
   */
  private trackVault(state: Readonly<PlayerState>): void {
    if (this.vaultSettled) return;
    const vel = state.vel;
    const speed = Math.hypot(vel.x, vel.z);
    if (speed > HEADING_MIN_SPEED) {
      this.vaultDirX = vel.x / speed;
      this.vaultDirZ = vel.z / speed;
    }
    const climbLeft = this.vaultTopY + TUNING.VAULT_CLEARANCE - state.pos.y;
    if (vel.y > VAULT_RISE_MIN_SPEED && climbLeft > VAULT_LEVEL_TOLERANCE) {
      this.placeVaultPlant(state, (speed * climbLeft) / vel.y);
    } else {
      this.vaultSettled = true;
    }
  }

  private placeVaultPlant(state: Readonly<PlayerState>, distanceToGo: number): void {
    const ahead = VAULT_PLANT_AHEAD + distanceToGo;
    // Left of the direction of travel (dx, dz) is (dz, -dx).
    this.vaultPlant.set(
      state.pos.x + this.vaultDirX * ahead + this.vaultDirZ * VAULT_PLANT_SIDE,
      this.vaultTopY,
      state.pos.z + this.vaultDirZ * ahead - this.vaultDirX * VAULT_PLANT_SIDE,
    );
  }

  /** While the body is still below the ledge the hull cannot be past its face: if it is, the face is further on. */
  private trackMantle(state: Readonly<PlayerState>): void {
    const edge = this.mantleEdge;
    if (state.pos.y >= edge.y - 0.02) return;
    const overshoot =
      (state.pos.x - edge.x) * this.mantleInX + (state.pos.z - edge.z) * this.mantleInZ + TUNING.HULL_HALF_WIDTH;
    if (overshoot > 0) {
      edge.x += this.mantleInX * overshoot;
      edge.z += this.mantleInZ * overshoot;
    }
  }

  private trackWall(state: Readonly<PlayerState>): void {
    this.wallKnown = true;
    this.wallNormalX = state.wallNormalX;
    this.wallNormalZ = state.wallNormalZ;
    this.wallOffset =
      state.pos.x * state.wallNormalX + state.pos.z * state.wallNormalZ - TUNING.HULL_HALF_WIDTH;
    // Travel is along the wall: the velocity with any part along the normal removed.
    const into = state.vel.x * state.wallNormalX + state.vel.z * state.wallNormalZ;
    const alongX = state.vel.x - state.wallNormalX * into;
    const alongZ = state.vel.z - state.wallNormalZ * into;
    const length = Math.hypot(alongX, alongZ);
    if (length > HEADING_MIN_SPEED) {
      this.wallAlongX = alongX / length;
      this.wallAlongZ = alongZ / length;
    }
  }
}
