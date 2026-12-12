/** A horizontal rectangle on the ground plane. */
export interface Region {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface Checkpoint {
  label: string;
  region: Region;
  spawn: SpawnPoint;
}

function inside(r: Region, x: number, z: number): boolean {
  return x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
}

/**
 * Tracks the latest checkpoint the player has reached. Falling off the
 * rooftops respawns at that checkpoint. Checkpoints only move forward.
 */
export class CheckpointTracker {
  private index = -1;

  constructor(
    private readonly start: SpawnPoint,
    private readonly checkpoints: Checkpoint[],
    private readonly finish: Region,
  ) {}

  /** Where a respawn puts the player right now. */
  get active(): SpawnPoint {
    return this.index < 0 ? this.start : this.checkpoints[this.index].spawn;
  }

  reset(): void {
    this.index = -1;
  }

  /** Returns the checkpoint just reached, or null. */
  update(x: number, z: number): Checkpoint | null {
    for (let i = this.checkpoints.length - 1; i > this.index; i--) {
      const cp = this.checkpoints[i];
      if (inside(cp.region, x, z)) {
        this.index = i;
        return cp;
      }
    }
    return null;
  }

  inFinish(x: number, z: number): boolean {
    return inside(this.finish, x, z);
  }
}
