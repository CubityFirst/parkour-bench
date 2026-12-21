import { BufferAttribute, BufferGeometry, Color, Matrix4, Vector3 } from 'three';
import { TAU } from '../core/math.ts';

/** Procedural finishes understood by the painted-surface shader. */
export const Finish = {
  plain: 0,
  membrane: 1,
  panel: 2,
  sheet: 3,
  louvre: 4,
  grating: 5,
  paver: 6,
  glassGrid: 7,
} as const;
export type FinishId = (typeof Finish)[keyof typeof Finish];

export interface Paint {
  /** sRGB hex colour. */
  color: number;
  finish?: FinishId;
  /** 0 matte .. 1 polished. */
  gloss?: number;
  /**
   * How far the paint stands out from its surroundings, 0..1. Route objects use
   * 1: they glow faintly as the player gets close and keep their red in haze.
   */
  guide?: number;
}

export interface BoxOptions {
  /** Width of the chamfer that catches light along the edges. */
  bevel?: number;
  /** Height the object stands on, for the soft shade where it meets it. */
  base?: number;
  /** Leave out faces nobody can see. */
  skipBottom?: boolean;
  skipTop?: boolean;
}

/** Height given to surfaces that float free and need no contact shade. */
const FREE = -1000;

const scratchColor = new Color();
const point = new Vector3();
const direction = new Vector3();

type Triple = readonly [number, number, number];

/**
 * Collects simple shapes into one mesh. Everything in the level that shares a
 * material ends up in a handful of these, which keeps the draw call count low
 * no matter how much detail the rooftops carry.
 */
