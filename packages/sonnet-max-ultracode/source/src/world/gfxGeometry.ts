/**
 * Geometry accumulator used by LevelMeshes.ts and Props.ts.
 *
 * A Bucket collects triangles (position / normal / uv / index) into plain arrays and
 * converts them to one BufferGeometry at the end. All faces are generated counter-clockwise
 * seen from outside (three.js front face) with explicit, analytically correct normals, and with
 * UVs in world metres divided by the material tile size, so textures keep their scale and
 * building rows line up across separate boxes.
 *
 * UV conventions (u, v), looking at the face from outside:
 *  top (+Y):    u = x,  v = -z   (north is "up" in the texture)
 *  bottom (-Y): u = x,  v = z
 *  +Z face:     u = x,  v = y
 *  -Z face:     u = -x, v = y
 *  +X face:     u = -z, v = y
 *  -X face:     u = z,  v = y
 */
import * as THREE from 'three';
import { Face } from '../types';

/** Which box face (mirrors the Face bit flags). */
export type BoxFace = 'PX' | 'NX' | 'PY' | 'NY' | 'PZ' | 'NZ';

export const FACE_BIT: Readonly<Record<BoxFace, number>> = {
  PX: Face.PX,
  NX: Face.NX,
  PY: Face.PY,
  NY: Face.NY,
  PZ: Face.PZ,
  NZ: Face.NZ,
};

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _m3 = new THREE.Matrix3();

export class Bucket {
  readonly pos: number[] = [];
  readonly nor: number[] = [];
  readonly uv: number[] = [];
  readonly idx: number[] = [];

  get vertexCount(): number {
    return this.pos.length / 3;
  }

  get triangleCount(): number {
    return this.idx.length / 3;
  }

  /** Push one vertex, returns its index. */
  vert(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number {
    const i = this.pos.length / 3;
    this.pos.push(x, y, z);
    this.nor.push(nx, ny, nz);
    this.uv.push(u, v);
    return i;
  }

  tri(a: number, b: number, c: number): void {
    this.idx.push(a, b, c);
  }

  /** Quad of 4 vertex indices (CCW): triangles (0,1,2) (0,2,3). */
  quadIdx(a: number, b: number, c: number, d: number): void {
    this.idx.push(a, b, c, a, c, d);
  }

  /** One face of an axis aligned box. `tile` = metres per texture repeat. */
  boxFace(
    face: BoxFace,
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    tile: number,
  ): void {
    const s = 1 / tile;
    switch (face) {
      case 'PY': {
        const a = this.vert(x0, y1, z1, 0, 1, 0, x0 * s, -z1 * s);
        const b = this.vert(x1, y1, z1, 0, 1, 0, x1 * s, -z1 * s);
        const c = this.vert(x1, y1, z0, 0, 1, 0, x1 * s, -z0 * s);
        const d = this.vert(x0, y1, z0, 0, 1, 0, x0 * s, -z0 * s);
        this.quadIdx(a, b, c, d);
        break;
      }
      case 'NY': {
        const a = this.vert(x0, y0, z0, 0, -1, 0, x0 * s, z0 * s);
        const b = this.vert(x1, y0, z0, 0, -1, 0, x1 * s, z0 * s);
        const c = this.vert(x1, y0, z1, 0, -1, 0, x1 * s, z1 * s);
        const d = this.vert(x0, y0, z1, 0, -1, 0, x0 * s, z1 * s);
        this.quadIdx(a, b, c, d);
        break;
      }
      case 'PZ': {
        const a = this.vert(x0, y0, z1, 0, 0, 1, x0 * s, y0 * s);
        const b = this.vert(x1, y0, z1, 0, 0, 1, x1 * s, y0 * s);
        const c = this.vert(x1, y1, z1, 0, 0, 1, x1 * s, y1 * s);
        const d = this.vert(x0, y1, z1, 0, 0, 1, x0 * s, y1 * s);
        this.quadIdx(a, b, c, d);
        break;
      }
      case 'NZ': {
        const a = this.vert(x1, y0, z0, 0, 0, -1, -x1 * s, y0 * s);
        const b = this.vert(x0, y0, z0, 0, 0, -1, -x0 * s, y0 * s);
        const c = this.vert(x0, y1, z0, 0, 0, -1, -x0 * s, y1 * s);
        const d = this.vert(x1, y1, z0, 0, 0, -1, -x1 * s, y1 * s);
        this.quadIdx(a, b, c, d);
        break;
      }
      case 'PX': {
        const a = this.vert(x1, y0, z1, 1, 0, 0, -z1 * s, y0 * s);
        const b = this.vert(x1, y0, z0, 1, 0, 0, -z0 * s, y0 * s);
        const c = this.vert(x1, y1, z0, 1, 0, 0, -z0 * s, y1 * s);
        const d = this.vert(x1, y1, z1, 1, 0, 0, -z1 * s, y1 * s);
        this.quadIdx(a, b, c, d);
        break;
      }
      case 'NX': {
        const a = this.vert(x0, y0, z0, -1, 0, 0, z0 * s, y0 * s);
        const b = this.vert(x0, y0, z1, -1, 0, 0, z1 * s, y0 * s);
        const c = this.vert(x0, y1, z1, -1, 0, 0, z1 * s, y1 * s);
        const d = this.vert(x0, y1, z0, -1, 0, 0, z0 * s, y1 * s);
        this.quadIdx(a, b, c, d);
        break;
      }
    }
  }

  /** Whole box into this bucket (all faces not masked by `skip`). */
  box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, tile: number, skip = 0): void {
    const faces: BoxFace[] = ['PX', 'NX', 'PY', 'NY', 'PZ', 'NZ'];
    for (const f of faces) {
      if ((skip & FACE_BIT[f]) === 0) this.boxFace(f, x0, y0, z0, x1, y1, z1, tile);
    }
  }

