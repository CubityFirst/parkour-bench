import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { GameState, CheckpointData } from '../game/GameState';

export class Checkpoints {
  private activeCheckpoints = new Set<number>();

  constructor(
    private collision: CollisionWorld,
    private state: GameState,
    private onCheckpoint: (id: number) => void,
    private onFinish: () => void,
    private onKill: () => void,
  ) {}

  update(position: THREE.Vector3, halfWidth: number, height: number) {
    if (position.y < -30) {
      this.onKill();
      return;
    }

    const cp = this.collision.checkOverlap(position, halfWidth, height, 'checkpoint');
    if (cp && cp.checkpointId !== undefined && !this.activeCheckpoints.has(cp.checkpointId)) {
      if (cp.checkpointId > this.state.currentCheckpoint) {
        this.state.currentCheckpoint = cp.checkpointId;
        this.activeCheckpoints.add(cp.checkpointId);
        this.onCheckpoint(cp.checkpointId);
      }
    }

    const fin = this.collision.checkOverlap(position, halfWidth, height, 'finish');
    if (fin) this.onFinish();
  }

  getHint(position: THREE.Vector3, halfWidth: number, height: number): string | null {
    const hint = this.collision.checkOverlap(position, halfWidth, height, 'hint');
    return hint?.hintMessage ?? null;
  }

  reset() {
    this.activeCheckpoints.clear();
  }
}
