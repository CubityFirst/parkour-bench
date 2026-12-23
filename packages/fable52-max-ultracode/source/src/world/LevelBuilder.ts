/**
 * Authoring helper for the course. Collects solids, scenery, checkpoints and the intended line,
 * then freezes them into a `LevelData`. Pure data: no rendering, no collision queries.
 *
 * World axes: +X east, +Y up, +Z south (north is -Z). Units are metres.
 */
import { aabb, type AABB, type Vec3 } from '../core/math';
import type { SurfaceType } from '../player/PlayerTypes';
import type {
  Checkpoint,
  Decor,
  DecorKind,
  FinishLine,
  HintMove,
  HintZone,
  LevelData,
  MarkingStyle,
  RouteNode,
  SectionInfo,
  Solid,
  SolidKind,
  SolidStyle,
  Tone,
} from './LevelTypes';

/** Yaw values for the four compass headings (yaw 0 faces -Z; positive yaw turns left). */
export const HEADING = {
  north: 0,
  west: Math.PI / 2,
  south: Math.PI,
  east: -Math.PI / 2,
} as const;

/** Roof edges: north is the -Z edge, south +Z, east +X, west -X. */
export type EdgeSide = 'n' | 's' | 'e' | 'w';

/** Footprint on the ground plane. */
export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

export interface SolidOptions {
  tone?: Tone;
  surface?: SurfaceType;
  wallRun?: boolean;
  climbable?: boolean;
  visible?: boolean;
  style?: SolidStyle;
  text?: string;
  stop?: number;
  name?: string;
}

interface KindDefaults {
  tone: Tone;
  surface: SurfaceType;
  wallRun: boolean;
  climbable: boolean;
}

/** Sensible flags per kind, so course code only states the exceptions. */
const KIND_DEFAULTS: Readonly<Record<SolidKind, KindDefaults>> = {
  building: { tone: 'base', surface: 'concrete', wallRun: true, climbable: true },
  deck: { tone: 'base', surface: 'metal', wallRun: false, climbable: true },
  wall: { tone: 'base', surface: 'concrete', wallRun: true, climbable: true },
  parapet: { tone: 'base', surface: 'concrete', wallRun: false, climbable: true },
  duct: { tone: 'metal', surface: 'metal', wallRun: false, climbable: true },
  unit: { tone: 'metal', surface: 'metal', wallRun: false, climbable: true },
  block: { tone: 'alt', surface: 'concrete', wallRun: false, climbable: true },
  rail: { tone: 'dark', surface: 'metal', wallRun: false, climbable: true },
  pipe: { tone: 'metal', surface: 'metal', wallRun: false, climbable: true },
  panel: { tone: 'signal', surface: 'panel', wallRun: true, climbable: true },
  door: { tone: 'dark', surface: 'metal', wallRun: false, climbable: false },
  support: { tone: 'dark', surface: 'metal', wallRun: false, climbable: false },
  glass: { tone: 'glass', surface: 'glass', wallRun: true, climbable: true },
  step: { tone: 'base', surface: 'concrete', wallRun: false, climbable: true },
  totem: { tone: 'signal', surface: 'metal', wallRun: false, climbable: false },
  mast: { tone: 'dark', surface: 'metal', wallRun: false, climbable: false },
};

/** How far below roof level building masses reach: far enough to vanish into the haze. */
export const BUILDING_DEPTH = 260;

/** A stop's marker pillar and the ring painted on the deck around its respawn point. */
export const STOP_TOTEM_WIDTH = 0.45;
export const STOP_TOTEM_HEIGHT = 4.8;
export const STOP_RING_DIAMETER = 3.0;

/** Launch threshold: depth of the strip on the deck, how far it wraps down the outer face, and the length of the coloured parapet ends beside it. */
export const THRESHOLD_DEPTH = 1.2;
export const THRESHOLD_WRAP = 0.3;
export const THRESHOLD_STUB = 0.6;

