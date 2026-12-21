export interface Checkpoint { name: string; y: number; z: number; killY: number; }

/** Ordered checkpoint tracking. The course runs toward negative Z. */
export class Checkpoints {
  list: Checkpoint[];
  index = 0;

  constructor(list: Checkpoint[]) { this.list = list; }

  get current(): Checkpoint { return this.list[this.index]; }

  reset(): void { this.index = 0; }

  /** Returns the newly reached checkpoint, if any. Only counts when standing near its height. */
  update(y: number, z: number, grounded: boolean): Checkpoint | null {
    const next = this.list[this.index + 1];
    if (!next || !grounded || z > next.z || Math.abs(y - next.y) > 1.5) return null;
    this.index++;
    return next;
  }
}
