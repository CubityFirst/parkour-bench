import * as THREE from 'three';
import type { GeometryBatcher } from '../GeometryBatcher.ts';
import type { MaterialKey } from '../Materials.ts';
import {
  DEEP_RED, FLOOR, MID_GREY, SHADED_METAL,
  bentPipe, bevelBlock, bevelBox, bolt, chevron, floorPaint, louvres, plate, rectangle, spread,
  standingShade, turned,
} from './shapes.ts';
import type { Point2 } from './shapes.ts';
import { railing } from './Edges.ts';

/** Red things that show the way. */

/**
 * Painted jump marker. The origin lies on the roof edge: the strip covers
 * z 0..0.35 and the chevrons follow behind it, pointing to -z.
 */
export function takeoffMark(b: GeometryBatcher, width: number): void {
  const half = width / 2;
  // Stencil gaps split the strip, so it reads as paint and not as a plank.
  const pieces = Math.max(1, Math.round(width / 1.6));
  const piece = width / pieces;
  for (let i = 0; i < pieces; i++) {
    const x = -half + piece * i;
    floorPaint(b, 'red', rectangle(x + (i > 0 ? 0.025 : 0), -0.35, x + piece - (i < pieces - 1 ? 0.025 : 0), 0));
  }
  // Drawn long, because the player sees them at a grazing angle.
  const size = Math.min(1.6, width * 0.45);
  let tip = -0.52;
  for (const scale of [1, 0.84, 0.68]) {
    floorPaint(b, 'red', chevron(0, tip, size * scale, size * scale * 0.72, 0.42 * scale));
    tip -= 0.78 * scale;
  }
}

/** Quiet counterpart for landings. The origin lies on the roof edge the player arrives at; paint covers z 0..-0.5. */
export function landingMark(b: GeometryBatcher, width: number): void {
  const half = width / 2;
  floorPaint(b, 'red', rectangle(-half, 0.05, half, 0.13));
  for (const side of [-1, 1]) floorPaint(b, 'red', rectangle(side * half, 0.13, side * (half - 0.08), 0.5));
}

/** Kicker ramp: rises from 0 at z = +d/2 to h at z = -d/2. */
export function redRamp(b: GeometryBatcher, w: number, h: number, d: number): void {
  const slope = Math.atan2(h, d);
  const length = Math.hypot(h, d);
  const sheet = 0.045;
  const half = w / 2;
  const heightAt = (z: number) => h * (0.5 - z / d);
  b.contact(0, 0, 0, w, d, { strength: 0.42, spread: 0.45 });

  // Deck in its own tilted frame: x across, y up the slope, z out of the deck.
  const tilt = new THREE.Matrix4().makeRotationX(-Math.PI / 2 + slope).setPosition(0, h / 2, 0);
  const deck: Point2[] = [[-half, -length / 2], [half, -length / 2], [half, length / 2], [-half, length / 2]];
  plate(b, 'red', deck, -sheet, sheet, { matrix: tilt, bevel: 0.01 });
  plate(b, 'red', deck, 0, sheet, { matrix: tilt.clone().multiply(new THREE.Matrix4().makeRotationY(Math.PI)), tint: DEEP_RED, sides: false });
  // Weld seams across the deck and a toe plate that meets the roof.
  for (const y of spread(length, 1.25).slice(1, -1)) {
    plate(b, 'red', rectangle(-half + 0.02, y - 0.009, half - 0.02, y + 0.009), 0, 0.004, { matrix: tilt, tint: DEEP_RED });
  }
  plate(b, 'red', rectangle(-half - 0.05, -d / 2 - 0.05, half + 0.05, -d / 2 + 0.2), 0, PAINT_STEP, { matrix: FLOOR });

  // Side trusses under the deck.
  const strut = 0.05;
  const x = half - strut / 2 - 0.02;
  const back = -d / 2 + strut / 2 + 0.01;
  const under = (z: number) => heightAt(z) - sheet / Math.cos(slope) - 0.004;
  const front = d / 2 - (sheet + strut + 0.09) * (d / h);
  const bays = Math.max(1, Math.round((front - back) / 0.75));
  for (const side of [-1, 1]) {
    const post = (z: number) => b.block('red', side * x, 0, z, strut, under(z + strut / 2), strut, { tint: DEEP_RED, ao: 0.35, skip: ['py', 'ny'] });
    bevelBlock(b, 'red', side * x, 0, (back + front) / 2, strut, strut, front - back + strut, { bevel: 0.006, tint: DEEP_RED });
    for (let i = 0; i <= bays; i++) {
      const z = back + ((front - back) * i) / bays;
      post(z);
      if (i === bays) continue;
      const next = back + ((front - back) * (i + 1)) / bays;
      b.rod('red', { x: side * x, y: strut, z: next }, { x: side * x, y: under(z) - 0.02, z }, 0.016, { segments: 6, caps: false, tint: DEEP_RED });
    }
  }
  bevelBox(b, 'red', 0, under(back) - 0.05, back, w - 0.06, 0.07, strut, { bevel: 0.006, tint: DEEP_RED });
  bevelBox(b, 'red', 0, strut / 2, back, w - 0.06, strut, strut, { bevel: 0.006, tint: DEEP_RED });
  for (const side of [-1, 1]) {
    b.rod('red', { x: side * (half - 0.08), y: strut, z: back }, { x: -side * (half - 0.08), y: under(back) - 0.08, z: back }, 0.016, { segments: 6, caps: false, tint: DEEP_RED });
  }
}

