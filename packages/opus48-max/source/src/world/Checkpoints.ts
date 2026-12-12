import * as THREE from 'three';
import { WORLD } from '../config';
import { Checkpoint, Level } from './Level';

export interface CheckpointEvents {
  reachedCheckpoint?: Checkpoint;
  hint?: string;
  finished?: boolean;
  fell?: boolean;
}

/**
 * Tracks the player's progress through the course: forward-only checkpoints,
 * one-shot contextual hints, the finish trigger and the fall/kill plane.
 */
export class Checkpoints {
  private currentIndex = 0; // 0 = spawn
  private finished = false;

  constructor(private level: Level) {}

  get current(): { position: THREE.Vector3; yaw: number } {
    if (this.currentIndex === 0) return this.level.spawn;
    const cp = this.level.checkpoints.find((c) => c.index === this.currentIndex);
    return cp ? cp.respawn : this.level.spawn;
  }

  get reachedCount(): number {
    return this.currentIndex;
  }

  get total(): number {
    return this.level.checkpoints.length;
  }

  reset(): void {
    this.currentIndex = 0;
    this.finished = false;
    for (const h of this.level.hints) h.shown = false;
  }

  /** Called every frame with the player's feet position. */
  update(feet: THREE.Vector3): CheckpointEvents {
    const events: CheckpointEvents = {};

    if (this.finished) return events;

    // Fall / kill plane.
    if (feet.y < WORLD.KILL_Y) {
      events.fell = true;
      return events;
    }

    // Finish.
    if (this.level.finishVolume.containsPoint(feet)) {
      this.finished = true;
      events.finished = true;
      return events;
    }

    // Checkpoints (forward only).
    for (const cp of this.level.checkpoints) {
      if (cp.index > this.currentIndex && cp.volume.containsPoint(feet)) {
        this.currentIndex = cp.index;
        events.reachedCheckpoint = cp;
        break;
      }
    }

    // Hints (first entry only).
    for (const h of this.level.hints) {
      if (!h.shown && h.volume.containsPoint(feet)) {
        h.shown = true;
        events.hint = h.text;
        break;
      }
    }

    return events;
  }
}
