/**
 * City geometry toolkit: a tiny CPU-side mesh accumulator with flat-shaded primitives.
 *
 * Everything is written straight into plain number arrays and turned into ONE BufferGeometry
 * per bucket (see CityGenerator), so a whole district becomes a single draw call.
 *
 * Winding convention: a quad (a, b, c, d) is front-facing when seen from the side its normal
 * (b - a) x (d - a) points to. The helpers below are arranged so that every primitive faces outwards.
 */
import * as THREE from 'three';

const _c = new THREE.Color();

/** sRGB hex -> linear RGB triple (vertex colours are interpreted as linear by three). */
export function hexLinear(hex: number): [number, number, number] {
  _c.set(hex);
  return [_c.r, _c.g, _c.b];
}

export class GeoBuffer {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];
  /** UVs / vertex shades for the NEXT quad only (reset after each quad). */
  private readonly nextUv = new Float64Array(8);
  private readonly nextShade = new Float64Array([1, 1, 1, 1]);

  get vertexCount(): number {
    return this.pos.length / 3;
  }

  get triangleCount(): number {
    return this.idx.length / 3;
  }

  /** Set the texture coordinates of the next quad (a, b, c, d order). */
  uvs(ua: number, va: number, ub: number, vb: number, uc: number, vc: number, ud: number, vd: number): this {
    const t = this.nextUv;
    t[0] = ua; t[1] = va; t[2] = ub; t[3] = vb; t[4] = uc; t[5] = vc; t[6] = ud; t[7] = vd;
    return this;
  }

  /** Set per-vertex brightness multipliers of the next quad (a, b, c, d order). */
  shades(a: number, b: number, c: number, d: number): this {
    const t = this.nextShade;
    t[0] = a; t[1] = b; t[2] = c; t[3] = d;
    return this;
  }

  private vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number, r: number, g: number, b: number, s: number): void {
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.uv.push(u, v);
    this.col.push(r * s, g * s, b * s);
  }

  private resetNext(): void {
    this.nextUv.fill(0);
    this.nextShade.fill(1);
  }

  /** One quad, two triangles (a,b,c) (a,c,d). Degenerate quads are dropped. */
  quad(
    ax: number, ay: number, az: number, bx: number, by: number, bz: number,
    cx: number, cy: number, cz: number, dx: number, dy: number, dz: number,
    r: number, g: number, b: number,
  ): void {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    let vx = dx - ax, vy = dy - ay, vz = dz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    let l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) {
      // d coincides with a (triangle fan quad) - use c instead
      vx = cx - ax; vy = cy - ay; vz = cz - az;
      nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx;
      l = Math.hypot(nx, ny, nz);
      if (l < 1e-9) {
        this.resetNext();
        return;
      }
    }
    nx /= l; ny /= l; nz /= l;
    const base = this.pos.length / 3;
    const t = this.nextUv, s = this.nextShade;
    this.vert(ax, ay, az, nx, ny, nz, t[0]!, t[1]!, r, g, b, s[0]!);
    this.vert(bx, by, bz, nx, ny, nz, t[2]!, t[3]!, r, g, b, s[1]!);
    this.vert(cx, cy, cz, nx, ny, nz, t[4]!, t[5]!, r, g, b, s[2]!);
    this.vert(dx, dy, dz, nx, ny, nz, t[6]!, t[7]!, r, g, b, s[3]!);
    this.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    this.resetNext();
  }

  /** One triangle, normal = (b - a) x (c - a). */
  tri(
    ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number,
    r: number, g: number, b: number,
  ): void {
    const ux = bx - ax, uy = by - ay, uz = bz - az;
    const vx = cx - ax, vy = cy - ay, vz = cz - az;
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    nx /= l; ny /= l; nz /= l;
    const base = this.pos.length / 3;
    this.vert(ax, ay, az, nx, ny, nz, 0, 0, r, g, b, 1);
    this.vert(bx, by, bz, nx, ny, nz, 0, 0, r, g, b, 1);
    this.vert(cx, cy, cz, nx, ny, nz, 0, 0, r, g, b, 1);
    this.idx.push(base, base + 1, base + 2);
  }

  /** Vertical wall from (ax,az) to (bx,bz); faces to the LEFT of the walking direction when seen from above -x/+z handedness (see perimeter order in box()). */
  wall(ax: number, az: number, bx: number, bz: number, y0: number, ya: number, yb: number, r: number, g: number, b: number): void {
    this.quad(ax, y0, az, bx, y0, bz, bx, yb, bz, ax, ya, az, r, g, b);
  }

  /** Axis aligned box: four sides + top (+ optional bottom). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, r: number, g: number, b: number, bottom = false): void {
    // perimeter order (+Z, +X, -Z, -X) gives outward normals
    this.wall(x0, z1, x1, z1, y0, y1, y1, r, g, b);
    this.wall(x1, z1, x1, z0, y0, y1, y1, r, g, b);
    this.wall(x1, z0, x0, z0, y0, y1, y1, r, g, b);
    this.wall(x0, z0, x0, z1, y0, y1, y1, r, g, b);
    this.quad(x0, y1, z0, x0, y1, z1, x1, y1, z1, x1, y1, z0, r, g, b);
    if (bottom) this.quad(x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1, r, g, b);
  }

  /** Upward facing rectangle. */
  roof(x0: number, z0: number, x1: number, z1: number, y: number, r: number, g: number, b: number): void {
    this.quad(x0, y, z0, x0, y, z1, x1, y, z1, x1, y, z0, r, g, b);
  }

  /**
   * Vertical frustum / cylinder / cone. rt = 0 gives a cone (single apex). The top is capped when
   * capTop is true and rt > 0.
   */
  frustum(cx: number, cz: number, y0: number, y1: number, rb: number, rt: number, segs: number, r: number, g: number, b: number, capTop = true): void {
    const step = (Math.PI * 2) / segs;
    for (let i = 0; i < segs; i++) {
      const a0 = -i * step, a1 = -(i + 1) * step; // decreasing angle = outward facing
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      if (rt > 1e-6) {
        this.quad(
          cx + rb * c0, y0, cz + rb * s0, cx + rb * c1, y0, cz + rb * s1,
          cx + rt * c1, y1, cz + rt * s1, cx + rt * c0, y1, cz + rt * s0, r, g, b,
        );
        if (capTop) this.tri(cx, y1, cz, cx + rt * c0, y1, cz + rt * s0, cx + rt * c1, y1, cz + rt * s1, r, g, b);
      } else {
        this.tri(cx + rb * c0, y0, cz + rb * s0, cx + rb * c1, y0, cz + rb * s1, cx, y1, cz, r, g, b);
      }
    }
  }

  /** Flat upward facing disc. */
  disc(cx: number, cz: number, y: number, rad: number, segs: number, r: number, g: number, b: number): void {
    const step = (Math.PI * 2) / segs;
    for (let i = 0; i < segs; i++) {
      const a0 = -i * step, a1 = -(i + 1) * step;
      this.tri(cx, y, cz, cx + rad * Math.cos(a0), y, cz + rad * Math.sin(a0), cx + rad * Math.cos(a1), y, cz + rad * Math.sin(a1), r, g, b);
    }
  }

  /** Flat upward facing ring. */
  annulus(cx: number, cz: number, y: number, r0: number, r1: number, segs: number, r: number, g: number, b: number): void {
    const step = (Math.PI * 2) / segs;
    for (let i = 0; i < segs; i++) {
      const a0 = -i * step, a1 = -(i + 1) * step;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      this.quad(cx + r0 * c0, y, cz + r0 * s0, cx + r1 * c0, y, cz + r1 * s0, cx + r1 * c1, y, cz + r1 * s1, cx + r0 * c1, y, cz + r0 * s1, r, g, b);
    }
  }

  /**
   * Rectangular parapet frame (outer wall, inner wall, top strips) of height h and thickness t whose
   * outer edge is the given rectangle at height y.
   */
  frame(x0: number, z0: number, x1: number, z1: number, y: number, h: number, t: number, r: number, g: number, b: number): void {
    const yt = y + h;
    // outer faces
    this.wall(x0, z1, x1, z1, y, yt, yt, r, g, b);
    this.wall(x1, z1, x1, z0, y, yt, yt, r, g, b);
    this.wall(x1, z0, x0, z0, y, yt, yt, r, g, b);
    this.wall(x0, z0, x0, z1, y, yt, yt, r, g, b);
    // inner faces (reverse direction => facing inwards)
    const ix0 = x0 + t, ix1 = x1 - t, iz0 = z0 + t, iz1 = z1 - t;
    this.wall(ix1, iz1, ix0, iz1, y, yt, yt, r, g, b);
    this.wall(ix1, iz0, ix1, iz1, y, yt, yt, r, g, b);
    this.wall(ix0, iz0, ix1, iz0, y, yt, yt, r, g, b);
    this.wall(ix0, iz1, ix0, iz0, y, yt, yt, r, g, b);
    // top strips
    this.roof(x0, z1 - t, x1, z1, yt, r, g, b);
    this.roof(x0, z0, x1, z0 + t, yt, r, g, b);
    this.roof(x0, z0 + t, x0 + t, z1 - t, yt, r, g, b);
    this.roof(x1 - t, z0 + t, x1, z1 - t, yt, r, g, b);
  }

  /** Build the final BufferGeometry (bounding volumes included). */
  toGeometry(withUv: boolean, withColor: boolean): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    if (withUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    if (withColor) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const big = this.pos.length / 3 > 65535;
    g.setIndex(big ? new THREE.Uint32BufferAttribute(this.idx, 1) : new THREE.Uint16BufferAttribute(this.idx, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}
