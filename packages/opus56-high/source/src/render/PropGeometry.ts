import * as THREE from 'three';
import type { Finish, Part } from '../world/CourseBuilder';
import { FINISHES } from './Materials';

type P3 = [number, number, number];

/** Collects many small convex shapes into one flat-shaded geometry (one draw call). */
export class PropGeometry {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly surfaces: number[] = [];

  /** Chamfers are worth their triangles only on props seen up close. */
  constructor(private readonly chamfered: boolean) {}

  add(part: Part): void {
    if (part.shape === 'box') this.box(part.finish, [part.minX, part.minY, part.minZ], [part.maxX, part.maxY, part.maxZ]);
    else if (part.shape === 'ramp') this.ramp(part);
    else if (part.shape === 'tube') this.tube(part.finish, part.from, part.to, part.radius);
    else this.fan(part.x, part.y, part.z, part.radius);
  }

  build(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geometry.setAttribute('surface', new THREE.Float32BufferAttribute(this.surfaces, 2));
    return geometry;
  }

  /** Box with chamfered edges where it is large enough for them to catch the light. */
  box(finish: Finish, min: P3, max: P3): void {
    const c: P3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    const h: P3 = [(max[0] - min[0]) / 2, (max[1] - min[1]) / 2, (max[2] - min[2]) / 2];
    const thin = Math.min(...h);
    const bevel = this.chamfered && thin > 0.12 ? Math.min(0.045, thin * 0.25) : 0;
    const point = (sx: number, sy: number, sz: number, axis: number): P3 => {
      const s = [sx, sy, sz];
      return [0, 1, 2].map((i) => c[i] + s[i] * (h[i] - (i === axis ? 0 : bevel))) as P3;
    };
    const signs = [-1, 1];
    for (let axis = 0; axis < 3; axis++) {
      const u = (axis + 1) % 3;
      const v = (axis + 2) % 3;
      const at = (sa: number, su: number, sv: number, on: number) => {
        const s = [0, 0, 0];
        s[axis] = sa;
        s[u] = su;
        s[v] = sv;
        return point(s[0], s[1], s[2], on);
      };
      for (const s of signs) this.face(finish, c, [at(s, -1, -1, axis), at(s, 1, -1, axis), at(s, 1, 1, axis), at(s, -1, 1, axis)]);
      if (bevel === 0) continue;
      for (const su of signs) {
        for (const sv of signs) this.face(finish, c, [at(-1, su, sv, u), at(1, su, sv, u), at(1, su, sv, v), at(-1, su, sv, v)]);
      }
    }
    if (bevel === 0) return;
    for (const x of signs) for (const y of signs) for (const z of signs) this.face(finish, c, [point(x, y, z, 0), point(x, y, z, 1), point(x, y, z, 2)]);
  }

  private ramp(r: Extract<Part, { shape: 'ramp' }>): void {
    const lift = (x: number, z: number) => {
      const t = r.axis === 'x' ? (x - r.minX) / (r.maxX - r.minX) : (z - r.minZ) / (r.maxZ - r.minZ);
      return r.atMin + (r.atMax - r.atMin) * t;
    };
    const top = (x: number, z: number): P3 => [x, lift(x, z), z];
    const low = (x: number, z: number): P3 => [x, r.minY, z];
    const c: P3 = [(r.minX + r.maxX) / 2, r.minY + (r.maxY - r.minY) * 0.25, (r.minZ + r.maxZ) / 2];
    const corners: [number, number][] = [
      [r.minX, r.minZ],
      [r.maxX, r.minZ],
      [r.maxX, r.maxZ],
      [r.minX, r.maxZ],
    ];
    this.face(r.finish, c, corners.map(([x, z]) => top(x, z)));
    corners.forEach(([x, z], i) => {
      const [x2, z2] = corners[(i + 1) % 4];
      this.face('redDeep', c, [top(x, z), top(x2, z2), low(x2, z2), low(x, z)]);
    });
  }

  tube(finish: Finish, from: P3, to: P3, radius: number, sides = radius > 0.5 ? 20 : radius > 0.1 ? 10 : 6): void {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    const axis = b.clone().sub(a).normalize();
    const u = new THREE.Vector3(Math.abs(axis.y) > 0.9 ? 1 : 0, Math.abs(axis.y) > 0.9 ? 0 : 1, 0).cross(axis).normalize();
    const v = axis.clone().cross(u);
    const ring = Array.from({ length: sides }, (_, i) => {
      const t = (i / sides) * Math.PI * 2;
      return u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
    });
    const on = (o: THREE.Vector3, n: THREE.Vector3): P3 => [o.x + n.x * radius, o.y + n.y * radius, o.z + n.z * radius];
    for (let i = 0; i < sides; i++) {
      const n0 = ring[i];
      const n1 = ring[(i + 1) % sides];
      const quad = [on(a, n0), on(a, n1), on(b, n1), on(b, n0)];
      for (const [k, n] of [[0, n0], [1, n1], [2, n1], [0, n0], [2, n1], [3, n0]] as [number, THREE.Vector3][]) {
        this.vertex(finish, quad[k], [n.x, n.y, n.z]);
      }
    }
    if (radius < 0.05) return;
    const mid = a.clone().add(b).multiplyScalar(0.5);
    for (const end of [a, b]) this.face(finish, [mid.x, mid.y, mid.z], ring.map((n) => on(end, n)));
  }

  private fan(x: number, y: number, z: number, radius: number): void {
    this.tube('steel', [x, y, z], [x, y + 0.09, z], radius * 1.12, 18);
    this.tube('dark', [x, y + 0.08, z], [x, y + 0.1, z], radius, 18);
    for (let i = 0; i < 5; i++) {
      const t = (i / 5) * Math.PI * 2 + x;
      this.tube('steel', [x, y + 0.115, z], [x + Math.cos(t) * radius * 0.95, y + 0.115, z + Math.sin(t) * radius * 0.95], 0.022, 4);
    }
    this.tube('steel', [x, y + 0.08, z], [x, y + 0.15, z], radius * 0.22, 8);
  }

  /** Convex polygon, wound so that it faces away from `inside`. */
  private face(finish: Finish, inside: P3, points: P3[]): void {
    const [a, b, c] = points;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n: P3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const length = Math.hypot(...n);
    if (length < 1e-9) return;
    const outward = n[0] * (a[0] - inside[0]) + n[1] * (a[1] - inside[1]) + n[2] * (a[2] - inside[2]) >= 0;
    const sign = (outward ? 1 : -1) / length;
    n = [n[0] * sign, n[1] * sign, n[2] * sign];
    for (let i = 1; i < points.length - 1; i++) {
      const tri = outward ? [points[0], points[i], points[i + 1]] : [points[0], points[i + 1], points[i]];
      for (const p of tri) this.vertex(finish, p, n);
    }
  }

  private vertex(finish: Finish, p: P3, n: P3): void {
    const look = FINISHES[finish];
    this.positions.push(p[0], p[1], p[2]);
    this.normals.push(n[0], n[1], n[2]);
    this.colors.push(...look.color);
    this.surfaces.push(look.roughness, look.metalness);
  }
}
