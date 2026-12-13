import * as THREE from 'three';

export interface CheckpointData {
  index: number;
  name: string;
  position: THREE.Vector3;
  spawnYaw: number;
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
  reached: boolean;
}

export interface HintZone {
  text: string;
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export class CheckpointSystem {
  public checkpoints: CheckpointData[] = [];
  public hintZones: HintZone[] = [];
  public finishMin = new THREE.Vector3();
  public finishMax = new THREE.Vector3();
  public currentCheckpointIndex = 0;
  public fallThresholdY = -22;

  public addCheckpoint(
    name: string,
    spawnPos: THREE.Vector3,
    spawnYaw: number,
    triggerHalfSize: THREE.Vector3
  ): void {
    const index = this.checkpoints.length;
    this.checkpoints.push({
      index,
      name,
      position: spawnPos.clone(),
      spawnYaw,
      triggerMin: spawnPos.clone().sub(triggerHalfSize),
      triggerMax: spawnPos.clone().add(triggerHalfSize),
      reached: index === 0,
    });
  }

  public addHintZone(text: string, center: THREE.Vector3, halfSize: THREE.Vector3): void {
    this.hintZones.push({
      text,
      min: center.clone().sub(halfSize),
      max: center.clone().add(halfSize),
    });
  }

  public setFinishZone(center: THREE.Vector3, halfSize: THREE.Vector3): void {
    this.finishMin.copy(center).sub(halfSize);
    this.finishMax.copy(center).add(halfSize);
  }

  public getCurrentSpawn(): { position: THREE.Vector3; yaw: number } {
    const cp = this.checkpoints[this.currentCheckpointIndex] ?? this.checkpoints[0];
    return {
      position: cp.position.clone(),
      yaw: cp.spawnYaw,
    };
  }

  public resetAll(): void {
    this.currentCheckpointIndex = 0;
    for (let i = 0; i < this.checkpoints.length; i++) {
      this.checkpoints[i].reached = i === 0;
    }
  }

  public checkProgress(playerPos: THREE.Vector3): {
    newCheckpoint: CheckpointData | null;
    finished: boolean;
    hint: string | null;
  } {
    let newCheckpoint: CheckpointData | null = null;

    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (!cp.reached && this.pointInBox(playerPos, cp.triggerMin, cp.triggerMax)) {
        cp.reached = true;
        if (cp.index > this.currentCheckpointIndex) {
          this.currentCheckpointIndex = cp.index;
          newCheckpoint = cp;
        }
      }
    }

    const finished = this.pointInBox(playerPos, this.finishMin, this.finishMax);

    let hint: string | null = null;
    for (let i = 0; i < this.hintZones.length; i++) {
      const hz = this.hintZones[i];
      if (this.pointInBox(playerPos, hz.min, hz.max)) {
        hint = hz.text;
        break;
      }
    }

    return { newCheckpoint, finished, hint };
  }

  private pointInBox(p: THREE.Vector3, min: THREE.Vector3, max: THREE.Vector3): boolean {
    return (
      p.x >= min.x &&
      p.x <= max.x &&
      p.y >= min.y &&
      p.y <= max.y &&
      p.z >= min.z &&
      p.z <= max.z
    );
  }
}
