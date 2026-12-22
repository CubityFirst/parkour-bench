import { DEG } from '../util/math';
import type {
  Collider,
  ColliderShape,
  Piece,
  PieceKind,
  Vec3,
} from './types';

/** Kinds without a collider: painted markings, flush details, slim poles, and frames that have their own. */
const NO_COLLIDER: ReadonlySet<PieceKind> = new Set<PieceKind>([
  'door',
  'arrow',
  'edgeStrip',
  'numeral',
  'finishPad',
  'finishGate',
  'gantry',
  'bannerFlag',
]);

/** Too thin or too round to be run along. */
const NO_WALL_RUN: ReadonlySet<PieceKind> = new Set<PieceKind>([
  'post',
  'mast',
  'waterTank',
  'railing',
  'pipe',
  'crate',
  'planter',
  'antenna',
  'dish',
]);

/** Nothing to hold on to, and nothing to stand on. */
const NO_CLIMB: ReadonlySet<PieceKind> = new Set<PieceKind>(['antenna', 'dish', 'mast', 'waterTank']);

const METAL: ReadonlySet<PieceKind> = new Set<PieceKind>([
  'pipe',
  'duct',
  'overheadDuct',
  'acUnit',
  'fanCluster',
  'bridge',
  'ramp',
  'platform',
  'post',
  'mast',
  'vaultBox',
]);

export type PieceOptions = Partial<
  Pick<Piece, 'route' | 'variant' | 'facade' | 'accent' | 'text' | 'parapet'>
> & {
  /** Extra rotation in degrees, on top of the section heading. Positive turns left (counter-clockwise). */
  turn?: number;
};

/** Sizes are always given as width (across the route), height, depth (along the route). */
export interface Size {
  w: number;
  h: number;
  d: number;
}

/**
 * Local coordinate system of one course section. Everything is placed by
 * `f` (metres forward along the running direction) and `r` (metres to the right).
 */
export class SectionFrame {
  readonly yaw: number;
  private readonly sin: number;
  private readonly cos: number;

  constructor(
    readonly section: number,
    readonly originX: number,
    readonly originZ: number,
    /** Compass heading in degrees: 0 = towards -Z, positive = turned right. */
    readonly heading: number,
  ) {
    this.yaw = -heading * DEG;
    this.sin = Math.sin(this.yaw);
    this.cos = Math.cos(this.yaw);
  }

  point(f: number, r: number, y = 0): Vec3 {
    return {
      x: this.originX - this.sin * f + this.cos * r,
      y,
      z: this.originZ - this.cos * f - this.sin * r,
    };
  }

  /** Inverse of point(): world position to (f, r). */
  local(x: number, z: number): { f: number; r: number } {
    const dx = x - this.originX;
    const dz = z - this.originZ;
    return { f: -dx * this.sin - dz * this.cos, r: dx * this.cos - dz * this.sin };
  }

  /** A frame that starts on this one's (f, r) with a different heading. */
  branch(section: number, f: number, r: number, heading: number): SectionFrame {
    const p = this.point(f, r);
    return new SectionFrame(section, p.x, p.z, heading);
  }
}

/** Collects pieces and their matching colliders, so what you see is always what you hit. */
export class LevelBuilder {
  readonly pieces: Piece[] = [];
  readonly colliders: Collider[] = [];

  /** Adds a piece whose footprint centre is at (f, r) and whose bottom is at height y. */
  add(
    frame: SectionFrame,
    kind: PieceKind,
    f: number,
    r: number,
    y: number,
    size: Size,
    options: PieceOptions = {},
  ): Piece {
    const p = frame.point(f, r);
    const piece: Piece = {
      kind,
      x: p.x,
      y,
      z: p.z,
      w: size.w,
      h: size.h,
      d: size.d,
      yaw: frame.yaw + (options.turn ?? 0) * DEG,
      route: options.route ?? false,
      section: frame.section,
      variant: options.variant ?? this.pieces.length % 7,
      facade: options.facade,
      accent: options.accent,
      text: options.text,
      parapet: options.parapet,
    };
    this.pieces.push(piece);
    if (!NO_COLLIDER.has(kind)) this.addCollider(piece, kind === 'ramp' ? 'ramp' : 'box');
    return piece;
  }

