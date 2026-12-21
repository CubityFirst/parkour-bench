import {
  BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, Euler, Float32BufferAttribute,
  Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Shape, ShapeGeometry, Vector3, type Material, type Scene,
} from 'three';
import type { Aabb } from './CollisionWorld.ts';
import type { Decor, LevelData, LevelSolid } from './Level.ts';
import type { Materials } from './Materials.ts';
import { MeshBatch } from './MeshBatch.ts';

const Y_AXIS = new Vector3(0, 1, 0);
const spin = (yaw: number): Quaternion => new Quaternion().setFromAxisAngle(Y_AXIS, yaw);
const grow = (b: Aabb, d: number): Aabb => ({
  minX: b.minX - d, maxX: b.maxX + d, minY: b.minY, maxY: b.maxY, minZ: b.minZ - d, maxZ: b.maxZ + d,
});

/** Turns the level data into meshes. Purely visual; collision lives elsewhere. */
export class LevelView {
  private readonly batch = new MeshBatch();
  private readonly shade: number[] = [];
  private readonly shadeAlpha: number[] = [];
  private readonly flags: Mesh[] = [];
  private readonly m: Materials;
  private readonly scene: Scene;
  private buildingCount = 0;

  constructor(scene: Scene, level: LevelData, m: Materials) {
    this.m = m;
    this.scene = scene;
    for (const s of level.solids) this.solid(s, level);
    for (const d of level.decor) this.decor(d);
    for (const c of level.cables) {
      const mid = c.from.clone().add(c.to).multiplyScalar(0.5);
      const turn = new Quaternion().setFromUnitVectors(Y_AXIS, c.dir);
      this.batch.at(m.guide, new CylinderGeometry(0.045, 0.045, c.length, 8), mid.x, mid.y, mid.z, turn);
    }
    this.batch.build(scene);
    this.buildContactShade();
  }