  /** Box given by centre and full size. */
  boxC(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, tile: number, skip = 0): void {
    this.box(cx - sx / 2, cy - sy / 2, cz - sz / 2, cx + sx / 2, cy + sy / 2, cz + sz / 2, tile, skip);
  }

  /**
   * Planar quad with automatic outward orientation: the normal is flipped so it points away
   * from `centre` (a point inside the solid the quad belongs to). UVs are the planar projection
   * of the corners onto the quad's own axes, in metres / tile.
   */
  quadAuto(
    centre: readonly [number, number, number],
    p0: readonly [number, number, number],
    p1: readonly [number, number, number],
    p2: readonly [number, number, number],
    p3: readonly [number, number, number],
    tile: number,
  ): void {
    let a = p0;
    let b = p1;
    let c = p2;
    let d = p3;
    // geometric normal of (a,b,c)
    const e1x = b[0] - a[0];
    const e1y = b[1] - a[1];
    const e1z = b[2] - a[2];
    const e2x = c[0] - a[0];
    const e2y = c[1] - a[1];
    const e2z = c[2] - a[2];
    let nx = e1y * e2z - e1z * e2y;
    let ny = e1z * e2x - e1x * e2z;
    let nz = e1x * e2y - e1y * e2x;
    const fx = (p0[0] + p1[0] + p2[0] + p3[0]) / 4 - centre[0];
    const fy = (p0[1] + p1[1] + p2[1] + p3[1]) / 4 - centre[1];
    const fz = (p0[2] + p1[2] + p2[2] + p3[2]) / 4 - centre[2];
    if (nx * fx + ny * fy + nz * fz < 0) {
      // flip winding: (a,d,c,b)
      a = p0;
      b = p3;
      c = p2;
      d = p1;
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-12) return; // degenerate
    nx /= nl;
    ny /= nl;
    nz /= nl;
    // tangent frame for UVs: t1 along the first edge, t2 = n x t1
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    let tz = b[2] - a[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    const sx = ny * tz - nz * ty;
    const sy = nz * tx - nx * tz;
    const sz = nx * ty - ny * tx;
    const s = 1 / tile;
    const pts = [a, b, c, d];
    const ids: number[] = [];
    for (const p of pts) {
      ids.push(
        this.vert(
          p[0],
          p[1],
          p[2],
          nx,
          ny,
          nz,
          (p[0] * tx + p[1] * ty + p[2] * tz) * s,
          (p[0] * sx + p[1] * sy + p[2] * sz) * s,
        ),
      );
    }
    this.quadIdx(ids[0]!, ids[1]!, ids[2]!, ids[3]!);
  }

  /** Triangle with automatic outward orientation (see quadAuto). */
  triAuto(
    centre: readonly [number, number, number],
    p0: readonly [number, number, number],
    p1: readonly [number, number, number],
    p2: readonly [number, number, number],
    tile: number,
  ): void {
    let a = p0;
    let b = p1;
    let c = p2;
    let nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]);
    let ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    let nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const fx = (p0[0] + p1[0] + p2[0]) / 3 - centre[0];
    const fy = (p0[1] + p1[1] + p2[1]) / 3 - centre[1];
    const fz = (p0[2] + p1[2] + p2[2]) / 3 - centre[2];
    if (nx * fx + ny * fy + nz * fz < 0) {
      b = p2;
      c = p1;
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const nl = Math.hypot(nx, ny, nz);
    if (nl < 1e-12) return;
    nx /= nl;
    ny /= nl;
    nz /= nl;
    let tx = b[0] - a[0];
    let ty = b[1] - a[1];
    let tz = b[2] - a[2];
    const tl = Math.hypot(tx, ty, tz) || 1;
    tx /= tl;
    ty /= tl;
    tz /= tl;
    const sx = ny * tz - nz * ty;
    const sy = nz * tx - nx * tz;
    const sz = nx * ty - ny * tx;
    const s = 1 / tile;
    const ids: number[] = [];
    for (const p of [a, b, c]) {
      ids.push(
        this.vert(
          p[0],
          p[1],
          p[2],
          nx,
          ny,
          nz,
          (p[0] * tx + p[1] * ty + p[2] * tz) * s,
          (p[0] * sx + p[1] * sy + p[2] * sz) * s,
        ),
      );
    }
    this.tri(ids[0]!, ids[1]!, ids[2]!);
  }

