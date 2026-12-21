import { Vector3 } from 'three';
import type { Box, Cable, Ramp } from './CollisionWorld';
import { CollisionWorld } from './CollisionWorld';

/**
 * The course as plain data: solids, decoration, checkpoints and hints. LevelView draws it.
 * Units are metres, -z is "forward" at the start. Gaps are sized from TUNING: a flat sprint
 * jump carries about 7.5 m, a full wall run about 20 m.
 */

export type Finish =
  | 'roof' | 'white' | 'grey' | 'dark' | 'red' | 'orange' | 'metal' | 'glass'
  | 'bands' | 'punched' | 'curtain' | 'fins';

export interface Solid extends Box { finish: Finish; }

export interface Checkpoint {
  name: string;
  spawn: Vector3;
  yaw: number;
  /** Horizontal area that activates it (once the player is standing there). */
  area: { minX: number; maxX: number; minZ: number; maxZ: number };
  /** Falling below this height sends the player back here. */
  killY: number;
}

export interface Hint { minX: number; maxX: number; minZ: number; maxZ: number; keys: string[]; text: string; }

export interface Pole { a: Vector3; b: Vector3; radius: number; finish: Finish; }
export interface Fan { x: number; y: number; z: number; radius: number; }
export interface Flag { x: number; y: number; z: number; size: number; }
export interface Sign { x: number; y: number; z: number; w: number; h: number; /** Rotation about y. */ ry: number; art: number; }
export interface Decal { x: number; y: number; z: number; w: number; d: number; ry: number; art: 'chevron' | 'finish' | 'line'; }

export interface LevelData {
  world: CollisionWorld;
  solids: Solid[];
  /** Visible boxes without collision: trims, panels, slats. */
  trims: Solid[];
  /** Boxes that get a soft contact shadow where they meet the roof at the given height. */
  contacts: { box: Box; y: number }[];
  ramps: Ramp[];
  cables: Cable[];
  poles: Pole[];
  fans: Fan[];
  flags: Flag[];
  signs: Sign[];
  decals: Decal[];
  checkpoints: Checkpoint[];
  hints: Hint[];
  finish: Box;
  /** Footprints the background city must stay clear of. */
  keepClear: { minX: number; maxX: number; minZ: number; maxZ: number; top: number }[];
}

export const STREET_Y = -78;
const NORTH = 0; // facing -z
const EAST = -Math.PI / 2; // facing +x
const WEST = Math.PI / 2; // facing -x

type Side = 'n' | 's' | 'e' | 'w';
interface Roof { x0: number; x1: number; z0: number; z1: number; y: number; }

class LevelBuilder {
  readonly data: LevelData = {
    world: new CollisionWorld(), solids: [], trims: [], contacts: [], ramps: [], cables: [], poles: [], fans: [],
    flags: [], signs: [], decals: [], checkpoints: [], hints: [], keepClear: [],
    finish: { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 },
  };

  solid(finish: Finish, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, contactY?: number): Solid {
    const box = this.makeBox(finish, x0, x1, y0, y1, z0, z1);
    this.data.solids.push(box);
    this.data.world.addBox(box);
    if (contactY !== undefined) this.data.contacts.push({ box, y: contactY });
    return box;
  }

  trim(finish: Finish, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): void {
    this.data.trims.push(this.makeBox(finish, x0, x1, y0, y1, z0, z1));
  }

