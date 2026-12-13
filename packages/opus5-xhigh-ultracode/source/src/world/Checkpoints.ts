import type { Vector3 } from 'three';
import type { CheckpointDef, LevelData } from './levelData';

interface Trigger {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

/**
 * Swept trigger test: checks the segment the player moved through this frame,
 * not just where they ended up, so a trigger can never be skipped at speed.
 */
function crossed(prev: Vector3, cur: Vector3, t: Trigger): boolean {
  const x0 = Math.min(prev.x, cur.x);
  const x1 = Math.max(prev.x, cur.x);
  if (x1 < t.minX || x0 > t.maxX) return false;
  // Clamp the crossing to the trigger slab and interpolate Z and Y there.
  const span = cur.x - prev.x;
  let s = 0.5;
  if (Math.abs(span) > 1e-5) {
    const hitX = Math.min(Math.max(prev.x < cur.x ? t.minX : t.maxX, x0), x1);
    s = (hitX - prev.x) / span;
    s = Math.min(Math.max(s, 0), 1);
  }
  const z = prev.z + (cur.z - prev.z) * s;
  const y = prev.y + (cur.y - prev.y) * s;
  return z >= t.minZ && z <= t.maxZ && y > t.y - 2.5 && y < t.y + 3.5;
}

export interface RespawnPoint {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export class CheckpointSystem {
  /** Index of the last checkpoint reached, -1 while still on the start roof. */
  current = -1;

  constructor(private readonly level: LevelData) {}

  reset(): void {
    this.current = -1;
  }

  /** Returns the checkpoint newly activated this frame, if any. */
  update(prev: Vector3, cur: Vector3): CheckpointDef | null {
    const next = this.level.checkpoints[this.current + 1];
    if (!next) return null;
    if (crossed(prev, cur, next)) {
      this.current++;
      return next;
    }
    return null;
  }

  finished(prev: Vector3, cur: Vector3): boolean {
    return crossed(prev, cur, this.level.finish);
  }

  respawnPoint(): RespawnPoint {
    const cp = this.level.checkpoints[this.current];
    if (!cp) {
      const s = this.level.spawn;
      return { x: s.x, y: s.y, z: s.z, yaw: s.yaw };
    }
    return { x: cp.spawnX, y: cp.spawnY + 0.05, z: cp.spawnZ, yaw: cp.yaw };
  }

  get total(): number {
    return this.level.checkpoints.length;
  }
}
