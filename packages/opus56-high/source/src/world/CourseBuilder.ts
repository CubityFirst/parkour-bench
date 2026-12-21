import type { Cable } from '../player/PlayerState';
import type { Solid } from './CollisionWorld';

/** Surface finishes available to props. Colours are assigned by the renderer. */
export type Finish = 'white' | 'plaster' | 'concrete' | 'steel' | 'dark' | 'red' | 'redDeep' | 'glass' | 'blue' | 'amber';

export interface Box {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

export interface BoxPart extends Box {
  shape: 'box';
  finish: Finish;
}

export interface RampPart extends Box {
  shape: 'ramp';
  finish: Finish;
  axis: 'x' | 'z';
  atMin: number;
  atMax: number;
}

export interface TubePart {
  shape: 'tube';
  finish: Finish;
  from: [number, number, number];
  to: [number, number, number];
  radius: number;
}

export interface FanPart {
  shape: 'fan';
  x: number;
  y: number;
  z: number;
  radius: number;
}

export type Part = BoxPart | RampPart | TubePart | FanPart;

/** 0 ribbon windows, 1 punched windows, 2 curtain glass, 3 dark fins, 4 plain panels. */
export type FacadeStyle = 0 | 1 | 2 | 3 | 4;

export interface BuildingSpec extends Box {
  style: FacadeStyle;
  seed: number;
  /** 0..1, where 0 is white and 1 the darkest cladding. */
  shade: number;
}

export interface Checkpoint {
  name: string;
  zone: Box;
  spawn: { x: number; y: number; z: number; yaw: number };
  /** Ends of the gate line painted on the roof. */
  gate: { x: number; y: number; z: number; alongX: boolean; halfWidth: number };
}

export interface Hint {
  zone: Box;
  keys: string[];
  text: string;
}

export interface CourseData {
  solids: Solid[];
  parts: Part[];
  buildings: BuildingSpec[];
  cables: Cable[];
  checkpoints: Checkpoint[];
  hints: Hint[];
  finish: Box;
  finishPoint: { x: number; y: number; z: number };
  streetY: number;
}

export type Heading = 'north' | 'east' | 'west';

/** An opening in a parapet as [from, to], `false` for no parapet, or undefined for a full one. */
export type Edge = [number, number] | false | undefined;

export interface Edges {
  front?: Edge;
  back?: Edge;
  left?: Edge;
  right?: Edge;
}

export const STREET_Y = -105;
const YAW: Record<Heading, number> = { north: 0, east: -Math.PI / 2, west: Math.PI / 2 };

/**
 * Lays out the course in route-relative coordinates: `s` is distance along the
 * current heading and `l` the lateral offset to the runner's right.
 */
export class CourseBuilder {
  readonly data: CourseData = {
    solids: [],
    parts: [],
    buildings: [],
    cables: [],
    checkpoints: [],
    hints: [],
    finish: { minX: 0, minY: 0, minZ: 0, maxX: 0, maxY: 0, maxZ: 0 },
    finishPoint: { x: 0, y: 0, z: 0 },
    streetY: STREET_Y,
  };

  private ox = 0;
  private oz = 0;
  private heading: Heading = 'north';

  frame(x: number, z: number, heading: Heading): void {
    this.ox = x;
    this.oz = z;
    this.heading = heading;
  }

  at(s: number, l: number): [x: number, z: number] {
    if (this.heading === 'north') return [this.ox + l, this.oz - s];
    if (this.heading === 'east') return [this.ox + s, this.oz + l];
    return [this.ox - s, this.oz - l];
  }

  region(s0: number, s1: number, l0: number, l1: number, y0: number, y1: number): Box {
    const [ax, az] = this.at(s0, l0);
    const [bx, bz] = this.at(s1, l1);
    return {
      minX: Math.min(ax, bx),
      maxX: Math.max(ax, bx),
      minZ: Math.min(az, bz),
      maxZ: Math.max(az, bz),
      minY: y0,
      maxY: y1,
    };
  }

  // -------------------------------------------------------------- primitives

  box(finish: Finish, s0: number, s1: number, l0: number, l1: number, y0: number, y1: number, solid = true): void {
    const box = this.region(s0, s1, l0, l1, y0, y1);
    this.data.parts.push({ shape: 'box', finish, ...box });
    if (solid) this.data.solids.push(box);
  }

