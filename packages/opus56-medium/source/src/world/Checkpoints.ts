import type { Vector3 } from 'three';
import type { Checkpoint, Course, Hint, Zone } from './Course.ts';

const inside = (p: Vector3, z: Zone): boolean => p.x >= z.x0 && p.x <= z.x1 && p.z >= z.z0 && p.z <= z.z1;

/** Tracks progress along the course: checkpoints, falls, hints and the finish. */
export class Checkpoints {
  index = 0;
  private readonly course: Course;

  constructor(course: Course) {
    this.course = course;
  }

  get current(): Checkpoint { return this.course.checkpoints[this.index]!; }
  get total(): number { return this.course.checkpoints.length; }

  reset(): void { this.index = 0; }

  /** Activates the furthest checkpoint reached. Returns it when it is new. */
  update(p: Vector3): Checkpoint | null {
    for (let i = this.course.checkpoints.length - 1; i > this.index; i--) {
      const c = this.course.checkpoints[i]!;
      if (p.y > c.floor - 0.3 && p.y < c.floor + 6 && inside(p, c.zone)) {
        this.index = i;
        return c;
      }
    }
    return null;
  }

  hasFallen(p: Vector3): boolean { return p.y < this.current.killY; }

  hasFinished(p: Vector3): boolean {
    const f = this.course.finish;
    return this.index === this.total - 1 && inside(p, f) && p.y > f.y - 0.3;
  }

  /** Later hints win where zones overlap. */
  hintAt(p: Vector3): Hint | null {
    for (let i = this.course.hints.length - 1; i >= 0; i--) {
      if (inside(p, this.course.hints[i]!.zone)) return this.course.hints[i]!;
    }
    return null;
  }
}