/** Raised height of the ramp's toe plate. */
const PAINT_STEP = 0.02;

/** Narrow bridge along local z. Deck surface at y = 0, beams below, red edge lines. */
export function gangway(b: GeometryBatcher, w: number, length: number, options: { rails?: boolean } = {}): void {
  const beam = 0.07;
  const inner = w - beam * 2;
  const beamHeight = 0.24;

  // Mesh infill just below a bar grid: the bars throw real relief at a grazing angle.
  b.box('metal', 0, -0.034, 0, inner, 0.012, length, { skip: ['px', 'nx', 'pz', 'nz'], tint: 0x9fa8b0 });
  const columns = Math.max(3, Math.round(inner / 0.17));
  const rows = Math.max(3, Math.round(length / 0.17));
  const bar = 0.032;
  for (let i = 1; i < columns; i++) {
    b.box('dark', -inner / 2 + (inner / columns) * i, -0.014, 0, bar, 0.028, length, { skip: ['ny', 'pz', 'nz'] });
  }
  for (let i = 0; i <= rows; i++) {
    b.box('dark', 0, -0.0145, -length / 2 + bar / 2 + ((length - bar) / rows) * i, inner, 0.028, bar, { skip: ['ny', 'px', 'nx'] });
  }

  for (const side of [-1, 1]) {
    const x = side * (w / 2 - beam / 2);
    bevelBox(b, 'red', x, -0.02, 0, beam, 0.05, length, { bevel: 0.01 });
    // I-beam: web and lower flange.
    b.box('metal', x, -beamHeight / 2 - 0.03, 0, 0.022, beamHeight - 0.02, length, { skip: ['py', 'ny'], ao: 0.3 });
    bevelBox(b, 'metal', x, -beamHeight - 0.03, 0, beam, 0.022, length, { bevel: 0.006, tint: SHADED_METAL });
    for (const z of spread(length - 0.2, 1.4)) {
      b.box('metal', x, -beamHeight / 2 - 0.035, z, beam - 0.01, beamHeight - 0.03, 0.014, { skip: ['py', 'ny'], tint: SHADED_METAL });
    }
  }
  for (const z of spread(length - 0.2, 1.4)) {
    b.box('metal', 0, -0.12, z, inner + 0.03, 0.09, 0.05, { skip: ['px', 'nx'], tint: SHADED_METAL });
  }
  if (options.rails) {
    for (const side of [-1, 1]) b.at(side * (w / 2 - 0.035), 0.004, 0, Math.PI / 2, () => railing(b, length, 1.05, { color: 'white', floorShade: false }));
  }
}

/**
 * Wall-run signage on the local xy plane facing +z, bottom at y = 0: leaning red
 * panels between two pipes. `direction` is the running direction along local x:
 * 1 when the wall is on the runner's left, -1 when it is on the right.
 */
