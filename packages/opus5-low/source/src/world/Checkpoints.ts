import * as THREE from 'three'

export interface Checkpoint {
  /** Respawn feet position. */
  position: THREE.Vector3
  /** Respawn look direction (radians, same convention as the camera yaw). */
  yaw: number
  /** Name shown in the HUD when reached. */
  label: string
  /** Axis-aligned trigger volume, world space. */
  min: THREE.Vector3
  max: THREE.Vector3
  /** Optional one-shot hint shown on arrival. */
  hint?: string
}

/**
 * Tracks which checkpoint the player has reached. Checkpoints only ever
 * move forward, so backtracking can't cost you progress.
 */
export class CheckpointManager {
  index = 0
  constructor(public readonly list: Checkpoint[]) {}

  get current(): Checkpoint {
    return this.list[this.index]
  }

  reset(): void {
    this.index = 0
  }

  /**
   * Check the player against every later checkpoint volume.
   * Returns the newly reached checkpoint, or null.
   */
  test(position: THREE.Vector3): Checkpoint | null {
    for (let i = this.list.length - 1; i > this.index; i--) {
      const c = this.list[i]
      if (
        position.x >= c.min.x && position.x <= c.max.x &&
        position.y >= c.min.y && position.y <= c.max.y &&
        position.z >= c.min.z && position.z <= c.max.z
      ) {
        this.index = i
        return c
      }
    }
    return null
  }
}
