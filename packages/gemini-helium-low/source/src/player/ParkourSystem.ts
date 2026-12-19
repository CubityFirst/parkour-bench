import * as THREE from 'three';
import { ColliderBox, CollisionWorld } from '../world/CollisionWorld';
import { PLAYER_CONSTANTS } from './PlayerPhysics';

export interface WallRunCandidate {
  box: ColliderBox;
  side: -1 | 1; // -1 = wall on left, +1 = wall on right
  normal: THREE.Vector3; // pointing away from wall toward player
  tangent: THREE.Vector3; // forward direction along the wall
}

export interface VaultCandidate {
  box: ColliderBox;
  targetPos: THREE.Vector3;
}

export class ParkourSystem {
  public detectWallRun(
    pos: THREE.Vector3,
    yaw: number,
    world: CollisionWorld,
    lastWallBox: ColliderBox | null
  ): WallRunCandidate | null {
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
    const probeDist = PLAYER_CONSTANTS.RADIUS + PLAYER_CONSTANTS.WALLRUN_DETECT_DIST;
    const midY = pos.y + 1.0;

    let best: WallRunCandidate | null = null;
    let bestDist = probeDist;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (b === lastWallBox) continue;
      if (b.tag === 'slide-ceiling') continue;
      // Only tall enough vertical walls
      if (b.maxY - b.minY < 2.2) continue;
      if (midY < b.minY + 0.3 || midY > b.maxY - 0.1) continue;

      // Check left & right probes
      for (const side of [-1, 1] as const) {
        const dir = side === 1 ? right : right.clone().negate();
        const px = pos.x + dir.x * probeDist;
        const pz = pos.z + dir.z * probeDist;
        const hitsX = px >= b.minX && px <= b.maxX;
        const hitsZ = pz >= b.minZ && pz <= b.maxZ;
        if (!hitsX || !hitsZ) continue;

        // Compute distance to closest face
        const dxMin = Math.abs(pos.x - b.minX);
        const dxMax = Math.abs(pos.x - b.maxX);
        const dzMin = Math.abs(pos.z - b.minZ);
        const dzMax = Math.abs(pos.z - b.maxZ);
        const minFace = Math.min(dxMin, dxMax, dzMin, dzMax);
        if (minFace >= bestDist) continue;

        const normal = new THREE.Vector3();
        if (minFace === dxMin) normal.set(-1, 0, 0);
        else if (minFace === dxMax) normal.set(1, 0, 0);
        else if (minFace === dzMin) normal.set(0, 0, -1);
        else normal.set(0, 0, 1);

        // Wall must be mostly perpendicular to player's right vector
        const sideDot = Math.abs(normal.dot(right));
        if (sideDot < 0.55) continue;

        // Tangent along wall facing forward
        const tangent = new THREE.Vector3(-normal.z, 0, normal.x).normalize();
        if (tangent.dot(forward) < 0) tangent.negate();

        // Only allow if player is looking somewhat along the wall
        if (tangent.dot(forward) < 0.25) continue;

        bestDist = minFace;
        best = { box: b, side, normal, tangent };
      }
    }

    return best;
  }

  public detectVault(
    pos: THREE.Vector3,
    yaw: number,
    world: CollisionWorld
  ): VaultCandidate | null {
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const probeDist = PLAYER_CONSTANTS.VAULT_RANGE;

    let best: VaultCandidate | null = null;
    let bestDist = Infinity;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (b.tag === 'slide-ceiling' || b.tag === 'wallrun') continue;

      const obsHeight = b.maxY - pos.y;
      if (obsHeight < 0.45 || obsHeight > 1.55) continue;

      const cx = (b.minX + b.maxX) * 0.5;
      const cz = (b.minZ + b.maxZ) * 0.5;
      const toBox = new THREE.Vector3(cx - pos.x, 0, cz - pos.z);
      const dist = toBox.length();

      // Closest point on box XZ
      const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
      const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
      const edgeDx = closestX - pos.x;
      const edgeDz = closestZ - pos.z;
      const edgeDist = Math.hypot(edgeDx, edgeDz);

      if (edgeDist > probeDist) continue;
      if (edgeDist > 0.05) {
        const dot = (edgeDx * forward.x + edgeDz * forward.z) / edgeDist;
        if (dot < 0.55) continue;
      }

      // Compute landing point past or on top of the obstacle
      const span = Math.max(
        Math.abs(forward.x) * (b.maxX - b.minX) + Math.abs(forward.z) * (b.maxZ - b.minZ),
        0.8
      );
      const targetPos = new THREE.Vector3(
        closestX + forward.x * (span + 0.55),
        b.maxY + 0.06,
        closestZ + forward.z * (span + 0.55)
      );

      // For wide rooftops, land on top of the ledge rather than overshooting
      if (span > 2.2) {
        targetPos.set(
          closestX + forward.x * 0.75,
          b.maxY + 0.06,
          closestZ + forward.z * 0.75
        );
      }

      if (dist < bestDist) {
        bestDist = dist;
        best = { box: b, targetPos };
      }
    }

    return best;
  }

  public detectLedgeMantle(
    pos: THREE.Vector3,
    yaw: number,
    velY: number,
    world: CollisionWorld
  ): VaultCandidate | null {
    if (velY > 4.5) return null;
    const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
    const reach = PLAYER_CONSTANTS.RADIUS + 0.75;

    for (let i = 0; i < world.boxes.length; i++) {
      const b = world.boxes[i];
      if (b.tag === 'slide-ceiling') continue;

      const ledgeDelta = b.maxY - pos.y;
      if (ledgeDelta < 0.55 || ledgeDelta > 1.75) continue;

      const px = pos.x + forward.x * reach;
      const pz = pos.z + forward.z * reach;
      if (px < b.minX || px > b.maxX || pz < b.minZ || pz > b.maxZ) continue;

      const targetPos = new THREE.Vector3(
        Math.max(b.minX + 0.55, Math.min(b.maxX - 0.55, pos.x + forward.x * 1.05)),
        b.maxY + 0.04,
        Math.max(b.minZ + 0.55, Math.min(b.maxZ - 0.55, pos.z + forward.z * 1.05))
      );

      return { box: b, targetPos };
    }

    return null;
  }
}
