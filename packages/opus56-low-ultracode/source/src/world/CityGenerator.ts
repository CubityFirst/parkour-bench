import {
  BoxGeometry, BufferGeometry, CanvasTexture, Color, CylinderGeometry, Euler, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PlaneGeometry, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3, type Material, type Scene,
} from 'three';
import type { LevelData } from './Level.ts';
import { STREET_Y } from './Level.ts';
import type { Materials } from './Materials.ts';
import { MeshBatch } from './MeshBatch.ts';
import { seededRandom } from './random.ts';

interface Foot { x0: number; x1: number; z0: number; z1: number; y: number }
const CENTRE = new Vector3(78, 0, -240);
const GRID = 38;

/** Everything outside the playable route. None of it has collision. */
export class CityGenerator {
  private readonly random = seededRandom(20261);
  private readonly scene: Scene;
  private readonly m: Materials;
  private readonly instances = new Map<string, { geometry: BufferGeometry; material: Material; list: Matrix4[]; colors: Color[] }>();
  private readonly unitBox = new BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  private readonly unitTube = new CylinderGeometry(0.5, 0.5, 1, 18).translate(0, 0.5, 0);

  constructor(scene: Scene, level: LevelData, materials: Materials) {
    this.scene = scene;
    this.m = materials;
    const feet: Foot[] = level.solids
      .filter((s) => s.look === 'building' || s.look === 'runwall' || s.look === 'bridge')
      .map((s) => ({ x0: s.minX, x1: s.maxX, z0: s.minZ, z1: s.maxZ, y: Math.min(s.maxY, 1) }));
    for (const c of level.cables) {
      feet.push({ x0: c.from.x - 6, x1: c.from.x + 6, z0: c.to.z, z1: c.from.z, y: c.to.y - 4 });
    }
    this.blocks(feet);
    this.skyline();
    this.flush();
    this.landmarks();
    this.ground();
  }

