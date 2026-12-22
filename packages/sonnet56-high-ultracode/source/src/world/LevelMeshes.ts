/**
 * Turns the level data into renderable meshes. Static geometry is merged per material and map
 * cell, so the whole course costs a few dozen draw calls.
 */
import * as THREE from 'three';
import { createSteam } from './CityGenerator';
import { buildDecor, dressRoofs, type DecorContext } from './decorMeshes';
import { createFlags } from './flags';
import { createOverlay } from './markers';
import { createLevelMaterials, disposeMaterials, levelMaterialList } from './materials';
import { Batcher } from './meshBuilder';
import { buildSolids } from './solidMeshes';
import type { LevelData } from './types';

export interface LevelMeshes {
  group: THREE.Group;
  update(time: number, activeCheckpoint: number): void;
  dispose(): void;
}

export function buildLevelMeshes(level: LevelData): LevelMeshes {
  const group = new THREE.Group();
  const materials = createLevelMaterials();
  const context: DecorContext = {
    level,
    solids: level.solids,
    materials,
    batcher: new Batcher(120),
    extra: new THREE.Group(),
    owned: [],
    flags: [],
  };
  buildSolids(context);
  buildDecor(context);
  const vents = dressRoofs(context);
  const geometries = context.batcher.build(group);

  const flags = createFlags(context.flags);
  const overlay = createOverlay(level);
  group.add(context.extra, flags.group, overlay.group);
  const own = <T extends { dispose(): void }>(item: T): T => {
    context.owned.push(item);
    return item;
  };
  // Small, thin wisps: they rise from the roof edges and must never hide the route.
  const steam = createSteam(vents, group, own, { size: 1.5, opacity: 0.26, rise: 3.2, drift: 0.5 });

  return {
    group,
    update(time, activeCheckpoint) {
      flags.update(time);
      steam(time);
      overlay.update(time, activeCheckpoint);
    },
    dispose() {
      group.removeFromParent();
      for (const geometry of geometries) geometry.dispose();
      for (const item of context.owned) item.dispose();
      disposeMaterials(levelMaterialList(materials));
      flags.dispose();
      overlay.dispose();
    },
  };
}