  private makeBox(finish: Finish, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number): Solid {
    return {
      finish, minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: y0, maxY: y1, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1),
    };
  }

  /** A whole building with a walkable top. `parapets` lists the sides that get a low wall. */
  building(x0: number, x1: number, z0: number, z1: number, y: number, facade: Finish, parapets = ''): Roof {
    const [a, b, c, d] = [Math.min(x0, x1), Math.max(x0, x1), Math.min(z0, z1), Math.max(z0, z1)];
    const w = this.data.world;
    w.addBox({ minX: a, maxX: b, minY: STREET_Y, maxY: y, minZ: c, maxZ: d });
    this.trim('roof', a, b, y - 0.9, y, c, d);
    this.trim(facade, a + 0.3, b - 0.3, STREET_Y, y - 0.9, c + 0.3, d - 0.3);
    this.data.keepClear.push({ minX: a, maxX: b, minZ: c, maxZ: d, top: y });
    const t = 0.35, h = 0.75;
    const wall = (p: number, q: number, r: number, s: number) => {
      this.solid('white', p, q, y, y + h, r, s, y);
      this.trim('grey', p - 0.05, q + 0.05, y + h, y + h + 0.06, r - 0.05, s + 0.05);
    };
    for (const side of parapets as Iterable<Side>) {
      if (side === 'n') wall(a, b, c, c + t);
      if (side === 's') wall(a, b, d - t, d);
      if (side === 'w') wall(a, a + t, c, d);
      if (side === 'e') wall(b - t, b, c, d);
    }
    return { x0: a, x1: b, z0: c, z1: d, y };
  }

  /** Tall neighbour beside a gap. `face` is the side carrying the runnable red panels. */
  wallTower(x0: number, x1: number, z0: number, z1: number, y: number, face: Side, runY: number): void {
    this.solid('white', x0, x1, runY - 7, y, z0, z1);
    this.trim('grey', x0 - 0.12, x1 + 0.12, y, y + 0.35, z0 - 0.12, z1 + 0.12);
    const b = this.makeBox('punched', x0, x1, STREET_Y, runY - 7, z0, z1);
    this.data.world.addBox(b);
    this.data.trims.push(b);
    this.data.keepClear.push({ minX: b.minX, maxX: b.maxX, minZ: b.minZ, maxZ: b.maxZ, top: y });
    const alongZ = face === 'e' || face === 'w';
    const lo = alongZ ? b.minZ : b.minX;
    const hi = alongZ ? b.maxZ : b.maxX;
    const plane = face === 'e' ? b.maxX : face === 'w' ? b.minX : face === 's' ? b.maxZ : b.minZ;
    const out = face === 'e' || face === 's' ? 1 : -1;
    const n = Math.max(2, Math.round((hi - lo) / 2.6));
    const step = (hi - lo) / n;
    for (let i = 0; i < n; i++) {
      const p = lo + i * step + 0.07;
      const q = lo + (i + 1) * step - 0.07;
      if (alongZ) this.trim('red', plane, plane + out * 0.05, runY + 0.7, runY + 4.3, p, q);
      else this.trim('red', p, q, runY + 0.7, runY + 4.3, plane, plane + out * 0.05);
    }
    // Window columns on the two faces next to the runnable one, so the block reads as a building.
    const [c0, c1] = alongZ ? [b.minX, b.maxX] : [b.minZ, b.maxZ];
    const cols = Math.max(2, Math.floor((c1 - c0 - 1.6) / 2.4));
    const gap = (c1 - c0 - 1.6) / cols;
    for (let i = 0; i < cols; i++) {
      const p = c0 + 0.8 + i * gap + 0.25, q = p + gap - 0.5;
      for (const [at, o] of [[lo, -1], [hi, 1]]) {
        for (let wy = runY - 6; wy + 2.4 < y; wy += 3.4) {
          if (alongZ) {
            this.trim('grey', p - 0.1, q + 0.1, wy - 0.1, wy, at, at + o * 0.14);
            this.trim('glass', p, q, wy, wy + 2.2, at, at + o * 0.03);
          } else {
            this.trim('grey', at, at + o * 0.14, wy - 0.1, wy, p - 0.1, q + 0.1);
            this.trim('glass', at, at + o * 0.03, wy, wy + 2.2, p, q);
          }
        }
      }
    }
    // Rail above the panels, so the surface reads as one continuous line from far away.
    if (alongZ) this.trim('dark', plane, plane + out * 0.09, runY + 4.42, runY + 4.56, lo, hi);
    else this.trim('dark', lo, hi, runY + 4.42, runY + 4.56, plane, plane + out * 0.09);
  }

  /** Ventilation duct hanging low across the way; only a slide fits below. */
  slideDuct(axis: 'x' | 'z', at: number, depth: number, c0: number, c1: number, y: number): void {
    const bottom = y + 1.15;
    const put = (k: 'solid' | 'trim', f: Finish, a0: number, a1: number, y0: number, y1: number, b0: number, b1: number) => {
      if (axis === 'x') this[k](f, a0, a1, y0, y1, b0, b1);
      else this[k](f, b0, b1, y0, y1, a0, a1);
    };
    const a0 = at - depth / 2, a1 = at + depth / 2;
    put('solid', 'red', a0, a1, bottom, y + 2.3, c0, c1);
    put('solid', 'white', a0 + 0.12, a1 - 0.12, y + 2.3, y + 4.3, c0, c1);
    put('trim', 'grey', a0, a1, y + 4.3, y + 4.4, c0 - 0.1, c1 + 0.1);
    for (let c = c0 + 1.5; c < c1; c += 3) {
      put('trim', 'dark', a0 - 0.04, a1 + 0.04, bottom, y + 2.34, c - 0.05, c + 0.05);
      put('trim', 'grey', a0 + 0.06, a1 - 0.06, y + 2.55, y + 4.05, c + 0.4, c + 2.6);
    }
    // Solid cheeks close the way round, so the opening is the obvious route.
    for (const [p, q] of [[c0 - 1.6, c0], [c1, c1 + 1.6]]) {
      const s = axis === 'x' ? this.solid('white', a0 - 0.5, a1 + 0.5, y, y + 4.4, p, q, y) : this.solid('white', p, q, y, y + 4.4, a0 - 0.5, a1 + 0.5, y);
      this.trim('grey', s.minX - 0.06, s.maxX + 0.06, s.maxY, s.maxY + 0.1, s.minZ - 0.06, s.maxZ + 0.06);
    }
    this.data.contacts.push({ box: axis === 'x'
      ? { minX: a0, maxX: a1, minY: y, maxY: y + 1, minZ: c0, maxZ: c1 }
      : { minX: c0, maxX: c1, minY: y, maxY: y + 1, minZ: a0, maxZ: a1 }, y });
  }

  /** Low red box to vault. */
  hurdle(x0: number, x1: number, z0: number, z1: number, y: number, h = 1): void {
    const b = this.solid('red', x0, x1, y, y + h, z0, z1, y);
    this.trim('dark', b.minX - 0.03, b.maxX + 0.03, y, y + 0.12, b.minZ - 0.03, b.maxZ + 0.03);
    this.trim('white', b.minX - 0.05, b.maxX + 0.05, y + h - 0.005, y + h + 0.035, b.minZ - 0.05, b.maxZ + 0.05);
  }

  ac(x: number, z: number, y: number, w = 2.2, d = 1.6, h = 1.2): void {
    const b = this.solid('metal', x - w / 2, x + w / 2, y + 0.15, y + h, z - d / 2, z + d / 2, y);
    this.trim('dark', b.minX + 0.12, b.maxX - 0.12, y, y + 0.15, b.minZ + 0.12, b.maxZ - 0.12);
    for (let i = 0; i < 4; i++) this.trim('dark', b.minX - 0.02, b.maxX + 0.02, y + 0.35 + i * 0.18, y + 0.42 + i * 0.18, b.minZ + 0.15, b.maxZ - 0.15);
    const n = Math.max(1, Math.round(w / d));
    for (let i = 0; i < n; i++) this.data.fans.push({ x: b.minX + (w * (i + 0.5)) / n, y: y + h, z, radius: Math.min(w / n, d) * 0.4 });
  }

  /** Stair hut with a coloured door facing `face`. */
  hut(x0: number, x1: number, z0: number, z1: number, y: number, face: Side, door: Finish = 'red', h = 3.1): void {
    const b = this.solid('white', x0, x1, y, y + h, z0, z1, y);
    this.trim('grey', b.minX - 0.15, b.maxX + 0.15, y + h, y + h + 0.18, b.minZ - 0.15, b.maxZ + 0.15);
    const alongZ = face === 'e' || face === 'w';
    const c = alongZ ? (b.minZ + b.maxZ) / 2 : (b.minX + b.maxX) / 2;
    const plane = face === 'e' ? b.maxX : face === 'w' ? b.minX : face === 's' ? b.maxZ : b.minZ;
    const o = face === 'e' || face === 's' ? 1 : -1;
    const slab = (f: Finish, p: number, q: number, y0: number, y1: number, t: number) =>
      alongZ ? this.trim(f, plane, plane + o * t, y0, y1, p, q) : this.trim(f, p, q, y0, y1, plane, plane + o * t);
    slab('grey', c - 0.68, c + 0.68, y, y + 2.35, 0.05);
    slab(door, c - 0.55, c + 0.55, y + 0.03, y + 2.22, 0.09);
    slab('dark', c + 0.32, c + 0.44, y + 1, y + 1.14, 0.15);
    slab('grey', c - 0.95, c + 0.95, y + 2.5, y + 2.6, 0.7);
  }

  skylight(x: number, z: number, y: number, w: number, d: number): void {
    this.solid('white', x - w / 2, x + w / 2, y, y + 0.32, z - d / 2, z + d / 2, y);
    this.trim('glass', x - w / 2 + 0.12, x + w / 2 - 0.12, y + 0.32, y + 0.36, z - d / 2 + 0.12, z + d / 2 - 0.12);
    for (let i = 1; i < 4; i++) this.trim('grey', x - w / 2 + (w * i) / 4 - 0.03, x - w / 2 + (w * i) / 4 + 0.03, y + 0.32, y + 0.4, z - d / 2, z + d / 2);
  }

  pole(ax: number, ay: number, az: number, bx: number, by: number, bz: number, radius: number, finish: Finish): void {
    this.data.poles.push({ a: new Vector3(ax, ay, az), b: new Vector3(bx, by, bz), radius, finish });
  }

  antenna(x: number, z: number, y: number, h: number): void {
    this.pole(x, y, z, x, y + h, z, 0.05, 'grey');
    for (let i = 0; i < 3; i++) this.pole(x - 0.5 + i * 0.1, y + h * (0.6 + i * 0.13), z, x + 0.5 - i * 0.1, y + h * (0.6 + i * 0.13), z, 0.025, 'grey');
  }

  flag(x: number, z: number, y: number, h = 3.4): void {
    this.pole(x, y, z, x, y + h, z, 0.04, 'white');
    this.data.flags.push({ x, y: y + h - 0.45, z, size: 1.1 });
  }

  /** Open railing between two points at roof height; stops the player like a low wall. */
  railing(x0: number, z0: number, x1: number, z1: number, y: number, finish: Finish = 'white'): void {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const n = Math.max(1, Math.round(len / 2));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n, z = z0 + ((z1 - z0) * i) / n;
      this.pole(x, y, z, x, y + 1.05, z, 0.035, finish);
    }
    for (const h of [0.55, 1.05]) this.pole(x0, y + h, z0, x1, y + h, z1, 0.03, finish);
    this.data.world.addBox({
      minX: Math.min(x0, x1) - 0.05, maxX: Math.max(x0, x1) + 0.05, minY: y, maxY: y + 1.08,
      minZ: Math.min(z0, z1) - 0.05, maxZ: Math.max(z0, z1) + 0.05,
    });
  }

  /** Kicker ramp; the solid core below the surface keeps it from being entered from the side. */
  ramp(axis: 'x' | 'z', sign: 1 | -1, x0: number, x1: number, z0: number, z1: number, y: number, rise: number): void {
    const r: Ramp = {
      axis, sign, minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minY: y, maxY: y + rise, minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1),
    };
    this.data.ramps.push(r);
    this.data.world.ramps.push(r);
    this.data.contacts.push({ box: r, y });
    const n = 12;
    const lo = axis === 'x' ? r.minX : r.minZ;
    const len = axis === 'x' ? r.maxX - r.minX : r.maxZ - r.minZ;
    for (let i = 1; i < n; i++) {
      // Step i sits fully below the slope above it.
      const from = sign > 0 ? lo + (len * i) / n : lo;
      const to = sign > 0 ? lo + len : lo + len - (len * i) / n;
      const top = y + (rise * i) / n - 0.02;
      this.data.world.addBox(axis === 'x' ? { ...r, minX: from, maxX: to, maxY: top } : { ...r, minZ: from, maxZ: to, maxY: top });
    }
  }

  sign(x: number, y: number, z: number, w: number, h: number, ry: number, art: number): void {
    this.data.signs.push({ x, y, z, w, h, ry, art });
  }

  /** Red-tipped launch edge plus a chevron pointing the way. `yaw` is the travel direction. */
  launch(x: number, z: number, y: number, yaw: number, width = 4): void {
    const alongZ = Math.abs(Math.cos(yaw)) > 0.5;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (alongZ) this.trim('red', x - width / 2, x + width / 2, y - 0.3, y + 0.025, z, z - fz * 0.45);
    else this.trim('red', x, x - fx * 0.45, y - 0.3, y + 0.025, z - width / 2, z + width / 2);
    this.data.decals.push({ x: x - fx * 3.2, y: y + 0.02, z: z - fz * 3.2, w: 1.7, d: 2.6, ry: yaw, art: 'chevron' });
  }

  checkpoint(name: string, roof: Roof, x: number, z: number, yaw: number, killY = roof.y - 11): void {
    this.data.checkpoints.push({
      name, spawn: new Vector3(x, roof.y, z), yaw, killY,
      area: { minX: roof.x0 - 0.4, maxX: roof.x1 + 0.4, minZ: roof.z0 - 0.4, maxZ: roof.z1 + 0.4 },
    });
  }

  hint(x0: number, x1: number, z0: number, z1: number, keys: string[], text: string): void {
    this.data.hints.push({ minX: Math.min(x0, x1), maxX: Math.max(x0, x1), minZ: Math.min(z0, z1), maxZ: Math.max(z0, z1), keys, text });
  }
}

