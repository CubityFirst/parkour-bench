import * as THREE from 'three';
import { SectionInfo } from '../game/GameState';
import { WorldMaterials } from './Materials';

export interface CheckpointDef {
  id: number;
  position: THREE.Vector3; // spawn feet position
  yaw: number;
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
  section: SectionInfo;
  fallFloorY: number;
}

export interface CheckpointVisual {
  def: CheckpointDef;
  group: THREE.Group;
  indicatorMeshes: THREE.Mesh[];
  activated: boolean;
}

export class CheckpointManager {
  public readonly checkpoints: CheckpointVisual[] = [];
  public activeIndex = -1; // -1 = initial start spawn
  public readonly startSpawn = new THREE.Vector3(0, 40.02, 8.0);
  public readonly startYaw = 0;
  public readonly startFallFloorY = 26.0;
  public readonly startSection: SectionInfo = {
    index: 0,
    code: 'SECTION 01',
    name: 'ROOFTOP WARMUP',
    hint: '[WASD] Move  ·  [SHIFT] Sprint  ·  [E] Vault  ·  [CTRL / C] Slide',
  };

  private materials: WorldMaterials;
  private geometries: THREE.BufferGeometry[] = [];

  constructor(materials: WorldMaterials) {
    this.materials = materials;
  }

  public addCheckpoint(def: CheckpointDef, parent: THREE.Group): void {
    const group = new THREE.Group();
    group.position.copy(def.position);

    const postGeo = new THREE.BoxGeometry(0.28, 3.6, 0.28);
    const barGeo = new THREE.BoxGeometry(5.6, 0.28, 0.34);
    const stripGeo = new THREE.BoxGeometry(0.14, 3.2, 0.34);
    const floorStripGeo = new THREE.BoxGeometry(5.2, 0.04, 0.35);
    this.geometries.push(postGeo, barGeo, stripGeo, floorStripGeo);

    const leftPost = new THREE.Mesh(postGeo, this.materials.whiteWall);
    leftPost.position.set(-2.7, 1.8, 0);
    leftPost.castShadow = true;
    leftPost.receiveShadow = true;
    group.add(leftPost);

    const rightPost = new THREE.Mesh(postGeo, this.materials.whiteWall);
    rightPost.position.set(2.7, 1.8, 0);
    rightPost.castShadow = true;
    rightPost.receiveShadow = true;
    group.add(rightPost);

    const topBar = new THREE.Mesh(barGeo, this.materials.whiteWall);
    topBar.position.set(0, 3.65, 0);
    topBar.castShadow = true;
    group.add(topBar);

    const leftLight = new THREE.Mesh(stripGeo, this.materials.checkpointIdle);
    leftLight.position.set(-2.5, 1.8, 0);
    group.add(leftLight);

    const rightLight = new THREE.Mesh(stripGeo, this.materials.checkpointIdle);
    rightLight.position.set(2.5, 1.8, 0);
    group.add(rightLight);

    const floorLight = new THREE.Mesh(floorStripGeo, this.materials.checkpointIdle);
    floorLight.position.set(0, 0.02, 0);
    group.add(floorLight);

    parent.add(group);
    this.checkpoints.push({
      def,
      group,
      indicatorMeshes: [leftLight, rightLight, floorLight],
      activated: false,
    });
  }

  public reset(): void {
    this.activeIndex = -1;
    for (const cp of this.checkpoints) {
      cp.activated = false;
      for (const m of cp.indicatorMeshes) {
        m.material = this.materials.checkpointIdle;
      }
    }
  }

  public getCurrentSpawn(): { position: THREE.Vector3; yaw: number; fallFloorY: number } {
    if (this.activeIndex < 0 || this.activeIndex >= this.checkpoints.length) {
      return {
        position: this.startSpawn.clone(),
        yaw: this.startYaw,
        fallFloorY: this.startFallFloorY,
      };
    }
    const def = this.checkpoints[this.activeIndex].def;
    return {
      position: def.position.clone().add(new THREE.Vector3(0, 0.05, 0)),
      yaw: def.yaw,
      fallFloorY: def.fallFloorY,
    };
  }

  public getCurrentSection(): SectionInfo {
    if (this.activeIndex < 0 || this.activeIndex >= this.checkpoints.length) {
      return this.startSection;
    }
    return this.checkpoints[this.activeIndex].def.section;
  }

  public getReachedCount(): number {
    return this.activeIndex + 1;
  }

  /**
   * Checks whether player entered a new checkpoint trigger.
   * Returns the newly activated CheckpointDef if one was triggered.
   */
  public checkTriggers(playerPos: THREE.Vector3): CheckpointDef | null {
    for (let i = this.activeIndex + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      const min = cp.def.triggerMin;
      const max = cp.def.triggerMax;
      if (
        playerPos.x >= min.x &&
        playerPos.x <= max.x &&
        playerPos.y >= min.y &&
        playerPos.y <= max.y &&
        playerPos.z >= min.z &&
        playerPos.z <= max.z
      ) {
        // Activate this and any skipped earlier checkpoints
        for (let j = 0; j <= i; j++) {
          this.checkpoints[j].activated = true;
          for (const m of this.checkpoints[j].indicatorMeshes) {
            m.material = this.materials.checkpointActive;
          }
        }
        this.activeIndex = i;
        return cp.def;
      }
    }
    return null;
  }

  public dispose(): void {
    for (const g of this.geometries) g.dispose();
  }
}
