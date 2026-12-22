import * as THREE from 'three';
import { TAU } from '../../util/math';
import { chevron, lathe, louvreField, polygon, ring, stroke } from './props-geometry';
import { at, courseBeside, facing, PieceKit, type Point } from './props-kit';
import { RED, TINT } from './props-materials';
import type { PieceBuilder, PieceBuilders } from './types';

/** The large red structures: running walls, lattice towers, the cable gantries and the finish gate. */

/** Turns a lathed part (axis +Y) so that it faces the runner (axis +Z). */
const FACE_FRONT = new THREE.Matrix4().makeRotationX(Math.PI / 2);

/**
 * Wall-run surface. It fills half the view for two seconds at full speed, so it consists of a few
 * large shapes only: bevelled cassettes, one white line at running height, chevrons on the line.
 */
const wallPanel: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  kit.grounded = false;
  const { red } = kit.materials;
  const { sign } = kit.own;
  const { w, h, d } = kit;
  const { side, height } = courseBeside(piece, context.level);
  const face = side > 0 ? facing.right : facing.left;
  const surface = side * (w / 2);
  const border = 0.16;

  kit.box(red, side * 0.03, 0.02, 0, w - 0.14, h - 0.04, d - 0.04, { color: RED.gap });
  const columns = Math.round((d - border * 2) / 3.05);
  const rows = Math.round((h - border * 2) / 2.5);
  const [cellD, cellH] = [(d - border * 2) / columns, (h - border * 2) / rows];
  for (let i = 0; i < columns; i++) {
    for (let j = 0; j < rows; j++) {
      const z = -d / 2 + border + (i + 0.5) * cellD;
      const y = border + j * cellH;
      // Neighbouring sheets differ by a hair, as painted metal does.
      const tone = 0xf0f0f0 + ((i * 5 + j * 3) % 4) * 0x050505;
      kit.box(red, surface - side * 0.04, y + 0.014, z, 0.08, cellH - 0.028, cellD - 0.028, { bevel: 0.022, color: tone });
    }
  }
  // Frame, flush with the running face. The end the runner arrives at carries a white edge.
  for (const end of [-1, 1]) {
    kit.box(red, 0, 0, end * (d / 2 - border / 2), w, h, border - 0.012, { bevel: 0.03, color: RED.frame });
    kit.box(red, 0, end < 0 ? 0 : h - border + 0.012, 0, w, border - 0.012, d - border * 2, { bevel: 0.03, color: RED.frame });
  }
  kit.paint(sign, new THREE.PlaneGeometry(w - 0.09, h - 0.3), facing.front(0, h / 2, d / 2 - 0.003));
  kit.paint(sign, new THREE.PlaneGeometry(0.07, h - 0.3), face(surface + side * 0.003, h / 2, d / 2 - border / 2));

  // Speed line with chevrons. On the right-hand face +X of the drawing is "forward", on the other one -X.
  // A little below eye level, where the line races towards the vanishing point during the run.
  const lineY = height + 2.6;
  const groups = Math.max(2, Math.round(d / 6.4));
  const chevronHeight = 1.1;
  const [reach, weight, gap] = [0.5, 0.34, 0.3];
  const groupLength = 3 * weight + 2 * gap + reach;
  const paintAt = (forward: number, drawing: THREE.Shape | THREE.BufferGeometry) =>
    kit.paint(sign, drawing, face(surface + side * 0.004, lineY, -forward));
  const start = -d / 2 + border + 0.15;
  const pitch = (d - border * 2 - 0.3) / groups;
  for (let g = 0; g < groups; g++) {
    const from = start + g * pitch;
    const to = from + pitch;
    const lineEnd = to - groupLength - 0.35;
    paintAt((from + 0.3 + lineEnd) / 2, new THREE.PlaneGeometry(lineEnd - from - 0.3, 0.1));
    for (let k = 0; k < 3; k++) {
      const tip = to - (2 - k) * (weight + gap);
      const mark = new THREE.ShapeGeometry(chevron(chevronHeight, reach, weight)).rotateZ(side > 0 ? -Math.PI / 2 : Math.PI / 2);
      paintAt(tip, mark);
    }
  }

  // Rails on the back, visible on free-standing walls.
  for (let y = 1; y < h; y += (h - 1.6) / 3) {
    kit.box(red, -side * (w / 2 - 0.03), y, 0, 0.06, 0.14, d - 0.5, { color: RED.deep });
  }
};

interface LatticeSpec {
  /** Outer size of the cross-section along local X and Z. */
  w: number;
  d: number;
  /** Length of one braced bay. */
  bay: number;
  chord: number;
  brace: number;
}

