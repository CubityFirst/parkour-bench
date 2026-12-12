/**
 * Checkpoints — ordered respawn points. The player activates a checkpoint by
 * passing through its trigger volume; falling off the rooftops respawns them at
 * the most recently activated one with velocity and movement state reset.
 */

import * as THREE from 'three';

export interface Checkpoint {
  name: string;
  /** Feet position to respawn at. */
  spawn: THREE.Vector3;
  /** Facing yaw at respawn. */
  yaw: number;
  /** World-space trigger volume. */
  trigger: THREE.Box3;
  index: number;
}

export class Checkpoints {
  readonly list: Checkpoint[] = [];
  /** Index of the latest activated checkpoint (0 = start). */
  current = 0;

  add(name: string, spawn: THREE.Vector3, yaw: number, trigger: THREE.Box3) {
    this.list.push({ name, spawn: spawn.clone(), yaw, trigger, index: this.list.length });
  }

  reset() {
    this.current = 0;
  }

  /**
   * Test the player's box against upcoming checkpoints. Returns a newly
   * activated checkpoint (for notification / sound) or null.
   */
  update(playerBox: THREE.Box3): Checkpoint | null {
    for (let i = this.current + 1; i < this.list.length; i++) {
      const cp = this.list[i];
      if (cp.trigger.intersectsBox(playerBox)) {
        this.current = i;
        return cp;
      }
    }
    return null;
  }

  respawn(): { spawn: THREE.Vector3; yaw: number } {
    const cp = this.list[this.current] ?? this.list[0];
    return { spawn: cp.spawn, yaw: cp.yaw };
  }
}
