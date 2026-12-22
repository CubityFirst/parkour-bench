import * as THREE from 'three';
import { accentColor, PALETTE } from '../../render/palette';
import { createRandom, TAU } from '../../util/math';
import { WIND } from '../wind';
import { band, bevelBox, creasedPanel, lathe, louvreField, rectangle, ring } from './props-geometry';
import { at, courseBeside, facing, PieceKit, type Point } from './props-kit';
import { TINT } from './props-materials';
import { addFan, addFlag } from './props-motion';
import type { PieceBuilder, PieceBuilders } from './types';

/**
 * The neutral technical equipment of the roofs: white housings, dark grilles, a little accent
 * colour. Never red, so that it frames the route instead of competing with it.
 */

/** Turns a lathed part (axis +Y) so that its axis points along +Z of a face. */
const OUT_OF_FACE = new THREE.Matrix4().makeRotationX(Math.PI / 2);
const ACCENTS = [PALETTE.orange, PALETTE.teal, PALETTE.yellow, PALETTE.blue];

// -------------------------------------------------------------------- housings

type Finish = 'coil' | 'doors' | 'fans' | 'plain';

interface HousingSpec {
  w: number;
  d: number;
  /** Bottom and top of the housing. */
  y0: number;
  y1: number;
  front: Finish;
  back: Finish;
  sides: Finish;
  top: Finish;
  /** Largest fan radius, metres. */
  fan: number;
}

/** How far fan cowls stand proud of their panel. */
const COWL = 0.05;
const FAN_DEPTH = 0.3;

/** Framed sheet-metal housing; every face gets its own finish. */
function housing(kit: PieceKit, spec: HousingSpec): void {
  const { paint } = kit.materials;
  const { w, d, y0, y1 } = spec;
  const h = y1 - y0;
  const middle = y0 + h / 2;
  const post = 0.075;
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      kit.box(paint, x * (w / 2 - post / 2), y0, z * (d / 2 - post / 2), post, h, post, { color: TINT.white, bevel: 0.016 });
    }
    for (const y of [y0, y1 - post]) {
      kit.box(paint, x * (w / 2 - post / 2), y, 0, post, post, d - post * 2 + 0.02, { color: TINT.white, bevel: 0.016 });
      kit.box(paint, 0, y, x * (d / 2 - post / 2), w - post * 2 + 0.02, post, post, { color: TINT.white, bevel: 0.016 });
    }
  }
  const [innerW, innerD, innerH] = [w - post * 2, d - post * 2, h - post * 2];
  face(kit, spec.front, facing.front(0, middle, d / 2), innerW, innerH, spec.fan);
  face(kit, spec.back, facing.back(0, middle, -d / 2), innerW, innerH, spec.fan);
  face(kit, spec.sides, facing.right(w / 2, middle, 0), innerD, innerH, spec.fan);
  face(kit, spec.sides, facing.left(-w / 2, middle, 0), innerD, innerH, spec.fan);
  face(kit, spec.top, facing.up(0, y1, 0), innerW, innerD, spec.fan);
}

