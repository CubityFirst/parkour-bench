import { insideZone, type CheckpointDef } from './LevelData';

/**
 * Tracks which checkpoint the runner respawns at. Checkpoints only ever advance,
 * so running back through an earlier one never costs progress.
 */
export class Checkpoints {
  private activeIndex = 0;

  constructor(private readonly defs: readonly CheckpointDef[]) {}

  get active(): CheckpointDef {
    return this.defs[this.activeIndex];
  }

  get count(): number {
    return this.defs.length;
  }

  reset(): void {
    this.activeIndex = 0;
  }

  /** Returns the checkpoint that was just reached, or null. */
  update(x: number, y: number, z: number): CheckpointDef | null {
    for (let i = this.activeIndex + 1; i < this.defs.length; i++) {
      if (insideZone(this.defs[i].zone, x, y, z)) {
        this.activeIndex = i;
        return this.defs[i];
      }
    }
    return null;
  }
}
