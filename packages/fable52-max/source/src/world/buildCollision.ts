import { CollisionWorld } from './CollisionWorld.ts';
import type { LevelData, SolidDef } from './LevelTypes.ts';

/** Builds the collision world from the level's solids (plus any extra, e.g. city blocks). */
export function buildCollisionWorld(level: LevelData, extra: SolidDef[] = []): CollisionWorld {
  const world = new CollisionWorld();
  for (const s of level.solids) world.add(s.minX, s.minY, s.minZ, s.maxX, s.maxY, s.maxZ, s.flags);
  for (const s of extra) world.add(s.minX, s.minY, s.minZ, s.maxX, s.maxY, s.maxZ, s.flags);
  world.finalize();
  return world;
}