export function wallPanelRun(b: GeometryBatcher, length: number, height: number, options: { direction?: 1 | -1 } = {}): void {
  const direction = options.direction ?? 1;
  const half = length / 2;
  const pipe = 0.022;
  const low = 0.085, high = height - 0.085;
  const lean = (high - low) * 0.32;
  const panels = Math.max(1, Math.round(length / 1.9));
  const gap = 0.09;
  const pitch = (length - lean) / panels;

  /** Drawn for running towards +x, mirrored for the other way. */
  const facing = (outline: Point2[]): Point2[] => outline.map(([x, y]): Point2 => [x * direction, y]);
  for (let i = 0; i < panels; i++) {
    const x0 = -half + pitch * i + (i > 0 ? gap / 2 : 0);
    const x1 = -half + pitch * (i + 1) - (i < panels - 1 ? gap / 2 : 0);
    // First and last panel are squared off, so the run has clean ends.
    const lowLeft = x0, lowRight = i === panels - 1 ? half : x1;
    const highLeft = i === 0 ? -half : x0 + lean, highRight = x1 + lean;
    plate(b, 'red', facing([[lowLeft, low], [lowRight, low], [highRight, high], [highLeft, high]]), 0, 0.034, { bevel: 0.008 });

    const cy = (low + high) / 2;
    const cx = (x0 + x1 + lean) / 2;
    const size = Math.min(0.9, (high - low) * 0.42);
    for (const [offset, scale] of [[-0.3, 0.7], [-0.02, 0.85], [0.3, 1]]) {
      const arrow = turned(chevron(0, size * 0.2, size * scale, size * scale * 0.42, size * 0.085), -Math.PI / 2, cx + offset * size * 1.3, cy);
      plate(b, 'white', facing(arrow), 0.034, 0.007);
    }
  }
  for (const y of [pipe, height - pipe]) {
    b.rod('red', { x: -half, y, z: 0.03 }, { x: half, y, z: 0.03 }, pipe, { segments: 8, tint: DEEP_RED });
    for (const x of spread(length - 0.3, 1.9)) b.box('dark', x, y, 0.024, 0.05, pipe * 2.5, 0.052, { skip: ['nz'] });
  }
}

/** Red grab rail wrapped over a climbable edge: top at y = 0, front face towards +z. */
export function ledgeTrim(b: GeometryBatcher, length: number): void {
  const pieces = Math.max(1, Math.round(length / 2));
  const piece = length / pieces;
  for (let i = 0; i < pieces; i++) {
    const x = -length / 2 + piece * (i + 0.5);
    const width = piece - (pieces > 1 ? 0.016 : 0);
    bevelBox(b, 'red', x, -0.128, 0.014, width, 0.236, 0.03, { bevel: 0.007, ao: 0.12, skip: ['nz'] });
    // Rounded nose and a flange that lies on the roof.
    bevelBox(b, 'red', x, -0.024, 0.02, width, 0.068, 0.062, { bevel: 0.02 });
    bevelBox(b, 'red', x, 0.002, -0.1, width, 0.018, 0.2, { bevel: 0.006, skip: ['ny'] });
    b.box('red', x, -0.066, 0.031, width - 0.01, 0.018, 0.004, { skip: ['nz', 'px', 'nx'], tint: 0x6a5c5c });
    for (const side of [-1, 1]) {
      const bx = x + side * (width / 2 - 0.12);
      b.rod('red', { x: bx, y: -0.16, z: 0.028 }, { x: bx, y: -0.16, z: 0.04 }, 0.017, { segments: 6, tint: DEEP_RED });
    }
  }
}

/** Lattice of tubes on a square plan, from `bottom` to `top`. */
function lattice(b: GeometryBatcher, half: number, bottom: number, top: number, leg: number, tube: number): void {
  const levels = Math.max(1, Math.round((top - bottom) / 1.55));
  const step = (top - bottom) / levels;
  const corners: Point2[] = [[-half, half], [half, half], [half, -half], [-half, -half]];
  for (const [x, z] of corners) {
    b.rod('red', { x, y: bottom, z }, { x, y: top, z }, leg, { segments: 10, caps: false });
    for (let i = 1; i < levels; i++) {
      const y = bottom + step * i;
      b.rod('red', { x, y: y - 0.05, z }, { x, y: y + 0.05, z }, leg * 1.22, { segments: 10, tint: DEEP_RED });
    }
  }
  for (let level = 0; level <= levels; level++) {
    const y = bottom + step * level + (level === 0 ? 0.12 : level === levels ? -tube : 0);
    corners.forEach(([x, z], i) => {
      const [nx, nz] = corners[(i + 1) % 4];
      b.rod('red', { x, y, z }, { x: nx, y, z: nz }, tube, { segments: 8, caps: false });
      if (level === levels) return;
      // One diagonal per bay, alternating, on two opposite faces only: open and easy to read.
      if (i % 2 === 1) return;
      const up = y + step - tube * 2;
      const [from, to] = level % 2 === 0 ? [[x, z], [nx, nz]] : [[nx, nz], [x, z]];
      b.rod('red', { x: from[0], y: y + tube, z: from[1] }, { x: to[0], y: up, z: to[1] }, tube * 0.55, { segments: 6, caps: false, tint: DEEP_RED });
    });
  }
}