  /** A solid box finished with a thin white coping. `y1` is the overall top. */
  capped(finish: Finish, s0: number, s1: number, l0: number, l1: number, y0: number, y1: number, cap = 0.07): void {
    const o = 0.05;
    this.data.solids.push(this.region(s0, s1, l0, l1, y0, y1));
    this.box(finish, s0, s1, l0, l1, y0, y1 - cap, false);
    this.box('white', s0 - o, s1 + o, l0 - o, l1 + o, y1 - cap, y1, false);
  }

  tube(finish: Finish, from: [number, number, number], to: [number, number, number], radius: number): void {
    const [ax, az] = this.at(from[0], from[1]);
    const [bx, bz] = this.at(to[0], to[1]);
    this.data.parts.push({ shape: 'tube', finish, from: [ax, from[2], az], to: [bx, to[2], bz], radius });
  }

  /** A wedge rising by `rise` from s0 to s1. */
  ramp(finish: Finish, s0: number, s1: number, l0: number, l1: number, y: number, rise: number): void {
    const box = this.region(s0, s1, l0, l1, y, y + rise);
    const axis = this.heading === 'north' ? 'z' : 'x';
    // North and west headings run towards the minimum side of their axis.
    const flipped = this.heading !== 'east';
    const atMin = flipped ? y + rise : y;
    const atMax = flipped ? y : y + rise;
    this.data.parts.push({ shape: 'ramp', finish, axis, atMin, atMax, ...box });
    this.data.solids.push({ ...box, ramp: { axis, atMin, atMax } });
  }

  building(
    s0: number,
    s1: number,
    l0: number,
    l1: number,
    top: number,
    look: { style: FacadeStyle; shade?: number },
  ): void {
    const box = this.region(s0, s1, l0, l1, STREET_Y, top);
    this.data.solids.push(box);
    this.data.buildings.push({ ...box, style: look.style, seed: hash(s0 * 7 + l0 * 13 + top), shade: look.shade ?? 0 });
  }

  // ------------------------------------------------------------------- roofs

  /** A walkable roof on its own building, edged with a parapet that has route openings. */
  roof(
    s0: number,
    s1: number,
    l0: number,
    l1: number,
    y: number,
    look: { style: FacadeStyle; shade?: number },
    edges: Edges = {},
  ): void {
    this.building(s0, s1, l0, l1, y, look);
    const t = 0.36;
    const run = (edge: Edge, from: number, to: number, place: (a: number, b: number) => void) => {
      if (edge === false) return;
      if (!edge) return place(from, to);
      if (edge[0] - from > 0.4) place(from, edge[0]);
      if (to - edge[1] > 0.4) place(edge[1], to);
    };
    const wall = (a0: number, a1: number, b0: number, b1: number) => {
      this.capped('plaster', a0, a1, b0, b1, y, y + 0.66, 0.11);
    };
    run(edges.back, l0, l1, (a, b) => wall(s0, s0 + t, a, b));
    run(edges.front, l0, l1, (a, b) => wall(s1 - t, s1, a, b));
    run(edges.left, s0 + t, s1 - t, (a, b) => wall(a, b, l0, l0 + t));
    run(edges.right, s0 + t, s1 - t, (a, b) => wall(a, b, l1 - t, l1));
    // Cornice band, so the roofline reads as a slab from a distance.
    this.box('white', s0 - 0.18, s1 + 0.18, l0 - 0.18, l1 + 0.18, y - 0.75, y - 0.3, false);
  }

  /** Red paint along a take-off or landing edge. */
  edgeMark(s: number, l0: number, l1: number, y: number, depth = 0.5): void {
    this.box('red', s, s + depth, l0, l1, y - 0.03, y + 0.012, false);
    const front = s + depth;
    this.box('red', front - 0.03, front + 0.03, l0, l1, y - 0.28, y + 0.012, false);
  }

  /** Flat painted dashes that lead towards the next move. */
  lane(s0: number, s1: number, l: number, y: number, width = 0.22): void {
    for (let s = s0; s < s1 - 0.4; s += 2.4) this.box('red', s, Math.min(s + 1.3, s1), l - width / 2, l + width / 2, y - 0.03, y + 0.01, false);
  }

