import * as THREE from 'three';

/** Signed distance to a solid: negative inside, in metres. */
export type Field = (x: number, y: number, z: number) => number;

/** Writes one weight per bone for a rest-pose point. Weights need not be normalised. */
export type SkinWeights = (x: number, y: number, z: number, weights: Float32Array) => void;

export type Paint = THREE.Color | ((x: number, y: number, z: number, target: THREE.Color) => void);

export interface SolidOptions {
  field: Field;
  min: readonly [number, number, number];
  max: readonly [number, number, number];
  /** Sampling distance, metres. Triangle count grows with 1/cell². */
  cell: number;
  color: Paint;
  skin: SkinWeights;
  /** Triangles buried deeper than `depth` in this other solid are dropped. */
  buriedIn?: { field: Field; depth: number };
  /** Moves the finished solid; field, colour and skin are all evaluated before it. */
  place?: THREE.Matrix4;
}

export interface TubeOptions {
  /** Positions along the limb (local z), from the body outwards. */
  stations: readonly number[];
  segments: number;
  /** Half width and half height of the cross-section, plus relief, in metres. */
  radius: (z: number, angle: number, target: { x: number; y: number }) => void;
  color: Paint;
  skin: SkinWeights;
}

const MAX_INFLUENCES = 4;

/**
 * Builds small organic meshes in code: solids described by distance fields
 * (hands, shoes) and lofted tubes (sleeves, trousers), all with bone weights.
 */
