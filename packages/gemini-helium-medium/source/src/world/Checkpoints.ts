import { CheckpointData, CollisionWorld } from './CollisionWorld';
import { COURSE_START } from './Level';

export class CheckpointManager {
  private activeIndex = -1;
  private activeName = '01 // LAUNCH';
  private spawnX = COURSE_START.x;
  private spawnY = COURSE_START.y;
  private spawnZ = COURSE_START.z;
  private spawnYaw = COURSE_START.yaw;

  reset(): void {
    this.activeIndex = -1;
    this.activeName = '01 // LAUNCH';
    this.spawnX = COURSE_START.x;
    this.spawnY = COURSE_START.y;
    this.spawnZ = COURSE_START.z;
    this.spawnYaw = COURSE_START.yaw;
  }

  getSpawn(): { x: number; y: number; z: number; yaw: number } {
    return {
      x: this.spawnX,
      y: this.spawnY,
      z: this.spawnZ,
      yaw: this.spawnYaw,
    };
  }

  getCurrentName(): string {
    return this.activeName;
  }

  getCurrentIndex(): number {
    return Math.max(0, this.activeIndex);
  }

  /** Returns newly activated checkpoint if crossed, otherwise null. */
  check(x: number, y: number, z: number, world: CollisionWorld): CheckpointData | null {
    for (let i = 0; i < world.checkpoints.length; i++) {
      const cp = world.checkpoints[i];
      if (cp.id <= this.activeIndex) continue;
      if (world.pointInTrigger(x, y, z, cp.trigger)) {
        this.activeIndex = cp.id;
        this.activeName = cp.name;
        this.spawnX = cp.spawnX;
        this.spawnY = cp.spawnY;
        this.spawnZ = cp.spawnZ;
        this.spawnYaw = cp.yaw;
        return cp;
      }
    }
    return null;
  }
}
