import * as THREE from 'three';
import type { CheckpointDef } from '../game/GameState';

/**
 * Ordered checkpoint definitions. Index 0 is the start; indices 1-5 sit just
 * past the major section transitions. Each trigger spans its full rooftop so a
 * runner cannot miss it by taking a wide line.
 */
export const CHECKPOINT_DEFS: CheckpointDef[] = [
  {
    index: 0,
    label: 'START',
    section: 'Movement Tutorial',
    respawn: { x: 0, y: 30, z: 2.4, yaw: 0 },
    trigger: { minX: -3, maxX: 3, minZ: 1.2, maxZ: 3.8, minY: 29.4, maxY: 32.5 },
  },
  {
    index: 1,
    label: 'CHECKPOINT 01',
    section: 'Movement Tutorial',
    respawn: { x: 0, y: 30, z: -13.95, yaw: 0 },
    trigger: { minX: -7.2, maxX: 7.2, minZ: -15.8, maxZ: -13.4, minY: 29.5, maxY: 32.5 },
  },
  {
    index: 2,
    label: 'CHECKPOINT 02',
    section: 'Rooftop Jumps',
    respawn: { x: 0, y: 29.2, z: -73.55, yaw: 0 },
    trigger: { minX: -5.6, maxX: 5.6, minZ: -75.6, maxZ: -73.0, minY: 28.7, maxY: 31.6 },
  },
  {
    index: 3,
    label: 'CHECKPOINT 03',
    section: 'Slide District',
    respawn: { x: 0, y: 28.6, z: -113.35, yaw: 0 },
    trigger: { minX: -6.2, maxX: 6.2, minZ: -115.6, maxZ: -112.8, minY: 28.1, maxY: 31.0 },
  },
  {
    index: 4,
    label: 'CHECKPOINT 04',
    section: 'Wall Run',
    respawn: { x: 3.2, y: 27.9, z: -161.95, yaw: 0 },
    trigger: { minX: -4.0, maxX: 8.0, minZ: -163.6, maxZ: -161.4, minY: 27.4, maxY: 30.5 },
  },
  {
    index: 5,
    label: 'CHECKPOINT 05',
    section: 'Parkour Combo',
    respawn: { x: 2.2, y: 26.9, z: -211.75, yaw: 0 },
    trigger: { minX: -2.0, maxX: 8.0, minZ: -213.6, maxZ: -211.2, minY: 26.4, maxY: 29.6 },
  },
];

export interface CheckpointHit {
  index: number;
  def: CheckpointDef;
  splitTime: number;
}

/**
 * Tracks which checkpoint is active, records split times and returns the
 * respawn point after a fall.
 */
export class CheckpointSystem {
  currentIndex = 0;
  readonly splits: Array<number | null> = CHECKPOINT_DEFS.map(() => null);
  private readonly defs: CheckpointDef[];

  constructor(defs: CheckpointDef[] = CHECKPOINT_DEFS) {
    this.defs = defs;
  }

  reset(): void {
    this.currentIndex = 0;
    this.splits.fill(null, 0, this.splits.length);
    this.splits[0] = 0;
  }

  get current(): CheckpointDef {
    return this.defs[this.currentIndex];
  }

  get total(): number {
    return this.defs.length - 1;
  }

  getRespawn(): { x: number; y: number; z: number; yaw: number } {
    return this.current.respawn;
  }

  /**
   * Call once per simulation step. Returns a CheckpointHit when a new
   * checkpoint is crossed. Triggers are checked in route order so a player
   * cannot accidentally skip one; any later volume still activates.
   */
  update(position: THREE.Vector3, elapsed: number): CheckpointHit | null {
    for (let i = this.currentIndex + 1; i < this.defs.length; i++) {
      const def = this.defs[i];
      const t = def.trigger;
      if (
        position.x >= t.minX &&
        position.x <= t.maxX &&
        position.z >= t.minZ &&
        position.z <= t.maxZ &&
        position.y >= t.minY &&
        position.y <= t.maxY
      ) {
        this.currentIndex = i;
        this.splits[i] = elapsed;
        return { index: i, def, splitTime: elapsed };
      }
    }
    return null;
  }
}
