import type { Finish } from './Kit';
import { COLOR, FINISH } from './palette';
import type { Range, Section } from './Section';

/**
 * Rooftop furniture. Each function adds one recognisable object to a section,
 * with collision that matches what it looks like.
 */

const LEG = 0.14;
/** Collision for things that only stand in the way. */
const INERT = { wallRun: false, mantle: false, vault: false } as const;

/** Air-conditioning condenser: a louvred box with a fan on top. */
export function acUnit(s: Section, r: number, f: number, y: number): void {
  const w = 1.7;
  const d = 1.2;
  const h = 1.15;
  s.block({
    r: [r - w / 2, r + w / 2], f: [f - d / 2, f + d / 2], y: [y + LEG, y + h],
    finish: { side: FINISH.louver, front: FINISH.plaster, back: FINISH.plaster, top: FINISH.metal, bevel: 0.04 },
    solid: false,
  });
  for (const side of [-1, 1]) {
    s.block({
      r: [r + side * w * 0.36 - 0.08, r + side * w * 0.36 + 0.08], f: [f - d / 2 + 0.05, f + d / 2 - 0.05], y: [y, y + LEG],
      finish: { side: FINISH.darkMetal }, solid: false,
    });
  }
  s.cylinder(r, f, 0.48, [y + h, y + h + 0.09], FINISH.darkMetal, { sides: 16, cap: FINISH.fan, solid: false });
  s.collider([r - w / 2, r + w / 2], [f - d / 2, f + d / 2], [y, y + h + 0.06], { surface: 'metal' });
}

/** A row of condensers, one behind the other. */
export function acBank(s: Section, r: number, f: number, y: number, count: number): void {
  for (let i = 0; i < count; i++) acUnit(s, r, f + (i - (count - 1) / 2) * 1.65, y);
}

/** Mushroom-shaped extractor vent. */
export function roofVent(s: Section, r: number, f: number, y: number, height = 0.8, radius = 0.24): void {
  s.cylinder(r, f, radius, [y, y + height], FINISH.metal, { sides: 10, solid: false });
  s.cylinder(r, f, radius * 1.7, [y + height, y + height + 0.1], FINISH.metal, { sides: 12, solid: false });
  s.cylinder(r, f, radius * 1.7, [y + height + 0.1, y + height + 0.26], FINISH.metal, { sides: 12, topRadius: 0.05, solid: false });
  s.collider([r - radius, r + radius], [f - radius, f + radius], [y, y + height + 0.2], { surface: 'metal', wallRun: false });
}

/** Glazed roof light, low enough to run straight across. */
export function skylight(s: Section, r: Range, f: Range, y: number, height = 0.3): void {
  s.block({
    r, f, y: [y, y + height],
    finish: { side: FINISH.metal, top: FINISH.skylight, bevel: 0.05 },
    solid: { surface: 'glass', vault: false },
  });
}

/** Stair housing with a door. `door` picks which side it faces. */
export function stairhead(
  s: Section, r: Range, f: Range, y: number, height: number, options: { door?: 'front' | 'back'; red?: boolean } = {},
): void {
  s.block({ r, f, y: [y, y + height], finish: { side: FINISH.wall, top: FINISH.plaster } });
  s.block({
    r: [r[0] - 0.18, r[1] + 0.18], f: [f[0] - 0.18, f[1] + 0.18], y: [y + height, y + height + 0.2],
    finish: { side: FINISH.plaster, top: FINISH.coping, bottom: true, bevel: 0.03 }, solid: { wallRun: false },
  });
  const front = (options.door ?? 'front') === 'front';
  const face = front ? f[1] : f[0];
  const out = front ? 1 : -1;
  const mid = (r[0] + r[1]) / 2;
  const span = (a: number, b: number): Range => [face + Math.min(a * out, b * out), face + Math.max(a * out, b * out)];
  const paint = options.red === false ? FINISH.darkMetal : FINISH.red;
  s.block({ r: [mid - 0.72, mid + 0.72], f: span(0, 0.06), y: [y, y + 2.32], finish: { side: FINISH.metal }, solid: false });
  s.block({ r: [mid - 0.58, mid + 0.58], f: span(0.06, 0.1), y: [y + 0.06, y + 2.2], finish: { side: paint, bevel: 0.01 }, solid: false });
  s.block({ r: [mid + 0.36, mid + 0.44], f: span(0.1, 0.17), y: [y + 1.0, y + 1.16], finish: { side: FINISH.ink }, solid: false });
  s.block({ r: [mid - 0.3, mid + 0.3], f: span(0.1, 0.12), y: [y + 1.5, y + 1.95], finish: { side: FINISH.ink }, solid: false });
  s.block({ r: [mid - 0.9, mid + 0.9], f: span(0, 0.9), y: [y + 2.5, y + 2.58], finish: { side: paint, bottom: true }, solid: false });
}