/** Two stacked plates with anchor bolts. */
function basePlate(b: GeometryBatcher, size: number): number {
  bevelBlock(b, 'red', 0, 0, 0, size, 0.07, size, { bevel: 0.012, ao: 0.25, skip: ['ny'] });
  bevelBlock(b, 'red', 0, 0.07, 0, size * 0.8, 0.045, size * 0.8, { bevel: 0.01, tint: DEEP_RED, skip: ['ny'] });
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    bolt(b, 'red', x * size * 0.445, 0.07, z * size * 0.445, 0.035, DEEP_RED);
    b.rod('metal', { x: x * size * 0.445, y: 0.1, z: z * size * 0.445 }, { x: x * size * 0.445, y: 0.135, z: z * size * 0.445 }, 0.015, { segments: 6 });
  }
  return 0.115;
}

/** Electrical cabinet facing +z, centred on x = 0, bottom at y = 0, back at z = 0. */
function cabinet(b: GeometryBatcher, w: number, h: number, d: number): void {
  bevelBox(b, 'red', 0, h / 2, d / 2, w, h, d, { bevel: 0.012, ao: 0.12 });
  bevelBox(b, 'red', 0, h / 2, d + 0.004, w - 0.06, h - 0.06, 0.02, { bevel: 0.008, ao: 0.08, skip: ['nz'] });
  for (const side of [-1, 1]) {
    louvres(b, 'red', side * w * 0.14 + w * 0.05, h * 0.53, d + 0.014, w * 0.2, h * 0.6, { pitch: 0.042, depth: 0.012, maxBlades: 14 });
  }
  b.rod('dark', { x: -w * 0.37, y: h * 0.42, z: d + 0.01 }, { x: -w * 0.37, y: h * 0.42, z: d + 0.034 }, 0.02, { segments: 8 });
  for (const y of [0.2, 0.8]) b.rod('red', { x: w / 2 - 0.02, y: h * y - 0.05, z: d + 0.01 }, { x: w / 2 - 0.02, y: h * y + 0.05, z: d + 0.01 }, 0.012, { segments: 6, tint: DEEP_RED });
  plate(b, 'white', rectangle(-w * 0.42, h * 0.83, -w * 0.2, h * 0.9), d + 0.014, 0.004);
}

/** Clamp and sheave holding the end of a cable that leaves towards -z. Origin at the cable end. */
function cableHead(b: GeometryBatcher): void {
  for (const side of [-1, 1]) bevelBox(b, 'red', side * 0.055, -0.03, 0, 0.022, 0.24, 0.34, { bevel: 0.01, tint: DEEP_RED });
  b.rod('metal', { x: -0.04, y: -0.045, z: 0 }, { x: 0.04, y: -0.045, z: 0 }, 0.085, { segments: 14, tint: MID_GREY });
  b.rod('dark', { x: -0.085, y: -0.045, z: 0 }, { x: 0.085, y: -0.045, z: 0 }, 0.026, { segments: 8 });
}

/**
 * Lattice tower at the start of a zipline, 1.6 m square at the base. The cable
 * end sits at (0, height, 0); the cabinet faces the arriving player (+z).
 */
