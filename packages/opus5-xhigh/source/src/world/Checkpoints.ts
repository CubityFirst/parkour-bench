import type * as THREE from 'three'

export interface Spawn {
  x: number
  y: number
  z: number
  /** Yaw in radians, matching the camera convention (forward = -sin, 0, -cos). */
  yaw: number
}

export interface TriggerBox {
  minX: number
  minY: number
  minZ: number
  maxX: number
  maxY: number
  maxZ: number
}

export function contains(t: TriggerBox, p: THREE.Vector3): boolean {
  return (
    p.x >= t.minX &&
    p.x <= t.maxX &&
    p.y >= t.minY &&
    p.y <= t.maxY &&
    p.z >= t.minZ &&
    p.z <= t.maxZ
  )
}

export interface Checkpoint {
  index: number
  name: string
  trigger: TriggerBox
  spawn: Spawn
}

export interface HintZone {
  trigger: TriggerBox
  text: string
  /** Only show this hint once per run. */
  once?: boolean
}

/**
 * Tracks which checkpoint the runner has reached. Checkpoints only ever move
 * forward, so backtracking across an earlier one never costs progress.
 */
export class CheckpointSystem {
  /** -1 means "the level start". */
  current = -1

  constructor(
    readonly checkpoints: Checkpoint[],
    readonly start: Spawn,
  ) {}

  reset(): void {
    this.current = -1
  }

  /** Returns the checkpoint newly reached this frame, if any. */
  update(position: THREE.Vector3): Checkpoint | null {
    for (let i = this.checkpoints.length - 1; i > this.current; i--) {
      const cp = this.checkpoints[i]
      if (contains(cp.trigger, position)) {
        this.current = i
        return cp
      }
    }
    return null
  }

  get respawn(): Spawn {
    return this.current < 0 ? this.start : this.checkpoints[this.current].spawn
  }

  get reached(): number {
    return this.current + 1
  }
}