export class SkinnedGeometryBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  private readonly skinIndices: number[] = [];
  private readonly skinWeights: number[] = [];
  private readonly indices: number[] = [];
  private readonly boneWeights: Float32Array;
  private readonly paint = new THREE.Color();
  private readonly position = new THREE.Vector3();

  constructor(boneCount: number) {
    this.boneWeights = new Float32Array(boneCount);
  }

  private get vertexCount(): number {
    return this.positions.length / 3;
  }

  /** Turns a distance field into a smooth mesh (naive surface nets, then snapped to the surface). */
  addSolid(options: SolidOptions): this {
    const { field, min, max, cell, color, skin, buriedIn, place } = options;
    const nx = Math.ceil((max[0] - min[0]) / cell) + 1;
    const ny = Math.ceil((max[1] - min[1]) / cell) + 1;
    const nz = Math.ceil((max[2] - min[2]) / cell) + 1;
    const sampleIndex = (i: number, j: number, k: number) => i + nx * (j + ny * k);
    const samples = sampleSparsely(field, min, cell, nx, ny, nz);

    const cellVertex = new Int32Array(nx * ny * nz).fill(-1);
    const buried: boolean[] = [];
    const firstVertex = this.vertexCount;
    const normal = new THREE.Vector3();
    for (let k = 0; k < nz - 1; k++) {
      for (let j = 0; j < ny - 1; j++) {
        for (let i = 0; i < nx - 1; i++) {
          let crossings = 0;
          let sx = 0;
          let sy = 0;
          let sz = 0;
          for (let corner = 0; corner < 8; corner++) {
            const a = samples[sampleIndex(i + (corner & 1), j + ((corner >> 1) & 1), k + (corner >> 2))];
            for (let axis = 0; axis < 3; axis++) {
              const bit = 1 << axis;
              if (corner & bit) continue;
              const other = corner | bit;
              const b = samples[sampleIndex(i + (other & 1), j + ((other >> 1) & 1), k + (other >> 2))];
              if (a < 0 === b < 0) continue;
              const t = a / (a - b);
              sx += (corner & 1) + (axis === 0 ? t : 0);
              sy += ((corner >> 1) & 1) + (axis === 1 ? t : 0);
              sz += (corner >> 2) + (axis === 2 ? t : 0);
              crossings++;
            }
          }
          if (crossings === 0) continue;
          let x = min[0] + (i + sx / crossings) * cell;
          let y = min[1] + (j + sy / crossings) * cell;
          let z = min[2] + (k + sz / crossings) * cell;
          for (let pass = 0; pass < 2; pass++) {
            fieldNormal(field, x, y, z, cell * 0.3, normal);
            const distance = THREE.MathUtils.clamp(field(x, y, z), -cell, cell);
            x -= normal.x * distance;
            y -= normal.y * distance;
            z -= normal.z * distance;
          }
          fieldNormal(field, x, y, z, cell * 0.45, normal);
          cellVertex[sampleIndex(i, j, k)] = this.vertexCount;
          buried.push(buriedIn !== undefined && buriedIn.field(x, y, z) < -buriedIn.depth);
          this.addVertex(x, y, z, normal, x + y, z, color, skin, place);
        }
      }
    }

    const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
      if (a < 0 || b < 0 || c < 0 || d < 0) return;
      if (buried[a - firstVertex] && buried[b - firstVertex] && buried[c - firstVertex] && buried[d - firstVertex]) return;
      if (flip) this.indices.push(a, c, b, a, d, c);
      else this.indices.push(a, b, c, a, c, d);
    };
    for (let k = 1; k < nz - 1; k++) {
      for (let j = 1; j < ny - 1; j++) {
        for (let i = 1; i < nx - 1; i++) {
          const inside = samples[sampleIndex(i, j, k)] < 0;
          const v = (di: number, dj: number, dk: number) => cellVertex[sampleIndex(i - di, j - dj, k - dk)];
          if (inside !== samples[sampleIndex(i + 1, j, k)] < 0) quad(v(0, 1, 1), v(0, 0, 1), v(0, 0, 0), v(0, 1, 0), !inside);
          if (inside !== samples[sampleIndex(i, j + 1, k)] < 0) quad(v(1, 0, 1), v(1, 0, 0), v(0, 0, 0), v(0, 0, 1), !inside);
          if (inside !== samples[sampleIndex(i, j, k + 1)] < 0) quad(v(1, 1, 0), v(0, 1, 0), v(0, 0, 0), v(1, 0, 0), !inside);
        }
      }
    }
    return this;
  }

  /** Lofts a tube along -z. Callers close an end by pinching its radius to zero. */
  addTube(options: TubeOptions): this {
    const { stations, segments, radius, color, skin } = options;
    const columns = segments + 1;
    const first = this.vertexCount;
    const size = { x: 0, y: 0 };
    const pointAt = (row: number, column: number, target: THREE.Vector3) => {
      const angle = (column / segments) * Math.PI * 2;
      const z = stations[THREE.MathUtils.clamp(row, 0, stations.length - 1)];
      radius(z, angle, size);
      return target.set(Math.cos(angle) * size.x, Math.sin(angle) * size.y, z);
    };
    const point = new THREE.Vector3();
    const before = new THREE.Vector3();
    const along = new THREE.Vector3();
    const around = new THREE.Vector3();
    for (let row = 0; row < stations.length; row++) {
      for (let column = 0; column < columns; column++) {
        pointAt(row, column + 1, around).sub(pointAt(row, column - 1, before));
        pointAt(row + 1, column, along).sub(pointAt(row - 1, column, before));
        around.cross(along).negate();
        // A ring pinched to a point has no sideways extent, so its normal is the tube's axis.
        if (around.lengthSq() < 1e-14) around.set(0, 0, row === 0 ? 1 : -1);
        around.normalize();
        pointAt(row, column, point);
        this.addVertex(point.x, point.y, point.z, around, (column / segments) * 0.34, point.z, color, skin);
      }
    }
    for (let row = 0; row < stations.length - 1; row++) {
      for (let column = 0; column < segments; column++) {
        const a = first + row * columns + column;
        const b = a + columns;
        this.indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return this;
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(this.skinIndices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinWeights, 4));
    geometry.setIndex(this.indices);
    return geometry;
  }

  private addVertex(x: number, y: number, z: number, normal: THREE.Vector3, u: number, v: number, color: Paint, skin: SkinWeights, place?: THREE.Matrix4): void {
    const position = this.position.set(x, y, z);
    if (place) {
      position.applyMatrix4(place);
      normal.transformDirection(place);
    }
    this.positions.push(position.x, position.y, position.z);
    this.normals.push(normal.x, normal.y, normal.z);
    this.uvs.push(u, v);
    if (color instanceof THREE.Color) this.paint.copy(color);
    else color(x, y, z, this.paint);
    this.colors.push(this.paint.r, this.paint.g, this.paint.b);

    const weights = this.boneWeights.fill(0);
    skin(x, y, z, weights);
    let total = 0;
    const firstWeight = this.skinWeights.length;
    for (let slot = 0; slot < MAX_INFLUENCES; slot++) {
      let strongest = 0;
      for (let bone = 1; bone < weights.length; bone++) if (weights[bone] > weights[strongest]) strongest = bone;
      this.skinIndices.push(strongest);
      this.skinWeights.push(weights[strongest]);
      total += weights[strongest];
      weights[strongest] = 0;
    }
    for (let slot = 0; slot < MAX_INFLUENCES; slot++) this.skinWeights[firstWeight + slot] /= total;
  }
}

