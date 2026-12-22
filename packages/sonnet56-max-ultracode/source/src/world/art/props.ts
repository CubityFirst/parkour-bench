/**
 * Decorations from the level's prop list. None of them collide, so they are kept thin, flat or high
 * up: nothing here should look like something the runner can bump into.
 */
import * as THREE from 'three';
import { yawForward, yawRight } from '../../core/math.ts';
import { PALETTE } from '../../render/materials.ts';
import { TILE } from '../../render/textures.ts';
import type { Prop, SolidColor } from '../types.ts';
import type { Point, Uv } from './batch.ts';
import type { BuildContext } from './context.ts';
import { contactShadow } from './decals.ts';
import { addBeam, addBox, addCylinder, addOrientedBox, addSide, box, v3 } from './shapes.ts';

type PropOf<T extends Prop['type']> = Extract<Prop, { type: T }>;

const forwardOf = (yaw: number): THREE.Vector3 => {
  const f = yawForward(yaw);
  return v3(f.x, 0, f.z);
};
const rightOf = (yaw: number): THREE.Vector3 => {
  const r = yawRight(yaw);
  return v3(r.x, 0, r.z);
};
const UP = v3(0, 1, 0);

const pipeStyle: Record<SolidColor, { batch: 'gloss' | 'metal' | 'matte'; color: THREE.Color }> = {
  red: { batch: 'gloss', color: PALETTE.vermilion },
  gray: { batch: 'metal', color: PALETTE.steel },
  white: { batch: 'matte', color: PALETTE.cap },
  dark: { batch: 'metal', color: PALETTE.darkGray },
};

/** A low round pipe run with flanged joints, U-clamp stanchions and elbows down into the roof. */
export function addPipe(ctx: BuildContext, prop: PropOf<'pipe'>): void {
  const { batch, color } = pipeStyle[prop.color];
  const target = ctx.batches[batch];
  const from = v3(prop.from.x, prop.from.y, prop.from.z);
  const to = v3(prop.to.x, prop.to.y, prop.to.z);
  const axis = new THREE.Vector3().subVectors(to, from);
  const length = axis.length();
  if (length < 0.01) return;
  axis.divideScalar(length);
  const r = prop.radius;
  addCylinder(target, from, to, r, color, { segments: 12 });
  const collar = (t: number, radius: number, width: number, tone: THREE.Color, into = target): void => {
    const c = from.clone().addScaledVector(axis, t);
    addCylinder(into, c.clone().addScaledVector(axis, -width / 2), c.clone().addScaledVector(axis, width / 2), radius, tone, { segments: 12 });
  };
  const shade = color.clone().multiplyScalar(0.78);
  collar(0.05, r * 1.34, 0.1, shade);
  collar(length - 0.05, r * 1.34, 0.1, shade);
  const joints = Math.floor(length / 3);
  for (let i = 1; i <= joints; i++) collar((length * i) / (joints + 1), r * 1.22, 0.07, shade);

  // Stanchions wherever there is something underneath to stand on.
  const stands = Math.max(2, Math.round(length / 2.6) + 1);
  for (let i = 0; i < stands; i++) {
    const t = 0.35 + ((length - 0.7) * i) / (stands - 1);
    const p = from.clone().addScaledVector(axis, t);
    const support = ctx.supportUnder(p.x, p.z, p.y - r, 1.6);
    if (!support) continue;
    const floor = support.max.y;
    if (p.y - r - floor < 0.01) continue;
    addBox(ctx.batches.metal, box(p.x - 0.04, floor, p.z - 0.04, p.x + 0.04, p.y - r, p.z + 0.04), PALETTE.darkGray);
    addBox(ctx.batches.metal, box(p.x - 0.11, floor, p.z - 0.11, p.x + 0.11, floor + 0.025, p.z + 0.11), PALETTE.darkGray);
    collar(t, r + 0.022, 0.09, PALETTE.steel, ctx.batches.metal);
  }
  // Turn down into the roof at the ends of a low run.
  for (const end of [from, to]) {
    const support = ctx.supportUnder(end.x, end.z, end.y, 0.8);
    if (!support || end.y - support.max.y > 0.7) continue;
    addCylinder(target, v3(end.x, support.max.y, end.z), end, r, color, { segments: 12 });
    addCylinder(target, v3(end.x, support.max.y, end.z), v3(end.x, support.max.y + 0.06, end.z), r * 1.4, shade, { segments: 12 });
  }
}

