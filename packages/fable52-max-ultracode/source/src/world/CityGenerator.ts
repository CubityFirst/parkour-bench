/**
 * The background city: everything of Calder that is not the course. The skyline, the roofs far
 * below the decks, the sense of height. None of it collides with anything.
 *
 * What stands where is decided in CityPlan, from the course it is given and under the rules in
 * CityRules. This file only draws that plan:
 *   - every building box, podium, shaft and stair head is one instance of the material
 *     library's tower field: the whole city in a single draw call;
 *   - the plant on the roofs near the course is merged into three small meshes, one per
 *     material: sage units, tanks and ducts; the fan wells on the units; Ink masts.
 *
 * It is built once and never changes, so `update` has nothing to do.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { planCity, type CityFurniture, type CityPlan } from './CityPlan';
import type { LevelData } from './LevelTypes';
import { acquireMaterials, releaseMaterials, type Materials } from './Materials';

/** Sides of a tank's drum: enough to read as round from a roof away. */
const TANK_SIDES = 16;
/** A fan well takes this share of the shorter side of its unit's top. */
const FAN_WELL_SHARE = 0.36;
const FAN_WELL_SIDES = 20;
/** Paint lies this far above the surface it is on (the material adds a depth offset of its own). */
const PAINT_LIFT = 0.01;

function boxGeometry(item: CityFurniture): THREE.BufferGeometry {
  const geometry = new THREE.BoxGeometry(item.maxX - item.minX, item.maxY - item.minY, item.maxZ - item.minZ);
  geometry.translate((item.minX + item.maxX) / 2, (item.minY + item.maxY) / 2, (item.minZ + item.maxZ) / 2);
  return geometry;
}

export class CityGenerator {
  private readonly materials: Materials;
  private readonly group = new THREE.Group();
  /** Geometry made here. The tower field belongs to the material library, which frees it. */
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(private readonly scene: THREE.Scene, level: LevelData) {
    this.materials = acquireMaterials();
    // The city dissolves into the haze by depth below the course: the library has to know where
    // that is before anything of the city is seen.
    this.materials.setHazeTop(level.lowestDeckY);

    const plan = planCity(level);
    this.group.name = 'city';
    this.buildTowers(plan);
    this.buildFurniture(plan);
    scene.add(this.group);
  }

  /** The city has no moving parts. */
  update(_dt: number, _time: number): void {}

  dispose(): void {
    this.scene.remove(this.group);
    for (const geometry of this.geometries) geometry.dispose();
    this.geometries.length = 0;
    this.group.clear();
    releaseMaterials();
  }

  private buildTowers(plan: CityPlan): void {
    if (plan.boxes.length === 0) return;
    const field = this.materials.createTowerField(plan.boxes.length);
    for (const box of plan.boxes) {
      field.add({
        x: (box.minX + box.maxX) / 2,
        z: (box.minZ + box.maxZ) / 2,
        top: box.maxY,
        width: box.maxX - box.minX,
        depth: box.maxZ - box.minZ,
        height: box.maxY - box.minY,
        pattern: box.pattern,
        tint: box.tint,
        crown: box.crown,
        coping: box.coping,
        roof: box.roof,
      });
    }
    field.commit();
    // The plan keeps every box out of the sun's way to the line (see CityRules), so the city may
    // cast: its shadows fall on its own roofs and walls, and on nothing the player runs on.
    field.mesh.castShadow = true;
    this.group.add(field.mesh);
  }

  private buildFurniture(plan: CityPlan): void {
    const sage: THREE.BufferGeometry[] = [];
    const wells: THREE.BufferGeometry[] = [];
    const masts: THREE.BufferGeometry[] = [];

    for (const item of plan.furniture) {
      if (item.kind === 'tank') {
        const radius = (item.maxX - item.minX) / 2;
        const height = item.maxY - item.minY;
        const drum = new THREE.CylinderGeometry(radius, radius, height, TANK_SIDES);
        drum.translate((item.minX + item.maxX) / 2, item.minY + height / 2, (item.minZ + item.maxZ) / 2);
        sage.push(drum);
      } else if (item.kind === 'mast') {
        masts.push(boxGeometry(item));
      } else {
        sage.push(boxGeometry(item));
        if (item.kind === 'unit') {
          const radius = FAN_WELL_SHARE * Math.min(item.maxX - item.minX, item.maxZ - item.minZ);
          const well = new THREE.CircleGeometry(radius, FAN_WELL_SIDES);
          well.rotateX(-Math.PI / 2);
          well.translate((item.minX + item.maxX) / 2, item.maxY + PAINT_LIFT, (item.minZ + item.maxZ) / 2);
          wells.push(well);
        }
      }
    }

    this.addMerged(sage, this.materials.plant, 'city-plant', true);
    // Paint and thin linework receive shadows and cast none (see Materials).
    this.addMerged(wells, this.materials.recess, 'city-fan-wells', false);
    this.addMerged(masts, this.materials.ink, 'city-masts', false);
  }

  private addMerged(parts: THREE.BufferGeometry[], material: THREE.Material, name: string, castShadow: boolean): void {
    if (parts.length === 0) return;
    const merged = mergeGeometries(parts);
    for (const part of parts) part.dispose();
    if (!merged) throw new Error(`CityGenerator: could not merge the geometry of ${name}`);
    this.geometries.push(merged);
    const mesh = new THREE.Mesh(merged, material);
    mesh.name = name;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }
}
