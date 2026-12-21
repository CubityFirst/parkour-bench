import * as THREE from 'three';
import type { PlayerState } from '../player/PlayerState';
import type { Box, Checkpoint } from './CourseBuilder';

/** Tracks progress through the checkpoints and animates their marker flags. */
export class Checkpoints {
  readonly group = new THREE.Group();
  private readonly flagGeometry = new THREE.PlaneGeometry(0.95, 0.5, 10, 2);
  private readonly restPositions: Float32Array;
  private readonly poleGeometry = new THREE.CylinderGeometry(0.035, 0.045, 3.1, 8);
  private readonly poleMaterial = new THREE.MeshStandardMaterial({ color: 0xdfe3e8, roughness: 0.5 });
  private readonly pendingMaterial = new THREE.MeshStandardMaterial({ color: 0xe0140f, roughness: 0.7, side: THREE.DoubleSide });
  private readonly reachedMaterial = new THREE.MeshStandardMaterial({ color: 0xf5f7fa, roughness: 0.7, side: THREE.DoubleSide });
  private readonly flags: THREE.Mesh[][] = [];
  private current = 0;

  constructor(private readonly list: readonly Checkpoint[]) {
    this.flagGeometry.translate(0.475, 0, 0);
    this.restPositions = Float32Array.from(this.flagGeometry.attributes.position.array);
    list.forEach((checkpoint, index) => {
      const { x, y, z, alongX, halfWidth } = checkpoint.gate;
      const pair: THREE.Mesh[] = [];
      for (const side of index === 0 ? [] : [-1, 1]) {
        const px = x + (alongX ? side * halfWidth : 0);
        const pz = z + (alongX ? 0 : side * halfWidth);
        const pole = new THREE.Mesh(this.poleGeometry, this.poleMaterial);
        pole.position.set(px, y + 1.55, pz);
        const flag = new THREE.Mesh(this.flagGeometry, this.pendingMaterial);
        flag.position.set(px, y + 2.8, pz);
        flag.rotation.y = 2.5;
        pole.castShadow = flag.castShadow = true;
        this.group.add(pole, flag);
        pair.push(flag);
      }
      this.flags.push(pair);
    });
  }

  get index(): number {
    return this.current;
  }

  get active(): Checkpoint {
    return this.list[this.current];
  }

  get count(): number {
    return this.list.length;
  }

  reset(): void {
    this.current = 0;
    for (const pair of this.flags) for (const flag of pair) flag.material = this.pendingMaterial;
  }

  /** Returns the checkpoint if one was newly reached. Skipping ahead is allowed. */
  update(p: PlayerState): Checkpoint | null {
    if (!p.grounded && p.mode !== 'scripted') return null;
    for (let i = this.list.length - 1; i > this.current; i--) {
      if (!inside(this.list[i].zone, p)) continue;
      for (let j = this.current + 1; j <= i; j++) for (const flag of this.flags[j]) flag.material = this.reachedMaterial;
      this.current = i;
      return this.list[i];
    }
    return null;
  }

  animate(time: number): void {
    const position = this.flagGeometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < position.count; i++) {
      const x = this.restPositions[i * 3];
      position.setZ(i, Math.sin(x * 6.5 - time * 7.5) * 0.11 * x + Math.sin(x * 3 - time * 4.1) * 0.06 * x);
      position.setY(i, this.restPositions[i * 3 + 1] - x * x * 0.1);
    }
    position.needsUpdate = true;
    this.flagGeometry.computeVertexNormals();
  }

  dispose(): void {
    this.flagGeometry.dispose();
    this.poleGeometry.dispose();
    for (const m of [this.poleMaterial, this.pendingMaterial, this.reachedMaterial]) m.dispose();
  }
}

export function inside(box: Box, p: { x: number; y: number; z: number }): boolean {
  return p.x > box.minX && p.x < box.maxX && p.y > box.minY && p.y < box.maxY && p.z > box.minZ && p.z < box.maxZ;
}
