/**
 * The surrounding city: skyscrapers, lower blocks, street and skyline details.
 *
 * `city/layout.ts` decides where things go (deterministic from the seed, clear of the course); the other
 * `city/` modules turn that into a handful of instanced or merged meshes.
 */
import * as THREE from 'three';
import { createBillboards } from './city/billboards.ts';
import { createBuildings } from './city/buildings.ts';
import { createClutter } from './city/clutter.ts';
import { createCranes } from './city/cranes.ts';
import { createFacadeMaterial } from './city/facade.ts';
import { createCityLayout } from './city/layout.ts';
import { createLife } from './city/life.ts';
import { createPennants } from './city/pennants.ts';
import { createStreet } from './city/street.ts';
import type { LevelDefinition } from './types.ts';

export class CityGenerator {
  readonly group = new THREE.Group();
  private readonly clocks: THREE.IUniform<number>[] = [];
  private readonly slew: (time: number) => void;
  // Instanced shadow casters bring their own depth materials. Sharing the renderer's default one with plain
  // meshes (or between buildings and the tinted clutter) makes it rebuild shader parameters on every switch.
  private readonly buildingDepth = new THREE.MeshDepthMaterial();
  private readonly clutterDepth = new THREE.MeshDepthMaterial();

  constructor(level: LevelDefinition, seed = 7) {
    this.group.name = 'city';
    const layout = createCityLayout(level, seed);
    const facade = createFacadeMaterial(layout.streetY);
    const near = { cast: true, receive: true };
    const far = { cast: false, receive: false };

    const street = createStreet(layout.streetY);
    const pennants = createPennants(layout.flags);
    const life = createLife(layout, seed);
    const cranes = createCranes(layout.cranes, layout.streetY);
    const billboards = createBillboards(layout.billboards);
    const blocks = createBuildings(layout.blocks, 'box', facade, near);
    const clutter = createClutter(layout);
    blocks.customDepthMaterial = this.buildingDepth;
    for (const mesh of clutter) mesh.customDepthMaterial = this.clutterDepth;

    this.group.add(
      blocks,
      createBuildings(layout.skyline, 'box', facade, far),
      createBuildings(layout.towers, 'drum', facade, far),
      ...clutter,
      pennants.mesh,
      ...cranes.meshes,
      ...life.meshes,
      street.mesh,
    );
    if (billboards) this.group.add(billboards);

    this.clocks.push(street.time, pennants.time, life.time);
    this.slew = (time) => cranes.update(time);
  }

  update(time: number, _dt: number): void {
    for (const clock of this.clocks) clock.value = time;
    this.slew(time);
  }

  dispose(): void {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    this.group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);
      if (object instanceof THREE.InstancedMesh) object.dispose();
    });
    for (const geometry of geometries) geometry.dispose();
    this.buildingDepth.dispose();
    this.clutterDepth.dispose();
    for (const material of materials) {
      if (material instanceof THREE.MeshStandardMaterial) material.map?.dispose();
      material.dispose();
    }
    this.group.clear();
    this.group.removeFromParent();
  }
}
