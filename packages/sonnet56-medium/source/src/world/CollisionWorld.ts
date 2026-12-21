/**
 * Axis-aligned box world. Every solid thing the player can touch is a Box, which keeps
 * sweeping, ledge checks and wall-run detection simple and predictable.
 * No DOM or Three.js imports so the physics can be simulated headlessly.
 */
export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type BoxStyle =
  | 'building' | 'concrete' | 'white' | 'red' | 'vent' | 'glass' | 'wallrun' | 'metal' | 'hidden';

export interface Box {
  id: number;
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
  style: BoxStyle;
  /** Vertical faces of this box can be wall-run. */
  runnable: boolean;
}

const EPS = 1e-4;

export class CollisionWorld {
  readonly boxes: Box[] = [];

  add(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number,
    style: BoxStyle = 'white', runnable = false): Box {
    const box: Box = { id: this.boxes.length, minX, minY, minZ, maxX, maxY, maxZ, style, runnable };
    this.boxes.push(box);
    return box;
  }

  /** First box overlapping the given volume (touching faces do not count). */
  overlap(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): Box | null {
    for (const b of this.boxes) {
      if (maxX > b.minX + EPS && minX < b.maxX - EPS &&
        maxY > b.minY + EPS && minY < b.maxY - EPS &&
        maxZ > b.minZ + EPS && minZ < b.maxZ - EPS) return b;
    }
    return null;
  }

  /** Is there room for a player-shaped box with its feet at (x,y,z)? */
  isFree(x: number, y: number, z: number, half: number, height: number): boolean {
    return this.overlap(x - half, y, z - half, x + half, y + height, z + half) === null;
  }

  /**
   * Move a player box along one axis, stopping at the first face in the way.
   * The whole swept volume is tested, so fast movement cannot tunnel through thin geometry.
   */
  sweep(pos: Vec3, half: number, height: number, axis: 'x' | 'y' | 'z', delta: number): Box | null {
    if (delta === 0) return null;
    let minX = pos.x - half, maxX = pos.x + half;
    let minY = pos.y, maxY = pos.y + height;
    let minZ = pos.z - half, maxZ = pos.z + half;
    if (axis === 'x') { if (delta > 0) maxX += delta; else minX += delta; }
    else if (axis === 'y') { if (delta > 0) maxY += delta; else minY += delta; }
    else { if (delta > 0) maxZ += delta; else minZ += delta; }

    let target = pos[axis] + delta;
    let hit: Box | null = null;
    for (const b of this.boxes) {
      if (!(maxX > b.minX + EPS && minX < b.maxX - EPS &&
        maxY > b.minY + EPS && minY < b.maxY - EPS &&
        maxZ > b.minZ + EPS && minZ < b.maxZ - EPS)) continue;
      let limit: number;
      if (axis === 'x') limit = delta > 0 ? b.minX - half : b.maxX + half;
      else if (axis === 'y') limit = delta > 0 ? b.minY - height : b.maxY;
      else limit = delta > 0 ? b.minZ - half : b.maxZ + half;
      // Ignore faces that are behind the direction of travel.
      if (delta > 0 ? limit < pos[axis] - 0.01 : limit > pos[axis] + 0.01) continue;
      if (delta > 0 ? limit < target : limit > target) {
        target = limit;
        hit = b;
      }
    }
    pos[axis] = target;
    return hit;
  }
}