export function addAntenna(ctx: BuildContext, prop: PropOf<'antenna'>): void {
  const { x, y, z } = prop.pos;
  const red = prop.color === 'red';
  const batch = red ? ctx.batches.gloss : ctx.batches.metal;
  const color = red ? PALETTE.vermilion : PALETTE.steel;
  const h = prop.height;
  const radius = (t: number): number => 0.085 - 0.055 * t;
  const sections = red ? 5 : 1;
  for (let i = 0; i < sections; i++) {
    const a = i / sections;
    const b = (i + 1) / sections;
    const white = red && i % 2 === 1;
    addCylinder(white ? ctx.batches.matte : batch, v3(x, y + h * a, z), v3(x, y + h * b, z), radius(a), white ? PALETTE.cap : color, {
      segments: 8,
      taper: radius(b) / radius(a),
    });
  }
  for (const [at, half] of [[0.55, 0.6], [0.72, 0.48], [0.9, 0.3]] as const) {
    addCylinder(batch, v3(x - half, y + h * at, z), v3(x + half, y + h * at, z), 0.018, color, { segments: 6 });
    for (const end of [-half, half]) addCylinder(batch, v3(x + end, y + h * at - 0.12, z), v3(x + end, y + h * at + 0.2, z), 0.014, color, { segments: 6 });
  }
  addCylinder(ctx.batches.gloss, v3(x, y + h, z), v3(x, y + h + 0.14, z), 0.06, PALETTE.vermilion, { segments: 8 });
  // A small dish and the foot plate.
  addCylinder(ctx.batches.matte, v3(x + 0.04, y + h * 0.42, z), v3(x + 0.14, y + h * 0.42, z + 0.02), 0.26, PALETTE.cap, { segments: 16, taper: 0.82 });
  addBox(ctx.batches.metal, box(x - 0.22, y, z - 0.22, x + 0.22, y + 0.04, z + 0.22), PALETTE.darkGray);
  addBox(ctx.batches.metal, box(x - 0.14, y + 0.04, z - 0.14, x + 0.14, y + 0.22, z + 0.14), PALETTE.gray);
  contactShadow(ctx, { x0: x - 0.2, x1: x + 0.2, z0: z - 0.2, z1: z + 0.2 }, y, 0.35, 0.3, ctx.surfaceAt(x, z, y));
}

/** Flat floor mesh, like a service hatch over plant. */
export function addGrate(ctx: BuildContext, prop: PropOf<'grate'>): void {
  const { x, y, z } = prop.pos;
  const hw = prop.width / 2;
  const hd = prop.depth / 2;
  const rim = 0.09;
  const h = 0.036;
  const bars = [
    box(x - hw, y, z - hd, x + hw, y + h, z - hd + rim),
    box(x - hw, y, z + hd - rim, x + hw, y + h, z + hd),
    box(x - hw, y, z - hd + rim, x - hw + rim, y + h, z + hd - rim),
    box(x + hw - rim, y, z - hd + rim, x + hw, y + h, z + hd - rim),
  ];
  for (const bar of bars) addBox(ctx.batches.metal, bar, PALETTE.darkGray);
  const inner = box(x - hw + rim, y, z - hd + rim, x + hw - rim, y + h - 0.008, z + hd - rim);
  addSide(ctx.batches.grating, inner, 'top', PALETTE.cap, { tile: [TILE.grating, TILE.grating] });
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    const bx = x + sx * (hw - rim / 2);
    const bz = z + sz * (hd - rim / 2);
    addCylinder(ctx.batches.metal, v3(bx, y + h, bz), v3(bx, y + h + 0.012, bz), 0.025, PALETTE.lightGray, { segments: 8 });
  }
  contactShadow(ctx, { x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd }, y, 0.32, 0.22, ctx.surfaceAt(x, z, y));
}

