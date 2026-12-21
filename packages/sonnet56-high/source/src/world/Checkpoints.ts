// Tracks progress along the course: the active respawn point, falls and the finish.

import { MOVE } from '../player/constants.ts';
import { bodyBox, intersects } from './CollisionWorld.ts';
import type { Checkpoint, LevelData } from './Level.ts';
import type { Box, Vec3 } from './types.ts';

export class CheckpointSystem {
  index = 0;
  private readonly level: LevelData;

  constructor(level: LevelData) {
    this.level = level;
  }

  get current(): Checkpoint {
    return this.level.checkpoints[this.index];
  }

  reset(): void {
    this.index = 0;
  }

  /** Returns the checkpoint that was just reached, if any. */
  update(pos: Vec3): Checkpoint | null {
    const body = playerBox(pos);
    for (let i = this.level.checkpoints.length - 1; i > this.index; i--) {
      if (intersects(body, this.level.checkpoints[i].trigger)) {
        this.index = i;
        return this.current;
      }
    }
    return null;
  }

  hasFallen(pos: Vec3): boolean {
    return pos.y < this.current.killY;
  }

  atFinish(pos: Vec3): boolean {
    return intersects(playerBox(pos), this.level.finish);
  }
}

export function playerBox(pos: Vec3): Box {
  return bodyBox(pos.x, pos.y, pos.z, MOVE.radius, MOVE.standHeight);
}