/** Outward yaw of each roof edge. */
const EDGE_YAW: Readonly<Record<EdgeSide, number>> = { n: 0, w: Math.PI / 2, s: Math.PI, e: -Math.PI / 2 };

export interface EdgeOptions extends SolidOptions {
  /** 'parapet' (solid low wall) or 'rail' (open railing). Default 'parapet'. */
  kind?: 'parapet' | 'rail';
  /** Height above the roof. Default 1.1. */
  height?: number;
  /** Default 0.3 for parapets, 0.08 for rails. */
  thickness?: number;
  /** Sides to build. Default all four. */
  sides?: EdgeSide[];
  /**
   * Openings per side, as [from, to] ranges along that edge (X for n/s, Z for e/w).
   * Plain gaps: doorways onto bridges, places where a structure meets the edge.
   */
  openings?: Partial<Record<EdgeSide, Array<[number, number]>>>;
  /**
   * Launch thresholds per side, as [from, to] ranges like `openings`. Each one is an opening
   * whose deck carries the signal strip with white keys (see `threshold`) and whose flanking
   * parapet ends are in the signal tone: the place to jump from.
   */
  thresholds?: Partial<Record<EdgeSide, Array<[number, number]>>>;
}

export class LevelBuilder {
  readonly solids: Solid[] = [];
  readonly decor: Decor[] = [];
  readonly checkpoints: Checkpoint[] = [];
  readonly hints: HintZone[] = [];
  readonly sections: SectionInfo[] = [];
  readonly route: RouteNode[] = [];
  private finishLine: FinishLine | null = null;
  private currentSection = 0;

  constructor(readonly name: string) {}

  // ------------------------------------------------------------------ solids

  /** Add any solid box. Every other solid helper ends up here. */
  solid(kind: SolidKind, box: AABB, options: SolidOptions = {}): Solid {
    const label = options.name ?? kind;
    for (const v of [box.minX, box.minY, box.minZ, box.maxX, box.maxY, box.maxZ]) {
      if (!Number.isFinite(v)) throw new Error(`LevelBuilder: non-finite coordinate in solid "${label}"`);
    }
    if (!(box.maxX > box.minX && box.maxY > box.minY && box.maxZ > box.minZ)) {
      throw new Error(`LevelBuilder: solid "${label}" has no volume (${JSON.stringify(box)})`);
    }
    const d = KIND_DEFAULTS[kind];
    const solid: Solid = {
      id: this.solids.length,
      kind,
      minX: box.minX,
      minY: box.minY,
      minZ: box.minZ,
      maxX: box.maxX,
      maxY: box.maxY,
      maxZ: box.maxZ,
      tone: options.tone ?? d.tone,
      surface: options.surface ?? d.surface,
      wallRun: options.wallRun ?? d.wallRun,
      climbable: options.climbable ?? d.climbable,
      visible: options.visible ?? true,
    };
    if (options.style !== undefined) solid.style = options.style;
    if (options.text !== undefined) solid.text = options.text;
    if (options.stop !== undefined) solid.stop = options.stop;
    if (options.name !== undefined) solid.name = options.name;
    this.solids.push(solid);
    return solid;
  }

  /** Box from a footprint and a vertical range. */
  box(kind: SolidKind, rect: Rect, bottom: number, top: number, options: SolidOptions = {}): Solid {
    const r = normalizeRect(rect);
    return this.solid(kind, aabb(r.x0, bottom, r.z0, r.x1, top, r.z1), options);
  }

  /** Tower mass whose top face is a roof at `top`. Reaches far below into the haze. */
  building(rect: Rect, top: number, options: SolidOptions & { depth?: number } = {}): Solid {
    return this.box('building', rect, top - (options.depth ?? BUILDING_DEPTH), top, options);
  }

  /** Thin slab (bridge, catwalk, platform, landing) whose walking surface is at `top`. */
  deck(rect: Rect, top: number, thickness = 0.3, options: SolidOptions = {}): Solid {
    return this.box('deck', rect, top - thickness, top, options);
  }

