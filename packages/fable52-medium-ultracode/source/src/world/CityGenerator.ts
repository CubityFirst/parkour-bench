/**
 * The background city around (never on) the playable route: several hundred instanced towers on a
 * street grid far below, so the route reads as the roofline of a much larger harbour city.
 *
 * Generation is fully deterministic (seeded PRNG, no Math.random) and nothing is placed within
 * CLEARANCE metres of any level box, so the skyline can never block or touch the route.
 */
import * as THREE from 'three';
import type { LevelData, SurfaceKind } from '../core/types';
import { Palette } from '../core/palette';
import { LEVEL_GROUND_Y, boxBounds } from './LevelData';
import { fogColor, HAZE_STRENGTH } from './Environment';
import { Materials, getSharedMaterials } from './Materials';

export interface CityOptions {
  seed?: number;
  /** Half-size of the generated city on X, metres. */
  extentX?: number;
  /** How far the city extends beyond the route's ends on Z, metres. */
  extentZ?: number;
}

/** Street-grid pitch: one city block per cell. */
const CELL = 50;
const STREET = 12;
/** Minimum horizontal distance between a generated tower and any level geometry. */
const CLEARANCE = 12;
const GROUND_SIZE = 6000;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Footprint {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

function rectDistance(a: Footprint, b: Footprint): number {
  const dx = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dz = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  return Math.hypot(dx, dz);
}

export class CityGenerator {
  /** Add this to the scene. */
  readonly group = new THREE.Group();
  /** Number of background towers generated (excluding rooftop details). */
  readonly towerCount: number;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly ownMaterials: THREE.Material[] = [];
  private readonly ownTextures: THREE.Texture[] = [];
  private readonly meshes: THREE.InstancedMesh[] = [];

  constructor(data: LevelData, materials: Materials = getSharedMaterials(), options: CityOptions = {}) {
    this.group.name = 'City';
    const rnd = mulberry32(options.seed ?? 20240917);
    const extentX = options.extentX ?? 850;
    const extentZ = options.extentZ ?? 800;

    // Footprints of everything in the level, merged into the corridor the city must stay out of.
    const levelRects: Footprint[] = [];
    const route: Footprint = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
    for (const box of data.boxes) {
      if (box.collide === false || box.size[0] < 2 || box.size[2] < 2) continue;
      const b = boxBounds(box);
      levelRects.push(b);
      route.minX = Math.min(route.minX, b.minX);
      route.maxX = Math.max(route.maxX, b.maxX);
      route.minZ = Math.min(route.minZ, b.minZ);
      route.maxZ = Math.max(route.maxZ, b.maxZ);
    }
    if (levelRects.length === 0) {
      route.minX = route.minZ = -1;
      route.maxX = route.maxZ = 1;
    }
    const routeCentreX = (route.minX + route.maxX) / 2;

    // A denser, taller "downtown" ahead and to the right of the route gives the skyline a focus.
    const downtownX = routeCentreX + 330;
    const downtownZ = route.minZ - 260;

    const matrices: Record<'wall' | 'glass' | 'concrete' | 'trim' | 'accent', THREE.Matrix4[]> = {
      wall: [],
      glass: [],
      concrete: [],
      trim: [],
      accent: [],
    };
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3();
    const identity = new THREE.Quaternion();
    const addBox = (
      kind: keyof typeof matrices,
      cx: number,
      cz: number,
      y0: number,
      y1: number,
      w: number,
      d: number,
    ): void => {
      position.set(cx, (y0 + y1) / 2, cz);
      scale.set(w, y1 - y0, d);
      matrices[kind].push(new THREE.Matrix4().compose(position, identity, scale));
    };

    const ix0 = Math.floor((routeCentreX - extentX) / CELL);
    const ix1 = Math.ceil((routeCentreX + extentX) / CELL);
    const iz0 = Math.floor((route.minZ - extentZ) / CELL);
    const iz1 = Math.ceil((route.maxZ + extentZ * 0.6) / CELL);
    let towers = 0;

    for (let iz = iz0; iz < iz1; iz++) {
      for (let ix = ix0; ix < ix1; ix++) {
        // Draw every random number up front so one rejected cell never shifts the others.
        const r = {
          skip: rnd(),
          w: rnd(),
          d: rnd(),
          jx: rnd(),
          jz: rnd(),
          h: rnd(),
          tall: rnd(),
          kind: rnd(),
          top: rnd(),
          detail: rnd(),
          accent: rnd(),
        };
        const buildable = CELL - STREET;
        const w = 20 + r.w * (buildable - 20);
        const d = 20 + r.d * (buildable - 20);
        const cx = ix * CELL + CELL / 2 + (r.jx - 0.5) * (buildable - w);
        const cz = iz * CELL + CELL / 2 + (r.jz - 0.5) * (buildable - d);
        const rect: Footprint = { minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 };

        let nearest = Infinity;
        for (const lr of levelRects) nearest = Math.min(nearest, rectDistance(rect, lr));
        if (nearest < CLEARANCE) continue;

        const downtown = Math.exp(-(((cx - downtownX) ** 2 + (cz - downtownZ) ** 2) / (240 * 240)));
        if (r.skip < 0.14 - downtown * 0.12) continue;

        // Height: close to the route most towers stay far below the player's rooftops so the
        // drop reads as huge; farther out the skyline rises and varies.
        let top: number;
        if (nearest < 110) {
          top = r.tall < 0.16 ? 52 + r.h * 46 : -18 + r.h * 34;
        } else {
          const far = Math.min(1, (nearest - 110) / 400);
          top = -10 + r.h * r.h * (70 + far * 70) + far * 12 + downtown * (60 + r.tall * 90);
          if (r.tall > 0.93) top += 45;
        }

        const glassChance = 0.26 + downtown * 0.4 + (top > 70 ? 0.2 : 0);
        const kind: 'wall' | 'glass' | 'concrete' = r.kind < glassChance ? 'glass' : r.kind > 0.93 ? 'concrete' : 'wall';
        addBox(kind, cx, cz, LEVEL_GROUND_Y, top, w, d);
        towers++;

        let crown = top;
        // Tall towers step back once near the top.
        if (top > 80 && r.top > 0.4) {
          const sh = 10 + r.top * 22;
          addBox(kind, cx, cz, top, top + sh, w * 0.68, d * 0.68);
          crown = top + sh;
        } else if (r.top < 0.6) {
          // Mechanical penthouse, offset toward one corner.
          const pw = w * (0.3 + r.detail * 0.2);
          const pd = d * (0.3 + r.top * 0.25);
          const ph = 2.5 + r.detail * 3.5;
          const ox = (r.jz - 0.5) * (w - pw) * 0.7;
          const oz = (r.jx - 0.5) * (d - pd) * 0.7;
          addBox(r.detail > 0.5 ? 'trim' : 'concrete', cx + ox, cz + oz, top, top + ph, pw, pd);
        }
        // Roof slab line so every tower has a crisp cap.
        addBox('trim', cx, cz, crown, crown + 0.6, (crown > top ? w * 0.68 : w) + 0.5, (crown > top ? d * 0.68 : d) + 0.5);

        // A few distant towers carry a slim flow-line crown band - far enough away that it can
        // never be mistaken for route guidance.
        if (nearest > 260 && r.accent < 0.045 && top > 30) {
          const bw = crown > top ? w * 0.68 : w;
          const bd = crown > top ? d * 0.68 : d;
          addBox('accent', cx, cz, crown - 3.2, crown - 1.8, bw + 0.4, bd + 0.4);
        }
      }
    }
    this.towerCount = towers;

    const unitBox = new THREE.BoxGeometry(1, 1, 1);
    this.geometries.push(unitBox);
    for (const kind of Object.keys(matrices) as Array<keyof typeof matrices>) {
      const list = matrices[kind];
      if (list.length === 0) continue;
      const mesh = new THREE.InstancedMesh(unitBox, materials.get(kind as SurfaceKind), list.length);
      mesh.name = `city:${kind}`;
      for (let i = 0; i < list.length; i++) mesh.setMatrixAt(i, list[i]);
      mesh.instanceMatrix.needsUpdate = true;
      // Background towers receive shadows but only the main masses cast them.
      mesh.castShadow = kind === 'wall' || kind === 'glass' || kind === 'concrete';
      mesh.receiveShadow = true;
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
      mesh.matrixAutoUpdate = false;
      this.meshes.push(mesh);
      this.group.add(mesh);
    }

    this.buildGround(routeCentreX, (route.minZ + route.maxZ) / 2);
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const mesh of this.meshes) mesh.dispose();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.ownMaterials) material.dispose();
    for (const texture of this.ownTextures) texture.dispose();
    this.meshes.length = 0;
    this.geometries.length = 0;
    this.ownMaterials.length = 0;
    this.ownTextures.length = 0;
    this.group.clear();
  }

  /** Street level: a huge plane textured with the same block grid the towers stand on. */
  private buildGround(centreX: number, centreZ: number): void {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('CityGenerator: 2D canvas context unavailable');

    const hex = (n: number): string => `#${n.toString(16).padStart(6, '0')}`;
    // Asphalt everywhere, then the paved block inside the streets.
    ctx.fillStyle = '#8f8c86';
    ctx.fillRect(0, 0, size, size);
    const street = (STREET / CELL) * size;
    ctx.fillStyle = hex(Palette.concrete);
    ctx.fillRect(street / 2, street / 2, size - street, size - street);
    ctx.fillStyle = hex(Palette.trim);
    ctx.fillRect(street / 2 + 6, street / 2 + 6, size - street - 12, size - street - 12);
    // Lane markings down the middle of both streets (drawn on the tile edges so they wrap).
    ctx.fillStyle = 'rgba(244,239,228,0.7)';
    for (let i = 0; i < size; i += 24) {
      ctx.fillRect(i, 0, 12, 1.5);
      ctx.fillRect(i, size - 1.5, 12, 1.5);
      ctx.fillRect(0, i, 1.5, 12);
      ctx.fillRect(size - 1.5, i, 1.5, 12);
    }

    // Street level sits at the bottom of the height haze: bake the same veil into the texture.
    ctx.fillStyle = `#${fogColor().getHexString()}`;
    ctx.globalAlpha = HAZE_STRENGTH;
    ctx.fillRect(0, 0, size, size);
    ctx.globalAlpha = 1;

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    texture.repeat.set(GROUND_SIZE / CELL, GROUND_SIZE / CELL);
    this.ownTextures.push(texture);

    // Unlit and not tone mapped: the texture already holds final display colours.
    const material = new THREE.MeshBasicMaterial({
      name: 'city:ground',
      map: texture,
      color: 0xffffff,
      toneMapped: false,
    });
    this.ownMaterials.push(material);

    const geometry = new THREE.PlaneGeometry(GROUND_SIZE, GROUND_SIZE);
    geometry.rotateX(-Math.PI / 2);
    this.geometries.push(geometry);

    const ground = new THREE.Mesh(geometry, material);
    ground.name = 'city:ground';
    // Snap to the block grid so the painted streets line up with the generated towers.
    ground.position.set(Math.round(centreX / CELL) * CELL, LEVEL_GROUND_Y, Math.round(centreZ / CELL) * CELL);
    ground.receiveShadow = false;
    ground.updateMatrix();
    ground.matrixAutoUpdate = false;
    this.group.add(ground);
  }
}