export class GeometryBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  /** finish, height above base, gloss, guide */
  private readonly surfaces: number[] = [];
  private readonly indices: number[] = [];
  private readonly frame = new Matrix4();
  private framed = false;

  get vertexCount(): number {
    return this.positions.length / 3;
  }

  /** Draws with the origin moved to a point and turned around the vertical axis. */
  at(x: number, y: number, z: number, yaw: number, draw: () => void): void {
    const outer = this.frame.clone();
    const wasFramed = this.framed;
    this.frame.multiply(new Matrix4().makeRotationY(yaw).setPosition(x, y, z));
    this.framed = true;
    draw();
    this.frame.copy(outer);
    this.framed = wasFramed;
  }

  private vertex(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    u: number,
    v: number,
    paint: Paint,
    lift: number,
  ): number {
    if (this.framed) {
      point.set(x, y, z).applyMatrix4(this.frame);
      direction.set(nx, ny, nz).transformDirection(this.frame);
      this.positions.push(point.x, point.y, point.z);
      this.normals.push(direction.x, direction.y, direction.z);
    } else {
      this.positions.push(x, y, z);
      this.normals.push(nx, ny, nz);
    }
    this.uvs.push(u, v);
    scratchColor.setHex(paint.color);
    this.colors.push(scratchColor.r, scratchColor.g, scratchColor.b);
    this.surfaces.push(paint.finish ?? 0, lift, paint.gloss ?? 0, paint.guide ?? 0);
    return this.positions.length / 3 - 1;
  }

  /** Adds a flat quad. Corners may wind either way; the normal decides. */
  quad(
    a: Triple,
    b: Triple,
    c: Triple,
    d: Triple,
    normal: Triple,
    paint: Paint,
    base = FREE,
  ): void {
    const [nx, ny, nz] = normal;
    // Texture coordinates are metres on the plane the quad mostly faces.
    const uvOf = (p: Triple): [number, number] => {
      const ax = Math.abs(nx);
      const ay = Math.abs(ny);
      const az = Math.abs(nz);
      if (ay >= ax && ay >= az) return [p[0], p[2]];
      return ax >= az ? [p[2], p[1]] : [p[0], p[1]];
    };
    const ids = [a, b, c, d].map((p) => {
      const [u, v] = uvOf(p);
      return this.vertex(p[0], p[1], p[2], nx, ny, nz, u, v, paint, p[1] - base);
    });
    const ex = b[0] - a[0];
    const ey = b[1] - a[1];
    const ez = b[2] - a[2];
    const fx = c[0] - a[0];
    const fy = c[1] - a[1];
    const fz = c[2] - a[2];
    const facing =
      (ey * fz - ez * fy) * nx + (ez * fx - ex * fz) * ny + (ex * fy - ey * fx) * nz;
    const [i0, i1, i2, i3] = ids as [number, number, number, number];
    // The same corner given twice makes a triangle.
    const triangle = c[0] === d[0] && c[1] === d[1] && c[2] === d[2];
    if (facing >= 0) this.indices.push(i0, i1, i2);
    else this.indices.push(i0, i2, i1);
    if (triangle) return;
    if (facing >= 0) this.indices.push(i0, i2, i3);
    else this.indices.push(i0, i3, i2);
  }

  /** Axis-aligned box between two corners, with optional chamfered edges. */
  box(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    paint: Paint,
    options: BoxOptions = {},
  ): void {
    const base = options.base ?? y0;
    const limit = Math.min(x1 - x0, y1 - y0, z1 - z0) * 0.45;
    const b = Math.min(options.bevel ?? 0, limit);
    const quad = (p: Triple, q: Triple, r: Triple, s: Triple, n: Triple): void =>
      this.quad(p, q, r, s, n, paint, base);

    const X0 = x0 + b;
    const X1 = x1 - b;
    const Y0 = y0 + b;
    const Y1 = y1 - b;
    const Z0 = z0 + b;
    const Z1 = z1 - b;
    quad([x1, Y0, Z0], [x1, Y0, Z1], [x1, Y1, Z1], [x1, Y1, Z0], [1, 0, 0]);
    quad([x0, Y0, Z0], [x0, Y0, Z1], [x0, Y1, Z1], [x0, Y1, Z0], [-1, 0, 0]);
    quad([X0, Y0, z1], [X1, Y0, z1], [X1, Y1, z1], [X0, Y1, z1], [0, 0, 1]);
    quad([X0, Y0, z0], [X1, Y0, z0], [X1, Y1, z0], [X0, Y1, z0], [0, 0, -1]);
    if (!options.skipTop) {
      quad([X0, y1, Z0], [X1, y1, Z0], [X1, y1, Z1], [X0, y1, Z1], [0, 1, 0]);
    }
    if (!options.skipBottom) {
      quad([X0, y0, Z0], [X1, y0, Z0], [X1, y0, Z1], [X0, y0, Z1], [0, -1, 0]);
    }
    if (b <= 0) return;

    const h = Math.SQRT1_2;
    for (const [sx, xo, xi] of [
      [-1, x0, X0],
      [1, x1, X1],
    ] as const) {
      // Vertical edges, then the ones running along Z.
      for (const [sz, zo, zi] of [
        [-1, z0, Z0],
        [1, z1, Z1],
      ] as const) {
        quad([xo, Y0, zi], [xo, Y1, zi], [xi, Y1, zo], [xi, Y0, zo], [sx * h, 0, sz * h]);
      }
      for (const [sy, yo, yi] of [
        [-1, y0, Y0],
        [1, y1, Y1],
      ] as const) {
        quad([xo, yi, Z0], [xo, yi, Z1], [xi, yo, Z1], [xi, yo, Z0], [sx * h, sy * h, 0]);
      }
    }
    for (const [sz, zo, zi] of [
      [-1, z0, Z0],
      [1, z1, Z1],
    ] as const) {
      for (const [sy, yo, yi] of [
        [-1, y0, Y0],
        [1, y1, Y1],
      ] as const) {
        quad([X0, yi, zo], [X1, yi, zo], [X1, yo, zi], [X0, yo, zi], [0, sy * h, sz * h]);
      }
    }
    const k = 1 / Math.sqrt(3);
    for (const [sx, xo, xi] of [
      [-1, x0, X0],
      [1, x1, X1],
    ] as const) {
      for (const [sz, zo, zi] of [
        [-1, z0, Z0],
        [1, z1, Z1],
      ] as const) {
        for (const [sy, yo, yi] of [
          [-1, y0, Y0],
          [1, y1, Y1],
        ] as const) {
          const n: Triple = [sx * k, sy * k, sz * k];
          quad([xo, yi, zi], [xi, yo, zi], [xi, yi, zo], [xi, yi, zo], n);
        }
      }
    }
  }

  /** Wedge that climbs from `low` at the +Z end to `high` at the -Z end. */
  ramp(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    bottom: number,
    low: number,
    high: number,
    paint: Paint,
    sides: Paint = paint,
  ): void {
    const run = z1 - z0;
    const rise = high - low;
    const length = Math.hypot(run, rise);
    const top: Triple = [0, run / length, rise / length];
    this.quad([x0, low, z1], [x1, low, z1], [x1, high, z0], [x0, high, z0], top, paint);
    this.quad([x0, bottom, z0], [x1, bottom, z0], [x1, high, z0], [x0, high, z0], [0, 0, -1], sides, bottom);
    if (low > bottom) {
      this.quad([x0, bottom, z1], [x1, bottom, z1], [x1, low, z1], [x0, low, z1], [0, 0, 1], sides, bottom);
    }
    this.quad([x0, bottom, z1], [x0, low, z1], [x0, high, z0], [x0, bottom, z0], [-1, 0, 0], sides, bottom);
    this.quad([x1, bottom, z1], [x1, low, z1], [x1, high, z0], [x1, bottom, z0], [1, 0, 0], sides, bottom);
  }

  /** Round bar or cone between two points. */
  cylinder(
    from: Triple,
    to: Triple,
    radius: number,
    paint: Paint,
    options: { endRadius?: number; segments?: number; caps?: boolean; base?: number } = {},
  ): void {
    const endRadius = options.endRadius ?? radius;
    const segments = options.segments ?? 12;
    const base = options.base ?? FREE;
    const axis = new Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    const length = axis.length();
    axis.divideScalar(length);
    const side = new Vector3(0, 1, 0);
    if (Math.abs(axis.y) > 0.9) side.set(1, 0, 0);
    side.cross(axis).normalize();
    const up = new Vector3().crossVectors(axis, side);
    const slope = (radius - endRadius) / length;

    const first = this.vertexCount;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * TAU;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      const dx = side.x * cos + up.x * sin;
      const dy = side.y * cos + up.y * sin;
      const dz = side.z * cos + up.z * sin;
      const n = new Vector3(dx + axis.x * slope, dy + axis.y * slope, dz + axis.z * slope).normalize();
      const u = angle * Math.max(radius, endRadius);
      const ay = from[1] + dy * radius;
      const by = to[1] + dy * endRadius;
      this.vertex(from[0] + dx * radius, ay, from[2] + dz * radius, n.x, n.y, n.z, u, 0, paint, ay - base);
      this.vertex(to[0] + dx * endRadius, by, to[2] + dz * endRadius, n.x, n.y, n.z, u, length, paint, by - base);
    }
    for (let i = 0; i < segments; i++) {
      const a = first + i * 2;
      this.indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    if (options.caps === false) return;
    this.cap(from, side, up, radius, segments, [-axis.x, -axis.y, -axis.z], paint, base);
    this.cap(to, side, up, endRadius, segments, [axis.x, axis.y, axis.z], paint, base);
  }

  private cap(
    center: Triple,
    side: Vector3,
    up: Vector3,
    radius: number,
    segments: number,
    normal: Triple,
    paint: Paint,
    base: number,
  ): void {
    if (radius <= 0) return;
    const [nx, ny, nz] = normal;
    const hub = this.vertex(...center, nx, ny, nz, 0, 0, paint, center[1] - base);
    const cross = new Vector3().crossVectors(side, up);
    const outward = cross.x * nx + cross.y * ny + cross.z * nz > 0;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * TAU;
      const cos = Math.cos(angle) * radius;
      const sin = Math.sin(angle) * radius;
      const y = center[1] + side.y * cos + up.y * sin;
      this.vertex(
        center[0] + side.x * cos + up.x * sin,
        y,
        center[2] + side.z * cos + up.z * sin,
        nx,
        ny,
        nz,
        cos,
        sin,
        paint,
        y - base,
      );
      if (i === 0) continue;
      const rim = hub + i;
      if (outward) this.indices.push(hub, rim, rim + 1);
      else this.indices.push(hub, rim + 1, rim);
    }
  }

  /** Pipe through a list of points, with rounded elbows where it turns. */
  pipe(
    points: readonly Triple[],
    radius: number,
    paint: Paint,
    options: { segments?: number; bend?: number; base?: number } = {},
  ): void {
    const segments = options.segments ?? 10;
    const bend = options.bend ?? radius * 2.4;
    const base = options.base ?? FREE;
    const path: Vector3[] = [];
    points.forEach((raw, i) => {
      const at = new Vector3(...raw);
      const before = points[i - 1];
      const after = points[i + 1];
      if (!before || !after) {
        path.push(at);
        return;
      }
      const incoming = new Vector3(...before).sub(at);
      const outgoing = new Vector3(...after).sub(at);
      const reach = Math.min(bend, incoming.length() * 0.49, outgoing.length() * 0.49);
      const start = at.clone().addScaledVector(incoming.normalize(), reach);
      const end = at.clone().addScaledVector(outgoing.normalize(), reach);
      for (let k = 0; k <= 5; k++) {
        const t = k / 5;
        // Quadratic curve through the corner: close enough to a real elbow.
        path.push(
          start
            .clone()
            .multiplyScalar((1 - t) * (1 - t))
            .addScaledVector(at, 2 * t * (1 - t))
            .addScaledVector(end, t * t),
        );
      }
    });

    const tangent = new Vector3();
    const side = new Vector3();
    const up = new Vector3();
    let travelled = 0;
    const first = this.vertexCount;
    path.forEach((p, i) => {
      const next = path[Math.min(i + 1, path.length - 1)] as Vector3;
      const previous = path[Math.max(i - 1, 0)] as Vector3;
      if (i > 0) travelled += p.distanceTo(previous);
      tangent.subVectors(next, previous).normalize();
      if (i === 0) {
        side.set(0, 1, 0);
        if (Math.abs(tangent.y) > 0.9) side.set(1, 0, 0);
      }
      // Carry the previous frame along, so the pipe never twists.
      side.addScaledVector(tangent, -side.dot(tangent)).normalize();
      up.crossVectors(tangent, side);
      for (let k = 0; k <= segments; k++) {
        const angle = (k / segments) * TAU;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const nx = side.x * cos + up.x * sin;
        const ny = side.y * cos + up.y * sin;
        const nz = side.z * cos + up.z * sin;
        const y = p.y + ny * radius;
        this.vertex(p.x + nx * radius, y, p.z + nz * radius, nx, ny, nz, angle * radius, travelled, paint, y - base);
      }
    });
    const ring = segments + 1;
    for (let i = 0; i < path.length - 1; i++) {
      for (let k = 0; k < segments; k++) {
        const a = first + i * ring + k;
        this.indices.push(a, a + 1, a + ring, a + 1, a + ring + 1, a + ring);
      }
    }
  }

  /** Flat polygon (convex, or a fan from its first point) lying in a plane. */
  polygon(points: readonly Triple[], normal: Triple, paint: Paint): void {
    const origin = points[0] as Triple;
    for (let i = 1; i < points.length - 1; i++) {
      const b = points[i] as Triple;
      const c = points[i + 1] as Triple;
      this.quad(origin, b, c, c, normal, paint);
    }
  }

  /**
   * Surface of revolution around a vertical axis, from (radius, height) pairs.
   * List them upwards along the outside; each step gets its own flat shading.
   */
  lathe(
    x: number,
    y: number,
    z: number,
    profile: readonly (readonly [number, number])[],
    paint: Paint,
    segments = 16,
    base = y,
  ): void {
    for (let i = 0; i < profile.length - 1; i++) {
      const [r0, h0] = profile[i] as readonly [number, number];
      const [r1, h1] = profile[i + 1] as readonly [number, number];
      const length = Math.hypot(r1 - r0, h1 - h0);
      const outward = (h1 - h0) / length;
      const up = (r0 - r1) / length;
      const first = this.vertexCount;
      for (let k = 0; k <= segments; k++) {
        const angle = (k / segments) * TAU;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const u = angle * Math.max(r0, r1);
        const [nx, nz] = [cos * outward, sin * outward];
        this.vertex(x + cos * r0, y + h0, z + sin * r0, nx, up, nz, u, h0, paint, y + h0 - base);
        this.vertex(x + cos * r1, y + h1, z + sin * r1, nx, up, nz, u, h1, paint, y + h1 - base);
      }
      for (let k = 0; k < segments; k++) {
        const a = first + k * 2;
        this.indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    const floats = (data: number[], size: number): BufferAttribute =>
      new BufferAttribute(new Float32Array(data), size);
    geometry.setAttribute('position', floats(this.positions, 3));
    geometry.setAttribute('normal', floats(this.normals, 3));
    geometry.setAttribute('uv', floats(this.uvs, 2));
    geometry.setAttribute('color', floats(this.colors, 3));
    geometry.setAttribute('surface', floats(this.surfaces, 4));
    geometry.setIndex(new BufferAttribute(new Uint32Array(this.indices), 1));
    geometry.computeBoundingSphere();
    return geometry;
  }
}
