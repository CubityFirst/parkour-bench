import * as THREE from 'three';
import { raiseDetailed, raisePlain } from './city/buildings';
import { CourseLimits } from './city/CourseLimits';
import { planLots } from './city/lots';
import { Mason, type Viewers } from './city/Mason';
import { inset } from './city/plot';
import { raiseSkyline } from './city/skyline';
import { findBlocks, layStreets } from './city/streets';
import { Traffic } from './city/traffic';
import { Kit } from './Kit';
import type { Level } from './Level';
import { Section, Site, type FlagSpec, type SignSpec } from './Section';

/** The city around the course. */
export interface City {
  kit: Kit;
  /** See `Site.shadowKit`. */
  shadowKit: Kit;
  signs: SignSpec[];
  flags: FlagSpec[];
  /** The rest of it: buildings further off, and traffic. Things that move have `userData.moving` set. */
  objects(material: THREE.Material): THREE.Object3D[];
  update(time: number): void;
}

/** Everything is seen from the course and from no higher than this, title screen included. */
const HIGHEST_EYE = 9;

export function buildCity(level: Level): City {
  const limits = new CourseLimits(level);
  const viewers: Viewers = { ...inset(limits.extent, -10), top: HIGHEST_EYE };
  // Three kits because pieces further away can be merged into larger areas.
  const near = new Mason(new Kit(140), viewers);
  const mid = new Mason(new Kit(290), viewers);
  const far = new Mason(new Kit(1100), viewers);

  // Adverts and flags are built with the same parts as the course's own. Nobody can touch them, so their collision is dropped.
  const stage = new Section(new Site(near.kit), 0, 0, 0);

  const blocks = findBlocks();
  layStreets(mid.kit, blocks);
  for (const lot of planLots(blocks, limits)) {
    if (lot.tier === 'near') raiseDetailed(near, stage, lot);
    else raisePlain(mid, lot);
  }
  raiseSkyline(far, limits);
  const traffic = new Traffic(limits.extent);

  return {
    kit: near.kit,
    shadowKit: stage.site.shadowKit,
    signs: stage.site.signs,
    flags: stage.site.flags,
    objects: (material) => {
      const buildings = [...mid.kit.build(), ...far.kit.build()].map((geometry) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.matrixAutoUpdate = false;
        return mesh;
      });
      return [...buildings, ...traffic.build(material)];
    },
    update: (time) => traffic.update(time),
  };
}
