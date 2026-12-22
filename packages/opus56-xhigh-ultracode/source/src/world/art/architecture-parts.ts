import { accentColor, PALETTE } from '../../render/palette';
import type { Piece } from '../types';
import { condenser, guardRail, ventPipe } from './architecture-equipment';
import { accentPaint, TONE } from './architecture-facade';
import { roofBelow, toLocal } from './architecture-footprint';
import { dressWalkableRoof, roofMembrane } from './architecture-roof';
import { Sketch, type Skin } from './architecture-sketch';
import type { PieceBuilder } from './types';

const QUARTER = Math.PI / 2;
/** Relief on walls within reach of the runner: visible, but flat enough to match the collider. */
const FLUSH = 0.03;

// ------------------------------------------------------------------ parapet

const COPING = { height: 0.075, outside: 0.07, inside: 0.03, joint: 2.5 };

type EndKind =
  | 'corner' // runs through to an outer corner of the building
  | 'butt'; // meets another parapet or a higher storey

/** Raised roof edge: white upstand with a folded metal coping. */
export const parapet: PieceBuilder = (piece, context) => {
  const { level } = context;
  const lengthways = piece.w >= piece.d;
  const host = roofBelow(level, piece.x, piece.z, piece.y);
  if (!host) return;
  const offset = toLocal(host, piece.x, piece.z);
  const outward = lengthways ? (offset.z > 0 ? 0 : Math.PI) : offset.x > 0 ? QUARTER : -QUARTER;
  const thickness = lengthways ? piece.d : piece.w;
  const length = lengthways ? piece.w : piece.d;

  // Work in a frame with X along the wall and +Z pointing away from the building.
  const sketch = Sketch.on(context, { ...piece, yaw: piece.yaw + outward });
  const wall: Piece = { ...piece, yaw: piece.yaw + outward, w: length, d: thickness };
  let [x0, x1] = [-length / 2, length / 2];
  const ends: [EndKind, EndKind] = ['corner', 'corner'];
  for (const other of level.pieces) {
    if (other === piece || (other.kind !== 'parapet' && other.kind !== 'ledge') || other.y !== piece.y) continue;
    const quarterTurns = Math.round((other.yaw - wall.yaw) / QUARTER);
    const c = toLocal(wall, other.x, other.z);
    const swapped = quarterTurns % 2 !== 0;
    const [hw, hd] = swapped ? [other.d / 2, other.w / 2] : [other.w / 2, other.d / 2];
    if (Math.abs(c.z) > hd + thickness / 2 + 0.01) continue;
    const [o0, o1] = [c.x - hw, c.x + hw];
    if (o0 < x0 + 0.05 && o1 > x0 - 0.05 && o1 < x1) [x0, ends[0]] = [Math.max(x0, o1), lengthways ? 'corner' : 'butt'];
    if (o1 > x1 - 0.05 && o0 < x1 + 0.05 && o0 > x0) [x1, ends[1]] = [Math.min(x1, o0), lengthways ? 'corner' : 'butt'];
  }
  drawParapet(sketch, x0, x1, piece.h, thickness, ends);
  sketch.commit();
};

function drawParapet(sketch: Sketch, x0: number, x1: number, height: number, thickness: number, ends: [EndKind, EndKind]): void {
  const { strips } = sketch;
  const body = height - COPING.height;
  const [centre, length, half] = [(x0 + x1) / 2, x1 - x0, thickness / 2];
  const open = `${ends[0] === 'butt' ? 'w' : ''}${ends[1] === 'butt' ? 'e' : ''}`;
  sketch.box(strips.plain, centre, 0, 0, length, body, thickness, { color: TONE.wall, low: 0.72, skip: `tbs${open}` });
  sketch.face(strips.concrete, [x0, 0, half], [length, 0, 0], [0, body, 0], { color: TONE.white, high: 0.86 });
  // Membrane upstand with its clamping bar on the roof side.
  sketch.box(strips.metal, centre, 0.3, -half - 0.006, length, 0.035, 0.012, { color: TONE.steel, skip: 's' });

  sketch.contact([x0, body, -half - 0.008], [length, 0, 0], [0, -0.16, 0], 0.8);
  sketch.shadeBelow(x0, x1, body, half + 0.004, 0.2, 0.8);

  const overhang = (end: EndKind): number => (end === 'butt' ? -COPING.inside : COPING.outside);
  const [c0, c1] = [x0 - overhang(ends[0]), x1 + overhang(ends[1])];
  const depth = thickness + COPING.outside + COPING.inside;
  const z = (COPING.outside - COPING.inside) / 2;
  const cap = { color: 0xe4e9ed, low: 0.8 };
  sketch.box(strips.metal, (c0 + c1) / 2, body, z, c1 - c0, COPING.height, depth, { ...cap, skip: open, top: strips.plain, topColor: 0xe9edf0 });
  const joints = Math.max(1, Math.round((c1 - c0) / COPING.joint));
  for (let i = 1; i < joints; i++) {
    const x = c0 + ((c1 - c0) * i) / joints;
    sketch.box(strips.metal, x, body - 0.008, z, 0.1, COPING.height + 0.014, depth + 0.016, { color: TONE.shade, skip: 'b' });
  }
}

