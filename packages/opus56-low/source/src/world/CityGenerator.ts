import { Color, type Group, type Material, Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import type { Box } from './CollisionWorld';
import { type Finish, type LevelData, STREET_Y } from './Level';
import { MeshBatch } from './MeshBatch';
import { FACADES, TILE } from './Materials';
import { seeded, streetTexture } from './Textures';

const BLOCK = 48;

/** Fills the surroundings with buildings on a street grid. Nothing here has collision. */
export function generateCity(level: LevelData, materials: Record<Finish, Material>, group: Group): void {
  const rnd = seeded(2041);
  const batches = new Map<Finish, MeshBatch>();
  const add = (finish: Finish, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint?: Color, off = 0) => {
    let b = batches.get(finish);
    if (!b) batches.set(finish, (b = new MeshBatch(TILE[finish])));
    const box: Box = { minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 };
    b.box(box, tint, off);
  };

  /** Distance to the course and the height of the closest roof. */
  const course = (x0: number, x1: number, z0: number, z1: number) => {
    let d = Infinity, top = 0;
    for (const r of level.keepClear) {
      const dx = Math.max(r.minX - x1, x0 - r.maxX, 0), dz = Math.max(r.minZ - z1, z0 - r.maxZ, 0);
      const dist = Math.hypot(dx, dz);
      if (dist < d) { d = dist; top = Math.min(r.top, 4); }
    }
    return { d, top };
  };

  const clutter = (x0: number, x1: number, y: number, z0: number, z1: number, near: boolean) => {
    const w = x1 - x0, d = z1 - z0;
    // Roof edge, then a few plant boxes.
    const t = 0.5;
    for (const [a, b, c, e] of [[x0, x1, z0, z0 + t], [x0, x1, z1 - t, z1], [x0, x0 + t, z0, z1], [x1 - t, x1, z0, z1]]) add('white', a, b, y, y + 0.9, c, e);
    const n = near ? 5 : 2;
    for (let i = 0; i < n; i++) {
      const s = 1.6 + rnd() * 3.5, q = 1.6 + rnd() * 3;
      const x = x0 + 2 + rnd() * Math.max(0.1, w - s - 4), z = z0 + 2 + rnd() * Math.max(0.1, d - q - 4);
      const h = 1 + rnd() * 2.4;
      const kind = rnd();
      add(kind < 0.55 ? 'metal' : kind < 0.72 ? 'dark' : kind < 0.8 ? 'orange' : 'white', x, x + s, y, y + h, z, z + q);
    }
  };

  const tower = (cx: number, cz: number, w: number, d: number, top: number, far: boolean, near: boolean) => {
    const finish = FACADES[Math.floor(rnd() * FACADES.length)];
    const v = 0.86 + rnd() * 0.14;
    const tint = new Color(v, v, Math.min(1, v + 0.03));
    const off = rnd() * 4;
    const [x0, x1, z0, z1] = [cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2];
    add(finish, x0, x1, STREET_Y, top, z0, z1, tint, off);
    add('roof', x0 - 0.3, x1 + 0.3, top, top + 0.8, z0 - 0.3, z1 + 0.3);
    if (!far) clutter(x0 - 0.3, x1 + 0.3, top + 0.8, z0 - 0.3, z1 + 0.3, near);
    // Coloured storeys on a few buildings.
    if (near && rnd() < 0.3) {
      const y = top - 4 - Math.floor(rnd() * 3) * 3.5;
      add('orange', x0 - 0.12, x1 + 0.12, y, y + 2.4, z0 - 0.12, z1 + 0.12);
    }
    if (top > 45) {
      // Set-back crown and mast on tall towers.
      const k = 0.55 + rnd() * 0.25, h = 6 + rnd() * 18;
      add(finish, cx - (w * k) / 2, cx + (w * k) / 2, top, top + h, cz - (d * k) / 2, cz + (d * k) / 2, tint, off);
      if (rnd() < 0.5) add('grey', cx - 0.4, cx + 0.4, top + h, top + h + 12 + rnd() * 18, cz - 0.4, cz + 0.4);
    } else if (near && rnd() < 0.24) {
      const face = rnd() < 0.5;
      level.signs.push({ x: face ? cx : x1 - 0.4, y: top + 4.2, z: face ? z1 - 0.4 : cz, w: 13, h: 5.2, ry: face ? 0 : Math.PI / 2, art: Math.floor(rnd() * 4) });
    }
  };

  for (let gx = -17; gx <= 19; gx++) {
    for (let gz = -27; gz <= 16; gz++) {
      const cx = gx * BLOCK + 24, cz = gz * BLOCK + 24;
      const out = Math.hypot(Math.max(-60 - cx, cx - 180, 0), Math.max(-500 - cz, cz - 30, 0));
      if (out > 760) continue;
      const lots = out > 260 || rnd() < 0.4 ? 1 : 2;
      for (let i = 0; i < lots; i++) for (let j = 0; j < lots; j++) {
        const size = 40 / lots;
        const w = size - rnd() * size * 0.25, d = size - rnd() * size * 0.25;
        const x = cx + 3 + (lots === 1 ? 0 : (i - 0.5) * 20.5), z = cz + 3 + (lots === 1 ? 0 : (j - 0.5) * 20.5);
        const { d: dist, top } = course(x - w / 2, x + w / 2, z - d / 2, z + d / 2);
        if (dist < 5) continue;
        let height: number;
        if (dist < 26) height = top - 15 - rnd() * 16;
        else if (dist < 75) height = top - 10 + rnd() * rnd() * 34;
        else if (dist < 260) height = -26 + rnd() * rnd() * 92;
        else height = -8 + rnd() * rnd() * 170;
        tower(x, z, w, d, height, dist > 170, dist < 110);
      }
    }
  }

  // A pair of red site cranes as landmarks.
  for (const [x, z, h] of [[64, -330, 62], [-95, -120, 48], [205, -330, 70]]) crane(add, x, z, h);

  for (const [finish, batch] of batches) {
    const mesh = new Mesh(batch.build(), materials[finish]);
    mesh.matrixAutoUpdate = false;
    group.add(mesh);
  }

  const span = BLOCK * 60;
  const street = streetTexture();
  street.repeat.set(60, 60);
  const ground = new Mesh(new PlaneGeometry(span, span), new MeshStandardMaterial({ map: street, roughness: 0.95 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, STREET_Y, 0);
  group.add(ground);
}

function crane(add: (f: Finish, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => void, x: number, z: number, h: number): void {
  for (const a of [-1.2, 1.2]) for (const b of [-1.2, 1.2]) add('red', x + a - 0.2, x + a + 0.2, STREET_Y, h, z + b - 0.2, z + b + 0.2);
  for (let y = STREET_Y + 3; y < h; y += 3.2) {
    for (const s of [-1.2, 1.2]) {
      add('red', x - 1.2, x + 1.2, y, y + 0.22, z + s - 0.1, z + s + 0.1);
      add('red', x + s - 0.1, x + s + 0.1, y, y + 0.22, z - 1.2, z + 1.2);
    }
  }
  add('red', x - 14, x + 44, h, h + 0.4, z - 1, z - 0.7);
  add('red', x - 14, x + 44, h, h + 0.4, z + 0.7, z + 1);
  add('red', x - 14, x + 44, h + 2, h + 2.3, z - 0.15, z + 0.15);
  for (let i = -14; i < 44; i += 2.4) add('red', x + i, x + i + 0.2, h, h + 2.2, z - 0.8, z + 0.8);
  add('grey', x - 14, x - 9, h - 3, h + 0.2, z - 1.4, z + 1.4);
  add('white', x - 1.5, x + 1.5, h - 2.6, h, z - 1.5, z + 1.5);
}
