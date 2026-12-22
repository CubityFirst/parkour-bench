/**
 * The towers under the course. Facades use world-space UVs so a window is the same size on every
 * building; corner piers hide where the pattern is cut, a bright cornice crisps the roof edge (the
 * single most important cue when judging a jump) and the roof itself is a lightly mottled membrane.
 */
import * as THREE from 'three';
import { PALETTE } from '../../render/materials.ts';
import { TILE } from '../../render/textures.ts';
import type { Solid } from '../types.ts';
import type { Point, Uv } from './batch.ts';
import { addSide, box, sideCorners, type Side } from './shapes.ts';
import type { BuildContext } from './context.ts';

const PIER = 0.55;
const PIER_OUT = 0.03;
const CORNICE = 0.34;
export const CORNICE_OUT = 0.055;
const SHADOW_GAP = 0.07;
/** Width of the bright cap ring on the roof, and of the thin drainage line inside it. */
const CAP_RING = 0.24;
const GUTTER = 0.06;
/** Depth below the roof at which the facade starts darkening toward the street. */
export const FADE_DEPTH = 22;

/** Smooth value noise for roof tone variation (world space, deterministic). */
const noise = (x: number, z: number): number => {
  const hash = (i: number, j: number): number => {
    const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const sx = xf * xf * (3 - 2 * xf);
  const sz = zf * zf * (3 - 2 * zf);
  const a = hash(xi, zi) + (hash(xi + 1, zi) - hash(xi, zi)) * sx;
  const b = hash(xi, zi + 1) + (hash(xi + 1, zi + 1) - hash(xi, zi + 1)) * sx;
  return a + (b - a) * sz;
};

const tints = [new THREE.Color(1, 1, 1), new THREE.Color(0.95, 0.98, 1.02), new THREE.Color(1.03, 1.0, 0.97), new THREE.Color(0.98, 1.0, 1.0)];

function addFacade(ctx: BuildContext, s: Solid, side: 'east' | 'west' | 'south' | 'north', top: number, tint: THREE.Color): void {
  const name = `facade${(s.variant ?? 0) % 4}` as 'facade0';
  const batch = ctx.batches[name];
  const { min, max } = s;
  const horizontal = side === 'south' || side === 'north';
  // Facade stops short of the corner piers so nothing is drawn twice.
  const b = box(
    horizontal ? min.x + PIER : min.x,
    min.y,
    horizontal ? min.z : min.z + PIER,
    horizontal ? max.x - PIER : max.x,
    top,
    horizontal ? max.z : max.z - PIER,
  );
  const [bl, br, tr, tl] = sideCorners(b, side);
  const normal: Point = side === 'south' ? [0, 0, 1] : side === 'north' ? [0, 0, -1] : side === 'east' ? [1, 0, 0] : [-1, 0, 0];
  const right: Point = side === 'south' ? [1, 0, 0] : side === 'north' ? [-1, 0, 0] : side === 'east' ? [0, 0, -1] : [0, 0, 1];
  const along = (p: Point): number => p[0] * right[0] + p[2] * right[2];
  const centre = (along(bl) + along(br)) / 2;
  const uvOf = (p: Point): Uv => [(along(p) - centre) / TILE.facadeU + 0.5, (p[1] - s.max.y) / TILE.facadeV + 1];
  const fadeY = Math.max(min.y, s.max.y - FADE_DEPTH);
  const at = (p: Point, y: number): Point => [p[0], y, p[2]];
  const ml = at(bl, fadeY);
  const mr = at(br, fadeY);
  batch.polygon([bl, br, mr, ml], normal, tint, { uvs: [uvOf(bl), uvOf(br), uvOf(mr), uvOf(ml)], shades: [0.5, 0.5, 1, 1] });
  batch.polygon([ml, mr, tr, tl], normal, tint, { uvs: [uvOf(ml), uvOf(mr), uvOf(tr), uvOf(tl)] });
}

function addPiers(ctx: BuildContext, s: Solid, top: number): void {
  const { min, max } = s;
  const fadeY = Math.max(min.y, s.max.y - FADE_DEPTH);
  const corners: [number, number, number, number][] = [
    [min.x - PIER_OUT, min.x + PIER, min.z - PIER_OUT, min.z + PIER],
    [max.x - PIER, max.x + PIER_OUT, min.z - PIER_OUT, min.z + PIER],
    [min.x - PIER_OUT, min.x + PIER, max.z - PIER, max.z + PIER_OUT],
    [max.x - PIER, max.x + PIER_OUT, max.z - PIER, max.z + PIER_OUT],
  ];
  const color = PALETTE.offWhite;
  for (const [x0, x1, z0, z1] of corners) {
    for (const side of ['east', 'west', 'south', 'north'] as const) {
      // Lower part fades toward the street, upper part is full brightness.
      const low = box(x0, min.y, z0, x1, fadeY, z1);
      const [bl, br, tr, tl] = sideCorners(low, side);
      const normal: Point = side === 'south' ? [0, 0, 1] : side === 'north' ? [0, 0, -1] : side === 'east' ? [1, 0, 0] : [-1, 0, 0];
      ctx.batches.concrete.polygon([bl, br, tr, tl], normal, color, {
        uvs: [uvConcrete(bl, side), uvConcrete(br, side), uvConcrete(tr, side), uvConcrete(tl, side)],
        shades: [0.55, 0.55, 1, 1],
      });
      addSide(ctx.batches.concrete, box(x0, fadeY, z0, x1, top, z1), side, color, { tile: [TILE.concrete, TILE.concrete] });
    }
  }
}

const uvConcrete = (p: Point, side: Side): Uv => [
  (side === 'south' || side === 'north' ? p[0] : p[2]) / TILE.concrete,
  p[1] / TILE.concrete,
];

/** The white edge profile all round the roof, flush with the walking surface. */
function addCornice(ctx: BuildContext, s: Solid): void {
  const { min, max } = s;
  const out = CORNICE_OUT;
  const y1 = max.y;
  const y0 = max.y - CORNICE;
  const bars: [ReturnType<typeof box>, readonly Side[]][] = [
    [box(min.x - out, y0, min.z - out, max.x + out, y1, min.z), ['top', 'bottom', 'north', 'east', 'west']],
    [box(min.x - out, y0, max.z, max.x + out, y1, max.z + out), ['top', 'bottom', 'south', 'east', 'west']],
    [box(min.x - out, y0, min.z, min.x, y1, max.z), ['top', 'bottom', 'west']],
    [box(max.x, y0, min.z, max.x + out, y1, max.z), ['top', 'bottom', 'east']],
  ];
  for (const [b, sides] of bars) {
    // The upright face is a shade down from the top, so the lip of the roof draws a crisp line.
    for (const side of sides) {
      addSide(ctx.batches.matte, b, side, side === 'bottom' ? PALETTE.gray : side === 'top' ? PALETTE.cap : PALETTE.offWhite);
    }
  }
  // Dark shadow gap directly under the cornice, on the facade plane.
  const gap = box(min.x, y0 - SHADOW_GAP, min.z, max.x, y0, max.z);
  for (const side of ['east', 'west', 'south', 'north'] as const) addSide(ctx.batches.matte, gap, side, PALETTE.darkGray);
}

/** Flat ring between two rectangles at height y (the cap strip and gutter line). */
function ring(
  ctx: BuildContext,
  s: Solid,
  inner: number,
  outer: number,
  color: THREE.Color,
): void {
  const { min, max } = s;
  const y = max.y;
  const up: Point = [0, 1, 0];
  const quad = (x0: number, x1: number, z0: number, z1: number): void => {
    ctx.batches.matte.polygon([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], up, color);
  };
  quad(min.x + outer, max.x - outer, min.z + outer, min.z + inner);
  quad(min.x + outer, max.x - outer, max.z - inner, max.z - outer);
  quad(min.x + outer, min.x + inner, min.z + inner, max.z - inner);
  quad(max.x - inner, max.x - outer, min.z + inner, max.z - inner);
}

/** Roof membrane as a coarse grid so vertex colours can break up the texture repeat. */
function addRoof(ctx: BuildContext, s: Solid): void {
  const inset = CAP_RING + GUTTER;
  const x0 = s.min.x + inset;
  const x1 = s.max.x - inset;
  const z0 = s.min.z + inset;
  const z1 = s.max.z - inset;
  const y = s.max.y;
  const nx = Math.max(1, Math.round((x1 - x0) / 2.5));
  const nz = Math.max(1, Math.round((z1 - z0) / 2.5));
  const up: Point = [0, 1, 0];
  const color = new THREE.Color();
  const vertexColor = (x: number, z: number): number => {
    const n = noise(x * 0.13, z * 0.13) * 0.65 + noise(x * 0.41 + 7, z * 0.41) * 0.35;
    // Slightly darker near the edges, where dirt settles.
    const edge = Math.min(x - x0, x1 - x, z - z0, z1 - z);
    return 0.9 + n * 0.12 - Math.max(0, 1 - edge / 1.2) * 0.05;
  };
  color.setRGB(1, 1, 1);
  for (let i = 0; i < nx; i++) {
    const xa = x0 + ((x1 - x0) * i) / nx;
    const xb = x0 + ((x1 - x0) * (i + 1)) / nx;
    for (let j = 0; j < nz; j++) {
      const za = z0 + ((z1 - z0) * j) / nz;
      const zb = z0 + ((z1 - z0) * (j + 1)) / nz;
      const points: Point[] = [[xa, y, za], [xb, y, za], [xb, y, zb], [xa, y, zb]];
      ctx.batches.roof.polygon(points, up, color, {
        uvs: points.map((p): Uv => [p[0] / TILE.roof, -p[2] / TILE.roof]),
        shades: points.map((p) => vertexColor(p[0], p[2])),
      });
    }
  }
}

export function addBuilding(ctx: BuildContext, s: Solid): void {
  const top = s.max.y - CORNICE - SHADOW_GAP;
  const tint = tints[(s.id * 7) % tints.length];
  for (const side of ['east', 'west', 'south', 'north'] as const) addFacade(ctx, s, side, top, tint);
  addPiers(ctx, s, top);
  addCornice(ctx, s);
  ring(ctx, s, CAP_RING, 0, PALETTE.cap);
  ring(ctx, s, CAP_RING + GUTTER, CAP_RING, PALETTE.gray);
  addRoof(ctx, s);
}
