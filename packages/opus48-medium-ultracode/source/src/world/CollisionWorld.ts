import * as THREE from 'three';
import type { Collider, ColliderTags } from '../core/types';

export interface HeightSample {
  hit: boolean;
  topY: number;
  collider: Collider | null;
}

export interface WallHit {
  hit: boolean;
  normal: THREE.Vector3;
  collider: Collider | null;
}

/**
 * A minimal but robust static collision world made of axis-aligned boxes.
 * The player is treated as an axis-aligned box (approximating a capsule) and
 * resolved per-axis, which is simple and reliable for a rooftop grid.
 */
export class CollisionWorld {
  readonly colliders: Collider[] = [];

  addBox(
    center: THREE.Vector3,
    halfExtents: THREE.Vector3,
    tags: ColliderTags = {},
  ): Collider {
    const collider: Collider = {
      min: new THREE.Vector3().subVectors(center, halfExtents),
      max: new THREE.Vector3().addVectors(center, halfExtents),
      tags,
    };
    this.colliders.push(collider);
    return collider;
  }

  /** Register a collider from explicit min/max (top at max.y). */
  addMinMax(min: THREE.Vector3, max: THREE.Vector3, tags: ColliderTags = {}): Collider {
    const collider: Collider = { min: min.clone(), max: max.clone(), tags };
    this.colliders.push(collider);
    return collider;
  }

  /** Overlap test between a player AABB (feet + size) and the world. */
  private aabbOverlaps(
    pMin: THREE.Vector3,
    pMax: THREE.Vector3,
    c: Collider,
  ): boolean {
    return (
      pMin.x < c.max.x &&
      pMax.x > c.min.x &&
      pMin.y < c.max.y &&
      pMax.y > c.min.y &&
      pMin.z < c.max.z &&
      pMax.z > c.min.z
    );
  }

  /** Build the player's AABB from feet position + radius/height. */
  static playerAABB(
    feet: THREE.Vector3,
    radius: number,
    height: number,
    outMin: THREE.Vector3,
    outMax: THREE.Vector3,
  ): void {
    outMin.set(feet.x - radius, feet.y, feet.z - radius);
    outMax.set(feet.x + radius, feet.y + height, feet.z + radius);
  }

  /**
   * Resolve the player AABB against the world along a single axis after it has
   * already been translated along that axis. Returns the signed correction
   * applied (how far the player was pushed), and whether a collision happened.
   */
  resolveAxis(
    feet: THREE.Vector3,
    radius: number,
    height: number,
    axis: 'x' | 'y' | 'z',
    velocitySign: number,
  ): { corrected: boolean; pushed: number } {
    const pMin = _min;
    const pMax = _max;
    CollisionWorld.playerAABB(feet, radius, height, pMin, pMax);

    let totalPush = 0;
    let corrected = false;

    for (const c of this.colliders) {
      if (!this.aabbOverlaps(pMin, pMax, c)) continue;

      let push = 0;
      if (velocitySign > 0) {
        // Moving in +axis: push back to -axis so player.max == collider.min.
        push = c.min[axis] - pMax[axis];
      } else if (velocitySign < 0) {
        push = c.max[axis] - pMin[axis];
      } else {
        // Not moving on this axis but overlapping: push along smaller side.
        const pushPos = c.max[axis] - pMin[axis];
        const pushNeg = c.min[axis] - pMax[axis];
        push = Math.abs(pushPos) < Math.abs(pushNeg) ? pushPos : pushNeg;
      }

      feet[axis] += push;
      totalPush += push;
      corrected = true;
      CollisionWorld.playerAABB(feet, radius, height, pMin, pMax);
    }

    return { corrected, pushed: totalPush };
  }

  /** Is the given player AABB overlapping any collider? */
  overlapsAny(feet: THREE.Vector3, radius: number, height: number): boolean {
    const pMin = _min;
    const pMax = _max;
    CollisionWorld.playerAABB(feet, radius, height, pMin, pMax);
    for (const c of this.colliders) {
      if (this.aabbOverlaps(pMin, pMax, c)) return true;
    }
    return false;
  }

