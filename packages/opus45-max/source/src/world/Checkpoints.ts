import * as THREE from 'three'

export interface Checkpoint {
  position: THREE.Vector3
  bounds: THREE.Box3
  index: number
  isFinish: boolean
}

export class CheckpointSystem {
  private checkpoints: Checkpoint[] = []
  private currentCheckpoint = 0
  private finishReached = false

  addCheckpoint(position: THREE.Vector3, size: THREE.Vector3, isFinish = false): void {
    const halfSize = size.clone().multiplyScalar(0.5)
    const bounds = new THREE.Box3(
      position.clone().sub(halfSize),
      position.clone().add(halfSize)
    )
    this.checkpoints.push({
      position: position.clone(),
      bounds,
      index: this.checkpoints.length,
      isFinish
    })
  }

  check(playerPosition: THREE.Vector3): { checkpoint: boolean; finish: boolean; index: number } {
    if (this.finishReached) {
      return { checkpoint: false, finish: false, index: this.currentCheckpoint }
    }

    for (const cp of this.checkpoints) {
      if (cp.index <= this.currentCheckpoint && !cp.isFinish) continue

      if (cp.bounds.containsPoint(playerPosition)) {
        if (cp.isFinish) {
          this.finishReached = true
          return { checkpoint: false, finish: true, index: cp.index }
        }
        this.currentCheckpoint = cp.index
        return { checkpoint: true, finish: false, index: cp.index }
      }
    }

    return { checkpoint: false, finish: false, index: this.currentCheckpoint }
  }

  getSpawnPosition(): THREE.Vector3 {
    if (this.checkpoints.length === 0) {
      return new THREE.Vector3(0, 2, 0)
    }
    return this.checkpoints[this.currentCheckpoint].position.clone().add(new THREE.Vector3(0, 1, 0))
  }

  reset(): void {
    this.currentCheckpoint = 0
    this.finishReached = false
  }

  clear(): void {
    this.checkpoints = []
    this.currentCheckpoint = 0
    this.finishReached = false
  }

  getCurrentIndex(): number {
    return this.currentCheckpoint
  }

  getCheckpoints(): Checkpoint[] {
    return this.checkpoints
  }
}