/** Fills one face of a housing. `place` puts the drawing plane on the outer surface. */
function face(kit: PieceKit, finish: Finish, place: THREE.Matrix4, w: number, h: number, fan: number): void {
  const { paint } = kit.materials;
  const { coil } = kit.own;
  const onFace = (x: number, y: number, z: number) => place.clone().multiply(at(x, y, z));
  if (finish === 'plain') {
    kit.part(paint, new THREE.ShapeGeometry(rectangle(-w / 2, -h / 2, w / 2, h / 2)), onFace(0, 0, -0.012), { color: TINT.light });
    return;
  }
  if (finish === 'coil') {
    const fins = rectangle(-w / 2, -h / 2, w / 2, h / 2);
    kit.part(coil, new THREE.ShapeGeometry(fins), onFace(0, 0, -0.045));
    kit.part(paint, new THREE.ShapeGeometry(fins), onFace(0, 0, -0.06), { color: TINT.black });
    const bays = Math.max(1, Math.round(w / 1.05));
    for (let i = 1; i < bays; i++) {
      kit.part(paint, bevelBox(0.045, h + 0.02, 0.04, 0.01), onFace(-w / 2 + (i * w) / bays, 0, -0.024), { color: TINT.light });
    }
    return;
  }
  if (finish === 'doors') {
    const doors = Math.max(1, Math.round(w / 0.95));
    const pitch = w / doors;
    for (let i = 0; i < doors; i++) {
      const x = -w / 2 + (i + 0.5) * pitch;
      kit.part(paint, bevelBox(pitch - 0.014, h - 0.004, 0.05, 0.012), onFace(x, 0, -0.03), { color: i % 2 ? TINT.white : TINT.light });
      if (i % 2 === 0) kit.part(paint, louvreField(pitch * 0.62, h * 0.4, 0.012, 7), onFace(x, h * 0.12, -0.004), { color: TINT.light });
      kit.part(paint, bevelBox(0.03, 0.16, 0.03, 0.008), onFace(x + pitch * 0.4, -h * 0.12, 0.004), { color: TINT.black });
    }
    return;
  }

  // Fans: a panel with round openings, each with its own well, blades and guard.
  const columns = Math.max(1, Math.floor(w / (fan * 2 + 0.22)));
  const rows = Math.max(1, Math.floor(h / (fan * 2 + 0.16)));
  const radius = Math.min(fan, w / columns / 2 - 0.09, h / rows / 2 - 0.07);
  const panel = rectangle(-w / 2, -h / 2, w / 2, h / 2);
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const x = -w / 2 + ((i + 0.5) * w) / columns;
      const y = -h / 2 + ((j + 0.5) * h) / rows;
      panel.holes.push(new THREE.Path().absarc(x, y, radius, 0, TAU));
      fanWell(kit, onFace(x, y, -COWL), radius);
    }
  }
  kit.part(paint, new THREE.ShapeGeometry(panel, 14), onFace(0, 0, -COWL), { color: TINT.light });
}

/** Cowl, dark well, rotating blades and wire guard. `place` has its origin on the panel, +Z outwards. */
function fanWell(kit: PieceKit, place: THREE.Matrix4, radius: number): void {
  const { paint } = kit.materials;
  const axis = place.clone().multiply(OUT_OF_FACE);
  kit.part(paint, band(radius, radius + 0.055, COWL, 28, 0.014), axis, { color: TINT.white });
  kit.part(paint, lathe([[radius, 0.01], [radius, -FAN_DEPTH], [0, -FAN_DEPTH]], { segments: 28 }), axis, { color: TINT.black, ao: 0 });

  const dome = lathe([[radius * 0.99, COWL - 0.008], [radius * 0.6, COWL + 0.012], [0, COWL + 0.02]], { segments: 28, crease: 60 });
  const position = dome.getAttribute('position');
  const uv = dome.getAttribute('uv');
  for (let i = 0; i < position.count; i++) {
    uv.setXY(i, 0.5 + position.getX(i) / radius / 2, 0.5 + position.getZ(i) / radius / 2);
  }
  kit.part(kit.own.guard, dome, axis, { color: TINT.steel, ao: 0 });

  const blades = place.clone().multiply(at(0, 0, -FAN_DEPTH * 0.32));
  addFan(kit.context, kit.world(blades).scale(new THREE.Vector3(radius * 0.96, radius * 0.96, radius * 0.96)));
}