  /** Free-standing wall or rooftop structure from `bottom` to `top`. */
  wall(rect: Rect, bottom: number, top: number, options: SolidOptions = {}): Solid {
    return this.box('wall', rect, bottom, top, options);
  }

  /**
   * Parapets or railings around a roof, with openings. Corner posts are not doubled: east and west
   * runs stop short of north and south runs when both are present.
   */
  edges(rect: Rect, roofY: number, options: EdgeOptions = {}): Solid[] {
    const r = normalizeRect(rect);
    const kind = options.kind ?? 'parapet';
    const height = options.height ?? 1.1;
    const t = options.thickness ?? (kind === 'rail' ? 0.08 : 0.3);
    const sides = options.sides ?? (['n', 's', 'e', 'w'] as EdgeSide[]);
    const has = (side: EdgeSide): boolean => sides.includes(side);
    const made: Solid[] = [];
    const { kind: _kind, height: _height, thickness: _thickness, sides: _sides, openings, thresholds, ...solidOptions } = options;
    void _kind;
    void _height;
    void _thickness;
    void _sides;

    for (const side of sides) {
      const alongX = side === 'n' || side === 's';
      // Range covered along the edge. East/west runs yield the corners to north/south runs.
      let from = alongX ? r.x0 : r.z0 + (has('n') ? t : 0);
      const end = alongX ? r.x1 : r.z1 - (has('s') ? t : 0);
      const ordered = ([a, b]: [number, number]): [number, number] => [Math.min(a, b), Math.max(a, b)];
      const launches = (thresholds?.[side] ?? []).map(ordered);
      const gaps = [...(openings?.[side] ?? []).map(ordered), ...launches];
      gaps.sort((a, b) => a[0] - b[0]);
      /** Parapet ends that touch a launch threshold are coloured, to frame the opening. */
      const bordersLaunch = (at: number): boolean => launches.some(([a, b]) => Math.abs(a - at) < 1e-6 || Math.abs(b - at) < 1e-6);
      const runs: Array<[number, number]> = [];
      for (const [gapFrom, gapTo] of gaps) {
        if (gapFrom > from) runs.push([from, Math.min(gapFrom, end)]);
        from = Math.max(from, gapTo);
      }
      if (from < end) runs.push([from, end]);

      const piece = (a: number, b: number, framing: boolean): void => {
        if (b - a < 0.05) return;
        let box: AABB;
        if (side === 'n') box = aabb(a, roofY, r.z0, b, roofY + height, r.z0 + t);
        else if (side === 's') box = aabb(a, roofY, r.z1 - t, b, roofY + height, r.z1);
        else if (side === 'w') box = aabb(r.x0, roofY, a, r.x0 + t, roofY + height, b);
        else box = aabb(r.x1 - t, roofY, a, r.x1, roofY + height, b);
        made.push(this.solid(kind, box, framing ? { ...solidOptions, tone: 'signal', style: 'plain' } : solidOptions));
      };
      for (const [a, b] of runs) {
        const startStub = bordersLaunch(a) ? Math.min(THRESHOLD_STUB, b - a) : 0;
        const endStub = bordersLaunch(b) ? Math.min(THRESHOLD_STUB, b - a - startStub) : 0;
        piece(a, a + startStub, true);
        piece(a + startStub, b - endStub, false);
        piece(b - endStub, b, true);
      }
      for (const [a, b] of launches) this.threshold(r, roofY, side, a, b);
    }
    return made;
  }

