/** Tracks which checkpoint the player has reached and where to respawn. */
import type { Checkpoint, LevelData, Volume } from './LevelData.ts';

export function inside(v: Volume, x: number, y: number, z: number): boolean {
  return x >= v.minX && x <= v.maxX && y >= v.minY && y <= v.maxY && z >= v.minZ && z <= v.maxZ;
}

export class Checkpoints {
  /** Index of the latest checkpoint, -1 while still on the start roof. */
  current = -1;
  private level: LevelData;

  constructor(level: LevelData) {
    this.level = level;
  }

  get total(): number {
    return this.level.checkpoints.length;
  }

  reset(): void {
    this.current = -1;
  }

  /** Returns a checkpoint when it was reached for the first time on this step. */
  update(x: number, y: number, z: number): Checkpoint | null {
    const list = this.level.checkpoints;
    for (let i = this.current + 1; i < list.length; i++) {
      if (inside(list[i].trigger, x, y, z)) {
        this.current = i;
        return list[i];
      }
    }
    return null;
  }

  get spawn(): { x: number; y: number; z: number; yaw: number } {
    return this.current >= 0 ? this.level.checkpoints[this.current].spawn : this.level.spawn;
  }

  /** Falling this far below the respawn point counts as a fall. */
  get killY(): number {
    return this.spawn.y - 16;
  }
}
