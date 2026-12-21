import { Vector3 } from 'three';
import type { Collider } from './CollisionWorld.ts';

/**
 * The course as plain data: no meshes, no DOM. The renderer, the physics and
 * the command-line verifier all read the same description.
 *
 * North is -Z, east is +X, Y is up; roof heights are relative to the start.
 */

/** Surface looks understood by the building shader. */
export const Style = {
  plain: 0,
  bands: 1,
  windows: 2,
  glass: 3,
  duct: 4,
  louvre: 5,
  paint: 6,
  street: 7,
} as const;
export type StyleId = (typeof Style)[keyof typeof Style];

export const PAINT = {
  white: 0xf1f3f5,
  pale: 0xdfe5ea,
  grey: 0xaab4bd,
  dark: 0x39434d,
  red: 0xe00a1e,
  orange: 0xf47a12,
  blue: 0x1f63c9,
} as const;

export interface Piece {
  shape: 'box' | 'cylinder';
  x: number; y: number; z: number;
  sx: number; sy: number; sz: number;
  rx?: number; ry?: number; rz?: number;
  color: number;
  style: StyleId;
  /** Roof this sits on; used for soft contact shading. */
  on?: Roof;
}

export interface Roof { x0: number; z0: number; x1: number; z1: number; y: number }

export interface Ramp { x: number; y: number; z: number; width: number; length: number; height: number; dir: Heading }

export interface ZipLine { a: Vector3; b: Vector3 }

export interface Zone { x0: number; z0: number; x1: number; z1: number }

export interface Checkpoint {
  name: string;
  zone: Zone;
  floor: number;
  spawn: Vector3;
  yaw: number;
  /** Falling below this height sends the runner back. */
  killY: number;
}

export interface Hint { zone: Zone; keys: string; text: string }

export interface Sign { x: number; y: number; z: number; w: number; h: number; ry: number; text: string; bg: string; fg: string }

export interface Flag { x: number; y: number; z: number; color: number }

type Heading = 'n' | 'e' | 'w';
export const YAW_OF: Record<Heading, number> = { n: 0, e: -Math.PI / 2, w: Math.PI / 2 };

export const STREET_Y = -110;
/** Space beneath ducts. A slide needs 0.95 m; standing needs 1.8 m. */
const DUCT_CLEARANCE = 1.2;

export class Course {
  readonly pieces: Piece[] = [];
  readonly colliders: Collider[] = [];
  readonly roofs: Roof[] = [];
  readonly ramps: Ramp[] = [];
  readonly lines: ZipLine[] = [];
  readonly checkpoints: Checkpoint[] = [];
  readonly hints: Hint[] = [];
  readonly signs: Sign[] = [];
  readonly flags: Flag[] = [];
  finish: Zone & { y: number } = { x0: 0, z0: 0, x1: 0, z1: 0, y: 0 };

  constructor() {
    this.sectionOne();
    this.sectionTwo();
    this.sectionThree();
    this.sectionFour();
    this.sectionFive();
    this.sectionSix();
  }

  // --- 1. Learn to move -----------------------------------------------------

  private sectionOne(): void {
    const a = this.roof(-11, -44, 11, 12, 0, Style.bands, 'wes');
    this.house(a, -4, 8, 4, 11.6, 3.2, 'n');
    this.checkpoint('START', a, a, 0, 5, 'n', -12);
    this.hint(-11, -5, 11, 12, 'W A S D + MOUSE', 'Run. Hold SHIFT to sprint.');
    this.hint(-11, -17, 11, -5, 'SPACE', 'Jump the red pipe. Hold for more height, or press E to vault.');
    this.hint(-11, -28, 11, -17, 'C or CTRL', 'Slide under the duct while running.');
    this.hint(-11, -44, 11, -28, 'SHIFT + SPACE', 'Sprint, then jump from the red mark.');

    this.barrier(a, -11, -11.6, 11, -10.9, 0.75);
    this.duct(a, -11, -26, 11, -24);
    this.mark(a, 0, -43.2, 5, 1.5);
    this.ac(a, -9, 2, 2.4, 1.8);
    this.ac(a, -9, -1.5, 2.4, 1.8);
    this.ac(a, 7.6, -17, 2, 3);
    this.tank(a, 8, -36, 1.3, 2.6);
    this.ac(a, -8.4, -34, 2.2, 3.4);
    this.antenna(a, -9.8, -19, 7);
    this.flag(a, -10.4, -43.4);
    this.flag(a, 10.4, -43.4);
  }