/** Air-conditioning condenser in three layouts. */
const acUnit: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h, d } = kit;
  const feet = 0.12;
  const long = w >= d;

  kit.contact(0, 0, w - 0.1, d - 0.1, 0.55, 0.5);
  // Two rails and a dark gap below the housing.
  for (const side of [-1, 1]) {
    if (long) kit.box(steel, 0, 0, side * (d / 2 - 0.2), w - 0.1, feet, 0.14, { color: TINT.dark });
    else kit.box(steel, side * (w / 2 - 0.2), 0, 0, 0.14, feet, d - 0.1, { color: TINT.dark });
  }

  const layout = piece.variant % 3;
  const common = { w, d, y0: feet, y1: h };
  if (layout === 0) housing(kit, { ...common, front: 'coil', back: 'coil', sides: 'coil', top: 'fans', fan: 0.72 });
  else if (layout === 1) housing(kit, { ...common, front: 'fans', back: 'doors', sides: 'coil', top: 'plain', fan: 0.54 });
  else housing(kit, { ...common, front: 'fans', back: 'coil', sides: 'doors', top: 'fans', fan: 0.5 });

  // Refrigerant lines from the side away from the route into the roof, and a rating plate in accent colour.
  const outer = -courseBeside(piece, context.level).side;
  const x = w / 2 + 0.02;
  for (const [k, z] of [0.18, 0.3].entries()) {
    const line: Point[] = [[x - 0.06, 0.62 + k * 0.1, z], [x + 0.08, 0.6 + k * 0.1, z], [x + 0.13, 0.4, z], [x + 0.13, 0, z]];
    kit.hose(steel, line.map(([px, py, pz]): Point => [px * outer, py, pz]), 0.026, { color: k ? TINT.steel : TINT.black });
  }
  const plate = new THREE.PlaneGeometry(0.34, 0.1);
  kit.paint(paint, plate, facing.front(w / 2 - 0.3, h - 0.037, d / 2 + 0.003), ACCENTS[piece.variant % ACCENTS.length]);
};

/** Large air handler: a row of fans on top, service doors towards the route. */
const fanCluster: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h, d } = kit;
  const curb = 0.16;
  kit.contact(0, 0, w - 0.06, d - 0.06, 0.6, 0.52);
  kit.box(paint, 0, 0, 0, w - 0.08, curb + 0.02, d - 0.08, { color: TINT.mid, bevel: 0.02 });
  housing(kit, { w, d, y0: curb, y1: h, front: 'coil', back: 'doors', sides: 'doors', top: 'fans', fan: 0.74 });
  // Accent band under the roof edge.
  const accent = accentColor(piece.accent ?? (piece.section % 2 ? 'orange' : 'teal'));
  const bandY = h - 0.0375;
  kit.paint(paint, new THREE.PlaneGeometry(w - 0.1, 0.045), facing.front(0, bandY, d / 2 + 0.003), accent);
  kit.paint(paint, new THREE.PlaneGeometry(w - 0.1, 0.045), facing.back(0, bandY, -d / 2 - 0.003), accent);
  kit.paint(paint, new THREE.PlaneGeometry(d - 0.1, 0.045), facing.right(w / 2 + 0.003, bandY, 0), accent);
  kit.paint(paint, new THREE.PlaneGeometry(d - 0.1, 0.045), facing.left(-w / 2 - 0.003, bandY, 0), accent);
  // Lifting lugs at the lower corners.
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) kit.box(steel, x * (w / 2 - 0.35), 0.03, z * (d / 2 - 0.02), 0.16, 0.1, 0.06, { color: TINT.dark });
  }
};

// ------------------------------------------------------------------------ ducts

