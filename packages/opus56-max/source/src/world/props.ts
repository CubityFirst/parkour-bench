import { Finish, GeometryBuilder, type Paint } from './GeometryBuilder.ts';
import { Color, paint } from './palette.ts';

/**
 * Rooftop equipment that repeats all over the city. Each kind is modelled
 * once, standing on the origin, and drawn with instancing.
 */
export const PROP_KINDS = [
  'fanUnit',
  'acBox',
  'mushroom',
  'tank',
  'hut',
  'mast',
  'dish',
  'skylight',
  'cabinet',
  'gooseneck',
  'ductRun',
] as const;
export type PropKind = (typeof PROP_KINDS)[number];

/** Footprint and height, used for colliders and contact shadows. */
export const PROP_SIZE: Record<PropKind, { width: number; depth: number; height: number }> = {
  fanUnit: { width: 2.7, depth: 1.4, height: 1.42 },
  acBox: { width: 1.2, depth: 0.7, height: 1.15 },
  mushroom: { width: 0.62, depth: 0.62, height: 0.95 },
  tank: { width: 3, depth: 3, height: 4.5 },
  hut: { width: 3.6, depth: 3, height: 2.85 },
  mast: { width: 0.5, depth: 0.5, height: 8.5 },
  dish: { width: 0.7, depth: 0.7, height: 1.9 },
  skylight: { width: 3.4, depth: 2.2, height: 0.62 },
  cabinet: { width: 1, depth: 0.55, height: 1.55 },
  gooseneck: { width: 1.5, depth: 0.4, height: 1.05 },
  ductRun: { width: 6.2, depth: 0.95, height: 1.15 },
};

const casing: Paint = { color: Color.white, gloss: 0.3 };
const louvre: Paint = { color: 0xb4bfc7, finish: Finish.louvre };
const darkGlass: Paint = { ...paint.glass };

type Builder = (b: GeometryBuilder) => void;

const fan = (b: GeometryBuilder, x: number, y: number, z: number, radius: number): void => {
  b.cylinder([x, y, z], [x, y + 0.16, z], radius, casing, { segments: 18, caps: false });
  b.cylinder([x, y + 0.02, z], [x, y + 0.05, z], radius - 0.02, paint.rubber, { segments: 18 });
  b.cylinder([x, y + 0.05, z], [x, y + 0.15, z], 0.11, paint.dark, { segments: 10 });
  for (let i = 0; i < 5; i++) {
    b.at(x, y + 0.09, z, (i / 5) * Math.PI * 2, () => {
      b.quad(
        [0.08, 0.03, -0.09],
        [radius - 0.07, 0.03, -0.14],
        [radius - 0.07, -0.03, 0.14],
        [0.08, -0.03, 0.09],
        [0, 1, 0.2],
        { color: 0x7d8993 },
      );
    });
  }
  // Guard rings over the blades.
  for (const share of [0.35, 0.68, 0.99]) {
    b.lathe(x, y, z, [
      [radius * share, 0.165],
      [radius * share + 0.018, 0.175],
      [radius * share + 0.03, 0.165],
    ], paint.dark, 18, -1000);
  }
};

