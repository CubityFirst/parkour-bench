/** Axis-aligned box collision. Pure TypeScript so the course can be simulated without a browser. */
export interface Box {
  minX: number; maxX: number;
  minY: number; maxY: number;
  minZ: number; maxZ: number;
  /** Surface the player can wall-run along. */
  run?: boolean;
}

export const HALF_WIDTH = 0.35;
const EPS = 1e-5;

export class CollisionWorld {
  boxes: Box[] = [];

  add(box: Box): Box {
    this.boxes.push(box);
    return box;
  }

  /** First box overlapping a player-shaped volume whose feet are at (x, y, z). */
  overlap(x: number, y: number, z: number, height: number, half = HALF_WIDTH): Box | null {
    for (const b of this.boxes) {
      if (
        x + half > b.minX + EPS && x - half < b.maxX - EPS &&
        y + height > b.minY + EPS && y < b.maxY - EPS &&
        z + half > b.minZ + EPS && z - half < b.maxZ - EPS
      ) return b;
    }
    return null;
  }

  free(x: number, y: number, z: number, height: number, half = HALF_WIDTH): boolean {
    return this.overlap(x, y, z, height, half) === null;
  }
}
