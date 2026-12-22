import { FLOOR } from '../../render/facades';
import type { Piece } from '../types';
import { CROWN, TONE } from './architecture-facade';
import { roofBelow } from './architecture-footprint';
import { Sketch, type Vec } from './architecture-sketch';
import type { PieceBuilder } from './types';

const STEEL = 0xdde3e7;
/** Decks and bridges stand this much proud of the roofs they rest on. */
const LIP = 0.06;

/**
 * Finds where a line along local Z leaves the roof it starts on.
 * `from` and `to` are local Z values; returns `to` if the line never leaves the roof.
 */
function leavesRoof(sketch: Sketch, x: number, from: number, to: number, top: number, drop?: number): number {
  const step = Math.sign(to - from) * 0.05;
  for (let z = from; (to - z) * step > 0; z += step) {
    const p = sketch.world(x, z);
    if (!roofBelow(sketch.context.level, p.x, p.z, top, drop)) return z;
  }
  return to;
}

// ------------------------------------------------------------------ steel deck

/**
 * Grating deck that lies on a roof with its rear half and cantilevers over the street with the
 * other. Raking struts carry the free end back to the wall below the roof edge.
 */
export const platform: PieceBuilder = (piece, context) => {
  const sketch = Sketch.on(context, piece);
  const { strips } = sketch;
  const { w, h, d } = piece;
  const roofY = piece.y + h - LIP;
  const rear = sketch.world(0, d / 2 - 0.5);
  const host = roofBelow(context.level, rear.x, rear.z, roofY);

  // Edge channels with a dark web between two flanges.
  const flange = 0.05;
  const frame = [
    { turn: 0, length: w, out: d / 2 },
    { turn: Math.PI / 2, length: d, out: w / 2 },
    { turn: Math.PI, length: w, out: d / 2 },
    { turn: -Math.PI / 2, length: d, out: w / 2 },
  ];
  for (const { turn, length, out } of frame) {
    const side = sketch.at(out * Math.sin(turn), 0, out * Math.cos(turn), turn);
    // The long flanges stop at the short ones instead of crossing them in the corners.
    const flangeLength = out === w / 2 ? length - 0.24 : length;
    side.box(strips.metal, 0, h - flange, -0.06, flangeLength, flange, 0.12, { color: STEEL, skip: 'n' });
    side.box(strips.metal, 0, 0, -0.06, flangeLength, flange, 0.12, { color: STEEL, skip: 'n' });
    side.face(strips.metal, [-length / 2, flange, -0.035], [length, 0, 0], [0, h - 2 * flange, 0], { color: TONE.steel, low: 0.8, high: 0.6 });
    const ribs = Math.max(2, Math.round(length / 1.25));
    for (let i = 0; i <= ribs; i++) {
      const x = (i / ribs - 0.5) * (length - 0.05);
      side.box(strips.metal, x, flange, -0.02, 0.05, h - 2 * flange, 0.036, { color: STEEL, skip: 'ntb' });
    }
  }

  // Grating panels between flush bearing bars.
  const bar = 0.07;
  const [innerW, innerD] = [w - 0.24, d - 0.24];
  const columns = Math.max(2, Math.round(innerW / 2));
  const rows = Math.max(2, Math.round(innerD / 2));
  const [cw, cd] = [innerW / columns, innerD / rows];
  const y = h - 0.012;
  sketch.face(strips.plain, [-innerW / 2, y - 0.006, innerD / 2], [innerW, 0, 0], [0, 0, -innerD], { color: STEEL });
  for (let c = 0; c < columns; c++) {
    for (let r = 0; r < rows; r++) {
      const [x0, z1] = [-innerW / 2 + c * cw + bar / 2, innerD / 2 - r * cd - bar / 2];
      sketch.face(strips.grate, [x0, y, z1], [cw - bar, 0, 0], [0, 0, -(cd - bar)]);
    }
  }
  sketch.face(strips.plain, [-w / 2, 0.004, -d / 2], [w, 0, 0], [0, 0, d], { color: TONE.dark });

  if (host) {
    const roof = h - LIP;
    // Folded threshold plate up to the deck.
    sketch.face(strips.plate, [-w / 2 + 0.3, roof + 0.004, d / 2 + 0.28], [w - 0.6, 0, 0], [0, LIP - 0.01, -0.28], { color: TONE.shade });
    const onRoof = ([-1, 1] as const).map((side) => leavesRoof(sketch, side * (w / 2), d / 2, -d / 2, roofY));
    sketch.contact([w / 2, roof + 0.006, d / 2], [-w, 0, 0], [0, 0, 0.5], 0.6, -0.5);
    sketch.contact([w / 2, roof + 0.006, onRoof[1]], [0, 0, d / 2 - onRoof[1]], [0.5, 0, 0], 0.6, 0, -0.5);
    sketch.contact([-w / 2, roof + 0.006, d / 2], [0, 0, onRoof[0] - d / 2], [-0.5, 0, 0], 0.6, -0.5, 0);
    drawStruts(sketch, w, d, roofY, host);
  }
  sketch.commit();
};