  // ------------------------------------------------------------------- props

  /** Duct crossing the route at head height; the only quick way past is underneath. */
  overheadDuct(s0: number, s1: number, l0: number, l1: number, y: number, options: { clearance?: number; gap: [number, number]; finish?: Finish }): void {
    const bottom = y + (options.clearance ?? 1.15);
    const top = bottom + 1.35;
    const finish = options.finish ?? 'red';
    this.box(finish, s0, s1, l0, l1, bottom, top);
    // Flanges and a pale underside lip make the clearance easy to judge.
    for (let l = l0 + 1.2; l < l1 - 0.6; l += 2.6) {
      this.box('redDeep', s0 - 0.06, s1 + 0.06, l, l + 0.14, bottom - 0.03, top + 0.06, false);
    }
    this.box('white', s0 - 0.05, s0 + 0.02, l0, l1, bottom, bottom + 0.1, false);
    for (let l = l0 + 0.5; l < l1; l += 2.4) {
      if (l > options.gap[0] - 0.3 && l < options.gap[1] + 0.3) continue;
      this.data.solids.push(this.region(s0 + 0.15, s1 - 0.15, l - 0.08, l + 0.08, y, bottom));
      for (const s of [s0 + 0.22, s1 - 0.22]) this.tube('steel', [s, l, y], [s, l, bottom], 0.055);
      this.tube('steel', [s0 + 0.22, l, y + 0.12], [s1 - 0.22, l, bottom - 0.1], 0.03);
    }
  }

  acUnit(s: number, l: number, y: number, w = 2, d = 1.4, h = 1.25): void {
    const s0 = s - d / 2;
    const s1 = s + d / 2;
    const l0 = l - w / 2;
    const l1 = l + w / 2;
    this.data.solids.push(this.region(s0, s1, l0, l1, y, y + h));
    this.box('dark', s0 + 0.1, s1 - 0.1, l0 + 0.1, l1 - 0.1, y, y + 0.16, false);
    this.box('white', s0, s1, l0, l1, y + 0.14, y + h, false);
    // Louvred face towards the runner.
    this.box('dark', s0 - 0.015, s0 + 0.02, l0 + 0.14, l1 - 0.14, y + 0.3, y + h - 0.2, false);
    for (let v = y + 0.36; v < y + h - 0.24; v += 0.13) {
      this.box('steel', s0 - 0.04, s0 + 0.02, l0 + 0.14, l1 - 0.14, v, v + 0.05, false);
    }
    const fans = Math.max(1, Math.round(w / 1.3));
    for (let i = 0; i < fans; i++) {
      const [x, z] = this.at(s, l0 + (w * (i + 0.5)) / fans);
      this.data.parts.push({ shape: 'fan', x, y: y + h, z, radius: Math.min(d, w / fans) * 0.38 });
    }
  }

  railing(s0: number, l0: number, s1: number, l1: number, y: number, finish: Finish = 'steel', solid = true): void {
    const length = Math.hypot(s1 - s0, l1 - l0);
    const posts = Math.max(1, Math.round(length / 1.8));
    for (const h of [0.52, 1.02]) this.tube(finish, [s0, l0, y + h], [s1, l1, y + h], h > 1 ? 0.035 : 0.022);
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      const s = s0 + (s1 - s0) * t;
      const l = l0 + (l1 - l0) * t;
      this.tube(finish, [s, l, y], [s, l, y + 1.02], 0.028);
    }
    if (!solid) return;
    this.data.solids.push(
      this.region(Math.min(s0, s1) - 0.04, Math.max(s0, s1) + 0.04, Math.min(l0, l1) - 0.04, Math.max(l0, l1) + 0.04, y, y + 1.05),
    );
  }

  /** Stairwell hut with a red door facing back along the route. */
  hut(s0: number, s1: number, l0: number, l1: number, y: number, h: number, door = true): void {
    this.capped('plaster', s0, s1, l0, l1, y, y + h, 0.16);
    if (!door) return;
    const c = (l0 + l1) / 2;
    this.box('dark', s0 - 0.03, s0 + 0.02, c - 0.62, c + 0.62, y, y + 2.24, false);
    this.box('red', s0 - 0.06, s0 + 0.02, c - 0.54, c + 0.54, y + 0.04, y + 2.16, false);
    this.box('white', s0 - 0.11, s0 - 0.04, c + 0.3, c + 0.42, y + 1.0, y + 1.06, false);
    this.box('steel', s0 - 0.5, s0, c - 0.8, c + 0.8, y + 2.42, y + 2.5, false);
  }

