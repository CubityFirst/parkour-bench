/**
 * Checkpoints
 * -----------
 * Tracks which checkpoint the player has reached and where a respawn should
 * put them. A checkpoint only ever moves forward, so back-tracking through an
 * earlier trigger cannot cost progress.
 */

import type * as THREE from 'three'
import type { AABB } from './CollisionWorld'
import type { Checkpoint, Level } from './Level'

export interface RespawnPose { x: number; y: number; z: number; yaw: number }

export class Checkpoints {
  current = 0

  constructor(private level: Level) {}

  reset(): void {
    this.current = 0
    for (const cp of this.level.checkpoints) {
      cp.reached = false
      cp.marker.traverse((o) => {
        const mesh = o as THREE.Mesh
        if (mesh.isMesh) mesh.material = cp.marker.userData.matOff
      })
    }
    this.level.markCheckpointReached(this.level.checkpoints[0])
  }

  /** Returns the newly-activated checkpoint, or null. */
  test(bounds: AABB): Checkpoint | null {
    const list = this.level.checkpoints
    for (let i = list.length - 1; i > this.current; i--) {
      if (overlaps(bounds, list[i].trigger)) {
        this.current = i
        this.level.markCheckpointReached(list[i])
        return list[i]
      }
    }
    return null
  }

  get respawn(): RespawnPose {
    const cp = this.level.checkpoints[this.current]
    return { x: cp.x, y: cp.y + 0.05, z: cp.z, yaw: cp.yaw }
  }

  get name(): string { return this.level.checkpoints[this.current].name }
}

function overlaps(a: AABB, b: AABB): boolean {
  return (
    a.maxX > b.minX && a.minX < b.maxX &&
    a.maxY > b.minY && a.minY < b.maxY &&
    a.maxZ > b.minZ && a.minZ < b.maxZ
  )
}