function drawStruts(sketch: Sketch, w: number, d: number, roofY: number, host: Piece): void {
  const { strips } = sketch;
  const front = -d / 2;
  const feet: Vec[] = [];
  for (const t of [-1, 0, 1]) {
    const x = t * (w / 2 - 0.45);
    const wall = leavesRoof(sketch, x, d / 2, front, roofY);
    const overhang = wall - front;
    if (overhang < 0.8) continue;
    // Longitudinal girder below the grating.
    sketch.beam(strips.metal, [x, -0.09, wall - 0.05], [x, -0.09, front + 0.2], 0.16, 0.18, { color: STEEL, ends: true });
    // The feet meet the wall on a spandrel, never on a window.
    const reach = Math.min(overhang - 0.35, 4.2);
    const drop = host.kind === 'ledge' ? host.h + 0.8 : CROWN + FLOOR;
    const foot: Vec = [x, -drop, wall - 0.14];
    feet.push(foot);
    sketch.beam(strips.metal, foot, [x, -0.16, wall - reach], 0.15, 0.15, { color: STEEL });
    sketch.box(strips.plain, x, -drop - 0.35, wall - 0.14, 0.42, 0.7, 0.28, { color: TONE.dark });
    sketch.box(strips.plain, x, -0.3, wall - reach, 0.34, 0.13, 0.4, { color: TONE.dark });
  }
  for (let z = front + 0.9; z < d / 2 - 1; z += 1.8) {
    const p = sketch.world(0, z);
    if (roofBelow(sketch.context.level, p.x, p.z, roofY)) break;
    sketch.beam(strips.metal, [-w / 2 + 0.1, -0.05, z], [w / 2 - 0.1, -0.05, z], 0.1, 0.1, { color: TONE.steel });
  }
  // Wind bracing between neighbouring feet.
  for (let i = 1; i < feet.length; i++) {
    const [a, b] = [feet[i - 1], feet[i]];
    sketch.beam(strips.metal, [a[0], a[1] + 0.1, a[2] - 0.1], [b[0], b[1] + 0.1, b[2] - 0.1], 0.08, 0.08, { color: STEEL });
  }
}

// ------------------------------------------------------------------ bridge

/**
 * Narrow red truss bridge. Everything structural hangs below the deck: the deck is the collider, and
 * a railing without one would only get in the way of a jump.
 */