/** Square lattice member between two points on a vertical or horizontal (along X) axis. */
function lattice(kit: PieceKit, from: Point, length: number, along: 'x' | 'y', spec: LatticeSpec): void {
  const { red } = kit.materials;
  const { w, d, chord, brace } = spec;
  const bays = Math.max(1, Math.round(length / spec.bay));
  const step = length / bays;
  /** Point at `t` metres along the member, at corner (a, b) of its cross-section. */
  const point = (t: number, a: number, b: number, inset: number): Point => {
    const across = a * (w / 2 - inset);
    const z = from[2] + b * (d / 2 - inset);
    return along === 'y' ? [from[0] + across, from[1] + t, z] : [from[0] + t, from[1] + across, z];
  };
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  corners.forEach(([a, b], c) => {
    kit.bar(red, point(0, a, b, chord / 2), point(length, a, b, chord / 2), chord);
    const [a2, b2] = corners[(c + 1) % 4];
    for (let i = 0; i <= bays; i++) {
      const t = i * step;
      if (i > 0 && i < bays) {
        kit.bar(red, point(t, a, b, chord * 0.6), point(t, a2, b2, chord * 0.6), brace * 1.2, { color: RED.frame });
      }
      if (i === bays) continue;
      // Diagonals alternate from bay to bay, which draws the zigzag of a real lattice girder.
      const flip = (i + c) % 2 === 0;
      const [p, q] = flip ? [[a, b], [a2, b2]] : [[a2, b2], [a, b]];
      kit.bar(red, point(t, p[0], p[1], chord * 0.6), point(t + step, q[0], q[1], chord * 0.6), brace, { color: RED.frame });
    }
  });
}

/** Lattice tower with ladder, control cabinet and a lamp head. */
const mast: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { red, paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h, d } = kit;

  // Two-tier base plate with anchor bolts.
  kit.contact(0, 0, w + 0.06, d + 0.06, 0.6, 0.55);
  kit.box(red, 0, 0, 0, w + 0.06, 0.07, d + 0.06, { bevel: 0.016 });
  kit.box(red, 0, 0.07, 0, w - 0.14, 0.05, d - 0.14, { color: RED.frame, bevel: 0.014 });
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      kit.bolt(steel, facing.up(x * (w / 2 - 0.06), 0.07, z * (d / 2 - 0.2)), 0.035, TINT.steel);
      kit.bolt(steel, facing.up(x * (w / 2 - 0.2), 0.07, z * (d / 2 - 0.06)), 0.035, TINT.steel);
    }
  }
  const top = h - 0.5;
  lattice(kit, [0, 0.12, 0], top - 0.12, 'y', { w: w - 0.24, d: d - 0.24, bay: 1.75, chord: 0.17, brace: 0.065 });

  // Control cabinet on the side the runner comes from.
  const [cw, ch, cd, cy] = [1.02, 1.25, 0.36, 0.95];
  const cz = d / 2 - cd / 2;
  kit.box(red, 0, cy, cz, cw, ch, cd, { bevel: 0.025 });
  kit.box(red, 0, cy + ch - 0.01, cz, cw + 0.05, 0.05, cd + 0.03, { bevel: 0.015, color: RED.frame });
  const doorZ = cz + cd / 2;
  const [dw, dh] = [cw / 2 - 0.05, ch / 2 - 0.05];
  kit.paint(red, stroke([[-dw, -dh], [dw, -dh], [dw, dh], [-dw, dh]], 0.014, true), facing.front(0, cy + ch / 2, doorZ + 0.003), RED.gap);
  for (const x of [-0.14, 0.17]) {
    kit.part(red, louvreField(0.25, 0.72, 0.016, 10), facing.front(x, cy + 0.62, doorZ + 0.004));
  }
  kit.rod(steel, [-0.4, cy + 0.55, doorZ - 0.01], [-0.4, cy + 0.55, doorZ + 0.03], 0.028, { segments: 10, color: TINT.black });
  kit.paint(kit.own.sign, new THREE.PlaneGeometry(0.2, 0.07), facing.front(0.3, cy + ch - 0.13, doorZ + 0.004));
  // Cables from the cabinet up to the head.
  for (const [k, x] of [-0.36, -0.29].entries()) {
    const z = d / 2 - 0.3 - k * 0.07;
    kit.hose(paint, [[x + 0.1, cy + ch, cz], [x, cy + ch + 0.5, z], [x, h * 0.6, z], [x, top, z]], 0.026, { color: TINT.black });
  }
  // Ladder on the left face.
  for (const z of [-0.2, 0.2]) kit.rod(red, [-w / 2 + 0.06, 0.3, z], [-w / 2 + 0.06, top + 0.7, z], 0.022, { segments: 6 });
  for (let y = 0.5; y < top; y += 0.32) kit.rod(red, [-w / 2 + 0.06, y, -0.2], [-w / 2 + 0.06, y, 0.2], 0.014, { segments: 5 });

  // Head: platform, sheave block for the stay, lamps and a lightning rod.
  kit.box(red, 0, top, 0, w, 0.12, d, { bevel: 0.03 });
  kit.box(red, 0, top + 0.12, 0, 0.5, 0.38, 0.5, { color: RED.frame, bevel: 0.03 });
  kit.rod(paint, [0, h, 0], [0, h + 1.9, 0], 0.025, { segments: 6, color: TINT.white });
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const [px, pz] = [x * (w / 2 - 0.14), z * (d / 2 - 0.14)];
      kit.rod(red, [px, top + 0.12, pz], [px, top + 0.72, pz], 0.03, { segments: 6 });
      kit.part(paint, lathe([[0, 0], [0.11, 0.03], [0.13, 0.14], [0.08, 0.24], [0, 0.27]], { segments: 10, crease: 70 }), at(px, top + 0.7, pz), { color: TINT.white });
    }
    kit.bar(red, [x * (w / 2 - 0.14), top + 0.55, -d / 2 + 0.14], [x * (w / 2 - 0.14), top + 0.55, d / 2 - 0.14], 0.035);
    kit.bar(red, [-w / 2 + 0.14, top + 0.55, x * (d / 2 - 0.14)], [w / 2 - 0.14, top + 0.55, x * (d / 2 - 0.14)], 0.035);
  }
};