  // --- 2. Gaps --------------------------------------------------------------

  private sectionTwo(): void {
    const b = this.roof(-9, -72, 9, -48, -0.5, Style.windows, 'we');
    this.checkpoint('ROOFTOPS', b, { x0: -9, z0: -72, x1: 9, z1: -48 }, 0, -51, 'n', -13);
    this.hint(-9, -72, 9, -48, 'SHIFT + SPACE', 'Speed carries the jump. Keep sprinting.');
    this.mark(b, 1, -71.2, 5, 1.5);
    this.ac(b, -7, -60, 2, 4);
    this.tank(b, 6.6, -57, 1.2, 2.2);
    this.antenna(b, 7.8, -69, 6);

    const c = this.roof(-6, -97, 10, -77, 0.6, Style.bands, 'we');
    this.ramp(2, -93.4, c.y, 3.4, 3.6, 1, 'n');
    this.hint(-6, -97, 10, -77, 'RAMP', 'Jump off the top of the ramp for extra height.');
    this.ac(c, -4, -84, 2, 3);
    this.ac(c, 8, -90, 2, 3);
    this.mast(-3.6, c.y, -94, 13, c);

    const d = this.roof(-8, -131, 12, -103, 1.6, Style.windows, 'wn');
    this.parapet(12, -119.9, 12, -103, d, 'e');
    this.parapet(12, -131, 12, -122.9, d, 'e');
    this.house(d, -5, -130.6, 3, -127, 3.4, 's');
    this.tank(d, -6, -109, 1.3, 2.8);
    this.ac(d, 9.6, -110, 2.4, 4);
    // Painted turn towards the bridge.
    this.stripe(d, 1.6, -121.7, 2.4, -106);
    this.stripe(d, 2.4, -121.7, 12, -121.1);
    this.bridge(12, -122.6, 24, -120.2, d.y);
    this.hint(-8, -131, 24, -103, 'BRIDGE', 'Turn right and cross the narrow bridge.');
  }

  // --- 3. Under the ducts ---------------------------------------------------

  private sectionThree(): void {
    const e = this.roof(24, -134, 74, -108, 1.6, Style.bands, 'ns');
    this.parapet(24, -119.9, 24, -108, e, 'w');
    this.parapet(24, -134, 24, -122.9, e, 'w');
    this.checkpoint('VENT YARD', e, { x0: 24, z0: -134, x1: 40, z1: -108 }, 25.5, -121.4, 'e', -11);
    this.hint(24, -134, 63, -108, 'C or CTRL', 'Slide under every duct. Sprint again between them.');
    this.hint(63, -134, 74, -108, 'SHIFT + SPACE', 'Jump the gap.');
    this.duct(e, 34, -134, 36, -108);
    this.duct(e, 45, -134, 48.4, -108, PAINT.pale);
    this.duct(e, 58, -134, 60, -108);
    // Feeder ducts running along the roof frame the lane.
    this.block(e, 36, -128.6, 45, -127, 1.1, PAINT.pale, Style.duct);
    this.block(e, 48.4, -115.6, 58, -114, 1.1, PAINT.pale, Style.duct);
    this.ac(e, 40, -112, 4, 3);
    this.ac(e, 53, -130, 4, 3);
    this.ac(e, 53, -125.8, 3, 1.8);
    this.ac(e, 30, -129, 3, 3);
    this.tank(e, 66, -130, 1.6, 3.2);
    this.tank(e, 69.6, -130, 1.6, 3.2);
    this.ac(e, 67, -111, 5, 3);
    this.mark(e, 73.2, -120, 1.5, 5);
    this.antenna(e, 28, -110, 8);
  }

  // --- 4. The long wall -------------------------------------------------------

