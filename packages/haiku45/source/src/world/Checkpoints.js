import * as THREE from 'three';
export class CheckpointSystem {
    constructor() {
        Object.defineProperty(this, "checkpoints", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: []
        });
        Object.defineProperty(this, "currentCheckpoint", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: 0
        });
    }
    addCheckpoint(position) {
        const checkpoint = {
            position: position.clone(),
            id: this.checkpoints.length
        };
        this.checkpoints.push(checkpoint);
        return checkpoint;
    }
    getCheckpointPosition(id) {
        if (id < 0 || id >= this.checkpoints.length) {
            return this.checkpoints[0]?.position.clone() ?? new THREE.Vector3(0, 2, 0);
        }
        return this.checkpoints[id].position.clone();
    }
    setCurrentCheckpoint(id) {
        this.currentCheckpoint = Math.max(0, Math.min(id, this.checkpoints.length - 1));
    }
    getCurrentCheckpointPosition() {
        return this.getCheckpointPosition(this.currentCheckpoint);
    }
    reset() {
        this.currentCheckpoint = 0;
    }
    clear() {
        this.checkpoints = [];
        this.currentCheckpoint = 0;
    }
}