/** Mushroom vent, ankle height. */
export function addVent(ctx: BuildContext, prop: PropOf<'vent'>): void {
  const { x, y, z } = prop.pos;
  const s = prop.size;
  const metal = ctx.batches.metal;
  addCylinder(metal, v3(x, y, z), v3(x, y + 0.03, z), s * 0.46, PALETTE.gray, { segments: 16 });
  addCylinder(metal, v3(x, y, z), v3(x, y + s * 0.42, z), s * 0.27, PALETTE.steel, { segments: 16 });
  addCylinder(metal, v3(x, y + s * 0.36, z), v3(x, y + s * 0.46, z), s * 0.52, PALETTE.lightGray, { segments: 18 });
  addCylinder(metal, v3(x, y + s * 0.46, z), v3(x, y + s * 0.6, z), s * 0.4, PALETTE.lightGray, { segments: 18, taper: 0.35 });
  contactShadow(ctx, { x0: x - s * 0.3, x1: x + s * 0.3, z0: z - s * 0.3, z1: z + s * 0.3 }, y, 0.4, s * 0.55, ctx.surfaceAt(x, z, y));
}

const SPRING_HEIGHT = 0.56;

/** Tilted vermilion launch ramp. */
export function addSpringboard(ctx: BuildContext, prop: PropOf<'springboard'>): void {
  const f = forwardOf(prop.yaw);
  const r = rightOf(prop.yaw);
  const y0 = prop.pos.y;
  const half = prop.width / 2;
  const length = prop.length;
  const low = 0.014;
  const at = (a: number, b: number, y: number): Point => [
    prop.pos.x + f.x * (a - length / 2) + r.x * b,
    y0 + y,
    prop.pos.z + f.z * (a - length / 2) + r.z * b,
  ];
  const height = (a: number): number => low + ((SPRING_HEIGHT - low) * a) / length;
  const slope = new THREE.Vector3(-f.x * (SPRING_HEIGHT - low), length, -f.z * (SPRING_HEIGHT - low)).normalize();
  const up: Point = [slope.x, slope.y, slope.z];
  const gloss = ctx.batches.gloss;
  gloss.polygon([at(0, -half, low), at(0, half, low), at(length, half, SPRING_HEIGHT), at(length, -half, SPRING_HEIGHT)], up, PALETTE.vermilion);
  const side: Point = [r.x, 0, r.z];
  const sideBack: Point = [-r.x, 0, -r.z];
  gloss.polygon([at(0, half, 0), at(length, half, 0), at(length, half, SPRING_HEIGHT), at(0, half, low)], side, PALETTE.vermilionDeep);
  gloss.polygon([at(0, -half, 0), at(length, -half, 0), at(length, -half, SPRING_HEIGHT), at(0, -half, low)], sideBack, PALETTE.vermilionDeep);
  const front: Point = [f.x, 0, f.z];
  gloss.polygon([at(length, -half, 0), at(length, half, 0), at(length, half, SPRING_HEIGHT), at(length, -half, SPRING_HEIGHT)], front, PALETTE.vermilionDeep);
  // Pale lip on the high edge and along the sides, white chevrons showing the direction.
  const onSlope = (a: number, b: number): Point => {
    const p = at(a, b, height(a));
    return [p[0] + slope.x * 0.008, p[1] + slope.y * 0.008, p[2] + slope.z * 0.008];
  };
  const strip = (a0: number, a1: number, b0: number, b1: number, color: THREE.Color): void => {
    ctx.batches.paint.polygon([onSlope(a0, b0), onSlope(a0, b1), onSlope(a1, b1), onSlope(a1, b0)], up, color);
  };
  strip(length - 0.14, length, -half, half, PALETTE.cap);
  strip(0, length, -half, -half + 0.08, PALETTE.cap);
  strip(0, length, half - 0.08, half, PALETTE.cap);
  const w = Math.min(1.1, half * 0.55);
  for (let i = 0; i < 3; i++) {
    const base = 0.45 + i * 0.72;
    const t = 0.17;
    const tip = base + 0.5;
    ctx.batches.paint.polygon([onSlope(tip, 0), onSlope(base, -w), onSlope(base + t, -w), onSlope(tip + t, 0)], up, PALETTE.cap);
    ctx.batches.paint.polygon([onSlope(tip + t, 0), onSlope(base + t, w), onSlope(base, w), onSlope(tip, 0)], up, PALETTE.cap);
  }
  // Ribbed side braces so it reads as hardware, not paint.
  for (const b of [-half - 0.02, half + 0.02]) {
    for (let i = 1; i <= 3; i++) {
      const a = (length * i) / 3.4;
      const top = at(a, b, height(a) - 0.04);
      const foot = at(a, b, 0);
      addBeam(ctx.batches.metal, v3(...foot), v3(...top), 0.07, PALETTE.darkGray);
    }
  }
  const x0 = prop.pos.x - Math.abs(f.x) * (length / 2) - Math.abs(r.x) * half;
  const x1 = prop.pos.x + Math.abs(f.x) * (length / 2) + Math.abs(r.x) * half;
  const z0 = prop.pos.z - Math.abs(f.z) * (length / 2) - Math.abs(r.z) * half;
  const z1 = prop.pos.z + Math.abs(f.z) * (length / 2) + Math.abs(r.z) * half;
  contactShadow(ctx, { x0, x1, z0, z1 }, y0, 0.2, 0.32, ctx.surfaceAt(prop.pos.x, prop.pos.z, y0));
}

