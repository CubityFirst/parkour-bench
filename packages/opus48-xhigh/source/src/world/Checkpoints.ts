import { Vector3 } from 'three';
import { CheckpointDef } from './LevelData';

/**
 * Checkpoints - tracks which checkpoint the player has reached and provides the
 * current respawn transform. Checkpoints are linear: reaching checkpoint N
 * (within range) activates it and all respawns now happen there.
 */
export class Checkpoints {
  readonly points: CheckpointDef[];
  current = 0;
  onActivate: ((cp: CheckpointDef, index: number) => void) | null = null;

  private readonly radius = 6.5;

  constructor(points: CheckpointDef[]) {
    this.points = points;
  }

  reset() {
    this.current = 0;
  }

  /** Call each fixed step with the player feet position. */
  update(pos: Vector3) {
    // Only look forward from the current checkpoint (linear progression).
    for (let i = this.current + 1; i < this.points.length; i++) {
      const cp = this.points[i];
      const dx = pos.x - cp.x;
      const dz = pos.z - cp.z;
      const dy = pos.y - cp.y;
      if (dx * dx + dz * dz < this.radius * this.radius && Math.abs(dy) < 3.5) {
        this.current = i;
        this.onActivate?.(cp, i);
        break;
      }
    }
  }

  getSpawnPos(out: Vector3): Vector3 {
    const cp = this.points[this.current];
    return out.set(cp.x, cp.y + 0.05, cp.z);
  }

  getSpawnYaw(): number {
    return this.points[this.current].yaw;
  }
}
