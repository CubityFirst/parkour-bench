import * as THREE from 'three';
import type { CheckpointDef, Level } from './Level';

/**
 * Tracks checkpoint progress along the route. Checkpoints can only move forward
 * (reaching a later one also counts when an earlier one was skipped).
 */
export class Checkpoints {
  /** Index of the last reached checkpoint (0 = start line). */
  current = 0;
  private readonly level: Level;
  private readonly list: CheckpointDef[];
  private readonly startDef: CheckpointDef;

  constructor(level: Level) {
    this.level = level;
    this.startDef = {
      index: 0,
      name: 'START',
      section: 0,
      min: new THREE.Vector3(),
      max: new THREE.Vector3(),
      spawn: level.start.spawn.clone(),
      yaw: level.start.yaw,
    };
    this.list = [...level.checkpoints].sort((a, b) => a.index - b.index);
  }

  get count(): number {
    return this.list.length;
  }

  reset(): void {
    this.current = 0;
    this.level.setCheckpointReached(-1);
  }

  /** The checkpoint the player respawns at. */
  get active(): CheckpointDef {
    if (this.current === 0) return this.startDef;
    return this.list.find((c) => c.index === this.current) ?? this.startDef;
  }

  /** Returns the newly reached checkpoint, if the position entered one this step. */
  update(pos: THREE.Vector3): CheckpointDef | null {
    for (const c of this.list) {
      if (c.index <= this.current) continue;
      if (pos.x >= c.min.x && pos.x <= c.max.x && pos.y >= c.min.y && pos.y <= c.max.y && pos.z >= c.min.z && pos.z <= c.max.z) {
        this.current = c.index;
        // Visual state uses 0-based list positions.
        this.level.setCheckpointReached(this.list.indexOf(c));
        return c;
      }
    }
    return null;
  }

  /** Debug / tests: force a checkpoint. */
  force(index: number): void {
    this.current = Math.max(0, Math.min(index, this.list.length));
    const pos = this.list.findIndex((c) => c.index === this.current);
    this.level.setCheckpointReached(pos);
  }
}
