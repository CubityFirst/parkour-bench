import type { Finish, Kit } from '../Kit';
import { COLOR, FINISH } from '../palette';
import type { Mason } from './Mason';
import { around, depthOf, inset, middleX, middleZ, widthOf, type Plot } from './plot';

/** Buildings that are still going up: bare floors on columns, with a tower crane standing over them. */

const STOREY = 3.8;
const SLAB = 0.34;
const CONCRETE: Finish = { color: 0xb9c2ca };
const NETTING: Finish = { color: COLOR.orange };
const CRANE: Finish = { color: COLOR.yellow };

/** Open floors on top of a building, from `from` up. Returns the height of the last one. */
export function raiseFrame(mason: Mason, p: Plot, from: number, floors: number): number {
  const { kit } = mason;
  const columns = columnsOf(inset(p, 0.7));
  for (let i = 1; i <= floors; i++) {
    const top = from + STOREY * i;
    for (const { x, z } of columns) {
      kit.box({ x, z, w: 0.55, d: 0.55, y0: top - STOREY, y1: top - SLAB }, { side: CONCRETE });
    }
    kit.box(
      { x: middleX(p), z: middleZ(p), w: widthOf(p), d: depthOf(p), y0: top - SLAB, y1: top },
      { side: FINISH.plaster, top: CONCRETE, bottom: CONCRETE },
    );
  }
  const top = from + STOREY * floors;
  // The lift shaft is always a floor ahead, and netting guards the edge.
  const core = around(middleX(p), middleZ(p), widthOf(p) * 0.3, depthOf(p) * 0.26);
  mason.block(core, from, top + STOREY, CONCRETE);
  mason.walls(p, top, top + 1.1, NETTING);
  const inner = inset(p, 0.06);
  mason.east(inner.x0, inner.z0, inner.z1, top, top + 1.1, NETTING);
  mason.west(inner.x1, inner.z0, inner.z1, top, top + 1.1, NETTING);
  mason.south(inner.z0, inner.x0, inner.x1, top, top + 1.1, NETTING);
  mason.north(inner.z1, inner.x0, inner.x1, top, top + 1.1, NETTING);
  return top;
}

/** Column positions round the edge of a floor, some six metres apart. */
function columnsOf(p: Plot): { x: number; z: number }[] {
  const across = Math.max(1, Math.round(widthOf(p) / 6.4));
  const along = Math.max(1, Math.round(depthOf(p) / 6.4));
  const list: { x: number; z: number }[] = [];
  for (let i = 0; i <= across; i++) {
    for (let j = 0; j <= along; j++) {
      if (i > 0 && i < across && j > 0 && j < along) continue;
      list.push({ x: p.x0 + (widthOf(p) * i) / across, z: p.z0 + (depthOf(p) * j) / along });
    }
  }
  return list;
}

export interface CraneSpec {
  /** Height of the mast above its foot. */
  height: number;
  /** Length of the jib and the way it points, in degrees clockwise from north. */
  reach: number;
  bearing: number;
}

type Point = readonly [along: number, y: number, across: number];

/** A tower crane. Its members are a little thicker than real ones, or they would vanish at this distance. */
export function raiseCrane(kit: Kit, x: number, z: number, foot: number, { height, reach, bearing }: CraneSpec): void {
  const angle = (bearing * Math.PI) / 180;
  const ahead = { x: Math.sin(angle), z: -Math.cos(angle) };
  const at = ([along, y, across]: Point): readonly [number, number, number] => [
    x + ahead.x * along - ahead.z * across, foot + y, z + ahead.z * along + ahead.x * across,
  ];
  const bar = (a: Point, b: Point, radius: number, finish: Finish = CRANE): void => kit.beam(at(a), at(b), radius, finish, 4);

  // Mast: four legs with crosswise bracing on every side.
  const half = 0.95;
  const corners = [[-half, -half], [half, -half], [half, half], [-half, half]] as const;
  const bays = Math.round(height / 2.6);
  for (const [i, [a, c]] of corners.entries()) {
    const [nextA, nextC] = corners[(i + 1) % 4]!;
    bar([a, 0, c], [a, height, c], 0.13);
    for (let bay = 0; bay < bays; bay++) {
      const low = (height * bay) / bays;
      const high = (height * (bay + 1)) / bays;
      const flip = (bay + i) % 2 === 0;
      bar([flip ? a : nextA, low, flip ? c : nextC], [flip ? nextA : a, high, flip ? nextC : c], 0.075);
    }
  }

  // Cab, and the peak that the jib hangs from.
  const [cabX, , cabZ] = at([1.2, 0, 1.75]);
  const deck = foot + height;
  kit.cylinder(x, z, 1.35, deck, deck + 0.7, FINISH.darkMetal, { sides: 10 });
  kit.box({ x: cabX, z: cabZ, w: 1.7, d: 2.4, y0: deck - 0.4, y1: deck + 1.9, yaw: -angle }, { side: FINISH.ink, top: FINISH.plaster, bottom: FINISH.plaster });
  const base = height + 0.9;
  const peak: Point = [-0.6, base + 7.2, 0];
  for (const c of [-half, half]) {
    bar([half, base, c], peak, 0.11);
    bar([-1.6, base, c], peak, 0.11);
  }

  // Jib: a three-sided truss, hung from the peak in two places.
  const bay = 2.5;
  const steps = Math.round(reach / bay);
  const end = steps * bay;
  for (const c of [-0.75, 0.75]) bar([0, base, c], [end, base, c], 0.1);
  bar([1.2, base + 1.5, 0], [end - 1.2, base + 1.5, 0], 0.11);
  for (let i = 0; i < steps; i++) {
    const near = i * bay;
    const ridge: Point = [near + bay / 2, base + 1.5, 0];
    for (const c of [-0.75, 0.75]) {
      bar([near, base, c], ridge, 0.06);
      bar(ridge, [near + bay, base, c], 0.06);
    }
  }
  for (const share of [0.38, 0.8]) bar(peak, [end * share, base + 1.5, 0], 0.06, FINISH.darkMetal);

  // Counter-jib with its weights.
  const tail = -Math.max(11, reach * 0.28);
  for (const c of [-0.75, 0.75]) bar([0, base, c], [tail, base, c], 0.13);
  bar(peak, [tail + 1, base, 0], 0.06, FINISH.darkMetal);
  const [weightX, , weightZ] = at([tail + 1.8, 0, 0]);
  kit.box({ x: weightX, z: weightZ, w: 1.9, d: 3.2, y0: deck - 1.3, y1: deck + 1.5, yaw: -angle }, { side: CONCRETE, bottom: true });

  // Trolley, rope and hook.
  const out = end * 0.62;
  bar([out, base - 0.2, 0], [out, base - 0.2 - height * 0.42, 0], 0.045, FINISH.darkMetal);
  bar([out, base - 0.2 - height * 0.42, 0], [out, base - 1.7 - height * 0.42, 0], 0.32, FINISH.darkMetal);
}
