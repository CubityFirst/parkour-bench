import { type BufferGeometry, Group, InstancedMesh, type Material, Mesh, MeshStandardMaterial, PlaneGeometry, type Texture } from 'three';
import { buildBillboards, createBillboardMaterial } from './CityBillboards';
import {
  createBlock, createCone, createCoolingUnit, createCylinder, createFlag, createFlagMaterial, createPartGeometry,
  createPropMaterial, createRoofShadeMaterial, InstanceBatch, painted,
} from './CityKit';
import { createLandmarks } from './CityLandmarks';
import { type Building, type CityPlan, type PartShape, planCity } from './CityPlan';
import { CityProps } from './CityProps';
import { cityUniforms, setSkyline } from './CityShading';
import { CityTraffic } from './CityTraffic';
import { disposeFacades, type FacadeStyle, facadeMaterial } from './Facade';
import type { LevelLayout } from './LevelLayout';
import { PALETTE, SUN_DIRECTION } from './Palette';
import { SkylineShadow } from './SkylineShadow';

/** The city around the course: everything you can see but never reach. */
export class CityGenerator {
  readonly group = new Group();
  private readonly props = createPropMaterial();
  private readonly materials: Material[] = [this.props];
  private readonly traffic: CityTraffic;
  private readonly skyline: Texture;

  constructor(layout: LevelLayout) {
    const plan = planCity(layout);
    this.group.name = 'city';

    this.skyline = this.castSkyline(layout, plan);
    // Nearest first: hidden walls behind them then cost no shading.
    this.addBuildings([...plan.buildings, ...plan.skyline].sort((a, b) => a.distance - b.distance));
    this.addProps(new CityProps(plan.buildings));
    this.addStreets(plan, layout.streetY);
    this.addMesh(new Mesh(createLandmarks(plan.landmarks), this.props), 'landmarks');
    this.traffic = new CityTraffic(plan, layout.streetY, this.props);
    this.group.add(this.traffic.mesh);

    // Nothing here moves as a whole, so skip the per-frame matrix work.
    this.group.traverse((object) => { object.matrixAutoUpdate = false; });
  }

  update(dt: number, time: number): void {
    cityUniforms.cityTime.value = time;
    this.traffic.update(dt);
  }

  dispose(): void {
    setSkyline(null);
    this.skyline.dispose();
    this.group.traverse((object) => {
      if (!(object instanceof Mesh)) return;
      (object.geometry as BufferGeometry).dispose();
      if (object instanceof InstancedMesh) object.dispose();
    });
    for (const material of this.materials) {
      if (material instanceof MeshStandardMaterial) material.map?.dispose();
      material.dispose();
    }
    disposeFacades();
    this.group.clear();
  }

  /** Buildings shade each other, and the course shades them, through one map. */
  private castSkyline(layout: LevelLayout, plan: CityPlan): Texture {
    const shadow = new SkylineShadow(-570, -845, 1240);
    for (const s of layout.solids) {
      if (s.kind === 'building' || s.kind === 'wallrun') shadow.addBox(s.minX, s.maxX, s.minZ, s.maxZ, s.maxY);
    }
    for (const { parts } of plan.buildings) {
      for (const p of parts) shadow.addBox(p.minX, p.maxX, p.minZ, p.maxZ, p.top);
    }
    const { texture, area } = shadow.build(SUN_DIRECTION);
    setSkyline(texture, area);
    return texture;
  }

  /** One draw call for each combination of shape and facade in use. */
  private addBuildings(buildings: Building[]): void {
    const batches = new Map<PartShape, Map<FacadeStyle, InstanceBatch>>();
    for (const { parts } of buildings) {
      for (const p of parts) {
        const byStyle = batches.get(p.shape) ?? new Map<FacadeStyle, InstanceBatch>();
        batches.set(p.shape, byStyle);
        const batch = byStyle.get(p.style) ?? new InstanceBatch();
        byStyle.set(p.style, batch);
        batch.add((p.minX + p.maxX) / 2, p.bottom, (p.minZ + p.maxZ) / 2, p.maxX - p.minX, p.top - p.bottom, p.maxZ - p.minZ, p.tint, p.yaw);
      }
    }
    for (const [shape, byStyle] of batches) {
      const geometry = createPartGeometry(shape);
      for (const [style, batch] of byStyle) this.group.add(batch.build(`${style}-${shape}`, geometry, facadeMaterial(style)));
    }
  }

  private addProps(props: CityProps): void {
    const shade = this.own(createRoofShadeMaterial());
    const posters = this.own(createBillboardMaterial());
    const block = createBlock();
    const cylinder = createCylinder();
    this.group.add(
      props.blocks.build('roof-blocks', block, this.props),
      props.blockShadows.build('roof-block-shadows', block, shade),
      props.cylinders.build('roof-cylinders', cylinder, this.props),
      props.cylinderShadows.build('roof-cylinder-shadows', cylinder, shade),
      props.cones.build('tank-lids', createCone(), this.props),
      props.coolers.build('cooling-units', createCoolingUnit(), this.props),
      props.flags.build('flags', createFlag(), this.own(createFlagMaterial())),
      buildBillboards(props.billboards, props.posters, posters),
    );
  }

  private addStreets(plan: CityPlan, streetY: number): void {
    const { extent } = plan;
    const ground = new PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2).translate(0, streetY, 0);
    const groundMesh = new Mesh(painted(ground, PALETTE.asphalt), this.props);
    this.addMesh(groundMesh, 'ground');

    const flat = new InstanceBatch();
    for (const b of plan.blocks) {
      flat.add((b.minX + b.maxX) / 2, streetY, (b.minZ + b.maxZ) / 2, b.maxX - b.minX, 0.5, b.maxZ - b.minZ, PALETTE.pavement);
    }
    const dash = 5;
    const gap = 9;
    for (const { at } of plan.avenues) {
      for (let z = extent.minZ; z < extent.maxZ; z += dash + gap) flat.add(at, streetY, z, 0.45, 0.2, dash, PALETTE.white);
    }
    for (const { at } of plan.streets) {
      for (let x = extent.minX; x < extent.maxX; x += dash + gap) flat.add(x, streetY, at, dash, 0.2, 0.45, PALETTE.white);
    }
    const streets = flat.build('streets', createBlock(), this.props);
    this.group.add(streets);
    // Mostly hidden by buildings, so drawn after them.
    groundMesh.renderOrder = streets.renderOrder = 1;
  }

  private addMesh(mesh: Mesh, name: string): void {
    mesh.name = name;
    this.group.add(mesh);
  }

  private own<T extends Material>(material: T): T {
    this.materials.push(material);
    return material;
  }
}
