import type { Building, Part, Random } from './CityPlan';
import { createRandom, pick } from './CityPlan';
import { BILLBOARD_COUNT } from './CityBillboards';
import { InstanceBatch, sunProjection } from './CityKit';
import { PALETTE, SUN_DIRECTION } from './Palette';

/** Buildings further from the course than this keep plain roofs. */
const DETAIL_RANGE = 170;
const EDGE_RANGE = 300;

const CASE_WHITE = 0xeef2f5;
const CASE_GREY = 0xb3bdc7;

/** Rooftop clutter: everything that turns a box into a building. */
export class CityProps {
  readonly blocks = new InstanceBatch();
  readonly cylinders = new InstanceBatch();
  readonly cones = new InstanceBatch();
  readonly coolers = new InstanceBatch();
  readonly blockShadows = new InstanceBatch();
  readonly cylinderShadows = new InstanceBatch();
  readonly flags = new InstanceBatch();
  readonly billboards = new InstanceBatch();
  readonly posters: number[] = [];

  private readonly random: Random = createRandom(90210);

  constructor(buildings: Building[]) {
    for (const building of buildings) {
      if (building.distance > EDGE_RANGE) continue;
      for (const part of building.parts) this.addRoofEdge(part);
      if (building.distance > DETAIL_RANGE) {
        for (const part of building.parts) this.addPlantRoom(part);
        continue;
      }
      building.parts.forEach((part, i) => {
        const { parts } = building;
        const isCovered = parts.some((other, j) => j > i && other.bottom === part.top);
        if (!isCovered) this.furnish(part);
      });
      this.addAccents(building);
    }
  }

  /** Raised rim that hides the join between wall and roof. */
  private addRoofEdge(part: Part): void {
    const thickness = 0.55;
    const over = 0.18;
    const y = part.top - 0.75;
    const height = 1.5;
    const width = part.maxX - part.minX + over * 2;
    const depth = part.maxZ - part.minZ + over * 2;
    const x = (part.minX + part.maxX) / 2;
    const z = (part.minZ + part.maxZ) / 2;
    const offset = over - thickness / 2;
    const edges = [
      { x: part.minX - offset, z, width: thickness, depth, sunward: SUN_DIRECTION.x < 0 },
      { x: part.maxX + offset, z, width: thickness, depth, sunward: SUN_DIRECTION.x > 0 },
      { x, z: part.minZ - offset, width: width - thickness * 2, depth: thickness, sunward: SUN_DIRECTION.z < 0 },
      { x, z: part.maxZ + offset, width: width - thickness * 2, depth: thickness, sunward: SUN_DIRECTION.z > 0 },
    ];
    for (const edge of edges) {
      this.blocks.add(edge.x, y, edge.z, edge.width, height, edge.depth, PALETTE.white);
      // The far edges throw their shadow off the building, not onto the roof.
      if (edge.sunward) this.castBlock(part.top, edge.x, part.top, edge.z, edge.width, height - 0.75, edge.depth);
    }
  }

  private furnish(part: Part): void {
    const width = part.maxX - part.minX;
    const depth = part.maxZ - part.minZ;
    if (Math.min(width, depth) < 8) return;
    const { random } = this;
    this.addPlantRoom(part);

    const spot = (margin: number): { x: number; z: number } => ({
      x: part.minX + margin + random() * (width - margin * 2),
      z: part.minZ + margin + random() * (depth - margin * 2),
    });

    const rows = Math.min(4, Math.floor((width * depth) / 280));
    for (let row = 0; row < rows; row++) {
      const start = spot(3);
      const alongX = random() < 0.5;
      const count = 1 + Math.floor(random() * 4);
      for (let i = 0; i < count; i++) {
        const x = start.x + (alongX ? i * 3.1 : 0);
        const z = start.z + (alongX ? 0 : i * 3.1);
        if (x > part.maxX - 3 || z > part.maxZ - 3) break;
        this.coolers.add(x, part.top, z, 2.5, 1.5, 2.1);
        this.castBlock(part.top, x, part.top, z, 2.5, 1.5, 2.1);
      }
    }

    // A long duct, then small vents.
    if (width > 18 && depth > 18) {
      const at = spot(4);
      const length = Math.min(width, depth) * 0.45;
      const alongX = random() < 0.5;
      const x = alongX ? (part.minX + part.maxX) / 2 : at.x;
      const z = alongX ? at.z : (part.minZ + part.maxZ) / 2;
      this.block(part.top, x, z, alongX ? length : 0.9, 0.9, alongX ? 0.9 : length, CASE_GREY);
    }
    for (let i = 0; i < 5; i++) {
      const at = spot(2);
      if (random() < 0.5) this.cylinder(part.top, at.x, at.z, 0.7, 0.8 + random(), CASE_WHITE);
      else this.block(part.top, at.x, at.z, 1.1, 0.7, 1.1, CASE_WHITE);
    }

    if (random() < 0.28) this.addWaterTank(part.top, spot(5));
    if (random() < 0.5) this.addAntenna(part.top, spot(2.5));
  }

