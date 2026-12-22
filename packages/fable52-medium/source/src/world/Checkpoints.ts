import * as THREE from 'three';
import type { Checkpoint, LevelData } from './Level.ts';

/** Tracks the active checkpoint and draws a pair of slim beacons at each one. */
export class Checkpoints {
  readonly group = new THREE.Group();
  private list: Checkpoint[];
  private active = 0;
  private caps: THREE.Mesh[] = [];
  private idleMat = new THREE.MeshStandardMaterial({ color: 0xe0111c, emissive: 0x5a0006, roughness: 0.4 });
  private doneMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xbfc8d0, roughness: 0.4 });
  private postMat = new THREE.MeshStandardMaterial({ color: 0xd4d9df, roughness: 0.4, metalness: 0.5 });
  private postGeo = new THREE.BoxGeometry(0.1, 1.9, 0.1);
  private capGeo = new THREE.BoxGeometry(0.22, 0.42, 0.22);

  constructor(level: LevelData) {
    this.list = level.checkpoints;
    for (const cp of this.list) {
      if (cp.index === 0) {
        this.caps.push(new THREE.Mesh());
        continue;
      }
      const marker = new THREE.Group();
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(this.postGeo, this.postMat);
        post.position.set(cp.x + side * (cp.halfWidth - 0.9), cp.y + 0.95, cp.z);
        post.castShadow = true;
        marker.add(post);
        const cap = new THREE.Mesh(this.capGeo, this.idleMat);
        cap.position.set(post.position.x, cp.y + 2.1, cp.z);
        cap.castShadow = true;
        marker.add(cap);
        this.caps.push(cap);
      }
      this.group.add(marker);
    }
  }

  get current(): Checkpoint {
    return this.list[this.active];
  }

  reset(): void {
    this.active = 0;
    for (const cap of this.caps) cap.material = this.idleMat;
  }

  /** Returns the checkpoint that was just reached, if any. */
  update(x: number, y: number, z: number, grounded: boolean): Checkpoint | null {
    if (!grounded) return null;
    for (let i = this.list.length - 1; i > this.active; i--) {
      const cp = this.list[i];
      if (z <= cp.z + 0.5 && z >= cp.z - 7 && Math.abs(x - cp.x) <= cp.halfWidth && Math.abs(y - cp.y) < 1.2) {
        this.active = i;
        // Two caps per checkpoint (index 0 has a single placeholder).
        const first = 1 + (i - 1) * 2;
        this.caps[first].material = this.doneMat;
        this.caps[first + 1].material = this.doneMat;
        return cp;
      }
    }
    return null;
  }

  dispose(): void {
    this.idleMat.dispose();
    this.doneMat.dispose();
    this.postMat.dispose();
    this.postGeo.dispose();
    this.capGeo.dispose();
  }
}
