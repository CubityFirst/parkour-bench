import type { Vector3 } from 'three';
import type { Box } from './CollisionWorld';
import type { Checkpoint, LevelLayout } from './LevelLayout';

export function boxContains(box: Box, p: Vector3): boolean {
  return p.x >= box.minX && p.x <= box.maxX
    && p.y >= box.minY && p.y <= box.maxY
    && p.z >= box.minZ && p.z <= box.maxZ;
}

export interface SpawnPoint {
  position: Vector3;
  yaw: number;
}

/** Tracks run progress: latest checkpoint, falls and the finish line. */
export class Checkpoints {
  /** Index of the active checkpoint, or -1 before the first. */
  active = -1;

  constructor(private readonly layout: LevelLayout) {}

  reset(): void {
    this.active = -1;
  }

  get total(): number {
    return this.layout.checkpoints.length;
  }

  get spawn(): SpawnPoint {
    if (this.active < 0) return this.layout.start;
    const checkpoint = this.layout.checkpoints[this.active];
    return { position: checkpoint.spawn, yaw: checkpoint.yaw };
  }

  /**
   * Activates a checkpoint the runner has just entered. Skipping one by a clever
   * shortcut is allowed; going back never undoes progress.
   */
  update(position: Vector3): Checkpoint | null {
    const { checkpoints } = this.layout;
    for (let i = checkpoints.length - 1; i > this.active; i--) {
      if (boxContains(checkpoints[i].trigger, position)) {
        this.active = i;
        return checkpoints[i];
      }
    }
    return null;
  }

  hasFallen(position: Vector3): boolean {
    const killY = this.active < 0 ? -12 : this.layout.checkpoints[this.active].killY;
    return position.y < killY;
  }

  hasFinished(position: Vector3): boolean {
    return boxContains(this.layout.finish, position);
  }
}
