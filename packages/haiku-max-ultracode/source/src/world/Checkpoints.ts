import type { CheckpointSpec, HintSpec, ZoneSpec } from './LevelLayout.js';

/** Axis-aligned box in world metres. Structurally matches the bounds from PlayerPhysics' boundsOf(). */
export interface BoxExtent {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export function overlapsZone(box: BoxExtent, zone: ZoneSpec): boolean {
  return (
    box.maxX > zone.min[0] &&
    box.minX < zone.max[0] &&
    box.maxY > zone.min[1] &&
    box.minY < zone.max[1] &&
    box.maxZ > zone.min[2] &&
    box.minZ < zone.max[2]
  );
}

/**
 * Tracks the latest checkpoint the player has crossed. Checkpoints only move forward, so a
 * fall back into an earlier section still respawns at the most recent one.
 */
export class CheckpointTracker {
  private reached: CheckpointSpec | null = null;

  constructor(private readonly checkpoints: readonly CheckpointSpec[]) {}

  get active(): CheckpointSpec | null {
    return this.reached;
  }

  reset(): void {
    this.reached = null;
  }

  /** Returns the checkpoint crossed on this tick, or null. Each checkpoint fires once per run. */
  update(box: BoxExtent): CheckpointSpec | null {
    for (const checkpoint of this.checkpoints) {
      if (this.reached && checkpoint.id <= this.reached.id) continue;
      if (overlapsZone(box, checkpoint.zone)) {
        this.reached = checkpoint;
        return checkpoint;
      }
    }
    return null;
  }
}

/** Contextual control hint for the zone the player is in, or null. */
export function hintFor(hints: readonly HintSpec[], box: BoxExtent): string | null {
  for (const hint of hints) {
    if (overlapsZone(box, hint.zone)) return hint.text;
  }
  return null;
}
