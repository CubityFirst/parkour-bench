import * as THREE from 'three';

export interface CheckpointData {
  index: number;
  name: string;
  sectionLabel: string;
  spawnPosition: THREE.Vector3;
  spawnYaw: number;
  triggerCenter: THREE.Vector3;
  triggerHalfExtents: THREE.Vector3;
}

export interface HintZone {
  center: THREE.Vector3;
  halfExtents: THREE.Vector3;
  text: string;
}

export interface FinishZone {
  center: THREE.Vector3;
  halfExtents: THREE.Vector3;
}

export class CheckpointManager {
  public readonly checkpoints: CheckpointData[] = [];
  public readonly hintZones: HintZone[] = [];
  public finishZone: FinishZone | null = null;
  public fallRespawnY = 12;

  private activeIndex = 0;
  private reachedSet = new Set<number>([0]);

  public addCheckpoint(cp: CheckpointData): void {
    this.checkpoints.push(cp);
  }

  public addHintZone(zone: HintZone): void {
    this.hintZones.push(zone);
  }

  public setFinishZone(zone: FinishZone): void {
    this.finishZone = zone;
  }

  public reset(): void {
    this.activeIndex = 0;
    this.reachedSet.clear();
    this.reachedSet.add(0);
  }

  public getCurrentCheckpoint(): CheckpointData {
    return this.checkpoints[this.activeIndex] ?? this.checkpoints[0];
  }

  public getActiveIndex(): number {
    return this.activeIndex;
  }

  /**
   * Checks if player entered a new checkpoint trigger. Returns the newly reached checkpoint or null.
   */
  public checkTriggers(playerPos: THREE.Vector3): CheckpointData | null {
    for (let i = 0; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (i <= this.activeIndex && this.reachedSet.has(i)) continue;
      if (this.isInside(playerPos, cp.triggerCenter, cp.triggerHalfExtents)) {
        this.activeIndex = i;
        this.reachedSet.add(i);
        return cp;
      }
    }
    return null;
  }

  public checkFinish(playerPos: THREE.Vector3): boolean {
    if (!this.finishZone) return false;
    return this.isInside(playerPos, this.finishZone.center, this.finishZone.halfExtents);
  }

  public getActiveHint(playerPos: THREE.Vector3): string | null {
    for (let i = 0; i < this.hintZones.length; i++) {
      const hz = this.hintZones[i];
      if (this.isInside(playerPos, hz.center, hz.halfExtents)) {
        return hz.text;
      }
    }
    return null;
  }

  private isInside(p: THREE.Vector3, center: THREE.Vector3, half: THREE.Vector3): boolean {
    return (
      Math.abs(p.x - center.x) <= half.x &&
      Math.abs(p.y - center.y) <= half.y &&
      Math.abs(p.z - center.z) <= half.z
    );
  }
}
