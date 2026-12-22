/**
 * Flat markings and soft contact shadows laid on roofs. Everything is clipped to the surface it lies
 * on, so nothing ever hangs in mid air over a gap.
 */
import * as THREE from 'three';
import { type Vec3, yawForward, yawRight } from '../../core/math.ts';
import { PALETTE } from '../../render/materials.ts';
import type { Prop, Solid } from '../types.ts';
import type { Point, Uv } from './batch.ts';
import type { BuildContext } from './context.ts';

export const PAINT_LIFT = 0.008;
export const SHADOW_LIFT = 0.012;

interface DecalVertex {
  x: number;
  z: number;
  u: number;
  v: number;
  a: number;
}

const lerpVertex = (p: DecalVertex, q: DecalVertex, t: number): DecalVertex => ({
  x: p.x + (q.x - p.x) * t,
  z: p.z + (q.z - p.z) * t,
  u: p.u + (q.u - p.u) * t,
  v: p.v + (q.v - p.v) * t,
  a: p.a + (q.a - p.a) * t,
});

/** Sutherland-Hodgman against one half plane: keep where `inside(p) >= 0`. */
const clipHalf = (poly: DecalVertex[], inside: (p: DecalVertex) => number): DecalVertex[] => {
  const out: DecalVertex[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const dp = inside(p);
    const dq = inside(q);
    if (dp >= 0) out.push(p);
    if ((dp >= 0) !== (dq >= 0)) out.push(lerpVertex(p, q, dp / (dp - dq)));
  }
  return out;
};

const clipToRect = (poly: DecalVertex[], x0: number, x1: number, z0: number, z1: number): DecalVertex[] => {
  let p = clipHalf(poly, (v) => v.x - x0);
  p = clipHalf(p, (v) => x1 - v.x);
  p = clipHalf(p, (v) => v.z - z0);
  return clipHalf(p, (v) => z1 - v.z);
};

const WHITE = new THREE.Color(1, 1, 1);
const UP: Point = [0, 1, 0];

/** A painted polygon on a horizontal surface, clipped to the solid carrying it. */
export function floorPolygon(
  ctx: BuildContext,
  points: readonly [number, number][],
  y: number,
  color: THREE.Color,
  surface: Solid | null,
  lift = PAINT_LIFT,
): void {
  let poly: DecalVertex[] = points.map(([x, z]) => ({ x, z, u: 0, v: 0, a: 1 }));
  if (surface) poly = clipToRect(poly, surface.min.x, surface.max.x, surface.min.z, surface.max.z);
  if (poly.length < 3) return;
  ctx.batches.paint.polygon(
    poly.map((p): Point => [p.x, y + lift, p.z]),
    UP,
    color,
  );
}

/**
 * Fake ambient occlusion around a footprint: nine-sliced radial falloff. `spread` is the width of the
 * soft fringe in metres, `strength` the opacity right at the object.
 */
export function contactShadow(
  ctx: BuildContext,
  rect: { x0: number; x1: number; z0: number; z1: number },
  y: number,
  strength: number,
  spread: number,
  surface: Solid | null,
): void {
  const { x0, x1, z0, z1 } = rect;
  const vertex = (x: number, z: number, u: number, v: number): DecalVertex => ({ x, z, u, v, a: strength });
  const xs = [x0 - spread, x0, x1, x1 + spread];
  const zs = [z0 - spread, z0, z1, z1 + spread];
  const us = [1, 0.5, 0.5, 1];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      // u/v run from the centre of the gradient (at the object) out to its rim.
      const ua = i === 0 ? us[0] : 0.5;
      const ub = i === 2 ? us[3] : 0.5;
      const va = j === 0 ? 1 : 0.5;
      const vb = j === 2 ? 1 : 0.5;
      let poly = [
        vertex(xs[i], zs[j], ua, va),
        vertex(xs[i + 1], zs[j], ub, va),
        vertex(xs[i + 1], zs[j + 1], ub, vb),
        vertex(xs[i], zs[j + 1], ua, vb),
      ];
      if (surface) poly = clipToRect(poly, surface.min.x, surface.max.x, surface.min.z, surface.max.z);
      if (poly.length < 3) continue;
      ctx.batches.shadow.polygon(
        poly.map((p): Point => [p.x, y + SHADOW_LIFT, p.z]),
        UP,
        WHITE,
        { uvs: poly.map((p): Uv => [p.u, p.v]), alphas: poly.map((p) => p.a) },
      );
    }
  }
}

/** Glossy runway stripe pointing along `yaw`, with a darker edge. */
export function paintStripe(ctx: BuildContext, prop: Extract<Prop, { type: 'stripe' }>): void {
  const f = yawForward(prop.yaw);
  const r = yawRight(prop.yaw);
  const surface = ctx.surfaceAt(prop.pos.x, prop.pos.z, prop.pos.y);
  const strip = (a0: number, a1: number, b0: number, b1: number, color: THREE.Color, lift: number): void => {
    const at = (a: number, b: number): [number, number] => [prop.pos.x + f.x * a + r.x * b, prop.pos.z + f.z * a + r.z * b];
    floorPolygon(ctx, [at(a0, b0), at(a1, b0), at(a1, b1), at(a0, b1)], prop.pos.y, color, surface, lift);
  };
  const half = prop.length / 2;
  const w = prop.width / 2;
  strip(-half, half, -w, w, PALETTE.vermilionDeep, PAINT_LIFT);
  strip(-half + 0.06, half - 0.06, -w + 0.06, w - 0.06, PALETTE.vermilion, PAINT_LIFT + 0.002);
  // A thin pale centre line makes wide take-off stripes read as runway paint.
  if (prop.width > 0.75) strip(-half + 0.5, half - 0.5, -0.035, 0.035, PALETTE.white, PAINT_LIFT + 0.004);
}