  private sectionFour(): void {
    const f = this.roof(79, -131, 95, -112, 0.6, Style.windows, 'ns');
    this.checkpoint('LONG WALL', f, { x0: 79, z0: -131, x1: 95, z1: -112 }, 80.5, -121.5, 'e', -12);
    this.hint(79, -131, 112, -112, 'JUMP AT THE WALL', 'Hold W to run along it, then SPACE to leap off.');
    // Guide the runner into a shallow approach angle.
    this.stripe(f, 85, -122.6, 95, -121.9);
    this.mark(f, 94.2, -122.2, 1.5, 3.4);
    this.ac(f, 85, -114, 3, 2);
    this.tank(f, 83, -129, 1.3, 2.4);

    // The wall is the flank of a separate building beside the gap.
    const w = this.roof(98, -133, 111.4, -124, 6, Style.windows, 'nwe');
    this.panel(98, -124, 111.4, -123.96, 0, 4.2);
    this.ac(w, 104, -129, 4, 3);
    this.antenna(w, 109, -131, 8);
  }

  // --- 5. Everything together ------------------------------------------------

  private sectionFive(): void {
    const g = this.roof(113, -146, 135, -110, 0.2, Style.bands, 'es');
    this.checkpoint('CROSSWIND', g, { x0: 113, z0: -132, x1: 135, z1: -110 }, 121, -119, 'n', -13);
    this.hint(113, -138, 135, -110, 'E', 'Turn left. Vault the red barrier without slowing down.');
    this.stripe(g, 121.6, -131, 122.4, -121);
    this.barrier(g, 113, -135.2, 135, -134.3, 1.15);
    this.mark(g, 122, -145.2, 5, 1.5);
    this.ac(g, 131, -121, 4, 5);
    this.tank(g, 132, -129, 1.4, 3);
    this.ac(g, 116, -141, 2.4, 3);

    const h = this.roof(110, -175, 134, -151, -0.6, Style.windows, 'we');
    this.hint(110, -165, 134, -138, 'C or CTRL', 'Slide, then run for the wall on the right.');
    this.duct(h, 110, -163, 134, -161);
    this.stripe(h, 123.4, -174, 124.1, -165);
    this.mark(h, 123.7, -174.2, 3.4, 1.5);
    this.hint(110, -192, 134, -165, 'WALL ON THE RIGHT', 'Run along it, then SPACE to leap off.');
    this.ac(h, 113, -170, 3, 4);

    const w = this.roof(126, -191, 135, -178, 5, Style.windows, 'nes');
    this.panel(125.96, -191, 126, -178, -1.2, 3.2);
    this.tank(w, 131, -185, 1.6, 2.6);

    const i = this.roof(106, -210, 130, -192.5, -0.6, Style.bands, 'we');
    this.hint(106, -211, 130, -192.5, 'SPACE', 'Jump at the ledge and hold W to climb.');
    this.ac(i, 108.5, -200, 2.4, 4);
    this.ac(i, 127.6, -204, 2.4, 3);

    const j = this.roof(106, -236, 130, -210, 2.2, Style.bands, 'we');
    this.checkpoint('HIGH LINE', j, { x0: 106, z0: -236, x1: 130, z1: -210 }, 119, -212, 'n', -13);
    this.block(j, 112, -210.1, 126, -209.98, 0.02, PAINT.red, Style.paint, -0.5);
    this.barrier(j, 106, -221.2, 130, -220.3, 1.05);
    this.hint(106, -224, 130, -210, 'E', 'Vault, then keep running for the cable.');
    this.hint(106, -240, 130, -224, 'JUMP FOR THE CABLE', 'You grab it automatically. SPACE lets go early.');
    this.ac(j, 109, -228, 3, 3);
    this.ac(j, 109, -215, 3, 3);
    this.stripe(j, 118.9, -236, 119.6, -223);

    const a = new Vector3(120.2, 5.35, -230.5);
    const b = new Vector3(111, -3.9, -293);
    this.lines.push({ a, b });
    this.gantry(a.x, j.y, a.z, a.y, j);
  }

  // --- 6. Flat out ------------------------------------------------------------