/** White ventilation duct. High ones are two runs on top of each other, joined by a U-bend. */
const duct: PieceBuilder = (piece, context) => {
  const lengthwise = piece.d > piece.w;
  const kit = new PieceKit(piece, context, lengthwise);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h, d } = kit;
  const foot = 0.1;
  kit.contact(0, 0, w - 0.05, d - 0.08, 0.5, 0.5);
  for (let i = 0, n = Math.max(2, Math.round(w / 1.8)); i < n; i++) {
    const x = -w / 2 + 0.3 + (i * (w - 0.6)) / (n - 1);
    kit.box(steel, x, 0, 0, 0.14, foot + 0.02, d - 0.04, { color: TINT.dark });
  }

  if (h < 1.5) {
    trunk(kit, -w / 2, w / 2, foot, h, 'both');
    return;
  }
  // The bend sits at the end away from the route.
  const outer = -courseBeside(piece, context.level).side;
  const bend = 0.85;
  const [x0, x1] = outer > 0 ? [-w / 2, w / 2 - bend] : [-w / 2 + bend, w / 2];
  const middle = (foot + h) / 2;
  const open = outer > 0 ? 'low' : 'high';
  trunk(kit, x0, x1, foot, middle - 0.05, open);
  trunk(kit, x0, x1, middle + 0.05, h, open);
  // Shadow gap between the runs, closed so that it reads as solid from the route.
  kit.box(paint, (x0 + x1) / 2, middle - 0.06, 0, x1 - x0 - 0.04, 0.12, d - 0.24, { color: TINT.dark });

  // Segmented U-bend: the outer corners are rounded, seams fan out from the inner one.
  const bendX = outer * (w / 2 - bend / 2);
  kit.box(paint, bendX, foot, 0, bend, h - foot, d - 0.06, { color: TINT.white, bevel: 0.14 });
  const inner: [number, number] = [outer * (w / 2 - bend + 0.04), middle];
  for (const angle of [-64, -22, 22, 64]) {
    const a = (angle * Math.PI) / 180;
    const reach = Math.min((bend - 0.09) / Math.cos(a), ((h - foot) / 2 - 0.05) / Math.max(1e-3, Math.abs(Math.sin(a))));
    const end: [number, number] = [inner[0] + outer * Math.cos(a) * reach, inner[1] + Math.sin(a) * reach];
    for (const side of [-1, 1]) {
      kit.bar(paint, [inner[0], inner[1], side * (d / 2 - 0.028)], [end[0], end[1], side * (d / 2 - 0.028)], 0.035, { color: TINT.steel });
    }
  }
};

/** One straight duct run from x0 to x1 between two heights. `caps` names the ends that are closed by a grille. */
function trunk(kit: PieceKit, x0: number, x1: number, y0: number, y1: number, caps: 'low' | 'high' | 'both'): void {
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { d } = kit;
  const skin = 0.045;
  const h = y1 - y0;
  const lengths = Math.max(1, Math.round((x1 - x0) / 1.35));
  const pitch = (x1 - x0) / lengths;
  const middle = (y0 + y1) / 2;
  const sheet = { color: TINT.white };
  for (let i = 0; i < lengths; i++) {
    const x = x0 + (i + 0.5) * pitch;
    kit.part(paint, creasedPanel(pitch, h - 0.03, 0.036), facing.front(x, middle, d / 2 - skin), sheet);
    kit.part(paint, creasedPanel(pitch, h - 0.03, 0.036), facing.back(x, middle, -d / 2 + skin), sheet);
    kit.part(paint, creasedPanel(pitch, d - 0.08, 0.03), facing.up(x, y1 - 0.034, 0), sheet);
    kit.part(paint, creasedPanel(pitch, d - 0.08, 0.002), facing.down(x, y0 + 0.02, 0), sheet);
  }
  for (let i = 0; i <= lengths; i++) {
    const x = THREE.MathUtils.clamp(x0 + i * pitch, x0 + 0.03, x1 - 0.03);
    for (const side of [-1, 1]) {
      kit.box(steel, x, y0, side * (d / 2 - 0.025), 0.06, h, 0.05, { color: TINT.steel, bevel: 0.008 });
    }
    kit.box(steel, x, y1 - 0.04, 0, 0.06, 0.04, d - 0.08, { color: TINT.steel, bevel: 0.008 });
  }
  // Inspection hatch on the second length.
  if (lengths > 2 && h > 0.6) {
    const x = x0 + 1.5 * pitch;
    for (const place of [facing.front, facing.back]) {
      const z = (d / 2 - 0.004) * (place === facing.front ? 1 : -1);
      kit.part(paint, bevelBox(pitch * 0.52, h * 0.52, 0.02, 0.008), place(x, middle, z), { color: TINT.light });
      kit.part(paint, bevelBox(0.03, 0.12, 0.03, 0.008), place(x, middle, z * 1.012), { color: TINT.black });
    }
  }
  for (const end of [-1, 1]) {
    if (caps === (end > 0 ? 'low' : 'high')) continue;
    const place = end > 0 ? facing.right : facing.left;
    const x = end > 0 ? x1 : x0;
    const fins = rectangle(-d / 2 + 0.05, -h / 2 + 0.02, d / 2 - 0.05, h / 2 - 0.02);
    kit.part(kit.own.coil, new THREE.ShapeGeometry(fins), place(x - end * 0.035, middle, 0));
    kit.part(paint, new THREE.ShapeGeometry(fins), place(x - end * 0.05, middle, 0), { color: TINT.black });
  }
}

