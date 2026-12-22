import * as THREE from 'three';
import { TAU } from '../../util/math';

/**
 * Low-poly building blocks for the rooftop props. All UVs are in metres, like everywhere else.
 * Bevels are single quads whose vertices keep the normals of the adjoining faces: the shading rolls
 * around the edge and catches the sun like a rounded edge, at the cost of a chamfer.
 */

/**
 * Light that still reaches a corner comes from the blue sky, so contact shading takes away more red
 * than blue. Strength 0 leaves a colour untouched.
 */
export function cornerShade(strength: number): [number, number, number] {
  return [1 - strength, 1 - strength * 0.9, 1 - strength * 0.72];
}

/** Collects raw vertices; everything in this file ends up as an indexed BufferGeometry. */
class Surface {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly shades: number[] = [];
  private readonly indices: number[] = [];

  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, shade: number | readonly number[] = 1): number {
    this.positions.push(x, y, z);
    this.normals.push(nx, ny, nz);
    this.uvs.push(u, v);
    if (typeof shade === 'number') this.shades.push(shade, shade, shade);
    else this.shades.push(shade[0], shade[1], shade[2]);
    return this.positions.length / 3 - 1;
  }

  triangle(a: number, b: number, c: number): void {
    this.indices.push(a, b, c);
  }

  /** Counter-clockwise seen from outside. */
  quad(a: number, b: number, c: number, d: number): void {
    this.indices.push(a, b, c, a, c, d);
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.shades, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }
}

/** Side faces in counter-clockwise order (seen from above), each with its normal and its "right". */
const SIDES = [
  { nx: 0, nz: 1, ux: 1, uz: 0 },
  { nx: 1, nz: 0, ux: 0, uz: -1 },
  { nx: 0, nz: -1, ux: -1, uz: 0 },
  { nx: -1, nz: 0, ux: 0, uz: 1 },
];

/**
 * Box centred on the origin with bevelled edges. `rowY` adds one horizontal edge loop at that height,
 * so contact shading can end there instead of fading over the full height.
 */
export function bevelBox(w: number, h: number, d: number, bevel: number, rowY?: number): THREE.BufferGeometry {
  const s = new Surface();
  const b = Math.min(bevel, w * 0.45, h * 0.45, d * 0.45);
  const [hw, hh, hd] = [w / 2, h / 2, d / 2];
  const rows = [-hh + b, hh - b];
  if (rowY !== undefined && rowY > rows[0] + 0.02 && rowY < rows[1] - 0.02) rows.splice(1, 0, rowY);

  const side: number[][][] = SIDES.map(({ nx, nz, ux, uz }) => {
    const half = (ux !== 0 ? hw : hd) - b;
    return [-half, half].map((t) =>
      rows.map((y) => s.vertex(nx * hw + ux * t, y, nz * hd + uz * t, nx, 0, nz, t + half + b, y + hh)),
    );
  });
  const cap = (y: number): number[] =>
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([sx, sz]) => {
      const x = sx * (hw - b);
      const z = sz * (hd - b);
      return s.vertex(x, y, z, 0, Math.sign(y), 0, x + hw, hd - z);
    });
  const top = cap(hh);
  const bottom = cap(-hh);
  s.quad(top[0], top[1], top[2], top[3]);
  s.quad(bottom[0], bottom[3], bottom[2], bottom[1]);

  const last = rows.length - 1;
  for (let i = 0; i < 4; i++) {
    const [left, right] = side[i];
    const next = side[(i + 1) % 4][0];
    const j = (i + 1) % 4;
    for (let r = 0; r < last; r++) {
      s.quad(left[r], right[r], right[r + 1], left[r + 1]);
      if (b > 0) s.quad(right[r], next[r], next[r + 1], right[r + 1]);
    }
    if (b > 0) {
      s.quad(left[last], right[last], top[j], top[i]);
      s.quad(bottom[i], bottom[j], right[0], left[0]);
      s.triangle(right[last], next[last], top[j]);
      s.triangle(bottom[j], next[0], right[0]);
    }
  }
  return s.build();
}

export interface LatheOptions {
  segments?: number;
  /** Part of the full turn, centred on local +Z. Default: all the way round. */
  arc?: number;
  /** Neighbouring profile sections flatter than this angle (degrees) are shaded as one curve. */
  crease?: number;
}

/**
 * Solid of revolution around +Y. The profile is a list of [radius, height], walked so that the
 * outside is on the right-hand side: bottom to top for a normal solid.
 */
