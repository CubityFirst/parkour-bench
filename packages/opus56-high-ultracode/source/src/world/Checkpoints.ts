import * as THREE from 'three';
import { CHECKPOINTS, FINISH, PIECES } from './Course.ts';
import type { Checkpoint } from './Course.ts';

const WAITING = new THREE.Color(1.7, 0.02, 0.015);
/** The lamps sit on top of the posts drawn by checkpointPad(). */
const POST_HEIGHT = 1.1;
const LAMP_HEIGHT = 0.14;
const REACHED = new THREE.Color(1.5, 1.7, 1.8);

/** Decides which checkpoint the runner has reached and lights its markers. */
export class Checkpoints {
  readonly object: THREE.InstancedMesh;
  readonly list: readonly Checkpoint[] = CHECKPOINTS;
  private readonly geometry = new THREE.BoxGeometry(0.1, LAMP_HEIGHT, 0.16);
  private readonly material = new THREE.MeshBasicMaterial();

  constructor() {
    // The pads stand in route order, one for each checkpoint after the start.
    const pads = PIECES.filter((piece) => piece.kind === 'checkpointPad');
    this.object = new THREE.InstancedMesh(this.geometry, this.material, pads.length * 2);
    const matrix = new THREE.Matrix4();
    pads.forEach((pad, index) => {
      const yaw = pad.yaw ?? 0;
      for (const side of [-1, 1]) {
        const offset = side * pad.w / 2;
        matrix.makeRotationY(yaw).setPosition(
          pad.x + Math.cos(yaw) * offset, pad.y + POST_HEIGHT + LAMP_HEIGHT / 2, pad.z - Math.sin(yaw) * offset);
        this.object.setMatrixAt(index * 2 + (side + 1) / 2, matrix);
      }
    });
    this.object.frustumCulled = false;
    this.showProgress(0);
  }

  /** Index of a checkpoint after `current` that contains this position (jumping through counts), or null. */
  reached(current: number, x: number, y: number, z: number): number | null {
    // Later ones count too, so an unusual line can never miss its checkpoint.
    for (let i = this.list.length - 1; i > current; i--) {
      const { trigger, y: floor } = this.list[i];
      if (y < floor - 0.4 || y > floor + 3) continue;
      if (x > trigger.minX && x < trigger.maxX && z > trigger.minZ && z < trigger.maxZ) return i;
    }
    return null;
  }

  crossedFinish(x: number, y: number, z: number): boolean {
    return x < FINISH.x && z > FINISH.minZ && z < FINISH.maxZ && y > FINISH.minY && y < FINISH.maxY;
  }

  /** Lights every marker up to and including checkpoint `current`. */
  showProgress(current: number): void {
    for (let i = 0; i < this.object.count; i++) {
      this.object.setColorAt(i, Math.floor(i / 2) < current ? REACHED : WAITING);
    }
    if (this.object.instanceColor) this.object.instanceColor.needsUpdate = true;
  }

  dispose(): void {
    this.object.dispose();
    this.geometry.dispose();
    this.material.dispose();
  }
}