// ----------------------------------------------------------------- tall objects

/** Round water tank on a braced frame, with hoops, a ladder and a conical roof. */
const waterTank: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h } = kit;
  const radius = w / 2 - 0.12;
  const [deck, eaves] = [h * 0.3, h * 0.82];
  const legR = w / 2 - 0.2;
  kit.contact(0, 0, w * 0.8, w * 0.8, 0.9, 0.34);

  const corners: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  corners.forEach(([x, z], i) => {
    const [nx, nz] = corners[(i + 1) % 4];
    kit.box(paint, x * legR, 0, z * legR, 0.4, 0.06, 0.4, { color: TINT.mid });
    kit.box(paint, x * legR, 0.05, z * legR, 0.17, deck, 0.17, { color: TINT.steel, bevel: 0.02 });
    kit.rod(paint, [x * legR, 0.14, z * legR], [nx * legR, deck - 0.05, nz * legR], 0.022, { segments: 6, color: TINT.mid });
    kit.rod(paint, [nx * legR, 0.14, nz * legR], [x * legR, deck - 0.05, z * legR], 0.022, { segments: 6, color: TINT.mid });
  });
  for (const side of [-1, 1]) {
    kit.box(paint, 0, deck - 0.02, side * legR, w - 0.1, 0.16, 0.16, { color: TINT.steel });
    kit.box(paint, side * legR, deck - 0.02, 0, 0.16, 0.16, w - 0.42, { color: TINT.steel });
  }

  const segments = 36;
  const barrelY = deck + 0.14;
  kit.part(paint, lathe([[0, barrelY], [radius - 0.05, barrelY], [radius, barrelY + 0.05], [radius, eaves]], { segments }), at(0, 0, 0), { color: TINT.white });
  for (let i = 0; i < 4; i++) {
    const y = barrelY + 0.14 + (i * (eaves - barrelY - 0.3)) / 3;
    kit.part(steel, band(radius, radius + 0.025, 0.055, segments), at(0, y, 0), { color: TINT.steel });
  }
  const accent = ACCENTS[(piece.section + piece.variant) % ACCENTS.length];
  const bandY = barrelY + (eaves - barrelY) * 0.6;
  kit.part(paint, lathe([[radius + 0.006, bandY], [radius + 0.006, bandY + 0.26]], { segments }), at(0, 0, 0), { color: accent });
  // Roof with a small overhang, seams and a vent cap.
  const tip = h - 0.16;
  kit.part(paint, lathe([[radius - 0.05, eaves - 0.02], [radius + 0.1, eaves - 0.02], [radius + 0.1, eaves + 0.04], [0.16, tip]], { segments }), at(0, 0, 0), { color: TINT.light });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    kit.bar(paint, [sin * (radius + 0.09), eaves + 0.045, cos * (radius + 0.09)], [sin * 0.16, tip + 0.005, cos * 0.16], 0.03, { color: TINT.steel });
  }
  kit.part(steel, lathe([[0.17, tip - 0.03], [0.17, tip + 0.08], [0.24, tip + 0.09], [0, h]], { segments: 14 }), at(0, 0, 0), { color: TINT.mid });

  // Ladder up the side that faces the runner.
  const z = radius + 0.09;
  for (const x of [-0.19, 0.19]) kit.rod(paint, [x, 0, z], [x, eaves + 0.35, z], 0.02, { segments: 6, color: TINT.dark });
  for (let y = 0.35; y < eaves + 0.2; y += 0.3) kit.rod(paint, [-0.19, y, z], [0.19, y, z], 0.013, { segments: 5, color: TINT.dark });
};