  private sectionSix(): void {
    const k = this.roof(98, -312, 124, -282, -7, Style.windows, 'wes');
    this.gantry(111, k.y, -293, -3.9, k);
    this.checkpoint('LAST LIGHT', k, { x0: 98, z0: -312, x1: 124, z1: -282 }, 111, -295.5, 'n', -20);
    this.hint(98, -312, 124, -282, 'SHIFT', 'Final sprint. Follow the red tower.');
    this.barrier(k, 98, -304.6, 124, -303.9, 0.75);
    this.mark(k, 111, -311.2, 5, 1.5);
    this.ac(k, 102, -300, 3, 3);
    this.ac(k, 120, -298, 3, 4);

    const l = this.roof(100, -341, 122, -317, -7.4, Style.bands, 'we');
    this.parapet(100, -341, 109.7, -341, l, 'n');
    this.parapet(112.3, -341, 122, -341, l, 'n');
    this.stripe(l, 110.7, -341, 111.3, -322);
    this.ac(l, 103, -328, 3, 4);
    this.tank(l, 118, -334, 1.6, 3);
    this.tank(l, 118, -329, 1.6, 3);
    this.bridge(109.9, -351, 112.1, -341, l.y);

    const m = this.roof(98, -378, 124, -351, -7.4, Style.windows, 'ne');
    this.parapet(98, -351, 109.7, -351, m, 's');
    this.parapet(112.3, -351, 124, -351, m, 's');
    this.stripe(m, 110.7, -365, 111.3, -351);
    this.stripe(m, 98, -365.6, 111.3, -365);
    this.mark(m, 98.8, -365.3, 1.5, 5);
    this.house(m, 113, -377.6, 121, -373, 3.2, 's');
    this.ac(m, 121, -360, 3, 4);

    const n = this.roof(66, -378, 93, -353, -8.2, Style.bands, 'ns');
    this.ramp(69.6, -365.5, n.y, 4.4, 3.6, 1, 'w');
    this.ac(n, 82, -374, 4, 3);
    this.ac(n, 75, -356, 4, 3);
    this.tank(n, 88, -356, 1.5, 2.8);
    this.hint(66, -378, 98, -353, 'RAMP', 'One big jump to the finish.');

    const o = this.roof(-12, -380, 58, -351, -8.8, Style.windows, 'nsw');
    this.hint(12, -380, 58, -351, 'SHIFT', 'All the way to the red gate.');
    this.barrier(o, 34, -380, 34.7, -351, 0.75, 'z');
    this.ac(o, 52, -377, 4, 3);
    this.ac(o, 52, -354, 4, 3);
    this.ac(o, 24, -375, 5, 3);
    this.tank(o, 26, -355, 1.6, 3);
    this.tank(o, 22, -355, 1.6, 3);
    this.stripe(o, 9, -365.8, 32, -365.2);
    this.finishGate(8, o);
    this.finish = { x0: -4, z0: -380, x1: 8, z1: -351, y: o.y };
    this.mast(-6, o.y, -365.5, 34, o);
    for (const z of [-379.4, -351.6]) for (const x of [57.4, 34, 8]) this.flag(o, x, z);
  }

  // --- Building blocks ---------------------------------------------------------

  private solid(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, ramp = false): void {
    this.colliders.push({ x0, y0, z0, x1, y1, z1, ramp });
  }

  private box(
    x0: number, y0: number, z0: number, x1: number, y1: number, z1: number,
    color: number, style: StyleId, on?: Roof,
  ): void {
    this.pieces.push({
      shape: 'box', color, style, on,
      x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2,
      sx: x1 - x0, sy: y1 - y0, sz: z1 - z0,
    });
  }

  private pole(x: number, y0: number, z: number, y1: number, r: number, color: number, on?: Roof): void {
    this.pieces.push({ shape: 'cylinder', x, y: (y0 + y1) / 2, z, sx: r * 2, sy: y1 - y0, sz: r * 2, color, style: Style.plain, on });
  }