  /**
   * Square-section bar from A to B (any orientation), thickness `t`. Both end caps included.
   * Used for lattice diagonals, braces and arms.
   */
  bar(ax: number, ay: number, az: number, bx: number, by: number, bz: number, t: number, tile: number): void {
    let dx = bx - ax;
    let dy = by - ay;
    let dz = bz - az;
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return;
    dx /= len;
    dy /= len;
    dz /= len;
    // any vector not parallel to the bar
    const rx = Math.abs(dy) < 0.9 ? 0 : 1;
    const ry = Math.abs(dy) < 0.9 ? 1 : 0;
    // u = normalize(d x r), w = d x u
    let ux = dy * 0 - dz * ry;
    let uy = dz * rx - dx * 0;
    let uz = dx * ry - dy * rx;
    const ul = Math.hypot(ux, uy, uz);
    ux = (ux / ul) * (t / 2);
    uy = (uy / ul) * (t / 2);
    uz = (uz / ul) * (t / 2);
    // w = d x u (unit d, u already scaled to half thickness -> same length as u)
    const wx = dy * uz - dz * uy;
    const wy = dz * ux - dx * uz;
    const wz = dx * uy - dy * ux;
    const cx = (ax + bx) / 2;
    const cy = (ay + by) / 2;
    const cz = (az + bz) / 2;
    const c: [number, number, number] = [cx, cy, cz];
    type P = [number, number, number];
    const corner = (ex: number, ey: number, ez: number, su: number, sw: number): P => [
      ex + ux * su + wx * sw,
      ey + uy * su + wy * sw,
      ez + uz * su + wz * sw,
    ];
    const A = (su: number, sw: number): P => corner(ax, ay, az, su, sw);
    const B = (su: number, sw: number): P => corner(bx, by, bz, su, sw);
    this.quadAuto(c, A(-1, -1), B(-1, -1), B(1, -1), A(1, -1), tile);
    this.quadAuto(c, A(-1, 1), B(-1, 1), B(1, 1), A(1, 1), tile);
    this.quadAuto(c, A(-1, -1), B(-1, -1), B(-1, 1), A(-1, 1), tile);
    this.quadAuto(c, A(1, -1), B(1, -1), B(1, 1), A(1, 1), tile);
    this.quadAuto(c, A(-1, -1), A(1, -1), A(1, 1), A(-1, 1), tile);
    this.quadAuto(c, B(-1, -1), B(1, -1), B(1, 1), B(-1, 1), tile);
  }

