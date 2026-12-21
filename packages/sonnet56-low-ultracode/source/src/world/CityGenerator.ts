/**
 * The surrounding city: scenery only, fully instanced and deterministic. Nothing here collides.
 * Every footprint is tested against the course so the playable corridor stays clear, and
 * anything near it is kept well below the lowest nearby roof.
 */
import * as THREE from 'three';
import { STREET_Y, type LevelData } from './Level.ts';

/** minimum horizontal gap between scenery and any course geometry */
const MARGIN = 16;
/** scenery closer than this must stay below the neighbouring course roofs */
const LOW_ZONE = 60;
/** how far below the lowest nearby roof those buildings top out */
const LOW_DROP = 7;
const CLUTTER_RANGE = 130;
/** city block pitch and road width */
const PITCH = 40;
const ROAD = 10;
const CELLS = 11; // blocks each side of the centre
const CAR_COUNT = 260;

interface Rect { x0: number; x1: number; z0: number; z1: number; }
interface Building extends Rect { top: number; dist: number; limit: number; style: number; }
interface Item { x: number; y: number; z: number; sx: number; sy: number; sz: number; color: number; ry: number; }
interface Car { alongX: boolean; lane: number; offset: number; speed: number; }

type Rng = () => number;

function mulberry32(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const gap = (a: Rect, b: Rect): number =>
  Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));

const item = (x: number, y: number, z: number, sx: number, sy: number, sz: number, color = 0xffffff, ry = 0): Item =>
  ({ x, y, z, sx, sy, sz, color, ry });

