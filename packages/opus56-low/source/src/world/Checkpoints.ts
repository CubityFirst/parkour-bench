import type { PlayerState } from '../player/PlayerState';
import type { Checkpoint, LevelData } from './Level';

/** Tracks how far the run has got and where a fall sends the player. */
export class Checkpoints {
  index = 0;

  constructor(private readonly level: LevelData) {}

  get current(): Checkpoint {
    return this.level.checkpoints[this.index];
  }

  get total(): number {
    return this.level.checkpoints.length - 1;
  }

  reset(): void {
    this.index = 0;
  }

  /** Returns the checkpoint reached this step, if any. Checkpoints only count forwards, in order. */
  update(s: PlayerState): Checkpoint | null {
    const next = this.level.checkpoints[this.index + 1];
    if (!next || !s.grounded || Math.abs(s.pos.y - next.spawn.y) > 2.5) return null;
    const { x, z } = s.pos;
    if (x < next.area.minX || x > next.area.maxX || z < next.area.minZ || z > next.area.maxZ) return null;
    this.index++;
    return next;
  }

  hasFallen(s: PlayerState): boolean {
    return s.pos.y < this.current.killY;
  }

  /** The finish only counts once every checkpoint has been passed. */
  hasFinished(s: PlayerState): boolean {
    const f = this.level.finish;
    const { x, y, z } = s.pos;
    return this.index === this.total && x > f.minX && x < f.maxX && y > f.minY && y < f.maxY && z > f.minZ && z < f.maxZ;
  }
}