export function buildLevel(): LevelData {
  const b = new LevelBuilder();

  // --- 1. First steps: run, vault, slide, short gap (heading north, -z) --------------------
  const start = b.building(-11, 11, -46, 14, 0, 'bands', 'sew');
  b.checkpoint('Start', start, 0, 9, NORTH);
  b.hut(-9.5, -5.5, 6, 11, 0, 'e');
  b.hurdle(-4, 4, -13, -12, 0);
  b.railing(-10.6, -12.5, -4, -12.5, 0);
  b.railing(4, -12.5, 10.6, -12.5, 0);
  b.slideDuct('z', -28.5, 1.6, -5.5, 5.5, 0);
  b.railing(-10.6, -28.5, -7.1, -28.5, 0);
  b.railing(7.1, -28.5, 10.6, -28.5, 0);
  b.ac(8, 3, 0); b.ac(8, -0.5, 0);
  b.skylight(-7.4, -4, 0, 3.4, 5);
  b.skylight(7.4, -20, 0, 3.4, 5);
  b.ac(-8, -36, 0, 3.6, 1.7);
  b.antenna(9.6, 11.8, 0, 7);
  b.flag(-10.2, -45, 0); b.flag(10.2, -45, 0);
  b.launch(0, -46, 0, NORTH);
  b.hint(-11, 11, 2, 14, ['W', 'Shift'], 'Run and sprint');
  b.hint(-11, 11, -13, 1, ['E'], 'Vault the red barrier');
  b.hint(-11, 11, -30, -14, ['C', 'Ctrl'], 'Slide under the duct');
  b.hint(-11, 11, -47, -31, ['Space'], 'Hold to jump the gap');

  // --- 2. Rooftop jumps --------------------------------------------------------------------
  const kicker = b.building(-9, 9, -78, -50, -0.5, 'curtain', 'ew');
  b.checkpoint('First gap', kicker, 0, -54, NORTH);
  b.ramp('z', -1, -1.7, 1.7, -70.5, -77.6, -0.5, 1.5);
  b.hut(4.6, 8.2, -68, -62, -0.5, 'w', 'orange');
  b.ac(-6.6, -60, -0.5); b.ac(-6.6, -63.4, -0.5);
  b.skylight(-5.6, -72, -0.5, 2.8, 5);
  b.hint(-9, 9, -78, -58, ['Space'], 'Jump off the ramp at full speed');

  b.building(-8, 11, -110, -86, 0, 'punched', 'ew');
  b.ac(6, -92, 0, 3.6, 1.7); b.ac(-5.8, -100, 0);
  b.antenna(9.2, -88, 0, 6);
  b.hut(5.5, 10, -108, -102, 0, 'w', 'orange');
  b.launch(0, -110, 0, NORTH);

  // One floor up: the jump ends in a ledge pull-up unless it is taken at full speed.
  b.building(-9, 13, -142, -115.2, 1.5, 'bands', 'nw');
  b.trim('red', -2, 2, 1.2, 1.53, -115.7, -115.16);
  b.hut(-8, -3, -140, -134, 1.5, 's');
  b.sign(-2.4, 5.6, -139.2, 9, 3.6, 0, 0);
  b.pole(-5.5, 1.5, -139.6, -5.5, 5, -139.6, 0.09, 'grey'); b.pole(1, 1.5, -139.6, 1, 5, -139.6, 0.09, 'grey');
  b.ac(9, -119, 1.5);
  b.data.decals.push({ x: 4, y: 1.52, z: -129, w: 1.7, d: 2.6, ry: EAST, art: 'chevron' });
  b.launch(13, -129, 1.5, EAST);
  b.hint(-8, 11, -111, -98, ['Space'], 'Reach the ledge and hold W to climb');
  b.hint(-9, 13, -142, -116, ['Mouse'], 'Turn right, follow the red edge');

  b.building(18.6, 44, -140, -120, 0.6, 'fins', 'ns');
  b.ac(26, -123.5, 0.6, 3.6, 1.7); b.ac(34, -123.5, 0.6);
  b.hut(24, 29, -139, -135, 0.6, 's', 'orange');
  b.flag(43, -139.2, 0.6); b.flag(43, -120.8, 0.6);

  // Narrow bridge.
  b.solid('white', 44, 62, 0.25, 0.6, -130, -128);
  b.trim('red', 44, 62, 0.3, 0.63, -130.06, -129.88);
  b.trim('red', 44, 62, 0.3, 0.63, -128.12, -127.94);
  for (let x = 47; x < 62; x += 4) {
    b.pole(x, 0.25, -129.8, x + 2, -1.6, -129.8, 0.06, 'grey'); b.pole(x + 2, -1.6, -129.8, x + 4, 0.25, -129.8, 0.06, 'grey');
    b.pole(x, 0.25, -128.2, x + 2, -1.6, -128.2, 0.06, 'grey'); b.pole(x + 2, -1.6, -128.2, x + 4, 0.25, -128.2, 0.06, 'grey');
  }
  b.data.keepClear.push({ minX: 44, maxX: 62, minZ: -130, maxZ: -128, top: 0 });

  // --- 3. Low ventilation: chained slides (heading east, +x) -------------------------------
  const vents = b.building(62, 118, -142, -116, 0.6, 'curtain', 'ns');
  b.checkpoint('Vent field', vents, 65, -129, EAST);
  b.slideDuct('x', 77, 1.6, -134, -124, 0.6);
  b.slideDuct('x', 92, 4.2, -134, -124, 0.6);
  b.slideDuct('x', 107, 1.6, -134, -124, 0.6);
  for (const x of [77, 92, 107]) { b.railing(x, -141.6, x, -135.6, 0.6); b.railing(x, -122.4, x, -116.4, 0.6); }
  // Pipe runs link the ducts and draw the eye along the lane.
  for (const z of [-134.8, -123.2]) {
    b.pole(78.3, 2.6, z, 89.4, 2.6, z, 0.22, 'metal'); b.pole(94.6, 2.6, z, 105.7, 2.6, z, 0.22, 'metal');
    b.pole(78.3, 3.2, z, 89.4, 3.2, z, 0.13, 'red'); b.pole(94.6, 3.2, z, 105.7, 3.2, z, 0.13, 'red');
  }
  b.ac(84, -138.5, 0.6, 3.6, 1.7); b.ac(99, -138.5, 0.6, 3.6, 1.7); b.ac(84, -119.5, 0.6); b.ac(99, -119.5, 0.6);
  b.hut(64, 68, -141, -136, 0.6, 'e', 'orange');
  b.launch(118, -129, 0.6, EAST);
  b.hint(62, 105, -142, -116, ['Shift', 'C'], 'Sprint, slide, release, repeat');

  // --- 4. Wall run (heading north again) ---------------------------------------------------
  const wallA = b.building(124, 151, -147, -116, -0.6, 'bands', 'es');
  b.checkpoint('Red wall', wallA, 137, -124, NORTH);
  b.hut(144, 149, -128, -121, -0.6, 'w', 'orange');
  b.ac(127.5, -142, -0.6, 3.6, 1.7);
  b.flag(125, -146, -0.6);
  b.wallTower(141, 156, -164.5, -148.2, 7, 'w', -0.6);
  b.launch(139.4, -147, -0.6, NORTH, 3);
  b.data.decals.push({ x: 137.6, y: -0.58, z: -131, w: 1.7, d: 2.6, ry: NORTH, art: 'chevron' });
  b.hint(124, 151, -164, -126, ['Shift', 'Space'], 'Jump alongside the red wall, Space again to leave it');

  b.building(124, 151, -188, -166, -0.6, 'punched', 'e');
  b.ac(147, -172, -0.6); b.ac(147, -176, -0.6);
  b.skylight(143.5, -182, -0.6, 3, 5);
  b.wallTower(118, 132.6, -203.5, -189.2, 7, 'e', -0.6);
  b.launch(134.2, -188, -0.6, NORTH, 3);
  b.data.decals.push({ x: 136, y: -0.58, z: -175, w: 1.7, d: 2.6, ry: 0.3, art: 'chevron' });

  // --- 5. Combination (heading west, -x) ---------------------------------------------------
  const combo = b.building(124, 151, -228, -205, -0.6, 'curtain', 'ne');
  b.checkpoint('Crosswind', combo, 138, -214, WEST);
  b.sign(137, 3.6, -227.2, 11, 4.4, 0, 1);
  b.pole(132.5, -0.6, -227.6, 132.5, 3, -227.6, 0.1, 'grey'); b.pole(141.5, -0.6, -227.6, 141.5, 3, -227.6, 0.1, 'grey');
  b.hurdle(130.5, 131.5, -218, -210, -0.6);
  b.railing(131, -227.6, 131, -218, -0.6);
  b.launch(124, -214, -0.6, WEST);
  b.ac(147, -224, -0.6);
  b.hint(124, 151, -228, -205, ['E', 'Space'], 'Vault, then jump');

  b.building(92, 118, -228, -204, 0, 'bands', 'ns');
  b.slideDuct('x', 106, 1.8, -219, -209, 0);
  b.railing(106, -227.6, 106, -220.6, 0); b.railing(106, -207.4, 106, -204.4, 0);
  b.ac(114, -224, 0); b.ac(97, -207.5, 0);
  b.wallTower(75.6, 90.4, -232, -216.2, 8, 's', 0);
  b.launch(92, -214.7, 0, WEST, 3);

  b.building(60, 74, -228, -204, 0.4, 'punched', 's');
  b.ac(70, -207, 0.4); b.ac(66.5, -207, 0.4);
  // Upper storey: jump and pull up.
  b.building(44, 60, -228, -204, 3.4, 'punched', 'ns');
  b.trim('red', 59.9, 60.06, 3.02, 3.42, -219, -210);
  b.trim('red', 59.6, 60.06, 3.4, 3.43, -219, -210);
  b.hurdle(51.5, 52.5, -219, -210, 3.4);
  b.railing(52, -227.6, 52, -219, 3.4); b.railing(52, -210, 52, -204.4, 3.4);
  b.antenna(56, -226, 3.4, 8); b.ac(48, -225, 3.4);
  b.launch(44, -214.5, 3.4, WEST);
  b.hint(58, 78, -228, -204, ['Space', 'W'], 'Jump and hold W to climb the ledge');

  b.building(17, 37.5, -228, -204, 1.4, 'curtain', 'ns');
  b.ac(31, -224, 1.4, 3.6, 1.7); b.hut(24, 29, -208.6, -204.8, 1.4, 'n', 'orange', 2.8);
  b.launch(17, -214.6, 1.4, WEST, 3);
  b.data.decals.push({ x: 27, y: 1.42, z: -214.4, w: 1.7, d: 2.6, ry: WEST, art: 'chevron' });
  b.hint(8, 34, -228, -204, ['Space'], 'Wall to wall: jump off the first, catch the second');
  b.wallTower(5, 15.6, -232, -216.2, 9, 's', 1.4);
  b.wallTower(-5, 5, -212.7, -196, 9, 'n', 1.4);

  // --- 6. Cable and final sprint (heading north) -------------------------------------------
  const tower = b.building(-34, -6.5, -241, -200, 1.4, 'fins', 'sw');
  b.checkpoint('Cable tower', tower, -12, -214, WEST, -24);
  latticeTower(b, -20, -224, 1.4, 8.3);
  b.ramp('z', -1, -21.6, -18.4, -231, -238.5, 1.4, 1.9);
  const cable: Cable = { ax: -20, ay: 8.9, az: -224, bx: -20, by: -6.2, bz: -312 };
  b.data.cables.push(cable);
  b.data.world.cables.push(cable);
  b.data.decals.push({ x: -20, y: 1.42, z: -217, w: 1.7, d: 2.6, ry: NORTH, art: 'chevron' });
  b.ac(-30, -206, 1.4, 3.6, 1.7); b.ac(-30, -210, 1.4, 3.6, 1.7);
  b.hut(-33, -28, -236, -229, 1.4, 'e', 'orange');
  b.flag(-33, -240.2, 1.4); b.flag(-8, -240.2, 1.4);
  b.hint(-34, -6.5, -241, -200, ['Space'], 'Up the ramp and grab the red cable');

  const drop = b.building(-32, -8, -336, -300, -10.4, 'bands', 'ew');
  b.checkpoint('Touchdown', drop, -20, -317, NORTH);
  b.pole(-23, -10.4, -313.5, -23, -5.6, -313.5, 0.14, 'red'); b.pole(-17, -10.4, -313.5, -17, -5.6, -313.5, 0.14, 'red');
  b.pole(-23, -5.6, -313.5, -17, -5.6, -313.5, 0.14, 'red'); b.pole(-20, -5.6, -313.5, -20, -6.2, -312, 0.06, 'red');
  for (const x of [-23, -17]) b.data.world.addBox({ minX: x - 0.15, maxX: x + 0.15, minY: -10.4, maxY: -5.5, minZ: -313.65, maxZ: -313.35 });
  b.hut(-31, -27, -326, -319, -10.4, 'e', 'orange'); b.ac(-11, -322, -10.4); b.ac(-11, -326, -10.4);
  b.launch(-20, -336, -10.4, NORTH);

  b.building(-31, -9, -366, -342, -11, 'curtain', 'ew');
  b.hurdle(-24.5, -15.5, -354, -353, -11);
  b.railing(-30.6, -353.5, -24.5, -353.5, -11); b.railing(-15.5, -353.5, -9.4, -353.5, -11);
  b.skylight(-12.5, -347.5, -11, 3, 5); b.ac(-27.5, -360, -11);
  b.launch(-20, -366, -11, NORTH);

  b.building(-32, -8, -398, -372, -11.6, 'punched', 'ew');
  b.slideDuct('z', -385, 1.8, -25, -15, -11.6);
  b.railing(-31.6, -385, -26.6, -385, -11.6); b.railing(-13.4, -385, -8.4, -385, -11.6);
  b.ac(-11.5, -376, -11.6); b.ac(-28.5, -392, -11.6);
  b.launch(-20, -398, -11.6, NORTH);

  b.building(-30, -10, -430, -404, -12.2, 'fins', 'ew');
  b.ramp('z', -1, -21.9, -18.1, -422, -429.6, -12.2, 1.6);
  b.flag(-29, -429, -12.2); b.flag(-11, -429, -12.2);
  b.ac(-13, -410, -12.2); b.ac(-27, -414, -12.2, 3.6, 1.7);

  b.building(-36, -4, -486, -438.8, -14, 'bands', 'new');
  finishGate(b, -20, -466, -14);
  b.hut(-34, -28, -484, -478, -14, 's'); b.ac(-8, -478, -14, 3.6, 1.7);
  b.hint(-32, -8, -336, -300, ['Shift'], 'Last stretch. Hold your speed');
  return b.data;
}