  /** A building the runner can stand on. `sides` lists edges that get a parapet. */
  private roof(x0: number, z0: number, x1: number, z1: number, y: number, style: StyleId, sides: string): Roof {
    const r: Roof = { x0, z0, x1, z1, y };
    this.roofs.push(r);
    this.solid(x0, STREET_Y, z0, x1, y, z1);
    this.box(x0, STREET_Y, z0, x1, y - 1.1, z1, PAINT.white, style);
    // Slightly proud cornice so the roof line reads crisply against the facade.
    this.box(x0 - 0.14, y - 1.1, z0 - 0.14, x1 + 0.14, y - 0.25, z1 + 0.14, PAINT.white, Style.plain);
    this.box(x0, y - 0.25, z0, x1, y, z1, PAINT.white, Style.plain);
    if (sides.includes('w')) this.parapet(x0, z0, x0, z1, r, 'w');
    if (sides.includes('e')) this.parapet(x1, z0, x1, z1, r, 'e');
    if (sides.includes('n')) this.parapet(x0, z0, x1, z0, r, 'n');
    if (sides.includes('s')) this.parapet(x0, z1, x1, z1, r, 's');
    return r;
  }

  private parapet(x0: number, z0: number, x1: number, z1: number, r: Roof, side: 'n' | 'e' | 's' | 'w'): void {
    const t = 0.36, h = 0.72;
    const ax = side === 'e' ? x0 - t : x0, bx = side === 'w' ? x1 + t : x1;
    const az = side === 's' ? z0 - t : z0, bz = side === 'n' ? z1 + t : z1;
    this.solid(ax, r.y, az, bx, r.y + h, bz);
    this.box(ax, r.y, az, bx, r.y + h - 0.1, bz, PAINT.pale, Style.plain, r);
    this.box(ax - 0.05, r.y + h - 0.1, az - 0.05, bx + 0.05, r.y + h, bz + 0.05, PAINT.white, Style.plain);
    // Handrail above the parapet, set on slim posts.
    const alongX = side === 'n' || side === 's';
    const len = alongX ? bx - ax : bz - az;
    const cx = (ax + bx) / 2, cz = (az + bz) / 2;
    const top = r.y + h + 0.42;
    const posts = Math.max(1, Math.round(len / 3));
    for (let i = 0; i <= posts; i++) {
      const o = -len / 2 + 0.2 + ((len - 0.4) * i) / posts;
      this.pole(alongX ? cx + o : cx, r.y + h, alongX ? cz : cz + o, top, 0.025, PAINT.grey);
    }
    if (alongX) this.box(ax, top - 0.03, cz - 0.03, bx, top + 0.03, cz + 0.03, PAINT.grey, Style.paint);
    else this.box(cx - 0.03, top - 0.03, az, cx + 0.03, top + 0.03, bz, PAINT.grey, Style.paint);
    this.solid(alongX ? ax : cx - 0.04, r.y + h, alongX ? cz - 0.04 : az, alongX ? bx : cx + 0.04, top, alongX ? cz + 0.04 : bz);
  }

  private block(
    r: Roof, x0: number, z0: number, x1: number, z1: number, h: number,
    color: number, style: StyleId, base = 0,
  ): void {
    if (h > 0.05) this.solid(x0, r.y + base, z0, x1, r.y + base + h, z1);
    this.box(x0, r.y + base, z0, x1, h > 0.05 ? r.y + base + h : r.y, z1, color, style, h > 0.05 ? r : undefined);
  }

