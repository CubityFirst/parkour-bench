export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  kind?: 'solid' | 'wallrun' | 'vault' | 'duct';
  /** For wall-run surfaces, outward normal direction along X or Z. */
  normalX?: number;
  normalZ?: number;
}

/**
 * Inclined launch ramp aligned along the -Z (forward) or +Z axis.
 * When moving along -Z from maxZ to minZ, surface height rises from yStart to yEnd.
 */
export interface SlopeRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number; // height at maxZ
  yEnd: number;   // height at minZ
  boostSpeed?: number;
}

export interface TriggerVolume {
  id: string;
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  label?: string;
  hint?: string;
}

export interface CheckpointData {
  id: number;
  name: string;
  spawnX: number;
  spawnY: number;
  spawnZ: number;
  yaw: number; // radians, 0 faces -Z
  trigger: TriggerVolume;
}

export class CollisionWorld {
  boxes: AABB[] = [];
  ramps: SlopeRamp[] = [];
  wallRunPanels: AABB[] = [];
  vaultBoxes: AABB[] = [];
  checkpoints: CheckpointData[] = [];
  hints: TriggerVolume[] = [];
  finishTrigger: TriggerVolume | null = null;
  killY = -30;

  clear(): void {
    this.boxes.length = 0;
    this.ramps.length = 0;
    this.wallRunPanels.length = 0;
    this.vaultBoxes.length = 0;
    this.checkpoints.length = 0;
    this.hints.length = 0;
    this.finishTrigger = null;
  }

  addBox(box: AABB): AABB {
    this.boxes.push(box);
    if (box.kind === 'wallrun') {
      this.wallRunPanels.push(box);
    } else if (box.kind === 'vault') {
      this.vaultBoxes.push(box);
    }
    return box;
  }

  addRamp(ramp: SlopeRamp): void {
    this.ramps.push(ramp);
  }

  /** Returns the ramp surface height at (x, z) if within footprint, else null. */
  sampleRampHeight(x: number, z: number, radius: number): { y: number; ramp: SlopeRamp } | null {
    let best: { y: number; ramp: SlopeRamp } | null = null;
    for (let i = 0; i < this.ramps.length; i++) {
      const r = this.ramps[i];
      if (x + radius < r.minX || x - radius > r.maxX) continue;
      if (z < r.minZ - radius || z > r.maxZ + radius) continue;
      const clampedZ = Math.min(r.maxZ, Math.max(r.minZ, z));
      const t = (r.maxZ - clampedZ) / Math.max(0.001, r.maxZ - r.minZ);
      const y = r.yStart + (r.yEnd - r.yStart) * t;
      if (!best || y > best.y) {
        best = { y, ramp: r };
      }
    }
    return best;
  }

  /** Checks whether a vertical cylinder-like AABB overlaps any solid box (used for headroom). */
  overlapsSolid(
    x: number,
    footY: number,
    z: number,
    radius: number,
    height: number
  ): boolean {
    const minX = x - radius;
    const maxX = x + radius;
    const minY = footY + 0.04;
    const maxY = footY + height;
    const minZ = z - radius;
    const maxZ = z + radius;

    for (let i = 0; i < this.boxes.length; i++) {
      const b = this.boxes[i];
      if (
        maxX > b.minX &&
        minX < b.maxX &&
        maxY > b.minY &&
        minY < b.maxY &&
        maxZ > b.minZ &&
        minZ < b.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  pointInTrigger(x: number, y: number, z: number, t: TriggerVolume): boolean {
    return (
      x >= t.minX &&
      x <= t.maxX &&
      y >= t.minY &&
      y <= t.maxY &&
      z >= t.minZ &&
      z <= t.maxZ
    );
  }
}
