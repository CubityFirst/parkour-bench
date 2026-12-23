/**
 * What stands next to what. The course data only says "a parapet here, a block there"; how a
 * solid should be finished often depends on its neighbours: which sides of a wall stand on a
 * deck, which faces are hidden against another solid, what a prop stands on. These questions are
 * answered here from the boxes themselves, so the level data can stay simple.
 */
import type { AABB } from '../core/math';
import { CollisionWorld } from './CollisionWorld';
import type { LevelData, Solid, SolidKind } from './LevelTypes';
import type { FacadeSide } from './Materials';
import type { GroundRect } from './WorldBatches';
import { FACE } from './WorldGeometry';

/** Kinds drawn as closed opaque boxes that fill their collision box: they hide what touches them. */
const MASSIVE: ReadonlySet<SolidKind> = new Set<SolidKind>(['building', 'deck', 'wall', 'parapet', 'block', 'step']);

/** Two faces closer than this are the same face. */
const TOUCH = 0.002;
/** A neighbour must reach this far past a face to hide it (a face flush with it is still seen). */
const PAST = 0.005;

/** The top of a solid a prop stands on or hangs just above. */
export interface Support extends GroundRect {
  y: number;
}

export class WorldSite {
  private readonly collision: CollisionWorld;
  private readonly found: Solid[] = [];

  constructor(level: LevelData) {
    this.collision = new CollisionWorld(level.solids);
  }

  /**
   * Faces of `box` (FACE flags) that nobody can see because a massive solid covers them
   * completely: the underside of a block on a deck, the back of a board on a wall.
   */
  hiddenFaces(box: AABB, self: Solid | null): number {
    let hidden = 0;
    const near = this.collision.queryBounds(box.minX - 0.01, box.minY - 0.01, box.minZ - 0.01, box.maxX + 0.01, box.maxY + 0.01, box.maxZ + 0.01, this.found);
    for (const other of near) {
      if (other === self || !other.visible || !MASSIVE.has(other.kind)) continue;
      const spansX = other.minX <= box.minX + TOUCH && other.maxX >= box.maxX - TOUCH;
      const spansY = other.minY <= box.minY + TOUCH && other.maxY >= box.maxY - TOUCH;
      const spansZ = other.minZ <= box.minZ + TOUCH && other.maxZ >= box.maxZ - TOUCH;
      if (spansY && spansZ) {
        if (other.minX <= box.maxX + TOUCH && other.maxX > box.maxX + PAST) hidden |= FACE.east;
        if (other.maxX >= box.minX - TOUCH && other.minX < box.minX - PAST) hidden |= FACE.west;
      }
      if (spansX && spansZ) {
        if (other.minY <= box.maxY + TOUCH && other.maxY > box.maxY + PAST) hidden |= FACE.top;
        if (other.maxY >= box.minY - TOUCH && other.minY < box.minY - PAST) hidden |= FACE.bottom;
      }
      if (spansX && spansY) {
        if (other.minZ <= box.maxZ + TOUCH && other.maxZ > box.maxZ + PAST) hidden |= FACE.south;
        if (other.maxZ >= box.minZ - TOUCH && other.minZ < box.minZ - PAST) hidden |= FACE.north;
      }
    }
    return hidden;
  }

  /**
   * The sides of a wall whose foot meets a walkable surface: there the wall gets its darker base
   * band. A side counts when most of its length has a top face at foot height just outside it.
   */
  deckSides(box: AABB): FacadeSide[] {
    const sides: FacadeSide[] = [];
    const out = 0.12;
    const fractions = [0.2, 0.5, 0.8];
    const y = box.minY - 0.03;
    const meets = (x: number, z: number): boolean => {
      const below = this.collision.solidAtPoint(x, y, z);
      return below !== null && below.visible && Math.abs(below.maxY - box.minY) <= 0.05;
    };
    const count = (side: FacadeSide): number => {
      let hits = 0;
      for (const f of fractions) {
        const x = box.minX + (box.maxX - box.minX) * f;
        const z = box.minZ + (box.maxZ - box.minZ) * f;
        if (side === 'n' && meets(x, box.minZ - out)) hits++;
        else if (side === 's' && meets(x, box.maxZ + out)) hits++;
        else if (side === 'w' && meets(box.minX - out, z)) hits++;
        else if (side === 'e' && meets(box.maxX + out, z)) hits++;
      }
      return hits;
    };
    for (const side of ['n', 's', 'e', 'w'] as const) {
      if (count(side) >= 2) sides.push(side);
    }
    return sides;
  }

  /**
   * The highest massive top face under the middle of `box`, no more than `reach` below its
   * underside: what a prop stands on, or the deck under a duct on short legs.
   */
  supportBelow(box: AABB, self: Solid | null, reach: number): Support | null {
    const x = (box.minX + box.maxX) / 2;
    const z = (box.minZ + box.maxZ) / 2;
    const near = this.collision.queryBounds(x - 0.01, box.minY - reach - 0.02, z - 0.01, x + 0.01, box.minY + 0.02, z + 0.01, this.found);
    let best: Solid | null = null;
    for (const other of near) {
      if (other === self || !other.visible || !MASSIVE.has(other.kind)) continue;
      if (other.maxY > box.minY + 0.02) continue;
      if (!best || other.maxY > best.maxY) best = other;
    }
    return best ? { y: best.maxY, minX: best.minX, minZ: best.minZ, maxX: best.maxX, maxZ: best.maxZ } : null;
  }

  /** True if a parapet or another low wall stands on the rim of this roof: the building then goes without its own coping. */
  hasParapetOnRim(building: Solid): boolean {
    const near = this.collision.queryBounds(
      building.minX - 0.01,
      building.maxY - 0.01,
      building.minZ - 0.01,
      building.maxX + 0.01,
      building.maxY + 0.05,
      building.maxZ + 0.01,
      this.found,
    );
    const rim = 0.05;
    for (const other of near) {
      if (other.kind !== 'parapet' || !other.visible || Math.abs(other.minY - building.maxY) > 0.02) continue;
      const onRim =
        Math.abs(other.minX - building.minX) < rim ||
        Math.abs(other.maxX - building.maxX) < rim ||
        Math.abs(other.minZ - building.minZ) < rim ||
        Math.abs(other.maxZ - building.maxZ) < rim;
      if (onRim) return true;
    }
    return false;
  }

  /**
   * The solid a flat item lies against: the first visible one found just behind the middle of
   * `box`, looking against the direction (dx, dz) the item faces.
   */
  solidBehind(box: AABB, dx: number, dz: number): Solid | null {
    const x = (box.minX + box.maxX) / 2;
    const y = (box.minY + box.maxY) / 2;
    const z = (box.minZ + box.maxZ) / 2;
    const reach = (Math.abs(dx) * (box.maxX - box.minX) + Math.abs(dz) * (box.maxZ - box.minZ)) / 2 + 0.06;
    const behind = this.collision.solidAtPoint(x - dx * reach, y, z - dz * reach);
    return behind && behind.visible ? behind : null;
  }

  /** True if the point lies inside a visible solid. */
  isInsideSolid(x: number, y: number, z: number): boolean {
    const solid = this.collision.solidAtPoint(x, y, z);
    return solid !== null && solid.visible;
  }
}
