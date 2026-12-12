/**
 * Checkpoints - tracks the latest activated checkpoint and detects when the player enters the next one.
 * Index 0 is always the level start.
 */
import type { CheckpointDef, LevelData } from './LevelLayout';

export interface RespawnPoint { x: number; y: number; z: number; yaw: number; index: number; name: string }

export class Checkpoints {
  private points: RespawnPoint[];
  private defs: CheckpointDef[];
  active = 0;

  constructor(data: LevelData) {
    this.defs = data.checkpoints;
    this.points = [
      { ...data.spawn, index: 0, name: 'START' },
      ...data.checkpoints.map((c, i) => ({ x: c.x, y: c.y, z: c.z, yaw: c.yaw, index: i + 1, name: c.name })),
    ];
  }

  get current(): RespawnPoint { return this.points[this.active]; }
  get count(): number { return this.defs.length; }

  reset(): void { this.active = 0; }

  /** Returns the newly activated checkpoint, if the body (feet position) entered one. */
  update(x: number, y: number, z: number): RespawnPoint | null {
    for (let i = this.active; i < this.defs.length; i++) {
      const c = this.defs[i];
      if (x >= c.min[0] && x <= c.max[0] && z >= c.min[2] && z <= c.max[2] && y >= c.min[1] - 1 && y <= c.max[1]) {
        if (i + 1 > this.active) {
          this.active = i + 1;
          return this.points[this.active];
        }
      }
    }
    return null;
  }
}
