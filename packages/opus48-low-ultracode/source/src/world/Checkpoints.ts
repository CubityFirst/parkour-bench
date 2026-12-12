import * as THREE from 'three';

export interface Checkpoint {
  index: number;
  name: string;
  spawn: THREE.Vector3; // feet position to respawn at
  yaw: number;
  trigger: THREE.Box3; // zone that activates it
}

/** Tracks the latest reached checkpoint and detects new ones. */
export class CheckpointManager {
  checkpoints: Checkpoint[] = [];
  current = 0;

  add(cp: Checkpoint) {
    this.checkpoints.push(cp);
  }

  reset() {
    this.current = 0;
  }

  /** Returns a checkpoint if the player just advanced to a new one. */
  test(playerPos: THREE.Vector3): Checkpoint | null {
    for (let i = this.current + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (cp.trigger.containsPoint(playerPos)) {
        this.current = i;
        return cp;
      }
    }
    return null;
  }

  get activeSpawn(): { pos: THREE.Vector3; yaw: number } {
    const cp = this.checkpoints[this.current];
    return { pos: cp.spawn.clone(), yaw: cp.yaw };
  }
}