// ------------------------------------------------------------------ huts and doors

/** Roof-access hut: clad walls flush with the collider, a thin roof slab, louvres, door, lamp. */
export const stairhead: PieceBuilder = (piece, context) => {
  const sketch = Sketch.on(context, piece);
  const { strips } = sketch;
  const { w, h, d } = piece;
  const accent = accentColor(piece.accent);
  const wallHeight = h - 0.2;
  /** Is there a separate door piece on the wall towards local +Z (1) or -Z (-1)? */
  const hasDoorPiece = (side: 1 | -1): boolean =>
    context.level.pieces.some((p) => {
      const [dx, dz] = [p.x - piece.x, p.z - piece.z];
      const along = dx * Math.sin(piece.yaw) + dz * Math.cos(piece.yaw);
      return p.kind === 'door' && p.y === piece.y && Math.hypot(dx, dz) < d && along * side > 0;
    });

  sketch.box(strips.cassette, 0, 0, 0, w, wallHeight, d, { color: TONE.white, low: 0.8, skip: 'tb', rows: 3 });
  // Overhanging slab with a slim drip edge.
  sketch.box(strips.plain, 0, wallHeight, 0, w + 0.28, 0.13, d + 0.28, { color: TONE.white, low: 0.7 });
  sketch.box(strips.metal, 0, h - 0.07, 0, w + 0.34, 0.05, d + 0.34, { color: TONE.steel });
  roofMembrane(sketch, [{ x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2 }], h - 0.015);

  const faces = [
    { turn: 0, width: w, out: d / 2 },
    { turn: QUARTER, width: d, out: w / 2 },
    { turn: Math.PI, width: w, out: d / 2 },
    { turn: -QUARTER, width: d, out: w / 2 },
  ];
  faces.forEach(({ turn, width, out }, i) => {
    const wall = sketch.at(out * Math.sin(turn), 0, out * Math.cos(turn), turn);
    wall.box(strips.plain, 0, 0, 0.01, width + 0.02, 0.2, 0.02, { color: TONE.dark, low: 0.7, skip: 'nb' });
    for (const side of [-1, 1]) {
      wall.box(strips.metal, side * (width / 2 - 0.05), 0.2, 0.01, 0.1, wallHeight - 0.2, 0.02, { color: TONE.shade, low: 0.8, skip: 'ntb' });
    }
    wall.shadeBelow(-width / 2, width / 2, wallHeight, FLUSH + 0.01, 0.45, 0.7);
    if (i % 2 === 1) {
      // Flanks carry the accent colour, framed by the white cladding.
      wall.box(strips.cassette, 0, 0.42, 0.01, width - 0.7, wallHeight - 0.85, 0.02, { ...accentPaint(accent, wall.yaw), skip: 'n', rows: 2 });
      wall.box(strips.louvre, width * 0.2, wallHeight - 1.1, 0.02, width * 0.28, 0.5, FLUSH, { color: TONE.steel, skip: 'n', rows: 1 });
    } else if (i === 0) {
      const doorPiece = hasDoorPiece(1);
      const doorX = doorPiece ? 0 : -width * 0.16;
      if (!doorPiece) drawDoor(wall.at(doorX, 0, 0), strips.plain, 0x8f9aa5, 1.05, 2.1, 0.05);
      wall.box(strips.louvre, width * (doorPiece ? 0.32 : 0.24), 0.9, 0.015, width * (doorPiece ? 0.2 : 0.3), 1.1, FLUSH, { color: TONE.shade, skip: 'n', rows: 2 });
      wall.box(strips.plain, width * (doorPiece ? 0.32 : 0.24), 0.42, 0.012, 0.4, 0.3, 0.024, { color: accent, skip: 'n' });
      doorLamp(wall.at(doorX, 2.34, 0));
    } else {
      wall.box(strips.plain, 0, wallHeight - 0.42, 0.01, width - 0.2, 0.18, 0.02, { ...accentPaint(accent, wall.yaw), skip: 'n' });
      if (hasDoorPiece(-1)) {
        doorLamp(wall.at(0, 2.42, 0));
        wall.box(strips.louvre, width * 0.32, 1.5, 0.015, width * 0.2, 0.75, FLUSH, { color: TONE.shade, skip: 'n', rows: 1 });
        wall.pipe(strips.metal, [[-width * 0.36, 0.05, 0.02], [-width * 0.36, wallHeight, 0.02]], 0.022, { color: TONE.steel, sides: 6 });
        wall.box(strips.plain, -width * 0.36, 1.15, 0.02, 0.26, 0.38, FLUSH + 0.01, { color: TONE.shade, skip: 'n' });
      } else {
        wall.box(strips.louvre, 0, 0.6, 0.015, width * 0.55, 1.4, FLUSH, { color: TONE.shade, skip: 'n', rows: 2 });
      }
    }
  });

  const top = sketch.at(0, h - 0.02, 0);
  condenser(top, -w * 0.18, 0, 1.3, 0.8, 1);
  ventPipe(top, w * 0.28, d * 0.2, 0.6);
  sketch.contactRing(0, 0.006, 0, w, d, 0.6, 0.85);
  sketch.commit();
};