/** Slim aerial: stepped tube with dipoles, a panel antenna and guy wires. */
const antenna: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h } = kit;
  kit.contact(0, 0, w, w, 0.4, 0.45);
  kit.box(paint, 0, 0, 0, w, 0.14, w, { color: TINT.mid, bevel: 0.02 });
  kit.part(paint, lathe([[0.11, 0.14], [0.055, 0.3], [0.055, h * 0.5], [0.036, h * 0.52], [0.036, h * 0.82], [0.018, h * 0.84], [0.012, h]], { segments: 10 }), at(0, 0, 0), { color: TINT.light });
  // Yagi: a boom with elements that get shorter towards its tip.
  const yagiY = h * 0.72;
  kit.rod(steel, [0, yagiY, 0.35], [0, yagiY, -1.15], 0.016, { segments: 6, color: TINT.steel });
  for (let i = 0; i < 7; i++) {
    const half = 0.52 - i * 0.045;
    const z = 0.28 - i * 0.22;
    kit.rod(steel, [-half, yagiY + 0.02, z], [half, yagiY + 0.02, z], 0.009, { segments: 5, color: TINT.steel });
  }
  for (const [k, y] of [h * 0.42, h * 0.6].entries()) {
    const turn = 0.6 + k * 2.4;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    kit.box(paint, sin * 0.16, y, cos * 0.16, 0.2, 0.78, 0.09, { color: TINT.white, bevel: 0.025, turn });
    kit.rod(steel, [0, y + 0.4, 0], [sin * 0.14, y + 0.4, cos * 0.14], 0.02, { segments: 6, color: TINT.mid });
  }
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * TAU + 0.5;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    kit.rod(steel, [0, h * 0.5, 0], [sin * 1.3, 0.05, cos * 1.3], 0.007, { segments: 4, color: TINT.mid });
    kit.box(paint, sin * 1.3, 0, cos * 1.3, 0.16, 0.08, 0.16, { color: TINT.mid });
  }
  kit.part(paint, lathe([[0.03, 0], [0.05, 0.03], [0.05, 0.1], [0, 0.14]], { segments: 10, crease: 60 }), at(0, h * 0.84, 0), { color: PALETTE.orange });
};

/** Satellite dish on a pedestal, looking up over the city. */
const dish: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h } = kit;
  const radius = w * 0.5;
  const hubY = h * 0.56;
  kit.contact(0, 0, 0.9, 0.9, 0.5, 0.45);
  kit.box(paint, 0, 0, 0, 0.95, 0.12, 0.95, { color: TINT.mid, bevel: 0.02 });
  kit.rod(paint, [0, 0.1, 0], [0, hubY, 0], 0.075, { segments: 12, color: TINT.steel });
  for (const x of [-0.36, 0.36]) kit.rod(steel, [x, 0.12, 0.34], [0, hubY * 0.75, 0], 0.024, { segments: 6, color: TINT.mid });

  // Parabola, modelled along +Y and tilted towards the southern sky.
  const depth = radius * 0.32;
  const steps = 6;
  const curve = Array.from({ length: steps + 1 }, (_, i): [number, number] => [(i / steps) * radius, (i / steps) ** 2 * depth]);
  const bowl = at(0, hubY + 0.12, 0, 0.75, 0.95);
  kit.part(paint, lathe(curve, { segments: 32, crease: 60 }), bowl, { color: TINT.light });
  const inside = curve.map(([r, y]): [number, number] => [r, y + 0.018]).reverse();
  kit.part(paint, lathe([[radius, depth - 0.004], ...inside], { segments: 32, crease: 60 }), bowl, { color: TINT.white });
  const focus = radius * 0.8;
  const inBowl = (x: number, y: number, z: number): Point => new THREE.Vector3(x, y, z).applyMatrix4(bowl).toArray();
  for (let i = 0; i < 3; i++) {
    const angle = (i / 3) * TAU;
    kit.rod(steel, inBowl(Math.sin(angle) * radius * 0.86, depth * 0.74, Math.cos(angle) * radius * 0.86), inBowl(0, focus, 0), 0.012, { segments: 5, color: TINT.mid });
  }
  kit.part(paint, lathe([[0, focus - 0.12], [0.07, focus - 0.12], [0.055, focus + 0.06], [0, focus + 0.08]], { segments: 12 }), bowl, { color: TINT.dark });
  kit.part(steel, lathe([[0.14, -0.14], [0.14, 0.02]], { segments: 12 }), bowl, { color: TINT.mid });
};