  /** Full-width duct on legs: the way through is underneath. */
  private duct(r: Roof, x0: number, z0: number, x1: number, z1: number, color: number = PAINT.red): void {
    const y0 = r.y + DUCT_CLEARANCE, y1 = y0 + 1.15;
    this.solid(x0, y0, z0, x1, y1, z1);
    const inset = 0.36;
    const alongX = x1 - x0 > z1 - z0;
    const ix = alongX ? inset : 0, iz = alongX ? 0 : inset;
    this.box(x0 + ix, y0, z0 + iz, x1 - ix, y1, z1 - iz, color, Style.duct);
    if (color !== PAINT.red) {
      // Pale ducts still carry a red lip on the approach side.
      if (alongX) this.box(x0 + ix, y0 - 0.01, z1 - 0.05, x1 - ix, y0 + 0.2, z1 + 0.03, PAINT.red, Style.paint);
      else this.box(x0 - 0.03, y0 - 0.01, z0 + iz, x0 + 0.05, y0 + 0.2, z1 - iz, PAINT.red, Style.paint);
    }
    // Legs sit against the parapets, well clear of the running line.
    for (const s of [0, 1]) {
      const cx = alongX ? (s ? x1 - 0.8 : x0 + 0.8) : (x0 + x1) / 2;
      const cz = alongX ? (z0 + z1) / 2 : s ? z1 - 0.8 : z0 + 0.8;
      this.solid(cx - 0.12, r.y, cz - 0.12, cx + 0.12, y0, cz + 0.12);
      this.box(cx - 0.12, r.y, cz - 0.12, cx + 0.12, y0, cz + 0.12, PAINT.dark, Style.paint, r);
    }
  }

  /** Red waist-high pipe run: jump it or vault it. */
  private barrier(r: Roof, x0: number, z0: number, x1: number, z1: number, h: number, along: 'x' | 'z' = 'x'): void {
    const ex = along === 'x' ? 0.36 : 0, ez = along === 'z' ? 0.36 : 0;
    const ix = along === 'x' ? 0 : 0.1, iz = along === 'z' ? 0 : 0.1;
    this.solid(x0, r.y, z0, x1, r.y + h, z1);
    this.box(x0 + ex, r.y + 0.12, z0 + ez, x1 - ex, r.y + h, z1 - ez, PAINT.red, Style.duct);
    this.box(x0 + ex + ix, r.y, z0 + ez + iz, x1 - ex - ix, r.y + 0.12, z1 - ez - iz, PAINT.dark, Style.paint, r);
  }

  private mark(r: Roof, x: number, z: number, sx: number, sz: number): void {
    this.box(x - sx / 2, r.y, z - sz / 2, x + sx / 2, r.y + 0.025, z + sz / 2, PAINT.red, Style.paint);
  }

  private stripe(r: Roof, x0: number, z0: number, x1: number, z1: number): void {
    this.box(x0, r.y, z0, x1, r.y + 0.015, z1, PAINT.red, Style.paint);
  }

  private panel(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): void {
    this.box(x0, y0, z0, x1, y1, z1, PAINT.red, Style.paint);
  }

  private bridge(x0: number, z0: number, x1: number, z1: number, y: number): void {
    this.solid(x0, y - 0.3, z0, x1, y, z1);
    this.box(x0, y - 0.3, z0, x1, y, z1, PAINT.pale, Style.plain);
    const e = 0.14;
    if (x1 - x0 > z1 - z0) {
      this.box(x0, y - 0.42, z0 - e, x1, y + 0.02, z0 + 0.06, PAINT.red, Style.paint);
      this.box(x0, y - 0.42, z1 - 0.06, x1, y + 0.02, z1 + e, PAINT.red, Style.paint);
    } else {
      this.box(x0 - e, y - 0.42, z0, x0 + 0.06, y + 0.02, z1, PAINT.red, Style.paint);
      this.box(x1 - 0.06, y - 0.42, z0, x1 + e, y + 0.02, z1, PAINT.red, Style.paint);
    }
  }

  /** Ramp ending at a roof edge. Physically a run of tiny steps under a smooth slope. */
  private ramp(x: number, z: number, y: number, width: number, length: number, height: number, dir: Heading): void {
    const n = 12;
    for (let i = 0; i < n; i++) {
      const top = y + (height * (i + 1)) / n;
      const a = (length * i) / n, b = length;
      if (dir === 'n') this.solid(x - width / 2, y, z - b, x + width / 2, top, z - a, true);
      else this.solid(x - b, y, z - width / 2, x - a, top, z + width / 2, true);
    }
    this.ramps.push({ x, y, z, width, length, height, dir });
  }

