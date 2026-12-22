/** Tracks which checkpoint is active, the finish line and falling. */
import type { Box, Checkpoint, LevelData, Vec3 } from './types';

const inside = (p: Vec3, box: Box): boolean =>
  p.x >= box.minX && p.x <= box.maxX && p.y >= box.minY && p.y <= box.maxY && p.z >= box.minZ && p.z <= box.maxZ;

export class Checkpoints {
  /** Number of the last checkpoint reached; 0 means the start. */
  current = 0;

  constructor(private readonly level: LevelData) {}

  get total(): number {
    return this.level.checkpoints.length;
  }

  reset(): void {
    this.current = 0;
  }

  /** Returns the checkpoint just activated, if any. */
  update(pos: Vec3): Checkpoint | null {
    for (const checkpoint of this.level.checkpoints) {
      if (checkpoint.id > this.current && inside(pos, checkpoint.trigger)) {
        this.current = checkpoint.id;
        return checkpoint;
      }
    }
    return null;
  }

  spawn(): { pos: Vec3; yaw: number } {
    const checkpoint = this.level.checkpoints.find((c) => c.id === this.current);
    return checkpoint ? { pos: checkpoint.spawn, yaw: checkpoint.yaw } : this.level.start;
  }

  hasFallen(pos: Vec3): boolean {
    return pos.y < this.level.killHeight(pos.x, pos.z);
  }

  /**
   * The finish is a gate, not a volume: the move from `previous` to `pos` has to pass through
   * its near face heading +X, so walking round a post and back in doesn't count.
   */
  reachedFinish(previous: Vec3, pos: Vec3): boolean {
    const gate = this.level.finish;
    return previous.x < gate.minX && pos.x >= gate.minX && inside({ ...pos, x: gate.minX }, gate);
  }

  hintAt(pos: Vec3): string | null {
    return this.level.hints.find((h) => inside(pos, h.zone))?.text ?? null;
  }
}