/** Pipes on cradles running across the roof at jumping height. */
export function pipeRun(s: Section, r: Range, f: number, y: number, finish: Finish = FINISH.red, height = 0.6): void {
  const radius = height * 0.24;
  const upper = y + height - radius;
  const lower = y + radius + 0.02;
  s.beam([r[0], upper, f], [r[1], upper, f], radius, finish, 12);
  s.beam([r[0], lower, f - radius * 1.1], [r[1], lower, f - radius * 1.1], radius * 0.85, FINISH.metal, 10);
  s.beam([r[0], lower, f + radius * 1.1], [r[1], lower, f + radius * 1.1], radius * 0.85, FINISH.metal, 10);
  const cradles = Math.max(2, Math.round((r[1] - r[0]) / 3.2));
  for (let i = 0; i <= cradles; i++) {
    const at = r[0] + ((r[1] - r[0]) * i) / cradles;
    s.block({
      r: [at - 0.07, at + 0.07], f: [f - radius * 2.2, f + radius * 2.2], y: [y, y + height - radius * 0.6],
      finish: { side: FINISH.darkMetal }, solid: false,
    });
  }
  s.collider(r, [f - radius * 1.6, f + radius * 1.6], [y, y + height], { surface: 'metal' });
}

/** Large sheet-metal duct on legs. The gap underneath is what the runner slides through. */
export function overheadDuct(
  s: Section, r: Range, f: Range, y: number, clearance: number, height: number,
  options: { red?: boolean } = {},
): void {
  const y0 = y + clearance;
  const body = options.red ? FINISH.red : FINISH.ribbed;
  const trim = options.red ? { color: COLOR.deepRed } : FINISH.metal;
  s.block({
    r, f, y: [y0, y0 + height],
    finish: { side: body, top: options.red ? FINISH.red : FINISH.metal, bottom: trim, bevel: 0.05 },
    solid: { surface: 'metal' },
  });
  // Flanges break up the length and cap the ends, and a red lower lip marks the edge to duck under.
  const span = r[1] - r[0];
  const joints = Math.max(2, Math.round(span / 2.4));
  for (let i = 0; i <= joints; i++) {
    const at = r[0] + (span * i) / joints;
    s.block({
      r: [at - 0.05, at + 0.05], f: [f[0] - 0.06, f[1] + 0.06], y: [y0 - 0.02, y0 + height + 0.06],
      finish: { side: trim, bottom: true }, solid: false,
    });
  }
  s.block({
    r, f: [f[0] - 0.09, f[0]], y: [y0, y0 + 0.34],
    finish: { side: options.red ? FINISH.plaster : FINISH.red, bottom: true }, solid: false,
  });
  const legs = Math.max(1, Math.round(span / 6));
  for (let i = 0; i <= legs; i++) {
    const at = r[0] + 0.2 + ((span - 0.4) * i) / legs;
    if (legs > 1 && i > 0 && i < legs) continue; // Keep the middle clear to slide through.
    for (const edge of [f[0] + 0.15, f[1] - 0.15]) {
      s.block({ r: [at - 0.08, at + 0.08], f: [edge - 0.08, edge + 0.08], y: [y, y0], finish: { side: FINISH.darkMetal } });
    }
  }
}

