import * as THREE from 'three';
import { CollisionWorld, WorldBox } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';

export interface WallRunCandidate {
  box: WorldBox;
  normal: THREE.Vector3; // points away from the wall, into the playable space
  distance: number;
}

export interface VaultCandidate {
  box: WorldBox;
  topY: number;
}

/**
 * Pure detection helpers for the special parkour moves (wall-run surfaces,
 * vaultable obstacles, mantle-able ledges). These do not hold any player
 * state themselves -- PlayerController owns the state machine and calls
 * into these helpers every physics tick.
 */
export class ParkourSystem {
  /** Looks for a wall-run-tagged surface close to the player's left or right side. */
  static findWallRunSurface(
    position: THREE.Vector3,
    height: number,
    forward: THREE.Vector3,
    world: CollisionWorld,
    maxDist = 0.9
  ): WallRunCandidate | null {
    const checkHeight = position.y + height * 0.5;
    let best: WallRunCandidate | null = null;

    for (const b of world.boxesOfTag('wallrun')) {
      if (checkHeight < b.min.y || checkHeight > b.max.y) continue;

      // Distance from player center to the box along the box's normal axis.
      const normal = b.normal ?? new THREE.Vector3(0, 0, 1);
      let dist: number;
      if (Math.abs(normal.x) > Math.abs(normal.z)) {
        const wallX = normal.x > 0 ? b.min.x : b.max.x;
        dist = Math.abs(position.x - wallX);
        if (position.z < b.min.z - 0.4 || position.z > b.max.z + 0.4) continue;
      } else {
        const wallZ = normal.z > 0 ? b.min.z : b.max.z;
        dist = Math.abs(position.z - wallZ);
        if (position.x < b.min.x - 0.4 || position.x > b.max.x + 0.4) continue;
      }

      if (dist <= maxDist && (!best || dist < best.distance)) {
        best = { box: b, normal: normal.clone(), distance: dist };
      }
    }
    return best;
  }

  /** Looks for a low obstacle directly ahead of the player that can be vaulted. */
  static findVaultObstacle(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    world: CollisionWorld,
    physics: PlayerPhysics,
    reach = 1.1
  ): VaultCandidate | null {
    const probe = position.clone().addScaledVector(forward, reach);
    const probeMin = new THREE.Vector3(probe.x - physics.halfWidth, position.y, probe.z - physics.halfWidth);
    const probeMax = new THREE.Vector3(probe.x + physics.halfWidth, position.y + 1.1, probe.z + physics.halfWidth);

    for (const b of world.boxesOfTag('vault')) {
      if (CollisionWorld.overlaps(probeMin, probeMax, b.min, b.max)) {
        const obstacleHeight = b.max.y - position.y;
        if (obstacleHeight > 0.1 && obstacleHeight < 1.3) {
          // Make sure there's room to land on the far side / on top.
          return { box: b, topY: b.max.y };
        }
      }
    }
    return null;
  }

  /**
   * Looks for a ledge the player can mantle onto: a floor box whose top
   * surface is slightly above the player's current chest height, with the
   * player pressed close against its side (i.e. hanging just below the
   * rooftop edge after a jump falls short).
   */
  static findMantleLedge(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    world: CollisionWorld,
    physics: PlayerPhysics
  ): { topY: number } | null {
    const probe = position.clone().addScaledVector(forward, 0.6);
    for (const b of world.boxesOfTag('floor')) {
      const ledgeHeight = b.max.y - position.y;
      if (ledgeHeight < 0.1 || ledgeHeight > 1.4) continue;
      const withinX = probe.x > b.min.x - physics.halfWidth && probe.x < b.max.x + physics.halfWidth;
      const withinZ = probe.z > b.min.z - physics.halfWidth && probe.z < b.max.z + physics.halfWidth;
      if (withinX && withinZ) {
        // Make sure there is headroom above the ledge top to stand.
        if (physics.canStandAt(new THREE.Vector3(position.x, b.max.y + 0.05, position.z), physics.standHeight, world)) {
          return { topY: b.max.y };
        }
      }
    }
    return null;
  }
}