/** A-frame straddling the running line, holding one end of a cable at `height`. */
export function addCableAnchor(ctx: BuildContext, prop: PropOf<'cableAnchor'>): void {
  const r = rightOf(prop.yaw);
  const base = v3(prop.pos.x, prop.pos.y, prop.pos.z);
  // Well above the cable: a runner leaping up into it must not put their eyes through the crossbar.
  const top = prop.height + 0.96;
  const at = (lateral: number, y: number): THREE.Vector3 => base.clone().addScaledVector(r, lateral).addScaledVector(UP, y);
  for (const side of [-1, 1]) {
    addBeam(ctx.batches.metal, at(side * 1.75, 0), at(side * 0.55, top), 0.15, PALETTE.steel);
    addBeam(ctx.batches.metal, at(side * 1.75, 0), at(side * 1.2, top * 0.46), 0.07, PALETTE.gray);
    addBeam(ctx.batches.metal, at(side * 1.15, 0), at(side * 1.19, top * 0.47), 0.07, PALETTE.gray);
    addBox(ctx.batches.matte, box(at(side * 1.75, 0).x - 0.24, prop.pos.y, at(side * 1.75, 0).z - 0.24, at(side * 1.75, 0).x + 0.24, prop.pos.y + 0.06, at(side * 1.75, 0).z + 0.24), PALETTE.dark);
    addBeam(ctx.batches.gloss, at(side * 1.75, 0.06), at(side * (1.75 - (1.2 * 0.55) / top), 0.55), 0.19, PALETTE.vermilion);
    const foot = at(side * 1.75, 0);
    contactShadow(ctx, { x0: foot.x - 0.2, x1: foot.x + 0.2, z0: foot.z - 0.2, z1: foot.z + 0.2 }, prop.pos.y, 0.4, 0.35, ctx.surfaceAt(foot.x, foot.z, prop.pos.y));
  }
  addBeam(ctx.batches.gloss, at(-0.72, top), at(0.72, top), 0.2, PALETTE.vermilion);
  // Hanger and pulley block down to the cable. The eye grazes them on the way in, so they are drawn with
  // the cable and cut away near the lens along with it.
  addBeam(ctx.batches.cable, at(0, top - 0.04), at(0, prop.height + 0.02), 0.08, PALETTE.darkGray);
  addCylinder(ctx.batches.cable, at(-0.09, prop.height), at(0.09, prop.height), 0.085, PALETTE.lightGray, { segments: 14 });
}

