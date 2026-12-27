import * as THREE from 'three';
import { SplitRecord } from '../game/GameState';
import { MaterialPalette } from './Materials';

export interface CheckpointDef {
  index: number;
  name: string;
  spawn: THREE.Vector3;
  yaw: number;
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
  respawnFloorY: number;
  lightMeshes: THREE.Mesh[];
}

export interface FinishZone {
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
}

export interface HintZone {
  id: string;
  text: string;
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export class CheckpointManager {
  public readonly checkpoints: CheckpointDef[] = [];
  public readonly hintZones: HintZone[] = [];
  public finishZone: FinishZone | null = null;

  public activeIndex = 0;
  public readonly splits: SplitRecord[] = [];

  private readonly startSpawn: THREE.Vector3;
  private readonly startYaw: number;
  private readonly materials: MaterialPalette;

  constructor(startSpawn: THREE.Vector3, startYaw: number, materials: MaterialPalette) {
    this.startSpawn = startSpawn.clone();
    this.startYaw = startYaw;
    this.materials = materials;
  }

  public addCheckpoint(def: CheckpointDef): void {
    this.checkpoints.push(def);
  }

  public addHintZone(zone: HintZone): void {
    this.hintZones.push(zone);
  }

  public setFinishZone(zone: FinishZone): void {
    this.finishZone = zone;
  }

  public reset(): void {
    this.activeIndex = 0;
    this.splits.length = 0;
    for (const cp of this.checkpoints) {
      for (const m of cp.lightMeshes) {
        m.material = this.materials.checkpointLight;
      }
    }
  }

  public getCurrentSpawn(): { position: THREE.Vector3; yaw: number; respawnFloorY: number } {
    if (this.activeIndex <= 0) {
      return {
        position: this.startSpawn.clone(),
        yaw: this.startYaw,
        respawnFloorY: this.startSpawn.y - 16,
      };
    }
    const cp = this.checkpoints[this.activeIndex - 1];
    return {
      position: cp.spawn.clone(),
      yaw: cp.yaw,
      respawnFloorY: cp.respawnFloorY,
    };
  }

  /**
   * Checks whether the player passed any next checkpoint, fell below respawn Y,
   * or crossed the finish line.
   */
  public checkTriggers(
    playerPos: THREE.Vector3,
    elapsedTime: number
  ): {
    activatedCheckpoint: CheckpointDef | null;
    reachedFinish: boolean;
    fellOff: boolean;
    activeHint: string | null;
  } {
    let activatedCheckpoint: CheckpointDef | null = null;
    let reachedFinish = false;

    // Check forward checkpoints (allow skipping ahead in case of crazy speedrun routes)
    for (let i = this.activeIndex; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (this.pointInBox(playerPos, cp.triggerMin, cp.triggerMax)) {
        this.activeIndex = i + 1;
        activatedCheckpoint = cp;
        this.splits.push({
          index: cp.index,
          name: cp.name,
          time: elapsedTime,
        });
        for (const m of cp.lightMeshes) {
          m.material = this.materials.checkpointActive;
        }
        break;
      }
    }

    if (this.finishZone && this.pointInBox(playerPos, this.finishZone.triggerMin, this.finishZone.triggerMax)) {
      reachedFinish = true;
    }

    const respawnY = this.getCurrentSpawn().respawnFloorY;
    const fellOff = playerPos.y < respawnY;

    let activeHint: string | null = null;
    for (let i = 0; i < this.hintZones.length; i++) {
      const hz = this.hintZones[i];
      if (this.pointInBox(playerPos, hz.min, hz.max)) {
        activeHint = hz.text;
        break;
      }
    }

    return {
      activatedCheckpoint,
      reachedFinish,
      fellOff,
      activeHint,
    };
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