/** Solid barrier with a red cap: the thing to vault. */
export function vaultWall(s: Section, r: Range, f: Range, y: number, height = 1.0): void {
  s.block({
    r, f, y: [y, y + height - 0.1],
    finish: { side: FINISH.wall },
    solid: false,
  });
  s.block({
    r: [r[0] - 0.05, r[1] + 0.05], f: [f[0] - 0.05, f[1] + 0.05], y: [y + height - 0.1, y + height],
    finish: { side: FINISH.red, bevel: 0.03, bottom: true }, solid: false,
  });
  s.collider(r, f, [y, y + height], { wallRun: false });
}

/** Curved red kicker that throws the runner across a wide gap. */
export function springboard(
  s: Section, r: Range, f: Range, y: number, rise: number, launch: { up: number; forward: number },
): void {
  const segments = 4;
  const length = f[1] - f[0];
  const profile = (t: number): number => rise * (0.45 * t + 0.55 * t * t);
  for (let i = 0; i < segments; i++) {
    const t0 = i / segments;
    const t1 = (i + 1) / segments;
    s.ramp(
      r, [f[0] + length * t0, f[0] + length * t1], y - 0.05, y + profile(t0) + 0.02, y + profile(t1) + 0.02,
      { side: { color: COLOR.deepRed }, top: FINISH.red },
      { surface: 'metal', launch, wallRun: false },
    );
  }
}

/** Water tank on a steel frame. */
export function waterTank(s: Section, r: number, f: number, y: number, radius = 1.5, height = 2.6): void {
  const stand = 1.4;
  for (const [dr, df] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const k = radius * 0.62;
    s.beam([r + dr * k, y, f + df * k], [r + dr * k, y + stand, f + df * k], 0.07, FINISH.darkMetal, 6);
    s.beam([r + dr * k, y + 0.1, f - k], [r + dr * k, y + stand, f + k], 0.035, FINISH.darkMetal, 5);
  }
  s.cylinder(r, f, radius, [y + stand, y + stand + height], FINISH.ribbed, { sides: 20 });
  s.cylinder(r, f, radius * 1.06, [y + stand + height, y + stand + height + 0.5], FINISH.metal, { sides: 20, topRadius: 0.12, solid: false });
  const legs = radius * 0.62 + 0.07;
  s.collider([r - legs, r + legs], [f - legs, f + legs], [y, y + stand], INERT);
}

/** Tapering lattice mast, red all over. */
export function mast(s: Section, r: number, f: number, y: number, height: number, width: number): void {
  const finish = FINISH.red;
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  const bays = Math.max(3, Math.round(height / (width * 1.5)));
  const girth = Math.max(0.035, width * 0.055);
  const half = (t: number): number => (width / 2) * (1 - 0.55 * t);
  for (let i = 0; i < bays; i++) {
    const t0 = i / bays;
    const t1 = (i + 1) / bays;
    const h0 = half(t0);
    const h1 = half(t1);
    const y0 = y + height * t0;
    const y1 = y + height * t1;
    for (let k = 0; k < 4; k++) {
      const [ar, af] = legs[k]!;
      const [br, bf] = legs[(k + 1) % 4]!;
      s.beam([r + ar * h0, y0, f + af * h0], [r + ar * h1, y1, f + af * h1], girth, finish, 5);
      const flip = i % 2 === 0;
      const [cr, cf] = flip ? [ar, af] : [br, bf];
      const [dr, df] = flip ? [br, bf] : [ar, af];
      s.beam([r + cr * h0, y0, f + cf * h0], [r + dr * h1, y1, f + df * h1], girth * 0.55, finish, 4);
      s.beam([r + ar * h1, y1, f + af * h1], [r + br * h1, y1, f + bf * h1], girth * 0.6, finish, 4);
    }
  }
  // Dishes clustered below the tip, pointing every which way.
  const drum = width * 0.26;
  for (let i = 0; i < 5; i++) {
    const at = 0.97 - i * 0.045;
    const facing = i * 2.2 + 0.5;
    const out = half(at) + drum * 0.5;
    dish(s, r + Math.sin(facing) * out, f + Math.cos(facing) * out, y + height * at, drum * (1 - 0.1 * (i % 3)), facing, FINISH.red);
  }
  s.beam([r, y + height, f], [r, y + height * 1.09, f], girth * 0.5, FINISH.red, 5);
  s.collider([r - width / 2, r + width / 2], [f - width / 2, f + width / 2], [y, y + height], INERT);
}

