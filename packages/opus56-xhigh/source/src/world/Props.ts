import { Matrix4, Vector3 } from 'three';
import type { LevelBuilder } from './LevelBuilder.ts';
import type { Paint } from './GeometryBatcher.ts';
import { PAINT } from './palette.ts';

/**
 * Rooftop furniture. Every function draws around the local origin with y = 0 on
 * the roof; callers place it with `b.at(...)`. Anything big enough to bump into
 * also adds collision.
 */

const P = PAINT;

/** Packaged air-conditioning unit with louvres and a fan on top. */
export function acUnit(b: LevelBuilder, w = 2.4, h = 1.5, d = 1.8, fans = 1): void {
  b.solid(0, h / 2, 0, w, h, d);
  for (const sx of [-1, 1]) b.box(P.slate, sx * (w / 2 - 0.2), 0.07, 0, 0.16, 0.14, d * 0.96, 0.01);
  b.box(P.white, 0, h / 2 + 0.06, 0, w, h - 0.14, d, 0.05);
  // Louvred panels on the long sides.
  for (const sz of [-1, 1]) {
    const z = sz * (d / 2 + 0.005);
    const panels = Math.max(1, Math.round(w / 1.25));
    for (let i = 0; i < panels; i++) {
      const pw = w / panels - 0.16;
      const x = -w / 2 + (i + 0.5) * (w / panels);
      b.box(P.slate, x, h * 0.52, z, pw, h * 0.62, 0.03, 0.01);
      const slats = Math.max(4, Math.round((h * 0.62) / 0.11));
      for (let s = 0; s < slats; s++) {
        b.box(P.steel, x, h * 0.21 + ((s + 0.5) / slats) * h * 0.62, z + sz * 0.02, pw - 0.06, 0.05, 0.05, 0.012);
      }
    }
  }
  // Service hatch and a data plate on the ends.
  for (const sx of [-1, 1]) {
    b.box(P.plaster, sx * (w / 2 + 0.005), h * 0.5, 0, 0.03, h * 0.66, d * 0.62, 0.01);
    b.box(P.dark, sx * (w / 2 + 0.03), h * 0.5, d * 0.22, 0.04, 0.16, 0.05, 0.01);
  }
  for (let i = 0; i < fans; i++) {
    const x = fans === 1 ? 0 : -w / 2 + (i + 0.5) * (w / fans);
    roofFan(b, x, h - 0.02, 0, Math.min(d, w / fans) * 0.37);
  }
}

/** Circular fan housing; the blades themselves are animated by the renderer. */
export function roofFan(b: LevelBuilder, x: number, y: number, z: number, r: number): void {
  b.tube(P.steel, [x, y, z], [x, y + 0.2, z], r + 0.05, 20);
  b.tube(P.black, [x, y + 0.19, z], [x, y + 0.204, z], r, 20);
  const p = b.locate(x, y + 0.25, z);
  b.animated.push({ kind: 'fan', x: p.x, y: p.y, z: p.z, yaw: p.yaw, size: r * 0.92 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI;
    const dx = Math.cos(a) * r;
    const dz = Math.sin(a) * r;
    b.bar(P.grey, [x - dx, y + 0.33, z - dz], [x + dx, y + 0.33, z + dz], 0.022);
  }
  for (const k of [0.45, 0.98]) {
    const seg = 18;
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      b.bar(
        P.grey,
        [x + Math.cos(a0) * r * k, y + 0.33, z + Math.sin(a0) * r * k],
        [x + Math.cos(a1) * r * k, y + 0.33, z + Math.sin(a1) * r * k], 0.022,
      );
    }
  }
}

/**
 * Rectangular duct running along local X. `bottom` is its clearance: 0 rests on
 * the roof and is something to vault, about a metre makes it something to slide
 * under.
 */
