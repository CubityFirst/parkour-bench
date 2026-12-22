import type { Range, Section } from './Section';

/** An upright box in a section's own axes, used as a trigger. */
export class Zone {
  private readonly x: number;
  private readonly z: number;
  private readonly cos: number;
  private readonly sin: number;
  private readonly hr: number;
  private readonly hf: number;

  constructor(section: Section, r: Range, f: Range, private readonly y: Range) {
    const centre = section.at((r[0] + r[1]) / 2, (f[0] + f[1]) / 2);
    this.x = centre.x;
    this.z = centre.z;
    this.cos = Math.cos(section.yaw);
    this.sin = Math.sin(section.yaw);
    this.hr = (r[1] - r[0]) / 2;
    this.hf = (f[1] - f[0]) / 2;
  }

  contains(x: number, y: number, z: number): boolean {
    if (y < this.y[0] || y > this.y[1]) return false;
    const dx = x - this.x;
    const dz = z - this.z;
    return Math.abs(dx * this.cos - dz * this.sin) <= this.hr && Math.abs(dx * this.sin + dz * this.cos) <= this.hf;
  }
}

export interface Checkpoint {
  /** Shown when it is reached. */
  name: string;
  /** Where the runner comes back to, and which way they face. */
  x: number;
  y: number;
  z: number;
  yaw: number;
  zone: Zone;
  /** Falling below this height before the next checkpoint counts as a fall. */
  fallY: number;
}

/** Remembers how far along the course the runner has got. */
export class Checkpoints {
  private reached = 0;

  constructor(readonly list: readonly Checkpoint[]) {}

  get index(): number {
    return this.reached;
  }

  get current(): Checkpoint {
    return this.list[this.reached]!;
  }

  reset(): void {
    this.reached = 0;
  }

  /** Jumps straight to a checkpoint. */
  set(index: number): void {
    this.reached = Math.min(this.list.length - 1, Math.max(0, index));
  }

  /** Activates the furthest checkpoint the runner is standing in. Returns true if that is new. */
  update(x: number, y: number, z: number): boolean {
    for (let i = this.list.length - 1; i > this.reached; i--) {
      if (this.list[i]!.zone.contains(x, y, z)) {
        this.reached = i;
        return true;
      }
    }
    return false;
  }
}