  /**
   * Paint of a launch threshold on the roof `rect` at height `roofY`: a signal strip
   * THRESHOLD_DEPTH deep across the range [from, to] of the given edge, white keys pointing out
   * over the edge, and the strip wrapped THRESHOLD_WRAP down the outer face. `edges` calls this
   * for its `thresholds`; call it directly for an edge that has no parapet.
   */
  threshold(rect: Rect, roofY: number, side: EdgeSide, from: number, to: number): void {
    const r = normalizeRect(rect);
    const a = Math.min(from, to);
    const b = Math.max(from, to);
    const yaw = EDGE_YAW[side];
    const paint = 0.02;
    let strip: AABB;
    let fascia: AABB;
    if (side === 'n') {
      strip = aabb(a, roofY, r.z0, b, roofY + paint, r.z0 + THRESHOLD_DEPTH);
      fascia = aabb(a, roofY - THRESHOLD_WRAP, r.z0 - paint, b, roofY, r.z0);
    } else if (side === 's') {
      strip = aabb(a, roofY, r.z1 - THRESHOLD_DEPTH, b, roofY + paint, r.z1);
      fascia = aabb(a, roofY - THRESHOLD_WRAP, r.z1, b, roofY, r.z1 + paint);
    } else if (side === 'w') {
      strip = aabb(r.x0, roofY, a, r.x0 + THRESHOLD_DEPTH, roofY + paint, b);
      fascia = aabb(r.x0 - paint, roofY - THRESHOLD_WRAP, a, r.x0, roofY, b);
    } else {
      strip = aabb(r.x1 - THRESHOLD_DEPTH, roofY, a, r.x1, roofY + paint, b);
      fascia = aabb(r.x1, roofY - THRESHOLD_WRAP, a, r.x1 + paint, roofY, b);
    }
    this.decorate('marking', strip, 'signal', { style: 'band', yaw });
    this.decorate('marking', { ...strip, minY: strip.maxY, maxY: strip.maxY + 0.01 }, 'white', { style: 'keys', yaw });
    this.decorate('marking', fascia, 'signal', { style: 'band', yaw });
  }

  // ------------------------------------------------------------------ route furniture

  /** Wall-run board: a signal panel marked with dashes ("run along this"). */
  runBoard(box: AABB, options: SolidOptions = {}): Solid {
    return this.solid('panel', box, { tone: 'signal', style: 'along', ...options });
  }

  /** Vault obstacle: a signal block marked with the bar ("go over this"). */
  hurdle(box: AABB, options: SolidOptions = {}): Solid {
    return this.solid('block', box, { tone: 'signal', style: 'over', ...options });
  }

  /** Raised duct: a signal duct marked with the fringe ("slide under this"). */
  lowDuct(box: AABB, options: SolidOptions = {}): Solid {
    return this.solid('duct', box, { tone: 'signal', style: 'under', ...options });
  }

  /**
   * Flight of steps rising from `fromY` to `toY` across the footprint, climbing toward `towardYaw`
   * (use HEADING). Each rise is at most `maxRise` so it can be walked without jumping.
   */
  steps(rect: Rect, fromY: number, toY: number, toward: EdgeSide, options: SolidOptions & { maxRise?: number } = {}): Solid[] {
    const r = normalizeRect(rect);
    const rise = toY - fromY;
    if (rise <= 0) throw new Error('LevelBuilder.steps: toY must be above fromY');
    const { maxRise, ...solidOptions } = options;
    const count = Math.max(1, Math.ceil(rise / (maxRise ?? 0.3)));
    const alongX = toward === 'e' || toward === 'w';
    const length = alongX ? r.x1 - r.x0 : r.z1 - r.z0;
    const run = length / count;
    const made: Solid[] = [];
    for (let i = 0; i < count; i++) {
      const top = fromY + (rise * (i + 1)) / count;
      // Each tread runs from its own riser to the high end, so the flight is solid underneath.
      let box: AABB;
      if (toward === 'e') box = aabb(r.x0 + run * i, fromY, r.z0, r.x1, top, r.z1);
      else if (toward === 'w') box = aabb(r.x0, fromY, r.z0, r.x1 - run * i, top, r.z1);
      else if (toward === 's') box = aabb(r.x0, fromY, r.z0 + run * i, r.x1, top, r.z1);
      else box = aabb(r.x0, fromY, r.z0, r.x1, top, r.z1 - run * i);
      made.push(this.solid('step', box, solidOptions));
    }
    return made;
  }

  // ------------------------------------------------------------------ scenery

