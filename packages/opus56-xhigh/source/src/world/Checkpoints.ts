import type { Vec3 } from '../player/PlayerPhysics.ts';

export interface Zone {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
}

export interface Checkpoint {
  name: string;
  /** Where the runner reappears, and which way they face. */
  spawn: Vec3;
  yaw: number;
  zone: Zone;
  /** Falling below this height during the following section means a respawn. */
  killY: number;
  /** The painted line and posts; the start has none. */
  gate?: { x: number; y: number; z: number; yaw: number; width: number };
}

export function inZone(zone: Zone, p: Vec3): boolean {
  return p.x >= zone.x0 && p.x <= zone.x1 && p.y >= zone.y0 && p.y <= zone.y1 && p.z >= zone.z0 && p.z <= zone.z1;
}

/** Remembers how far the runner has got. Checkpoints only ever move forward. */
export class CheckpointTracker {
  readonly list: readonly Checkpoint[];
  readonly finish: Zone;
  current = 0;

  constructor(list: readonly Checkpoint[], finish: Zone) {
    this.list = list;
    this.finish = finish;
  }

  get active(): Checkpoint {
    return this.list[this.current]!;
  }

  reset(): void {
    this.current = 0;
  }

  /** Returns the checkpoint reached this step, if any. */
  update(p: Vec3): Checkpoint | null {
    // Looking past the next one keeps the run valid if a player finds a way round it.
    for (let i = this.list.length - 1; i > this.current; i--) {
      const c = this.list[i]!;
      if (inZone(c.zone, p)) {
        this.current = i;
        return c;
      }
    }
    return null;
  }

  finished(p: Vec3): boolean {
    return this.current === this.list.length - 1 && inZone(this.finish, p);
  }

  fallen(p: Vec3): boolean {
    return p.y < this.active.killY;
  }
}
