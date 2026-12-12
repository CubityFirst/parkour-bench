import * as THREE from 'three';
import { AabbQuery, boxesOverlap } from './CollisionWorld';

export interface CheckpointReachedEvent {
  index: number;
}

interface CheckpointDef {
  respawnPosition: THREE.Vector3;
  respawnYaw: number;
  trigger: AabbQuery;
}

function makeTrigger(center: THREE.Vector3, size: THREE.Vector3): AabbQuery {
  const half = size.clone().multiplyScalar(0.5);
  return { min: center.clone().sub(half), max: center.clone().add(half) };
}

/** Ordered checkpoint volumes plus the finish volume. Progress only moves forward. */
export class Checkpoints {
  private readonly defs: CheckpointDef[] = [];
  private finishTrigger: AabbQuery | null = null;

  private nextIndex = 0;
  private finished = false;

  addCheckpoint(respawnPosition: THREE.Vector3, respawnYaw: number, triggerCenter: THREE.Vector3, triggerSize: THREE.Vector3): void {
    this.defs.push({
      respawnPosition: respawnPosition.clone(),
      respawnYaw,
      trigger: makeTrigger(triggerCenter, triggerSize),
    });
  }

  setFinish(triggerCenter: THREE.Vector3, triggerSize: THREE.Vector3): void {
    this.finishTrigger = makeTrigger(triggerCenter, triggerSize);
  }

  reset(): void {
    this.nextIndex = 0;
    this.finished = false;
  }

  get isFinished(): boolean {
    return this.finished;
  }

  get checkpointCount(): number {
    return this.defs.length;
  }

  get reachedCount(): number {
    return this.nextIndex;
  }

  /** Call once per frame (or fixed step) with the player's current AABB. */
  update(playerAabb: AabbQuery): { reached: CheckpointReachedEvent | null; finished: boolean } {
    let reached: CheckpointReachedEvent | null = null;

    if (this.nextIndex < this.defs.length) {
      const def = this.defs[this.nextIndex];
      if (boxesOverlap(playerAabb, def.trigger)) {
        reached = { index: this.nextIndex };
        this.nextIndex++;
      }
    }

    let finished = false;
    if (!this.finished && this.finishTrigger && this.nextIndex >= this.defs.length && boxesOverlap(playerAabb, this.finishTrigger)) {
      finished = true;
      this.finished = true;
    }

    return { reached, finished };
  }

  getRespawn(): { position: THREE.Vector3; yaw: number } | null {
    if (this.nextIndex === 0) return null;
    const def = this.defs[this.nextIndex - 1];
    return { position: def.respawnPosition, yaw: def.respawnYaw };
  }
}