  decorate(kind: DecorKind, box: AABB, tone: Tone, extra: Partial<Omit<Decor, 'kind' | 'box' | 'tone'>> = {}): Decor {
    const item: Decor = { kind, box: { ...box }, tone, ...extra };
    this.decor.push(item);
    return item;
  }

  /** Flat paint on a deck: a thin box lying on the surface at `y`. `yaw` is the direction of travel it is read from. */
  deckMarking(rect: Rect, y: number, tone: Tone, style: MarkingStyle, yaw = 0): Decor {
    const r = normalizeRect(rect);
    return this.decorate('marking', aabb(r.x0, y, r.z0, r.x1, y + 0.02, r.z1), tone, { style, yaw });
  }

  /**
   * Run-along line on a deck: a signal strip with white dashes along its length ("go along
   * here"). Used for run-ups to wall runs and for the centre line of narrow bridges.
   */
  lane(rect: Rect, y: number, yaw = 0): void {
    const r = normalizeRect(rect);
    this.decorate('marking', aabb(r.x0, y, r.z0, r.x1, y + 0.02, r.z1), 'signal', { style: 'band', yaw });
    this.decorate('marking', aabb(r.x0, y + 0.02, r.z0, r.x1, y + 0.03, r.z1), 'white', { style: 'dashes', yaw });
  }

  /** Lettering or numerals painted on a deck, filling the footprint, read by someone travelling along `yaw`. */
  deckLabel(rect: Rect, y: number, text: string, tone: Tone = 'base', yaw = 0): Decor {
    const r = normalizeRect(rect);
    return this.decorate('label', aabb(r.x0, y, r.z0, r.x1, y + 0.02, r.z1), tone, { text, yaw });
  }

  // ------------------------------------------------------------------ gameplay volumes

  /** Start a new section of the course. Call before the checkpoint that opens it. */
  section(name: string): SectionInfo {
    const info: SectionInfo = { number: this.sections.length + 1, name, startCheckpoint: this.checkpoints.length };
    this.sections.push(info);
    this.currentSection = info.number;
    return info;
  }

  /**
   * Add a checkpoint. `trigger` should span the whole width of the roof so no racing line can
   * miss it. `spawn` is the feet position and facing after a respawn; `killY` is the height below
   * which the player is sent back while this checkpoint is the active one.
   */
  checkpoint(name: string, trigger: AABB, spawn: Vec3, yaw: number, killY: number): Checkpoint {
    const checkpoint: Checkpoint = {
      id: this.checkpoints.length,
      name,
      trigger: { ...trigger },
      spawn: { pos: { ...spawn }, yaw },
      killY,
    };
    this.checkpoints.push(checkpoint);
    return checkpoint;
  }

  /**
   * A stop: a checkpoint together with its totem beside the line and its ring on the deck around
   * the respawn point. `totem` is the base centre of the pillar (standing on the same deck as the
   * respawn point unless `y` is given); keep it clear of the racing line.
   */
  stop(name: string, trigger: AABB, spawn: Vec3, yaw: number, killY: number, totem: { x: number; z: number; y?: number }): Checkpoint {
    const checkpoint = this.checkpoint(name, trigger, spawn, yaw, killY);
    const number = String(checkpoint.id + 1).padStart(2, '0');
    const half = STOP_TOTEM_WIDTH / 2;
    const base = totem.y ?? spawn.y;
    this.solid('totem', aabb(totem.x - half, base, totem.z - half, totem.x + half, base + STOP_TOTEM_HEIGHT, totem.z + half), {
      text: number,
      stop: checkpoint.id,
      name: `totem ${number}`,
    });
    const radius = STOP_RING_DIAMETER / 2;
    this.decorate('marking', aabb(spawn.x - radius, spawn.y, spawn.z - radius, spawn.x + radius, spawn.y + 0.02, spawn.z + radius), 'signal', {
      style: 'ring',
      yaw,
      stop: checkpoint.id,
    });
    return checkpoint;
  }

