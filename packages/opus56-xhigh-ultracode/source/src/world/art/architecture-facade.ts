import { BAY, FLOOR } from '../../render/facades';
import { PALETTE, SUN_DIRECTION } from '../../render/palette';
import { clamp, createRandom } from '../../util/math';
import type { FacadeStyle } from '../types';
import type { WallEdge } from './architecture-footprint';
import type { FaceOptions, Sketch, Vec } from './architecture-sketch';
import type { StripName } from './architecture-trim';

/** Everything between the roof surface and the first window: nosing, slab, shadow gap, fascia. */
export const CROWN = 1.25;
/** The street level zone below the last full storey is at least this high. */
const BASE = 4;
const MIN_PIER = 0.45;
/**
 * The sky light is so blue that orange turns brown and yellow turns olive in the shade. Accent
 * surfaces that the sun does not reach are painted brighter and, if warm, a little redder, so the
 * colour stays the same all around a building.
 */
const ACCENT_IN_SHADE = 1.75;

function shadedAccent(color: number): number {
  const [r, g, b] = [(color >> 16) & 255, (color >> 8) & 255, color & 255];
  return r > b ? (r << 16) | (Math.round(g * 0.86) << 8) | b : color;
}

/** How to paint an accent surface that faces local +Z of a frame with the given heading. */
export function accentPaint(accent: number, yaw: number): { color: number; low: number; high: number } {
  const sunlit = Math.sin(yaw) * SUN_DIRECTION.x + Math.cos(yaw) * SUN_DIRECTION.z > 0.05;
  return sunlit
    ? { color: accent, low: 1, high: 1 }
    : { color: shadedAccent(accent), low: ACCENT_IN_SHADE, high: ACCENT_IN_SHADE };
}

/** Shared architectural tints. */
export const TONE = {
  white: PALETTE.white,
  wall: 0xeef0f1,
  shade: 0xc9d1d8,
  steel: 0xb9c3cc,
  dark: 0x39444f,
  black: PALETTE.graphite,
} as const;

/** Glass balustrades are frosted: paler and calmer than windows. */
const BALUSTRADE = 0xb4b9bd;

/** Relief in front of the window texture; heights are measured from the floor line. */
interface FacadeRelief {
  fascia: StripName;
  fasciaColor: number;
  /** Corner piers. */
  corner: { color: number; out: number };
  /** Horizontal band at every floor line. */
  band?: { below: number; above: number; out: number; color: number };
  /** Vertical member at every bay line. */
  post?: { width: number; out: number; color: number };
  /** Heavier horizontal belt every so many floors. */
  belt?: { every: number; height: number; out: number };
}

const RELIEF: Record<FacadeStyle, FacadeRelief> = {
  ribbon: {
    fascia: 'concrete',
    fasciaColor: TONE.white,
    corner: { color: TONE.wall, out: 0.05 },
    band: { below: 0.7, above: 0.8, out: 0.17, color: TONE.white },
  },
  grid: {
    fascia: 'cassette',
    fasciaColor: TONE.white,
    corner: { color: TONE.white, out: 0.2 },
    band: { below: 0.5, above: 0.62, out: 0.09, color: TONE.wall },
    post: { width: 0.62, out: 0.2, color: TONE.white },
  },
  panel: {
    fascia: 'concrete',
    fasciaColor: TONE.wall,
    corner: { color: TONE.wall, out: 0.14 },
    post: { width: 0.22, out: 0.14, color: TONE.wall },
    belt: { every: 3, height: 0.34, out: 0.2 },
  },
  curtainDark: {
    fascia: 'louvre',
    fasciaColor: 0x8e99a5,
    corner: { color: TONE.white, out: 0.2 },
    post: { width: 0.12, out: 0.2, color: TONE.steel },
    belt: { every: 5, height: 0.5, out: 0.32 },
  },
  curtainBlue: {
    fascia: 'cassette',
    fasciaColor: TONE.white,
    corner: { color: TONE.white, out: 0.18 },
    band: { below: 0.09, above: 0.09, out: 0.12, color: TONE.white },
    post: { width: 0.1, out: 0.18, color: TONE.white },
    belt: { every: 6, height: 0.6, out: 0.24 },
  },
  louvre: {
    fascia: 'ribbed',
    fasciaColor: TONE.shade,
    corner: { color: TONE.shade, out: 0.12 },
    post: { width: 0.2, out: 0.12, color: TONE.white },
    belt: { every: 4, height: 0.3, out: 0.16 },
  },
};