const BLOCK = 5;

/**
 * Samples a field on a grid, but only near the surface: a block whose centre
 * is further from the surface than its own corners gets that one value.
 */
function sampleSparsely(field: Field, min: Point, cell: number, nx: number, ny: number, nz: number): Float32Array {
  const samples = new Float32Array(nx * ny * nz);
  const half = (BLOCK - 1) / 2;
  const safeDistance = half * Math.sqrt(3) * cell * 1.7;
  for (let bk = 0; bk < nz; bk += BLOCK) {
    for (let bj = 0; bj < ny; bj += BLOCK) {
      for (let bi = 0; bi < nx; bi += BLOCK) {
        const centre = field(min[0] + (bi + half) * cell, min[1] + (bj + half) * cell, min[2] + (bk + half) * cell);
        const skip = Math.abs(centre) > safeDistance;
        for (let k = bk; k < Math.min(bk + BLOCK, nz); k++) {
          for (let j = bj; j < Math.min(bj + BLOCK, ny); j++) {
            for (let i = bi; i < Math.min(bi + BLOCK, nx); i++) {
              samples[i + nx * (j + ny * k)] = skip ? centre : field(min[0] + i * cell, min[1] + j * cell, min[2] + k * cell);
            }
          }
        }
      }
    }
  }
  return samples;
}

function fieldNormal(field: Field, x: number, y: number, z: number, step: number, target: THREE.Vector3): void {
  target.set(
    field(x + step, y, z) - field(x - step, y, z),
    field(x, y + step, z) - field(x, y - step, z),
    field(x, y, z + step) - field(x, y, z - step),
  ).normalize();
}

/** Union with a fillet of roughly `k` metres. */
export function smoothMin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

/** Intersection with a rounded edge of roughly `k` metres. */
export function smoothMax(a: number, b: number, k: number): number {
  return -smoothMin(-a, -b, k);
}

export type Point = readonly [number, number, number];

/** Distance to a capsule whose radius changes from `ra` to `rb`. */
export function taperedCapsule(x: number, y: number, z: number, a: Point, b: Point, ra: number, rb: number): number {
  const abx = b[0] - a[0];
  const aby = b[1] - a[1];
  const abz = b[2] - a[2];
  const t = THREE.MathUtils.clamp(
    ((x - a[0]) * abx + (y - a[1]) * aby + (z - a[2]) * abz) / (abx * abx + aby * aby + abz * abz), 0, 1);
  return Math.hypot(x - a[0] - abx * t, y - a[1] - aby * t, z - a[2] - abz * t) - (ra + (rb - ra) * t);
}

/** Evenly spaced stations from `from` to `to`, both included. */
export function stationsBetween(from: number, to: number, count: number): number[] {
  return Array.from({ length: count }, (_, i) => from + ((to - from) * i) / (count - 1));
}