/** Same thickness as the hidden colliders created by LevelBuilder.portal(). */
const GANTRY_LEG = 0.34;
const GATE_LEG = 0.8;

/** Lattice portal; the zip-line cable hangs from a sheave under the middle of its beam. */
const gantry: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { red, paint } = kit.materials;
  const { steel } = kit.own;
  const { w, h, d } = kit;
  const leg = GANTRY_LEG;
  const legX = w / 2 - leg / 2;
  const section = { d: d, bay: 0.52, chord: 0.062, brace: 0.03 };

  for (const side of [-1, 1]) {
    const x = side * legX;
    kit.contact(x, 0, leg + 0.1, d + 0.1, 0.4, 0.5);
    kit.box(red, x, 0, 0, leg + 0.08, 0.04, d + 0.08, { color: RED.frame });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) kit.bolt(steel, facing.up(x + sx * leg * 0.42, 0.04, sz * d * 0.44), 0.024, TINT.steel);
    }
    lattice(kit, [x, 0.04, 0], h - leg - 0.04, 'y', { w: leg, ...section });
    // Solid corner nodes with a knee plate towards the opening.
    kit.box(red, x, h - leg, 0, leg, leg, d, { bevel: 0.03 });
    const knee = polygon([[0, 0], [0.42, 0], [0, -0.42]].map(([px, py]) => [-side * px, py]));
    const plate = new THREE.ExtrudeGeometry(knee, { depth: 0.04, bevelEnabled: false }).translate(0, 0, -0.02);
    kit.part(red, plate, at(side * (w / 2 - leg), h - leg, 0), { color: RED.frame });
    // White collar at eye height: the opening stays readable at speed.
    kit.box(paint, x, 1.5, 0, leg + 0.03, 0.3, d + 0.03, { color: TINT.white, bevel: 0.01 });
  }
  lattice(kit, [-legX + leg / 2, h - leg / 2, 0], w - leg * 2, 'x', { w: leg, ...section });

  // Sheave block. The cable is anchored exactly at the bottom of the beam (see Level.ts).
  const anchorY = h - leg;
  for (const x of [-0.075, 0.075]) kit.box(red, x, anchorY - 0.13, 0, 0.03, leg + 0.13, 0.3, { bevel: 0.008 });
  const wheel = lathe([[0, -0.03], [0.13, -0.03], [0.13, -0.02], [0.095, 0], [0.13, 0.02], [0.13, 0.03], [0, 0.03]], { segments: 18 });
  kit.part(steel, wheel, at(0, anchorY + 0.03, 0, 0, 0, -Math.PI / 2), { color: TINT.steel });
  kit.rod(steel, [-0.12, anchorY + 0.03, 0], [0.12, anchorY + 0.03, 0], 0.03, { segments: 8, color: TINT.dark });
};