export interface WallPlace {
  /** Frame with its origin at the foot of the wall's centre line, +Z pointing outwards. */
  sketch: Sketch;
  length: number;
  height: number;
  style: FacadeStyle;
  accent: number;
  seed: number;
  /** Whether the building continues around the end (true) or meets another wall (false). */
  leftConvex: boolean;
  rightConvex: boolean;
  /** A parapet stands on the edge, so the roof edge needs no nosing. */
  parapet: boolean;
  footing: WallEdge['footing'];
  /** Keeps the relief shallow, for buildings the runner can brush past. */
  shallow: boolean;
  panels: WallEdge['panels'];
}

/**
 * One outer wall. The window texture is snapped to whole bays between corner piers and to whole
 * storeys below the fascia; relief and features are placed on the same grid.
 */
export class Wall {
  readonly bays: number;
  readonly rows: number;
  /** Left end of the window grid and its upper edge. */
  readonly gridLeft: number;
  readonly gridTop: number;
  readonly random: () => number;
  private readonly relief: FacadeRelief;
  /** Cells that a feature has taken out of the window texture. */
  private readonly taken = new Set<number>();
  /** Zones in front of the wall that are used up by attached objects. */
  private readonly attached: { t0: number; t1: number; y0: number; y1: number }[] = [];
  private readonly depthScale: number;
  /** The building's accent as it has to be painted on this wall. */
  readonly accent: FaceOptions;

  constructor(readonly place: WallPlace) {
    this.relief = RELIEF[place.style];
    this.bays = Math.max(0, Math.floor((place.length - 2 * MIN_PIER) / BAY));
    this.rows = Math.max(0, Math.floor((place.height - CROWN - BASE) / FLOOR));
    this.gridLeft = (-this.bays * BAY) / 2;
    this.gridTop = place.height - CROWN;
    this.random = createRandom(place.seed);
    this.depthScale = place.shallow ? 0.45 : 1;
    this.accent = accentPaint(place.accent, place.sketch.yaw);
  }

  get sketch(): Sketch {
    return this.place.sketch;
  }

  bayX(bay: number): number {
    return this.gridLeft + bay * BAY;
  }

  /** Height of the floor line above row `row` (row 0 is the top storey). */
  lineY(row: number): number {
    return this.gridTop - row * FLOOR;
  }

  /** Largest projection of the regular relief, i.e. where attached objects may start. */
  get face(): number {
    const { band, post, corner } = this.relief;
    return Math.max(band?.out ?? 0, post?.out ?? 0, corner.out) * this.depthScale;
  }

  /** Reserves a block of storeys and bays for a feature; false if something is in the way. */
  claim(bay0: number, bay1: number, row0: number, row1: number): boolean {
    if (bay0 < 0 || bay1 > this.bays || row0 < 0 || row1 > this.rows || bay1 <= bay0) return false;
    if (!this.isClear(this.bayX(bay0), this.bayX(bay1), this.lineY(row1), this.lineY(row0))) return false;
    const cells: number[] = [];
    for (let row = row0; row < row1; row++) for (let bay = bay0; bay < bay1; bay++) cells.push(row * this.bays + bay);
    if (cells.some((cell) => this.taken.has(cell))) return false;
    for (const cell of cells) this.taken.add(cell);
    return true;
  }

  /** Nothing may be attached where a run wall hangs or where a lower roof meets this wall. */
  isClear(t0: number, t1: number, y0: number, y1: number): boolean {
    const { footing } = this.place;
    if (footing && y0 < footing.y + 2.4) return false;
    const hits = (p: { t0: number; t1: number; y0: number; y1: number }, gap: number): boolean =>
      t0 < p.t1 + gap && t1 > p.t0 - gap && y0 < p.y1 + gap && y1 > p.y0 - gap;
    return !this.place.panels.some((p) => hits(p, 0.6)) && !this.attached.some((p) => hits(p, 0.05));
  }