  finish(trigger: AABB, pos: Vec3, yaw: number): FinishLine {
    this.finishLine = { trigger: { ...trigger }, pos: { ...pos }, yaw };
    return this.finishLine;
  }

  /**
   * Control hint shown while the player is inside `trigger`. With `until`, it is retired once the
   * player has performed that move in the zone; with `afterFalls`, it appears only after that many
   * falls since the active stop. `either` says the keys are alternatives, not a combination.
   */
  hint(trigger: AABB, keys: string[], text: string, options: { until?: HintMove; afterFalls?: number; either?: boolean } = {}): HintZone {
    const zone: HintZone = { trigger: { ...trigger }, keys: [...keys], text };
    if (options.either) zone.either = true;
    if (options.until !== undefined) zone.until = options.until;
    if (options.afterFalls !== undefined) zone.afterFalls = options.afterFalls;
    this.hints.push(zone);
    return zone;
  }

  /** Append a node to the intended line. */
  node(x: number, y: number, z: number, extra: Partial<Omit<RouteNode, 'x' | 'y' | 'z'>> = {}): RouteNode {
    const node: RouteNode = { x, y, z, section: this.currentSection, ...extra };
    this.route.push(node);
    return node;
  }

  // ------------------------------------------------------------------ output

  build(): LevelData {
    if (this.checkpoints.length === 0) throw new Error('LevelBuilder: the course needs a start checkpoint');
    if (!this.finishLine) throw new Error('LevelBuilder: the course needs a finish line');
    if (this.solids.length === 0) throw new Error('LevelBuilder: the course has no solids');

    const bounds = aabb(Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity);
    let lowestDeckY = Infinity;
    for (const s of this.solids) {
      bounds.minX = Math.min(bounds.minX, s.minX);
      bounds.minZ = Math.min(bounds.minZ, s.minZ);
      bounds.maxX = Math.max(bounds.maxX, s.maxX);
      bounds.maxY = Math.max(bounds.maxY, s.maxY);
      bounds.maxZ = Math.max(bounds.maxZ, s.maxZ);
      if (s.kind === 'building' || s.kind === 'deck') lowestDeckY = Math.min(lowestDeckY, s.maxY);
    }
    if (!Number.isFinite(lowestDeckY)) lowestDeckY = this.checkpoints[0]!.spawn.pos.y;
    // Building masses reach deep into the haze; the playable volume starts just under the lowest roof.
    bounds.minY = lowestDeckY - 40;

    let routeLength = 0;
    for (let i = 1; i < this.route.length; i++) {
      const a = this.route[i - 1]!;
      const b = this.route[i]!;
      routeLength += Math.hypot(b.x - a.x, b.z - a.z);
    }

    return {
      name: this.name,
      solids: this.solids,
      decor: this.decor,
      checkpoints: this.checkpoints,
      finish: this.finishLine,
      hints: this.hints,
      sections: this.sections,
      route: this.route,
      bounds,
      lowestDeckY,
      routeLength,
    };
  }
}

export function rect(x0: number, z0: number, x1: number, z1: number): Rect {
  return normalizeRect({ x0, z0, x1, z1 });
}

/** Rectangle from its centre and full size. */
export function rectAt(cx: number, cz: number, sizeX: number, sizeZ: number): Rect {
  return { x0: cx - sizeX / 2, z0: cz - sizeZ / 2, x1: cx + sizeX / 2, z1: cz + sizeZ / 2 };
}

function normalizeRect(r: Rect): Rect {
  return {
    x0: Math.min(r.x0, r.x1),
    z0: Math.min(r.z0, r.z1),
    x1: Math.max(r.x0, r.x1),
    z1: Math.max(r.z0, r.z1),
  };
}

/** Trigger volume standing on a floor: footprint plus a height range above `floorY`. */
export function volume(r: Rect, floorY: number, height = 4, below = 0.5): AABB {
  const n = normalizeRect(r);
  return aabb(n.x0, floorY - below, n.z0, n.x1, floorY + height, n.z1);
}
