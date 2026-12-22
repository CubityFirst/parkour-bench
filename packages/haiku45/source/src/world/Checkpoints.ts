import * as THREE from 'three';

export interface Checkpoint {
  position: THREE.Vector3;
  id: number;
}

export class CheckpointSystem {
  public checkpoints: Checkpoint[] = [];
  public currentCheckpoint = 0;

  public addCheckpoint(position: THREE.Vector3): Checkpoint {
    const checkpoint: Checkpoint = {
      position: position.clone(),
      id: this.checkpoints.length
    };
    this.checkpoints.push(checkpoint);
    return checkpoint;
  }

  public getCheckpointPosition(id: number): THREE.Vector3 {
    if (id < 0 || id >= this.checkpoints.length) {
      return this.checkpoints[0]?.position.clone() ?? new THREE.Vector3(0, 2, 0);
    }
    return this.checkpoints[id].position.clone();
  }

  public setCurrentCheckpoint(id: number): void {
    this.currentCheckpoint = Math.max(0, Math.min(id, this.checkpoints.length - 1));
  }

  public getCurrentCheckpointPosition(): THREE.Vector3 {
    return this.getCheckpointPosition(this.currentCheckpoint);
  }

  public reset(): void {
    this.currentCheckpoint = 0;
  }

  public clear(): void {
    this.checkpoints = [];
    this.currentCheckpoint = 0;
  }
}
