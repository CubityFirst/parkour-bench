import * as THREE from 'three';

export interface Checkpoint {
  trigger: THREE.Box3;
  respawnPos: THREE.Vector3;
  respawnYaw: number;
  label: string;
}

export class Checkpoints {
  list: Checkpoint[] = [];
  finishTrigger: THREE.Box3 | null = null;

  add(trigger: THREE.Box3, respawnPos: THREE.Vector3, respawnYaw: number, label: string) {
    this.list.push({ trigger, respawnPos, respawnYaw, label });
  }

  setFinish(trigger: THREE.Box3) {
    this.finishTrigger = trigger;
  }

  /** Returns the checkpoint index the player entered this frame, or -1. */
  checkReached(playerFeet: THREE.Vector3, currentIndex: number): number {
    for (let i = currentIndex; i < this.list.length; i++) {
      if (this.list[i].trigger.containsPoint(playerFeet)) {
        return i;
      }
    }
    return -1;
  }

  checkFinish(playerFeet: THREE.Vector3): boolean {
    return !!this.finishTrigger && this.finishTrigger.containsPoint(playerFeet);
  }

  respawnPointFor(index: number, startPos: THREE.Vector3, startYaw: number): { pos: THREE.Vector3; yaw: number } {
    if (index < 0 || index >= this.list.length) return { pos: startPos, yaw: startYaw };
    const cp = this.list[index];
    return { pos: cp.respawnPos, yaw: cp.respawnYaw };
  }
}
