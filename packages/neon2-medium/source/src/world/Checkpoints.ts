import * as THREE from 'three';
import type { MaterialPalette } from './Materials';

export interface CheckpointDef {
  index: number;
  name: string;
  sectionName: string;
  spawnPos: THREE.Vector3;
  spawnYaw: number;
  triggerMin: THREE.Vector3;
  triggerMax: THREE.Vector3;
  beaconPos: THREE.Vector3;
}

export interface FinishZoneDef {
  min: THREE.Vector3;
  max: THREE.Vector3;
  beaconPos: THREE.Vector3;
}

export class CheckpointManager {
  public readonly checkpoints: CheckpointDef[] = [];
  public finishZone: FinishZoneDef | null = null;
  public activeIndex = 0;
  public fallY = -30;

  private readonly beaconMeshes: THREE.Mesh[] = [];
  private finishRing: THREE.Mesh | null = null;
  private finishPillar: THREE.Mesh | null = null;
  private palette: MaterialPalette;
  private animTime = 0;

  constructor(palette: MaterialPalette) {
    this.palette = palette;
  }

  public addCheckpoint(def: CheckpointDef, parentGroup: THREE.Group): void {
    this.checkpoints.push(def);

    // Visual checkpoint pad + sleek light frame (skipped for index 0 start pad)
    if (def.index > 0) {
      const padGeo = new THREE.BoxGeometry(3.2, 0.08, 3.2);
      const pad = new THREE.Mesh(padGeo, this.palette.checkpointIdle);
      pad.position.copy(def.beaconPos);
      pad.position.y += 0.04;
      parentGroup.add(pad);
      this.beaconMeshes[def.index] = pad;
    }
  }

  public setFinishZone(def: FinishZoneDef, parentGroup: THREE.Group): void {
    this.finishZone = def;

    // Dramatic red rooftop finish arch + glowing vertical beacon
    const group = new THREE.Group();
    group.position.copy(def.beaconPos);

    const postGeo = new THREE.BoxGeometry(0.42, 4.6, 0.42);
    const leftPost = new THREE.Mesh(postGeo, this.palette.redAccent);
    leftPost.position.set(-3.2, 2.3, 0);
    leftPost.castShadow = true;

    const rightPost = new THREE.Mesh(postGeo, this.palette.redAccent);
    rightPost.position.set(3.2, 2.3, 0);
    rightPost.castShadow = true;

    const crossBar = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.55, 0.55),
      this.palette.redAccent
    );
    crossBar.position.set(0, 4.75, 0);
    crossBar.castShadow = true;

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 0.12, 4.2),
      this.palette.redRamp
    );
    pad.position.set(0, 0.06, 0);
    pad.receiveShadow = true;

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.4, 24, 20, 1, true),
      this.palette.finishBeacon
    );
    pillar.position.set(0, 12, 0);
    this.finishPillar = pillar;

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.0, 0.12, 12, 32),
      this.palette.finishBeacon
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 1.8, 0);
    this.finishRing = ring;

    group.add(leftPost, rightPost, crossBar, pad, pillar, ring);
    parentGroup.add(group);
  }

  public reset(): void {
    this.activeIndex = 0;
    for (let i = 1; i < this.beaconMeshes.length; i++) {
      const m = this.beaconMeshes[i];
      if (m) m.material = this.palette.checkpointIdle;
    }
  }

  public getCurrentSpawn(): { pos: THREE.Vector3; yaw: number } {
    const cp = this.checkpoints[this.activeIndex] ?? this.checkpoints[0];
    return {
      pos: cp.spawnPos.clone(),
      yaw: cp.spawnYaw,
    };
  }

  /** Returns newly activated checkpoint if player crossed a higher checkpoint, else null. */
  public checkTriggers(playerPos: THREE.Vector3): CheckpointDef | null {
    for (let i = this.activeIndex + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (
        playerPos.x >= cp.triggerMin.x &&
        playerPos.x <= cp.triggerMax.x &&
        playerPos.y >= cp.triggerMin.y &&
        playerPos.y <= cp.triggerMax.y &&
        playerPos.z >= cp.triggerMin.z &&
        playerPos.z <= cp.triggerMax.z
      ) {
        this.activeIndex = i;
        for (let j = 1; j <= i; j++) {
          const m = this.beaconMeshes[j];
          if (m) m.material = this.palette.checkpointActive;
        }
        return cp;
      }
    }
    return null;
  }

  public isInsideFinish(playerPos: THREE.Vector3): boolean {
    const f = this.finishZone;
    if (!f) return false;
    return (
      playerPos.x >= f.min.x &&
      playerPos.x <= f.max.x &&
      playerPos.y >= f.min.y &&
      playerPos.y <= f.max.y &&
      playerPos.z >= f.min.z &&
      playerPos.z <= f.max.z
    );
  }

  public updateVisuals(dt: number): void {
    this.animTime += dt;
    if (this.finishRing) {
      this.finishRing.position.y = 1.6 + Math.sin(this.animTime * 2.4) * 0.45;
      this.finishRing.rotation.z = this.animTime * 0.8;
    }
    if (this.finishPillar) {
      this.finishPillar.rotation.y = this.animTime * 0.5;
    }
  }
}
