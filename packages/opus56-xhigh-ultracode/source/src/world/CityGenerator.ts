import * as THREE from 'three';
import { disposeGeometries, GeometryBatch } from '../render/GeometryBatch';
import type { Materials } from '../render/Materials';
import { BuildingArtist, type CityCanvas } from './city/buildings';
import { CityLife } from './city/cityLife';
import { drawClockTower } from './city/clockTower';
import { FlagSet } from './city/flags';
import { type Building, type CityPlan, planCity } from './city/plan';
import { PropSet } from './city/propLibrary';
import { Signage } from './city/signage';
import { SHADE, StreetLevel } from './city/streets';
import type { LevelDefinition } from './types';

/** Number of wedges the distant city is cut into for frustum culling. */
const FAR_SECTORS = 6;

/**
 * Everything outside the playable course. `planCity` decides where things stand, the modules in
 * ./city draw them. The result is static geometry, merged per material and region, plus a handful
 * of instanced meshes for things that repeat.
 */
export class CityGenerator {
  readonly group = new THREE.Group();
  readonly plan: CityPlan;
  private readonly flags = new FlagSet();
  private readonly streets: StreetLevel;
  private readonly life: CityLife;

  constructor(level: LevelDefinition, materials: Materials) {
    this.plan = planCity(level);
    const props = new PropSet();
    const signBatch = new GeometryBatch();
    const canvas: CityCanvas = {
      materials,
      props,
      signs: new Signage(signBatch, materials),
      flags: this.flags,
      shade: new GeometryBatch(),
      shadeMaterial: materials.decal({ color: SHADE, roughness: 0.86 }),
      casters: new GeometryBatch(),
      // Drawn into the shadow map only; in the picture itself it leaves no trace.
      casterMaterial: materials.own(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })),
      route: this.plan.clearance.route,
    };

    const regions = new Map<string, GeometryBatch>();
    const regionBatch = (key: string): GeometryBatch => {
      let batch = regions.get(key);
      if (!batch) regions.set(key, (batch = new GeometryBatch()));
      return batch;
    };
    const artist = new BuildingArtist(canvas);
    for (const building of this.plan.buildings) artist.draw(building, regionBatch(this.regionOf(building)));
    drawClockTower(level.clockTower, regionBatch('north'), materials);

    const ground = new GeometryBatch();
    this.streets = new StreetLevel(this.plan, level, materials, ground, props);

    for (const batch of regions.values()) batch.build(this.group, { castShadow: false });
    // The light of these is already baked into their colours.
    ground.build(this.group, { castShadow: false, receiveShadow: false });
    canvas.shade.build(this.group, { castShadow: false, receiveShadow: false });
    signBatch.build(this.group, { castShadow: false });
    canvas.casters.build(this.group, { castShadow: true, receiveShadow: false });
    props.build(this.group, materials.paint);
    this.flags.build(this.group, materials);
    this.life = new CityLife(this.plan, this.group, materials);
  }

  update(time: number): void {
    this.streets.update(time);
    this.flags.update(time);
    this.life.update(time);
  }

  dispose(): void {
    disposeGeometries(this.group);
    this.group.traverse((node) => {
      if (node instanceof THREE.InstancedMesh) node.dispose();
    });
  }

  /** Near buildings are grouped along the route, distant ones in wedges around its middle. */
  private regionOf(b: Building): string {
    if (b.detail > 0) return b.z > -150 ? 'south' : b.z > -385 ? 'middle' : 'north';
    const angle = Math.atan2(b.x, b.z + 280) + Math.PI;
    return `far${Math.floor((angle / (Math.PI * 2)) * FAR_SECTORS) % FAR_SECTORS}`;
  }
}
