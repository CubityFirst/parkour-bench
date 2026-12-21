import { Vector2 } from 'three';
import type { CollisionWorld } from './CollisionWorld.ts';
import type { Paint } from './GeometryBatcher.ts';
import { rectangle } from './GeometryBatcher.ts';
import { STREET_LEVEL, LevelBuilder } from './LevelBuilder.ts';
import type { TowerSpec } from './LevelBuilder.ts';
import { STYLE } from './Level.ts';
import type { StreetGrid } from './Materials.ts';
import { PAINT as P } from './palette.ts';
import * as prop from './Props.ts';
import { seededRandom } from './Textures.ts';

interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

/** Layout of the streets. The avenue is the canyon the cable crosses. */
export const STREETS: StreetGrid = {
  pitch: 78,
  width: 15,
  offset: new Vector2(-31, 28),
  avenue: new Vector2(-373, -317),
};

const RADIUS = 1750;
const CENTRE = { x: 45, z: -190 };

/** Groups of tall towers that give the skyline its shape. */
const DOWNTOWNS = [
  { x: -260, z: -980, spread: 300, height: 250 },
  { x: 420, z: -900, spread: 230, height: 190 },
  { x: 760, z: -150, spread: 260, height: 170 },
  { x: -820, z: -420, spread: 250, height: 185 },
  { x: 260, z: 640, spread: 260, height: 160 },
];

const TINTS = [0xf0f2f2, 0xe7ecee, 0xf3f1ec, 0xdde4e8, 0xeef1f1, 0xe2e7ea];
const ROOF: Paint = { color: 0xe9edee, rough: 0.9 };

/**
 * Fills the map with everything that is scenery: neighbouring blocks, distant
 * towers, landmarks. The course's own buildings are passed in and left alone.
 */
export class CityGenerator {
  readonly builder = new LevelBuilder(420);
  private readonly random = seededRandom(20461);
  private readonly reserved: Rect[] = [];
  private readonly course: Rect;
  private readonly world: CollisionWorld;

  constructor(towers: readonly TowerSpec[], world: CollisionWorld) {
    this.world = world;
    const box: Rect = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
    for (const t of towers) {
      this.reserved.push({ x0: t.x0 - 7, x1: t.x1 + 7, z0: t.z0 - 7, z1: t.z1 + 7 });
      box.x0 = Math.min(box.x0, t.x0);
      box.x1 = Math.max(box.x1, t.x1);
      box.z0 = Math.min(box.z0, t.z0);
      box.z1 = Math.max(box.z1, t.z1);
    }
    this.course = box;
  }

  generate(): LevelBuilder {
    this.landmarks();
    this.neighbours();
    const { pitch, width, offset } = STREETS;
    const n = Math.ceil(RADIUS / pitch);
    for (let i = -n; i <= n; i++) {
      for (let j = -n; j <= n; j++) {
        // Streets run through the grid lines; blocks sit between them.
        const cx = offset.x + (i + 0.5) * pitch;
        const cz = offset.y + (j + 0.5) * pitch - 3 * pitch;
        const distance = Math.hypot(cx - CENTRE.x, cz - CENTRE.z);
        if (distance > RADIUS) continue;
        const half = (pitch - width) / 2 - 2.5;
        this.cityBlock({ x0: cx - half, x1: cx + half, z0: cz - half, z1: cz + half }, distance);
      }
    }
    return this.builder;
  }