/** Bulkhead lamp above a door. */
function doorLamp(at: Sketch): void {
  at.box(at.strips.plain, 0, 0, 0.04, 0.34, 0.12, 0.08, { color: TONE.dark, skip: 'n' });
  at.box(at.strips.plain, 0, 0.02, 0.085, 0.28, 0.07, 0.02, { color: 0xfff2cf, skip: 'n' });
}

/** Door leaf with frame, wired window, push bar and kick plate, lying on a wall that faces +Z. */
function drawDoor(at: Sketch, skin: Skin, color: number, width: number, height: number, depth: number): void {
  const { strips } = at;
  const leaf = { width: width - 0.16, height: height - 0.1 };
  for (const side of [-1, 1]) {
    at.box(strips.metal, side * (width / 2 - 0.035), 0, depth / 2, 0.07, height, depth, { color: TONE.shade, low: 0.75, skip: 'nb' });
    at.box(strips.metal, -leaf.width / 2 - 0.005, height * (side > 0 ? 0.78 : 0.2), depth * 0.5, 0.05, 0.14, depth + 0.012, { color: TONE.dark, skip: 'n' });
  }
  at.box(strips.metal, 0, height - 0.07, depth / 2, width, 0.07, depth, { color: TONE.shade, skip: 'n' });
  at.face(strips.plain, [-width / 2, 0, 0.006], [width, 0, 0], [0, height, 0], { color: TONE.black });
  const z = depth * 0.72;
  at.box(skin, 0, 0.02, z / 2, leaf.width, leaf.height, z, { color, low: 0.82, skip: 'nb' });
  // Raised rails give the leaf a frame-and-panel look.
  at.box(skin, 0, 0.36, z + 0.006, leaf.width - 0.24, 0.5, 0.012, { color, skip: 'n' });
  at.box(strips.metal, 0, 0.05, z + 0.004, leaf.width - 0.06, 0.24, 0.008, { color: TONE.steel, skip: 'n' });
  // Window with a slim frame.
  const [wx, wy, ww, wh] = [leaf.width * 0.16, height * 0.6, 0.3, 0.52];
  at.box(strips.metal, wx, wy, z + 0.006, ww + 0.07, wh + 0.07, 0.012, { color: TONE.shade, skip: 'n' });
  at.box(strips.glass, wx, wy + 0.035, z + 0.009, ww, wh, 0.012, { color: 0xffffff, skip: 'n' });
  // Push bar on two brackets, and the lever.
  const barY = height * 0.47;
  for (const side of [-1, 1]) at.box(strips.metal, side * leaf.width * 0.36, barY - 0.04, z + 0.02, 0.05, 0.1, 0.04, { color: TONE.dark, skip: 'n' });
  at.pipe(strips.metal, [[-leaf.width * 0.4, barY, z + 0.04], [leaf.width * 0.4, barY, z + 0.04]], 0.016, { color: TONE.white, sides: 7 });
  at.box(strips.metal, leaf.width * 0.4, barY + 0.12, z + 0.02, 0.05, 0.16, 0.03, { color: TONE.steel, skip: 'n' });
}