  private addCollider(piece: Piece, shape: ColliderShape): void {
    this.pushCollider({
      shape,
      x: piece.x,
      z: piece.z,
      y0: piece.y,
      y1: piece.y + piece.h,
      yLow: piece.y,
      hw: piece.w / 2,
      hd: piece.d / 2,
      yaw: piece.yaw,
      surface: METAL.has(piece.kind) ? 'metal' : piece.kind === 'skylight' ? 'glass' : 'concrete',
      wallRun: !NO_WALL_RUN.has(piece.kind),
      climb: !NO_CLIMB.has(piece.kind),
      guide: piece.kind === 'wallPanel',
    });
  }

  private pushCollider(c: Omit<Collider, 'id' | 'cos' | 'sin'>): void {
    this.colliders.push({ ...c, id: this.colliders.length, cos: Math.cos(c.yaw), sin: Math.sin(c.yaw) });
  }

  /** Extra collider without a mesh of its own, for the legs of frames whose mesh is one piece. */
  private addHiddenCollider(frame: SectionFrame, f: number, r: number, y: number, size: Size): void {
    const p = frame.point(f, r);
    this.pushCollider({
      shape: 'box',
      x: p.x,
      z: p.z,
      y0: y,
      y1: y + size.h,
      yLow: y,
      hw: size.w / 2,
      hd: size.d / 2,
      yaw: frame.yaw,
      surface: 'metal',
      wallRun: false,
      climb: false,
      guide: false,
    });
  }

  /**
   * A building from the street up to a walkable roof, spanning f0..f1 and r0..r1.
   * Parapets are raised along every listed edge; open edges are where the route enters and leaves.
   */
  building(
    frame: SectionFrame,
    f0: number,
    f1: number,
    r0: number,
    r1: number,
    top: number,
    parapetEdges: string,
    options: PieceOptions = {},
  ): Piece {
    const parapet = {
      n: parapetEdges.includes('n'),
      s: parapetEdges.includes('s'),
      e: parapetEdges.includes('e'),
      w: parapetEdges.includes('w'),
    };
    const w = r1 - r0;
    const d = f1 - f0;
    const f = (f0 + f1) / 2;
    const r = (r0 + r1) / 2;
    const piece = this.add(frame, 'building', f, r, 0, { w, h: top, d }, { ...options, parapet });

    const t = PARAPET.thickness;
    const h = PARAPET.height;
    const o: PieceOptions = { variant: 0, accent: options.accent };
    if (parapet.n) this.add(frame, 'parapet', f1 - t / 2, r, top, { w, h, d: t }, o);
    if (parapet.s) this.add(frame, 'parapet', f0 + t / 2, r, top, { w, h, d: t }, o);
    const sideD = d - (parapet.n ? t : 0) - (parapet.s ? t : 0);
    const sideF = f + ((parapet.s ? t : 0) - (parapet.n ? t : 0)) / 2;
    if (parapet.e) this.add(frame, 'parapet', sideF, r1 - t / 2, top, { w: t, h, d: sideD }, o);
    if (parapet.w) this.add(frame, 'parapet', sideF, r0 + t / 2, top, { w: t, h, d: sideD }, o);
    return piece;
  }

  /** Portal frame: two legs and a crossbeam to run through. The opening is `size.w` minus the legs. */
  portal(
    frame: SectionFrame,
    kind: 'gantry' | 'finishGate',
    f: number,
    r: number,
    y: number,
    size: Size,
    leg: number,
    options: PieceOptions = {},
  ): Piece {
    const side = size.w / 2 - leg / 2;
    this.addHiddenCollider(frame, f, r - side, y, { w: leg, h: size.h, d: size.d });
    this.addHiddenCollider(frame, f, r + side, y, { w: leg, h: size.h, d: size.d });
    this.addHiddenCollider(frame, f, r, y + size.h - leg, { w: size.w - leg * 2, h: leg, d: size.d });
    return this.add(frame, kind, f, r, y, size, { route: true, ...options });
  }
}

const PARAPET = { height: 0.5, thickness: 0.36 } as const;
