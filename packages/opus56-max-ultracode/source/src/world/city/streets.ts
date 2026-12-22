import { Pattern, type Finish } from '../Kit';
import type { Kit } from '../Kit';
import { STREET_Y } from '../Section';
import { plot, type Plot } from './plot';

/**
 * The street plan. Near the course the roads are laid by hand so that they run
 * beside, between and once underneath its buildings; further out they settle
 * into a regular downtown grid.
 */

export interface Road {
  /** Its two edges, pavements included. */
  near: number;
  far: number;
  /** Where it begins and ends along its length. */
  from: number;
  to: number;
}

/** The part of the map with streets. Beyond it the haze has swallowed the ground. */
export const GRID: Plot = plot(-590, 1000, -1000, 470);

const road = (near: number, far: number, from: number, to: number): Road => ({ near, far, from, to });
const avenue = (x0: number, x1: number, z0 = GRID.z0, z1 = GRID.z1): Road => road(x0, x1, z0, z1);
const street = (z0: number, z1: number, x0 = GRID.x0, x1 = GRID.x1): Road => road(z0, z1, x0, x1);

/** Roads running north to south: edges in x, extent in z. */
export const AVENUES: readonly Road[] = [
  avenue(-516, -496), avenue(-422, -400), avenue(-324, -304), avenue(-230, -208), avenue(-138, -118),
  avenue(-44, -22),
  // These two stop at the vents building, which stands across their line.
  avenue(56, 76, -130), avenue(20, 40, GRID.z0, -202),
  avenue(114, 136),
  // And these two at the homeward stretch.
  avenue(222, 242, -372), avenue(232, 252, GRID.z0, -451),
  avenue(332, 354), avenue(430, 450), avenue(524, 546), avenue(620, 640), avenue(716, 738), avenue(812, 832), avenue(906, 928),
];

/** Roads running west to east: edges in z, extent in x. */
export const STREETS: readonly Road[] = [
  street(380, 400), street(290, 310), street(200, 222), street(112, 132), street(24, 44),
  street(-58, -40, GRID.x0, -22), street(-58, -40, 56),
  // Runs right underneath the footbridge.
  street(-130, -115),
  street(-222, -202, GRID.x0, 40), street(-222, -202, 114),
  street(-292, -274, GRID.x0, 40), street(-292, -274, 114),
  // The cable passes over the corner of this one.
  street(-372, -352),
  street(-473, -451), street(-561, -541), street(-653, -631), street(-743, -723), street(-835, -813), street(-925, -905),
];

const ASPHALT: Finish = { color: 0x5b646e };
const ROADWAY: Finish = { color: 0x5b646e, pattern: Pattern.street };
const PAVING: Finish = { color: 0x9aa4ae, pattern: Pattern.panel, a: 2.4, b: 2.4 };
/** Longest piece of road drawn as one face, so that pieces out of view can be skipped. */
const LONGEST_PIECE = 260;

const crosses = (a: Road, b: Road): boolean => b.near < a.to && b.far > a.from && a.near < b.to && a.far > b.from;

/** The stretches of a road between its crossings. */
function stretches(main: Road, others: readonly Road[]): [number, number][] {
  const list: [number, number][] = [];
  let at = main.from;
  for (const other of others.filter((o) => crosses(main, o)).sort((a, b) => a.near - b.near)) {
    if (other.near > at) list.push([at, other.near]);
    at = Math.max(at, other.far);
  }
  if (main.to > at) list.push([at, main.to]);
  return list;
}

/** Everything on the map that is not road, as the largest rectangles that fit between them. */
export function findBlocks(): Plot[] {
  const xs = [...new Set([GRID.x0, GRID.x1, ...AVENUES.flatMap((r) => [r.near, r.far])])].sort((a, b) => a - b);
  const zs = [...new Set([GRID.z0, GRID.z1, ...STREETS.flatMap((r) => [r.near, r.far])])].sort((a, b) => a - b);
  const isRoad = (x: number, z: number): boolean => AVENUES.some((r) => x > r.near && x < r.far && z > r.from && z < r.to)
    || STREETS.some((r) => z > r.near && z < r.far && x > r.from && x < r.to);

  const blocks: Plot[] = [];
  let open = new Map<string, Plot>();
  for (let j = 0; j + 1 < zs.length; j++) {
    const z0 = zs[j]!;
    const z1 = zs[j + 1]!;
    const next = new Map<string, Plot>();
    for (let i = 0; i + 1 < xs.length; i++) {
      if (isRoad((xs[i]! + xs[i + 1]!) / 2, (z0 + z1) / 2)) continue;
      const start = i;
      while (i + 2 < xs.length && !isRoad((xs[i + 1]! + xs[i + 2]!) / 2, (z0 + z1) / 2)) i++;
      const key = `${start},${i}`;
      // Grow the rectangle from the row before when it spans exactly the same stretch.
      const block = open.get(key) ?? plot(xs[start]!, xs[i + 1]!, z0, z1);
      block.z1 = z1;
      if (!open.has(key)) blocks.push(block);
      next.set(key, block);
    }
    open = next;
  }
  return blocks;
}

/** A flat piece of ground. `across` says which way the u axis of its pattern runs. */
function ground(kit: Kit, p: Plot, finish: Finish, across: 'x' | 'z'): void {
  const y = STREET_Y;
  const w = p.x1 - p.x0;
  const d = p.z1 - p.z0;
  if (across === 'x') kit.face([[p.x0, y, p.z0], [p.x0, y, p.z1], [p.x1, y, p.z1], [p.x1, y, p.z0]], [w, d], finish);
  else kit.face([[p.x0, y, p.z1], [p.x1, y, p.z1], [p.x1, y, p.z0], [p.x0, y, p.z0]], [d, w], finish);
}

/** Draws every road, crossing and pavement. Nothing overlaps, so nothing can flicker. */
export function layStreets(kit: Kit, blocks: readonly Plot[]): void {
  for (const main of AVENUES) {
    for (const [from, to] of stretches(main, STREETS)) {
      const pieces = Math.ceil((to - from) / LONGEST_PIECE);
      for (let i = 0; i < pieces; i++) {
        const z = (t: number): number => from + ((to - from) * t) / pieces;
        ground(kit, plot(main.near, main.far, z(i), z(i + 1)), ROADWAY, 'x');
      }
    }
    for (const other of STREETS) {
      if (crosses(main, other)) ground(kit, plot(main.near, main.far, other.near, other.far), ASPHALT, 'x');
    }
  }
  for (const main of STREETS) {
    for (const [from, to] of stretches(main, AVENUES)) ground(kit, plot(from, to, main.near, main.far), ROADWAY, 'z');
  }
  for (const block of blocks) ground(kit, block, PAVING, 'x');
}