  /** Reserves room for an object that stands off the wall. */
  private attach(t0: number, t1: number, y0: number, y1: number): boolean {
    if (!this.isClear(t0, t1, y0, y1)) return false;
    this.attached.push({ t0, t1, y0, y1 });
    return true;
  }

  /**
   * Full-length horizontal band. At convex corners the left end carries the corner piece, so the
   * bands of two walls meet without overlapping faces.
   */
  private band(skin: StripName, y0: number, y1: number, out: number, color: number, low = 1): void {
    const { length, leftConvex, rightConvex } = this.place;
    const x0 = -length / 2 + (leftConvex ? -out : out);
    const x1 = length / 2;
    const skip = `n${rightConvex ? 'e' : ''}${leftConvex ? '' : 'w'}`;
    const { strips } = this.sketch;
    this.sketch.box(strips[skin], (x0 + x1) / 2, y0, out / 2, x1 - x0, y1 - y0, out, { color, low, skip });
  }

  /** Call after all features have claimed their cells. */
  draw(): void {
    this.drawWindows();
    this.drawRelief();
    this.drawFooting();
    this.drawCrown();
  }

  private drawWindows(): void {
    const { sketch, place, bays, rows } = this;
    const material = sketch.context.materials.facade(place.style);
    const shiftBay = Math.floor(this.random() * 4);
    const shiftRow = 40 + Math.floor(this.random() * 4);
    // Greedy rectangles over the free cells: usually a single quad for the whole wall.
    const done = new Set(this.taken);
    for (let row = 0; row < rows; row++) {
      for (let bay = 0; bay < bays; bay++) {
        if (done.has(row * bays + bay)) continue;
        let bayEnd = bay + 1;
        while (bayEnd < bays && !done.has(row * bays + bayEnd)) bayEnd++;
        let rowEnd = row + 1;
        const rowIsFree = (r: number): boolean => {
          for (let b = bay; b < bayEnd; b++) if (done.has(r * bays + b)) return false;
          return true;
        };
        while (rowEnd < rows && rowIsFree(rowEnd)) rowEnd++;
        for (let r = row; r < rowEnd; r++) for (let b = bay; b < bayEnd; b++) done.add(r * bays + b);
        sketch.mapped(
          material,
          [this.bayX(bay), this.lineY(rowEnd), 0],
          [(bayEnd - bay) * BAY, 0, 0],
          [0, (rowEnd - row) * FLOOR, 0],
          [(bay + shiftBay) * BAY, (shiftRow - rowEnd) * FLOOR],
          [(bayEnd + shiftBay) * BAY, (shiftRow - row) * FLOOR],
        );
      }
    }
  }

  private drawRelief(): void {
    const { sketch, place, bays, rows, relief, gridTop } = this;
    const { strips } = sketch;
    const half = place.length / 2;
    const k = this.depthScale;
    const width = bays * BAY;
    const foot = this.lineY(rows);

    // Corner piers fill what is left of the whole bays.
    const corner = relief.corner.out * k;
    const pier = half - width / 2;
    const left = -half - (place.leftConvex ? corner : 0);
    const leftWidth = -width / 2 - left;
    const pierBox = { color: relief.corner.color, low: 0.86 };
    sketch.box(strips.plain, left + leftWidth / 2, 0, corner / 2, leftWidth, gridTop, corner, { ...pierBox, skip: place.leftConvex ? 'ntb' : 'nwtb' });
    sketch.box(strips.plain, half - pier / 2, 0, corner / 2, pier, gridTop, corner, { ...pierBox, skip: 'netb' });
    // Ground floor zone.
    sketch.face(strips.plain, [-width / 2, 0, 0], [width, 0, 0], [0, foot, 0], { color: TONE.shade });

    const { band, post, belt } = relief;
    if (post) {
      for (let bay = 0; bay <= bays; bay++) {
        const x = this.bayX(bay);
        // The outermost posts merge with the corner piers.
        if ((bay === 0 || bay === bays) && post.out <= relief.corner.out) continue;
        sketch.box(strips.plain, x, foot, (post.out * k) / 2, post.width, gridTop - foot, post.out * k, { color: post.color, skip: 'ntb' });
      }
    }
    if (band) {
      for (let row = 0; row <= rows; row++) {
        const y = this.lineY(row);
        this.band('plain', y - band.below, y + (row === 0 ? 0 : band.above), band.out * k, band.color);
        if (band.out > 0.1) this.shadeUnder(y - band.below, 0.55);
      }
    }
    if (belt) {
      for (let row = belt.every; row <= rows; row += belt.every) {
        const y = this.lineY(row);
        this.band('plain', y - belt.height / 2, y + belt.height / 2, belt.out * k, TONE.white);
        this.shadeUnder(y - belt.height / 2, 0.7);
      }
    }
  }

