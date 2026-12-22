import type { LevelDefinition, Piece } from '../types';

/** Axis-aligned rectangle in the local frame of a mass (+X right, +Z towards the entry side). */
export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export type Side = 's' | 'e' | 'n' | 'w';

/** One straight outer wall. Seen from outside, `t` runs from left to right along it. */
export interface WallEdge {
  side: Side;
  /** Centre of the wall line in the mass frame and rotation that turns +Z into its outward normal. */
  x: number;
  z: number;
  turn: number;
  length: number;
  leftConvex: boolean;
  rightConvex: boolean;
  parapet: boolean;
  /** Stands right against a taller neighbour: nobody ever sees it. */
  hidden: boolean;
  /** Where a lower, walkable roof touches this wall; null if the wall is free down to the street. */
  footing: { t0: number; t1: number; y: number } | null;
  /** Zones covered by a run wall mounted in front, in wall coordinates (t from the centre). */
  panels: { t0: number; t1: number; y0: number; y1: number }[];
}

/** One or more building pieces that read as a single volume. */
export interface Mass {
  /** The piece whose frame is used; it draws the whole mass. */
  lead: Piece;
  top: number;
  rects: Rect[];
  edges: WallEdge[];
}

const SIDES: { side: Side; turn: number }[] = [
  { side: 's', turn: 0 },
  { side: 'e', turn: Math.PI / 2 },
  { side: 'n', turn: Math.PI },
  { side: 'w', turn: -Math.PI / 2 },
];
const TOUCH = 0.02;
/** Neighbours closer than this leave no room for anything between the walls. */
const SLOT = 0.5;

/** Turns a rectangle so that the given side of it becomes its +Z side. */
function faceSide(r: Rect, side: Side): Rect {
  switch (side) {
    case 's':
      return r;
    case 'e':
      return { x0: -r.z1, x1: -r.z0, z0: r.x0, z1: r.x1 };
    case 'n':
      return { x0: -r.x1, x1: -r.x0, z0: -r.z1, z1: -r.z0 };
    case 'w':
      return { x0: r.z0, x1: r.z1, z0: -r.x1, z1: -r.x0 };
  }
}

/** Point on a turned side, back in the mass frame. */
function fromSide(side: Side, t: number, out: number): { x: number; z: number } {
  switch (side) {
    case 's':
      return { x: t, z: out };
    case 'e':
      return { x: out, z: -t };
    case 'n':
      return { x: -t, z: -out };
    case 'w':
      return { x: -out, z: t };
  }
}

/** Position of a piece in the frame of another one. */
export function toLocal(frame: Piece, x: number, z: number): { x: number; z: number } {
  const dx = x - frame.x;
  const dz = z - frame.z;
  const cos = Math.cos(frame.yaw);
  const sin = Math.sin(frame.yaw);
  return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
}

export function rectIn(frame: Piece, p: Piece): Rect {
  const c = toLocal(frame, p.x, p.z);
  return { x0: c.x - p.w / 2, x1: c.x + p.w / 2, z0: c.z - p.d / 2, z1: c.z + p.d / 2 };
}

const parallel = (a: Piece, b: Piece): boolean => Math.abs(a.yaw - b.yaw) < 0.01;

const touching = (a: Rect, b: Rect): boolean =>
  a.x0 < b.x1 + TOUCH && a.x1 > b.x0 - TOUCH && a.z0 < b.z1 + TOUCH && a.z1 > b.z0 - TOUCH;

type Interval = [number, number];

function subtract(intervals: Interval[], [a, b]: Interval): Interval[] {
  const rest: Interval[] = [];
  for (const [t0, t1] of intervals) {
    if (b <= t0 + TOUCH || a >= t1 - TOUCH) {
      rest.push([t0, t1]);
      continue;
    }
    if (a > t0 + TOUCH) rest.push([t0, a]);
    if (b < t1 - TOUCH) rest.push([b, t1]);
  }
  return rest;
}

/**
 * The course splits some roofs into several boxes to leave room for run walls. This joins equally
 * high, touching buildings and returns the outline of the union, so the result is one building with
 * one roof edge. Returns null for pieces that another piece of the group already draws.
 */
