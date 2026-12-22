import * as THREE from 'three';
import { TAU } from '../../util/math';
import { arcPoints, chevron, rectangle, stroke } from './props-geometry';
import { facing, PieceKit } from './props-kit';
import type { PieceBuilder, PieceBuilders } from './types';

/**
 * Paint on the roofs. Drawn in the XY plane with +Y pointing in the running direction, then laid
 * flat. White details are gaps in the paint: the white roof shows through.
 */

/** Paint floats a centimetre above the roof so that it never fights with it for depth. */
const LIFT = 0.012;

/** Three chevrons that get bolder towards the jump. */
const arrow: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { w, d } = kit;
  const rise = w * 0.4;
  const weights = [0.09, 0.125, 0.165].map((share) => share * d);
  const pitch = (d - rise - weights[0]) / 2;
  weights.forEach((weight, i) => {
    const mark = new THREE.ShapeGeometry(chevron(w, rise, weight)).translate(0, d / 2 - (2 - i) * pitch, 0);
    kit.paint(kit.materials.decalRed, mark, facing.up(0, LIFT, 0));
  });
};

/** Take-off edge: a broad strip right at the drop and a thin line in front of it. A tall one is a band on a wall. */
const edgeStrip: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { w, h, d } = kit;
  const red = kit.materials.decalRed;
  if (h > d) {
    kit.grounded = false;
    const plates = Math.round(w / 2.5);
    for (let i = 0; i < plates; i++) {
      const x = ((i + 0.5) / plates - 0.5) * w;
      kit.box(kit.materials.red, x, 0, 0, w / plates - 0.03, h, d, { bevel: 0.012 });
    }
    return;
  }
  kit.paint(red, rectangle(-w / 2, -d / 2 + 0.16, w / 2, d / 2), facing.up(0, LIFT, 0));
  kit.paint(red, rectangle(-w / 2, -d / 2, w / 2, -d / 2 + 0.07), facing.up(0, LIFT, 0));
};

/** Faded road paint: visible on the white roof, but quieter than anything red. */
const NUMERAL_GRAY = 0x9aa6b0;

type Line = [number, number][];

/** Digits as centre lines in a box 0.6 wide (x -0.3..0.3) and 1 high (y 0..1). */
const DIGITS: Record<string, Line[]> = {
  '1': [[[-0.2, 0.76], [0.06, 1], [0.06, 0]]],
  '2': [[...arcPoints(0, 0.72, 0.28, 0.28, 170, -38, 18), [-0.29, 0], [0.3, 0]]],
  '3': [[...arcPoints(-0.02, 0.76, 0.25, 0.24, 160, -90, 16)], [...arcPoints(-0.02, 0.26, 0.3, 0.26, 90, -160, 18)]],
  '4': [[[0.12, 0], [0.12, 1], [-0.3, 0.3], [0.3, 0.3]]],
  '5': [[[0.24, 1], [-0.2, 1], [-0.24, 0.56], ...arcPoints(-0.02, 0.32, 0.31, 0.32, 128, -150, 20)]],
  '6': [[[0.16, 1], ...arcPoints(0, 0.31, 0.3, 0.31, 158, 158 + 360, 30)]],
};

/** Giant thin section number with one pip per section underneath. */
const numeral: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { w, d } = kit;
  const text = piece.text ?? '';
  const size = d * 0.84;
  const weight = size * 0.075;
  const place = facing.up(0, LIFT, 0);
  for (const line of DIGITS[text] ?? []) {
    const points = line.map(([x, y]): [number, number] => [x * size, d / 2 - size + weight / 2 + y * (size - weight)]);
    kit.paint(kit.own.sign, stroke(points, weight), place, NUMERAL_GRAY);
  }
  const sections = context.level.checkpoints.length;
  const pitch = Math.min(w, size * 0.72) / sections;
  const pip = pitch * 0.66;
  for (let i = 0; i < sections; i++) {
    const x = (i - (sections - 1) / 2) * pitch;
    const y = -d / 2;
    const reached = i + 1 <= Number(text);
    kit.paint(kit.own.sign, rectangle(x - pip / 2, y, x + pip / 2, y + (reached ? pip * 0.5 : pip * 0.12)), place, NUMERAL_GRAY);
  }
};

/** Red landing field with a clock dial cut out of it; its hand points forward, to twelve. */
const finishPad: PieceBuilder = (piece, context) => {
  const kit = new PieceKit(piece, context);
  const { w, d } = kit;
  const red = kit.materials.decalRed;
  const place = facing.up(0, LIFT, 0);
  const border = 0.24;
  const dial = d / 2 - border - 0.2;

  const field = rectangle(-w / 2 + border, -d / 2 + border, w / 2 - border, d / 2 - border);
  field.holes.push(new THREE.Path().absarc(0, 0, dial, 0, TAU));
  kit.paint(red, field, place);

  const face = new THREE.Shape().absarc(0, 0, dial - 0.09, 0, TAU);
  /** Bar along the radius, `turn` clockwise from the running direction. */
  const slot = (turn: number, inner: number, outer: number, half: number): THREE.Path => {
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    return new THREE.Path(
      [[inner, -half], [outer, -half], [outer, half], [inner, half]].map(
        ([radius, side]) => new THREE.Vector2(sin * radius + cos * side, cos * radius - sin * side),
      ),
    );
  };
  for (let hour = 0; hour < 12; hour++) {
    const quarter = hour % 3 === 0;
    face.holes.push(slot((hour / 12) * TAU, dial - (quarter ? 0.62 : 0.45), dial - 0.2, quarter ? 0.07 : 0.04));
  }
  face.holes.push(slot(0, -0.28, dial - 0.8, 0.065));
  kit.paint(red, face, place);

  const [x, y] = [w / 2 - 0.045, d / 2 - 0.045];
  kit.paint(red, stroke([[-x, -y], [x, -y], [x, y], [-x, y]], 0.09, true), place);
};

export const markingBuilders: PieceBuilders = { arrow, edgeStrip, numeral, finishPad };