/** Rubber paving laid over the membrane where maintenance crews walk. */
export function walkway(s: Section, r: Range, f: Range, y: number): void {
  s.block({ r, f, y: [y, y + 0.025], finish: { side: FINISH.metal, top: FINISH.walkway }, solid: false });
}

/** Cable tray on small feet. Low enough to run over. */
export function cableTray(s: Section, from: Range, to: Range, y: number): void {
  const along = to[1] - from[1] >= to[0] - from[0];
  const half = 0.17;
  const r: Range = along ? [from[0] - half, from[0] + half] : [from[0], to[0]];
  const f: Range = along ? [from[1], to[1]] : [from[1] - half, from[1] + half];
  s.block({ r, f, y: [y + 0.07, y + 0.13], finish: { side: FINISH.metal, top: { ...FINISH.louver, a: 0.3 } }, solid: false });
  const length = along ? to[1] - from[1] : to[0] - from[0];
  const feet = Math.max(1, Math.round(length / 1.8));
  for (let i = 0; i <= feet; i++) {
    const t = 0.1 + ((length - 0.2) * i) / feet;
    const [cr, cf] = along ? [from[0], from[1] + t] : [from[0] + t, from[1]];
    s.block({
      r: [cr - (along ? 0.22 : 0.06), cr + (along ? 0.22 : 0.06)], f: [cf - (along ? 0.06 : 0.22), cf + (along ? 0.06 : 0.22)],
      y: [y, y + 0.07], finish: { side: FINISH.darkMetal }, solid: false,
    });
  }
}

/** Red switch cabinet with a vented door, facing back down the course. */
export function cabinet(s: Section, r: number, f: number, y: number, width = 1.1, height = 1.7): void {
  const half = width / 2;
  const depth = 0.42;
  s.block({ r: [r - half, r + half], f: [f, f + depth], y: [y + 0.1, y + height], finish: { side: FINISH.red, bevel: 0.03 }, solid: false });
  s.block({ r: [r - half + 0.06, r + half - 0.06], f: [f + 0.05, f + depth - 0.05], y: [y, y + 0.1], finish: { side: FINISH.ink }, solid: false });
  s.block({
    r: [r - half + 0.07, r + half - 0.07], f: [f - 0.03, f], y: [y + 0.2, y + height - 0.1],
    finish: { side: FINISH.red, bevel: 0.015 }, solid: false,
  });
  s.block({
    r: [r - half * 0.5, r + half * 0.62], f: [f - 0.045, f - 0.03], y: [y + height * 0.34, y + height * 0.82],
    finish: { side: { ...FINISH.redLouver, a: 0.09 } }, solid: false,
  });
  s.block({ r: [r - half + 0.13, r - half + 0.18], f: [f - 0.07, f - 0.03], y: [y + height * 0.5, y + height * 0.62], finish: { side: FINISH.ink }, solid: false });
  s.collider([r - half, r + half], [f, f + depth], [y, y + height], { surface: 'metal', wallRun: false });
}

/** Raised access hatch with a handle. */
export function hatch(s: Section, r: number, f: number, y: number): void {
  s.block({ r: [r - 0.55, r + 0.55], f: [f - 0.55, f + 0.55], y: [y, y + 0.26], finish: { side: FINISH.metal }, solid: { surface: 'metal', vault: false } });
  s.block({ r: [r - 0.62, r + 0.62], f: [f - 0.62, f + 0.62], y: [y + 0.26, y + 0.33], finish: { side: FINISH.metal, top: FINISH.coping, bevel: 0.03 }, solid: false });
  s.beam([r - 0.2, y + 0.38, f - 0.4], [r + 0.2, y + 0.38, f - 0.4], 0.018, FINISH.ink, 5);
}

/** Drum-shaped microwave dish. `facing` is the direction it points, 0 being straight ahead. */
export function dish(s: Section, r: number, f: number, y: number, radius: number, facing: number, finish: Finish = FINISH.plaster): void {
  const [ar, af] = [Math.sin(facing), Math.cos(facing)];
  const depth = radius * 0.55;
  s.taper([r - ar * depth, y, f - af * depth], [r, y, f], radius * 0.35, radius, FINISH.metal);
  s.taper([r, y, f], [r + ar * depth, y, f + af * depth], radius, radius, FINISH.metal, finish);
}

