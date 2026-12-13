/* ============================================================================
   ParkourSystem — detection layer for the advanced moves.

   These are pure, side-effect-free queries that wrap CollisionWorld with the
   parkour tuning constants. PlayerPhysics consumes them to decide when to start
   a wall-run, vault, or ledge mantle. Keeping detection here keeps the physics
   stepper focused on simulation.
   ========================================================================== */

import { Vector3 } from 'three';
import type { CollisionWorld, WorldBox } from '../world/CollisionWorld';
import { rightVec } from './movement';
import {
  PLAYER_RADIUS, WALLRUN_DETECT, WALLRUN_MIN_WALL_HEIGHT,
  VAULT_REACH, VAULT_MIN_HEIGHT, VAULT_MAX_HEIGHT, VAULT_CLEARANCE,
  MANTLE_REACH_FWD, MANTLE_REACH_UP, STAND_HEIGHT,
} from '../game/constants';

export interface WallDetection {
  side: -1 | 1;        // -1 = wall on the player's left, +1 = on the right
  normal: Vector3;     // outward normal, toward the player
}

export interface VaultDetection {
  box: WorldBox;
  landing: Vector3;    // feet target just past the obstacle
}

const _right = new Vector3();
const _left = new Vector3();

/** Probe both sides for a runnable wall; prefer the nearer side. */
export function detectWall(
  world: CollisionWorld, pos: Vector3, height: number, yaw: number, extraReach = 0,
): WallDetection | null {
  rightVec(yaw, _right);
  _left.set(-_right.x, 0, -_right.z);
  const atH = height * 0.55;
  const reach = WALLRUN_DETECT + extraReach;

  const hitR = world.sampleWall(pos, _right, reach, WALLRUN_MIN_WALL_HEIGHT, atH);
  if (hitR) return { side: 1, normal: hitR.normal };
  const hitL = world.sampleWall(pos, _left, reach, WALLRUN_MIN_WALL_HEIGHT, atH);
  if (hitL) return { side: -1, normal: hitL.normal };
  return null;
}

/** Find a vaultable obstacle in front and compute the landing spot beyond it. */
export function detectVault(
  world: CollisionWorld, pos: Vector3, forward: Vector3,
): VaultDetection | null {
  const hit = world.sampleVault(
    pos, forward, PLAYER_RADIUS, VAULT_REACH,
    VAULT_MIN_HEIGHT, VAULT_MAX_HEIGHT, VAULT_CLEARANCE,
  );
  if (!hit) return null;
  return { box: hit.box, landing: hit.landing };
}

/** Find a mantleable ledge in front (ledge recovery). */
export function detectLedge(
  world: CollisionWorld, pos: Vector3, forward: Vector3,
): Vector3 | null {
  return world.sampleLedge(
    pos, forward, PLAYER_RADIUS, MANTLE_REACH_FWD, MANTLE_REACH_UP, STAND_HEIGHT,
  );
}
