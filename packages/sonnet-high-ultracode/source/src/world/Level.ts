import * as THREE from 'three';
import { generateNeighbors } from './CityGenerator';
import { CollisionWorld } from './CollisionWorld';
import { buildLevelLayout, type BarDef, type CylDef, type FlagDef, type LevelLayout, type MatKey, type SolidDef, type V3 } from './LevelLayout';
import type { LevelMaterials } from './Materials';
import { TILE } from './Materials';

/** Accumulates vertex data for one material so the whole level is a handful of draw calls. */
class GeoBatch {
  pos: number[] = [];
  nor: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  idx: number[] = [];

  quad(p: V3[], n: V3, uvs: Array<[number, number]>, cols: V3[]): void {
    const base = this.pos.length / 3;
    for (let i = 0; i < 4; i++) {
      this.pos.push(p[i][0], p[i][1], p[i][2]);
      this.nor.push(n[0], n[1], n[2]);
      this.uv.push(uvs[i][0], uvs[i][1]);
      this.col.push(cols[i][0], cols[i][1], cols[i][2]);
    }
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  toGeometry(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(new THREE.Uint32BufferAttribute(this.idx, 1));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

const WHITE: V3 = [1, 1, 1];

function addBox(batches: Record<MatKey, GeoBatch>, s: SolidDef, bottomY: number): void {
  const [x0, y0, z0] = s.min;
  const [x1, y1, z1] = s.max;
  const tallBottom = y0 <= bottomY + 0.1;
  const h = y1 - y0;
  // Fake ambient occlusion: faces darken toward their base on tall buildings.
  const lo = Math.max(0.4, 1 - h * 0.0065);
  const gLo: V3 = [lo, lo, lo * 1.02 > 1 ? 1 : lo * 1.02];

  const sideTile = TILE[s.side];
  const topTile = TILE[s.top];
  const sb = batches[s.side];

  // +Y (top)
  batches[s.top].quad(
    [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]],
    [0, 1, 0],
    [[x0 / topTile[0], z1 / topTile[1]], [x1 / topTile[0], z1 / topTile[1]], [x1 / topTile[0], z0 / topTile[1]], [x0 / topTile[0], z0 / topTile[1]]],
    [WHITE, WHITE, WHITE, WHITE],
  );
  // -Y (underside) - only worth drawing for floating props (duct beams)
  if (!tallBottom) {
    sb.quad(
      [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]],
      [0, -1, 0],
      [[x0 / sideTile[0], z0 / sideTile[1]], [x1 / sideTile[0], z0 / sideTile[1]], [x1 / sideTile[0], z1 / sideTile[1]], [x0 / sideTile[0], z1 / sideTile[1]]],
      [WHITE, WHITE, WHITE, WHITE],
    );
  }
  const [tu, tv] = sideTile;
  const cLo = tallBottom ? gLo : WHITE;
  // +X
  sb.quad(
    [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    [1, 0, 0],
    [[z1 / tu, y0 / tv], [z0 / tu, y0 / tv], [z0 / tu, y1 / tv], [z1 / tu, y1 / tv]],
    [cLo, cLo, WHITE, WHITE],
  );
  // -X
  sb.quad(
    [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    [-1, 0, 0],
    [[z0 / tu, y0 / tv], [z1 / tu, y0 / tv], [z1 / tu, y1 / tv], [z0 / tu, y1 / tv]],
    [cLo, cLo, WHITE, WHITE],
  );
  // +Z
  sb.quad(
    [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    [0, 0, 1],
    [[x0 / tu, y0 / tv], [x1 / tu, y0 / tv], [x1 / tu, y1 / tv], [x0 / tu, y1 / tv]],
    [cLo, cLo, WHITE, WHITE],
  );
  // -Z
  sb.quad(
    [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    [0, 0, -1],
    [[x1 / tu, y0 / tv], [x0 / tu, y0 / tv], [x0 / tu, y1 / tv], [x1 / tu, y1 / tv]],
    [cLo, cLo, WHITE, WHITE],
  );
}

function sub(a: V3, b: V3): V3 {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function cross(a: V3, b: V3): V3 {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a: V3): V3 {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** A thin square-section bar from `a` to `b` (cables, diagonal braces). */
function addBar(batches: Record<MatKey, GeoBatch>, bar: BarDef): void {
  const batch = batches[bar.mat];
  const d = norm(sub(bar.b, bar.a));
  const ref: V3 = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const u = norm(cross(d, ref));
  const v = norm(cross(d, u));
  const t = bar.thickness / 2;
  const corner = (p: V3, su: number, sv: number): V3 => [
    p[0] + u[0] * t * su + v[0] * t * sv,
    p[1] + u[1] * t * su + v[1] * t * sv,
    p[2] + u[2] * t * su + v[2] * t * sv,
  ];
  const a = [corner(bar.a, -1, -1), corner(bar.a, 1, -1), corner(bar.a, 1, 1), corner(bar.a, -1, 1)];
  const b = [corner(bar.b, -1, -1), corner(bar.b, 1, -1), corner(bar.b, 1, 1), corner(bar.b, -1, 1)];
  const uv: Array<[number, number]> = [[0, 0], [1, 0], [1, 1], [0, 1]];
  const cols: V3[] = [WHITE, WHITE, WHITE, WHITE];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const quad: V3[] = [a[i], a[j], b[j], b[i]];
    let n = norm(cross(sub(quad[1], quad[0]), sub(quad[2], quad[1])));
    // Make sure the normal points away from the bar's axis.
    const mid: V3 = [
      (quad[0][0] + quad[2][0]) / 2 - (bar.a[0] + bar.b[0]) / 2,
      (quad[0][1] + quad[2][1]) / 2 - (bar.a[1] + bar.b[1]) / 2,
      (quad[0][2] + quad[2][2]) / 2 - (bar.a[2] + bar.b[2]) / 2,
    ];
    if (n[0] * mid[0] + n[1] * mid[1] + n[2] * mid[2] < 0) {
      n = [-n[0], -n[1], -n[2]];
      batch.quad([quad[3], quad[2], quad[1], quad[0]], n, uv, cols);
    } else {
      batch.quad(quad, n, uv, cols);
    }
  }
}

function addCylinder(batches: Record<MatKey, GeoBatch>, c: CylDef): void {
  const batch = batches[c.mat];
  const seg = 12;
  const map = (lx: number, ly: number, lz: number): V3 => {
    if (c.axis === 'y') return [c.x + lx, c.y + ly, c.z + lz];
    if (c.axis === 'x') return [c.x + ly, c.y + lx, c.z + lz];
    return [c.x + lx, c.y + lz, c.z + ly];
  };
  const mapN = (nx: number, ny: number, nz: number): V3 => {
    if (c.axis === 'y') return [nx, ny, nz];
    if (c.axis === 'x') return [ny, nx, nz];
    return [nx, nz, ny];
  };
  const h = c.length / 2;
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2;
    const a1 = ((i + 1) / seg) * Math.PI * 2;
    const c0 = Math.cos(a0);
    const s0 = Math.sin(a0);
    const c1 = Math.cos(a1);
    const s1 = Math.sin(a1);
    const p: V3[] = [
      map(c0 * c.radius, -h, s0 * c.radius),
      map(c1 * c.radius, -h, s1 * c.radius),
      map(c1 * c.radius, h, s1 * c.radius),
      map(c0 * c.radius, h, s0 * c.radius),
    ];
    const nm = mapN(Math.cos((a0 + a1) / 2), 0, Math.sin((a0 + a1) / 2));
    const uv: Array<[number, number]> = [[i / seg, 0], [(i + 1) / seg, 0], [(i + 1) / seg, 1], [i / seg, 1]];
    // Winding depends on whether the axis swap mirrored the basis
    // (x and z axes are mirrored swaps of the y-axis construction).
    const flip = c.axis === 'y';
    if (flip) batch.quad([p[1], p[0], p[3], p[2]], nm, [uv[1], uv[0], uv[3], uv[2]], [WHITE, WHITE, WHITE, WHITE]);
    else batch.quad(p, nm, uv, [WHITE, WHITE, WHITE, WHITE]);
    // caps (as quads fanning from the rim)
    const capTop: V3[] = [map(0, h, 0), map(c0 * c.radius, h, s0 * c.radius), map(c1 * c.radius, h, s1 * c.radius), map(c1 * c.radius, h, s1 * c.radius)];
    const capBot: V3[] = [map(0, -h, 0), map(c1 * c.radius, -h, s1 * c.radius), map(c0 * c.radius, -h, s0 * c.radius), map(c0 * c.radius, -h, s0 * c.radius)];
    const capUv: Array<[number, number]> = [[0.5, 0.5], [0, 0], [1, 0], [1, 0]];
    const nt = mapN(0, 1, 0);
    const nb = mapN(0, -1, 0);
    if (flip) {
      batch.quad([capTop[0], capTop[2], capTop[1], capTop[1]], nt, capUv, [WHITE, WHITE, WHITE, WHITE]);
      batch.quad([capBot[0], capBot[2], capBot[1], capBot[1]], nb, capUv, [WHITE, WHITE, WHITE, WHITE]);
    } else {
      batch.quad(capTop, nt, capUv, [WHITE, WHITE, WHITE, WHITE]);
      batch.quad(capBot, nb, capUv, [WHITE, WHITE, WHITE, WHITE]);
    }
  }
}

/** A red pennant on a slim pole. Drawn two-sided with explicit back faces. */
function addFlag(batches: Record<MatKey, GeoBatch>, f: FlagDef): void {
  const pole = 0.05;
  addBox(
    batches,
    { min: [f.x - pole, f.y, f.z - pole], max: [f.x + pole, f.y + f.height, f.z + pole], top: 'metal', side: 'metal', collide: false },
    -1e9,
  );
  const dx = Math.cos(f.yaw);
  const dz = -Math.sin(f.yaw);
  const topY = f.y + f.height - 0.1;
  const a: V3 = [f.x, topY, f.z];
  const b: V3 = [f.x, topY - 0.7, f.z];
  const c: V3 = [f.x + dx * 1.25, topY - 0.32, f.z + dz * 1.25];
  const n = norm(cross(sub(b, a), sub(c, b)));
  const uv: Array<[number, number]> = [[0, 0], [0, 1], [1, 0.5], [1, 0.5]];
  const w: V3[] = [WHITE, WHITE, WHITE, WHITE];
  batches.red.quad([a, b, c, c], n, uv, w);
  batches.red.quad([c, c, b, a], [-n[0], -n[1], -n[2]], [uv[3], uv[3], uv[1], uv[0]], w);
}

/**
 * Every solid of the level (route + near-field neighbours) and the matching
 * collision world. Rendering-free, so tests can use it without a GPU.
 */
export function buildCollision(layout: LevelLayout): { solids: SolidDef[]; world: CollisionWorld } {
  const solids: SolidDef[] = [...layout.solids, ...generateNeighbors(layout)];
  const world = new CollisionWorld();
  for (const s of solids) {
    if (!s.collide) continue;
    world.add({
      minX: s.min[0],
      minY: s.min[1],
      minZ: s.min[2],
      maxX: s.max[0],
      maxY: s.max[1],
      maxZ: s.max[2],
      wallrun: s.wallrun,
      label: s.label,
    });
  }
  return { solids, world };
}

export class Level {
  readonly root = new THREE.Group();
  readonly world: CollisionWorld;
  readonly layout: LevelLayout;
  private readonly geometries: THREE.BufferGeometry[] = [];

  constructor(materials: LevelMaterials, layout: LevelLayout = buildLevelLayout()) {
    this.layout = layout;
    const { solids, world } = buildCollision(layout);
    this.world = world;

    const batches = {} as Record<MatKey, GeoBatch>;
    for (const key of Object.keys(materials.byKey) as MatKey[]) batches[key] = new GeoBatch();

    for (const s of solids) addBox(batches, s, layout.bottom);
    for (const c of layout.cylinders) addCylinder(batches, c);
    for (const bar of layout.bars) addBar(batches, bar);
    for (const f of layout.flags) addFlag(batches, f);

    for (const key of Object.keys(batches) as MatKey[]) {
      const batch = batches[key];
      if (batch.idx.length === 0) continue;
      const geo = batch.toGeometry();
      this.geometries.push(geo);
      const mesh = new THREE.Mesh(geo, materials.byKey[key]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = `level-${key}`;
      mesh.matrixAutoUpdate = false;
      this.root.add(mesh);
    }
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    this.geometries.length = 0;
  }
}