export function duct(
  b: LevelBuilder, length: number, bottom: number, height: number, depth: number, paint: Paint,
  options: { legs?: boolean; mantle?: boolean } = {},
): void {
  const y = bottom + height / 2;
  b.solid(0, y, 0, length, height, depth, { surface: 'metal', wallRun: false, mantle: options.mantle ?? true });
  b.box(paint, 0, y, 0, length, height, depth, 0.05);
  // Flanged joints.
  const joints = Math.max(2, Math.round(length / 1.9));
  const flange: Paint = { ...paint, color: paint === P.red ? P.redDeep.color : P.shade.color };
  for (let i = 0; i <= joints; i++) {
    const x = -length / 2 + 0.06 + (i / joints) * (length - 0.12);
    b.box(flange, x, y, 0, 0.07, height + 0.08, depth + 0.08, 0.015);
  }
  // Cross-braced panels pressed into the faces between joints.
  for (let i = 0; i < joints; i++) {
    const x0 = -length / 2 + 0.06 + (i / joints) * (length - 0.12);
    const x1 = -length / 2 + 0.06 + ((i + 1) / joints) * (length - 0.12);
    for (const sz of [-1, 1]) {
      const z = sz * (depth / 2 + 0.004);
      b.bar(flange, [x0 + 0.06, y - height / 2 + 0.06, z], [x1 - 0.06, y + height / 2 - 0.06, z], 0.018);
      b.bar(flange, [x0 + 0.06, y + height / 2 - 0.06, z], [x1 - 0.06, y - height / 2 + 0.06, z], 0.018);
    }
  }
  if (bottom > 0.2 && options.legs !== false) {
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const x = sx * (length / 2 - 0.12);
        b.bar(P.slate, [x, 0, sz * depth * 0.4], [x, bottom, sz * depth * 0.4], 0.08);
      }
    }
  }
}

/** Bundle of round pipes along local X, on saddles. */
export function pipeRun(
  b: LevelBuilder, length: number, y: number, count: number, radius: number, paint: Paint, solid = true,
): void {
  const pitch = radius * 2.4;
  const depth = pitch * (count - 1) + radius * 2;
  for (let i = 0; i < count; i++) {
    const z = (i - (count - 1) / 2) * pitch;
    b.tube(paint, [-length / 2, y, z], [length / 2, y, z], radius, 14);
    const rings = Math.max(1, Math.round(length / 3));
    for (let k = 0; k <= rings; k++) {
      const x = -length / 2 + 0.1 + (k / rings) * (length - 0.2);
      b.tube(paint === P.red ? P.redDeep : P.grey, [x - 0.05, y, z], [x + 0.05, y, z], radius * 1.18, 14);
    }
  }
  const saddles = Math.max(2, Math.round(length / 3.4));
  for (let k = 0; k < saddles; k++) {
    const x = -length / 2 + 0.5 + (k / (saddles - 1)) * (length - 1);
    b.box(P.slate, x, y - radius - 0.03, 0, 0.12, 0.07, depth + 0.16, 0.01);
    if (y - radius > 0.15) {
      for (const sz of [-1, 1]) b.bar(P.slate, [x, 0, sz * depth * 0.46], [x, y - radius, sz * depth * 0.46], 0.07);
    }
  }
  if (solid) b.solid(0, y, 0, length, radius * 2, depth, { surface: 'metal', wallRun: false });
}

/** Pedestrian railing along local X from -length/2 to +length/2. */
export function railing(b: LevelBuilder, length: number, paint: Paint = P.steel, solid = true, height = 1.05): void {
  const posts = Math.max(2, Math.round(length / 1.8) + 1);
  for (let i = 0; i < posts; i++) {
    const x = -length / 2 + (i / (posts - 1)) * length;
    b.tube(paint, [x, 0, 0], [x, height, 0], 0.028, 6);
    b.box(P.slate, x, 0.015, 0, 0.14, 0.03, 0.14, 0.006);
  }
  for (const h of [height, height * 0.66, height * 0.33]) {
    b.tube(paint, [-length / 2, h, 0], [length / 2, h, 0], h === height ? 0.032 : 0.018, 8);
  }
  if (solid) b.solid(0, height / 2, 0, length, height, 0.1, { mantle: false, vault: false, wallRun: false, surface: 'metal' });
}