  private pick<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }

  private range(lo: number, hi: number): number {
    return lo + this.random() * (hi - lo);
  }

  /** Distance from a rectangle to the nearest course building. */
  private clearance(r: Rect): number {
    let best = Infinity;
    for (const c of this.reserved) {
      const dx = Math.max(c.x0 - r.x1, r.x0 - c.x1, 0);
      const dz = Math.max(c.z0 - r.z1, r.z0 - c.z1, 0);
      best = Math.min(best, Math.hypot(dx, dz));
    }
    return best;
  }

  private blocked(r: Rect): boolean {
    if (r.z0 < STREETS.avenue.y + 3 && r.z1 > STREETS.avenue.x - 3) return true;
    return this.clearance(r) <= 0;
  }

  /** Splits a block into one to four plots and builds on each. */
  private cityBlock(block: Rect, distance: number): void {
    const plots: Rect[] = [];
    const roll = this.random();
    const gap = 3;
    const mx = block.x0 + (block.x1 - block.x0) * this.range(0.38, 0.62);
    const mz = block.z0 + (block.z1 - block.z0) * this.range(0.38, 0.62);
    if (distance > 900 ? roll < 0.6 : roll < 0.22) {
      plots.push(block);
    } else if (roll < 0.6) {
      plots.push({ ...block, x1: mx - gap / 2 }, { ...block, x0: mx + gap / 2 });
    } else {
      plots.push(
        { x0: block.x0, x1: mx - gap / 2, z0: block.z0, z1: mz - gap / 2 },
        { x0: mx + gap / 2, x1: block.x1, z0: block.z0, z1: mz - gap / 2 },
        { x0: block.x0, x1: mx - gap / 2, z0: mz + gap / 2, z1: block.z1 },
        { x0: mx + gap / 2, x1: block.x1, z0: mz + gap / 2, z1: block.z1 },
      );
    }
    for (const plot of plots) {
      if (!this.blocked(plot)) this.plot(plot, distance);
      else this.trimmed(plot, distance);
    }
  }

  /** A plot that overlaps the course may still have a usable strip beside it. */
  private trimmed(plot: Rect, distance: number): void {
    const options: Rect[] = [];
    for (let k = 1; k <= 3; k++) {
      const fx = ((plot.x1 - plot.x0) * k) / 4;
      const fz = ((plot.z1 - plot.z0) * k) / 4;
      options.push({ ...plot, x0: plot.x0 + fx }, { ...plot, x1: plot.x1 - fx }, { ...plot, z0: plot.z0 + fz }, { ...plot, z1: plot.z1 - fz });
    }
    const usable = options
      .filter((r) => Math.min(r.x1 - r.x0, r.z1 - r.z0) >= 13 && !this.blocked(r))
      .sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0));
    if (usable[0]) this.plot(usable[0], distance);
  }

  private plot(r: Rect, distance: number): void {
    const near = this.clearance(r);
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    let top: number;
    if (near < 95) {
      // Close to the course, roofs stay well below it so the view stays open and
      // a wrong landing is obviously a fall. A few taller ones stand on the
      // side away from the sun, where they cannot shade the route.
      const local = cz < -340 ? -34 : -19;
      const east = cx > this.course.x1 - 8 && cz < this.course.z1 - 20;
      top = east && this.random() < 0.45 ? this.range(8, 38) : local - this.random() ** 1.6 * 34;
    } else {
      top = -52 + this.random() ** 2 * 66;
      for (const d of DOWNTOWNS) {
        const k = Math.exp(-(((cx - d.x) ** 2 + (cz - d.z) ** 2) / (2 * d.spread ** 2)));
        top += k * d.height * (0.25 + 0.85 * this.random());
      }
    }
    this.building(r, top, near, distance);
  }

  private building(r: Rect, top: number, near: number, distance: number): void {
    const { batch } = this.builder;
    const tall = top > 45;
    const look = {
      style: tall
        ? this.pick([STYLE.glass, STYLE.glass, STYLE.fins, STYLE.lattice, STYLE.ribbon])
        : this.pick([STYLE.ribbon, STYLE.ribbon, STYLE.grid, STYLE.grid, STYLE.fins, STYLE.glass, STYLE.lattice]),
      seed: this.random() * 0.98,
      tint: this.pick(TINTS),
      accent: this.random() < 0.28 ? 0.6 : 0,
    };
    const w = r.x1 - r.x0;
    const d = r.z1 - r.z0;
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    if (near < 45) this.addSolid(r, top);

    if (tall && this.random() < 0.55) {
      // Podium with a slimmer tower, often with one more setback.
      const podium = Math.min(top - 20, this.range(-55, -20));
      batch.walls('facade', look, rectangle(r.x0, r.x1, r.z0, r.z1), STREET_LEVEL, podium);
      batch.cap('roof', ROOF, rectangle(r.x0, r.x1, r.z0, r.z1), podium);
      let hw = (w / 2) * this.range(0.55, 0.78);
      let hd = (d / 2) * this.range(0.55, 0.78);
      const shoulder = this.random() < 0.6 ? podium + (top - podium) * this.range(0.55, 0.85) : top;
      batch.walls('facade', look, rectangle(-hw, hw, -hd, hd), podium, shoulder, { cx, cz });
      batch.cap('roof', ROOF, rectangle(-hw, hw, -hd, hd), shoulder, cx, cz);
      if (shoulder < top) {
        hw *= 0.72;
        hd *= 0.72;
        batch.walls('facade', look, rectangle(-hw, hw, -hd, hd), shoulder, top, { cx, cz });
        batch.cap('roof', ROOF, rectangle(-hw, hw, -hd, hd), top, cx, cz);
      }
      if (this.random() < 0.5) this.builder.tube(P.steel, [cx, top, cz], [cx, top + this.range(14, 40), cz], 0.8, 6, 0.15);
      return;
    }

    batch.walls('facade', look, rectangle(r.x0, r.x1, r.z0, r.z1), STREET_LEVEL, top);
    batch.cap('roof', ROOF, rectangle(r.x0, r.x1, r.z0, r.z1), top);
    if (distance < 620) this.roofRim(r, top);
    this.roofClutter(r, top, near, distance);
  }

  private addSolid(r: Rect, top: number): void {
    this.world.add({
      x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, sx: r.x1 - r.x0, sz: r.z1 - r.z0, bottom: STREET_LEVEL, top, tag: 'city',
    });
  }

  /** Parapet and cornice band, unbevelled: these are only seen from afar. */
  private roofRim(r: Rect, top: number): void {
    const { batch } = this.builder;
    const h = 1.3;
    const t = 0.5;
    const y = top - 0.2;
    const o = 0.18;
    batch.box('wall', P.white, (r.x0 + r.x1) / 2, y, r.z0 + t / 2 - o, r.x1 - r.x0 + o * 2, h, t, 0);
    batch.box('wall', P.white, (r.x0 + r.x1) / 2, y, r.z1 - t / 2 + o, r.x1 - r.x0 + o * 2, h, t, 0);
    batch.box('wall', P.white, r.x0 + t / 2 - o, y, (r.z0 + r.z1) / 2, t, h, r.z1 - r.z0 - t, 0);
    batch.box('wall', P.white, r.x1 - t / 2 + o, y, (r.z0 + r.z1) / 2, t, h, r.z1 - r.z0 - t, 0);
  }

  private roofClutter(r: Rect, top: number, near: number, distance: number): void {
    const b = this.builder;
    const w = r.x1 - r.x0;
    const d = r.z1 - r.z0;
    const spot = (margin: number): [number, number] => [
      this.range(r.x0 + margin, r.x1 - margin), this.range(r.z0 + margin, r.z1 - margin),
    ];
    if (distance > 1000 || Math.min(w, d) < 13) return;

    // Lift house.
    const hw = this.range(4, Math.min(9, w * 0.4));
    const hd = this.range(4, Math.min(9, d * 0.4));
    const [hx, hz] = spot(Math.max(hw, hd) / 2 + 1.2);
    const hh = this.range(2.6, 5);
    b.batch.box('wall', P.plaster, hx, top + hh / 2, hz, hw, hh, hd, 0);
    b.batch.box('wall', P.white, hx, top + hh + 0.12, hz, hw + 0.6, 0.24, hd + 0.6, 0);
    if (distance > 560) return;

    const units = Math.floor(this.range(2, 6));
    for (let i = 0; i < units; i++) {
      const [x, z] = spot(2.6);
      const s = this.range(1.6, 3.6);
      const h = this.range(1, 2);
      b.batch.box('paint', this.pick([P.white, P.shade, P.steel]), x, top + h / 2 + 0.1, z, s, h, this.range(1.4, 2.4), near < 60 ? 0.05 : 0);
      b.batch.box('paint', P.slate, x, top + h + 0.14, z, s * 0.62, 0.1, 1, 0);
    }
    const run = this.range(5, Math.min(w, d) - 5);
    const [px, pz] = [this.range(r.x0 + 2 + run / 2, r.x1 - 2 - run / 2), this.range(r.z0 + 2, r.z1 - 2)];
    b.batch.box('paint', P.shade, px, top + 0.45, pz, run, 0.5, 0.7, 0);

    const roll = this.random();
    const cx = (r.x0 + r.x1) / 2;
    const cz = (r.z0 + r.z1) / 2;
    // Signs face the course, wherever it is from here.
    const facing = Math.atan2(CENTRE.x - cx, CENTRE.z - 40 - cz);
    if (roll < 0.17) {
      const width = Math.min(Math.min(w, d) * 0.66, 17);
      b.at(cx, top, cz, facing, () => prop.billboard(b, Math.floor(this.random() * 7), width, width * 0.4375, this.range(1.5, 4)));
    } else if (roll < 0.29) {
      b.at(cx, top, cz, this.random() * 3, () => prop.waterTank(b, this.range(1.7, 2.6), this.range(3, 4.4), 2.2));
    } else if (roll < 0.36) {
      b.at(cx, top, cz, this.random(), () => prop.mast(b, this.range(14, 26), 1.9, this.random() < 0.5 ? P.red : P.white));
    } else if (roll < 0.48 && near < 130) {
      b.at(cx, top, cz, 0, () => prop.solarRow(b, 5));
      b.at(cx, top, cz + 2.4, 0, () => prop.solarRow(b, 5));
    } else if (roll < 0.58 && near < 130) {
      b.at(cx, top, cz, this.random() < 0.5 ? 0 : Math.PI / 2, () => prop.skylight(b, Math.min(w, d) * 0.5, 3, 0.8));
    }
  }

  /** Hand-placed buildings that frame particular views from the course. */
  private neighbours(): void {
    const place = (r: Rect, top: number, style: number, seed: number, accent = 0, tint = 0xeef1f1): void => {
      const { batch } = this.builder;
      batch.walls('facade', { style, seed, tint, accent }, rectangle(r.x0, r.x1, r.z0, r.z1), STREET_LEVEL, top);
      batch.cap('roof', ROOF, rectangle(r.x0, r.x1, r.z0, r.z1), top);
      this.roofRim(r, top);
      this.addSolid(r, top);
      this.reserved.push({ x0: r.x0 - 3, x1: r.x1 + 3, z0: r.z0 - 3, z1: r.z1 + 3 });
    };
    const b = this.builder;
    // Right of the first roofs: a long sunlit slab.
    place({ x0: 34, x1: 58, z0: -92, z1: 6 }, 17, STYLE.ribbon, 0.36, 0.6);
    b.at(45, 17, -74, -0.9, () => prop.billboard(b, 0, 18, 7.9, 2));
    b.at(46, 17, -30, 0.3, () => prop.waterTank(b, 2.4, 4, 2.2));
    // Left of them: lower, so the sun gets in.
    place({ x0: -62, x1: -27, z0: -66, z1: -18 }, -15, STYLE.grid, 0.61, 0.6, 0xf3f1ec);
    b.at(-44, -15, -52, 0.7, () => prop.billboard(b, 1, 16, 7, 1.6));
    place({ x0: -58, x1: -24, z0: -132, z1: -78 }, -17, STYLE.fins, 0.13);
    b.at(-38, -17, -104, 0.4, () => prop.mast(b, 24, 2, P.red));
    // Beyond the vent works.
    place({ x0: 26, x1: 66, z0: -246, z1: -204 }, 6, STYLE.lattice, 0.44);
    b.at(46, 6, -222, 0.25, () => prop.billboard(b, 5, 18, 7.9, 1.8));
    place({ x0: 34, x1: 84, z0: -154, z1: -112 }, -18, STYLE.ribbon, 0.71, 0.4);
    // The glass wall east of the crosswind roofs.
    place({ x0: 158, x1: 186, z0: -232, z1: -166 }, 34, STYLE.glass, 0.27);
    // Either side of the avenue at the cable.
    place({ x0: 146, x1: 182, z0: -314, z1: -276 }, 26, STYLE.fins, 0.83);
    place({ x0: 56, x1: 98, z0: -312, z1: -262 }, -20, STYLE.grid, 0.52, 0.6);
    b.at(76, -20, -290, 2.6, () => prop.billboard(b, 3, 16, 7, 1.6));
    place({ x0: 112, x1: 152, z0: -424, z1: -378 }, 4, STYLE.lattice, 0.19);
    b.at(130, 4, -384, 0.35, () => prop.billboard(b, 6, 18, 7.9, 1.8));
    // North side of the home straight: a sunlit backdrop.
    place({ x0: 34, x1: 74, z0: -462, z1: -422 }, 10, STYLE.ribbon, 0.08, 0.6);
    place({ x0: -24, x1: 22, z0: -466, z1: -424 }, -4, STYLE.glass, 0.68);
    b.at(0, -4, -438, 0.2, () => prop.billboard(b, 2, 18, 7.9, 1.8));
    place({ x0: -122, x1: -84, z0: -432, z1: -392 }, 2, STYLE.fins, 0.57);
  }

  /** A handful of towers with their own silhouettes. */
  private landmarks(): void {
    const { batch } = this.builder;
    const ring = (n: number, r: number, squash = 1): [number, number][] =>
      Array.from({ length: n }, (_, i) => {
        const a = -(i / n) * Math.PI * 2;
        return [Math.cos(a) * r, Math.sin(a) * r * squash] as [number, number];
      });
    const reserve = (x: number, z: number, r: number): void => {
      this.reserved.push({ x0: x - r, x1: x + r, z0: z - r, z1: z + r });
    };
    const cap = { color: 0xdfe6ea, rough: 0.8 };

    // Straight ahead from the start: a tower that turns as it rises.
    {
      const [x, z] = [-150, -560];
      const parts = 26;
      const base = STREET_LEVEL;
      const top = 215;
      const plan = rectangle(-24, 24, -24, 24);
      const turn = 1.35 / parts;
      for (let i = 0; i < parts; i++) {
        const a = i * turn;
        const pts = plan.map(([px, pz]) => [
          px * Math.cos(a) + pz * Math.sin(a), -px * Math.sin(a) + pz * Math.cos(a),
        ] as [number, number]);
        const y0 = base + ((top - base) * i) / parts;
        const y1 = base + ((top - base) * (i + 1)) / parts;
        batch.walls('facade', { style: STYLE.fins, seed: 0.3, tint: 0xf4f6f6 }, pts, y0, y1, { cx: x, cz: z, twist: turn, vTop: y1 - top });
        if (i === parts - 1) batch.cap('wall', cap, pts, y1, x, z);
      }
      reserve(x, z, 40);
    }
    // Round glass tower with a crown.
    {
      const [x, z] = [170, -640];
      batch.walls('facade', { style: STYLE.glass, seed: 0.5, tint: 0xe8eef0 }, ring(36, 27), STREET_LEVEL, 168, { cx: x, cz: z, smooth: true });
      batch.cap('wall', cap, ring(36, 27), 168, x, z);
      batch.walls('facade', { style: STYLE.fins, seed: 0.2, tint: 0xf4f6f6 }, ring(36, 20), 168, 190, { cx: x, cz: z, smooth: true });
      batch.cap('wall', cap, ring(36, 20), 190, x, z);
      this.builder.tube(P.white, [x, 190, z], [x, 252, z], 1.4, 8, 0.2);
      reserve(x, z, 36);
    }
    // Tapered slab, like a sail.
    {
      const [x, z] = [330, -470];
      const plan = rectangle(-34, 34, -13, 13);
      batch.walls('facade', { style: STYLE.glass, seed: 0.85, tint: 0xe2ebef }, plan, STREET_LEVEL, 196, { cx: x, cz: z, topScale: 0.42 });
      batch.cap('wall', cap, plan.map(([a, c]) => [a * 0.42, c * 0.42] as [number, number]), 196, x, z);
      reserve(x, z, 44);
    }
    // Twin blades with a bridge.
    {
      const [x, z] = [-420, -330];
      for (const s of [-1, 1]) {
        const plan = rectangle(-12, 12, -22, 22);
        batch.walls('facade', { style: STYLE.ribbon, seed: 0.4 + s * 0.1, tint: 0xf4f6f5 }, plan, STREET_LEVEL, 150 + s * 12, { cx: x + s * 24, cz: z });
        batch.cap('wall', cap, plan, 150 + s * 12, x + s * 24, z);
      }
      batch.box('wall', P.white, x, 84, z, 26, 9, 16, 0);
      reserve(x, z, 48);
    }
    // Six-sided tower to the south-east.
    {
      const [x, z] = [420, 40];
      batch.walls('facade', { style: STYLE.lattice, seed: 0.6, tint: 0xffffff }, ring(6, 30), STREET_LEVEL, 142, { cx: x, cz: z });
      batch.cap('wall', cap, ring(6, 30), 142, x, z);
      reserve(x, z, 38);
    }
    // Red tower cranes over a building site: distant echoes of the route colour.
    for (const [x, z, h, a] of [[-95, -505, 62, 0.7], [250, -350, 70, 2.2], [-250, -150, 48, 1.1]] as const) {
      this.crane(x, z, h, a);
      reserve(x, z, 16);
    }
  }

  private crane(x: number, z: number, height: number, yaw: number): void {
    const b = this.builder;
    const { batch } = b;
    const foot: Rect = { x0: x - 13, x1: x + 13, z0: z - 13, z1: z + 13 };
    batch.walls('facade', { style: STYLE.panel, seed: 0.7, tint: 0xd9dfe2 }, rectangle(foot.x0, foot.x1, foot.z0, foot.z1), STREET_LEVEL, -24);
    batch.cap('roof', ROOF, rectangle(foot.x0, foot.x1, foot.z0, foot.z1), -24);
    b.at(x, -24, z, yaw, () => {
      const top = height + 24;
      const lattice = (from: number[], to: number[], size: number, bays: number, up: boolean): void => {
        const at = (t: number, sx: number, sy: number): number[] => {
          const p = from.map((v, i) => v + (to[i]! - v) * t);
          if (up) return [p[0]! + sx * size, p[1]!, p[2]! + sy * size];
          return [p[0]!, p[1]! + (sy > 0 ? size * 1.7 : 0), p[2]! + (sy > 0 ? 0 : sx * size)];
        };
        const corners = up ? [[-1, -1], [1, -1], [1, 1], [-1, 1]] : [[-1, -1], [1, -1], [0, 1]];
        for (let i = 0; i < bays; i++) {
          for (let k = 0; k < corners.length; k++) {
            const p = corners[k]!;
            const q = corners[(k + 1) % corners.length]!;
            b.bar(P.red, at(i / bays, p[0]!, p[1]!), at((i + 1) / bays, p[0]!, p[1]!), 0.3);
            b.bar(P.red, at(i / bays, p[0]!, p[1]!), at((i + 1) / bays, q[0]!, q[1]!), 0.16);
          }
        }
      };
      lattice([0, 0, 0], [0, top, 0], 1.1, Math.round(top / 3.4), true);
      lattice([-16, top, 0], [46, top, 0], 1, 20, false);
      b.bar(P.red, [0, top, 0], [0, top + 9, 0], 0.5);
      b.bar(P.slate, [0, top + 9, 0], [34, top + 1.6, 0], 0.14);
      b.bar(P.slate, [0, top + 9, 0], [-15, top + 1.6, 0], 0.14);
      b.box(P.grey, -14, top - 1.4, 0, 4, 3, 2.4, 0.05);
      b.box(P.white, 1.8, top - 1.3, 1.5, 2, 2.2, 1.8, 0.05);
      b.bar(P.slate, [30, top, 0], [30, top - 26, 0], 0.1);
      b.box(P.amber, 30, top - 26.6, 0, 0.9, 1.2, 0.9, 0.05);
    });
  }
}