  /** Soft occlusion on the wall just below a projecting edge. */
  shadeUnder(y: number, reach: number, z = 0.004): void {
    const width = this.bays * BAY;
    if (width > 0) this.sketch.shadeBelow(-width / 2, width / 2, y, z, reach, 0.75);
  }

  /** Kerb and flashing where a lower, walkable roof runs up against this wall. */
  private drawFooting(): void {
    const { sketch, place } = this;
    if (!place.footing) return;
    const { t0, t1, y } = place.footing;
    const out = this.face + 0.02;
    sketch.box(sketch.strips.plain, (t0 + t1) / 2, y, out / 2, t1 - t0, 0.24, out, { color: TONE.shade, low: 0.75, skip: 'nb' });
    sketch.box(sketch.strips.metal, (t0 + t1) / 2, y + 0.24, out / 2, t1 - t0, 0.03, out + 0.02, { color: TONE.steel, skip: 'n' });
  }

  private drawCrown(): void {
    const { place, relief } = this;
    const top = place.height;
    const color = relief.corner.color === TONE.shade ? TONE.wall : TONE.white;
    // The nosing sits just outside the walkable edge; its top is flush with the roof.
    this.band('metal', top - 0.15, top, 0.12, place.parapet ? TONE.wall : TONE.white, 0.9);
    this.band('concrete', top - 0.44, top - 0.15, 0.07, color, 0.8);
    this.band('plain', top - 0.53, top - 0.44, 0.012, TONE.dark);
    this.band(relief.fascia, top - CROWN + 0.07, top - 0.53, 0.05, relief.fasciaColor, 0.94);
    this.band('plain', top - CROWN, top - CROWN + 0.07, 0.11, color, 0.8);
    this.shadeUnder(top - CROWN - (relief.band ? relief.band.below : 0), 0.7);
  }

  // ------------------------------------------------------------------ features

  /**
   * Recessed storey with an accent-coloured back wall, columns and a railing. The one strong colour
   * gesture of a facade, sized to be read in flight.
   */
  loggia(bay0: number, bay1: number, row: number): boolean {
    if (!this.claim(bay0, bay1, row, row + 1)) return false;
    const { sketch, place } = this;
    const { strips } = sketch;
    const depth = 1.35;
    const [x0, x1] = [this.bayX(bay0), this.bayX(bay1)];
    const [y0, y1] = [this.lineY(row + 1), this.lineY(row)];
    const [width, height] = [x1 - x0, y1 - y0];
    sketch.face(strips.cassette, [x0, y0, -depth], [width, 0, 0], [0, height, 0], {
      ...this.accent,
      // The upper part always lies in the shadow of the roof edge.
      highColor: shadedAccent(place.accent),
      high: ACCENT_IN_SHADE * 2,
      rows: 3,
    });
    sketch.face(strips.plain, [x0, y1, -depth], [width, 0, 0], [0, 0, depth], { color: TONE.white, low: 0.45, high: 0.7 });
    sketch.face(strips.plain, [x0, y0, 0], [width, 0, 0], [0, 0, -depth], { color: TONE.shade, low: 0.95, high: 0.6 });
    sketch.face(strips.plain, [x0, y0, 0], [0, 0, -depth], [0, height, 0], { color: TONE.white, low: 0.8, high: 0.66 });
    sketch.face(strips.plain, [x1, y0, -depth], [0, 0, depth], [0, height, 0], { color: TONE.white, low: 0.8, high: 0.66 });
    for (let bay = bay0; bay < bay1; bay++) {
      const x = this.bayX(bay);
      // Glazed doors sit left or right in their bay, so the colour shows in changing widths.
      const door = x + (bay % 2 ? 0.95 : 2.05);
      sketch.box(strips.glazing, door, y0, -depth + 0.05, 1.5, 2.5, 0.1, { skip: 'nb', high: 0.85 });
      if (bay > bay0) sketch.box(strips.plain, x, y0, -0.24, 0.34, height, 0.4, { color: TONE.white, high: 0.8, skip: 'tb' });
    }
    const hasSpandrel = (this.relief.band?.above ?? 0) > 0.6;
    if (!hasSpandrel) this.railing(x0, x1, y0, 0.02);
    return true;
  }