/**
 * The finish: a red portal under a white sun whose rays stand like the ticks of a dial. Both clock
 * hands point straight up - it is noon.
 */
const finishGate: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { red, paint } = kit.materials;
  const { sign } = kit.own;
  const { w, h, d } = kit;
  const leg = GATE_LEG;

  for (const side of [-1, 1]) {
    const x = side * (w / 2 - leg / 2);
    kit.contact(x, 0, leg, d, 0.6, 0.55);
    kit.box(paint, x, 0, 0, leg + 0.04, 0.1, d + 0.04, { color: TINT.black, bevel: 0.02 });
    kit.box(red, x, 0.1, 0, leg, h - 0.1, d, { bevel: 0.05 });
    // Ruler of twelve ticks on the inner faces, counting up to the beam.
    const inner = side > 0 ? facing.left : facing.right;
    for (let i = 1; i <= 12; i++) {
      const long = i % 3 === 0;
      const tick = new THREE.PlaneGeometry(long ? 0.86 : 0.5, 0.055);
      kit.paint(sign, tick, inner(side * (w / 2 - leg - 0.003), (i * (h - leg)) / 12.6, 0));
    }
  }
  kit.box(red, 0, h - leg, 0, w - leg * 2 + 0.1, leg, d - 0.006, { bevel: 0.05 });
  // One white line follows the portal on both faces.
  const inset = 0.2;
  const [lx, ly] = [w / 2 - inset, h - inset];
  const outline = [[-lx, 0.14], [-lx, ly], [lx, ly], [lx, 0.14]] as [number, number][];
  kit.paint(sign, stroke(outline, 0.09), facing.front(0, 0, d / 2 + 0.003));
  kit.paint(sign, stroke(outline, 0.09), facing.back(0, 0, -d / 2 - 0.003));

  // Sun disc in front of the beam, its centre on the upper edge.
  const sunY = h + 0.05;
  const radius = 1.32;
  const thickness = d + 0.24;
  const sun = (y: number, z: number) => at(0, y, z).multiply(FACE_FRONT);
  kit.part(red, ring(radius - 0.1, radius + 0.12, thickness, 44, 0.03), sun(sunY, -thickness / 2));
  kit.part(paint, lathe([[0, 0], [radius, 0], [radius, thickness - 0.1], [0, thickness - 0.1]], { segments: 44 }), sun(sunY, -thickness / 2 + 0.05), { color: TINT.white });
  for (const place of [facing.front, facing.back]) {
    const z = (thickness / 2 - 0.045) * (place === facing.front ? 1 : -1);
    for (let i = 0; i < 12; i++) {
      if (i === 0) continue;
      const tick = new THREE.PlaneGeometry(i % 3 === 0 ? 0.09 : 0.05, i % 3 === 0 ? 0.24 : 0.15).translate(0, radius - 0.3, 0);
      kit.paint(kit.materials.decalRed, tick.rotateZ((-i / 12) * TAU), place(0, sunY, z));
    }
    kit.paint(kit.materials.decalRed, polygon([[-0.075, -0.2], [0.075, -0.2], [0.035, radius - 0.16], [-0.035, radius - 0.16]]), place(0, sunY, z));
    kit.paint(kit.materials.decalRed, new THREE.CircleGeometry(0.15, 20), place(0, sunY, z));
  }

  // Rays: long on the hours, short in between, the longest one at twelve.
  const rays = 13;
  for (let i = 0; i < rays; i++) {
    const angle = ((i + 0.5 - rays / 2) / rays) * 2.62;
    const long = i % 2 === 0;
    const length = i === (rays - 1) / 2 ? 2.15 : long ? 1.5 : 0.95;
    const inner = radius + 0.42;
    const [a, b] = [0.07, 0.07 + length * 0.055];
    const ray = polygon([[-a, inner], [a, inner], [b, inner + length], [-b, inner + length]]);
    const geometry = new THREE.ExtrudeGeometry(ray, { depth: 0.3, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
    kit.part(red, geometry.translate(0, 0, -0.15).rotateZ(-angle), at(0, sunY, 0), { ao: 0 });
    kit.rod(red, [Math.sin(angle) * radius, sunY + Math.cos(angle) * radius, 0], [Math.sin(angle) * inner, sunY + Math.cos(angle) * inner, 0], 0.035, { segments: 6 });
  }
};

export const structureBuilders: PieceBuilders = { wallPanel, mast, gantry, finishGate };
