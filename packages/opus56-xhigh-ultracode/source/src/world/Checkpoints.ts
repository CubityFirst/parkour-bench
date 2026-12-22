import type { CheckpointDef, FinishDef, HintDef, LevelDefinition, Vec3 } from './types';

interface Volume {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  yaw: number;
}

/** Is a point inside a yaw-rotated box? (x, y, z) is the centre of the box's bottom face. */
function insideVolume(p: Vec3, v: Volume): boolean {
  if (p.y < v.y || p.y > v.y + v.h) return false;
  const cos = Math.cos(v.yaw);
  const sin = Math.sin(v.yaw);
  const dx = p.x - v.x;
  const dz = p.z - v.z;
  return Math.abs(dx * cos - dz * sin) <= v.w / 2 && Math.abs(dx * sin + dz * cos) <= v.d / 2;
}

/** Answers "where on the course is the runner?": checkpoints, hints, falls and the finish line. */
export class Checkpoints {
  private readonly checkpoints: CheckpointDef[];
  private readonly hints: HintDef[];
  private readonly finish: FinishDef;

  constructor(level: LevelDefinition) {
    this.checkpoints = level.checkpoints;
    this.hints = level.hints;
    this.finish = level.finish;
  }

  /** The checkpoints that begin a section; the others are only places to respawn. */
  get sections(): { name: string; index: number }[] {
    return this.checkpoints.flatMap(({ name, index }) => (name === null ? [] : [{ name, index }]));
  }

  get(index: number): CheckpointDef {
    return this.checkpoints[index];
  }

  /** The furthest checkpoint beyond `current` whose trigger contains the runner, or -1. */
  reached(p: Vec3, current: number): number {
    for (let i = this.checkpoints.length - 1; i > current; i--) {
      if (insideVolume(p, this.checkpoints[i].trigger)) return i;
    }
    return -1;
  }

  hintAt(p: Vec3): HintDef | null {
    return this.hints.find((h) => insideVolume(p, h.trigger)) ?? null;
  }

  hasFallen(p: Vec3, current: number): boolean {
    return p.y < this.checkpoints[current].killY;
  }

  /**
   * The finish counts when the runner's path crosses the line, so even a very fast runner on a slow
   * machine cannot skip it.
   */
  crossedFinish(from: Vec3, to: Vec3): boolean {
    if (insideVolume(to, this.finish)) return true;
    const f = this.finish;
    const sin = Math.sin(f.yaw);
    const cos = Math.cos(f.yaw);
    const a = (from.x - f.x) * sin + (from.z - f.z) * cos;
    const b = (to.x - f.x) * sin + (to.z - f.z) * cos;
    if (a <= 0 || b > 0) return false;
    const t = a / (a - b);
    const p = { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t, z: from.z + (to.z - from.z) * t };
    return insideVolume(p, f);
  }
}