  private railing(x0: number, x1: number, y: number, z: number): void {
    const { sketch } = this;
    const { strips } = sketch;
    const width = x1 - x0;
    sketch.box(strips.plain, (x0 + x1) / 2, y, z, width, 0.16, 0.08, { color: TONE.white, skip: 'ew' });
    sketch.box(strips.glass, (x0 + x1) / 2, y + 0.22, z, width, 0.7, 0.03, { color: BALUSTRADE, skip: 'ewtb' });
    sketch.box(strips.metal, (x0 + x1) / 2, y + 1.0, z, width, 0.07, 0.09, { color: TONE.white, skip: 'ew' });
    const posts = Math.max(1, Math.round(width / 1.5));
    for (let i = 0; i <= posts; i++) {
      const x = x0 + 0.04 + ((width - 0.08) * i) / posts;
      sketch.box(strips.metal, x, y + 0.16, z, 0.06, 0.84, 0.06, { color: TONE.steel, skip: 'tb' });
    }
  }

  /** Closed shaft in front of the wall: stair or lift core, clad in the accent colour. */
  shaft(bay: number, row0: number, row1: number, paint = this.accent): boolean {
    if (!this.claim(bay, bay + 1, row0, row1)) return false;
    this.attach(this.bayX(bay), this.bayX(bay + 1), this.lineY(row1), this.lineY(row0));
    const { sketch } = this;
    const { strips } = sketch;
    const out = 0.45 * this.depthScale;
    const x = this.bayX(bay) + BAY / 2;
    const width = BAY - 0.4;
    // The cells behind it are gone from the window texture, so close the slivers left and right.
    sketch.face(strips.plain, [this.bayX(bay), this.lineY(row1), 0], [BAY, 0, 0], [0, (row1 - row0) * FLOOR, 0], { color: TONE.wall });
    for (let row = row0; row < row1; row++) {
      const y = this.lineY(row + 1);
      sketch.box(strips.cassette, x, y, out / 2, width, FLOOR, out, { ...paint, rows: 2, skip: 'ntb' });
      sketch.box(strips.glazing, x, y + 0.5, out + 0.02, 0.62, FLOOR - 1, 0.05, { skip: 'ntb', color: 0xdfe8ee });
    }
    sketch.box(strips.plain, x, this.lineY(row0) - 0.02, out / 2 + 0.04, width + 0.16, 0.14, out + 0.08, { color: TONE.white, skip: 'n' });
    sketch.box(strips.plain, x, this.lineY(row1) - 0.16, out / 2 + 0.02, width + 0.08, 0.2, out + 0.04, { color: TONE.white, skip: 'n' });
    this.shadeUnder(this.lineY(row1) - 0.16, 0.5);
    return true;
  }

  /** Accent-coloured cladding instead of a window. */
  infill(bay: number, row: number): boolean {
    if (!this.claim(bay, bay + 1, row, row + 1)) return false;
    const { sketch } = this;
    const [x, y] = [this.bayX(bay), this.lineY(row + 1)];
    // Only the visible frame: a wall right behind the cladding would shine through from far away.
    const frame = [[0, 0, 0.17, FLOOR], [BAY - 0.17, 0, 0.17, FLOOR], [0.17, 0, BAY - 0.34, 0.3], [0.17, FLOOR - 0.32, BAY - 0.34, 0.32]];
    for (const [dx, dy, w, h] of frame) {
      sketch.face(sketch.strips.plain, [x + dx, y + dy, 0], [w, 0, 0], [0, h, 0], { color: TONE.wall });
    }
    sketch.box(sketch.strips.cassette, x + BAY / 2, y + 0.3, 0.025, BAY - 0.34, FLOOR - 0.62, 0.05, { ...this.accent, skip: 'n', rows: 3 });
    return true;
  }