export function lathe(profile: readonly (readonly [number, number])[], options: LatheOptions = {}): THREE.BufferGeometry {
  const { segments = 20, arc = TAU, crease = 35 } = options;
  const s = new Surface();
  const flat = profile.slice(1).map(([r1, y1], i) => {
    const [r0, y0] = profile[i];
    const length = Math.hypot(r1 - r0, y1 - y0) || 1;
    return { r: (y1 - y0) / length, y: (r0 - r1) / length, length };
  });
  const smoothCos = Math.cos((crease * Math.PI) / 180);
  /** Normal of section i at the joint with its neighbour j. */
  const joint = (i: number, j: number): { r: number; y: number } => {
    const [a, b] = [flat[i], flat[j]];
    if (!b || a.r * b.r + a.y * b.y < smoothCos) return a;
    const length = Math.hypot(a.r + b.r, a.y + b.y);
    return { r: (a.r + b.r) / length, y: (a.y + b.y) / length };
  };
  let v = 0;
  for (let i = 0; i < flat.length; i++) {
    const ends = [
      { r: profile[i][0], y: profile[i][1], n: joint(i, i - 1), v },
      { r: profile[i + 1][0], y: profile[i + 1][1], n: joint(i, i + 1), v: (v += flat[i].length) },
    ];
    const radius = Math.max(ends[0].r, ends[1].r);
    const [low, high] = ends.map((e) =>
      Array.from({ length: segments + 1 }, (_, k) => {
        const angle = (k / segments - 0.5) * arc;
        const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
        return s.vertex(e.r * sin, e.y, e.r * cos, e.n.r * sin, e.n.y, e.n.r * cos, angle * radius, e.v);
      }),
    );
    for (let k = 0; k < segments; k++) {
      if (ends[0].r > 1e-5) s.triangle(low[k], low[k + 1], ends[1].r > 1e-5 ? high[k + 1] : high[k]);
      if (ends[1].r > 1e-5) s.triangle(low[k], high[k + 1], high[k]);
    }
  }
  return s.build();
}

/** Cylinder standing on the origin along +Y. Anything thicker than a finger gets a small chamfer at both ends. */
export function rod(radius: number, length: number, segments = 10): THREE.BufferGeometry {
  if (radius < 0.02) return lathe([[0, 0], [radius, 0], [radius, length], [0, length]], { segments });
  const c = Math.min(0.012, radius * 0.3);
  return lathe([[0, 0], [radius - c, 0], [radius, c], [radius, length - c], [radius - c, length], [0, length]], { segments });
}

/** Raised band around something round: like ring(), without the faces that touch the core. */
export function band(core: number, outer: number, height: number, segments = 28, chamfer = 0.008): THREE.BufferGeometry {
  const c = Math.min(chamfer, height * 0.4, (outer - core) * 0.4);
  return lathe([[core, 0], [outer, 0], [outer, height - c], [outer - c, height], [core, height]], { segments });
}

/** Hexagon bolt head sitting on the origin along +Y. */
export function boltHead(radius: number): THREE.BufferGeometry {
  if (radius < 0.02) return lathe([[radius, 0], [radius, radius * 0.9], [0, radius * 0.9]], { segments: 6 });
  const c = radius * 0.25;
  return lathe([[radius, 0], [radius, radius * 0.9 - c], [radius - c, radius * 0.9], [0, radius * 0.9]], { segments: 6 });
}

/** Flat ring (or disc with inner = 0) of some thickness, standing on the origin along +Y. */
export function ring(inner: number, outer: number, height: number, segments = 28, chamfer = 0.008): THREE.BufferGeometry {
  const c = Math.min(chamfer, height * 0.4, (outer - inner) * 0.4);
  return lathe(
    [
      [inner, height],
      [inner, 0],
      [outer - c, 0],
      [outer, c],
      [outer, height - c],
      [outer - c, height],
      [inner, height],
    ],
    { segments },
  );
}

/**
 * Sheet-metal panel facing +Z, centred on the origin, creased from corner to corner like real
 * ventilation ducts: four facets that each catch the light a little differently.
 */
export function creasedPanel(w: number, h: number, rise: number): THREE.BufferGeometry {
  const s = new Surface();
  const corners = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  corners.forEach(([ax, ay], i) => {
    const [bx, by] = corners[(i + 1) % 4];
    const normal = new THREE.Vector3(bx - ax, by - ay, 0).cross(new THREE.Vector3(-ax, -ay, rise)).normalize();
    const [a, b, c] = [[ax, ay, 0], [bx, by, 0], [0, 0, rise]].map(([x, y, z]) =>
      s.vertex(x, y, z, normal.x, normal.y, normal.z, x + w / 2, y + h / 2),
    );
    s.triangle(a, b, c);
  });
  return s.build();
}