  /** Lift and stair housing with a slightly wider lid. */
  private addPlantRoom(part: Part): void {
    const width = part.maxX - part.minX;
    const depth = part.maxZ - part.minZ;
    if (Math.min(width, depth) < 12) return;
    const { random } = this;
    const w = Math.min(width * 0.36, 5 + random() * 7);
    const d = Math.min(depth * 0.36, 4 + random() * 6);
    const h = 2.8 + random() * 1.6;
    const x = part.minX + 2 + w / 2 + random() * (width - w - 6);
    const z = part.minZ + 2 + d / 2 + random() * (depth - d - 6);
    this.block(part.top, x, z, w, h, d, CASE_WHITE);
    this.blocks.add(x, part.top + h, z, w + 0.5, 0.25, d + 0.5, PALETTE.white);
    this.blocks.add(x + w * 0.2, part.top, z + d / 2 + 0.02, 1.2, 2.1, 0.1, 0x55616d);
  }

  private addWaterTank(roof: number, at: { x: number; z: number }): void {
    const legs = 2.2;
    for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      this.block(roof, at.x + dx * 1.1, at.z + dz * 1.1, 0.22, legs, 0.22, CASE_GREY);
    }
    const body = this.cylinders.add(at.x, roof + legs, at.z, 3.6, 3.4, 3.6, CASE_WHITE);
    this.cylinderShadows.addMatrix(sunProjection(roof).multiply(body));
    this.cones.add(at.x, roof + legs + 3.4, at.z, 3.7, 1, 3.7, CASE_GREY);
  }

  private addAntenna(roof: number, at: { x: number; z: number }): void {
    const height = 5 + this.random() * 7;
    this.cylinder(roof, at.x, at.z, 0.2, height, CASE_WHITE);
    for (let i = 1; i <= 3; i++) {
      this.blocks.add(at.x, roof + height * (1 - i * 0.11), at.z, 2.2 - i * 0.35, 0.09, 0.09, CASE_WHITE);
    }
  }

  /** Orange touches and posters, on the side the runner can see. */
  private addAccents(building: Building): void {
    const { random } = this;
    const { towards, distance } = building;
    const part = building.parts[building.parts.length - 1];
    const facesX = Math.abs(towards.x) > Math.abs(towards.z);
    const sign = Math.sign(facesX ? towards.x : towards.z) || 1;
    const length = facesX ? part.maxZ - part.minZ : part.maxX - part.minX;
    const x = facesX ? (sign > 0 ? part.maxX : part.minX) : (part.minX + part.maxX) / 2;
    const z = facesX ? (part.minZ + part.maxZ) / 2 : (sign > 0 ? part.maxZ : part.minZ);
    const outX = facesX ? sign : 0;
    const outZ = facesX ? 0 : sign;
    const yaw = Math.atan2(outX, outZ);
    if (length < 10) return;

    const choice = random();
    if (choice < 0.2 && distance < 140) {
      // Poster on the roof edge, on posts.
      const width = Math.min(length * 0.75, 11 + random() * 7);
      const height = width / 2;
      const bx = x - outX * 1.6;
      const bz = z - outZ * 1.6;
      this.blocks.add(bx, part.top + 1.2, bz, width + 0.4, height + 0.4, 0.4, 0x4a5561, yaw);
      this.billboards.add(bx + outX * 0.24, part.top + 1.4, bz + outZ * 0.24, width, height, 1, 0xffffff, yaw);
      this.posters.push(Math.floor(random() * BILLBOARD_COUNT));
      for (const side of [-0.35, 0.35]) {
        const px = bx + (facesX ? 0 : side * width);
        const pz = bz + (facesX ? side * width : 0);
        this.block(part.top, px, pz, 0.35, height, 0.35, 0x4a5561);
      }
    } else if (choice < 0.34) {
      // Row of flags along the edge.
      const count = 2 + Math.floor(random() * 3);
      for (let i = 0; i < count; i++) {
        const along = ((i + 0.5) / count - 0.5) * Math.min(length * 0.8, 18);
        const fx = x - outX * 0.8 + (facesX ? 0 : along);
        const fz = z - outZ * 0.8 + (facesX ? along : 0);
        this.cylinder(part.top, fx, fz, 0.16, 6.2, CASE_WHITE);
        this.flags.add(fx, part.top + 4.3, fz, 2.7, 1.7, 2.7, PALETTE.orange, 0.5 + random() * 0.4);
      }
    } else if (choice < 0.5) {
      // One storey painted orange, exactly over the solid strip between windows.
      const colour = pick([PALETTE.orange, PALETTE.orange, 0xff8f2e], random);
      this.blocks.add((part.minX + part.maxX) / 2, part.top - 5, (part.minZ + part.maxZ) / 2,
        part.maxX - part.minX + 0.2, 2, part.maxZ - part.minZ + 0.2, colour);
    } else if (choice < 0.62) {
      // Awnings over the top two rows of windows.
      for (const drop of [1, 5]) {
        this.blocks.add(x + outX * 0.7, part.top - drop - 0.15, z + outZ * 0.7, length * 0.8, 0.3, 1.5, PALETTE.orange, yaw);
      }
    }
  }

  private block(roof: number, x: number, z: number, width: number, height: number, depth: number, colour: number): void {
    this.blocks.add(x, roof, z, width, height, depth, colour);
    this.castBlock(roof, x, roof, z, width, height, depth);
  }

  private cylinder(roof: number, x: number, z: number, width: number, height: number, colour: number): void {
    const matrix = this.cylinders.add(x, roof, z, width, height, width, colour);
    this.cylinderShadows.addMatrix(sunProjection(roof).multiply(matrix));
  }

  private castBlock(roof: number, x: number, y: number, z: number, width: number, height: number, depth: number): void {
    const caster = new InstanceBatch().add(x, y, z, width, height, depth);
    this.blockShadows.addMatrix(sunProjection(roof).multiply(caster));
  }
}
