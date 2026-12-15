import { TOTAL_CHECKPOINTS } from '../game/GameState';

export interface CheckpointDef {
  /** 1-based checkpoint number. */
  index: number;
  name: string;
  /** World-space centre of the gate (y = roof height). */
  x: number;
  y: number;
  z: number;
  roofMinX: number;
  roofMaxX: number;
  /** Half-width of the visual gate frame. */
  gateHalfWidth: number;
  respawn: { x: number; y: number; z: number; yaw: number };
}

export const CHECKPOINT_DEFS: CheckpointDef[] = [
  {
    index: 1,
    name: 'ROOFTOP JUMPS',
    x: 0,
    y: 43.2,
    z: -45,
    roofMinX: -7,
    roofMaxX: 7,
    gateHalfWidth: 4.4,
    respawn: { x: 0, y: 43.2, z: -46.6, yaw: 0 },
  },
  {
    index: 2,
    name: 'LOW CLEARANCE',
    x: 2.5,
    y: 42.6,
    z: -113,
    roofMinX: -5,
    roofMaxX: 10,
    gateHalfWidth: 3.5,
    respawn: { x: 2.5, y: 42.6, z: -114.6, yaw: 0 },
  },
  {
    index: 3,
    name: 'WALL RUN',
    x: 2,
    y: 42.2,
    z: -203,
    roofMinX: -7,
    roofMaxX: 11,
    gateHalfWidth: 3.75,
    respawn: { x: 2, y: 42.2, z: -204.7, yaw: 0 },
  },
  {
    index: 4,
    name: 'FLOW STATE',
    x: 2,
    y: 42.6,
    z: -242,
    roofMinX: -6,
    roofMaxX: 10,
    gateHalfWidth: 3.5,
    respawn: { x: 2.6, y: 42.6, z: -243.6, yaw: 0 },
  },
  {
    index: 5,
    name: 'FINAL SPRINT',
    x: 0,
    y: 43.4,
    z: -352,
    roofMinX: -8,
    roofMaxX: 8,
    gateHalfWidth: 4.4,
    respawn: { x: 0, y: 43.4, z: -353.6, yaw: 0 },
  },
];

export interface SpawnDef {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** Sequential checkpoint tracker: checkpoints only arm in order. */
export class CheckpointSystem {
  readonly checkpoints = CHECKPOINT_DEFS;
  current = 0;
  splits: Array<{ index: number; name: string; time: number }> = [];

  reset(): void {
    this.current = 0;
    this.splits = [];
  }

  /** Call once per fixed tick while playing. Returns the checkpoint crossed this tick, if any. */
  update(x: number, y: number, z: number, runTime: number): CheckpointDef | null {
    if (this.current >= TOTAL_CHECKPOINTS) return null;
    const next = this.checkpoints[this.current];
    const inside =
      x >= next.roofMinX &&
      x <= next.roofMaxX &&
      z >= next.z - 1.2 &&
      z <= next.z + 1.4 &&
      Math.abs(y - next.y) < 2.2;
    if (!inside) return null;

    this.current = next.index;
    this.splits.push({ index: next.index, name: next.name, time: runTime });
    return next;
  }

  get respawn(): SpawnDef {
    if (this.current === 0) return { x: 0, y: 44, z: 14, yaw: 0 };
    return this.checkpoints[this.current - 1].respawn;
  }

  get labels(): string[] {
    return this.checkpoints.map((c) => c.name);
  }
}
