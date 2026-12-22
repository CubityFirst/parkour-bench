import * as THREE from 'three';

/** Bones that move a ring of vertices, with weights that add up to 1 (at most two bones). */
export type Weights = readonly (readonly [bone: number, weight: number])[];

export interface Ring {
  points: THREE.Vector3[];
  weights: Weights;
}

export interface LoftOptions {
  /** Tint of the quad between ring `row` and `row + 1`, segment `column`. */
  color: (row: number, column: number) => number;
  /** Darkening per ring, 0..1; a cheap stand-in for ambient occlusion in folds and overlaps. */
  shade?: (row: number, column: number) => number;
  /** Close the first / last ring with a flat fan. */
  capStart?: boolean;
  capEnd?: boolean;
}

const du = new THREE.Vector3();
const dv = new THREE.Vector3();
const tint = new THREE.Color();

/**
 * Collects lofted tubes into one skinned geometry. Normals are smooth, colours are flat per quad:
 * that keeps seams, stripes and panels crisp without any texture. UVs are in metres.
 */
export class SkinBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  private readonly skinIndices: number[] = [];
  private readonly skinWeights: number[] = [];
  private readonly indices: number[] = [];

  /** Skins a tube over closed rings. All rings must have the same number of points. */
  loft(rings: readonly Ring[], options: LoftOptions): this {
    const rows = rings.length;
    const columns = rings[0].points.length;
    const normals = gridNormals(rings);
    const uv = gridUvs(rings);
    for (let row = 0; row < rows - 1; row++) {
      for (let column = 0; column < columns; column++) {
        tint.set(options.color(row, column));
        const base = this.positions.length / 3;
        for (const [r, c] of [[row, column], [row + 1, column], [row + 1, column + 1], [row, column + 1]]) {
          const wrapped = c % columns;
          this.vertex(rings[r].points[wrapped], normals[r][wrapped], uv[r][c], rings[r].weights, options.shade?.(r, wrapped) ?? 1);
        }
        this.quad(base, rings[row], rings[row + 1], column, normals[row][column]);
      }
    }
    if (options.capStart) this.cap(rings[0], rings[1], options.color(0, 0), options.shade?.(0, 0) ?? 1);
    if (options.capEnd) this.cap(rings[rows - 1], rings[rows - 2], options.color(rows - 2, 0), options.shade?.(rows - 1, 0) ?? 1);
    return this;
  }

  private vertex(p: THREE.Vector3, n: THREE.Vector3, uv: THREE.Vector2, weights: Weights, shade: number): void {
    this.positions.push(p.x, p.y, p.z);
    this.normals.push(n.x, n.y, n.z);
    this.uvs.push(uv.x, uv.y);
    this.colors.push(tint.r * shade, tint.g * shade, tint.b * shade);
    for (let i = 0; i < 4; i++) {
      this.skinIndices.push(weights[i]?.[0] ?? 0);
      this.skinWeights.push(weights[i]?.[1] ?? 0);
    }
  }

  /** Two triangles, wound so that they face the same way as the normal. */
  private quad(base: number, a: Ring, b: Ring, column: number, normal: THREE.Vector3): void {
    const next = (column + 1) % a.points.length;
    du.subVectors(b.points[next], a.points[column]);
    dv.subVectors(a.points[next], b.points[column]);
    const front = du.cross(dv).dot(normal) >= 0;
    if (front) this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else this.indices.push(base, base + 2, base + 1, base, base + 3, base + 2);
  }

  private cap(ring: Ring, inner: Ring, color: number, shade: number): void {
    const centre = centroid(ring.points);
    const normal = centre.clone().sub(centroid(inner.points)).normalize();
    tint.set(color);
    const base = this.positions.length / 3;
    const uv = new THREE.Vector2();
    this.vertex(centre, normal, uv, ring.weights, shade);
    for (const p of ring.points) this.vertex(p, normal, uv.set(p.x - centre.x, p.z - centre.z), ring.weights, shade);
    const count = ring.points.length;
    du.subVectors(ring.points[0], centre);
    dv.subVectors(ring.points[1], centre);
    const front = du.cross(dv).dot(normal) >= 0;
    for (let i = 0; i < count; i++) {
      const a = base + 1 + i;
      const b = base + 1 + ((i + 1) % count);
      if (front) this.indices.push(base, a, b);
      else this.indices.push(base, b, a);
    }
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(this.skinIndices, 4));
    geometry.setAttribute('skinWeight', new THREE.Float32BufferAttribute(this.skinWeights, 4));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

function centroid(points: readonly THREE.Vector3[]): THREE.Vector3 {
  const sum = new THREE.Vector3();
  for (const p of points) sum.add(p);
  return sum.divideScalar(points.length);
}

/** Smooth normals from the neighbours in the grid, flipped as a whole if they point inwards. */
function gridNormals(rings: readonly Ring[]): THREE.Vector3[][] {
  const columns = rings[0].points.length;
  let outward = 0;
  const normals = rings.map((ring, row) => {
    const centre = centroid(ring.points);
    const before = rings[Math.max(0, row - 1)].points;
    const after = rings[Math.min(rings.length - 1, row + 1)].points;
    return ring.points.map((p, column) => {
      du.subVectors(ring.points[(column + 1) % columns], ring.points[(column + columns - 1) % columns]);
      dv.subVectors(after[column], before[column]);
      const normal = new THREE.Vector3().crossVectors(du, dv).normalize();
      outward += normal.dot(dv.subVectors(p, centre));
      return normal;
    });
  });
  if (outward < 0) normals.forEach((ring) => ring.forEach((n) => n.negate()));
  return normals;
}

/**
 * Metres around and along the tube. The widest ring sets the scale around it, so knitted ribs run
 * straight down a limb and draw together where it gets thinner. One extra column closes the seam.
 */
function gridUvs(rings: readonly Ring[]): THREE.Vector2[][] {
  const columns = rings[0].points.length;
  const lengths = rings.map(({ points }) => {
    let length = 0;
    return Array.from({ length: columns + 1 }, (_, i) => (i === 0 ? 0 : (length += points[i % columns].distanceTo(points[i - 1]))));
  });
  const widest = lengths.reduce((a, b) => (b[columns] > a[columns] ? b : a));
  let along = 0;
  return rings.map((ring, row) => {
    if (row > 0) along += ring.points[0].distanceTo(rings[row - 1].points[0]);
    return widest.map((around) => new THREE.Vector2(around, along));
  });
}

export interface OvalSpec {
  x: number;
  y: number;
  z: number;
  /** Half extents; `rzBack` only if the back is shaped differently from the front (-Z). */
  rx: number;
  rz: number;
  rzBack?: number;
  /** 2 = ellipse, higher = squarer. */
  power?: number;
}

/**
 * Horizontal oval ring. Points start at the front (-Z) and run towards +X. `angles` places them;
 * by default they are spread evenly.
 */
export function oval(spec: OvalSpec, angles: readonly number[]): THREE.Vector3[] {
  const exponent = 2 / (spec.power ?? 2);
  return angles.map((angle) => {
    const s = Math.sin(angle);
    const c = Math.cos(angle);
    const depth = c >= 0 ? spec.rz : (spec.rzBack ?? spec.rz);
    return new THREE.Vector3(
      spec.x + Math.sign(s) * Math.abs(s) ** exponent * spec.rx,
      spec.y,
      spec.z - Math.sign(c) * Math.abs(c) ** exponent * depth,
    );
  });
}

export function evenAngles(count: number): number[] {
  return Array.from({ length: count }, (_, i) => (i / count) * Math.PI * 2);
}