  update(time: number): void {
    for (const f of this.flags) {
      f.rotation.y = 0.5 + Math.sin(time * 1.3 + f.position.x) * 0.18;
      const p = f.geometry.getAttribute('position') as BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i);
        p.setZ(i, Math.sin(time * 7 - x * 3.4) * 0.16 * x);
      }
      p.needsUpdate = true;
    }
  }

  // ------------------------------------------------------------------- solids

  private solid(s: LevelSolid, level: LevelData): void {
    const { batch, m } = this;
    const w = s.maxX - s.minX, h = s.maxY - s.minY, d = s.maxZ - s.minZ;
    const cx = (s.minX + s.maxX) / 2, cz = (s.minZ + s.maxZ) / 2;
    if (s.look !== 'building' && s.look !== 'runwall' && s.look !== 'bridge' && s.look !== 'board') this.contact(s, level);

    switch (s.look) {
      case 'building': {
        const facade = [m.ribbon, m.grid, m.ribbon, m.glass][this.buildingCount++ % 4];
        batch.box(m.roof, { ...s, minY: s.maxY - 0.7 });
        batch.box(facade, { ...grow(s, -0.3), maxY: s.maxY - 0.7 });
        for (let y = s.maxY - 14.7; y > s.maxY - 45; y -= 14) {
          batch.box(m.trim, { ...grow(s, -0.05), minY: y - 0.3, maxY: y + 0.3 });
        }
        break;
      }
      case 'runwall': {
        batch.box(m.white, { ...s, minY: -4 });
        batch.box(m.ribbon, { ...grow(s, -0.25), maxY: -4 });
        batch.box(m.grey, { ...grow(s, 0.12), minY: s.maxY, maxY: s.maxY + 0.3 });
        break;
      }
      case 'parapet': {
        batch.box(m.trim, { ...s, maxY: s.maxY - 0.1 });
        batch.box(m.grey, { ...grow(s, 0.05), minY: s.maxY - 0.1 });
        break;
      }
      case 'rail': {
        batch.box(m.red, { ...s, minY: s.maxY - 0.08 });
        batch.box(m.grey, { ...s, minY: s.minY + h * 0.45, maxY: s.minY + h * 0.45 + 0.05 });
        for (let x = s.minX + 0.5; x <= s.maxX; x += 2) batch.box(m.grey, { ...s, minX: x - 0.04, maxX: x + 0.04 });
        break;
      }
      case 'duct': case 'redDuct': this.duct(s, s.look === 'redDuct'); break;
      case 'ac': case 'redAc': this.airUnit(s, s.look === 'redAc'); break;
      case 'pipe': case 'redPipe': {
        const mat = s.look === 'redPipe' ? m.guide : m.grey;
        const alongX = w > d;
        const len = Math.max(w, d), r = Math.min(w, d) / 2;
        const turn = new Quaternion().setFromEuler(alongX ? new Euler(0, 0, Math.PI / 2) : new Euler(Math.PI / 2, 0, 0));
        batch.at(mat, new CylinderGeometry(r, r, len, 14), cx, s.maxY - r, cz, turn);
        for (let t = 0.6; t < len; t += (len - 1.2) / Math.max(1, Math.round(len / 3))) {
          const x = alongX ? s.minX + t : cx, z = alongX ? cz : s.minZ + t;
          batch.box(m.dark, { minX: x - 0.16, maxX: x + 0.16, minZ: z - 0.16, maxZ: z + 0.16, minY: s.minY, maxY: s.maxY - r * 1.6 });
          batch.at(m.trim, new CylinderGeometry(r * 1.02, r * 1.02, 0.1, 14), x, s.maxY - r, z, turn);
        }
        break;
      }
      case 'hut': {
        batch.box(m.white, s);
        batch.box(m.trim, { ...grow(s, 0.2), minY: s.maxY, maxY: s.maxY + 0.22 });
        const mast = new CylinderGeometry(0.04, 0.06, 4, 6);
        batch.at(m.grey, mast, s.minX + 0.6, s.maxY + 2.1, s.minZ + 0.6);
        batch.at(m.grey, mast, s.minX + 1.1, s.maxY + 1.4, s.minZ + 0.6);
        break;
      }
      case 'bridge': {
        batch.box(m.roof, s);
        for (const z of [s.minZ + 0.2, s.maxZ - 0.2]) {
          batch.box(m.grey, { ...s, minY: s.minY - 0.35, maxY: s.minY, minZ: z - 0.12, maxZ: z + 0.12 });
        }
        for (let x = s.minX + 1; x < s.maxX; x += 2.5) batch.box(m.grey, { ...s, minX: x, maxX: x + 0.12, minY: s.minY - 0.2, maxY: s.minY });
        break;
      }
      case 'board': break; // drawn by its wedge
      case 'ledge': batch.box(m.guide, { ...s, maxZ: s.maxZ + 0.8 - 0.75, maxY: s.maxY + 0.01 }); break;
      case 'post': batch.box(m.red, s); break;
      case 'tank': {
        const r = Math.min(w, d) / 2;
        batch.at(m.trim, new CylinderGeometry(r, r, h - 0.9, 20), cx, s.maxY - (h - 0.9) / 2 - 0.25, cz);
        batch.at(m.grey, new CylinderGeometry(0.3, r, 0.35, 20), cx, s.maxY - 0.1, cz);
        for (const k of [0.3, 0.6]) batch.at(m.grey, new CylinderGeometry(r + 0.03, r + 0.03, 0.08, 20), cx, s.minY + 0.7 + (h - 1) * k, cz);
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          batch.at(m.dark, new BoxGeometry(0.16, 0.7, 0.16), cx + sx * r * 0.62, s.minY + 0.35, cz + sz * r * 0.62);
        }
        break;
      }
      case 'skylight': {
        batch.box(m.trim, { ...s, maxY: s.maxY - 0.06 });
        const nx = Math.max(1, Math.round(w / 1.3)), nz = Math.max(1, Math.round(d / 1.3));
        for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
          const x = s.minX + ((i + 0.5) * w) / nx, z = s.minZ + ((j + 0.5) * d) / nz;
          batch.at(m.glassPane, new BoxGeometry(w / nx - 0.14, 0.06, d / nz - 0.14), x, s.maxY - 0.03, z);
        }
        break;
      }
    }
  }

  private duct(s: LevelSolid, red: boolean): void {
    const { batch, m } = this;
    const alongX = s.maxX - s.minX > s.maxZ - s.minZ;
    batch.box(red ? m.guide : m.trim, grow(s, -0.04));
    const from = alongX ? s.minX : s.minZ, to = alongX ? s.maxX : s.maxZ;
    const step = (to - from) / Math.round((to - from) / 2.4);
    for (let t = from; t <= to + 0.01; t += step) {
      const lo = Math.max(from, t - 0.06), hi = Math.min(to, t + 0.06);
      batch.box(red ? m.red : m.grey, alongX ? { ...s, minX: lo, maxX: hi } : { ...s, minZ: lo, maxZ: hi });
    }
    // Hangers above rather than legs below: the slide lane stays visibly open.
    for (const t of [from + 0.25, to - 0.25]) {
      const c = alongX ? (s.minZ + s.maxZ) / 2 : (s.minX + s.maxX) / 2;
      const x = alongX ? t : c, z = alongX ? c : t;
      batch.box(m.dark, { minX: x - 0.12, maxX: x + 0.12, minZ: z - 0.12, maxZ: z + 0.12, minY: s.minY - 1.15, maxY: s.minY });
    }
  }

  private airUnit(s: LevelSolid, red: boolean): void {
    const { batch, m } = this;
    const w = s.maxX - s.minX, d = s.maxZ - s.minZ;
    batch.box(red ? m.guide : m.trim, { ...s, minY: s.minY + 0.14, maxY: s.maxY - 0.05 });
    batch.box(m.dark, { ...grow(s, -0.12), maxY: s.minY + 0.14 });
    batch.box(red ? m.red : m.grey, { ...grow(s, -0.06), minY: s.maxY - 0.05 });
    // Louvres on the long sides, fans on top.
    const count = Math.max(1, Math.round(w / 1.5));
    for (let i = 0; i < count; i++) {
      const x = s.minX + ((i + 0.5) * w) / count;
      const lw = (w / count) * 0.72;
      for (let y = s.minY + 0.32; y < s.maxY - 0.2; y += 0.14) {
        batch.box(red ? m.red : m.grey, { minX: x - lw / 2, maxX: x + lw / 2, minY: y, maxY: y + 0.05, minZ: s.minZ - 0.02, maxZ: s.maxZ + 0.02 });
      }
      const r = Math.min(w / count, d) * 0.38;
      batch.at(m.dark, new CylinderGeometry(r, r, 0.05, 18), x, s.maxY, (s.minZ + s.maxZ) / 2);
      batch.at(m.grey, new BoxGeometry(r * 1.9, 0.03, 0.08), x, s.maxY + 0.03, (s.minZ + s.maxZ) / 2, spin(i + 0.6));
      batch.at(m.grey, new BoxGeometry(r * 1.9, 0.03, 0.08), x, s.maxY + 0.03, (s.minZ + s.maxZ) / 2, spin(i + 2.17));
    }
  }

  // -------------------------------------------------------------------- decor

  private decor(d: Decor): void {
    const { batch, m } = this;
    switch (d.kind) {
      case 'strip': batch.box(m.guide, d.box); break;
      case 'wedge': batch.add(m.guide, wedgeGeometry(d.box, d.axis, d.sign)); break;
      case 'arrow': {
        const shape = new Shape();
        shape.moveTo(-1.1, -0.9); shape.lineTo(0, 0.5); shape.lineTo(1.1, -0.9);
        shape.lineTo(1.1, -0.2); shape.lineTo(0, 1.2); shape.lineTo(-1.1, -0.2);
        const g = new ShapeGeometry(shape).rotateX(-Math.PI / 2);
        batch.at(m.guide, g, d.at.x, d.at.y, d.at.z, spin(d.yaw));
        break;
      }
      case 'door': {
        // Local +z faces out of the wall when yaw is 0.
        const out = d.yaw === 0 ? -1 : 1;
        const face = (mat: Material, w: number, h: number, t: number, x: number, y: number, off: number): void =>
          batch.at(mat, new BoxGeometry(w, h, t), d.at.x + x, d.at.y + y, d.at.z + off * out);
        // Doors with yaw 0 sit on a north face, the others on a south face.
        face(m.grey, 1.7, 2.6, 0.1, 0, 1.3, 0.03);
        face(m.red, 1.4, 2.4, 0.1, 0, 1.2, 0.07);
        face(m.dark, 0.08, 0.3, 0.1, 0.5, 1.15, 0.13);
        face(m.trim, 0.5, 0.35, 0.05, 0, 1.9, 0.11);
        break;
      }
      case 'wallPanel': {
        const q = spin(d.yaw);
        const n = new Vector3(0, 0, 1).applyQuaternion(q);
        const along = new Vector3(1, 0, 0).applyQuaternion(q);
        batch.at(m.guide, new BoxGeometry(d.length, 1.5, 0.08), d.at.x, d.at.y, d.at.z, q);
        for (const e of [-1, 1]) {
          const p = d.at.clone().addScaledVector(along, (e * d.length) / 2);
          batch.at(m.red, new BoxGeometry(0.35, 6.5, 0.09), p.x + n.x * 0.01, d.at.y + 0.6, p.z + n.z * 0.01, q);
        }
        break;
      }
      case 'gantry': {
        const { x, y, z } = d.at;
        batch.box(m.red, { minX: x - 2.8, maxX: x + 2.8, minY: y + d.height, maxY: y + d.height + 0.4, minZ: z - 0.25, maxZ: z + 0.25 });
        for (const e of [-1, 1]) {
          batch.box(m.red, { minX: x + e * 2.2 - 0.5, maxX: x + e * 2.2 + 0.5, minY: y, maxY: y + 0.12, minZ: z - 0.6, maxZ: z + 0.6 });
          const brace = new Quaternion().setFromEuler(new Euler(0, 0, e * 0.9));
          batch.at(m.red, new BoxGeometry(0.1, 1.5, 0.1), x + e * 1.65, y + d.height - 0.45, z, brace);
        }
        // Hanger that carries the cable end.
        batch.box(m.dark, { minX: x - 0.12, maxX: x + 0.12, minY: y + d.height - 1.05, maxY: y + d.height, minZ: z - 0.12, maxZ: z + 0.12 });
        break;
      }
      case 'gate': {
        const { x, y, z } = d.at;
        batch.box(m.guide, { minX: x - 5.9, maxX: x + 5.9, minY: y + 6.2, maxY: y + 7.5, minZ: z - 0.45, maxZ: z + 0.45 });
        // Chequered line on the roof.
        for (let i = 0; i < 20; i++) for (let j = 0; j < 2; j++) {
          batch.box((i + j) % 2 ? m.trim : m.guide, {
            minX: x - 5 + i * 0.5, maxX: x - 4.5 + i * 0.5, minY: y, maxY: y + 0.025, minZ: z - 0.5 + j * 0.5, maxZ: z + j * 0.5,
          });
        }
        break;
      }
      case 'mast': this.latticeMast(d.at, d.height); break;
      case 'flag': {
        batch.at(m.grey, new CylinderGeometry(0.05, 0.07, d.height, 8), d.at.x, d.at.y + d.height / 2, d.at.z);
        const cloth = new Mesh(new PlaneGeometry(1.9, 1.1, 8, 1).translate(0.95, 0, 0), new MeshBasicMaterial({ color: 0xe02a16, side: DoubleSide }));
        cloth.position.set(d.at.x, d.at.y + d.height - 0.7, d.at.z);
        this.scene.add(cloth);
        this.flags.push(cloth);
        break;
      }
    }
  }

  private latticeMast(at: Vector3, height: number): void {
    const { batch, m } = this;
    const w = 1.1;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      batch.at(m.red, new BoxGeometry(0.2, height, 0.2), at.x + sx * w, at.y + height / 2, at.z + sz * w);
    }
    for (let y = 1; y < height; y += 2.4) {
      const lean = Math.atan2(w * 2, 2.4) * (Math.round(y / 2.4) % 2 ? 1 : -1);
      for (const s of [-1, 1]) {
        batch.at(m.red, new BoxGeometry(w * 2, 0.12, 0.12), at.x, at.y + y, at.z + s * w);
        batch.at(m.red, new BoxGeometry(0.12, 0.12, w * 2), at.x + s * w, at.y + y, at.z);
        batch.at(m.red, new BoxGeometry(0.09, 3.2, 0.09), at.x, at.y + y + 1.2, at.z + s * w, new Quaternion().setFromEuler(new Euler(0, 0, lean)));
      }
    }
    for (let i = 0; i < 3; i++) batch.at(m.trim, new CylinderGeometry(0.7, 0.7, 0.4, 14), at.x + 1.6, at.y + height - 3 - i * 2, at.z, new Quaternion().setFromEuler(new Euler(0, 0, Math.PI / 2)));
  }

  // ----------------------------------------------------------- contact shading

  /** Soft dark skirt where an object meets the roof: cheap ambient occlusion. */
  private contact(s: LevelSolid, level: LevelData): void {
    const y = s.minY + 0.012;
    const floats = !level.solids.some((r) => (r.look === 'building' || r.look === 'bridge') && Math.abs(r.maxY - s.minY) < 0.01 &&
      r.minX <= s.minX + 0.4 && r.maxX >= s.maxX - 0.4 && r.minZ <= s.minZ + 0.4 && r.maxZ >= s.maxZ - 0.4);
    if (floats) return;
    const roof = level.solids.find((r) => r.look === 'building' && Math.abs(r.maxY - s.minY) < 0.01 && r.minX <= s.minX + 0.4 && r.maxX >= s.maxX - 0.4 && r.minZ <= s.minZ + 0.4 && r.maxZ >= s.maxZ - 0.4);
    if (!roof) return;
    const e = Math.min(0.9, (s.maxY - s.minY) * 0.7);
    const x0 = s.minX, x1 = s.maxX, z0 = s.minZ, z1 = s.maxZ;
    const X0 = Math.max(roof.minX, x0 - e), X1 = Math.min(roof.maxX, x1 + e);
    const Z0 = Math.max(roof.minZ, z0 - e), Z1 = Math.min(roof.maxZ, z1 + e);
    const quad = (inA: [number, number], inB: [number, number], outB: [number, number], outA: [number, number]): void => {
      const tri = (p: [number, number], alpha: number): void => { this.shade.push(p[0], y, p[1]); this.shadeAlpha.push(0, 0.03, 0.09, alpha); };
      const a = 0.42;
      tri(inA, a); tri(inB, a); tri(outB, 0);
      tri(inA, a); tri(outB, 0); tri(outA, 0);
    };
    quad([x0, z0], [x1, z0], [X1, Z0], [X0, Z0]);
    quad([x1, z0], [x1, z1], [X1, Z1], [X1, Z0]);
    quad([x1, z1], [x0, z1], [X0, Z1], [X1, Z1]);
    quad([x0, z1], [x0, z0], [X0, Z0], [X0, Z1]);
  }

  private buildContactShade(): void {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(this.shade, 3));
    g.setAttribute('color', new Float32BufferAttribute(this.shadeAlpha, 4));
    const mat = new MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, side: DoubleSide,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    this.scene.add(new Mesh(g, mat));
  }
}