/** Stair head: the little house that brings the stairs up to the roof. */
export function stairHut(b: LevelBuilder, w = 5, d = 4, h = 2.9, door: 'red' | 'grey' = 'grey'): void {
  b.solid(0, h / 2, 0, w, h, d);
  b.batch.box('wall', P.plaster, 0, h / 2, 0, w, h, d, 0.04);
  b.box(P.white, 0, h + 0.07, 0, w + 0.36, 0.16, d + 0.36, 0.03);
  // The door is on the -Z side.
  const z = -d / 2;
  const leaf = door === 'red' ? P.red : P.grey;
  b.box(P.white, 0, 1.13, z - 0.02, 1.34, 2.26, 0.1, 0.02);
  b.box(leaf, 0, 1.08, z - 0.06, 1.08, 2.1, 0.08, 0.02);
  b.box(P.glass, 0.24, 1.55, z - 0.105, 0.26, 0.62, 0.02, 0.005);
  b.box(P.steel, -0.4, 1.02, z - 0.13, 0.06, 0.3, 0.05, 0.015);
  b.box(P.slate, 0, 2.42, z - 0.35, 1.7, 0.07, 0.8, 0.015);
  b.box(P.lamp, 0, 2.36, z - 0.2, 0.5, 0.05, 0.12, 0.01);
  b.box(P.slate, 0, 0.03, z - 0.4, 1.6, 0.06, 0.8, 0.01);
  // Vent grille on the side.
  for (let i = 0; i < 6; i++) b.box(P.slate, w / 2 + 0.01, 1.7 + i * 0.12, 0, 0.04, 0.05, 1.1, 0.01);
}

/** Round water tank on a steel stand. */
export function waterTank(b: LevelBuilder, r = 1.5, h = 2.6, legs = 1.7): void {
  const seg = 24;
  for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) {
    b.bar(P.slate, [sx * r * 0.7, 0, sz * r * 0.7], [sx * r * 0.7, legs, sz * r * 0.7], 0.12);
  }
  for (const s of [-1, 1]) {
    b.bar(P.slate, [-r * 0.7, 0.1, s * r * 0.7], [r * 0.7, legs, s * r * 0.7], 0.05);
    b.bar(P.slate, [s * r * 0.7, 0.1, -r * 0.7], [s * r * 0.7, legs, r * 0.7], 0.05);
  }
  b.box(P.slate, 0, legs, 0, r * 1.75, 0.14, r * 1.75, 0.02);
  b.tube(P.white, [0, legs + 0.07, 0], [0, legs + h, 0], r, seg);
  for (const k of [0.12, 0.5, 0.88]) b.tube(P.grey, [0, legs + h * k, 0], [0, legs + h * k + 0.06, 0], r + 0.025, seg);
  b.tube(P.plaster, [0, legs + h, 0], [0, legs + h + r * 0.35, 0], r + 0.05, seg, 0.12);
  b.tube(P.steel, [r * 0.5, 0, r * 0.95], [r * 0.5, legs + 0.3, r * 0.95], 0.06, 8);
  b.solid(0, (legs + h) / 2, 0, r * 1.7, legs + h, r * 1.7);
}

/** Skylight: a low glass ridge in a white frame, along local X. */
export function skylight(b: LevelBuilder, length = 6, width = 2.2, rise = 0.55): void {
  const kerb = 0.32;
  b.batch.box('wall', P.white, 0, kerb / 2, 0, length + 0.24, kerb, width + 0.24, 0.03);
  const l = length / 2;
  const w = width / 2;
  const top = kerb + rise;
  b.batch.quad('paint', P.glass, [-l, kerb, w, l, kerb, w, l, top, 0, -l, top, 0]);
  b.batch.quad('paint', P.glass, [l, kerb, -w, -l, kerb, -w, -l, top, 0, l, top, 0]);
  b.batch.quad('paint', P.glass, [l, kerb, w, l, kerb, -w, l, top, 0, l, top, 0]);
  b.batch.quad('paint', P.glass, [-l, kerb, -w, -l, kerb, w, -l, top, 0, -l, top, 0]);
  const ribs = Math.max(2, Math.round(length / 1.1));
  for (let i = 0; i <= ribs; i++) {
    const x = -l + (i / ribs) * length;
    b.bar(P.white, [x, kerb, w], [x, top, 0], 0.06);
    b.bar(P.white, [x, kerb, -w], [x, top, 0], 0.06);
  }
  b.bar(P.white, [-l, top, 0], [l, top, 0], 0.09);
  b.solid(0, top / 2, 0, length + 0.24, top, width + 0.24, { surface: 'metal', wallRun: false });
}

/** Small roof vents: a mushroom cowl or a goose-neck. */
export function cowl(b: LevelBuilder, h = 0.8, r = 0.2): void {
  b.tube(P.steel, [0, 0, 0], [0, h, 0], r, 12);
  b.tube(P.white, [0, h, 0], [0, h + 0.1, 0], r * 1.9, 16);
  b.tube(P.white, [0, h + 0.1, 0], [0, h + 0.28, 0], r * 1.9, 16, r * 0.5);
  b.tube(P.slate, [0, 0, 0], [0, 0.06, 0], r * 1.6, 12);
  b.solid(0, h / 2, 0, r * 2.6, h + 0.3, r * 2.6, { mantle: false, wallRun: false });
}