  /**
   * Frustum / cylinder / cone along `axis`, centred at (cx,cy,cz), full length `len`, radius
   * rBottom at the -axis end and rTop at the +axis end. Smooth side normals. `rTop` or
   * `rBottom` may be 0 (cone). `inward` flips the winding + normals (the inside of a dish).
   */
  frustum(
    axis: 'x' | 'y' | 'z',
    cx: number,
    cy: number,
    cz: number,
    rBottom: number,
    rTop: number,
    len: number,
    seg: number,
    tile: number,
    capBottom = true,
    capTop = true,
    inward = false,
  ): void {
    const h2 = len / 2;
    const s = 1 / tile;
    // slope of the side wall: normal tilt (radius change per length)
    const slope = (rBottom - rTop) / len;
    const nl = Math.hypot(1, slope);
    const nr = 1 / nl;
    const ny = slope / nl;
    const sg = inward ? -1 : 1;
    // local (a = radial x, b = axis, c = radial z) -> world, even permutations keep handedness
    const toW = (a: number, b: number, c: number, out: number[]): void => {
      if (axis === 'y') out.push(cx + a, cy + b, cz + c);
      else if (axis === 'x') out.push(cx + b, cy + c, cz + a);
      else out.push(cx + c, cy + a, cz + b);
    };
    const nW = (a: number, b: number, c: number, out: number[]): void => {
      if (axis === 'y') out.push(a, b, c);
      else if (axis === 'x') out.push(b, c, a);
      else out.push(c, a, b);
    };
    const tmpP: number[] = [];
    const tmpN: number[] = [];
    const push = (a: number, b: number, c: number, na: number, nb: number, nc: number, u: number, v: number): number => {
      tmpP.length = 0;
      tmpN.length = 0;
      toW(a, b, c, tmpP);
      nW(na, nb, nc, tmpN);
      return this.vert(tmpP[0]!, tmpP[1]!, tmpP[2]!, tmpN[0]!, tmpN[1]!, tmpN[2]!, u, v);
    };
    const rMid = (rBottom + rTop) / 2;
    const ring0: number[] = [];
    const ring1: number[] = [];
    if (len > 0) {
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        const co = Math.cos(th);
        const si = Math.sin(th);
        const u = th * rMid * s;
        ring0.push(push(co * rBottom, -h2, si * rBottom, co * nr * sg, ny * sg, si * nr * sg, u, 0));
        ring1.push(push(co * rTop, h2, si * rTop, co * nr * sg, ny * sg, si * nr * sg, u, len * s));
      }
      for (let i = 0; i < seg; i++) {
        if (!inward) {
          // (b_i, t_i, t_i+1) (b_i, t_i+1, b_i+1): outward for increasing theta
          if (rTop > 1e-9) this.tri(ring0[i]!, ring1[i]!, ring1[i + 1]!);
          if (rBottom > 1e-9) this.tri(ring0[i]!, ring1[i + 1]!, ring0[i + 1]!);
        } else {
          if (rTop > 1e-9) this.tri(ring0[i]!, ring1[i + 1]!, ring1[i]!);
          if (rBottom > 1e-9) this.tri(ring0[i]!, ring0[i + 1]!, ring1[i + 1]!);
        }
      }
    }
    if (capTop && rTop > 1e-9) {
      const c = push(0, h2, 0, 0, 1, 0, 0, 0);
      const ids: number[] = [];
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        ids.push(push(Math.cos(th) * rTop, h2, Math.sin(th) * rTop, 0, 1, 0, Math.cos(th) * rTop * s, Math.sin(th) * rTop * s));
      }
      for (let i = 0; i < seg; i++) this.tri(c, ids[i + 1]!, ids[i]!);
    }
    if (capBottom && rBottom > 1e-9) {
      const c = push(0, -h2, 0, 0, -1, 0, 0, 0);
      const ids: number[] = [];
      for (let i = 0; i <= seg; i++) {
        const th = (i / seg) * Math.PI * 2;
        ids.push(push(Math.cos(th) * rBottom, -h2, Math.sin(th) * rBottom, 0, -1, 0, Math.cos(th) * rBottom * s, Math.sin(th) * rBottom * s));
      }
      for (let i = 0; i < seg; i++) this.tri(c, ids[i]!, ids[i + 1]!);
    }
  }

  /** Apply a rigid transform (rotation + translation + uniform scale) to vertices [start, end). */
  transformRange(start: number, m: THREE.Matrix4): void {
    _m3.getNormalMatrix(m);
    for (let i = start; i < this.vertexCount; i++) {
      _v.set(this.pos[i * 3]!, this.pos[i * 3 + 1]!, this.pos[i * 3 + 2]!).applyMatrix4(m);
      this.pos[i * 3] = _v.x;
      this.pos[i * 3 + 1] = _v.y;
      this.pos[i * 3 + 2] = _v.z;
      _n.set(this.nor[i * 3]!, this.nor[i * 3 + 1]!, this.nor[i * 3 + 2]!).applyMatrix3(_m3).normalize();
      this.nor[i * 3] = _n.x;
      this.nor[i * 3 + 1] = _n.y;
      this.nor[i * 3 + 2] = _n.z;
    }
  }

  /** Build the BufferGeometry (bounding box + sphere computed). Returns null when empty. */
  toGeometry(): THREE.BufferGeometry | null {
    if (this.idx.length === 0) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    const big = this.vertexCount > 65535;
    g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(this.idx) : new Uint16Array(this.idx), 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  }
}

/** Number of radial segments for a cylinder of the given radius (metres). */
export function radialSegments(radius: number): number {
  return Math.max(8, Math.min(28, Math.round(8 + radius * 14)));
}
