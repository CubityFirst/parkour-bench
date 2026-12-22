import { BILLBOARD_ART } from '../../render/Signs';
import { COLOR } from '../palette';
import { billboard } from '../props';
import type { Section } from '../Section';
import type { CraneSpec } from './construction';
import { around, inset, type Plot } from './plot';

/**
 * Adverts, flags and cranes, on buildings picked by hand. Most adverts face south
 * or west: that is where the sun is, and where the runner comes from. Heights are
 * given where a building would otherwise be too low to be seen, or too high to see over.
 */

type Side = 'north' | 'east' | 'south' | 'west';

export interface Highlight {
  /** Any point on the building's land. */
  at: readonly [x: number, z: number];
  roof?: number;
  /** An advert standing on the roof, or hung on the wall just below it. */
  board?: { art: keyof typeof BILLBOARD_ART; on: 'roof' | 'wall'; side: Side; width: number; along?: number };
  /** A row of flags along one edge of the roof. */
  flags?: { side: Side; count: number; color: number };
  /** Still being built, with a crane on top. */
  crane?: CraneSpec;
}

export const HIGHLIGHTS: readonly Highlight[] = [
  // Either side of the warm-up and the first gaps.
  { at: [-65, -28], roof: -4, flags: { side: 'east', count: 3, color: COLOR.orange } },
  { at: [95, -24], roof: -5, flags: { side: 'west', count: 3, color: COLOR.blue } },
  { at: [-65, -97], roof: 0.5, board: { art: 'tidewater', on: 'roof', side: 'south', width: 11, along: 0.6 } },
  { at: [-65, -150], roof: -8, board: { art: 'lumenor', on: 'roof', side: 'south', width: 11, along: 0.65 } },
  { at: [-65, -188], roof: 16, board: { art: 'kestrel', on: 'wall', side: 'south', width: 5.6, along: 0.72 } },
  // Straight ahead until the course turns east.
  { at: [0, -237], roof: 2, board: { art: 'solvane', on: 'roof', side: 'south', width: 12, along: 0.42 } },
  { at: [0, -262], roof: 7.5, flags: { side: 'south', count: 4, color: COLOR.orange } },
  // Ahead along the vents.
  { at: [155, -182], flags: { side: 'west', count: 4, color: COLOR.orange } },
  { at: [209, -183], roof: 18, board: { art: 'pallas', on: 'wall', side: 'west', width: 14 } },
  { at: [264, -261], roof: 11, board: { art: 'atelier', on: 'wall', side: 'west', width: 6 } },
  // Ahead along the long wall.
  { at: [62, -433], roof: -3, board: { art: 'orbital', on: 'roof', side: 'south', width: 12, along: 0.45 } },
  {
    at: [95, -394], roof: 1, board: { art: 'meridian', on: 'wall', side: 'south', width: 5.4, along: 0.36 },
    flags: { side: 'south', count: 4, color: COLOR.white },
  },
  // Under and beside the cable.
  { at: [156, -338], roof: -13, board: { art: 'nordvik', on: 'roof', side: 'west', width: 11, along: 0.4 } },
  { at: [200, -340], roof: -17, flags: { side: 'north', count: 4, color: COLOR.orange } },
  { at: [260, -433], flags: { side: 'south', count: 3, color: COLOR.orange } },
  // Beyond the finish.
  { at: [369, -436], roof: -15, board: { art: 'solvane', on: 'roof', side: 'west', width: 12, along: 0.5 } },
  { at: [415, -388], roof: -6, board: { art: 'kestrel', on: 'wall', side: 'west', width: 6.4, along: 0.6 } },
  { at: [376, -335], roof: -24, board: { art: 'tidewater', on: 'roof', side: 'west', width: 12, along: 0.4 } },
  // Cranes, turned so that they show their full length: one for the start, one for the vents, one for the cable.
  { at: [-97, -307], roof: -8, crane: { height: 40, reach: 45, bearing: 82 } },
  { at: [399, -258], roof: -6, crane: { height: 42, reach: 42, bearing: 150 } },
  { at: [313, -600], roof: -10, crane: { height: 44, reach: 48, bearing: 300 } },
];

export function highlightOf({ x0, x1, z0, z1 }: Plot): Highlight | undefined {
  return HIGHLIGHTS.find(({ at: [x, z] }) => x > x0 && x < x1 && z > z0 && z < z1);
}

/** Which way a board on each side faces, as a yaw. */
const FACING: Record<Side, number> = { north: 0, west: Math.PI / 2, south: Math.PI, east: -Math.PI / 2 };

/** A point `inside` metres in from one side of a plot, `along` it from 0 to 1. */
function onSide(p: Plot, side: Side, along: number, inside: number): { x: number; z: number } {
  const x = p.x0 + (p.x1 - p.x0) * along;
  const z = p.z0 + (p.z1 - p.z0) * along;
  if (side === 'north') return { x, z: p.z0 + inside };
  if (side === 'south') return { x, z: p.z1 - inside };
  return { x: side === 'west' ? p.x0 + inside : p.x1 - inside, z };
}

/**
 * Puts up a building's adverts and flags. `stage` is a section with its axes along
 * the map's. Returns the parts of the roof they stand on.
 */
export function dress(stage: Section, { board, flags }: Highlight, walls: Plot, roof: Plot, y: number): Plot[] {
  const taken: Plot[] = [];
  if (board) {
    const { art, on, side, width, along = 0.5 } = board;
    const height = width / BILLBOARD_ART[art];
    if (on === 'wall') {
      const { x, z } = onSide(walls, side, along, -0.34);
      stage.sign(x, y - 1.6 - height / 2, -z, FACING[side], width, height, art);
    } else {
      const { x, z } = onSide(roof, side, along, 0.5);
      billboard(stage, x, -z, y, width, height, art, FACING[side], 1.5);
      const behind = onSide(roof, side, along, 1.5);
      const sideways = side === 'west' || side === 'east';
      taken.push(around(behind.x, behind.z, sideways ? 3 : width + 1, sideways ? width + 1 : 3));
    }
  }
  if (flags) {
    const row = inset(roof, 1.2);
    for (let i = 0; i < flags.count; i++) {
      const length = flags.side === 'west' || flags.side === 'east' ? row.z1 - row.z0 : row.x1 - row.x0;
      const { x, z } = onSide(row, flags.side, 0.5 + ((i - (flags.count - 1) / 2) * 3.4) / length, -0.6);
      stage.flag(x, -z, y, 5.2, flags.color, 2.1);
      taken.push(around(x, z, 0.4, 0.4));
    }
  }
  return taken;
}