const BUILDERS: Record<PropKind, Builder> = {
  fanUnit(b) {
    for (const x of [-1.05, 1.05]) b.box(x - 0.09, 0, -0.62, x + 0.09, 0.14, 0.62, paint.dark);
    b.box(-1.35, 0.14, -0.7, 1.35, 1.26, 0.7, casing, { bevel: 0.035, base: 0 });
    b.box(-1.22, 0.3, 0.68, -0.08, 1.12, 0.715, louvre);
    b.box(0.08, 0.3, 0.68, 1.22, 1.12, 0.715, louvre);
    b.box(-1.22, 0.3, -0.715, -0.08, 1.12, -0.68, louvre);
    b.box(0.08, 0.3, -0.715, 1.22, 1.12, -0.68, louvre);
    fan(b, -0.66, 1.26, 0, 0.55);
    fan(b, 0.66, 1.26, 0, 0.55);
  },
  acBox(b) {
    for (const x of [-0.42, 0.42]) b.box(x - 0.05, 0, -0.32, x + 0.05, 0.12, 0.32, paint.dark);
    b.box(-0.6, 0.12, -0.34, 0.6, 1.15, 0.34, casing, { bevel: 0.03, base: 0 });
    b.cylinder([-0.14, 0.62, 0.33], [-0.14, 0.62, 0.36], 0.4, paint.dark, { segments: 20 });
    b.cylinder([-0.14, 0.62, 0.35], [-0.14, 0.62, 0.385], 0.1, casing, { segments: 12 });
    b.box(0.33, 0.24, 0.33, 0.54, 1.02, 0.36, louvre);
    b.box(-0.62, 0.3, -0.26, -0.59, 1.0, 0.26, louvre);
  },
  mushroom(b) {
    b.cylinder([0, 0, 0], [0, 0.08, 0], 0.31, paint.steel, { segments: 14, base: 0 });
    b.cylinder([0, 0.08, 0], [0, 0.66, 0], 0.2, paint.steel, { segments: 14, caps: false, base: 0 });
    b.lathe(0, 0, 0, [
      [0.16, 0.62],
      [0.44, 0.64],
      [0.45, 0.72],
      [0.3, 0.88],
      [0, 0.94],
    ], casing, 16);
  },
  tank(b) {
    for (const x of [-1.05, 1.05]) {
      for (const z of [-1.05, 1.05]) {
        b.box(x - 0.09, 0, z - 0.09, x + 0.09, 1.2, z + 0.09, paint.steel, { base: 0 });
      }
      b.cylinder([x, 0.15, -1.05], [x, 1.1, 1.05], 0.035, paint.steel, { segments: 6 });
      b.cylinder([-1.05, 0.15, x], [1.05, 1.1, x], 0.035, paint.steel, { segments: 6 });
    }
    b.box(-1.35, 1.2, -1.35, 1.35, 1.34, 1.35, paint.steel, { bevel: 0.02, base: -10 });
    b.cylinder([0, 1.34, 0], [0, 3.7, 0], 1.38, casing, { segments: 26, caps: false, base: -10 });
    for (const y of [1.6, 2.45, 3.3]) {
      b.lathe(0, 0, 0, [
        [1.38, y],
        [1.42, y + 0.02],
        [1.42, y + 0.09],
        [1.38, y + 0.11],
      ], paint.steel, 26, -10);
    }
    b.lathe(0, 0, 0, [
      [1.36, 3.7],
      [1.52, 3.68],
      [1.5, 3.78],
      [0.12, 4.38],
      [0.1, 4.5],
      [0, 4.5],
    ], paint.steel, 26, -10);
    b.pipe([[1.1, 1.3, 0.9], [1.1, 0.3, 0.9], [1.1, 0.12, 1.6]], 0.06, paint.steel, { segments: 8 });
  },
  hut(b) {
    b.box(-1.7, 0, -1.4, 1.7, 2.6, 1.4, paint.wall, { bevel: 0.03 });
    b.box(-1.86, 2.6, -1.56, 1.86, 2.78, 1.56, paint.trim, { bevel: 0.03, base: -10 });
    b.box(-0.62, 0.06, 1.38, 0.62, 2.18, 1.42, { color: 0x8d99a3 });
    b.box(-0.54, 0.1, 1.41, 0.54, 2.1, 1.46, { color: 0xb8c3ca, gloss: 0.3 }, { bevel: 0.01 });
    b.box(0.34, 0.98, 1.45, 0.44, 1.12, 1.52, paint.dark);
    b.box(-1.74, 1.3, -0.8, -1.69, 2.2, 0.8, louvre);
    b.box(-0.2, 2.3, 1.39, 0.2, 2.42, 1.52, paint.dark);
  },
  mast(b) {
    b.box(-0.25, 0, -0.25, 0.25, 0.1, 0.25, paint.steel);
    b.cylinder([0, 0.1, 0], [0, 5.2, 0], 0.055, paint.steel, { segments: 8 });
    b.cylinder([0, 5.2, 0], [0, 8.5, 0], 0.03, paint.steel, { segments: 6, endRadius: 0.015 });
    for (const [y, reach] of [
      [4.6, 0.7],
      [5.4, 0.5],
      [6.1, 0.34],
    ] as const) {
      b.cylinder([-reach, y, 0], [reach, y, 0], 0.018, paint.steel, { segments: 5 });
      for (const x of [-reach, reach]) b.box(x - 0.05, y - 0.3, -0.05, x + 0.05, y + 0.3, 0.05, casing);
    }
    b.box(-0.18, 1.2, 0.05, 0.18, 1.7, 0.25, casing, { bevel: 0.015 });
  },
  dish(b) {
    b.box(-0.35, 0, -0.35, 0.35, 0.08, 0.35, paint.steel);
    b.cylinder([0, 0.08, 0], [0, 1.1, 0], 0.05, paint.steel, { segments: 8 });
    // A shallow bowl aimed up and forwards: radius and depth of each ring.
    const rings = [
      [0.02, 0],
      [0.32, 0.045],
      [0.56, 0.15],
      [0.72, 0.28],
    ] as const;
    for (let i = 0; i < rings.length - 1; i++) {
      const [innerRadius, innerDepth] = rings[i] as readonly [number, number];
      const [outerRadius, outerDepth] = rings[i + 1] as readonly [number, number];
      b.cylinder(
        [0, 1.15 + innerDepth * 0.62, 0.05 + innerDepth * 0.78],
        [0, 1.15 + outerDepth * 0.62, 0.05 + outerDepth * 0.78],
        innerRadius,
        casing,
        { endRadius: outerRadius, segments: 18, caps: false },
      );
    }
    b.cylinder([0, 1.15, 0.05], [0, 1.62, 0.64], 0.015, paint.steel, { segments: 5 });
    b.box(-0.05, 1.57, 0.58, 0.05, 1.67, 0.68, paint.dark);
  },
  skylight(b) {
    b.box(-1.7, 0, -1.1, 1.7, 0.36, 1.1, paint.trim, { bevel: 0.02 });
    b.ramp(-1.6, -1, 1.6, 1, 0.36, 0.38, 0.62, darkGlass, paint.trim);
  },
  cabinet(b) {
    b.box(-0.5, 0, -0.27, 0.5, 0.1, 0.27, paint.dark);
    b.box(-0.48, 0.1, -0.25, 0.48, 1.55, 0.25, casing, { bevel: 0.02, base: 0 });
    b.box(-0.4, 0.95, 0.24, -0.04, 1.42, 0.265, louvre);
    b.box(0.04, 0.95, 0.24, 0.4, 1.42, 0.265, louvre);
    b.box(-0.03, 0.55, 0.25, 0.03, 0.75, 0.29, paint.dark);
  },
  gooseneck(b) {
    for (const [x, height] of [
      [-0.55, 0.7],
      [0, 0.95],
      [0.55, 0.62],
    ] as const) {
      b.cylinder([x, 0, 0], [x, 0.05, 0], 0.17, paint.steel, { segments: 12 });
      b.pipe([[x, 0, -0.1], [x, height, -0.1], [x, height, 0.22], [x, height - 0.3, 0.22]], 0.085, paint.steel, {
        segments: 10,
        bend: 0.16,
        base: 0,
      });
    }
  },
  ductRun(b) {
    for (const x of [-2.4, 0, 2.4]) {
      b.box(x - 0.04, 0, -0.34, x + 0.04, 0.34, -0.26, paint.dark);
      b.box(x - 0.04, 0, 0.26, x + 0.04, 0.34, 0.34, paint.dark);
    }
    b.box(-3, 0.34, -0.42, 3, 1.05, 0.42, paint.duct, { bevel: 0.03, base: 0 });
    for (const x of [-2, -0.5, 1, 2.5]) {
      b.box(x - 0.03, 0.3, -0.46, x + 0.03, 1.09, 0.46, paint.steel, { base: 0 });
    }
    b.box(-3.1, 0, -0.45, -2.45, 1.12, 0.45, paint.duct, { bevel: 0.03 });
  },
};

export function buildProp(kind: PropKind): GeometryBuilder {
  const builder = new GeometryBuilder();
  BUILDERS[kind](builder);
  return builder;
}