/** Field of pressed louvres facing +Z, centred on the origin: sloped slats with a dark slot below each. */
export function louvreField(w: number, h: number, depth: number, slats: number): THREE.BufferGeometry {
  const s = new Surface();
  const pitch = h / slats;
  const x = w / 2;
  const length = Math.hypot(pitch, depth);
  const [ny, nz] = [depth / length, pitch / length];
  // True normal of the slot: with a plain "down" the grazing sky reflection would turn it grey.
  const drop = pitch * 0.22;
  const slot = Math.hypot(depth, drop);
  const [sy, sz] = [-depth / slot, drop / slot];
  for (let i = 0; i < slats; i++) {
    const y = -h / 2 + i * pitch;
    const lip = y + drop;
    s.quad(
      s.vertex(-x, lip, depth, 0, ny, nz, 0, lip),
      s.vertex(x, lip, depth, 0, ny, nz, w, lip),
      s.vertex(x, y + pitch, 0, 0, ny, nz, w, y + pitch, 0.8),
      s.vertex(-x, y + pitch, 0, 0, ny, nz, 0, y + pitch, 0.8),
    );
    s.quad(
      s.vertex(-x, y, 0, 0, sy, sz, 0, y, 0.3),
      s.vertex(x, y, 0, 0, sy, sz, w, y, 0.3),
      s.vertex(x, lip, depth, 0, sy, sz, w, lip, 0.5),
      s.vertex(-x, lip, depth, 0, sy, sz, 0, lip, 0.5),
    );
    for (const side of [-1, 1]) {
      const a = s.vertex(side * x, y, 0, side, 0, 0, 0, y, 0.4);
      const b = s.vertex(side * x, lip, depth, side, 0, 0, depth, lip, 0.8);
      const c = s.vertex(side * x, y + pitch, 0, side, 0, 0, 0, y + pitch, 0.8);
      if (side > 0) s.triangle(b, a, c);
      else s.triangle(a, b, c);
    }
  }
  return s.build();
}

/** Flat stroke of constant width along a poly-line in the XY plane, with mitred corners. */
export function stroke(points: readonly (readonly [number, number])[], width: number, closed = false): THREE.BufferGeometry {
  const s = new Surface();
  const n = points.length;
  const direction = (i: number): [number, number] => {
    const [ax, ay] = points[(i + n) % n];
    const [bx, by] = points[(i + 1 + n) % n];
    const length = Math.hypot(bx - ax, by - ay) || 1;
    return [(bx - ax) / length, (by - ay) / length];
  };
  const pairs = points.map(([x, y], i) => {
    const before = closed || i > 0 ? direction(i - 1) : direction(i);
    const after = closed || i < n - 1 ? direction(i) : before;
    const [mx, my] = [-(before[1] + after[1]), before[0] + after[0]];
    const length = Math.hypot(mx, my) || 1;
    // Length of the mitre, limited so that sharp corners do not grow spikes.
    const reach = width / 2 / Math.max(0.35, (-before[1] * mx + before[0] * my) / length);
    const [ox, oy] = [(mx / length) * reach, (my / length) * reach];
    return [s.vertex(x + ox, y + oy, 0, 0, 0, 1, x + ox, y + oy), s.vertex(x - ox, y - oy, 0, 0, 0, 1, x - ox, y - oy)];
  });
  const count = closed ? n : n - 1;
  for (let i = 0; i < count; i++) {
    const [aLeft, aRight] = pairs[i];
    const [bLeft, bRight] = pairs[(i + 1) % n];
    s.quad(aLeft, aRight, bRight, bLeft);
  }
  return s.build();
}

/** Points on an arc, angles in degrees, counter-clockwise from +X. */
export function arcPoints(cx: number, cy: number, rx: number, ry: number, from: number, to: number, steps = 16): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + Math.cos(angle) * rx, cy + Math.sin(angle) * ry];
  });
}

export function polygon(points: readonly (readonly [number, number])[]): THREE.Shape {
  return new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
}

export function rectangle(x0: number, y0: number, x1: number, y1: number): THREE.Shape {
  return polygon([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
}

/** Chevron pointing along +Y, tip at the origin. `weight` is its thickness measured along Y. */
export function chevron(width: number, rise: number, weight: number): THREE.Shape {
  const x = width / 2;
  return polygon([[0, 0], [-x, -rise], [-x, -rise - weight], [0, -weight], [x, -rise - weight], [x, -rise]]);
}

/** Soft dark skirt around a rectangular footprint, lying in the XZ plane. Colours multiply the floor. */
export function contactSkirt(w: number, d: number, spread: number, strength: number, filled: boolean): THREE.BufferGeometry {
  const s = new Surface();
  const cornerSteps = 4;
  const rings = [[0, 1], [0.3, 0.52], [0.62, 0.2], [1, 0]].map(([reach, amount]) => {
    const loop: number[] = [];
    for (let corner = 0; corner < 4; corner++) {
      const cx = (corner === 0 || corner === 3 ? 1 : -1) * (w / 2);
      const cz = (corner < 2 ? 1 : -1) * (d / 2);
      for (let k = 0; k <= cornerSteps; k++) {
        const angle = ((corner + k / cornerSteps) * Math.PI) / 2;
        const r = reach * spread;
        const [x, z] = [cx + Math.cos(angle) * r, cz + Math.sin(angle) * r];
        loop.push(s.vertex(x, 0, z, 0, 1, 0, x, z, cornerShade(strength * amount)));
      }
    }
    return loop;
  });
  const n = rings[0].length;
  for (let r = 0; r + 1 < rings.length; r++) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      s.quad(rings[r][i], rings[r][j], rings[r + 1][j], rings[r + 1][i]);
    }
  }
  if (filled) for (let i = 1; i + 1 < n; i++) s.triangle(rings[0][0], rings[0][i + 1], rings[0][i]);
  return s.build();
}