/** Lattice mast with cross-bracing, `size` wide at the foot. */
export function mast(b: LevelBuilder, height: number, size: number, paint: Paint, dishes = true): void {
  const levels = Math.max(3, Math.round(height / (size * 1.25)));
  const half = (y: number): number => (size / 2) * (1 - 0.55 * (y / height));
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let i = 0; i < levels; i++) {
    const y0 = (i / levels) * height;
    const y1 = ((i + 1) / levels) * height;
    const a = half(y0);
    const c = half(y1);
    for (let k = 0; k < 4; k++) {
      const p = corners[k]!;
      const q = corners[(k + 1) % 4]!;
      b.bar(paint, [p[0] * a, y0, p[1] * a], [p[0] * c, y1, p[1] * c], size * 0.085);
      b.bar(paint, [p[0] * c, y1, p[1] * c], [q[0] * c, y1, q[1] * c], size * 0.05);
      const flip = i % 2 === 0;
      b.bar(
        paint,
        flip ? [p[0] * a, y0, p[1] * a] : [q[0] * a, y0, q[1] * a],
        flip ? [q[0] * c, y1, q[1] * c] : [p[0] * c, y1, p[1] * c], size * 0.045,
      );
    }
  }
  b.box(P.slate, 0, 0.12, 0, size * 1.5, 0.24, size * 1.5, 0.03);
  b.solid(0, height / 2, 0, size * 1.05, height, size * 1.05, { mantle: false, vault: false, wallRun: false });
  if (!dishes) return;
  for (const [k, a] of [[0.62, 0.4], [0.74, 2.6], [0.86, 4.4]] as const) {
    const y = height * k;
    const r = size * 0.42;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    const o = half(y) + 0.1;
    b.tube(P.white, [dx * o, y, dz * o], [dx * (o + 0.35), y, dz * (o + 0.35)], r * 0.35, 16, r);
  }
}

/** Slim aerial with a few elements. */
export function aerial(b: LevelBuilder, h = 5): void {
  b.tube(P.steel, [0, 0, 0], [0, h, 0], 0.05, 6, 0.025);
  b.box(P.slate, 0, 0.05, 0, 0.5, 0.1, 0.5, 0.02);
  for (let i = 0; i < 4; i++) {
    const y = h * (0.55 + i * 0.11);
    const l = 0.8 - i * 0.14;
    b.tube(P.steel, [-l, y, 0], [l, y, 0], 0.014, 5);
  }
}

/** Billboard on a steel frame; the poster faces local +Z. */
export function billboard(b: LevelBuilder, poster: number, width: number, height: number, lift: number): void {
  const y = lift + height / 2;
  b.box(P.white, 0, y, 0, width + 0.24, height + 0.24, 0.22, 0.03);
  const p = b.locate(0, y, 0.13);
  b.signs.push({ poster, x: p.x, y: p.y, z: p.z, yaw: p.yaw, width, height });
  const posts = Math.max(2, Math.round(width / 3.5));
  for (let i = 0; i < posts; i++) {
    const x = -width / 2 + 0.4 + (i / (posts - 1)) * (width - 0.8);
    b.bar(P.slate, [x, 0, -0.22], [x, lift + height, -0.22], 0.12);
    b.bar(P.slate, [x, 0, -height * 0.45], [x, lift + height * 0.7, -0.22], 0.08);
    b.bar(P.slate, [x, 0.06, -height * 0.45], [x, 0.06, -0.22], 0.08);
  }
  b.solid(0, y, 0, width + 0.24, height + 0.24, 0.24, { mantle: false });
}

/** Wind sock on a pole: marks the big jumps and shows which way the air moves. */
export function windsock(b: LevelBuilder, height = 3.6): void {
  b.tube(P.white, [0, 0, 0], [0, height, 0], 0.045, 8);
  b.box(P.slate, 0, 0.04, 0, 0.36, 0.08, 0.36, 0.02);
  b.tube(P.redDeep, [0, height - 0.05, 0], [0, height, 0], 0.09, 10);
  const p = b.locate(0, height - 0.12, 0);
  b.animated.push({ kind: 'sock', x: p.x, y: p.y, z: p.z, yaw: 0, size: 1 });
}

