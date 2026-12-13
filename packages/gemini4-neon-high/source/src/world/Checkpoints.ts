import * as THREE from 'three';

export interface CheckpointData {
  index: number;
  name: string;
  sectionLabel: string;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
  reached: boolean;
  beaconMesh?: THREE.Mesh;
}

export interface HintZone {
  min: THREE.Vector3;
  max: THREE.Vector3;
  text: string;
}

export class CheckpointSystem {
  public readonly checkpoints: CheckpointData[] = [];
  public readonly hintZones: HintZone[] = [];
  public startPos = new THREE.Vector3(0, 48, 0);
  public startYaw = 0;
  public finishMin = new THREE.Vector3(-12, 41, -416);
  public finishMax = new THREE.Vector3(12, 54, -400);

  private activeIndex = -1;

  public reset(): void {
    this.activeIndex = -1;
    for (const cp of this.checkpoints) {
      cp.reached = false;
      if (cp.beaconMesh) {
        const mat = cp.beaconMesh.material as THREE.MeshStandardMaterial;
        mat.emissive.setHex(0x38b6ff);
        mat.color.setHex(0xffffff);
      }
    }
  }

  public addCheckpoint(cp: Omit<CheckpointData, 'reached'>): void {
    this.checkpoints.push({ ...cp, reached: false });
  }

  public addHintZone(min: THREE.Vector3, max: THREE.Vector3, text: string): void {
    this.hintZones.push({ min, max, text });
  }

  public getReachedCount(): number {
    return this.activeIndex + 1;
  }

  public getTotalCount(): number {
    return this.checkpoints.length;
  }

  public getRespawnTransform(): { position: THREE.Vector3; yaw: number } {
    if (this.activeIndex >= 0 && this.activeIndex < this.checkpoints.length) {
      const cp = this.checkpoints[this.activeIndex];
      return { position: cp.spawnPos.clone(), yaw: cp.spawnYaw };
    }
    return { position: this.startPos.clone(), yaw: this.startYaw };
  }

  public getCurrentSectionLabel(): string {
    if (this.activeIndex >= 0 && this.activeIndex < this.checkpoints.length) {
      return this.checkpoints[this.activeIndex].sectionLabel;
    }
    return '01 // LAUNCH DECK';
  }

  /**
   * Checks if player entered a new checkpoint trigger. Returns the newly reached checkpoint if any.
   */
  public checkCheckpoints(pos: THREE.Vector3): CheckpointData | null {
    for (let i = this.activeIndex + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (
        pos.x >= cp.triggerMin.x &&
        pos.x <= cp.triggerMax.x &&
        pos.y >= cp.triggerMin.y &&
        pos.y <= cp.triggerMax.y &&
        pos.z >= cp.triggerMin.z &&
        pos.z <= cp.triggerMax.z
      ) {
        for (let j = 0; j <= i; j++) {
          const reachedCp = this.checkpoints[j];
          reachedCp.reached = true;
          if (reachedCp.beaconMesh) {
            const mat = reachedCp.beaconMesh.material as THREE.MeshStandardMaterial;
            mat.emissive.setHex(0xe51924);
            mat.color.setHex(0xffd2d6);
          }
        }
        this.activeIndex = i;
        return cp;
      }
    }
    return null;
  }

  public checkFinish(pos: THREE.Vector3): boolean {
    return (
      pos.x >= this.finishMin.x &&
      pos.x <= this.finishMax.x &&
      pos.y >= this.finishMin.y &&
      pos.y <= this.finishMax.y &&
      pos.z >= this.finishMin.z &&
      pos.z <= this.finishMax.z
    );
  }

  public getActiveHint(pos: THREE.Vector3): string | null {
    for (let i = 0; i < this.hintZones.length; i++) {
      const h = this.hintZones[i];
      if (
        pos.x >= h.min.x &&
        pos.x <= h.max.x &&
        pos.y >= h.min.y &&
        pos.y <= h.max.y &&
        pos.z >= h.min.z &&
        pos.z <= h.max.z
      ) {
        return h.text;
      }
    }
    return null;
  }
}