export function zipTower(b: GeometryBatcher, height: number): void {
  const half = 0.42;
  standingShade(b, 0, 0, 1.58, 1.58, 0.5, 0.6);
  const bottom = basePlate(b, 1.6);
  const top = height - 0.24;
  lattice(b, half, bottom, top, 0.062, 0.042);
  bevelBlock(b, 'red', 0, top, 0, half * 2 + 0.2, 0.05, half * 2 + 0.2, { bevel: 0.012 });
  bevelBlock(b, 'red', 0, top + 0.05, 0, 0.16, 0.05, half * 2 + 0.06, { bevel: 0.01, tint: DEEP_RED });
  b.at(0, height, 0, 0, () => cableHead(b));

  b.at(-0.06, 1.0, half + 0.03, 0, () => cabinet(b, 0.72, 0.86, 0.24));
  const x = -half - 0.03, z = half + 0.1;
  bentPipe(b, 'dark', [{ x: -0.3, y: 1.84, z }, { x: -0.3, y: 2.02, z }, { x, y: 2.1, z: half + 0.06 }, { x, y: top - 0.1, z: half + 0.06 }], 0.02, { segments: 6, bend: 0.08, caps: false });
  bentPipe(b, 'dark', [{ x: -0.2, y: 1.02, z }, { x: -0.2, y: 0.7, z }, { x: -0.2, y: 0.09, z: half - 0.12 }], 0.024, { segments: 6, bend: 0.12, caps: false });
}

/** Receiving post of a zipline: braced mast, cable end at (0, height, 0), the cable arrives from +z. */
export function zipPost(b: GeometryBatcher, height: number): void {
  standingShade(b, 0, 0, 0.88, 0.88, 0.48, 0.5);
  const bottom = basePlate(b, 0.9);
  bevelBlock(b, 'red', 0, bottom, 0, 0.15, height - bottom - 0.14, 0.15, { bevel: 0.022, ao: 0.15, skip: ['ny'] });
  for (const y of [bottom + 0.02, height * 0.62]) bevelBlock(b, 'red', 0, y, 0, 0.2, 0.06, 0.2, { bevel: 0.012, tint: DEEP_RED });
  // Raking struts take the pull of the cable.
  for (const side of [-1, 1]) {
    b.rod('red', { x: side * 0.3, y: bottom, z: 0.28 }, { x: 0, y: height * 0.62, z: 0.02 }, 0.03, { segments: 8, tint: DEEP_RED });
    b.rod('red', { x: side * 0.3, y: bottom, z: -0.28 }, { x: 0, y: height * 0.62, z: -0.02 }, 0.03, { segments: 8, tint: DEEP_RED });
  }
  // White bands at the height where the hands let go.
  for (const y of [height - 0.62, height - 0.42]) b.block('white', 0, y, 0, 0.156, 0.09, 0.156, { skip: ['py', 'ny'] });
  b.at(0, height, 0, 0, () => cableHead(b));
}

/** Straight steel cable between two points. */
export function cable(
  b: GeometryBatcher, from: THREE.Vector3Like, to: THREE.Vector3Like, radius: number, material: MaterialKey = 'red',
): void {
  b.rod(material, from, to, radius, { segments: 8 });
}

/** Leg width of `finishGate`; the clear opening is `w - 2 * FINISH_LEG`. */
export const FINISH_LEG = 0.62;

/** Portal around the opening |x| < innerHalf, y < innerTop with chamfered shoulders. */
function portalOutline(outerHalf: number, outerTop: number, outerCut: number, innerHalf: number, innerTop: number, innerCut: number): Point2[] {
  return [
    [-outerHalf, 0], [-innerHalf, 0], [-innerHalf, innerTop - innerCut], [-innerHalf + innerCut, innerTop],
    [innerHalf - innerCut, innerTop], [innerHalf, innerTop - innerCut], [innerHalf, 0], [outerHalf, 0],
    [outerHalf, outerTop - outerCut], [outerHalf - outerCut, outerTop], [-outerHalf + outerCut, outerTop], [-outerHalf, outerTop - outerCut],
  ];
}