function wedgeGeometry(b: Aabb, axis: 'x' | 'z', sign: 1 | -1): BufferGeometry {
  // Built pointing along +x with a gentle curve, then turned into place.
  const alongX = axis === 'x';
  const len = alongX ? b.maxX - b.minX : b.maxZ - b.minZ;
  const wid = alongX ? b.maxZ - b.minZ : b.maxX - b.minX;
  const h = b.maxY - b.minY;
  const pos: number[] = [];
  const tri = (...p: number[][]): void => p.forEach((q) => pos.push(...q));
  const n = 8;
  const hw = wid / 2;
  // Sits just above the collision steps it hides.
  const top = (t: number): number => 0.03 + h * Math.min(1, t * 1.02 + 0.14 * Math.sin(Math.PI * t));
  for (let i = 0; i < n; i++) {
    const x0 = (i / n - 0.5) * len, x1 = ((i + 1) / n - 0.5) * len;
    const y0 = top(i / n), y1 = top((i + 1) / n);
    tri([x0, y0, -hw], [x0, y0, hw], [x1, y1, hw]);
    tri([x0, y0, -hw], [x1, y1, hw], [x1, y1, -hw]);
    tri([x0, 0, hw], [x1, 0, hw], [x1, y1, hw]); tri([x0, 0, hw], [x1, y1, hw], [x0, y0, hw]);
    tri([x1, 0, -hw], [x0, 0, -hw], [x0, y0, -hw]); tri([x1, 0, -hw], [x0, y0, -hw], [x1, y1, -hw]);
  }
  const e = len / 2, y1 = top(1);
  tri([e, 0, hw], [e, 0, -hw], [e, y1, -hw]); tri([e, 0, hw], [e, y1, -hw], [e, y1, hw]);
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  g.rotateY(alongX ? (sign > 0 ? 0 : Math.PI) : (sign > 0 ? -Math.PI / 2 : Math.PI / 2));
  g.translate((b.minX + b.maxX) / 2, b.minY, (b.minZ + b.maxZ) / 2);
  g.computeVertexNormals();
  return g;
}