  /** Stack of balconies in one bay. */
  balconies(bay: number, row0: number, row1: number, solid: boolean): void {
    const { sketch } = this;
    const { strips } = sketch;
    const depth = 1.05;
    const x = this.bayX(bay) + BAY / 2;
    const width = BAY - 0.36;
    for (let row = row0; row < Math.min(row1, this.rows); row++) {
      const y = this.lineY(row + 1);
      if (!this.attach(x - width / 2, x + width / 2, y - 0.2, y + 1)) continue;
      const front = depth + this.face;
      sketch.box(strips.plain, x, y - 0.16, front / 2, width, 0.16, front, { color: TONE.white, skip: 'n', low: 0.75 });
      if (solid) {
        sketch.box(strips.cassette, x, y, front - 0.04, width, 0.95, 0.07, { ...this.accent, skip: 'b', rows: 1 });
      } else {
        sketch.box(strips.glass, x, y + 0.08, front - 0.05, width - 0.06, 0.82, 0.03, { color: BALUSTRADE, skip: 'tb' });
        sketch.box(strips.metal, x, y + 0.92, front - 0.05, width, 0.06, 0.08, { color: TONE.white, skip: 'b' });
      }
      for (const side of [-1, 1]) {
        sketch.box(strips.plain, x + side * (width / 2 - 0.03), y, front / 2, 0.05, 0.94, front - 0.1, { color: TONE.white, skip: 'nb', low: 0.8 });
      }
      sketch.shadeBelow(x - width / 2, x + width / 2, y - 0.16, 0.006, 1.1, 0.8);
    }
  }

  /** Rain pipe on a pier, with hopper head and clamps. */
  downpipe(x: number): void {
    const { sketch } = this;
    const { strips } = sketch;
    const z = this.face + 0.09;
    const top = this.place.height - CROWN - 0.1;
    const bottom = 2;
    // Never within reach of a walkable roof: the pipe has no collider.
    if (this.place.footing || !this.attach(x - 0.2, x + 0.2, bottom, top)) return;
    sketch.box(strips.metal, x, top - 0.34, z, 0.32, 0.34, 0.26, { color: TONE.steel, low: 0.8 });
    sketch.pipe(strips.metal, [[x, bottom, z], [x, top - 0.3, z]], 0.06, { color: TONE.steel, sides: 7 });
    // Further down the clamps would be smaller than a pixel.
    for (let row = 1; row < 9 && this.lineY(row) > bottom; row++) {
      sketch.box(strips.metal, x, this.lineY(row), z - 0.03, 0.2, 0.05, 0.2, { color: TONE.shade, skip: 'n' });
    }
  }

  /** Rectangular ventilation riser that leaves the roof zone and turns into the wall further down. */
  riser(x: number, row0: number, row1: number): boolean {
    const { sketch } = this;
    const { strips } = sketch;
    const [y0, y1] = [this.lineY(Math.min(row1, this.rows)), this.lineY(row0) - 0.4];
    if (!this.attach(x - 0.6, x + 0.6, y0, y1)) return false;
    const base = this.face;
    const [w, d] = [0.78, 0.5];
    const z = base + 0.1 + d / 2;
    sketch.box(strips.metal, x, y0, z, w, y1 - y0, d, { color: 0xd8dfe4 });
    for (const y of [y0, y1 - w]) {
      sketch.box(strips.metal, x, y, (base + 0.1) / 2, w, w, base + 0.1, { color: TONE.steel, skip: 'ns' });
    }
    for (let y = y0 + w; y < y1; y += FLOOR / 2) {
      sketch.box(strips.metal, x, y, z, w + 0.09, 0.05, d + 0.09, { color: TONE.shade });
      sketch.box(strips.metal, x, y - 0.12, base / 2 + 0.05, w + 0.2, 0.06, base + 0.1, { color: TONE.dark, skip: 'n' });
    }
    return true;
  }

