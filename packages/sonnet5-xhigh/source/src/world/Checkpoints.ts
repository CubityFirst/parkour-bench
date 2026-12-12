import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';

export interface CheckpointHit {
  type: 'checkpoint' | 'finish';
  index: number;
}

/** Tracks checkpoint/finish marker meshes for a gentle idle animation and resolves
 *  which trigger volume (if any) the player is currently standing in. */
export class CheckpointSystem {
  private markers: THREE.Object3D[] = [];
  private time = 0;

  registerMarker(obj: THREE.Object3D): void {
    this.markers.push(obj);
  }

  update(
    dt: number,
    world: CollisionWorld,
    playerMin: THREE.Vector3,
    playerMax: THREE.Vector3,
    currentCheckpoint: number,
  ): CheckpointHit | null {
    this.time += dt;
    for (let i = 0; i < this.markers.length; i++) {
      const m = this.markers[i];
      m.rotation.y += dt * 0.5;
      const s = 1 + Math.sin(this.time * 2 + i) * 0.05;
      m.scale.set(s, 1, s);
    }

    const hits = world.triggersOverlapping(playerMin, playerMax);
    for (const t of hits) {
      if (t.kind === 'finish') return { type: 'finish', index: 0 };
      if (t.kind === 'checkpoint' && t.index > currentCheckpoint) return { type: 'checkpoint', index: t.index };
    }
    return null;
  }
}