/** Truss posts and a banner: FINISH, in vermilion, over the last roof. */
export function addFinishGate(ctx: BuildContext, prop: PropOf<'finishGate'>): void {
  const f = forwardOf(prop.yaw);
  const r = rightOf(prop.yaw);
  const base = v3(prop.pos.x, prop.pos.y, prop.pos.z);
  const half = prop.width / 2;
  const height = 6.3;
  const post = 0.26;
  const at = (lateral: number, ahead: number, y: number): THREE.Vector3 =>
    base.clone().addScaledVector(r, lateral).addScaledVector(f, ahead).addScaledVector(UP, y);
  const gloss = ctx.batches.gloss;
  for (const side of [-1, 1]) {
    const c = side * half;
    for (const dl of [-post, post]) {
      for (const da of [-post, post]) addBeam(gloss, at(c + dl, da, 0), at(c + dl, da, height), 0.08, PALETTE.vermilion);
    }
    for (let i = 0; i < 5; i++) {
      const y = 0.1 + i * 1.22;
      const y1 = y + 1.22;
      for (const da of [-post, post]) {
        addBeam(gloss, at(c - post, da, y), at(c + post, da, y), 0.05, PALETTE.vermilion);
        addBeam(gloss, at(c - post, da, y), at(c + post, da, Math.min(y1, height)), 0.045, PALETTE.vermilion);
      }
      for (const dl of [-post, post]) {
        addBeam(gloss, at(c + dl, -post, y), at(c + dl, post, y), 0.05, PALETTE.vermilion);
        addBeam(gloss, at(c + dl, -post, y), at(c + dl, post, Math.min(y1, height)), 0.045, PALETTE.vermilion);
      }
    }
    const foot = at(c, 0, 0);
    addOrientedBox(ctx.batches.matte, v3(foot.x, foot.y + 0.05, foot.z), r, UP, f, [0.5, 0.05, 0.5], PALETTE.dark);
    contactShadow(ctx, { x0: foot.x - 0.5, x1: foot.x + 0.5, z0: foot.z - 0.5, z1: foot.z + 0.5 }, prop.pos.y, 0.45, 0.6, ctx.surfaceAt(foot.x, foot.z, prop.pos.y));
    addOrientedBox(ctx.batches.matte, at(c, 0, height + 0.12), r, UP, f, [0.2, 0.12, 0.2], PALETTE.cap);
  }
  // Top truss.
  for (const da of [-0.14, 0.14]) {
    addBeam(gloss, at(-half, da, height - 0.55), at(half, da, height - 0.55), 0.09, PALETTE.vermilion);
    addBeam(gloss, at(-half, da, height - 0.02), at(half, da, height - 0.02), 0.09, PALETTE.vermilion);
  }
  const bays = Math.round(prop.width / 1.1);
  for (let i = 0; i < bays; i++) {
    const a = -half + (prop.width * i) / bays;
    const b = -half + (prop.width * (i + 1)) / bays;
    addBeam(gloss, at(a, 0, height - 0.55), at((a + b) / 2, 0, height - 0.02), 0.05, PALETTE.vermilion);
    addBeam(gloss, at((a + b) / 2, 0, height - 0.02), at(b, 0, height - 0.55), 0.05, PALETTE.vermilion);
  }
  // Banner, readable from both sides.
  const rect = ctx.materials.textures.signs.finish;
  const y0 = 4.22;
  const y1 = 5.62;
  const inner = half - 0.34;
  const front: Point = [-f.x, 0, -f.z];
  const backN: Point = [f.x, 0, f.z];
  const uvs: Uv[] = [[rect.u0, rect.v0], [rect.u1, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1]];
  const point = (lateral: number, ahead: number, y: number): Point => {
    const p = at(lateral, ahead, y);
    return [p.x, p.y, p.z];
  };
  ctx.batches.signs.polygon([point(-inner, -0.035, y0), point(inner, -0.035, y0), point(inner, -0.035, y1), point(-inner, -0.035, y1)], front, PALETTE.cap, { uvs });
  ctx.batches.signs.polygon([point(inner, 0.035, y0), point(-inner, 0.035, y0), point(-inner, 0.035, y1), point(inner, 0.035, y1)], backN, PALETTE.cap, { uvs });
  for (const y of [y0 - 0.04, y1 + 0.04]) addBeam(ctx.batches.metal, at(-inner, 0, y), at(inner, 0, y), 0.09, PALETTE.darkGray);
}
