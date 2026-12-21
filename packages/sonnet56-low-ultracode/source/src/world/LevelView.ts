/**
 * Draws the course. Static pieces are baked into one mesh per material, so the whole
 * level costs a handful of draw calls. Solids are drawn at their collision size; anything
 * extra is a few centimetres proud of a surface or well off the running line.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Vec3 } from '../core/math.ts';
import type { Solid } from './CollisionWorld.ts';
import { STREET_Y, type LevelData, type Marker } from './Level.ts';
import { canvasTexture, createMaterials, type Materials } from './materials.ts';

type Bucket = Exclude<keyof Materials, 'dispose' | 'facade'>;
type P3 = [number, number, number];

const UP = new THREE.Vector3(0, 1, 0);
const PUFFS_PER_VENT = 7;
const BRANDS: [string, string, string][] = [
  ['HALCYON', 'fly above the noise', '#1b6fd1'],
  ['KOVA COLA', 'cold since sunrise', '#e8720c'],
  ['Lumen & Vale', 'skyline residences', '#0e8f9e'],
];

function quad(a: P3, b: P3, c: P3, d: P3, n: P3): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const e1 = new THREE.Vector3(...b).sub(new THREE.Vector3(...a));
  const e2 = new THREE.Vector3(...c).sub(new THREE.Vector3(...a));
  const ccw = e1.cross(e2).dot(new THREE.Vector3(...n)) > 0;
  g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute([...n, ...n, ...n, ...n], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex(ccw ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
  return g;
}

export class LevelView {
  private readonly scene: THREE.Scene;
  private readonly level: LevelData;
  private readonly root = new THREE.Group();
  private readonly mats = createMaterials();
  private readonly buckets = new Map<Bucket, THREE.BufferGeometry[]>();
  private readonly facades: THREE.BufferGeometry[] = [];
  private readonly owned: { dispose(): void }[] = [];
  private readonly flagTime = { value: 0 };
  private readonly fans: { x: number; y: number; z: number; r: number }[] = [];
  private fanMesh: THREE.InstancedMesh | null = null;
  private readonly vents: Vec3[] = [];
  private steam: THREE.Points | null = null;
  private readonly gates: { id: number; material: THREE.MeshStandardMaterial }[] = [];
  private beam: THREE.MeshBasicMaterial | null = null;
  private readonly dummy = new THREE.Object3D();

  constructor(scene: THREE.Scene, level: LevelData) {
    this.scene = scene;
    this.level = level;
    for (const s of level.solids) this.solid(s);
    for (const m of level.markers) this.marker(m);
    this.ziplines();
    this.finish();
    this.dressing();
    this.bake();
    this.railings();
    this.checkpointGates();
    this.animated();
    scene.add(this.root);
  }

  update(time: number, currentCheckpointId: number): void {
    this.flagTime.value = time;
    for (const g of this.gates) {
      const reached = g.id <= currentCheckpointId;
      g.material.color.setHex(reached ? 0x8d9bb0 : 0xe0120a);
      g.material.emissive.setHex(reached ? 0x000000 : 0xe0120a);
      g.material.emissiveIntensity = 0.2 + 0.12 * Math.sin(time * 3);
    }
    if (this.beam) this.beam.opacity = 0.2 + 0.05 * Math.sin(time * 2);
    if (this.fanMesh) {
      this.fans.forEach((f, i) => {
        this.dummy.position.set(f.x, f.y, f.z);
        this.dummy.rotation.set(0, time * 7 + i, 0);
        this.dummy.scale.setScalar(f.r);
        this.dummy.updateMatrix();
        this.fanMesh!.setMatrixAt(i, this.dummy.matrix);
      });
      this.fanMesh.instanceMatrix.needsUpdate = true;
    }
    if (this.steam) {
      const pos = this.steam.geometry.getAttribute('position') as THREE.BufferAttribute;
      let i = 0;
      for (const v of this.vents) {
        for (let k = 0; k < PUFFS_PER_VENT; k++) {
          const age = (time * 0.22 + k / PUFFS_PER_VENT) % 1;
          pos.setXYZ(i++, v.x + age * age * 1.8, v.y + age * 3.2, v.z + Math.sin(k * 2.4 + time) * age * 0.4);
        }
      }
      pos.needsUpdate = true;
    }
  }

  dispose(): void {
    this.scene.remove(this.root);
    for (const o of this.owned) o.dispose();
    this.mats.dispose();
    this.root.clear();
  }

  // ── primitives ────────────────────────────────────────────────────────────
  private push(bucket: Bucket, g: THREE.BufferGeometry): void {
    let list = this.buckets.get(bucket);
    if (!list) this.buckets.set(bucket, (list = []));
    list.push(g);
  }

  private box(bucket: Bucket, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    this.push(bucket, g);
  }

  /** Round bar between two points. */
  private rod(bucket: Bucket, a: P3, b: P3, r: number): void {
    const from = new THREE.Vector3(...a);
    const dir = new THREE.Vector3(...b).sub(from);
    const len = dir.length();
    const g = new THREE.CylinderGeometry(r, r, len, 6, 1, true);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, dir.clone().normalize()));
    g.translate(from.x + dir.x / 2, from.y + dir.y / 2, from.z + dir.z / 2);
    this.push(bucket, g);
  }

  /** Steel grating in a thin raised frame; tiles are 0.6 m. */
  private floorGrate(x: number, y: number, z: number, w: number, d: number): void {
    const g = quad([x - w / 2, y, z + d / 2], [x + w / 2, y, z + d / 2], [x + w / 2, y, z - d / 2], [x - w / 2, y, z - d / 2], [0, 1, 0]);
    this.scaleUv(g, w / 0.6, d / 0.6);
    this.push('grate', g);
    const [x0, x1, z0, z1, t] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0.09];
    this.box('grey', x0 - t, x1 + t, y - 0.012, y + 0.03, z0 - t, z0);
    this.box('grey', x0 - t, x1 + t, y - 0.012, y + 0.03, z1, z1 + t);
    this.box('grey', x0 - t, x0, y - 0.012, y + 0.03, z0, z1);
    this.box('grey', x1, x1 + t, y - 0.012, y + 0.03, z0, z1);
  }

  private scaleUv(g: THREE.BufferGeometry, u: number, v: number): void {
    const uv = g.getAttribute('uv') as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  }

  // ── solids ────────────────────────────────────────────────────────────────
  private solid(s: Solid): void {
    const { min: a, max: b } = s;
    const w = b.x - a.x;
    const h = b.y - a.y;
    const d = b.z - a.z;
    switch (s.kind) {
      case 'roof': this.roof(s); break;
      case 'wall': this.wall(s); break;
      case 'duct': this.duct(s); break;
      case 'unit': this.unit(s); break;
      case 'vault': {
        // flush lips share faces with a building, so grow them a hair to avoid flicker
        const e = h < 0.3 ? 0.008 : 0;
        if (h < 0.3) this.ledgeCue(s);
        this.box('red', a.x - e, b.x + e, a.y, b.y + e, a.z - e, b.z + e);
        if (h >= 0.3) this.box('redDeep', a.x - 0.012, b.x + 0.012, a.y, a.y + 0.09, a.z - 0.012, b.z + 0.012);
        break;
      }
      case 'post': {
        this.box(h > 2.5 ? 'red' : 'grey', a.x, b.x, a.y, b.y, a.z, b.z);
        this.box('dark', a.x - 0.04, b.x + 0.04, a.y, a.y + 0.06, a.z - 0.04, b.z + 0.04);
        break;
      }
      case 'parapet': {
        this.box('concrete', a.x, b.x, a.y, b.y - 0.07, a.z, b.z);
        this.box('grey', a.x - 0.025, b.x + 0.025, b.y - 0.07, b.y, a.z - 0.025, b.z + 0.025);
        break;
      }
      case 'bridge': {
        this.box('red', a.x, b.x, a.y, b.y, a.z, b.z);
        const alongZ = d > w;
        for (const side of [0, 1]) {
          const x = side ? b.x - 0.03 : a.x + 0.03;
          const z = side ? b.z - 0.03 : a.z + 0.03;
          const p0: P3 = alongZ ? [x, b.y + 0.35, a.z] : [a.x, b.y + 0.35, z];
          const p1: P3 = alongZ ? [x, b.y + 0.35, b.z] : [b.x, b.y + 0.35, z];
          this.rod('redDeep', p0, p1, 0.025);
          const n = Math.ceil((alongZ ? d : w) / 2);
          for (let i = 0; i <= n; i++) {
            const t = i / n;
            const px = p0[0] + (p1[0] - p0[0]) * t;
            const pz = p0[2] + (p1[2] - p0[2]) * t;
            this.rod('redDeep', [px, b.y, pz], [px, b.y + 0.35, pz], 0.02);
          }
        }
        break;
      }
      case 'spring': {
        this.box('redDeep', a.x, b.x, a.y, a.y + 0.06, a.z, b.z);
        // wedge rising toward the jump (-Z)
        const lo = a.y + 0.07;
        this.push('red', quad([a.x, lo, b.z], [b.x, lo, b.z], [b.x, b.y, a.z], [a.x, b.y, a.z], new THREE.Vector3(0, d, b.y - lo).normalize().toArray()));
        this.push('red', quad([a.x, a.y, a.z], [b.x, a.y, a.z], [b.x, b.y, a.z], [a.x, b.y, a.z], [0, 0, -1]));
        for (const x of [a.x, b.x]) {
          this.push('red', quad([x, a.y, b.z], [x, a.y, a.z], [x, b.y, a.z], [x, lo, b.z], [x === a.x ? -1 : 1, 0, 0]));
        }
        break;
      }
      default:
        this.box(s.red ? 'red' : 'concrete', a.x, b.x, a.y, b.y, a.z, b.z);
    }
  }

  /**
   * A flush red strip on a roof edge would be buried inside the roof lip, so wherever one
   * lines up with a roof face, hang a proud red nosing and drop tabs on that face.
   */
  private ledgeCue(s: Solid): void {
    const near = (p: number, q: number): boolean => Math.abs(p - q) < 0.05;
    for (const r of this.level.solids) {
      if (r.kind !== 'roof' || Math.abs(r.max.y - s.max.y) > 0.06) continue;
      for (const [axis, side, dir] of [['x', 'max', 1], ['x', 'min', -1], ['z', 'max', 1], ['z', 'min', -1]] as const) {
        const face = r[side][axis];
        const along = axis === 'x' ? 'z' : 'x';
        if (!near(s[side][axis], face)) continue;
        const u0 = Math.max(s.min[along], r.min[along]);
        const u1 = Math.min(s.max[along], r.max[along]);
        if (u1 - u0 < 0.5) continue;
        const top = r.max.y;
        const slab = (from: number, to: number, y0: number, y1: number, out: number): void => {
          const p = face - dir * 0.05;
          const q = face + dir * out;
          const [n0, n1] = [Math.min(p, q), Math.max(p, q)];
          // unlit, so the cue stays bright on a face turned away from the sun
          if (axis === 'x') this.box('beacon', n0, n1, y0, y1, from, to);
          else this.box('beacon', from, to, y0, y1, n0, n1);
        };
        slab(u0, u1, top - 0.26, top + 0.045, 0.2);
        for (let u = u0 + 0.6; u < u1 - 0.5; u += 2.2) slab(u, u + 0.22, top - 1.25, top - 0.26, 0.17);
      }
    }
  }

  private roof(s: Solid): void {
    const { min: a, max: b } = s;
    const g = new THREE.BoxGeometry(b.x - a.x, b.y - a.y, b.z - a.z);
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    const n = g.getAttribute('position').count;
    const style = [0, 0, 1, 0, 2][s.id % 5]!;
    g.setAttribute('aTop', new THREE.BufferAttribute(new Float32Array(n).fill(b.y), 1));
    g.setAttribute('aStyle', new THREE.BufferAttribute(new Float32Array(n).fill(style), 1));
    this.facades.push(g);

    // lip around the edge and a cornice below it
    for (const [y0, y1, out, inn, bucket] of [
      [b.y - 0.22, b.y + 0.03, 0.06, 0.28, 'concrete'],
      [b.y - 0.95, b.y - 0.75, 0.14, 0, 'grey'],
    ] as [number, number, number, number, Bucket][]) {
      this.box(bucket, a.x - out, a.x + inn, y0, y1, a.z - out, b.z + out);
      this.box(bucket, b.x - inn, b.x + out, y0, y1, a.z - out, b.z + out);
      this.box(bucket, a.x + inn, b.x - inn, y0, y1, a.z - out, a.z + inn);
      this.box(bucket, a.x + inn, b.x - inn, y0, y1, b.z - inn, b.z + out);
    }
  }

  private wall(s: Solid): void {
    const { min: a, max: b } = s;
    this.box('red', a.x, b.x, a.y, b.y, a.z, b.z);
    const alongZ = b.z - a.z > b.x - a.x;
    const u0 = alongZ ? a.z : a.x;
    const u1 = alongZ ? b.z : b.x;
    for (const face of [-1, 1]) {
      const v = alongZ ? (face < 0 ? a.x : b.x) : (face < 0 ? a.z : b.z);
      const n: P3 = alongZ ? [face, 0, 0] : [0, 0, face];
      const at = (u: number, y: number): P3 => {
        const off = v + face * 0.008;
        return alongZ ? [off, y, u] : [u, y, off];
      };
      const strip = (from: number, to: number, y0: number, y1: number, bucket: Bucket): void =>
        this.push(bucket, quad(at(from, y0), at(to, y0), at(to, y1), at(from, y1), n));
      for (let u = u0 + 3; u < u1 - 0.5; u += 3) strip(u, u + 0.04, a.y, b.y, 'redDeep');
      strip(u0, u1, b.y - 1.1, b.y - 1.06, 'redDeep');
      // chevrons and speed streaks point toward decreasing u, the run direction
      const y = b.y - 3.6;
      for (let u = u1 - 2.5; u > u0 + 2; u -= 4.5) {
        for (const dir of [-1, 1]) {
          this.push('whitePaint', quad(at(u - 0.7, y), at(u - 0.3, y), at(u + 0.4, y + dir * 0.6), at(u, y + dir * 0.6), n));
        }
        strip(u + 0.3, u + 2.3, y - 0.05, y + 0.05, 'whitePaint');
        strip(u + 0.6, u + 1.7, y - 0.34, y - 0.28, 'whitePaint');
        strip(u + 0.6, u + 1.7, y + 0.28, y + 0.34, 'whitePaint');
      }
    }
    this.box('redDeep', a.x - 0.04, b.x + 0.04, b.y - 0.12, b.y + 0.02, a.z - 0.04, b.z + 0.04);
  }

  private duct(s: Solid): void {
    const { min: a, max: b } = s;
    this.box('red', a.x, b.x, a.y, b.y, a.z, b.z);
    const alongX = b.x - a.x > b.z - a.z;
    const len = alongX ? b.x - a.x : b.z - a.z;
    const n = Math.max(1, Math.round(len / 2.2));
    for (let i = 0; i <= n; i++) {
      const c = (alongX ? a.x : a.z) + 0.07 + ((len - 0.14) * i) / n;
      if (alongX) this.box('redDeep', c - 0.07, c + 0.07, a.y - 0.01, b.y + 0.05, a.z - 0.05, b.z + 0.05);
      else this.box('redDeep', a.x - 0.05, b.x + 0.05, a.y - 0.01, b.y + 0.05, c - 0.07, c + 0.07);
    }
  }

  private unit(s: Solid): void {
    const { min: a, max: b } = s;
    const w = b.x - a.x;
    const h = b.y - a.y;
    const d = b.z - a.z;
    const cx = (a.x + b.x) / 2;
    const cz = (a.z + b.z) / 2;
    this.box('concrete', a.x, b.x, a.y, b.y, a.z, b.z);
    this.box('dark', a.x - 0.015, b.x + 0.015, a.y, a.y + 0.14, a.z - 0.015, b.z + 0.015);
    this.box('grey', a.x - 0.02, b.x + 0.02, b.y - 0.1, b.y + 0.005, a.z - 0.02, b.z + 0.02);

    // louvred intakes on all four sides
    const y0 = a.y + h * 0.3;
    const y1 = b.y - 0.25;
    const panel = (p: P3, q: P3, n: P3, width: number): void => {
      const g = quad(p, q, [q[0], y1, q[2]], [p[0], y1, p[2]], n);
      this.scaleUv(g, width / 0.5, (y1 - y0) / 0.5);
      this.push('grate', g);
    };
    const mx = w * 0.12;
    const mz = d * 0.12;
    panel([a.x + mx, y0, b.z + 0.008], [b.x - mx, y0, b.z + 0.008], [0, 0, 1], w - 2 * mx);
    panel([b.x - mx, y0, a.z - 0.008], [a.x + mx, y0, a.z - 0.008], [0, 0, -1], w - 2 * mx);
    // a service door replaces the intake on one side of the tall units
    const door = h >= 2.2 && s.id % 2 === 0;
    const side = cx < 0 ? 1 : -1;
    for (const f of [-1, 1]) {
      const x = f < 0 ? a.x - 0.008 : b.x + 0.008;
      if (door && f === side) {
        this.box('red', x - 0.012, x + 0.012, a.y + 0.14, a.y + 2.05, cz - 0.5, cz + 0.5);
        this.box('dark', x - 0.03, x + 0.03, a.y + 1, a.y + 1.08, cz + 0.28, cz + 0.4);
      } else {
        panel([x, y0, a.z + mz], [x, y0, b.z - mz], [f, 0, 0], d - 2 * mz);
      }
    }

    const r = Math.min(w, d) * 0.34;
    const count = Math.max(1, Math.floor(Math.max(w, d) / Math.min(w, d)));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count;
      const x = w >= d ? a.x + w * t : cx;
      const z = w >= d ? cz : a.z + d * t;
      const disc = new THREE.CircleGeometry(r, 20);
      disc.rotateX(-Math.PI / 2);
      disc.translate(x, b.y + 0.012, z);
      this.push('dark', disc);
      const ring = new THREE.TorusGeometry(r, 0.035, 4, 24);
      ring.rotateX(Math.PI / 2);
      ring.translate(x, b.y + 0.03, z);
      this.push('grey', ring);
      this.fans.push({ x, y: b.y + 0.03, z, r: r * 0.9 });
    }
    if (s.id % 3 === 0) this.vents.push({ x: a.x + 0.3, y: b.y + 0.2, z: a.z + 0.3 });
  }

  // ── guidance paint and flags ──────────────────────────────────────────────
  private marker(m: Marker): void {
    if (m.type === 'flag') return; // built with the animated pieces
    const parts: THREE.BufferGeometry[] = [];
    const flat = (p: [number, number][]): void => {
      const [a, b, c, d] = p.map(([x, z]): P3 => [x, 0.014, z]) as [P3, P3, P3, P3];
      parts.push(quad(a, b, c, d, [0, 1, 0]));
    };
    if (m.type === 'edge') {
      const h = m.width / 2;
      flat([[-h, -0.18], [h, -0.18], [h, 0.18], [-h, 0.18]]);
      flat([[-h, 0.34], [h, 0.34], [h, 0.44], [-h, 0.44]]);
    } else {
      for (let i = 0; i < 3; i++) {
        const z = i * 1.1;
        for (const s of [-1, 1]) flat([[0, z - 0.6], [s * 0.9, z + 0.15], [s * 0.9, z + 0.55], [0, z - 0.2]]);
      }
    }
    for (const g of parts) {
      g.rotateY(m.yaw);
      g.translate(m.pos.x, m.pos.y, m.pos.z);
      this.push('redPaint', g);
    }
  }

  // ── ziplines ──────────────────────────────────────────────────────────────
  private ziplines(): void {
    for (const { start, end } of this.level.ziplines) {
      this.rod('redDeep', [start.x, start.y, start.z], [end.x, end.y, end.z], 0.04);
      for (const p of [start, end]) {
        // tie each end back to the nearest support post
        let best: Solid | null = null;
        let dist = 8;
        for (const s of this.level.solids) {
          if (s.kind !== 'post') continue;
          const k = Math.hypot((s.min.x + s.max.x) / 2 - p.x, (s.min.z + s.max.z) / 2 - p.z);
          if (k < dist) { dist = k; best = s; }
        }
        const collar = new THREE.SphereGeometry(0.11, 8, 6);
        collar.translate(p.x, p.y, p.z);
        this.push('dark', collar);
        if (!best) continue;
        const px = (best.min.x + best.max.x) / 2;
        const pz = (best.min.z + best.max.z) / 2;
        this.rod('red', [p.x, p.y, p.z], [px, Math.min(best.max.y - 0.05, p.y), pz], 0.05);
        this.rod('dark', [p.x, p.y, p.z], [px, best.max.y, pz], 0.025);
      }
    }
  }

  // ── finish landmark ───────────────────────────────────────────────────────
  private finish(): void {
    const { min, max } = this.level.finish;
    const cx = (min.x + max.x) / 2;
    const lineZ = max.z;
    let y = 0;
    let farZ = min.z;
    for (const s of this.level.solids) {
      if (s.kind === 'roof' && s.min.x <= cx && s.max.x >= cx && s.min.z <= lineZ && s.max.z >= lineZ) {
        y = s.max.y;
        farZ = s.min.z;
      }
    }

    // chequered line across the roof
    const half = (max.x - min.x) / 2 - 0.3;
    const cell = (half * 2) / 40;
    for (let i = 0; i < 40; i++) for (let row = 0; row < 3; row++) {
      const x = cx - half + i * cell;
      const z = lineZ - row * cell;
      this.push((i + row) % 2 ? 'whitePaint' : 'redPaint', quad(
        [x, y + 0.016, z], [x + cell, y + 0.016, z], [x + cell, y + 0.016, z - cell], [x, y + 0.016, z - cell], [0, 1, 0]));
    }

    // gantry: legs sit on the very edges, the beam is far above head height
    const xs = [min.x + 0.25, max.x - 0.25];
    for (const x of xs) this.box('red', x - 0.18, x + 0.18, y, y + 7, lineZ - 0.5, lineZ - 0.14);
    for (const h of [5.6, 7]) this.rod('red', [xs[0]!, y + h, lineZ - 0.32], [xs[1]!, y + h, lineZ - 0.32], 0.09);
    for (let i = 0; i < 16; i++) {
      const w = (xs[1]! - xs[0]!) / 16;
      const x = xs[0]! + i * w;
      this.rod('red', [x, y + (i % 2 ? 7 : 5.6), lineZ - 0.32], [x + w, y + (i % 2 ? 5.6 : 7), lineZ - 0.32], 0.05);
    }
    this.sign(canvasTexture(512, 96, (g) => {
      g.fillStyle = '#d8120a';
      g.fillRect(0, 0, 512, 96);
      g.fillStyle = '#fff';
      g.font = '900 60px "Arial Black", Arial, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('SIGNAL  DROP', 256, 52);
    }), 8, 1.5, cx, y + 6.3, lineZ - 0.2, 0);

    // lattice mast standing past the far end of the roof
    const mz = farZ - 9;
    const top = y + 48;
    const bar = (a: P3, b: P3, r: number): void => this.rod('beacon', a, b, r);
    const corner = (i: number, h: number): P3 => {
      const k = 3.4 - 2.4 * THREE.MathUtils.clamp((h - y) / (top - y), 0, 1);
      return [cx + (i === 1 || i === 2 ? k : -k), h, mz + (i > 1 ? k : -k)];
    };
    for (let i = 0; i < 4; i++) {
      bar([corner(i, y)[0], STREET_Y, corner(i, y)[2]], corner(i, y), 0.3);
      bar(corner(i, y), corner(i, top), 0.3);
      for (let h = y; h < top - 1; h += 6) {
        const next = Math.min(top, h + 6);
        bar(corner(i, next), corner((i + 1) % 4, next), 0.14);
        bar(corner(i, h), corner((i + 1) % 4, next), 0.1);
      }
    }
    bar([cx, top, mz], [cx, top + 14, mz], 0.18);
    for (let k = 0; k < 3; k++) bar([cx - 2.6 + k * 0.6, top + 3 + k * 3, mz], [cx + 2.6 - k * 0.6, top + 3 + k * 3, mz], 0.2);

    const beamGeo = new THREE.CylinderGeometry(1.1, 2.4, 150, 16, 1, true);
    this.beam = new THREE.MeshBasicMaterial({
      color: 0xff1a10, transparent: true, opacity: 0.2, depthWrite: false,
      side: THREE.DoubleSide, fog: false, toneMapped: false,
    });
    const beam = new THREE.Mesh(beamGeo, this.beam);
    beam.position.set(cx, y + 75, mz);
    this.root.add(beam);
    this.owned.push(beamGeo, this.beam);
  }

  private sign(map: THREE.Texture, w: number, h: number, x: number, y: number, z: number, yaw: number): void {
    const geo = new THREE.PlaneGeometry(w, h);
    // FrontSide plus a plain backing box, so lettering is never seen mirrored
    const mat = new THREE.MeshBasicMaterial({ map, color: 0xe8e8e8, toneMapped: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    const backGeo = new THREE.BoxGeometry(w + 0.2, h + 0.2, 0.08).translate(0, 0, -0.06);
    const back = new THREE.Mesh(backGeo, this.mats.grey);
    back.position.copy(mesh.position);
    back.rotation.y = yaw;
    back.castShadow = true;
    this.root.add(mesh, back);
    this.owned.push(geo, backGeo, mat, map);
  }

  // ── off-route dressing ────────────────────────────────────────────────────
  private dressing(): void {
    for (const s of this.level.solids) {
      if (s.kind !== 'roof') continue;
      const { min: a, max: b } = s;
      // antenna cluster in one corner, a pipe run tucked against the other edge
      const x = s.id % 2 ? a.x + 0.55 : b.x - 0.55;
      const z = a.z + 1.6;
      this.rod('grey', [x, b.y, z], [x, b.y + 3.4, z], 0.035);
      this.rod('grey', [x - 0.25, b.y + 2.8, z], [x + 0.25, b.y + 2.8, z], 0.02);
      this.rod('grey', [x, b.y, z + 0.6], [x, b.y + 1.9, z + 0.6], 0.025);
      const px = s.id % 2 ? b.x - 0.45 : a.x + 0.75;
      this.rod(s.id % 3 ? 'grey' : 'red', [px, b.y + 0.08, a.z + 1], [px, b.y + 0.08, b.z - 1], 0.07);
    }
    // black floor gratings
    for (const [x, y, z, w, d] of [
      [-6, 0, -4, 2.4, 3], [6.5, 0, -33, 2, 2], [3.5, 0, -53, 2.4, 2.4], [-3, -0.5, -84, 2, 2],
      [4, -0.5, -116, 2.4, 3], [-6, -0.5, -188, 3, 2], [-92, 1.4, -179, 3, 2.4], [-88, -2, -231, 2.4, 2.4],
      [-95, -2.4, -287, 2.4, 2.4], [-86, -2.8, -322, 2.4, 3],
    ] as [number, number, number, number, number][]) this.floorGrate(x, y + 0.012, z, w, d);

    // billboards on their own masts, in open air beside the course
    const boards: [number, number, number, number, number][] = [
      [24, 5, -68, -Math.PI / 2.6, 0], [-25, 6, -135, Math.PI / 2.8, 1], [-66, 7, -216, 0, 2],
      [-118, 4, -285, Math.PI / 2.4, 0], [16, 8, -205, -Math.PI / 5, 1],
    ];
    const textures = BRANDS.map(([name, line, color]) => canvasTexture(512, 256, (g) => {
      g.fillStyle = color;
      g.fillRect(0, 0, 512, 256);
      g.fillStyle = 'rgba(255,255,255,0.18)';
      for (let i = 0; i < 4; i++) g.fillRect(300 + i * 52, 0, 24, 256);
      g.fillStyle = '#fff';
      g.textBaseline = 'middle';
      g.font = '900 64px "Arial Black", Arial, sans-serif';
      g.fillText(name, 28, 110, 456);
      g.font = 'italic 30px Georgia, serif';
      g.fillText(line, 30, 180, 456);
    }));
    for (const [x, y, z, yaw, brand] of boards) {
      this.sign(textures[brand]!, 10, 5, x, y, z, yaw);
      const ox = Math.cos(yaw) * 4;
      const oz = -Math.sin(yaw) * 4;
      // supports sit just behind the printed face
      const bx = -Math.sin(yaw) * 0.25;
      const bz = -Math.cos(yaw) * 0.25;
      for (const s of [-1, 1]) this.rod('grey', [x + s * ox + bx, STREET_Y, z + s * oz + bz], [x + s * ox + bx, y + 2.5, z + s * oz + bz], 0.2);
    }
  }

  private bake(): void {
    const add = (list: THREE.BufferGeometry[], mat: THREE.Material, cast: boolean, receive: boolean): void => {
      const merged = mergeGeometries(list);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = cast;
      mesh.receiveShadow = receive;
      this.root.add(mesh);
      this.owned.push(merged);
    };
    if (this.facades.length) add(this.facades, this.mats.facade, true, true);
    const flat: Bucket[] = ['redPaint', 'whitePaint', 'grate', 'beacon'];
    for (const [key, list] of this.buckets) {
      if (list.length) add(list, this.mats[key], !flat.includes(key), key !== 'beacon');
    }
  }

  /**
   * Post-and-rail guards (visual only) on roof edges the route never crosses: an edge is
   * left open when course geometry, a neighbour in route order or a cable lies beyond it.
   */
  private railings(): void {
    const roofs = this.level.solids.filter((s) => s.kind === 'roof');
    const links = this.level.solids.filter((s) => ['roof', 'bridge', 'wall', 'vault', 'spring'].includes(s.kind));
    const posts: THREE.Matrix4[] = [];
    const rails: THREE.Matrix4[] = [];
    const place = (list: THREE.Matrix4[], x: number, y: number, z: number, sx: number, sy: number, sz: number): void => {
      list.push(new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z));
    };
    roofs.forEach((r, index) => {
      for (const [axis, side, dir] of [['x', 'min', -1], ['x', 'max', 1], ['z', 'min', -1], ['z', 'max', 1]] as const) {
        const along = axis === 'x' ? 'z' : 'x';
        const face = r[side][axis];
        const beyond = (p: number): number => (p - face) * dir;
        const far = (s: Solid): number => beyond(s[dir > 0 ? 'max' : 'min'][axis]);
        const nearGap = (s: Solid): number => beyond(s[dir > 0 ? 'min' : 'max'][axis]);
        const overlaps = (s: Solid): boolean => s.min[along] < r.max[along] + 1 && s.max[along] > r.min[along] - 1;
        const used = links.some((s) => s !== r && overlaps(s) && far(s) > 0.05 && nearGap(s) < 16) ||
          [roofs[index - 1], roofs[index + 1]].some((n) => n !== undefined && nearGap(n) > -0.05) ||
          this.level.ziplines.some(({ start, end }) => {
            const inRoof = (p: Vec3): boolean => p.x >= r.min.x && p.x <= r.max.x && p.z >= r.min.z && p.z <= r.max.z;
            return (inRoof(start) && beyond(end[axis]) > 0) || (inRoof(end) && beyond(start[axis]) > 0);
          });
        if (used) continue;
        const at = face - dir * 0.14;
        const u0 = r.min[along] + 0.15;
        const u1 = r.max[along] - 0.15;
        const n = Math.ceil((u1 - u0) / 1.8);
        const y = r.max.y;
        for (let i = 0; i <= n; i++) {
          const u = u0 + ((u1 - u0) * i) / n;
          place(posts, axis === 'x' ? at : u, y + 0.53, axis === 'x' ? u : at, 0.06, 1.06, 0.06);
        }
        for (const h of [0.6, 1.06]) {
          const mid = (u0 + u1) / 2;
          if (axis === 'x') place(rails, at, y + h, mid, 0.07, 0.05, u1 - u0);
          else place(rails, mid, y + h, at, u1 - u0, 0.05, 0.07);
        }
      }
    });
    const unit = new THREE.BoxGeometry(1, 1, 1);
    this.owned.push(unit);
    for (const list of [posts, rails]) {
      if (!list.length) continue;
      const mesh = new THREE.InstancedMesh(unit, this.mats.grey, list.length);
      list.forEach((m, i) => mesh.setMatrixAt(i, m));
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.computeBoundingSphere();
      this.root.add(mesh);
      this.owned.push(mesh);
    }
  }

  private checkpointGates(): void {
    const stand = mergeGeometries([
      new THREE.BoxGeometry(0.44, 0.07, 0.44).translate(0, 0.035, 0),
      new THREE.BoxGeometry(0.09, 1.5, 0.09).translate(0, 0.82, 0),
      new THREE.BoxGeometry(0.13, 0.06, 0.13).translate(0, 1.6, 0),
    ]);
    // a panel facing the approach, with a light strip at its foot
    const panel = new THREE.BoxGeometry(0.46, 0.34, 0.07).translate(0, 1.33, 0);
    const stripe = new THREE.BoxGeometry(0.47, 0.05, 0.08).translate(0, 1.21, 0);
    this.owned.push(stand, panel, stripe);
    for (const c of this.level.checkpoints) {
      const material = new THREE.MeshStandardMaterial({ color: 0xe0120a, roughness: 0.5, toneMapped: false });
      this.owned.push(material);
      this.gates.push({ id: c.id, material });
      const roof = this.level.solids.find((s) => s.kind === 'roof' &&
        c.spawn.x > s.min.x && c.spawn.x < s.max.x && c.spawn.z > s.min.z && c.spawn.z < s.max.z);
      // posts flank the heading at the roof edges
      const alongX = Math.abs(Math.cos(c.yaw)) > 0.5;
      for (const side of [0, 1]) {
        let x = c.spawn.x;
        let z = c.spawn.z;
        if (alongX) x = roof ? (side ? roof.max.x - 0.8 : roof.min.x + 0.8) : x + (side ? 3 : -3);
        else z = roof ? (side ? roof.max.z - 0.8 : roof.min.z + 0.8) : z + (side ? 3 : -3);
        for (const [geo, mat] of [[stand, this.mats.grey], [panel, material], [stripe, this.mats.whitePaint]] as const) {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x, c.spawn.y, z);
          m.rotation.y = c.yaw;
          m.castShadow = true;
          this.root.add(m);
        }
      }
    }
  }

  private animated(): void {
    this.flags();

    const blades: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) {
      const g = quad([0.08, 0, -0.06], [0.95, 0, -0.24], [0.95, 0, 0.1], [0.08, 0, 0.06], [0, 1, 0]);
      g.rotateY((i * Math.PI) / 2);
      blades.push(g);
    }
    const blade = mergeGeometries(blades);
    for (const g of blades) g.dispose();
    this.fanMesh = new THREE.InstancedMesh(blade, this.mats.grey, this.fans.length);
    this.fanMesh.frustumCulled = false;
    this.root.add(this.fanMesh);
    this.owned.push(blade, this.fanMesh);

    if (this.vents.length) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.vents.length * PUFFS_PER_VENT * 3), 3));
      const map = canvasTexture(64, 64, (g) => {
        const grad = g.createRadialGradient(32, 32, 2, 32, 32, 31);
        grad.addColorStop(0, 'rgba(255,255,255,0.9)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad;
        g.fillRect(0, 0, 64, 64);
      });
      const mat = new THREE.PointsMaterial({ map, size: 1.4, transparent: true, opacity: 0.28, depthWrite: false });
      this.steam = new THREE.Points(geo, mat);
      this.steam.frustumCulled = false;
      this.root.add(this.steam);
      this.owned.push(geo, mat, map);
    }
    this.update(0, 0);
  }

  private flags(): void {
    const cloth: THREE.BufferGeometry[] = [];
    const poles: THREE.BufferGeometry[] = [];
    const roofs = this.level.solids.filter((s) => s.kind === 'roof');
    for (const m of this.level.markers) {
      if (m.type !== 'flag') continue;
      let { x, z } = m.pos;
      let y = m.pos.y;
      // a flag authored just off an edge is pulled onto the closest roof
      let best = Infinity;
      for (const r of roofs) {
        const px = THREE.MathUtils.clamp(m.pos.x, r.min.x + 0.4, r.max.x - 0.4);
        const pz = THREE.MathUtils.clamp(m.pos.z, r.min.z + 0.4, r.max.z - 0.4);
        const k = Math.hypot(px - m.pos.x, pz - m.pos.z);
        if (k < best) { best = k; x = px; z = pz; y = r.max.y; }
      }
      const pole = new THREE.CylinderGeometry(0.035, 0.045, 3.6, 6);
      pole.translate(x, y + 1.8, z);
      poles.push(pole);
      const flag = new THREE.PlaneGeometry(1.5, 0.9, 10, 2);
      flag.translate(x + 0.78, y + 3.1, z);
      cloth.push(flag);
    }
    if (!cloth.length) return;
    const material = new THREE.MeshStandardMaterial({
      color: 0xf0250a, emissive: 0xf0250a, emissiveIntensity: 0.25, side: THREE.DoubleSide, toneMapped: false,
    });
    material.onBeforeCompile = (shader) => {
      shader.uniforms['uTime'] = this.flagTime;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float uTime;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          float wave = uv.x * 7.0 - uTime * 7.0 + position.x + position.z;
          transformed.z += sin(wave) * 0.17 * uv.x;
          transformed.y += sin(wave * 0.6) * 0.06 * uv.x - uv.x * uv.x * 0.1;`);
    };
    material.customProgramCacheKey = () => 'vl-flag';
    for (const [list, mat] of [[cloth, material], [poles, this.mats.grey]] as [THREE.BufferGeometry[], THREE.Material][]) {
      const merged = mergeGeometries(list);
      for (const g of list) g.dispose();
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = mat !== material;
      this.root.add(mesh);
      this.owned.push(merged);
    }
    this.owned.push(material);
  }
}
