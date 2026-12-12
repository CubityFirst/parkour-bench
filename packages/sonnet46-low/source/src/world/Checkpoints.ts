import * as THREE from 'three';
import type { CollisionWorld } from './CollisionWorld.js';

export interface CheckpointData {
  index: number;
  position: THREE.Vector3; // spawn point
  name: string;
}

export class Checkpoints {
  private list: CheckpointData[] = [];
  private triggers: Array<{ min: THREE.Vector3; max: THREE.Vector3; index: number }> = [];
  private activated = new Set<number>();
  private current = 0;

  onCheckpoint: (cp: CheckpointData) => void = () => {};
  onFinish: () => void = () => {};

  private finishTrigger: { min: THREE.Vector3; max: THREE.Vector3} | null = null;
  private finished = false;

  add(
    spawnX: number, spawnY: number, spawnZ: number,
    triggerCX: number, triggerCZ: number,
    triggerW: number, triggerD: number,
    name: string,
    scene: THREE.Scene
  ): CheckpointData {
    const index = this.list.length;
    const cp: CheckpointData = {
      index,
      position: new THREE.Vector3(spawnX, spawnY, spawnZ),
      name,
    };
    this.list.push(cp);

    this.triggers.push({
      min: new THREE.Vector3(triggerCX - triggerW / 2, spawnY - 1, triggerCZ - triggerD / 2),
      max: new THREE.Vector3(triggerCX + triggerW / 2, spawnY + 4, triggerCZ + triggerD / 2),
      index,
    });

    // Visual checkpoint arch
    this.createMarker(triggerCX, spawnY, triggerCZ, triggerW, scene, false);

    return cp;
  }

  setFinish(
    spawnX: number, spawnY: number, spawnZ: number,
    triggerCX: number, triggerCZ: number,
    scene: THREE.Scene
  ) {
    this.finishTrigger = {
      min: new THREE.Vector3(triggerCX - 5, spawnY - 1, triggerCZ - 3),
      max: new THREE.Vector3(triggerCX + 5, spawnY + 5, triggerCZ + 3),
    };
    this.createMarker(triggerCX, spawnY, triggerCZ, 10, scene, true);
  }

  private createMarker(cx: number, cy: number, cz: number, width: number, scene: THREE.Scene, isFinish: boolean) {
    const col = isFinish ? 0xe63946 : 0xff6b35;
    const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.3 });

    const poleGeo = new THREE.BoxGeometry(0.15, 3.5, 0.15);
    const left = new THREE.Mesh(poleGeo, mat);
    left.position.set(cx - width / 2, cy + 1.75, cz);
    left.castShadow = true;
    scene.add(left);

    const right = new THREE.Mesh(poleGeo, mat);
    right.position.set(cx + width / 2, cy + 1.75, cz);
    right.castShadow = true;
    scene.add(right);

    const barGeo = new THREE.BoxGeometry(width + 0.15, 0.2, 0.2);
    const bar = new THREE.Mesh(barGeo, mat);
    bar.position.set(cx, cy + 3.5, cz);
    scene.add(bar);

    if (isFinish) {
      const bannerGeo = new THREE.PlaneGeometry(width - 0.5, 2);
      const bannerMat = new THREE.MeshStandardMaterial({
        color: 0xe63946,
        emissive: 0xe63946,
        emissiveIntensity: 0.4,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      });
      const banner = new THREE.Mesh(bannerGeo, bannerMat);
      banner.position.set(cx, cy + 2.5, cz);
      scene.add(banner);
    }
  }

  check(playerPos: THREE.Vector3): void {
    if (this.finished) return;

    // Check finish
    if (this.finishTrigger) {
      const f = this.finishTrigger;
      if (
        playerPos.x > f.min.x && playerPos.x < f.max.x &&
        playerPos.y > f.min.y && playerPos.y < f.max.y &&
        playerPos.z > f.min.z && playerPos.z < f.max.z
      ) {
        this.finished = true;
        this.onFinish();
        return;
      }
    }

    for (const t of this.triggers) {
      if (this.activated.has(t.index)) continue;
      if (
        playerPos.x > t.min.x && playerPos.x < t.max.x &&
        playerPos.y > t.min.y && playerPos.y < t.max.y &&
        playerPos.z > t.min.z && playerPos.z < t.max.z
      ) {
        this.activated.add(t.index);
        this.current = Math.max(this.current, t.index);
        this.onCheckpoint(this.list[t.index]);
      }
    }
  }

  getCurrentSpawn(): THREE.Vector3 {
    return this.list[this.current]?.position.clone() ?? new THREE.Vector3(0, 17, 0);
  }

  reset() {
    this.activated.clear();
    this.current = 0;
    this.finished = false;
  }
}
