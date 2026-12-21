/** Tracks course progress: checkpoint triggers, falling and the finish line. */

import type { AABB } from './CollisionWorld.ts';
import type { Checkpoint, LevelData } from './Level.ts';
import { boxAt, type PlayerBody } from '../player/PlayerPhysics.ts';

export type CourseEvent = { type: 'checkpoint'; index: number; name: string } | { type: 'finish' } | { type: 'fell' };

function touches(a: AABB, b: AABB): boolean {
  return (
    a.minX < b.maxX && a.maxX > b.minX && a.minY < b.maxY && a.maxY > b.minY && a.minZ < b.maxZ && a.maxZ > b.minZ
  );
}

export class Checkpoints {
  index = 0;
  private finished = false;
  private readonly level: LevelData;

  constructor(level: LevelData) {
    this.level = level;
  }

  get current(): Checkpoint {
    return this.level.checkpoints[this.index]!;
  }

  get count(): number {
    return this.level.checkpoints.length;
  }

  reset(): void {
    this.index = 0;
    this.finished = false;
  }

  update(body: PlayerBody): CourseEvent | null {
    if (body.y < this.current.killY) return { type: 'fell' };
    const player = boxAt(body.x, body.y, body.z, body.height);
    for (let i = this.level.checkpoints.length - 1; i > this.index; i--) {
      const checkpoint = this.level.checkpoints[i]!;
      if (touches(player, checkpoint.trigger)) {
        this.index = i;
        return { type: 'checkpoint', index: i, name: checkpoint.name };
      }
    }
    if (!this.finished && touches(player, this.level.finish)) {
      this.finished = true;
      return { type: 'finish' };
    }
    return null;
  }
}