export const bridge: PieceBuilder = (piece, context) => {
  const sketch = Sketch.on(context, piece);
  const { strips } = sketch;
  const { red } = context.materials;
  const skin = piece.route ? red : strips.plain;
  const { w, h, d } = piece;
  const full = 0xffffff;
  const shadeRed = 0xb4b4b4;
  const lowRed = 0x8c8c8c;

  // Side channels carry the deck plate.
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.05);
    sketch.box(skin, x, h - 0.05, 0, 0.1, 0.05, d, { color: full });
    sketch.box(skin, x - side * 0.015, 0.05, 0, 0.05, h - 0.1, d, { color: shadeRed, skip: 'tb' });
    sketch.box(skin, x, 0, 0, 0.1, 0.05, d, { color: full });
  }
  // Deck planks with narrow joints; every fourth one carries a raised grip bar.
  const planks = Math.round(d / 0.3);
  const pitch = d / planks;
  sketch.box(skin, 0, h - 0.08, 0, w - 0.2, 0.03, d, { color: 0x4a4a4a, skip: 'ew' });
  for (let i = 0; i < planks; i++) {
    const z = d / 2 - (i + 0.5) * pitch;
    sketch.box(skin, 0, h - 0.06, z, w - 0.2, 0.05, pitch - 0.035, { color: i % 4 === 0 ? 0xd2d2d2 : 0xf0f0f0, skip: 'ewb' });
  }

  // Free span between the two roofs, measured from the supports.
  // The far roof may lie lower, anywhere within the depth of the deck.
  const top = piece.y + h - LIP;
  const south = leavesRoof(sketch, 0, d / 2, -d / 2, top, h);
  const north = leavesRoof(sketch, 0, -d / 2, d / 2, top, h);
  const span = south - north;
  const inset = 0.9;
  const depth = Math.min(1.35, span * 0.11);
  const panels = Math.max(4, Math.round((span - 2 * inset) / 1.5));
  const trussLength = span - 2 * inset;
  const node = (i: number): number => south - inset - (i / panels) * trussLength;
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.08);
    const upper = (i: number): Vec => [x, 0.03, node(i)];
    const lower = (i: number): Vec => [x * 0.78, -depth, node(i)];
    sketch.beam(skin, lower(0), lower(panels), 0.1, 0.1, { color: full, ends: true });
    // Raking end posts bring the load up to the bearings.
    sketch.beam(skin, lower(0), [x, 0.02, south - 0.2], 0.09, 0.09, { color: full });
    sketch.beam(skin, lower(panels), [x, 0.02, north + 0.2], 0.09, 0.09, { color: full });
    for (let i = 0; i <= panels; i++) {
      sketch.beam(skin, lower(i), upper(i), 0.06, 0.06, { color: shadeRed });
      if (i === panels) continue;
      const falling = i < panels / 2;
      sketch.beam(skin, falling ? upper(i) : lower(i), falling ? lower(i + 1) : upper(i + 1), 0.05, 0.05, { color: shadeRed });
    }
  }
  for (let i = 0; i <= panels; i++) {
    const z = node(i);
    const half = (w / 2 - 0.08) * 0.78;
    sketch.beam(skin, [-half, -depth, z], [half, -depth, z], 0.06, 0.06, { color: lowRed });
    sketch.beam(skin, [-w / 2 + 0.1, 0.06, z], [w / 2 - 0.1, 0.06, z], 0.08, 0.1, { color: lowRed });
    if (i < panels) sketch.beam(skin, [-half, -depth, z], [half, -depth, node(i + 1)], 0.04, 0.04, { color: lowRed });
  }

  // Bearings on the slab edges, end plates, and contact shade on the roofs.
  for (const [edge, end, out] of [[south, d / 2, 1], [north, -d / 2, -1]] as const) {
    const rest = sketch.world(0, end - out * 0.1);
    const host = roofBelow(context.level, rest.x, rest.z, top, h);
    if (!host) continue;
    const roof = host.y + host.h - piece.y;
    sketch.box(skin, 0, 0, end - out * 0.02, w - 0.02, h - 0.02, 0.03, { color: shadeRed, skip: 'tb' });
    sketch.box(strips.metal, 0, roof - 0.74, edge - out * 0.24, w + 0.3, 0.3, 0.24, { color: TONE.steel });
    for (const side of [-1, 1]) {
      sketch.box(strips.metal, side * w * 0.38, roof - 1.19, edge - out * 0.2, 0.16, 0.45, 0.16, { color: TONE.shade });
    }
    const y = roof + 0.006;
    const [near, far] = out > 0 ? [edge, end] : [end, edge];
    // Mitred at the end of the bridge, cut off square at the roof edge.
    const reach = 0.4;
    const [atNear, atFar] = out > 0 ? [0, -reach] : [-reach, 0];
    sketch.contact([(out * w) / 2, y, end], [-out * w, 0, 0], [0, 0, out * reach], 0.6, -reach);
    sketch.contact([w / 2, y, near], [0, 0, far - near], [reach, 0, 0], 0.6, atNear, atFar);
    sketch.contact([-w / 2, y, far], [0, 0, near - far], [-reach, 0, 0], 0.6, atFar, atNear);
  }
  sketch.commit();
};