// ---------------------------------------------------------------- small objects

/** Equipment case with ribs, corner guards and a coloured strap. */
const crate: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h, d } = kit;
  const skid = 0.08;
  kit.contact(0, 0, w - 0.08, d - 0.08, 0.4, 0.5);
  for (const x of [-1, 0, 1]) kit.box(paint, x * (w / 2 - 0.12), 0, 0, 0.12, skid + 0.01, d - 0.06, { color: TINT.dark });
  kit.box(paint, 0, skid, 0, w - 0.05, h - skid - 0.02, d - 0.05, { color: TINT.light, bevel: 0.03 });
  const lidY = h * 0.74;
  kit.box(paint, 0, lidY - 0.012, 0, w - 0.03, 0.024, d - 0.03, { color: TINT.dark, bevel: 0.004 });

  const accent = ACCENTS[piece.variant % ACCENTS.length];
  for (const [place, width, out] of [
    [facing.front, w, d / 2], [facing.back, w, d / 2], [facing.right, d, w / 2], [facing.left, d, w / 2],
  ] as const) {
    /** Point on one side of the case: u to the right, y up, `above` in front of the surface. */
    const on = (u: number, y: number, above: number) => place(0, 0, 0).multiply(at(u, y, out + above));
    for (const u of [-0.3, 0, 0.3]) {
      kit.part(paint, bevelBox(0.07, lidY - skid - 0.1, 0.03, 0.01), on(u * width, (lidY + skid) / 2 - 0.01, -0.02), { color: TINT.white });
    }
    for (const u of [-0.2, 0.2]) kit.part(steel, bevelBox(0.09, 0.13, 0.03, 0.008), on(u * width, lidY, -0.014), { color: TINT.mid });
    kit.paint(paint, new THREE.PlaneGeometry(width - 0.2, 0.07), on(0, (lidY + h) / 2, -0.022), accent);
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      for (const y of [skid, h - 0.13]) {
        kit.box(steel, x * (w / 2 - 0.065), y, z * (d / 2 - 0.065), 0.13, 0.13, 0.13, { color: TINT.mid, bevel: 0.03 });
      }
    }
  }
};

const LEAF_COLORS = [0x4f8f5c, 0x3f7d55, 0x67a668, 0x5a9a78];

/** Concrete trough with clipped box balls and ornamental grass. */
const planter: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { w, h, d } = kit;
  const random = createRandom(piece.variant * 97 + Math.round(piece.x * 13));
  const rim = h * 0.66;
  const wall = 0.1;
  kit.contact(0, 0, w - 0.1, d - 0.1, 0.45, 0.5);
  kit.box(paint, 0, 0, 0, w - 0.14, 0.07, d - 0.14, { color: TINT.dark });
  for (const side of [-1, 1]) {
    kit.box(paint, 0, 0.06, side * (d / 2 - wall / 2), w, rim - 0.06, wall, { color: TINT.white, bevel: 0.018 });
    kit.box(paint, side * (w / 2 - wall / 2), 0.06, 0, wall, rim - 0.06, d - wall * 2 + 0.02, { color: TINT.white, bevel: 0.018 });
  }
  kit.box(paint, 0, 0.1, 0, w - wall * 2, rim - 0.17, d - wall * 2, { color: 0x4a4038, ao: 0 });

  // Clipped balls in a staggered row; they fill the box up to its top so the hedge looks as solid as it is.
  const balls = Math.round(w / 0.5);
  for (let i = 0; i < balls; i++) {
    const radius = 0.38 + random() * 0.08;
    const x = -w / 2 + wall + 0.36 + (i * (w - wall * 2 - 0.72)) / (balls - 1);
    const z = (i % 2 ? 1 : -1) * d * 0.17;
    const ball = leafBall(radius, random);
    kit.part(paint, ball, at(x, h - radius * 0.86, z, random() * TAU), { color: LEAF_COLORS[i % LEAF_COLORS.length], ao: 0 });
  }
  for (let i = 0; i < 26; i++) {
    const x = (random() - 0.5) * (w - 0.4);
    const z = (i % 2 ? -1 : 1) * d * (0.16 + random() * 0.16);
    const lean = (random() - 0.5) * 0.7;
    kit.part(paint, grassTuft(0.42 + random() * 0.26), at(x, rim - 0.1, z, random() * TAU, lean * 0.4, lean), { color: 0x9dbb74, ao: 0 });
  }
};