  private ac(r: Roof, x: number, z: number, w: number, d: number): void {
    const h = 1.25;
    const x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2;
    this.solid(x0, r.y, z0, x1, r.y + h, z1);
    this.box(x0 + 0.08, r.y, z0 + 0.08, x1 - 0.08, r.y + 0.16, z1 - 0.08, PAINT.dark, Style.paint, r);
    this.box(x0, r.y + 0.16, z0, x1, r.y + h, z1, PAINT.pale, Style.louvre);
    const fan = Math.min(w, d) * 0.36;
    const count = Math.max(1, Math.floor(Math.max(w, d) / (fan * 2.5)));
    for (let i = 0; i < count; i++) {
      const o = ((i + 0.5) / count - 0.5) * Math.max(w, d);
      const fx = w >= d ? x + o : x, fz = w >= d ? z : z + o;
      this.pole(fx, r.y + h, fz, r.y + h + 0.1, fan, PAINT.grey);
      this.pole(fx, r.y + h + 0.1, fz, r.y + h + 0.11, fan * 0.86, PAINT.dark);
    }
  }

  private tank(r: Roof, x: number, z: number, radius: number, h: number): void {
    const q = radius * 0.9;
    this.solid(x - q, r.y, z - q, x + q, r.y + h, z + q);
    this.box(x - q, r.y, z - q, x + q, r.y + 0.2, z + q, PAINT.grey, Style.plain, r);
    this.pole(x, r.y + 0.2, z, r.y + h, radius, PAINT.white);
    this.pole(x, r.y + h, z, r.y + h + 0.12, radius * 0.7, PAINT.grey);
    this.pole(x, r.y + h * 0.62, z, r.y + h * 0.72, radius + 0.03, PAINT.orange);
  }

  private antenna(r: Roof, x: number, z: number, h: number): void {
    this.solid(x - 0.2, r.y, z - 0.2, x + 0.2, r.y + 0.6, z + 0.2);
    this.box(x - 0.2, r.y, z - 0.2, x + 0.2, r.y + 0.6, z + 0.2, PAINT.grey, Style.plain, r);
    this.pole(x, r.y, z, r.y + h, 0.045, PAINT.dark);
    this.box(x - 0.7, r.y + h * 0.8, z - 0.02, x + 0.7, r.y + h * 0.8 + 0.04, z + 0.02, PAINT.dark, Style.paint);
    this.box(x - 0.45, r.y + h * 0.9, z - 0.02, x + 0.45, r.y + h * 0.9 + 0.04, z + 0.02, PAINT.dark, Style.paint);
  }

  private flag(r: Roof, x: number, z: number): void {
    this.pole(x, r.y, z, r.y + 4.2, 0.04, PAINT.grey);
    this.flags.push({ x, y: r.y + 3.6, z, color: PAINT.orange });
  }

  /** Stair head with a red door. */
  private house(r: Roof, x0: number, z0: number, x1: number, z1: number, h: number, door: 'n' | 's'): void {
    this.solid(x0, r.y, z0, x1, r.y + h, z1);
    this.box(x0, r.y, z0, x1, r.y + h - 0.25, z1, PAINT.white, Style.plain, r);
    this.box(x0 - 0.2, r.y + h - 0.25, z0 - 0.2, x1 + 0.2, r.y + h, z1 + 0.2, PAINT.pale, Style.plain);
    const cx = (x0 + x1) / 2;
    const zf = door === 'n' ? z0 : z1;
    this.box(cx - 0.75, r.y, zf - 0.06, cx + 0.75, r.y + 2.3, zf + 0.06, PAINT.dark, Style.paint);
    this.box(cx - 0.62, r.y, zf - 0.09, cx + 0.62, r.y + 2.18, zf + 0.09, PAINT.red, Style.paint);
    this.box(cx + 0.36, r.y + 1, zf - 0.14, cx + 0.46, r.y + 1.16, zf + 0.14, PAINT.pale, Style.paint);
  }