/** Route doors are red, all others are painted metal. The piece's front is its -Z side. */
export const door: PieceBuilder = (piece, context) => {
  const sketch = Sketch.on(context, piece);
  const wall = sketch.at(0, 0, piece.d / 2, Math.PI);
  const skin = piece.route ? context.materials.red : sketch.strips.plain;
  drawDoor(wall, skin, piece.route ? 0xffffff : 0x8f9aa5, piece.w, piece.h, piece.d);
  sketch.commit();
};

// ------------------------------------------------------------------ upper storey

/** Stacked storey that is climbed: plinth, panelled front, roof edge like the building below. */
export const ledge: PieceBuilder = (piece, context) => {
  const sketch = Sketch.on(context, piece);
  const { strips } = sketch;
  const { w, h, d } = piece;
  const accent = accentColor(piece.accent);
  const faces = [
    { turn: 0, width: w, out: d / 2, front: true },
    { turn: QUARTER, width: d, out: w / 2, front: false },
    { turn: Math.PI, width: w, out: d / 2, front: false },
    { turn: -QUARTER, width: d, out: w / 2, front: false },
  ];
  for (const { turn, width, out, front } of faces) {
    const wall = sketch.at(out * Math.sin(turn), 0, out * Math.cos(turn), turn);
    const edge = (y0: number, y1: number, depth: number, color: number, low = 1): void => {
      wall.box(strips.plain, -depth / 2, y0, depth / 2, width + depth, y1 - y0, depth, { color, low, skip: 'ne' });
    };
    edge(h - 0.13, h, front ? 0.05 : 0.12, TONE.white, 0.9);
    edge(h - 0.4, h - 0.13, front ? 0.03 : 0.07, TONE.white, 0.82);
    wall.face(strips.plain, [-width / 2, h - 0.47, 0.002], [width, 0, 0], [0, 0.07, 0], { color: TONE.dark });

    const bays = Math.round(width / 3);
    const bay = width / bays;
    const field = h - 0.47;
    for (let i = 0; i < bays; i++) {
      const x = -width / 2 + (i + 0.5) * bay;
      if (front && i % 3 === 1) {
        wall.face(strips.louvre, [x - bay / 2, 0, 0], [bay, 0, 0], [0, field, 0], { color: TONE.steel, low: 0.75, rows: 3 });
      } else if (front) {
        wall.face(strips.cassette, [x - bay / 2, 0, 0], [bay, 0, 0], [0, field, 0], { color: i % 3 === 0 ? TONE.white : accent, low: 0.78, rows: 2 });
      } else {
        wall.face(strips.glazing, [x - bay / 2, 0.35, 0], [bay, 0, 0], [0, field - 0.35, 0]);
        wall.face(strips.plain, [x - bay / 2, 0, 0], [bay, 0, 0], [0, 0.35, 0], { color: accent });
      }
    }
    for (let i = 0; i <= bays; i++) {
      const x = -width / 2 + i * bay;
      const trim = i === 0 ? 0.06 : i === bays ? -0.06 : 0;
      wall.box(strips.plain, x + trim, 0, FLUSH / 2, 0.12, field, FLUSH, { color: TONE.white, low: 0.75, skip: 'ntb' });
    }
    if (front) {
      wall.box(strips.metal, 0, 0, FLUSH / 2 + 0.01, width, 0.18, FLUSH + 0.02, { color: TONE.shade, low: 0.7, skip: 'nb' });
      wall.contact([width / 2, 0.006, 0], [-width, 0, 0], [0, 0, 0.8], 0.85);
    }
    wall.shadeBelow(-width / 2, width / 2, h - 0.47, 0.012, 0.5, 0.7);
  }

  const top = piece.y + h;
  const rects = [{ x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2 }];
  const ground = sketch.at(0, -piece.y, 0);
  roofMembrane(ground, rects, top);
  dressWalkableRoof(ground, { lead: piece, top, rects, edges: [] }, context.level);
  sketch.commit();
};

