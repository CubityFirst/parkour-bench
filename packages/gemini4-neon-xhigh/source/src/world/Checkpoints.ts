import * as THREE from 'three';

export interface CheckpointDef {
  id: string;
  index: number;
  section: number;
  title: string;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  triggerBox: THREE.Box3;
  indicatorMesh?: THREE.Mesh;
}

export interface HintZone {
  id: string;
  bounds: THREE.Box3;
  key: string;
  label: string;
  accent?: boolean;
}

export interface FinishTrigger {
  bounds: THREE.Box3;
  beaconMesh?: THREE.Mesh;
}

/**
 * Manages ordered checkpoints, section tracking, contextual tutorial hint zones,
 * fall-respawn detection, and finish line completion.
 */
export class CheckpointManager {
  public readonly checkpoints: CheckpointDef[] = [];
  public readonly hintZones: HintZone[] = [];
  public finishTrigger: FinishTrigger | null = null;
  public fallThresholdY = 20;

  private activeIndex = 0;

  public clear(): void {
    this.checkpoints.length = 0;
    this.hintZones.length = 0;
    this.finishTrigger = null;
    this.activeIndex = 0;
  }

  public addCheckpoint(cp: CheckpointDef): void {
    this.checkpoints.push(cp);
  }

  public addHintZone(zone: HintZone): void {
    this.hintZones.push(zone);
  }

  public setFinishTrigger(trigger: FinishTrigger): void {
    this.finishTrigger = trigger;
  }

  public resetRun(): void {
    this.activeIndex = 0;
    for (let i = 0; i < this.checkpoints.length; i++) {
      this.updateCheckpointVisual(this.checkpoints[i], i === 0);
    }
  }

  public getCurrentCheckpoint(): CheckpointDef {
    return this.checkpoints[this.activeIndex] ?? this.checkpoints[0];
  }

  public getActiveIndex(): number {
    return this.activeIndex;
  }

  public getTotalCheckpoints(): number {
    return Math.max(0, this.checkpoints.length - 1);
  }

  public getCurrentSection(): number {
    return this.getCurrentCheckpoint()?.section ?? 1;
  }

  /**
   * Checks whether the player entered any forward checkpoint trigger.
   * Returns the newly activated checkpoint or null.
   */
  public checkProgression(playerPos: THREE.Vector3): CheckpointDef | null {
    for (let i = this.activeIndex + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (cp.triggerBox.containsPoint(playerPos)) {
        this.activeIndex = i;
        this.updateCheckpointVisual(cp, true);
        return cp;
      }
    }
    return null;
  }

  public checkFinished(playerPos: THREE.Vector3): boolean {
    if (!this.finishTrigger) return false;
    return this.finishTrigger.bounds.containsPoint(playerPos);
  }

  public isOutOfBounds(playerPos: THREE.Vector3): boolean {
    return playerPos.y < this.fallThresholdY;
  }

  public findActiveHint(playerPos: THREE.Vector3): HintZone | null {
    for (let i = 0; i < this.hintZones.length; i++) {
      if (this.hintZones[i].bounds.containsPoint(playerPos)) {
        return this.hintZones[i];
      }
    }
    return null;
  }

  private updateCheckpointVisual(cp: CheckpointDef, reached: boolean): void {
    if (!cp.indicatorMesh) return;
    const mat = cp.indicatorMesh.material as THREE.MeshStandardMaterial;
    if (reached) {
      mat.color.setHex(0xffffff);
      mat.emissive.setHex(0x38bdf8);
      mat.emissiveIntensity = 0.7;
    } else {
      mat.color.setHex(0xff2828);
      mat.emissive.setHex(0xff1e1e);
      mat.emissiveIntensity = 0.9;
    }
  }
}