/** Red lattice mast that carries the cable. Its legs straddle the running lane. */
function latticeTower(b: LevelBuilder, x: number, z: number, y: number, h: number): void {
  const r = 2.3;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.solid('red', x + sx * r - 0.16, x + sx * r + 0.16, y, y + h, z + sz * 1.3 - 0.16, z + sz * 1.3 + 0.16, y);
    b.trim('dark', x + sx * r - 0.32, x + sx * r + 0.32, y, y + 0.12, z + sz * 1.3 - 0.32, z + sz * 1.3 + 0.32);
  }
  for (const ly of [3.4, 5.8, h]) {
    for (const sz of [-1, 1]) b.trim('red', x - r, x + r, y + ly - 0.12, y + ly + 0.12, z + sz * 1.3 - 0.1, z + sz * 1.3 + 0.1);
    for (const sx of [-1, 1]) b.trim('red', x + sx * r - 0.1, x + sx * r + 0.1, y + ly - 0.12, y + ly + 0.12, z - 1.3, z + 1.3);
  }
  for (const sz of [-1, 1]) {
    b.pole(x - r, y + 3.4, z + sz * 1.3, x + r, y + 5.8, z + sz * 1.3, 0.06, 'red');
    b.pole(x + r, y + 5.8, z + sz * 1.3, x - r, y + h, z + sz * 1.3, 0.06, 'red');
  }
  b.trim('red', x - 0.3, x + 0.3, y + h - 1, y + h + 0.1, z - 1.45, z + 1.45);
  b.solid('red', x + r + 0.16, x + r + 0.6, y + 0.7, y + 2.3, z - 0.6, z + 0.6);
  for (let i = 0; i < 6; i++) b.trim('dark', x + r + 0.2, x + r + 0.62, y + 1 + i * 0.18, y + 1.06 + i * 0.18, z - 0.4, z + 0.4);
}

function finishGate(b: LevelBuilder, x: number, z: number, y: number): void {
  const r = 4;
  for (const s of [-1, 1]) {
    b.solid('red', x + s * r - 0.4, x + s * r + 0.4, y, y + 5.6, z - 0.4, z + 0.4, y);
    b.flag(x + s * (r + 1.6), z, y, 5);
    b.flag(x + s * (r + 3.2), z, y, 4.4);
  }
  b.trim('red', x - r - 0.4, x + r + 0.4, y + 4.4, y + 5.6, z - 0.4, z + 0.4);
  b.data.decals.push({ x, y: y + 5, z: z + 0.42, w: 6, d: 0.95, ry: 0, art: 'finish' });
  b.trim('red', x - r, x + r, y, y + 0.02, z - 0.5, z + 0.5);
  b.data.finish = { minX: x - 16, maxX: x + 16, minY: y - 1, maxY: y + 12, minZ: z - 20, maxZ: z };
}