/** Depth of the take-off edge band. Thin, so that red stays a guide rather than a floor colour. */
const LIP_TRIM = 0.1;

/** A vermilion band along the far edge of a take-off lip, lying on its top. */
export function paintLipTrim(ctx: BuildContext, prop: Extract<Prop, { type: 'lipTrim' }>): void {
  const f = yawForward(prop.yaw);
  const r = yawRight(prop.yaw);
  const half = prop.length / 2;
  const at = (back: number, side: number): [number, number] => [
    prop.pos.x - f.x * back + r.x * side,
    prop.pos.z - f.z * back + r.z * side,
  ];
  floorPolygon(ctx, [at(0, -half), at(0, half), at(LIP_TRIM, half), at(LIP_TRIM, -half)], prop.pos.y, PALETTE.vermilion, null);
}

/** Three chevrons pointing along `yaw`, `size` metres from the first tail to the last tip. */
export function paintArrow(ctx: BuildContext, prop: Extract<Prop, { type: 'arrow' }>): void {
  const f = yawForward(prop.yaw);
  const r = yawRight(prop.yaw);
  const surface = ctx.surfaceAt(prop.pos.x, prop.pos.z, prop.pos.y);
  const size = prop.size;
  const half = size * 0.36; // half width across
  const depth = size * 0.3; // tail to tip
  const thick = size * 0.15;
  const at = (a: number, b: number): [number, number] => [prop.pos.x + f.x * a + r.x * b, prop.pos.z + f.z * a + r.z * b];
  for (let i = 0; i < 3; i++) {
    const tip = -size / 2 + depth + i * ((size - depth) / 2);
    const tail = tip - depth;
    floorPolygon(ctx, [at(tip, 0), at(tail, half), at(tail + thick, half), at(tip + thick, 0)], prop.pos.y, PALETTE.vermilion, surface);
    floorPolygon(ctx, [at(tip + thick, 0), at(tail + thick, -half), at(tail, -half), at(tip, 0)], prop.pos.y, PALETTE.vermilion, surface);
  }
}

const FACE_NORMAL = { north: [0, 0, -1], south: [0, 0, 1], east: [1, 0, 0], west: [-1, 0, 0] } as const;

/** Chevrons in the plane of a wall face, pointing along `yaw`. White on red walls, red elsewhere. */
export function paintWallArrow(ctx: BuildContext, prop: Extract<Prop, { type: 'wallArrow' }>): void {
  const n = FACE_NORMAL[prop.face];
  const f = yawForward(prop.yaw);
  const under = ctx.level.solids.find((s) => {
    const px = prop.pos.x - n[0] * 0.05;
    const py = prop.pos.y;
    const pz = prop.pos.z - n[2] * 0.05;
    return px >= s.min.x && px <= s.max.x && py >= s.min.y && py <= s.max.y && pz >= s.min.z && pz <= s.max.z;
  });
  const color = under?.color === 'red' ? PALETTE.white : PALETTE.vermilion;
  const size = prop.size;
  const half = size * 0.38;
  const depth = size * 0.3;
  const thick = size * 0.16;
  const lift = 0.012;
  const at = (a: number, up: number): Point => [
    prop.pos.x + f.x * a + n[0] * lift,
    prop.pos.y + up,
    prop.pos.z + f.z * a + n[2] * lift,
  ];
  const normal: Point = [n[0], n[1], n[2]];
  for (let i = 0; i < 3; i++) {
    const tip = -size / 2 + depth + i * ((size - depth) / 2);
    const tail = tip - depth;
    ctx.batches.paint.polygon([at(tip, 0), at(tail, half), at(tail + thick, half), at(tip + thick, 0)], normal, color);
    ctx.batches.paint.polygon([at(tip + thick, 0), at(tail + thick, -half), at(tail, -half), at(tip, 0)], normal, color);
  }
}

/**
 * Checkered band across the finish, centred on `center`, running sideways to `yaw`. `halfSpan` is how
 * far it reaches to each side; it stops at the roof rim.
 */
export function paintFinishLine(ctx: BuildContext, center: Vec3, yaw: number, halfSpan: number): void {
  const surface = ctx.surfaceAt(center.x, center.z, center.y);
  if (!surface) return;
  const f = yawForward(yaw);
  const r = yawRight(yaw);
  const inner = 0.32;
  const reach = (sign: number): number => {
    // Distance from the centre to the roof rim along the band.
    const limits: number[] = [halfSpan];
    if (Math.abs(r.x) > 0.5) limits.push(sign * r.x > 0 ? surface.max.x - inner - center.x : center.x - surface.min.x - inner);
    else limits.push(sign * r.z > 0 ? surface.max.z - inner - center.z : center.z - surface.min.z - inner);
    return Math.max(0, Math.min(...limits));
  };
  const cell = 0.5;
  const rows = 4;
  const lo = -reach(-1);
  const hi = reach(1);
  const count = Math.ceil((hi - lo) / cell);
  const at = (along: number, across: number): [number, number] => [
    center.x + f.x * along + r.x * across,
    center.z + f.z * along + r.z * across,
  ];
  for (let i = 0; i < count; i++) {
    const a = lo + i * cell;
    const b = Math.min(hi, a + cell);
    for (let j = 0; j < rows; j++) {
      const near = -(rows * cell) / 2 + j * cell;
      const color = (i + j) % 2 === 0 ? PALETTE.vermilion : PALETTE.cap;
      floorPolygon(ctx, [at(near, a), at(near + cell, a), at(near + cell, b), at(near, b)], center.y, color, surface);
    }
  }
}