// ------------------------------------------------------------------ skylight

/** Glass lantern on a white kerb with a shallow pitched roof; glazing bars every metre. */
export const skylight: PieceBuilder = (piece, context) => {
  const sketch = Sketch.on(context, piece);
  const { strips } = sketch;
  const { w, h, d } = piece;
  const kerb = 0.24;
  const [hw, hd] = [w / 2 - 0.05, d / 2 - 0.05];
  const [eaves, ridge] = [h - 0.12, h - 0.03];
  const glass = { color: 0xffffff, low: 0.6 };
  sketch.box(strips.plain, 0, 0, 0, w, kerb, d, { color: TONE.white, low: 0.75, skip: 'b' });
  sketch.box(strips.metal, 0, kerb, 0, w - 0.03, 0.04, d - 0.03, { color: TONE.steel, skip: 'b' });
  sketch.box(strips.glass, 0, kerb + 0.04, 0, hw * 2, eaves - kerb - 0.04, hd * 2, { ...glass, skip: 'tb' });
  sketch.face(strips.glass, [-hw, eaves, -hd], [0, 0, hd * 2], [hw, ridge - eaves, 0]);
  sketch.face(strips.glass, [hw, eaves, hd], [0, 0, -hd * 2], [-hw, ridge - eaves, 0]);
  sketch.polygon(strips.glass, [[-hw, eaves, hd], [hw, eaves, hd], [0, ridge, hd]], 0xffffff);
  sketch.polygon(strips.glass, [[hw, eaves, -hd], [-hw, eaves, -hd], [0, ridge, -hd]], 0xffffff);

  const bar = { color: TONE.white };
  const spans = Math.max(2, Math.round(d));
  for (let i = 0; i <= spans; i++) {
    const z = -hd + (i / spans) * hd * 2;
    for (const side of [-1, 1]) {
      sketch.beam(strips.plain, [side * hw, eaves, z], [0, ridge, z], 0.05, 0.05, bar);
      sketch.box(strips.plain, side * hw, kerb + 0.04, z, 0.05, eaves - kerb - 0.02, 0.05, { ...bar, low: 0.75, skip: 'tb' });
    }
  }
  const across = Math.max(2, Math.round(w));
  for (let i = 1; i < across; i++) {
    const x = -hw + (i / across) * hw * 2;
    for (const side of [-1, 1]) sketch.box(strips.plain, x, kerb + 0.04, side * hd, 0.05, eaves - kerb - 0.02, 0.05, { ...bar, low: 0.75, skip: 'tb' });
  }
  for (const side of [-1, 1]) {
    sketch.beam(strips.plain, [side * hw, eaves, hd], [side * hw, eaves, -hd], 0.07, 0.06, { ...bar, ends: true });
    sketch.beam(strips.plain, [-hw, eaves, side * hd], [hw, eaves, side * hd], 0.06, 0.06, { ...bar, ends: true });
  }
  sketch.beam(strips.plain, [0, ridge, hd], [0, ridge, -hd], 0.09, 0.06, { ...bar, ends: true });
  sketch.contactRing(0, 0.006, 0, w, d, 0.5, 0.75);
  sketch.commit();
};

// ------------------------------------------------------------------ railing

export const railing: PieceBuilder = (piece, context) => {
  const sketch = Sketch.on(context, piece);
  guardRail(sketch, piece.w, piece.h, piece.route ? PALETTE.red : TONE.white);
  sketch.commit();
};
