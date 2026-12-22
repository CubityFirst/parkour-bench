/** Shared state of one course build: the vertex batches, the level and a few spatial queries. */
import { mulberry32 } from '../../core/math.ts';
import type { CourseMaterials } from '../../render/materials.ts';
import type { LevelDefinition, Solid } from '../types.ts';
import { GeometryBatch } from './batch.ts';

export const BATCH_NAMES = [
  'roof',
  'facade0',
  'facade1',
  'facade2',
  'facade3',
  'matte',
  'concrete',
  'metal',
  'sheet',
  'gloss',
  'louvre',
  'wallRun',
  'grating',
  'hazard',
  'signs',
  'fan',
  'paint',
  'shadow',
  // The zipline and its fittings, apart so they can be cleared away from the lens.
  'cable',
  'cableGrip',
] as const;

export type BatchName = (typeof BATCH_NAMES)[number];

export class BuildContext {
  readonly level: LevelDefinition;
  readonly materials: CourseMaterials;
  readonly batches: Record<BatchName, GeometryBatch>;
  readonly rng = mulberry32(2026);
  /** The solids with a visible body: decorations never rest on, or step around, anything unseen. */
  private readonly drawn: readonly Solid[];

  constructor(level: LevelDefinition, materials: CourseMaterials) {
    this.level = level;
    this.materials = materials;
    this.drawn = level.solids.filter((s) => s.kind !== 'barrier');
    const batches = {} as Record<BatchName, GeometryBatch>;
    for (const name of BATCH_NAMES) batches[name] = new GeometryBatch(name === 'shadow' ? 4 : 3);
    this.batches = batches;
  }

  /** The solid with the highest top at or below `y` (within `maxDrop`) that covers (x, z). */
  supportUnder(x: number, z: number, y: number, maxDrop = 2): Solid | null {
    let best: Solid | null = null;
    for (const s of this.drawn) {
      if (x < s.min.x - 1e-3 || x > s.max.x + 1e-3 || z < s.min.z - 1e-3 || z > s.max.z + 1e-3) continue;
      if (s.max.y > y + 0.02 || s.max.y < y - maxDrop) continue;
      if (!best || s.max.y > best.max.y) best = s;
    }
    return best;
  }

  /** The roof, bridge or ledge whose top face lies at height `y` under (x, z). Buildings win ties. */
  surfaceAt(x: number, z: number, y: number): Solid | null {
    let best: Solid | null = null;
    for (const s of this.drawn) {
      if (Math.abs(s.max.y - y) > 0.05) continue;
      if (x < s.min.x - 1e-3 || x > s.max.x + 1e-3 || z < s.min.z - 1e-3 || z > s.max.z + 1e-3) continue;
      if (!best || s.kind === 'building') best = s;
    }
    return best;
  }

  /** True when the point is inside any solid (grown by `margin`), ignoring `except`. */
  blocked(x: number, y: number, z: number, margin = 0, except?: Solid): boolean {
    return this.drawn.some(
      (s) =>
        s !== except &&
        x > s.min.x - margin &&
        x < s.max.x + margin &&
        y > s.min.y &&
        y < s.max.y &&
        z > s.min.z - margin &&
        z < s.max.z + margin,
    );
  }
}