export class CityGenerator {
  private readonly group = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly textures: THREE.Texture[] = [];
  private readonly meshes: THREE.InstancedMesh[] = [];
  private readonly scene: THREE.Scene;
  private readonly rng: Rng = mulberry32(0x5ee1c17);
  private readonly course: Rect[] = [];
  private readonly roofs: (Rect & { top: number })[] = [];
  private readonly cx: number;
  private readonly cz: number;
  private readonly cars: Car[] = [];
  private carMesh: THREE.InstancedMesh | null = null;
  private readonly dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene, level: LevelData) {
    this.scene = scene;
    this.group.name = 'city';
    this.collectCourse(level);
    const xs = this.course.flatMap((r) => [r.x0, r.x1]);
    const zs = this.course.flatMap((r) => [r.z0, r.z1]);
    this.cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    this.cz = (Math.min(...zs) + Math.max(...zs)) / 2;

    const buildings = this.layout();
    this.buildTowers(buildings);
    this.buildDetails(buildings);
    this.buildSkyline();
    this.buildStreet();
    scene.add(this.group);
    this.update(0);
  }

  update(time: number): void {
    const mesh = this.carMesh;
    if (!mesh) return;
    const span = (CELLS * 2 + 1) * PITCH;
    const d = this.dummy;
    for (let i = 0; i < this.cars.length; i++) {
      const c = this.cars[i]!;
      const s = (((c.offset + time * c.speed) % span) + span) % span - span / 2;
      if (c.alongX) d.position.set(this.cx + s, STREET_Y + 0.9, c.lane);
      else d.position.set(c.lane, STREET_Y + 0.9, this.cz + s);
      d.rotation.set(0, c.alongX ? Math.PI / 2 : 0, 0);
      d.scale.set(2.1, 1.5, 4.6);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  dispose(): void {
    this.scene.remove(this.group);
    for (const m of this.meshes) m.dispose();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    for (const t of this.textures) t.dispose();
    this.group.clear();
    this.carMesh = null;
  }

  // ── course exclusion ─────────────────────────────────────────────────────

  private collectCourse(level: LevelData): void {
    for (const s of level.solids) {
      const r = { x0: s.min.x, x1: s.max.x, z0: s.min.z, z1: s.max.z };
      this.course.push(r);
      if (s.kind === 'roof') this.roofs.push({ ...r, top: s.max.y });
    }
    for (const { start, end } of level.ziplines) {
      const n = 12;
      for (let i = 0; i < n; i++) {
        const ax = start.x + ((end.x - start.x) * i) / n;
        const bx = start.x + ((end.x - start.x) * (i + 1)) / n;
        const az = start.z + ((end.z - start.z) * i) / n;
        const bz = start.z + ((end.z - start.z) * (i + 1)) / n;
        this.course.push({ x0: Math.min(ax, bx), x1: Math.max(ax, bx), z0: Math.min(az, bz), z1: Math.max(az, bz) });
      }
    }
    const f = level.finish;
    this.course.push({ x0: f.min.x, x1: f.max.x, z0: f.min.z, z1: f.max.z });
  }

  private courseDistance(r: Rect): number {
    let best = Infinity;
    for (const c of this.course) best = Math.min(best, gap(r, c));
    return best;
  }

  /** Highest y that scenery on this footprint may reach (Infinity when far from the course). */
  private heightLimit(r: Rect): number {
    let low = Infinity;
    for (const roof of this.roofs) if (gap(r, roof) < LOW_ZONE) low = Math.min(low, roof.top);
    if (low === Infinity && this.courseDistance(r) < LOW_ZONE) low = Math.min(...this.roofs.map((x) => x.top));
    return low - 1;
  }

  // ── layout ───────────────────────────────────────────────────────────────

  private layout(): Building[] {
    const out: Building[] = [];
    const rng = this.rng;
    const place = (r: Rect, depth: number): void => {
      const w = r.x1 - r.x0;
      const d = r.z1 - r.z0;
      if (w < 6 || d < 6) return;
      const dist = this.courseDistance(r);
      if (dist < MARGIN) {
        // try to fill the leftover space beside the corridor with smaller lots
        if (depth >= 2) return;
        const mx = (r.x0 + r.x1) / 2;
        const mz = (r.z0 + r.z1) / 2;
        for (const [x0, x1] of [[r.x0, mx - 0.6], [mx + 0.6, r.x1]] as const)
          for (const [z0, z1] of [[r.z0, mz - 0.6], [mz + 0.6, r.z1]] as const)
            place({ x0, x1, z0, z1 }, depth + 1);
        return;
      }
      const limit = this.heightLimit(r);
      let top: number;
      if (limit !== Infinity) {
        top = limit + 1 - LOW_DROP - rng() * rng() * 42;
      } else if (dist < 130) {
        top = -38 + rng() * 48;
      } else {
        top = -45 + rng() * 60 + (rng() < 0.13 ? 35 + rng() * 75 : 0);
      }
      const p = rng();
      const style = top > 30 ? (p < 0.55 ? 1 : p < 0.85 ? 2 : 0) : p < 0.56 ? 0 : p < 0.8 ? 1 : 2;
      out.push({ ...r, top, dist, limit, style });
    };

    for (let i = -CELLS; i <= CELLS; i++) {
      for (let j = -CELLS; j <= CELLS; j++) {
        const x = this.cx + i * PITCH;
        const z = this.cz + j * PITCH;
        const half = (PITCH - ROAD) / 2;
        const split = rng();
        const at = -4 + rng() * 8;
        const inset = (): number => rng() * 2;
        const lot = (x0: number, x1: number, z0: number, z1: number): void =>
          place({ x0: x0 + inset(), x1: x1 - inset(), z0: z0 + inset(), z1: z1 - inset() }, 0);
        if (split < 0.3) {
          lot(x - half, x + half, z - half, z + half);
        } else if (split < 0.65) {
          lot(x - half, x + at - 0.8, z - half, z + half);
          lot(x + at + 0.8, x + half, z - half, z + half);
        } else {
          lot(x - half, x + half, z - half, z + at - 0.8);
          lot(x - half, x + half, z + at + 0.8, z + half);
        }
      }
    }
    return out;
  }

  // ── meshes ───────────────────────────────────────────────────────────────

  private instances(geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[]): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geo, mat, items.length);
    const d = this.dummy;
    const color = new THREE.Color();
    items.forEach((it, i) => {
      d.position.set(it.x, it.y, it.z);
      d.rotation.set(0, it.ry, 0);
      d.scale.set(it.sx, it.sy, it.sz);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
      mesh.setColorAt(i, color.setHex(it.color));
    });
    mesh.matrixAutoUpdate = false;
    mesh.computeBoundingSphere();
    this.meshes.push(mesh);
    this.group.add(mesh);
    return mesh;
  }

  private geo<T extends THREE.BufferGeometry>(g: T): T { this.geometries.push(g); return g; }
  private mat<T extends THREE.Material>(m: T): T { this.materials.push(m); return m; }

  private canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext('2d')!);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    this.textures.push(t);
    return t;
  }

  /** Lambert material whose map tiles in metres, whatever the instance scale. */
  private facade(tex: THREE.Texture, tileW: number, tileH: number): THREE.MeshLambertMaterial {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    const m = this.mat(new THREE.MeshLambertMaterial({ map: tex, emissive: 0x0b1a2c }));
    m.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
        {
          vec3 s = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
          vec3 p = position * s;
          float u = abs(normal.x) > 0.5 ? p.z : p.x;
          // measure down from the roof so every building ends on a full floor
          vMapUv = abs(normal.y) > 0.5 ? vec2(0.002) : vec2(u / ${tileW.toFixed(1)}, (p.y - s.y) / ${tileH.toFixed(1)});
        }`,
      );
    };
    m.customProgramCacheKey = () => `city-facade-${tileW}-${tileH}`;
    return m;
  }

  private buildTowers(buildings: Building[]): void {
    const rng = this.rng;
    // unit box standing on its base
    const box = this.geo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));

    // white offices with dark ribbon windows
    const banded = this.canvasTexture(256, 256, (g) => {
      g.fillStyle = '#eef3f8';
      g.fillRect(0, 0, 256, 256);
      for (let f = 0; f < 4; f++) {
        const y = f * 64;
        g.fillStyle = '#2d4a6b';
        g.fillRect(0, y + 24, 256, 28);
        g.fillStyle = '#5b83ad';
        g.fillRect(0, y + 24, 256, 8);
        g.fillStyle = '#c9d6e4';
        for (let x = 0; x < 256; x += 32) g.fillRect(x, y + 24, 4, 28);
        g.fillStyle = '#b4c4d8';
        g.fillRect(0, y + 52, 256, 5);
      }
    });
    // blue curtain wall
    const glass = this.canvasTexture(256, 256, (g) => {
      const grad = g.createLinearGradient(0, 0, 256, 256);
      grad.addColorStop(0, '#5f9fd2');
      grad.addColorStop(0.5, '#86c0e8');
      grad.addColorStop(1, '#4f88bd');
      g.fillStyle = grad;
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 64; i++) {
        g.fillStyle = rng() < 0.5 ? 'rgba(220,242,255,0.22)' : 'rgba(20,55,100,0.18)';
        g.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32);
      }
      g.fillStyle = '#cfe4f4';
      for (let y = 0; y < 256; y += 64) g.fillRect(0, y, 256, 4);
      g.fillStyle = '#9fc2df';
      for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 2, 256);
    });
    // dark glazing behind a pale grid
    const grid = this.canvasTexture(256, 256, (g) => {
      g.fillStyle = '#213650';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 64; i++) {
        if (rng() > 0.25) continue;
        g.fillStyle = '#48688c';
        g.fillRect((i % 8) * 32, Math.floor(i / 8) * 32, 32, 32);
      }
      g.fillStyle = '#a9bdd4';
      for (let x = 0; x < 256; x += 32) g.fillRect(x, 0, 7, 256);
      for (let y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 6);
    });

    const styles = [this.facade(banded, 14, 14), this.facade(glass, 16, 16), this.facade(grid, 13, 14)];
    const tints = [
      [0xffffff, 0xf2f6ff, 0xfff8f0, 0xdfe8f4],
      [0xffffff, 0xd8f0ff, 0xc4d8f4, 0xe6fbff],
      [0xffffff, 0xd2dcec, 0xf4f4ff, 0xbac8da],
    ];
    styles.forEach((material, s) => {
      const list = buildings.filter((b) => b.style === s).map((b) =>
        item((b.x0 + b.x1) / 2, STREET_Y, (b.z0 + b.z1) / 2, b.x1 - b.x0, b.top - STREET_Y, b.z1 - b.z0,
          tints[s]![Math.floor(rng() * 4)]!));
      this.instances(box, material, list);
    });
  }

  private buildDetails(buildings: Building[]): void {
    const rng = this.rng;
    const box = this.geo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
    const drum = this.geo(new THREE.CylinderGeometry(0.5, 0.5, 1, 10).translate(0, 0.5, 0));
    const white = this.mat(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x17253a }));
    const solid: Item[] = [];
    const tanks: Item[] = [];
    const flags: Item[] = [];
    const pick = <T>(list: readonly T[]): T => list[Math.floor(rng() * list.length)]!;

    for (const b of buildings) {
      const w = b.x1 - b.x0;
      const d = b.z1 - b.z0;
      const x = (b.x0 + b.x1) / 2;
      const z = (b.z0 + b.z1) / 2;
      // pale roof slab gives every building its sunlit cap
      solid.push(item(x, b.top, z, w - 0.1, 0.15, d - 0.1, pick([0xf6f9ff, 0xe8eef8, 0xffffff])));
      if (b.dist > CLUTTER_RANGE) continue;

      for (const side of [-1, 1]) {
        solid.push(item(x, b.top, z + side * (d / 2 - 0.2), w, 0.8, 0.4, 0xdde6f2));
        solid.push(item(x + side * (w / 2 - 0.2), b.top, z, 0.4, 0.8, d - 0.8, 0xdde6f2));
      }
      const spot = (sx: number, sz: number): [number, number] => [
        x + (rng() - 0.5) * Math.max(0, w - sx - 1.5),
        z + (rng() - 0.5) * Math.max(0, d - sz - 1.5),
      ];
      const units = 2 + Math.floor(rng() * 6);
      for (let i = 0; i < units; i++) {
        const sx = 1.2 + rng() * 2.6;
        const sz = 1.2 + rng() * 2.6;
        const [px, pz] = spot(sx, sz);
        const h = 0.6 + rng() * 1.6;
        const color = pick([0xf2f5fa, 0xc4d0e0, 0xa9b8cc, 0x39465a]);
        solid.push(item(px, b.top, pz, sx, h, sz, color));
        if (color !== 0x39465a) solid.push(item(px, b.top + h, pz, sx * 0.6, 0.15, sz * 0.6, 0x2c394c));
      }
      if (rng() < 0.45 && w > 9 && d > 9) { // lift housing
        const [px, pz] = spot(5, 5);
        solid.push(item(px, b.top, pz, 5, 3.2, 5, 0xeef2f8));
      }
      if (rng() < 0.3) {
        const [px, pz] = spot(3, 3);
        tanks.push(item(px, b.top, pz, 3, 3.6, 3, pick([0xdfe7f2, 0xb9c8dc, 0xffffff])));
      }
      if (rng() < 0.35) {
        const [px, pz] = spot(1, 1);
        // antennas stay under the limit near the course
        const h = Math.min(5 + rng() * 6, b.limit - b.top);
        if (h > 1) solid.push(item(px, b.top, pz, 0.18, h, 0.18, 0x55667c));
      }
      if (rng() < 0.22) { // orange facade bands
        const floors = 1 + Math.floor(rng() * 3);
        for (let i = 0; i < floors; i++)
          solid.push(item(x, b.top - 3 - i * 3.5, z, w + 0.5, 0.8, d + 0.5, 0xff7a14));
      }
      if (rng() < 0.12) {
        const [px, pz] = spot(2, 2);
        solid.push(item(px, b.top, pz, 0.14, 4, 0.14, 0xe8eef5));
        flags.push(item(px, b.top + 3.2, pz, 2, 1.3, 1, pick([0xff6a00, 0xff3b14]), rng() * 0.6));
      }
    }

    this.buildCranes(solid, buildings);
    this.buildBillboards(solid, buildings);

    this.instances(box, white, solid);
    this.instances(drum, white, tanks);

    const pennant = this.geo(new THREE.BufferGeometry());
    pennant.setAttribute('position', new THREE.Float32BufferAttribute([0, -0.5, 0, 1, -0.15, 0, 0, 0.5, 0], 3));
    pennant.computeVertexNormals();
    this.instances(pennant, this.mat(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), flags);
  }

  private buildCranes(solid: Item[], buildings: Building[]): void {
    const rng = this.rng;
    const sites = buildings.filter((b) => b.dist > 120 && b.dist < 320 && b.top < 20);
    for (let i = 0; i < 9 && sites.length > 0; i++) {
      const b = sites.splice(Math.floor(rng() * sites.length), 1)[0]!;
      const x = (b.x0 + b.x1) / 2;
      const z = (b.z0 + b.z1) / 2;
      const h = 26 + rng() * 30;
      const color = i % 3 === 0 ? 0xff7a14 : 0xe0201a;
      const alongX = rng() < 0.5;
      const along = (t: number, y: number, len: number, thick: number, c: number): void => {
        solid.push(alongX
          ? item(x + t, y, z, len, thick, thick, c)
          : item(x, y, z + t, thick, thick, len, c));
      };
      // lattice mast: two legs and rungs
      for (const side of [-0.8, 0.8]) solid.push(item(x + side, b.top, z, 0.35, h, 0.35, color));
      for (let y = 2; y < h; y += 3) solid.push(item(x, b.top + y, z, 1.6, 0.25, 0.25, color));
      if (i < 6) {
        along(12, b.top + h, 34, 0.7, color);
        along(-9, b.top + h, 9, 0.7, color);
        along(-12, b.top + h - 2, 3.5, 2, 0x55667c);
        solid.push(alongX
          ? item(x + 24, b.top + h - 14, z, 0.1, 14, 0.1, 0x2c394c)
          : item(x, b.top + h - 14, z + 24, 0.1, 14, 0.1, 0x2c394c));
      } else {
        for (let y = h - 6; y < h; y += 2.4) solid.push(item(x, b.top + y, z, 3, 0.7, 3, color));
        solid.push(item(x, b.top + h, z, 0.2, 9, 0.2, color));
      }
    }
  }

  private buildBillboards(solid: Item[], buildings: Building[]): void {
    const brands = [
      { name: 'NORLUME', line: 'light that travels', bg: '#ff7a14', fg: '#ffffff' },
      { name: 'KESTA FREIGHT', line: 'same day, any height', bg: '#1668d8', fg: '#ffffff' },
      { name: 'VELLORA', line: 'sparkling water', bg: '#ffffff', fg: '#e0201a' },
      { name: 'OAKMERE ESTATES', line: 'live above it all', bg: '#e8481c', fg: '#fff3dc' },
    ];
    const rows = brands.length;
    const atlas = this.canvasTexture(512, 1024, (g) => {
      brands.forEach((b, i) => {
        const y = i * 256;
        g.fillStyle = b.bg;
        g.fillRect(0, y, 512, 256);
        g.fillStyle = b.fg;
        g.fillRect(24, y + 24, 70, 14);
        g.textAlign = 'center';
        g.font = 'bold 60px Arial, sans-serif';
        g.fillText(b.name, 256, y + 135, 470);
        g.font = '30px Arial, sans-serif';
        g.fillText(b.line, 256, y + 195, 470);
      });
    });

    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    const height = 6.5;
    const sites = buildings.filter((b) =>
      b.dist < 190 && b.x1 - b.x0 > 11 && b.z1 - b.z0 > 11 && b.top + height + 2 < b.limit);
    for (let i = 0; i < 14 && sites.length > 0; i++) {
      const b = sites.splice(Math.floor(this.rng() * sites.length), 1)[0]!;
      const x = (b.x0 + b.x1) / 2;
      const z = (b.z0 + b.z1) / 2;
      // face whichever horizontal direction looks most toward the course
      const facingX = Math.abs(this.cx - x) > Math.abs(this.cz - z) * 0.5;
      const nx = facingX ? Math.sign(this.cx - x) || 1 : 0;
      const nz = facingX ? 0 : Math.sign(this.cz - z) || 1;
      const half = Math.min(13, (facingX ? b.z1 - b.z0 : b.x1 - b.x0) - 1) / 2;
      // screen-right as seen by a viewer in front of the board
      const rx = nz;
      const rz = -nx;
      const y0 = b.top + 1.4;
      const base = pos.length / 3;
      for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]] as const) {
        pos.push(x + rx * half * s, y0 + height * t, z + rz * half * s);
        const row = i % rows;
        uv.push((s + 1) / 2, 1 - (row + 1 - t) / rows);
      }
      index.push(base, base + 1, base + 2, base, base + 2, base + 3);
      // backing panel and legs
      const bx = x - nx * 0.25;
      const bz = z - nz * 0.25;
      solid.push(item(bx, y0 - 0.2, bz, facingX ? 0.3 : half * 2 + 0.4, height + 0.4, facingX ? half * 2 + 0.4 : 0.3, 0x39465a));
      for (const s of [-0.7, 0.7])
        solid.push(item(bx + rx * half * s, b.top, bz + rz * half * s, 0.35, 1.3, 0.35, 0x39465a));
    }

    const g = this.geo(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    const mesh = new THREE.Mesh(g, this.mat(new THREE.MeshBasicMaterial({ map: atlas, toneMapped: false })));
    mesh.matrixAutoUpdate = false;
    this.group.add(mesh);
  }

  /** Hazy ring of towers and a few landmarks beyond the detailed blocks. */
  private buildSkyline(): void {
    const rng = this.rng;
    const box = this.geo(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0));
    const taper = this.geo(new THREE.CylinderGeometry(0.3, 0.5, 1, 6).translate(0, 0.5, 0));
    const haze = this.mat(new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a5f86 }));
    const boxes: Item[] = [];
    const spires: Item[] = [];
    const colors = [0x8fb4d8, 0xa9c6e2, 0x739cc6, 0xc3d8ec];
    const inner = CELLS * PITCH + 20;
    for (let i = 0; i < 340; i++) {
      const a = (i / 340) * Math.PI * 2 + rng() * 0.03;
      const r = inner + rng() * 170;
      // push the ring outward along the diagonals so it clears the square block grid
      const k = r / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
      const reach = Math.min(k, inner * 1.3 + rng() * 120);
      const x = this.cx + Math.cos(a) * reach;
      const z = this.cz + Math.sin(a) * reach;
      const w = 16 + rng() * 26;
      const h = 70 + rng() * rng() * 150;
      const color = colors[Math.floor(rng() * colors.length)]!;
      boxes.push(item(x, STREET_Y, z, w, h, w * (0.6 + rng() * 0.6), color));
      if (rng() < 0.3) boxes.push(item(x, STREET_Y + h, z, w * 0.55, 8 + rng() * 22, w * 0.4, color));
    }
    for (let i = 0; i < 11; i++) {
      // one landmark sits straight ahead of the start, beyond the finish
      const a = i === 0 ? -Math.PI / 2 : (i / 11) * Math.PI * 2 - Math.PI / 2 + rng() * 0.3;
      const reach = inner + 10 + rng() * 90;
      const x = this.cx + Math.cos(a) * reach;
      const z = this.cz + Math.sin(a) * reach;
      const h = 210 + rng() * 120;
      const w = 30 + rng() * 18;
      const color = colors[i % colors.length]!;
      if (i % 2 === 0) {
        spires.push(item(x, STREET_Y, z, w, h, w, color));
        spires.push(item(x, STREET_Y + h, z, 3.5, 45, 3.5, color));
      } else {
        boxes.push(item(x, STREET_Y, z, w, h * 0.7, w, color));
        boxes.push(item(x, STREET_Y + h * 0.7, z, w * 0.72, h * 0.22, w * 0.72, color));
        boxes.push(item(x, STREET_Y + h * 0.92, z, w * 0.4, h * 0.13, w * 0.4, color));
        boxes.push(item(x, STREET_Y + h * 1.05, z, 1.4, 34, 1.4, 0xe0201a));
      }
    }
    this.instances(box, haze, boxes);
    this.instances(taper, haze, spires);
  }

  private buildStreet(): void {
    const rng = this.rng;
    const size = PITCH * 40;
    // one tile is one block, with the road centred on the tile edges
    const tex = this.canvasTexture(256, 256, (g) => {
      const k = 256 / PITCH;
      const road = (ROAD / 2) * k;
      g.fillStyle = '#b9c7d8';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#4d6078';
      g.fillRect(0, 0, 256, road);
      g.fillRect(0, 256 - road, 256, road);
      g.fillRect(0, 0, road, 256);
      g.fillRect(256 - road, 0, road, 256);
      g.fillStyle = '#e8eef6';
      for (let t = road + 8; t < 256 - road - 8; t += 26) {
        g.fillRect(t, 0, 13, 2);
        g.fillRect(t, 254, 13, 2);
        g.fillRect(0, t, 2, 13);
        g.fillRect(254, t, 2, 13);
      }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(size / PITCH, size / PITCH);
    // blocks are centred on cx + i * PITCH
    tex.offset.set((0.5 - size / PITCH / 2) % 1, (0.5 - size / PITCH / 2) % 1);
    const ground = new THREE.Mesh(
      this.geo(new THREE.PlaneGeometry(size, size).rotateX(-Math.PI / 2)),
      this.mat(new THREE.MeshLambertMaterial({ map: tex })),
    );
    ground.position.set(this.cx, STREET_Y, this.cz);
    ground.updateMatrix();
    ground.matrixAutoUpdate = false;
    this.group.add(ground);

    const items: Item[] = [];
    const colors = [0xffffff, 0xffffff, 0xd8e2ee, 0x26344a, 0xff7a14, 0xd8201a];
    for (let i = 0; i < CAR_COUNT; i++) {
      const alongX = rng() < 0.5;
      const dir = rng() < 0.5 ? -1 : 1;
      const line = Math.floor(rng() * 12) - 6;
      const lane = (alongX ? this.cz : this.cx) + (line + 0.5) * PITCH + dir * 2.3;
      this.cars.push({ alongX, lane, offset: rng() * (CELLS * 2 + 1) * PITCH, speed: dir * (7 + rng() * 7) });
      items.push(item(0, 0, 0, 1, 1, 1, colors[Math.floor(rng() * colors.length)]!));
    }
    const box = this.geo(new THREE.BoxGeometry(1, 1, 1));
    this.carMesh = this.instances(box, this.mat(new THREE.MeshLambertMaterial({ emissive: 0x101820 })), items);
    this.carMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.carMesh.frustumCulled = false;
  }
}
