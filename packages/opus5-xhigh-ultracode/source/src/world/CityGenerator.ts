import { BufferGeometry, Group, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { boxWithWorldUVs, type GameMaterials } from './Materials';
import { PALETTE } from './Palette';

export interface CityBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Builds the city the level sits inside. Everything here is decoration: it has
 * no collision at all, and it is merged down to a handful of draw calls.
 *
 * Most background blocks are deliberately *lower* than the playable rooftops so
 * the player is always looking down on the city, with a scatter of taller glass
 * towers to break the skyline.
 */
export class CityGenerator {
  readonly group = new Group();
  private geometries: BufferGeometry[] = [];
  private groundMaterial: MeshStandardMaterial | null = null;

  constructor(
    private readonly materials: GameMaterials,
    private readonly playable: CityBounds,
  ) {
    this.buildGround();
    this.buildBlocks();
    this.buildSkyline();
  }

  private buildGround(): void {
    const geo = new PlaneGeometry(6000, 6000);
    geo.rotateX(-Math.PI / 2);
    const mat = new MeshStandardMaterial({ color: PALETTE.ground, roughness: 1, metalness: 0 });
    this.groundMaterial = mat;
    const mesh = new Mesh(geo, mat);
    mesh.position.set(300, -1, 0);
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    this.geometries.push(geo);
    this.group.add(mesh);
  }

  /** True when a footprint would intrude on the playable rooftops. */
  private intersectsPlayable(x0: number, x1: number, z0: number, z1: number): boolean {
    const p = this.playable;
    const m = 5;
    return x1 > p.minX - m && x0 < p.maxX + m && z1 > p.minZ - m && z0 < p.maxZ + m;
  }

  private buildBlocks(): void {
    const rand = rng(90210);
    const facade: BufferGeometry[] = [];
    const glass: BufferGeometry[] = [];
    const roofs: BufferGeometry[] = [];
    const reds: BufferGeometry[] = [];

    const addBox = (
      list: BufferGeometry[],
      cx: number,
      cz: number,
      w: number,
      d: number,
      bottom: number,
      top: number,
      tile: number,
    ): void => {
      const geo = boxWithWorldUVs(w, top - bottom, d, tile);
      geo.translate(cx, (bottom + top) / 2, cz);
      list.push(geo);
    };

    // A loose grid of city blocks around and beyond the course.
    const step = 34;
    for (let x = -220; x < 820; x += step) {
      for (let z = -260; z < 260; z += step) {
        const jx = x + (rand() - 0.5) * 12;
        const jz = z + (rand() - 0.5) * 12;
        const w = 14 + rand() * 16;
        const d = 14 + rand() * 16;
        if (this.intersectsPlayable(jx - w / 2, jx + w / 2, jz - d / 2, jz + d / 2)) continue;

        const distToRoute = Math.max(0, Math.abs(jz) - 30);
        const roll = rand();
        let height: number;
        if (roll < 0.1) height = 72 + rand() * 90; // towers
        else if (roll < 0.3) height = 38 + rand() * 22;
        else height = 14 + rand() * 26;
        // Keep the blocks nearest the route low so the view stays open.
        if (distToRoute < 24) height = Math.min(height, 46);

        const isGlass = rand() < 0.34 || height > 80;
        addBox(isGlass ? glass : facade, jx, jz, w, d, 0, height - 0.6, isGlass ? 30 : 24);
        addBox(roofs, jx, jz, w + 0.5, d + 0.5, height - 0.6, height, 6);

        // Rooftop clutter: parapets, a few red accents, the odd mast.
        const clutter = Math.floor(rand() * 3);
        for (let i = 0; i < clutter; i++) {
          const ox = jx + (rand() - 0.5) * (w - 4);
          const oz = jz + (rand() - 0.5) * (d - 4);
          if (rand() < 0.3) {
            addBox(reds, ox, oz, 1.2 + rand() * 2.5, 1.0 + rand() * 1.6, height, height + 0.8 + rand() * 1.4, 4);
          } else {
            addBox(roofs, ox, oz, 1.6 + rand() * 2.4, 1.4 + rand() * 1.8, height, height + 0.9 + rand(), 4);
          }
        }
        if (rand() < 0.12) addBox(reds, jx, jz, 0.5, 0.5, height, height + 6 + rand() * 10, 4);
      }
    }

    this.commit(facade, this.materials.facade);
    this.commit(glass, this.materials.glass);
    this.commit(roofs, this.materials.roof);
    this.commit(reds, this.materials.red);
  }

  /** Big hazy slabs on the horizon so the city never visibly ends. */
  private buildSkyline(): void {
    const rand = rng(1337);
    const far: BufferGeometry[] = [];
    const glass: BufferGeometry[] = [];
    for (let i = 0; i < 160; i++) {
      const angle = rand() * Math.PI * 2;
      const radius = 900 + rand() * 1400;
      const cx = 300 + Math.cos(angle) * radius;
      const cz = Math.sin(angle) * radius;
      const w = 40 + rand() * 90;
      const d = 40 + rand() * 90;
      const h = 70 + rand() * 230;
      const geo = boxWithWorldUVs(w, h, d, 30);
      geo.translate(cx, h / 2, cz);
      (rand() < 0.5 ? glass : far).push(geo);
    }
    this.commit(far, this.materials.facade);
    this.commit(glass, this.materials.glass);
  }

  private commit(geos: BufferGeometry[], material: MeshStandardMaterial): void {
    if (!geos.length) return;
    const merged = mergeGeometries(geos, false);
    for (const g of geos) g.dispose();
    if (!merged) return;
    merged.computeBoundingSphere();
    this.geometries.push(merged);
    const mesh = new Mesh(merged, material);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false;
    this.group.add(mesh);
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    this.geometries.length = 0;
    // The ground is the only material this class owns; everything else uses
    // the shared GameMaterials, which Game disposes.
    this.groundMaterial?.dispose();
    this.groundMaterial = null;
    this.group.clear();
  }
}