/** Red edge bar: "jump from here". Runs along local X on the lip of a roof. */
export function launchEdge(b: LevelBuilder, width: number): void {
  b.box(P.red, 0, 0.012, 0.3, width, 0.05, 0.6, 0.012);
  b.box(P.red, 0, -0.17, -0.035, width, 0.42, 0.07, 0.015);
  // Three worn chevrons leading up to it.
  for (let i = 0; i < 3; i++) {
    const z = 2.1 + i * 1.35;
    for (const s of [-1, 1]) {
      const m = new Matrix4().makeRotationY(-s * 0.62).setPosition(s * 0.43, 0.008, z);
      b.batch.withinMatrix(m, () => b.box(P.red, 0, 0, 0, 1.12, 0.012, 0.2, 0));
    }
  }
}

/** Red trim for a ledge that is meant to be climbed. Faces local +Z. */
export function climbEdge(b: LevelBuilder, width: number): void {
  b.box(P.red, 0, -0.14, 0.03, width, 0.34, 0.08, 0.02);
  b.box(P.red, 0, 0.012, -0.16, width, 0.04, 0.36, 0.012);
}

/** Red wall panels for a wall run, along local X, standing off local -Z. */
export function wallPanels(b: LevelBuilder, length: number, y0: number, height: number): void {
  const count = Math.max(1, Math.round(length / 2.3));
  const w = length / count;
  b.solid(0, y0 + height / 2, 0, length, height, 0.24, { surface: 'panel', mantle: false, vault: false });
  for (let i = 0; i < count; i++) {
    const x = -length / 2 + (i + 0.5) * w;
    b.box(P.red, x, y0 + height / 2, 0, w - 0.05, height, 0.2, 0.035);
    for (const sy of [-1, 1]) {
      for (const sx of [-1, 1]) {
        const px = x + sx * (w / 2 - 0.22);
        const py = y0 + height / 2 + sy * (height / 2 - 0.22);
        b.tube(P.redDeep, [px, py, 0.09], [px, py, 0.115], 0.05, 8);
      }
    }
  }
  b.box(P.white, 0, y0 - 0.07, 0, length + 0.1, 0.12, 0.26, 0.02);
  b.box(P.white, 0, y0 + height + 0.07, 0, length + 0.1, 0.12, 0.26, 0.02);
}

/** Walkway between buildings, along local Z, with railings and a truss below. */
export function gantry(b: LevelBuilder, length: number, width: number): void {
  b.solid(0, -0.15, 0, width, 0.3, length, { surface: 'metal', wallRun: false, mantle: false });
  const slats = Math.round(length / 0.32);
  for (let i = 0; i < slats; i++) {
    const z = -length / 2 + (i + 0.5) * (length / slats);
    b.box(P.steel, 0, -0.03, z, width - 0.1, 0.05, length / slats - 0.05, 0.008);
  }
  for (const s of [-1, 1]) {
    const x = (s * width) / 2;
    b.box(P.red, x, -0.1, 0, 0.09, 0.24, length, 0.02);
    b.at(x, 0, 0, Math.PI / 2, () => railing(b, length, P.red));
  }
  const bays = Math.round(length / 2);
  for (let i = 0; i < bays; i++) {
    const z0 = -length / 2 + (i / bays) * length;
    const z1 = -length / 2 + ((i + 1) / bays) * length;
    b.bar(P.white, [0, -0.95, z0], [0, -0.95, z1], 0.08);
    for (const s of [-1, 1]) {
      b.bar(P.white, [s * (width / 2 - 0.1), -0.2, z0], [0, -0.95, (z0 + z1) / 2], 0.05);
      b.bar(P.white, [0, -0.95, (z0 + z1) / 2], [s * (width / 2 - 0.1), -0.2, z1], 0.05);
    }
  }
}