export function describeMass(piece: Piece, level: LevelDefinition): Mass | null {
  const top = piece.y + piece.h;
  const siblings = level.pieces.filter((p) => p.kind === 'building' && parallel(p, piece));
  const group = siblings.filter(
    (p) => p === piece || (Math.abs(p.y + p.h - top) < 0.01 && touching(rectIn(piece, p), rectIn(piece, piece))),
  );
  const lead = group[0];
  if (lead !== piece) return null;

  const rects = group.map((p) => rectIn(lead, p));
  const strangers = siblings
    .filter((p) => !group.includes(p) && Math.hypot(p.x - lead.x, p.z - lead.z) < 80)
    .map((p) => ({ top: p.y + p.h, rect: rectIn(lead, p) }));
  const runWalls = level.pieces.filter((p) => p.kind === 'wallPanel' && parallel(p, lead));

  const edges: WallEdge[] = [];
  for (const { side, turn } of SIDES) {
    const own = rects.map((r) => faceSide(r, side));
    const inside = (t: number, out: number): boolean => own.some((r) => t > r.x0 && t < r.x1 && out > r.z0 && out < r.z1);
    const lines: { out: number; t0: number; t1: number; parapet: boolean; hidden: boolean }[] = [];
    own.forEach((r, i) => {
      const parapet = group[i].parapet?.[side] ?? false;
      let visible: Interval[] = [[r.x0, r.x1]];
      for (const q of own) if (q !== r && q.z0 <= r.z1 + TOUCH && q.z1 > r.z1 + TOUCH) visible = subtract(visible, [q.x0, q.x1]);
      const exposed = visible;
      for (const s of strangers) {
        const q = faceSide(s.rect, side);
        if (s.top > top && q.z0 < r.z1 + SLOT && q.z1 > r.z1 + SLOT) visible = subtract(visible, [q.x0, q.x1]);
      }
      let covered = exposed;
      for (const interval of visible) covered = subtract(covered, interval);
      for (const [t0, t1] of visible) lines.push({ out: r.z1, t0, t1, parapet, hidden: t1 - t0 < 0.6 });
      for (const [t0, t1] of covered) lines.push({ out: r.z1, t0, t1, parapet: false, hidden: true });
    });

    // Walls of joined pieces are only equal up to rounding, so compare with a tolerance.
    lines.sort((a, b) => (Math.abs(a.out - b.out) < TOUCH ? a.t0 - b.t0 : a.out - b.out));
    for (let i = lines.length - 1; i > 0; i--) {
      const [a, b] = [lines[i - 1], lines[i]];
      const joined = Math.abs(a.out - b.out) < TOUCH && Math.abs(a.t1 - b.t0) < TOUCH;
      if (joined && a.parapet === b.parapet && a.hidden === b.hidden) {
        a.t1 = b.t1;
        lines.splice(i, 1);
      }
    }

    for (const { out, t0, t1, parapet, hidden } of lines) {
      const centre = (t0 + t1) / 2;
      let footing: WallEdge['footing'] = null;
      for (const s of strangers) {
        const q = faceSide(s.rect, side);
        const reaches = q.z0 < out + 0.3 && q.z1 > out + 0.3 && q.x0 < t1 - 0.3 && q.x1 > t0 + 0.3;
        if (s.top < top && reaches) footing = { t0: Math.max(t0, q.x0) - centre, t1: Math.min(t1, q.x1) - centre, y: s.top };
      }
      const panels = runWalls
        .map((p) => ({ p, rect: faceSide(rectIn(lead, p), side) }))
        .filter(({ rect }) => Math.abs((rect.z0 + rect.z1) / 2 - out) < 0.45 && rect.x0 < t1 && rect.x1 > t0)
        .map(({ p, rect }) => ({ t0: rect.x0 - centre, t1: rect.x1 - centre, y0: p.y, y1: p.y + p.h }));
      edges.push({
        side,
        ...fromSide(side, centre, out),
        turn,
        length: t1 - t0,
        leftConvex: !inside(t0 - 0.05, out + 0.05),
        rightConvex: !inside(t1 + 0.05, out + 0.05),
        parapet,
        hidden,
        footing,
        panels,
      });
    }
  }
  return { lead, top, rects, edges };
}

/** Oriented obstacle on a roof, in the mass frame. */
interface Obstacle {
  x: number;
  z: number;
  hw: number;
  hd: number;
  cos: number;
  sin: number;
}