  /** Split air-conditioning units on brackets below some windows. */
  splitUnits(count: number, row0: number, row1: number): void {
    const { sketch } = this;
    const { strips } = sketch;
    for (let i = 0; i < count; i++) {
      const bay = Math.floor(this.random() * this.bays);
      const row = row0 + Math.floor(this.random() * (row1 - row0));
      const offset = this.random() < 0.5 ? 0.95 : 2.05;
      if (row >= this.rows || this.taken.has(row * this.bays + bay)) continue;
      const x = this.bayX(bay) + offset;
      const y = this.lineY(row + 1) + 0.02;
      const z = this.face + 0.04;
      if (!this.attach(x - 0.5, x + 0.6, y - 1.6, y + 0.8)) continue;
      sketch.box(strips.plain, x, y, z + 0.18, 0.86, 0.62, 0.34, { color: TONE.white, low: 0.85, skip: 'n' });
      sketch.face(strips.louvre, [x - 0.38, y + 0.07, z + 0.355], [0.56, 0, 0], [0, 0.48, 0], { color: TONE.steel, rows: 1 });
      sketch.box(strips.metal, x, y - 0.05, z + 0.17, 0.7, 0.05, 0.4, { color: TONE.dark, skip: 'nt' });
      sketch.pipe(strips.plain, [[x + 0.38, y + 0.2, z + 0.02], [x + 0.55, y + 0.2, z + 0.02], [x + 0.55, y - 1.6, z + 0.02]], 0.025, { color: TONE.shade, sides: 5 });
    }
  }

  /** Framed picture board standing off the wall on brackets. */
  signboard(x: number, top: number, width: number, picture: number): boolean {
    const { sketch } = this;
    const { strips, signs } = sketch;
    const area = signs[picture % signs.length];
    const height = width / area.aspect;
    const y = top - height;
    if (!this.attach(x - width / 2, x + width / 2, y, top + 0.3)) return false;
    const back = this.face + 0.28;
    drawBoard(sketch, area, x, y, back, width, height);
    for (const sx of [-0.36, 0.36]) {
      for (const sy of [0.2, 0.8]) {
        sketch.box(strips.metal, x + sx * width, y + sy * height, back / 2, 0.1, 0.1, back, { color: TONE.dark, skip: 'n' });
      }
    }
    // Fixture bar with small floodlights.
    for (const sx of [-0.3, 0, 0.3]) {
      sketch.beam(strips.metal, [x + sx * width, top + 0.02, back], [x + sx * width, top + 0.22, back + 0.6], 0.05, 0.05, { color: TONE.dark });
      sketch.box(strips.plain, x + sx * width, top + 0.14, back + 0.62, 0.26, 0.1, 0.16, { color: TONE.dark });
    }
    return true;
  }
}

/** Sign panel with a slim frame; its back lies at depth z. */
export function drawBoard(sketch: Sketch, area: Sketch['signs'][number], x: number, y: number, z: number, width: number, height: number): void {
  const { strips } = sketch;
  const thickness = 0.16;
  sketch.box(strips.plain, x, y, z + thickness / 2, width, height, thickness, { color: TONE.dark, skip: 's' });
  const origin: Vec = [x - width / 2, y, z + thickness];
  sketch.sign(area, origin, [width, 0, 0], [0, height, 0]);
  const rim = clamp(width * 0.012, 0.05, 0.1);
  for (const [cx, cy, w, h] of [
    [x, y - rim, width + rim * 2, rim],
    [x, y + height, width + rim * 2, rim],
    [x - width / 2 - rim / 2, y, rim, height],
    [x + width / 2 + rim / 2, y, rim, height],
  ]) {
    sketch.box(strips.metal, cx, cy, z + thickness / 2 + 0.02, w, h, thickness + 0.04, { color: TONE.white });
  }
}

/** Wall that is wedged against a neighbour: closes the volume and nothing more. */
export function drawHiddenWall(sketch: Sketch, length: number, height: number): void {
  sketch.face(sketch.strips.plain, [-length / 2, 0, 0], [length, 0, 0], [0, height, 0], { color: TONE.shade });
}