/** Solar panels in a tilted row along local X. */
export function solarRow(b: LevelBuilder, count: number): void {
  const tilt = new Matrix4().makeRotationX(0.42);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 1.75;
    const m = tilt.clone().setPosition(x, 0.62, 0);
    b.batch.withinMatrix(m, () => {
      b.box({ color: 0x17324f, rough: 0.12, metal: 0.7 }, 0, 0, 0, 1.62, 0.05, 1.05, 0.01);
      b.box(P.steel, 0, -0.012, 0, 1.68, 0.05, 1.11, 0.01);
      for (const k of [-0.27, 0.27]) b.box(P.steel, k * 1.1, 0.028, 0, 0.018, 0.006, 1.03, 0);
      b.box(P.steel, 0, 0.028, 0, 1.6, 0.006, 0.018, 0);
    });
    b.bar(P.slate, [x - 0.6, 0, -0.4], [x - 0.6, 0.8, -0.4], 0.05);
    b.bar(P.slate, [x + 0.6, 0, -0.4], [x + 0.6, 0.8, -0.4], 0.05);
  }
  b.solid(0, 0.45, 0, count * 1.75, 0.9, 1.05, { wallRun: false });
}

/** Low plant block with a panelled skirt: used to shape a lane. */
export function plantBlock(b: LevelBuilder, w: number, h: number, d: number): void {
  b.solid(0, h / 2, 0, w, h, d);
  b.batch.box('wall', P.plaster, 0, h / 2, 0, w, h, d, 0.05);
  b.box(P.white, 0, h + 0.04, 0, w + 0.14, 0.12, d + 0.14, 0.025);
  const panels = (length: number, place: (t: number, width: number) => void): void => {
    const n = Math.max(1, Math.round(length / 1.9));
    for (let i = 0; i < n; i++) place(-length / 2 + (i + 0.5) * (length / n), length / n - 0.36);
  };
  panels(w, (x, pw) => {
    for (const s of [-1, 1]) {
      b.box(P.shade, x, h * 0.5, s * (d / 2 + 0.01), pw, h * 0.6, 0.05, 0.015);
      for (let k = 0; k < 5; k++) b.box(P.grey, x, h * (0.3 + k * 0.1), s * (d / 2 + 0.04), pw - 0.14, 0.04, 0.03, 0.008);
    }
  });
  panels(d, (z, pw) => {
    for (const s of [-1, 1]) b.box(P.shade, s * (w / 2 + 0.01), h * 0.5, z, 0.05, h * 0.6, pw, 0.015);
  });
}

/** A-frame that carries the end of a cable. Wide enough to run through. */
export function cableMast(b: LevelBuilder, height: number, paint: Paint = P.red): void {
  for (const s of [-1, 1]) {
    b.bar(paint, [s * 1.45, 0, 0], [s * 0.16, height, 0], 0.17);
    b.bar(paint, [s * 1.45, 0, 1.7], [s * 0.16, height - 0.12, 0], 0.09);
    b.bar(paint, [s * 1.45, 0.1, 0], [s * 1.45, 0.1, 1.7], 0.07);
    b.box(P.slate, s * 1.45, 0.05, 0, 0.46, 0.1, 0.46, 0.02);
    b.box(P.slate, s * 1.45, 0.05, 1.7, 0.36, 0.1, 0.36, 0.02);
  }
  b.bar(paint, [-0.5, height * 0.74, 0], [0.5, height * 0.74, 0], 0.09);
  b.tube(P.slate, [-0.26, height, 0], [0.26, height, 0], 0.15, 16);
}

/** Pair of slim gate posts with a painted line between them. */
export function gateLine(b: LevelBuilder, width: number): void {
  b.box(P.red, 0, 0.012, 0, width, 0.03, 0.22, 0);
  b.box(P.red, 0, 0.012, 0.34, width, 0.03, 0.07, 0);
  for (const s of [-1, 1]) {
    b.box(P.white, (s * width) / 2, 0.95, 0, 0.16, 1.9, 0.16, 0.03);
    b.box(P.slate, (s * width) / 2, 0.04, 0, 0.42, 0.08, 0.42, 0.02);
    b.solid((s * width) / 2, 1, 0, 0.18, 2, 0.18, { mantle: false, vault: false, wallRun: false });
  }
}

/** Straight-line cable between two world points, drawn with its sag. */
export function cable(b: LevelBuilder, a: Vector3, c: Vector3, sag: number, radius: number, paint: Paint, parts = 28): void {
  const point = (t: number): number[] => [
    a.x + (c.x - a.x) * t,
    a.y + (c.y - a.y) * t - 4 * sag * t * (1 - t),
    a.z + (c.z - a.z) * t,
  ];
  for (let i = 0; i < parts; i++) b.tube(paint, point(i / parts), point((i + 1) / parts), radius, 6);
}