  /** Portal frame holding one end of the cable. */
  private gantry(x: number, y: number, z: number, cableY: number, r: Roof): void {
    for (const s of [-1.7, 1.7]) {
      this.solid(x + s - 0.13, y, z - 0.13, x + s + 0.13, cableY + 0.5, z + 0.13);
      this.box(x + s - 0.13, y, z - 0.13, x + s + 0.13, cableY + 0.5, z + 0.13, PAINT.red, Style.paint, r);
      this.box(x + s - 0.32, y, z - 0.32, x + s + 0.32, y + 0.1, z + 0.32, PAINT.dark, Style.paint, r);
    }
    this.box(x - 1.83, cableY + 0.24, z - 0.13, x + 1.83, cableY + 0.5, z + 0.13, PAINT.red, Style.paint);
    this.box(x - 0.1, cableY - 0.05, z - 0.1, x + 0.1, cableY + 0.26, z + 0.1, PAINT.dark, Style.paint);
  }

  /** Red lattice mast, a landmark visible from far back along the route. */
  private mast(x: number, y: number, z: number, h: number, r: Roof): void {
    const w = 0.8;
    this.solid(x - w - 0.15, y, z - w - 0.15, x + w + 0.15, y + h, z + w + 0.15);
    this.box(x - w - 0.35, y, z - w - 0.35, x + w + 0.35, y + 0.16, z + w + 0.35, PAINT.red, Style.paint, r);
    this.pieces.push(...latticeMast(x, y, z, h, w));
  }

  private finishGate(x: number, r: Roof): void {
    const z0 = -371.5, z1 = -359.5, h = 5.4;
    for (const z of [z0, z1]) {
      this.solid(x - 0.45, r.y, z - 0.45, x + 0.45, r.y + h, z + 0.45);
      this.box(x - 0.45, r.y, z - 0.45, x + 0.45, r.y + h, z + 0.45, PAINT.red, Style.paint, r);
    }
    this.box(x - 0.45, r.y + h, z0 - 0.45, x + 0.45, r.y + h + 1.5, z1 + 0.45, PAINT.red, Style.paint);
    this.signs.push({ x: x + 0.47, y: r.y + h + 0.75, z: (z0 + z1) / 2, w: 8, h: 1.2, ry: Math.PI / 2, text: 'FINISH', bg: '#e00a1e', fg: '#ffffff' });
    this.box(x - 1.2, r.y, z0, x + 1.2, r.y + 0.02, z1, PAINT.red, Style.paint);
  }

  private hint(x0: number, z0: number, x1: number, z1: number, keys: string, text: string): void {
    this.hints.push({ zone: { x0, z0, x1, z1 }, keys, text });
  }

  private checkpoint(name: string, r: Roof, zone: Zone, x: number, z: number, dir: Heading, killY: number): void {
    this.checkpoints.push({ name, zone, floor: r.y, spawn: new Vector3(x, r.y, z), yaw: YAW_OF[dir], killY });
  }
}

/** Four red legs with ring and diagonal bracing. Shared with the background city. */
export function latticeMast(x: number, y: number, z: number, h: number, w: number): Piece[] {
  const out: Piece[] = [];
  const beam = (sx: number, sy: number, sz: number, px: number, py: number, pz: number, rx = 0, rz = 0): void => {
    out.push({ shape: 'box', x: px, y: py, z: pz, sx, sy, sz, rx, rz, color: PAINT.red, style: Style.paint });
  };
  const t = w * 0.17;
  for (const ix of [-w, w]) for (const iz of [-w, w]) beam(t, h, t, x + ix, y + h / 2, z + iz);
  const bay = w * 2.6;
  const n = Math.max(1, Math.floor(h / bay));
  const diag = Math.hypot(bay, w * 2);
  const angle = Math.atan2(w * 2, bay);
  for (let i = 1; i <= n; i++) {
    const cy = y + (h * i) / n;
    for (const s of [-w, w]) {
      beam(w * 2, t * 0.8, t * 0.8, x, cy, z + s);
      beam(t * 0.8, t * 0.8, w * 2, x + s, cy, z);
    }
    const flip = i % 2 ? 1 : -1;
    const my = cy - h / n / 2;
    for (const s of [-w, w]) {
      beam(t * 0.5, diag, t * 0.5, x, my, z + s, 0, angle * flip);
      beam(t * 0.5, diag, t * 0.5, x + s, my, z, angle * flip, 0);
    }
  }
  return out;
}