  /**
   * Sample the highest solid surface directly beneath a vertical column at
   * (x,z), considering only tops at or below `fromY` (+ small tolerance).
   */
  groundBelow(
    x: number,
    z: number,
    radius: number,
    fromY: number,
    maxDrop: number,
  ): HeightSample {
    let best = -Infinity;
    let bestC: Collider | null = null;
    const lowLimit = fromY - maxDrop;
    for (const c of this.colliders) {
      // Column overlap (XZ) with player radius footprint.
      if (
        x + radius <= c.min.x ||
        x - radius >= c.max.x ||
        z + radius <= c.min.z ||
        z - radius >= c.max.z
      ) {
        continue;
      }
      const top = c.max.y;
      if (top <= fromY + 0.05 && top >= lowLimit && top > best) {
        best = top;
        bestC = c;
      }
    }
    return { hit: bestC !== null, topY: best, collider: bestC };
  }

  /**
   * Detect a wall on the player's left/right side for wall-running. We probe a
   * thin box offset to the given side and return the outward normal if a
   * wall-runnable surface is found.
   */
  probeWall(
    feet: THREE.Vector3,
    radius: number,
    height: number,
    sideDir: THREE.Vector3, // unit vector pointing to the side being tested
    distance: number,
    requireTag: boolean,
  ): WallHit {
    const probeCenter = _v1.copy(feet);
    probeCenter.y += height * 0.5;
    probeCenter.addScaledVector(sideDir, radius + distance * 0.5);

    const half = _v2.set(
      Math.abs(sideDir.x) > 0.5 ? distance * 0.5 : radius,
      height * 0.35,
      Math.abs(sideDir.z) > 0.5 ? distance * 0.5 : radius,
    );
    const pMin = _min.copy(probeCenter).sub(half);
    const pMax = _max.copy(probeCenter).add(half);

    for (const c of this.colliders) {
      if (requireTag && !c.tags.wallRun) continue;
      if (!this.aabbOverlaps(pMin, pMax, c)) continue;
      // Only treat near-vertical tall-enough boxes as walls.
      if (c.max.y - c.min.y < 1.2) continue;
      // Outward normal is opposite the probe direction.
      return {
        hit: true,
        normal: _result.copy(sideDir).multiplyScalar(-1).clone(),
        collider: c,
      };
    }
    return { hit: false, normal: new THREE.Vector3(), collider: null };
  }

  /**
   * Find a vaultable obstacle directly in front of the player. Returns the
   * target feet position on the far side at the obstacle's top (clamped).
   */
  probeVault(
    feet: THREE.Vector3,
    radius: number,
    height: number,
    forward: THREE.Vector3,
    range: number,
    maxHeight: number,
  ): { hit: boolean; target: THREE.Vector3 } {
    const sampleBase = _v1.copy(feet).addScaledVector(forward, radius + 0.3);
    for (let d = 0.3; d <= range; d += 0.3) {
      const cx = feet.x + forward.x * (radius + d);
      const cz = feet.z + forward.z * (radius + d);
      const sample = this.groundBelow(cx, cz, radius * 0.6, feet.y + maxHeight + 0.2, maxHeight + 2);
      if (
        sample.hit &&
        sample.collider &&
        sample.collider.tags.vault &&
        sample.topY > feet.y + 0.2 &&
        sample.topY <= feet.y + maxHeight
      ) {
        // Landing spot just past the obstacle at ground level.
        const landX = feet.x + forward.x * (d + radius + 0.7);
        const landZ = feet.z + forward.z * (d + radius + 0.7);
        const land = this.groundBelow(landX, landZ, radius, sample.topY + 0.5, maxHeight + 3);
        const targetY = land.hit ? land.topY : feet.y;
        return {
          hit: true,
          target: new THREE.Vector3(landX, targetY, landZ),
        };
      }
    }
    void sampleBase;
    return { hit: false, target: new THREE.Vector3() };
  }
}

// Scratch vectors (avoid per-call allocation in the hot path).
const _min = new THREE.Vector3();
const _max = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _result = new THREE.Vector3();