/** Dish on a short pole with a bracket. */
export function dishStand(s: Section, r: number, f: number, y: number, radius: number, facing: number): void {
  const height = radius + 0.75;
  s.beam([r, y, f], [r, y + height + 0.3, f], 0.05, FINISH.darkMetal, 8);
  s.block({ r: [r - 0.35, r + 0.35], f: [f - 0.35, f + 0.35], y: [y, y + 0.1], finish: { side: FINISH.darkMetal }, solid: false });
  dish(s, r + Math.sin(facing) * radius * 0.65, f + Math.cos(facing) * radius * 0.65, y + height, radius, facing);
  s.collider([r - 0.3, r + 0.3], [f - 0.3, f + 0.3], [y, y + height + radius], INERT);
  // The drum itself: as deep as it is drawn, its back towards the pole.
  s.within(r, f, -facing).collider([-radius, radius], [radius * 0.1, radius * 1.2], [y + height - radius, y + height + radius], INERT);
}

/** Thin whip aerials, for breaking up a roofline. */
export function aerials(s: Section, r: number, f: number, y: number, heights: readonly number[]): void {
  heights.forEach((height, i) => {
    const at = r + (i - (heights.length - 1) / 2) * 0.55;
    s.beam([at, y, f], [at, y + height, f], 0.028, FINISH.darkMetal, 5);
    s.beam([at - 0.3, y + height * 0.72, f], [at + 0.3, y + height * 0.72, f], 0.016, FINISH.darkMetal, 4);
  });
}

/** Advertising board on a frame. Faces back down the course unless told otherwise. */
export function billboard(
  s: Section, r: number, f: number, y: number, width: number, height: number, art: string, facing = Math.PI, stand = 1.6,
): void {
  const cos = Math.cos(facing);
  const sin = Math.sin(facing);
  /** A point given as a share of the board's width from its middle, a height above the roof and metres behind the face. */
  const behind = (t: number, h: number, back: number): [number, number, number] => [
    r + cos * width * t + sin * back, y + h, f + sin * width * t - cos * back,
  ];
  for (const t of [-0.4, 0, 0.4]) {
    s.beam(behind(t, 0, 0.35), behind(t, stand + height, 0.35), 0.07, FINISH.darkMetal, 6);
    s.beam(behind(t, 0, 1.5), behind(t, stand + height * 0.7, 0.35), 0.045, FINISH.darkMetal, 5);
  }
  for (const h of [stand - 0.06, stand + height + 0.06]) {
    s.beam(behind(-0.5, h, 0.1), behind(0.5, h, 0.1), 0.09, FINISH.metal, 6);
  }
  s.sign(r, y + stand + height / 2, f, facing, width, height, art);
  // In the board's own axes the face is at f = 0 and everything else behind it.
  const board = s.within(r, f, facing);
  board.collider([-width / 2, width / 2], [-0.42, 0], [y + stand - 0.15, y + stand + height + 0.15], INERT);
  for (const t of [-0.4, 0, 0.4]) {
    board.collider([width * t - 0.07, width * t + 0.07], [-0.42, -0.28], [y, y + stand], INERT);
  }
}

/** Red gate over the finish line. */
export function finishGate(s: Section, r: Range, f: number, y: number, height: number): void {
  for (const at of r) {
    s.block({ r: [at - 0.45, at + 0.45], f: [f - 0.45, f + 0.45], y: [y, y + height], finish: { side: FINISH.red, bevel: 0.06 } });
    s.block({ r: [at - 0.8, at + 0.8], f: [f - 0.8, f + 0.8], y: [y, y + 0.3], finish: { side: FINISH.plaster, bevel: 0.05 } });
  }
  s.block({
    r: [r[0] - 0.9, r[1] + 0.9], f: [f - 0.5, f + 0.5], y: [y + height, y + height + 1.3],
    finish: { side: FINISH.red, bottom: true, bevel: 0.06 }, solid: false,
  });
  s.sign((r[0] + r[1]) / 2, y + height + 0.65, f - 0.52, Math.PI, 5.2, 0.95, 'finish');
}
