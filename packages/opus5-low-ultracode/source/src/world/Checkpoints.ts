import * as THREE from 'three';

export interface Checkpoint {
  index: number;
  name: string;
  /** Feet position the player respawns at. */
  spawn: THREE.Vector3;
  /** Yaw the camera faces on respawn. */
  yaw: number;
  /** Axis-aligned trigger volume. */
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** Marker meshes, recoloured on activation. */
  markers: THREE.Mesh[];
  activated: boolean;
  /** Optional contextual hint shown when reached. */
  hint?: string;
}

const ACTIVE_COLOR = new THREE.Color(0x19c46a);

/**
 * Linear checkpoint chain. Triggers only fire forward (a later checkpoint can
 * never be un-set by walking back), which keeps respawn behaviour predictable.
 */
export class CheckpointSystem {
  readonly checkpoints: Checkpoint[] = [];
  current = 0;
  resets = 0;

  onActivate: ((cp: Checkpoint) => void) | null = null;

  add(cp: Checkpoint): void {
    this.checkpoints.push(cp);
  }

  reset(): void {
    this.current = 0;
    this.resets = 0;
    for (const cp of this.checkpoints) {
      cp.activated = cp.index === 0;
      this.paint(cp);
    }
  }

  private paint(cp: Checkpoint): void {
    for (const m of cp.markers) {
      const mat = m.material as THREE.MeshStandardMaterial;
      if (cp.activated) {
        mat.color.copy(ACTIVE_COLOR);
        mat.emissive.copy(ACTIVE_COLOR).multiplyScalar(0.35);
      }
    }
  }

  /** Call every frame with the player's feet position. */
  update(pos: THREE.Vector3): Checkpoint | null {
    for (let i = this.current + 1; i < this.checkpoints.length; i++) {
      const cp = this.checkpoints[i];
      if (
        pos.x >= cp.min.x &&
        pos.x <= cp.max.x &&
        pos.z >= cp.min.z &&
        pos.z <= cp.max.z &&
        pos.y >= cp.min.y &&
        pos.y <= cp.max.y
      ) {
        // Activate this one and everything before it (skipping is allowed —
        // a skilled shortcut should never cost the player their progress).
        for (let j = 0; j <= i; j++) {
          if (!this.checkpoints[j].activated) {
            this.checkpoints[j].activated = true;
            this.paint(this.checkpoints[j]);
          }
        }
        this.current = i;
        this.onActivate?.(cp);
        return cp;
      }
    }
    return null;
  }

  get active(): Checkpoint {
    return this.checkpoints[this.current];
  }
}
