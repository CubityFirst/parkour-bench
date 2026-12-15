/**
 * Trigger volumes along the route: checkpoints, section banners, control hints and
 * the finish line. Pure logic (no rendering) so it also runs in the route test.
 * Volumes are tested against the player's body centre (feet + 0.9 m).
 */
import type { Vec3T } from './CollisionWorld';
import type { CheckpointDef, LevelDef, SectionDef, Zone } from './LevelData';

export interface TriggerResult {
  /** Checkpoint activated this update (only ever moves forward). */
  checkpoint: CheckpointDef | null;
  /** Section entered for the first time this run. */
  section: SectionDef | null;
  finished: boolean;
}

export function createTriggerResult(): TriggerResult {
  return { checkpoint: null, section: null, finished: false };
}

function inside(z: Zone, x: number, y: number, zz: number): boolean {
  return x >= z.min[0] && x <= z.max[0] && y >= z.min[1] && y <= z.max[1] && zz >= z.min[2] && zz <= z.max[2];
}

export class Checkpoints {
  /** Number of the last checkpoint reached (0 = start). */
  current = 0;
  private readonly sectionsSeen = new Set<number>();

  constructor(private readonly def: LevelDef) {}

  get total(): number {
    return this.def.checkpoints.length;
  }

  reset(): void {
    this.current = 0;
    this.sectionsSeen.clear();
  }

  /** Where to respawn: the latest checkpoint, or the level start. */
  respawnPoint(): { pos: Vec3T; yaw: number } {
    if (this.current <= 0) return this.def.spawn;
    const cp = this.def.checkpoints[this.current - 1];
    return { pos: cp.spawn, yaw: cp.yaw };
  }

  update(x: number, feetY: number, z: number, out: TriggerResult): TriggerResult {
    out.checkpoint = null;
    out.section = null;
    out.finished = false;
    const y = feetY + 0.9;
    for (const cp of this.def.checkpoints) {
      if (cp.index > this.current && inside(cp.zone, x, y, z)) {
        this.current = cp.index;
        out.checkpoint = cp;
      }
    }
    for (const s of this.def.sections) {
      if (!this.sectionsSeen.has(s.index) && inside(s.zone, x, y, z)) {
        this.sectionsSeen.add(s.index);
        out.section = s;
      }
    }
    out.finished = inside(this.def.finish, x, y, z);
    return out;
  }

  /** The control hint for the player's position, or null. */
  hintAt(x: number, feetY: number, z: number): string | null {
    const y = feetY + 0.9;
    for (const h of this.def.hints) if (inside(h.zone, x, y, z)) return h.text;
    return null;
  }
}