/** Faceted ball with slightly uneven leaves; darker below. */
function leafBall(radius: number, random: () => number): THREE.BufferGeometry {
  const geometry = new THREE.IcosahedronGeometry(radius, 3);
  const position = geometry.getAttribute('position');
  const colors = new Float32Array(position.count * 3);
  // The geometry is not indexed: each facet gets one tone, and equal corners must move alike.
  const v = new THREE.Vector3();
  for (let i = 0; i < position.count; i++) {
    v.fromBufferAttribute(position, i);
    const bump = Math.sin(v.x * 31 + v.y * 17) * Math.sin(v.z * 29 - v.y * 23);
    v.multiplyScalar(1 + bump * 0.055);
    position.setXYZ(i, v.x, v.y, v.z);
  }
  geometry.computeVertexNormals();
  for (let i = 0; i < position.count; i += 3) {
    const height = (position.getY(i) + position.getY(i + 1) + position.getY(i + 2)) / 3 / radius;
    const tone = 0.68 + 0.26 * height + random() * 0.16;
    colors.fill(tone, i * 3, i * 3 + 9);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geometry;
}

/** Five blades of grass fanning out from one point, visible from both sides. */
function grassTuft(height: number): THREE.BufferGeometry {
  const positions: number[] = [];
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * TAU;
    const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
    const at3 = (out: number, y: number, side: number): number[] => [sin * out + cos * side, y, cos * out - sin * side];
    const [a, b] = [at3(0, 0, -0.014), at3(0, 0, 0.014)];
    const [c, d] = [at3(0.06, height * 0.62, -0.011), at3(0.06, height * 0.62, 0.011)];
    const tip = at3(0.17, height, 0);
    for (const triangle of [[a, b, d], [a, d, c], [c, d, tip]]) {
      positions.push(...triangle.flat(), ...[...triangle].reverse().flat());
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
}

/** Flag on a pole. The ones along the finishing straight are tall red banners. */
const bannerFlag: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h } = kit;
  // The pole stands on the windward side, so the cloth flies over the footprint.
  const downwind = Math.sign(Math.cos(piece.yaw) * WIND.x - Math.sin(piece.yaw) * WIND.z) || 1;
  const x = -downwind * (w / 2 - 0.06);
  kit.contact(x, 0, 0.34, 0.34, 0.3, 0.45);
  kit.part(paint, lathe([[0.2, 0], [0.2, 0.05], [0.07, 0.09], [0.07, 0.3], [0.045, 0.32]], { segments: 16 }), at(x, 0, 0), { color: TINT.mid });
  kit.part(paint, lathe([[0.042, 0.3], [0.03, h], [0.052, h + 0.02], [0.052, h + 0.07], [0, h + 0.11]], { segments: 10 }), at(x, 0, 0), { color: TINT.light });

  const length = w - 0.12;
  const height = piece.route ? h * 0.56 : 0.95;
  const hoist = new THREE.Vector3(x + downwind * 0.045, h - 0.12, 0).applyMatrix4(kit.world(new THREE.Matrix4()));
  addFlag(context, hoist, length, height, piece.route ? PALETTE.red : accentColor(piece.accent));
  for (const y of [h - 0.14, h - 0.1 - height]) {
    kit.part(steel, ring(0.03, 0.055, 0.04, 10, 0.004), at(x, y, 0), { color: TINT.dark });
  }
};

export const equipmentBuilders: PieceBuilders = {
  acUnit, fanCluster, duct, waterTank, antenna, dish, crate, planter, bannerFlag,
};
