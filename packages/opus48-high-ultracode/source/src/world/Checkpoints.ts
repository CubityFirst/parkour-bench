import * as THREE from 'three';
import type { Checkpoint } from '../types';

/**
 * Tracks the active checkpoint and tests the player against checkpoint and
 * kill volumes. The highest-index checkpoint reached becomes the respawn point.
 */
export class CheckpointManager {
  private checkpoints: Checkpoint[] = [];
  private activeIndex = 0;

  onActivate: ((cp: Checkpoint) => void) | null = null;

  constructor(private readonly killY: number) {}

  setCheckpoints(list: Checkpoint[]): void {
    this.checkpoints = [...list].sort((a, b) => a.index - b.index);
    this.activeIndex = 0;
  }

  get active(): Checkpoint | null {
    return this.checkpoints[this.activeIndex] ?? null;
  }

  reset(): void {
    this.activeIndex = 0;
  }

  /** Current respawn transform. */
  respawnTransform(): { position: THREE.Vector3; yaw: number } {
    const cp = this.active;
    if (!cp) {
      return { position: new THREE.Vector3(0, 42, 0), yaw: -Math.PI / 2 };
    }
    return { position: cp.position.clone(), yaw: cp.yaw };
  }

  /** True if the player fell below the kill plane. */
  isBelowKill(y: number): boolean {
    return y < this.killY;
  }

  /**
   * Test player position against checkpoint triggers; advance the active
   * checkpoint if a later one is entered.
   */
  update(playerPos: THREE.Vector3): void {
    for (const cp of this.checkpoints) {
      if (cp.index <= this.activeIndex) continue;
      if (this.inside(playerPos, cp)) {
        this.activeIndex = cp.index;
        this.onActivate?.(cp);
      }
    }
  }

  private inside(p: THREE.Vector3, cp: Checkpoint): boolean {
    const b = cp.trigger;
    return (
      p.x >= b.min.x && p.x <= b.max.x &&
      p.y >= b.min.y && p.y <= b.max.y &&
      p.z >= b.min.z && p.z <= b.max.z
    );
  }
}