/** Finish portal across local x with a chequered header. Outer size w x h, run through it along z. */
export function finishGate(b: GeometryBatcher, w: number, h: number): void {
  const depth = 0.8;
  const beam = Math.min(1.05, h * 0.24);
  const half = w / 2;
  const innerHalf = half - FINISH_LEG, innerTop = h - beam;
  const cut = 0.62;
  const red = portalOutline(half, h, cut + 0.12, innerHalf, innerTop, cut);
  const liner = portalOutline(innerHalf + 0.01, innerTop + 0.01, cut, innerHalf - 0.07, innerTop - 0.07, cut - 0.03);

  for (const yaw of [0, Math.PI]) {
    b.at(0, 0, 0, yaw, () => {
      plate(b, 'red', red, 0, depth / 2, { bevel: 0.03 });
      plate(b, 'white', liner, 0, depth / 2 + 0.05, { bevel: 0.012 });
      // Chequer on the header, two rows, trimmed to whole squares between the shoulders.
      const span = innerHalf * 2 - cut * 1.1;
      const square = beam * 0.26;
      const columns = Math.floor(span / square / 2) * 2 + 1;
      const y0 = innerTop + beam / 2 - square;
      for (let row = 0; row < 2; row++) {
        for (let i = row; i < columns; i += 2) {
          const x = (i - columns / 2) * square;
          plate(b, 'white', rectangle(x, y0 + row * square, x + square, y0 + (row + 1) * square), depth / 2, 0.012);
        }
      }
      // Rising bars on the legs lead the eye up to the header.
      for (const side of [-1, 1]) {
        const x = side * (half - FINISH_LEG / 2);
        const bars = Math.max(3, Math.round((innerTop - 1.1) / 0.42));
        for (let i = 0; i < bars; i++) {
          const y = 0.62 + i * 0.36;
          const slant = side * 0.12;
          const thick = 0.17 * (1 - i / (bars + 1));
          plate(b, 'white', [[x - 0.17, y - slant], [x + 0.17, y + slant], [x + 0.17, y + slant + thick], [x - 0.17, y - slant + thick]], depth / 2, 0.012);
        }
      }
    });
  }
  for (const side of [-1, 1]) {
    const x = side * (half - FINISH_LEG / 2);
    b.contact(x, 0, 0, FINISH_LEG + 0.1, depth, { strength: 0.5, spread: 0.6 });
    bevelBlock(b, 'dark', x, 0, 0, FINISH_LEG + 0.1, 0.2, depth + 0.1, { bevel: 0.02, skip: ['ny'] });
  }
}

/** Painted finish field, w across and d deep: chequered start line, red field, white inset line. */
export function finishPad(b: GeometryBatcher, w: number, d: number): void {
  const half = w / 2;
  const square = w / Math.max(4, Math.round(w / 0.5));
  const columns = Math.round(w / square);
  const rows = 3;
  const lineEnd = -d / 2 + square * rows;
  floorPaint(b, 'red', rectangle(-half, -d / 2, half, d / 2));
  for (let row = 0; row < rows; row++) {
    for (let i = row % 2; i < columns; i += 2) {
      const x = -half + i * square, y = -d / 2 + row * square;
      floorPaint(b, 'white', rectangle(x, y, x + square, y + square), { lift: 0.008 });
    }
  }
  const margin = 0.28, line = 0.07;
  const low = lineEnd + margin, high = d / 2 - margin, edge = half - margin;
  if (high - low < 1) return;
  for (const [x0, y0, x1, y1] of [
    [-edge, low, edge, low + line], [-edge, high - line, edge, high],
    [-edge, low + line, -edge + line, high - line], [edge - line, low + line, edge, high - line],
  ]) floorPaint(b, 'white', rectangle(x0, y0, x1, y1), { lift: 0.008 });
}

/** Checkpoint line across the path between two slim posts at x = ±w/2. */
export function checkpointPad(b: GeometryBatcher, w: number): void {
  const half = w / 2;
  const height = 1.1;
  floorPaint(b, 'red', rectangle(-half + 0.12, -0.05, half - 0.12, 0.05));
  for (const y of [-0.17, 0.13]) {
    for (const side of [-1, 1]) floorPaint(b, 'red', rectangle(side * (half - 0.12), y, side * (half - 0.62), y + 0.04));
  }
  for (const side of [-1, 1]) {
    const x = side * half;
    b.contact(x, 0, 0, 0.14, 0.2, { strength: 0.42, spread: 0.3 });
    bevelBlock(b, 'dark', x, 0, 0, 0.18, 0.03, 0.24, { bevel: 0.008, skip: ['ny'] });
    bevelBlock(b, 'white', x, 0.03, 0, 0.09, height - 0.03, 0.15, { bevel: 0.014, ao: 0.15, skip: ['ny'] });
    bevelBox(b, 'red', x, height - 0.17, 0, 0.1, 0.2, 0.16, { bevel: 0.014 });
    b.box('red', x, height * 0.5 - 0.06, 0, 0.096, 0.03, 0.156, { skip: ['py', 'ny'] });
  }
}