  private place(key: string, geometry: BufferGeometry, material: Material, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0, tint = 1): void {
    let entry = this.instances.get(key);
    if (!entry) this.instances.set(key, (entry = { geometry, material, list: [], colors: [] }));
    entry.list.push(new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(0, yaw, 0)), new Vector3(sx, sy, sz)));
    entry.colors.push(new Color(tint, tint, tint));
  }

  private box(material: keyof Materials, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw = 0, tint = 1): void {
    this.place(material, this.unitBox, this.m[material], x, y, z, sx, sy, sz, yaw, tint);
  }

  /** Detailed neighbourhood around the course, kept lower than nearby roofs. */
  private blocks(feet: Foot[]): void {
    const r = this.random;
    for (let gx = -9; gx <= 13; gx++) {
      for (let gz = -20; gz <= 5; gz++) {
        const w = GRID * (0.55 + r() * 0.2), d = GRID * (0.55 + r() * 0.2);
        const x = gx * GRID + (r() - 0.5) * 6, z = gz * GRID + (r() - 0.5) * 6;
        let near = Infinity, roofY = 0;
        for (const f of feet) {
          const dx = Math.max(f.x0 - (x + w / 2), x - w / 2 - f.x1, 0);
          const dz = Math.max(f.z0 - (z + d / 2), z - d / 2 - f.z1, 0);
          const dist = Math.hypot(dx, dz);
          if (dist < near) { near = dist; roofY = f.y; }
        }
        const pick = r(), tall = r();
        if (near < 7) continue;
        // Close neighbours sit clearly below the route so they never read as part of it.
        const top = near < 34 ? roofY - 13 - tall * 20 : near < 85 ? roofY - 14 + tall * 30 : -12 + tall * tall * 85;
        this.building(x, z, w, d, top, pick, near < 110);
      }
    }
  }

  private building(x: number, z: number, w: number, d: number, top: number, pick: number, detailed: boolean): void {
    const r = this.random;
    const facade = pick < 0.4 ? 'ribbon' : pick < 0.72 ? 'grid' : 'glass';
    const h = top - STREET_Y;
    this.box(facade, x, STREET_Y, z, w, h - 0.8, d, 0, 0.86 + r() * 0.14);
    this.box('trim', x, top - 0.8, z, w + 0.7, 0.8, d + 0.7);
    if (!detailed) return;
    for (const s of [-1, 1]) {
      this.box('trim', x + s * (w / 2 + 0.15), top, z, 0.4, 0.9, d + 0.7);
      this.box('trim', x, top, z + s * (d / 2 + 0.15), w + 0.7, 0.9, 0.4);
    }
    const spot = (): [number, number] => [x + (r() - 0.5) * w * 0.7, z + (r() - 0.5) * d * 0.7];
    const [hx, hz] = spot();
    this.box('white', hx, top, hz, 4 + r() * 4, 3 + r() * 2, 4 + r() * 3);
    for (let i = 0; i < 5; i++) {
      const [ax, az] = spot();
      this.box(r() < 0.25 ? 'dark' : 'grey', ax, top, az, 1.4 + r() * 2, 0.9 + r() * 0.9, 1.4 + r() * 1.6);
    }
    if (r() < 0.45) {
      const [tx, tz] = spot();
      this.place('tank', this.unitTube, this.m.trim, tx, top + 0.6, tz, 3.4, 3.2, 3.4);
    }
    const [mx, mz] = spot();
    this.box('grey', mx, top, mz, 0.14, 5 + r() * 7, 0.14);
    // Sparse colour: a painted band or a plain sign panel, never red.
    const accent = r();
    if (accent < 0.16) this.box('yellow', x, top - 6.2, z, w + 0.3, 3, d + 0.3);
    else if (accent < 0.28) this.box('blue', x, top, z + d / 2 - 0.6, w * 0.6, 5, 0.5);
  }

  /** Rings of large towers that dissolve into the haze. */
  private skyline(): void {
    const r = this.random;
    for (let i = 0; i < 230; i++) {
      const a = (i / 230) * Math.PI * 2 * 3 + r() * 0.05;
      const dist = 420 + r() * 520;
      const x = CENTRE.x + Math.cos(a) * dist * 0.92, z = CENTRE.z + Math.sin(a) * dist;
      const cluster = 0.55 + 0.45 * Math.sin(a * 3 + 1.3) * Math.sin(a * 7 + 0.4);
      const h = 60 + r() * 70 + cluster * cluster * 190 * (0.4 + r());
      const w = 22 + r() * 26, d = 22 + r() * 26;
      const facade = r() < 0.55 ? 'glass' : r() < 0.6 ? 'ribbon' : 'grid';
      const yaw = Math.round(r() * 8) * (Math.PI / 16);
      if (r() < 0.12) {
        this.place('round', this.unitTube, this.m.glassPane, x, STREET_Y, z, w, h, w);
        this.place('tank', this.unitTube, this.m.trim, x, STREET_Y + h, z, w * 0.8, 5, w * 0.8);
        continue;
      }
      this.box(facade, x, STREET_Y, z, w, h, d, yaw, 0.85 + r() * 0.15);
      const crown = r();
      if (crown < 0.5) this.box(facade, x, STREET_Y + h, z, w * 0.66, 10 + r() * 26, d * 0.66, yaw);
      if (crown < 0.3 || crown > 0.85) this.box('grey', x, STREET_Y + h, z, 1.1, 34 + r() * 34, 1.1);
      if (crown >= 0.5) this.box('trim', x, STREET_Y + h, z, w * 0.9, 3, d * 0.9, yaw);
    }
  }

  private flush(): void {
    for (const { geometry, material, list, colors } of this.instances.values()) {
      const mesh = new InstancedMesh(geometry, material, list.length);
      list.forEach((mat, i) => { mesh.setMatrixAt(i, mat); mesh.setColorAt(i, colors[i]); });
      mesh.computeBoundingSphere();
      mesh.receiveShadow = true;
      this.scene.add(mesh);
    }
    this.instances.clear();
  }

  /** A tower crane and two lattice masts give the horizon a few fixed points. */
  private landmarks(): void {
    const batch = new MeshBatch();
    const crane = (x: number, z: number, top: number, yaw: number): void => {
      const turn = new Quaternion().setFromEuler(new Euler(0, yaw, 0));
      const local = (w: number, h: number, d: number, lx: number, ly: number): void => {
        const p = new Vector3(lx, 0, 0).applyQuaternion(turn);
        batch.at(this.m.red, new BoxGeometry(w, h, d), x + p.x, top + ly, z + p.z, turn);
      };
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) batch.at(this.m.red, new BoxGeometry(0.35, top - STREET_Y, 0.35), x + sx, (top + STREET_Y) / 2, z + sz);
      for (let y = top; y > top - 70; y -= 3) batch.at(this.m.red, new BoxGeometry(2.2, 0.2, 2.2), x, y, z);
      local(56, 0.5, 0.5, 18, 1.2); local(56, 0.35, 0.35, 18, 3.4); local(0.7, 11, 0.7, 0, 6);
      for (let i = -8; i < 44; i += 3) local(0.2, 2.3, 0.2, i, 2.3);
      const p = new Vector3(-9, 0, 0).applyQuaternion(turn);
      batch.at(this.m.dark, new BoxGeometry(4, 4, 2.2), x + p.x, top, z + p.z, turn);
    };
    crane(-92, -250, 52, 0.5);
    crane(262, -330, 46, 2.5);
    batch.build(this.scene);
  }

  private ground(): void {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 256;
    const g = canvas.getContext('2d')!;
    g.fillStyle = '#c3ccd6'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#7d8b9c'; g.fillRect(0, 0, 256, 60); g.fillRect(0, 0, 60, 256);
    g.fillStyle = '#e8edf2';
    for (let i = 0; i < 256; i += 24) { g.fillRect(i, 29, 12, 2); g.fillRect(29, i, 2, 12); }
    const random = seededRandom(5);
    for (let i = 0; i < 12; i++) {
      g.fillStyle = ['#ffffff', '#2c3a4c', '#f4b41a', '#dfe6ee'][Math.floor(random() * 4)];
      const p = 66 + random() * 180;
      if (i % 2) g.fillRect(p, random() < 0.5 ? 12 : 40, 11, 6); else g.fillRect(random() < 0.5 ? 12 : 40, p, 6, 11);
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.wrapS = map.wrapT = RepeatWrapping;
    map.anisotropy = 8;
    map.repeat.set(2600 / GRID, 2600 / GRID);
    const plane = new Mesh(new PlaneGeometry(2600, 2600).rotateX(-Math.PI / 2), new MeshStandardMaterial({ map, roughness: 1 }));
    plane.position.set(CENTRE.x, STREET_Y, CENTRE.z);
    this.scene.add(plane);
    // Pale disc below the horizon so the plane's rim is never visible.
    const rim = new Mesh(new PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: 0xb9d9ef }));
    rim.position.set(CENTRE.x, STREET_Y - 2, CENTRE.z);
    this.scene.add(rim);
  }
}
