import * as THREE from 'three';

export interface Checkpoint {
  id: string;
  position: THREE.Vector3;
  yaw: number;
}

export class CheckpointManager {
  readonly checkpoints: Checkpoint[] = [];
  private activatedIds = new Set<string>();
  current: Checkpoint | null = null;
  onActivate: ((cp: Checkpoint, index: number, total: number) => void) | null = null;

  register(cp: Checkpoint) {
    this.checkpoints.push(cp);
    if (!this.current) this.current = cp;
  }

  // Called when player enters a checkpoint trigger.
  tryActivate(id: string) {
    if (this.activatedIds.has(id)) return;
    const cp = this.checkpoints.find((c) => c.id === id);
    if (!cp) return;
    this.activatedIds.add(id);
    this.current = cp;
    if (this.onActivate) {
      const idx = this.checkpoints.indexOf(cp);
      this.onActivate(cp, idx, this.checkpoints.length - 1);
    }
  }

  reset() {
    this.activatedIds.clear();
    this.current = this.checkpoints[0] ?? null;
  }
}
