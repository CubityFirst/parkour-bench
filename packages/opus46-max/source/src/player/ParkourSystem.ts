import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export interface WallRunData {
  normal: THREE.Vector3;
  runDirection: THREE.Vector3;
  side: 'left' | 'right';
  box: { min: THREE.Vector3; max: THREE.Vector3 };
}

export interface VaultData {
  obstacleTop: number;
  targetPosition: THREE.Vector3;
}

export class ParkourSystem {
  detectWallRun(
    position: THREE.Vector3,
    velocity: THREE.Vector3,
    forward: THREE.Vector3,
    grounded: boolean,
    playerHeight: number,
    collision: CollisionWorld,
  ): WallRunData | null {
    if (grounded) return null;

    const hSpeed = Math.sqrt(velocity.x ** 2 + velocity.z ** 2);
    if (hSpeed < 5) return null;

    const checkPos = position.clone();
    checkPos.y += playerHeight * 0.5;

    const wall = collision.findNearbyWall(checkPos, forward, 2.0);
    if (!wall) return null;
    if (wall.box.type !== 'wallrun') return null;

    const midY = position.y + playerHeight * 0.5;
    if (midY < wall.box.min.y || midY > wall.box.max.y) return null;

    const normal = wall.box.wallNormal?.clone() || wall.normal.clone();

    const runDir = new THREE.Vector3()
      .crossVectors(new THREE.Vector3(0, 1, 0), normal)
      .normalize();
    if (runDir.dot(forward) < 0) runDir.negate();

    return {
      normal,
      runDirection: runDir,
      side: wall.side,
      box: { min: wall.box.min.clone(), max: wall.box.max.clone() },
    };
  }

  detectVault(
    position: THREE.Vector3,
    forward: THREE.Vector3,
    grounded: boolean,
    playerHeight: number,
    collision: CollisionWorld,
  ): VaultData | null {
    if (!grounded) return null;

    const origin = position.clone();
    origin.y += playerHeight * 0.4;

    const hit = collision.raycast(origin, forward, 2.0);
    if (!hit) return null;

    const obsHeight = hit.box.max.y - position.y;
    if (obsHeight > 1.4 || obsHeight < 0.2) return null;

    const targetPos = position.clone().add(forward.clone().multiplyScalar(3.5));
    targetPos.y = position.y;

    return {
      obstacleTop: hit.box.max.y,
      targetPosition: targetPos,
    };
  }
}
