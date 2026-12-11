import * as THREE from 'three';

export interface CheckpointDef {
  index: number;
  position: THREE.Vector3;
  yaw: number; // facing direction to respawn with
}

/**
 * Tracks checkpoint progression and provides the current respawn point.
 * The start of the level is always checkpoint 0.
 */
export class Checkpoints {
  private defs: CheckpointDef[] = [];
  current: CheckpointDef;

  constructor(start: CheckpointDef) {
    this.current = start;
    this.defs.push(start);
  }

  register(def: CheckpointDef) {
    this.defs.push(def);
  }

  /** Advances the respawn point if this checkpoint is further along than the current one. */
  activate(index: number): boolean {
    const def = this.defs.find((d) => d.index === index);
    if (!def) return false;
    if (index > this.current.index) {
      this.current = def;
      return true;
    }
    return false;
  }

  reset() {
    this.current = this.defs[0];
  }
}