/** Keeps roof details away from course objects, from each other and from the running line. */
export class RoofPlan {
  private readonly obstacles: Obstacle[] = [];

  constructor(
    private readonly mass: Mass,
    level: LevelDefinition,
    lineClearance = 1.5,
  ) {
    const { lead, top } = mass;
    const add = (x: number, z: number, w: number, d: number, yaw: number): void => {
      const c = toLocal(lead, x, z);
      const turn = yaw - lead.yaw;
      this.obstacles.push({ ...c, hw: w / 2, hd: d / 2, cos: Math.cos(turn), sin: Math.sin(turn) });
    };
    for (const p of level.pieces) {
      const onRoof = p.kind !== 'building' && p.y < top + 0.4 && p.y + p.h > top - 0.02;
      const tower = p.kind === 'building' && p.y + p.h > top;
      if (onRoof || tower) add(p.x, p.z, p.w, p.d, p.yaw);
    }
    for (let i = 1; i < level.path.length; i++) {
      const [a, b] = [level.path[i - 1], level.path[i]];
      if (Math.min(a.y, b.y) > top + 1.5 || Math.max(a.y, b.y) < top - 1.5) continue;
      const length = Math.hypot(b.x - a.x, b.z - a.z);
      add((a.x + b.x) / 2, (a.z + b.z) / 2, lineClearance * 2, length, Math.atan2(a.x - b.x, a.z - b.z));
    }
  }

  /** True if a w x d rectangle around (x, z) lies on the roof and touches nothing. */
  isFree(x: number, z: number, w: number, d: number, margin = 0.15): boolean {
    const hw = w / 2 + margin;
    const hd = d / 2 + margin;
    const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]];
    const onRoof = corners.every(([cx, cz]) =>
      this.mass.rects.some((r) => x + cx >= r.x0 && x + cx <= r.x1 && z + cz >= r.z0 && z + cz <= r.z1),
    );
    return onRoof && !this.obstacles.some((o) => overlaps(o, x, z, hw, hd));
  }

  /** Claims the spot if it is free. */
  take(x: number, z: number, w: number, d: number, margin = 0.15): boolean {
    if (!this.isFree(x, z, w, d, margin)) return false;
    this.obstacles.push({ x, z, hw: w / 2, hd: d / 2, cos: 1, sin: 0 });
    return true;
  }
}

/** The building (or storey on top of one) under a world position whose roof is at most `drop` below `top`. */
export function roofBelow(level: LevelDefinition, x: number, z: number, top: number, drop = 0.05): Piece | undefined {
  return level.pieces.find((p) => {
    const roof = p.y + p.h;
    if ((p.kind !== 'building' && p.kind !== 'ledge') || roof > top + 0.05 || roof < top - drop) return false;
    const c = toLocal(p, x, z);
    return Math.abs(c.x) <= p.w / 2 && Math.abs(c.z) <= p.d / 2;
  });
}

/** True if no other building stands within a rectangle given in the frame of `lead`. */
export function isOpenAir(level: LevelDefinition, lead: Piece, area: Rect): boolean {
  const x = (area.x0 + area.x1) / 2;
  const z = (area.z0 + area.z1) / 2;
  return !level.pieces.some((p) => {
    if (p.kind !== 'building' || p === lead) return false;
    const turn = p.yaw - lead.yaw;
    const obstacle = { ...toLocal(lead, p.x, p.z), hw: p.w / 2, hd: p.d / 2, cos: Math.cos(turn), sin: Math.sin(turn) };
    return overlaps(obstacle, x, z, (area.x1 - area.x0) / 2, (area.z1 - area.z0) / 2);
  });
}

/** Separating-axis test between an oriented obstacle and an axis-aligned rectangle. */
function overlaps(o: Obstacle, x: number, z: number, hw: number, hd: number): boolean {
  const dx = o.x - x;
  const dz = o.z - z;
  const c = Math.abs(o.cos);
  const s = Math.abs(o.sin);
  if (Math.abs(dx) > hw + o.hw * c + o.hd * s) return false;
  if (Math.abs(dz) > hd + o.hw * s + o.hd * c) return false;
  const localX = dx * o.cos - dz * o.sin;
  const localZ = dx * o.sin + dz * o.cos;
  if (Math.abs(localX) > o.hw + hw * c + hd * s) return false;
  return Math.abs(localZ) <= o.hd + hw * s + hd * c;
}