  skylight(s0: number, s1: number, l0: number, l1: number, y: number): void {
    this.data.solids.push(this.region(s0, s1, l0, l1, y, y + 0.38));
    this.box('white', s0, s1, l0, l1, y, y + 0.3, false);
    const cols = Math.max(1, Math.round((l1 - l0) / 1.3));
    const rows = Math.max(1, Math.round((s1 - s0) / 1.3));
    const g = 0.07;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < cols; j++) {
        const a = s0 + ((s1 - s0) * i) / rows;
        const b = l0 + ((l1 - l0) * j) / cols;
        this.box('glass', a + g, a + (s1 - s0) / rows - g, b + g, b + (l1 - l0) / cols - g, y + 0.28, y + 0.38, false);
      }
    }
  }

  tank(s: number, l: number, y: number, radius: number, h: number): void {
    const leg = radius * 0.62;
    for (const [a, b] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) {
      this.tube('steel', [s + a * leg, l + b * leg, y], [s + a * leg, l + b * leg, y + 1], 0.07);
    }
    this.tube('white', [s, l, y + 0.9], [s, l, y + 0.9 + h], radius);
    this.tube('steel', [s, l, y + 0.9 + h * 0.3], [s, l, y + 0.96 + h * 0.3], radius + 0.03);
    this.tube('steel', [s, l, y + 0.9 + h * 0.75], [s, l, y + 0.96 + h * 0.75], radius + 0.03);
    const k = radius * 0.9;
    this.data.solids.push(this.region(s - k, s + k, l - k, l + k, y, y + 0.9 + h));
  }

  mast(s: number, l: number, y: number, h: number): void {
    this.tube('steel', [s, l, y], [s, l, y + h], 0.06);
    this.tube('steel', [s - 0.7, l, y + h * 0.72], [s + 0.7, l, y + h * 0.72], 0.03);
    this.tube('steel', [s, l - 0.5, y + h * 0.86], [s, l + 0.5, y + h * 0.86], 0.025);
    this.data.solids.push(this.region(s - 0.08, s + 0.08, l - 0.08, l + 0.08, y, y + h));
  }

  /** Flat red panels fixed to a wall face to mark it as runnable. `l` is the face. */
  runPanels(s0: number, s1: number, l: number, side: -1 | 1, y0: number, y1: number): void {
    const count = Math.max(1, Math.round((s1 - s0) / 3));
    const w = (s1 - s0) / count;
    for (let i = 0; i < count; i++) {
      const a = s0 + i * w + 0.05;
      const b = s0 + (i + 1) * w - 0.05;
      this.box('red', a, b, Math.min(l, l + side * 0.05), Math.max(l, l + side * 0.05), y0, y1, false);
    }
    this.box('white', s0, s1, Math.min(l, l + side * 0.08), Math.max(l, l + side * 0.08), y0 - 0.14, y0 - 0.04, false);
    this.box('white', s0, s1, Math.min(l, l + side * 0.08), Math.max(l, l + side * 0.08), y1 + 0.04, y1 + 0.14, false);
  }

  // ----------------------------------------------------------------- markers

  checkpoint(name: string, s: number, l: number, halfWidth: number, y: number, depth = 6): void {
    const [x, z] = this.at(s, l);
    this.data.checkpoints.push({
      name,
      zone: this.region(s - 0.6, s + depth, l - halfWidth - 1.5, l + halfWidth + 1.5, y - 1, y + 7),
      spawn: { x, y: y + 0.01, z, yaw: YAW[this.heading] },
      gate: { x, y, z, alongX: this.heading === 'north', halfWidth },
    });
  }

  hint(s0: number, s1: number, l0: number, l1: number, y: number, keys: string[], text: string): void {
    this.data.hints.push({ zone: this.region(s0, s1, l0, l1, y - 2, y + 7), keys, text });
  }
}

function hash(n: number): number {
  const v = Math.sin(n * 12.9898) * 43758.5453;
  return v - Math.floor(v);
}
