/**
 * Every non-building solid. The visible surface of each follows its collision box; only small trim
 * (ribs, caps, fan guards) sticks out by a few centimetres, never into the running line.
 */
import * as THREE from 'three';
import { PALETTE } from '../../render/materials.ts';
import { type AtlasRect, TILE } from '../../render/textures.ts';
import type { Face, Solid } from '../types.ts';
import type { Point, Uv } from './batch.ts';
import { CORNICE_OUT, FADE_DEPTH } from './buildings.ts';
import type { BuildContext } from './context.ts';
import { contactShadow } from './decals.ts';
import { addBeam, addCylinder, addRing, addSide, addBox, box, FRAME, type Aabb, type Side, v3 } from './shapes.ts';

const roofOf = (ctx: BuildContext, s: Solid): Solid | null =>
  ctx.surfaceAt((s.min.x + s.max.x) / 2, (s.min.z + s.max.z) / 2, s.min.y);

const shadowFor = (ctx: BuildContext, s: Solid, strength: number, spread: number): void => {
  const roof = roofOf(ctx, s);
  if (roof) contactShadow(ctx, { x0: s.min.x, x1: s.max.x, z0: s.min.z, z1: s.max.z }, s.min.y, strength, spread, roof);
};

const size = (s: Solid): { x: number; y: number; z: number } => ({
  x: s.max.x - s.min.x,
  y: s.max.y - s.min.y,
  z: s.max.z - s.min.z,
});

/** Grow (positive) or shrink the box in x and z. */
const grow = (b: Aabb, dx: number, dz: number = dx): Aabb =>
  box(b.min.x - dx, b.min.y, b.min.z - dz, b.max.x + dx, b.max.y, b.max.z + dz);

const slice = (b: Aabb, y0: number, y1: number): Aabb => box(b.min.x, y0, b.min.z, b.max.x, y1, b.max.z);

/** A rectangle in the plane of a vertical face: `a` runs to the viewer's right from the face centre. */
interface FaceFrame {
  origin: Point;
  right: Point;
  normal: Point;
}

const faceFrame = (b: Aabb, face: Face): FaceFrame => {
  const { right, normal } = FRAME[face];
  const origin: Point = [(b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2];
  if (face === 'north') origin[2] = b.min.z;
  else if (face === 'south') origin[2] = b.max.z;
  else if (face === 'east') origin[0] = b.max.x;
  else origin[0] = b.min.x;
  return { origin, right, normal };
};

const onFace = (f: FaceFrame, a: number, y: number, depth: number): Point => [
  f.origin[0] + f.right[0] * a + f.normal[0] * depth,
  f.origin[1] + y,
  f.origin[2] + f.right[2] * a + f.normal[2] * depth,
];

/** A flat rectangle held `depth` metres off a face. */
function faceQuad(
  ctx: BuildContext,
  batch: 'matte' | 'gloss' | 'metal' | 'signs' | 'louvre' | 'concrete' | 'hazard',
  f: FaceFrame,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  depth: number,
  color: THREE.Color,
  rect?: AtlasRect,
  tile?: number,
): void {
  const points: Point[] = [onFace(f, a0, y0, depth), onFace(f, a1, y0, depth), onFace(f, a1, y1, depth), onFace(f, a0, y1, depth)];
  let uvs: Uv[] | undefined;
  if (rect) uvs = [[rect.u0, rect.v0], [rect.u1, rect.v0], [rect.u1, rect.v1], [rect.u0, rect.v1]];
  else if (tile) uvs = [[a0 / tile, y0 / tile], [a1 / tile, y0 / tile], [a1 / tile, y1 / tile], [a0 / tile, y1 / tile]];
  ctx.batches[batch].polygon(points, f.normal, color, { uvs });
}

/** A box standing proud of a face, between depths d0 and d1. */
function faceBox(
  ctx: BuildContext,
  batch: 'matte' | 'gloss' | 'metal',
  f: FaceFrame,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  d0: number,
  d1: number,
  color: THREE.Color,
): void {
  const p = onFace(f, a0, y0, d0);
  const q = onFace(f, a1, y1, d1);
  addBox(
    ctx.batches[batch],
    box(Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.min(p[2], q[2]), Math.max(p[0], q[0]), Math.max(p[1], q[1]), Math.max(p[2], q[2])),
    color,
    { skip: [] },
  );
}

// ---------------------------------------------------------------------------------------------
// Parapet
// ---------------------------------------------------------------------------------------------

export function addParapet(ctx: BuildContext, s: Solid): void {
  const d = size(s);
  const alongX = d.x >= d.z;
  const body = grow(slice(s, s.min.y, s.max.y - 0.07), alongX ? 0 : -0.02, alongX ? -0.02 : 0);
  addBox(ctx.batches.matte, body, PALETTE.offWhite, { base: { shade: 0.8, height: 0.12 } });
  // Coping stones with thin joints.
  const length = alongX ? d.x : d.z;
  const count = Math.max(1, Math.round(length / 2.2));
  const step = length / count;
  for (let i = 0; i < count; i++) {
    const a = i * step + (i === 0 ? 0 : 0.008);
    const b = (i + 1) * step - (i === count - 1 ? 0 : 0.008);
    const stone = alongX
      ? box(s.min.x + a, s.max.y - 0.07, s.min.z - 0.03, s.min.x + b, s.max.y, s.max.z + 0.03)
      : box(s.min.x - 0.03, s.max.y - 0.07, s.min.z + a, s.max.x + 0.03, s.max.y, s.min.z + b);
    addBox(ctx.batches.matte, stone, PALETTE.cap, { skip: [] });
  }
  shadowFor(ctx, s, 0.22, 0.3);
}

// ---------------------------------------------------------------------------------------------
// Ducts
// ---------------------------------------------------------------------------------------------

/** Extrude a cross-section (across, up) along the duct axis with flat-shaded faces and end caps. */
function extrude(
  ctx: BuildContext,
  batch: 'gloss' | 'metal' | 'matte',
  s: Solid,
  alongX: boolean,
  profile: [number, number][],
  t0: number,
  t1: number,
  color: THREE.Color,
): void {
  const target = ctx.batches[batch];
  const at = (t: number, u: number, v: number): Point =>
    alongX ? [s.min.x + t, s.min.y + v, s.min.z + u] : [s.min.x + u, s.min.y + v, s.min.z + t];
  for (let i = 0; i < profile.length - 1; i++) {
    const [u0, v0] = profile[i];
    const [u1, v1] = profile[i + 1];
    const du = u1 - u0;
    const dv = v1 - v0;
    const length = Math.hypot(du, dv) || 1;
    const nu = dv / length;
    const nv = -du / length;
    const normal: Point = alongX ? [0, nv, nu] : [nu, nv, 0];
    target.polygon([at(t0, u0, v0), at(t1, u0, v0), at(t1, u1, v1), at(t0, u1, v1)], normal, color);
  }
  const axis: Point = alongX ? [1, 0, 0] : [0, 0, 1];
  const back: Point = alongX ? [-1, 0, 0] : [0, 0, -1];
  target.polygon(profile.map(([u, v]) => at(t0, u, v)), back, color);
  target.polygon(profile.map(([u, v]) => at(t1, u, v)), axis, color);
}

export function addDuct(ctx: BuildContext, s: Solid): void {
  const d = size(s);
  const alongX = d.x >= d.z;
  const length = alongX ? d.x : d.z;
  const w = alongX ? d.z : d.x;
  const h = d.y;
  const red = s.color === 'red';
  const batch = red ? 'gloss' : 'metal';
  const color = red ? PALETTE.vermilion : PALETTE.steel;
  const chamfer = Math.min(0.075, h / 5, w / 4);
  const base = 0.07;
  const profile: [number, number][] = [
    [0, base],
    [w, base],
    [w, h - chamfer],
    [w - chamfer, h],
    [chamfer, h],
    [0, h - chamfer],
    [0, base],
  ];
  extrude(ctx, batch, s, alongX, profile, 0.014, length - 0.014, color);
  // Joint ribs.
  const k = 0.024;
  const rib: [number, number][] = [
    [-k, base - 0.01],
    [w + k, base - 0.01],
    [w + k, h - chamfer + k * 0.4],
    [w - chamfer + k * 0.4, h + k],
    [chamfer - k * 0.4, h + k],
    [-k, h - chamfer + k * 0.4],
    [-k, base - 0.01],
  ];
  const ribColor = color.clone().multiplyScalar(red ? 0.82 : 0.78);
  const spacing = 1.6;
  const ribs = Math.floor(length / spacing);
  for (let i = 0; i <= ribs; i++) {
    const t = Math.min(length - 0.1, 0.06 + i * ((length - 0.12) / Math.max(1, ribs)));
    extrude(ctx, batch, s, alongX, rib, t - 0.04, t + 0.04, ribColor);
  }
  // Dark saddle plinth.
  const plinth = grow(slice(s, s.min.y, s.min.y + base), alongX ? -0.03 : -0.045, alongX ? -0.045 : -0.03);
  addBox(ctx.batches.matte, plinth, PALETTE.dark);
  shadowFor(ctx, s, 0.46, 0.42);
}

// ---------------------------------------------------------------------------------------------
// Slide gates and their posts
// ---------------------------------------------------------------------------------------------

const BAND = 0.62;

/** Sheet-metal faces, with the panel grid centred on the face and starting at height `from`. */
function sheetSide(ctx: BuildContext, b: Aabb, side: Side, color: THREE.Color, from: number): void {
  const { right } = FRAME[side];
  const centre = ((b.min.x + b.max.x) / 2) * right[0] + ((b.min.z + b.max.z) / 2) * right[2];
  addSide(ctx.batches.sheet, b, side, color, {
    tile: [TILE.sheet, TILE.sheet],
    offset: [-centre / TILE.sheet, -from / TILE.sheet],
  });
}

export function addGate(ctx: BuildContext, s: Solid): void {
  const d = size(s);
  const runX = d.x < d.z; // the runner passes along the shorter horizontal axis
  const span = runX ? d.z : d.x;
  const entries: Side[] = runX ? ['west', 'east'] : ['north', 'south'];
  const ends: Side[] = runX ? ['north', 'south'] : ['west', 'east'];
  const bottom = s.min.y;
  const top = s.max.y;
  const white = PALETTE.cap;
  const panelFrom = bottom + BAND + 0.09;

  // A panelled duct ceiling: the stripes stay on the entry lips, where they warn without filling the view.
  addSide(ctx.batches.sheet, s, 'bottom', PALETTE.white, { tile: [TILE.sheet, TILE.sheet] });
  addSide(ctx.batches.matte, s, 'top', PALETTE.lightGray);
  for (const side of ends) sheetSide(ctx, s, side, PALETTE.white, panelFrom);
  for (const side of entries) {
    addSide(ctx.batches.hazard, slice(s, bottom, bottom + BAND), side, white, {
      tile: [TILE.hazardU, TILE.hazardV],
      offset: [0, -bottom / TILE.hazardV],
    });
    addSide(ctx.batches.matte, slice(s, bottom + BAND, panelFrom), side, PALETTE.dark);
    sheetSide(ctx, slice(s, panelFrom, top), side, PALETTE.white, panelFrom);
  }

  const signs = Math.max(1, Math.round(span / 9));
  const signW = 1.75;
  const centres: number[] = [];
  for (let i = 0; i < signs; i++) centres.push(-span / 2 + (span * (i + 0.5)) / signs);
  for (const side of entries) {
    const f = faceFrame(s, side as Face);
    f.origin[1] = bottom;
    for (const a of centres) {
      faceBox(ctx, 'matte', f, a - signW / 2 - 0.07, a + signW / 2 + 0.07, 0.8, 1.54, 0, 0.03, PALETTE.darkGray);
      faceQuad(ctx, 'signs', f, a - signW / 2, a + signW / 2, 0.85, 1.51, 0.042, white, ctx.materials.textures.signs.slide);
    }
    // Louvred intakes in the gaps between the signs.
    for (let i = 0; i <= signs; i++) {
      const a = -span / 2 + (span * i) / signs;
      const clamped = Math.max(-span / 2 + 1.3, Math.min(span / 2 - 1.3, a));
      if (centres.some((c) => Math.abs(c - clamped) < signW / 2 + 1.1)) continue;
      faceBox(ctx, 'metal', f, clamped - 1.02, clamped + 1.02, 1.78, 3.02, 0, 0.022, PALETTE.steel);
      faceQuad(ctx, 'louvre', f, clamped - 0.92, clamped + 0.92, 1.88, 2.92, 0.034, PALETTE.white, undefined, TILE.louvre);
    }
    // A cable tray along the top of the face, and small red warning lamps.
    faceBox(ctx, 'metal', f, -span / 2 + 0.2, span / 2 - 0.2, top - bottom - 0.62, top - bottom - 0.5, 0, 0.045, PALETTE.darkGray);
    for (const a of [-span / 2 + 0.45, span / 2 - 0.45]) {
      faceBox(ctx, 'matte', f, a - 0.13, a + 0.13, 0.78, 1.0, 0, 0.05, PALETTE.dark);
      faceBox(ctx, 'gloss', f, a - 0.09, a + 0.09, 0.82, 0.96, 0.05, 0.085, PALETTE.vermilion);
    }
  }

  // Heavy flange collars every two panels, and a rim round the top.
  const collar = TILE.sheet * 2;
  const reach = Math.floor((span / 2 - 0.4) / collar);
  for (let i = -reach; i <= reach; i++) {
    const a = i * collar;
    for (const side of entries) {
      const f = faceFrame(s, side as Face);
      f.origin[1] = bottom;
      if (centres.some((c) => Math.abs(c - a) < signW / 2 + 0.16)) continue;
      faceBox(ctx, 'metal', f, a - 0.07, a + 0.07, BAND + 0.09, top - bottom, 0, 0.034, PALETTE.lightGray);
    }
    const mid = runX ? (s.min.z + s.max.z) / 2 + a : (s.min.x + s.max.x) / 2 + a;
    const across = runX
      ? box(s.min.x, top - 0.02, mid - 0.07, s.max.x, top + 0.034, mid + 0.07)
      : box(mid - 0.07, top - 0.02, s.min.z, mid + 0.07, top + 0.034, s.max.z);
    addBox(ctx.batches.metal, across, PALETTE.lightGray);
  }
  const rim = slice(s, top - 0.14, top);
  for (const side of [...entries, ...ends]) {
    const f = faceFrame(rim, side as Face);
    const half = side === 'north' || side === 'south' ? d.x / 2 : d.z / 2;
    faceBox(ctx, 'metal', f, -half - 0.02, half + 0.02, 0, 0.14, 0, 0.032, PALETTE.steel);
  }
  // A dark recess line where the block meets the passage.
  for (const side of entries) {
    const f = faceFrame(s, side as Face);
    f.origin[1] = bottom;
    const half = span / 2;
    faceBox(ctx, 'matte', f, -half, half, 0, 0.05, 0, 0.012, PALETTE.dark);
  }
}

/** Gate legs: a steel side frame running along the direction of travel. */
export function addPost(ctx: BuildContext, s: Solid): void {
  const d = size(s);
  const alongX = d.x >= d.z;
  const length = alongX ? d.x : d.z;
  const inner = box(s.min.x + 0.006, s.min.y, s.min.z + 0.006, s.max.x - 0.006, s.max.y, s.max.z - 0.006);
  const sides: Side[] = alongX ? ['north', 'south'] : ['west', 'east'];
  const ends: Side[] = alongX ? ['west', 'east'] : ['north', 'south'];
  for (const side of sides) {
    addSide(ctx.batches.sheet, inner, side, PALETTE.lightGray, { tile: [TILE.sheet, TILE.sheet], base: { shade: 0.7, height: 0.3 } });
  }
  for (const side of ends) {
    addSide(ctx.batches.hazard, inner, side, PALETTE.cap, { tile: [TILE.hazardU, TILE.hazardV] });
  }
  const ribs = Math.max(1, Math.round(length / 1.2));
  for (const side of sides) {
    const f = faceFrame(inner, side as Face);
    const half = length / 2 - 0.006;
    for (let i = 0; i <= ribs; i++) {
      const a = Math.max(-half + 0.06, Math.min(half - 0.06, -half + (2 * half * i) / ribs));
      faceBox(ctx, 'metal', f, a - 0.055, a + 0.055, 0, d.y, 0, 0.024, PALETTE.steel);
    }
    faceBox(ctx, 'matte', f, -half, half, 0, 0.1, 0, 0.016, PALETTE.dark);
    faceBox(ctx, 'gloss', f, -half, half, 0.44, 0.56, 0, 0.03, PALETTE.vermilion);
    faceBox(ctx, 'metal', f, -half, half, d.y - 0.07, d.y, 0, 0.028, PALETTE.lightGray);
  }
  shadowFor(ctx, s, 0.4, 0.35);
}

// ---------------------------------------------------------------------------------------------
// Air conditioning units
// ---------------------------------------------------------------------------------------------

export function addUnit(ctx: BuildContext, s: Solid): void {
  const d = size(s);
  const red = s.color === 'red';
  const trim = red ? PALETTE.vermilion : PALETTE.lightGray;
  const trimBatch = red ? 'gloss' : 'metal';
  const tint = red ? PALETTE.vermilion.clone().multiplyScalar(1.45) : PALETTE.white;
  const y0 = s.min.y + 0.13;
  const y1 = s.max.y - 0.1;

  for (const side of ['east', 'west', 'south', 'north'] as const) {
    addSide(ctx.batches.louvre, slice(s, y0, y1), side, tint, {
      tile: [TILE.louvre, TILE.louvre],
      offset: [0, -y0 / TILE.louvre],
      base: { shade: 0.75, height: 0.2 },
    });
  }
  addBox(ctx.batches.matte, grow(slice(s, s.min.y, y0), -0.03), PALETTE.dark);
  addBox(ctx.batches[trimBatch], grow(slice(s, y1, s.max.y), 0.022), trim, {
    skip: [],
    topColor: red ? PALETTE.vermilion : PALETTE.offWhite,
  });
  // Corner posts and panel seams.
  const posts: [number, number][] = [[s.min.x, s.min.z], [s.max.x, s.min.z], [s.min.x, s.max.z], [s.max.x, s.max.z]];
  for (const [x, z] of posts) {
    const px = x === s.min.x ? x - 0.012 : x - 0.09;
    const pz = z === s.min.z ? z - 0.012 : z - 0.09;
    addBox(ctx.batches[trimBatch], box(px, y0, pz, px + 0.102, y1, pz + 0.102), trim);
  }
  const seam = (side: Side, length: number): void => {
    const count = Math.max(0, Math.round(length / 1.5) - 1);
    const f = faceFrame(s, side as Face);
    for (let i = 1; i <= count; i++) {
      const a = -length / 2 + (length * i) / (count + 1);
      faceBox(ctx, trimBatch, f, a - 0.035, a + 0.035, 0.13, d.y - 0.1, 0, 0.016, trim);
    }
  };
  seam('north', d.x);
  seam('south', d.x);
  seam('east', d.z);
  seam('west', d.z);
  // A service hatch with a red pull handle on the longer side facing south or east.
  const hatchSide: Face = d.x >= d.z ? 'south' : 'east';
  const hatch = faceFrame(s, hatchSide);
  const off = (d.x >= d.z ? d.x : d.z) * 0.28;
  faceQuad(ctx, 'matte', hatch, off - 0.34, off + 0.34, y0 - s.min.y + 0.12, d.y - 0.22, 0.02, red ? PALETTE.vermilionDeep : PALETTE.offWhite);
  faceBox(ctx, 'metal', hatch, off + 0.2, off + 0.24, d.y * 0.42, d.y * 0.62, 0.02, 0.05, PALETTE.darkGray);

  // Fans on top.
  const long = Math.max(d.x, d.z);
  const short = Math.min(d.x, d.z);
  const count = Math.max(1, Math.floor(long / 1.8));
  const fan = Math.min(short * 0.82, (long / count) * 0.86, 1.7);
  const cx = (s.min.x + s.max.x) / 2;
  const cz = (s.min.z + s.max.z) / 2;
  const alongX = d.x >= d.z;
  for (let i = 0; i < count; i++) {
    const a = -long / 2 + (long * (i + 0.5)) / count;
    const x = cx + (alongX ? a : 0);
    const z = cz + (alongX ? 0 : a);
    const h = fan / 2;
    const y = s.max.y + 0.006;
    ctx.batches.fan.polygon(
      [[x - h, y, z + h], [x + h, y, z + h], [x + h, y, z - h], [x - h, y, z - h]],
      [0, 1, 0],
      PALETTE.cap,
      { uvs: [[0, 0], [1, 0], [1, 1], [0, 1]] },
    );
    addRing(ctx.batches.metal, v3(x, s.max.y + 0.02, z), h * 0.95, 0.028, PALETTE.steel);
  }
  // Pressed seams on the lid: an inset lip and a joint between neighbouring fans.
  const seamColor = red ? PALETTE.vermilionDeep : PALETTE.lightGray;
  const lip = 0.05;
  const lid = (x0: number, z0: number, x1: number, z1: number): void =>
    addBox(ctx.batches[trimBatch], box(x0, s.max.y, z0, x1, s.max.y + 0.012, z1), seamColor);
  lid(s.min.x + lip, s.min.z + lip, s.max.x - lip, s.min.z + lip + 0.03);
  lid(s.min.x + lip, s.max.z - lip - 0.03, s.max.x - lip, s.max.z - lip);
  lid(s.min.x + lip, s.min.z + lip + 0.03, s.min.x + lip + 0.03, s.max.z - lip - 0.03);
  lid(s.max.x - lip - 0.03, s.min.z + lip + 0.03, s.max.x - lip, s.max.z - lip - 0.03);
  for (let i = 1; i < count; i++) {
    const a = -long / 2 + (long * i) / count;
    if (alongX) lid(cx + a - 0.018, s.min.z + lip + 0.03, cx + a + 0.018, s.max.z - lip - 0.03);
    else lid(s.min.x + lip + 0.03, cz + a - 0.018, s.max.x - lip - 0.03, cz + a + 0.018);
  }
  shadowFor(ctx, s, 0.5, 0.55);
}

// ---------------------------------------------------------------------------------------------
// Walls
// ---------------------------------------------------------------------------------------------

export function addWall(ctx: BuildContext, s: Solid): void {
  const red = s.color === 'red';
  const cap = 0.16;
  const beam = 0.55;
  const tile: [number, number] = red ? [TILE.wallRun, TILE.wallRun] : [TILE.concrete, TILE.concrete];
  const batch = red ? ctx.batches.wallRun : ctx.batches.concrete;
  const face = slice(s, s.min.y + beam, s.max.y - cap);
  // Slabs that stand on the street sink into the same shade as the towers beside them.
  const depth = s.max.y - FADE_DEPTH - face.min.y;
  const base = depth > 0 ? { shade: 0.5, height: depth } : undefined;
  for (const side of ['east', 'west', 'south', 'north'] as const) {
    addSide(batch, face, side, PALETTE.cap, { tile, base });
  }
  addBox(ctx.batches.matte, grow(slice(s, s.max.y - cap, s.max.y), 0.05), PALETTE.cap, { skip: [] });
  addBox(ctx.batches.metal, grow(slice(s, s.min.y, s.min.y + beam), 0.04), PALETTE.darkGray, { skip: [] });
}

// ---------------------------------------------------------------------------------------------
// Billboards
// ---------------------------------------------------------------------------------------------

export function addBillboard(ctx: BuildContext, s: Solid): void {
  const face: Face = s.face ?? 'south';
  const d = size(s);
  const horizontal = face === 'north' || face === 'south';
  const width = horizontal ? d.x : d.z;
  const height = d.y;
  const f = faceFrame(s, face);
  const frame = 0.24;
  const half = width / 2;
  const rect = ctx.materials.textures.signs.billboards[(s.variant ?? 0) % 3];
  faceQuad(ctx, 'signs', f, -half + frame, half - frame, frame, height - frame, 0.002, PALETTE.cap, rect);
  const bar = (a0: number, a1: number, y0: number, y1: number): void =>
    faceBox(ctx, 'metal', f, a0, a1, y0, y1, -0.02, 0.07, PALETTE.darkGray);
  bar(-half, half, 0, frame);
  bar(-half, half, height - frame, height);
  bar(-half, -half + frame, frame, height - frame);
  bar(half - frame, half, frame, height - frame);

  // Structural back and edges.
  const back: Face = face === 'north' ? 'south' : face === 'south' ? 'north' : face === 'east' ? 'west' : 'east';
  addSide(ctx.batches.metal, s, back, PALETTE.gray);
  addSide(ctx.batches.metal, s, 'top', PALETTE.lightGray);
  const ends: Side[] = horizontal ? ['east', 'west'] : ['north', 'south'];
  for (const side of ends) addSide(ctx.batches.metal, s, side, PALETTE.gray);
  const bf = faceFrame(s, back);
  const columns = Math.max(2, Math.round(width / 3.5));
  for (let i = 0; i <= columns; i++) {
    const a = Math.max(-half + 0.1, Math.min(half - 0.1, -half + (width * i) / columns));
    faceBox(ctx, 'metal', bf, a - 0.08, a + 0.08, 0, height, 0, 0.09, PALETTE.darkGray);
  }
  for (const y of [0.4, height / 2, height - 0.5]) faceBox(ctx, 'metal', bf, -half, half, y, y + 0.14, 0, 0.11, PALETTE.darkGray);

  // Lamps reaching out over the artwork.
  const lamps = Math.max(2, Math.round(width / 5));
  for (let i = 0; i < lamps; i++) {
    const a = -half + (width * (i + 0.5)) / lamps;
    faceBox(ctx, 'metal', f, a - 0.04, a + 0.04, height - 0.02, height + 0.06, -0.1, 0.45, PALETTE.darkGray);
    faceBox(ctx, 'matte', f, a - 0.26, a + 0.26, height - 0.02, height + 0.1, 0.4, 0.62, PALETTE.cap);
  }

  // Braces down to whatever carries it, below roof level.
  for (let i = 0; i < 3; i++) {
    const a = -half + width * (0.15 + i * 0.35);
    const from = onFace(f, a, 0.05, -(horizontal ? d.z : d.x) * 0.85);
    const to = onFace(f, a, -1.6, 0.02);
    addBeam(ctx.batches.metal, v3(...from), v3(...to), 0.12, PALETTE.darkGray);
  }
  shadowFor(ctx, s, 0.3, 0.5);
}

// ---------------------------------------------------------------------------------------------
// Roof access huts
// ---------------------------------------------------------------------------------------------

export function addStairhouse(ctx: BuildContext, s: Solid): void {
  const face: Face = s.face ?? 'south';
  const d = size(s);
  const capH = 0.18;
  for (const side of ['east', 'west', 'south', 'north'] as const) {
    addSide(ctx.batches.concrete, slice(s, s.min.y, s.max.y - capH), side, PALETTE.white, {
      tile: [TILE.concrete, TILE.concrete],
      offset: [0, -s.min.y / TILE.concrete],
      base: { shade: 0.68, height: 0.45 },
    });
  }
  addBox(ctx.batches.matte, grow(slice(s, s.max.y - capH, s.max.y), 0.07), PALETTE.cap, { skip: [] });

  const f = faceFrame(s, face);
  const w = 1.2;
  const h = 2.3;
  const frame = 0.09;
  faceBox(ctx, 'matte', f, -w / 2 - frame, -w / 2, 0, h + frame, 0, 0.05, PALETTE.darkGray);
  faceBox(ctx, 'matte', f, w / 2, w / 2 + frame, 0, h + frame, 0, 0.05, PALETTE.darkGray);
  faceBox(ctx, 'matte', f, -w / 2, w / 2, h, h + frame, 0, 0.05, PALETTE.darkGray);
  faceQuad(ctx, 'gloss', f, -w / 2, w / 2, 0.02, h, 0.012, PALETTE.vermilion);
  // Two raised panel outlines.
  for (const [y0, y1] of [[0.34, 1.02], [1.14, 2.14]] as const) {
    faceQuad(ctx, 'gloss', f, -w / 2 + 0.13, w / 2 - 0.13, y0, y1, 0.015, PALETTE.vermilionDeep);
    faceQuad(ctx, 'gloss', f, -w / 2 + 0.17, w / 2 - 0.17, y0 + 0.04, y1 - 0.04, 0.018, PALETTE.vermilion);
  }
  faceQuad(ctx, 'matte', f, -0.11, 0.11, 1.36, 1.94, 0.022, PALETTE.dark);
  faceQuad(ctx, 'metal', f, -0.085, -0.02, 1.4, 1.9, 0.025, PALETTE.steel);
  faceBox(ctx, 'metal', f, w / 2 - 0.26, w / 2 - 0.1, 1.04, 1.09, 0.012, 0.085, PALETTE.steel);
  faceQuad(ctx, 'metal', f, -w / 2 + 0.08, w / 2 - 0.08, 0.06, 0.28, 0.02, PALETTE.steel);
  faceBox(ctx, 'matte', f, -0.22, 0.22, h + 0.24, h + 0.38, 0, 0.16, PALETTE.cap);
  const plate = ctx.materials.textures.signs.plate;
  faceQuad(ctx, 'signs', f, w / 2 + 0.3, w / 2 + 0.94, 1.45, 1.93, 0.02, PALETTE.cap, plate);
  // Step slab.
  faceBox(ctx, 'matte', f, -w / 2 - 0.12, w / 2 + 0.12, 0, 0.05, 0, 0.14, PALETTE.lightGray);

  // A louvred vent and a conduit on the other faces.
  const sideFace: Face = face === 'north' || face === 'south' ? 'east' : 'south';
  const otherFace: Face = face === 'north' || face === 'south' ? 'west' : 'north';
  const sf = faceFrame(s, sideFace);
  faceBox(ctx, 'metal', sf, -0.72, 0.72, 1.55, 2.35, 0, 0.022, PALETTE.steel);
  faceQuad(ctx, 'louvre', sf, -0.65, 0.65, 1.62, 2.28, 0.032, PALETTE.white, undefined, TILE.louvre);
  const of = faceFrame(s, otherFace);
  faceBox(ctx, 'gloss', of, -0.34, -0.26, 0.05, d.y - capH, 0, 0.07, PALETTE.vermilion);
  faceBox(ctx, 'metal', of, -0.55, -0.05, 1.1, 1.75, 0, 0.1, PALETTE.steel);
  shadowFor(ctx, s, 0.46, 0.65);
}

// ---------------------------------------------------------------------------------------------
// Railings
// ---------------------------------------------------------------------------------------------

export function addRail(ctx: BuildContext, s: Solid): void {
  const d = size(s);
  const alongX = d.x >= d.z;
  const length = alongX ? d.x : d.z;
  const cx = (s.min.x + s.max.x) / 2;
  const cz = (s.min.z + s.max.z) / 2;
  const at = (t: number, y: number): THREE.Vector3 => (alongX ? v3(s.min.x + t, y, cz) : v3(cx, y, s.min.z + t));
  const posts = Math.max(1, Math.ceil(length / 2));
  for (let i = 0; i <= posts; i++) {
    const t = 0.05 + ((length - 0.1) * i) / posts;
    addCylinder(ctx.batches.metal, at(t, s.min.y), at(t, s.max.y - 0.03), 0.028, PALETTE.steel, { segments: 8 });
    addCylinder(ctx.batches.metal, at(t, s.min.y), at(t, s.min.y + 0.03), 0.07, PALETTE.darkGray, { segments: 8 });
  }
  addCylinder(ctx.batches.metal, at(0.02, s.max.y - 0.034), at(length - 0.02, s.max.y - 0.034), 0.036, PALETTE.lightGray);
  addCylinder(ctx.batches.metal, at(0.02, s.min.y + 0.56), at(length - 0.02, s.min.y + 0.56), 0.02, PALETTE.steel, { segments: 8 });
  const roof = roofOf(ctx, s);
  if (roof) contactShadow(ctx, { x0: s.min.x, x1: s.max.x, z0: s.min.z, z1: s.max.z }, s.min.y, 0.2, 0.25, roof);
}

// ---------------------------------------------------------------------------------------------
// Ledges: the red grab edge and the narrow footbridge
// ---------------------------------------------------------------------------------------------

/** Faces of this box that lie in the same plane as a building face (and would z-fight with it). */
function flushSides(ctx: BuildContext, s: Solid): Set<Side> {
  const out = new Set<Side>();
  const near = (a: number, b: number): boolean => Math.abs(a - b) < 1e-3;
  for (const b of ctx.level.solids) {
    if (b.kind !== 'building') continue;
    const overlapX = s.min.x < b.max.x && s.max.x > b.min.x;
    const overlapZ = s.min.z < b.max.z && s.max.z > b.min.z;
    if (overlapX && near(s.max.z, b.max.z)) out.add('south');
    if (overlapX && near(s.min.z, b.min.z)) out.add('north');
    if (overlapZ && near(s.max.x, b.max.x)) out.add('east');
    if (overlapZ && near(s.min.x, b.min.x)) out.add('west');
  }
  return out;
}

function addGrabEdge(ctx: BuildContext, s: Solid): void {
  const flush = flushSides(ctx, s);
  const out = CORNICE_OUT + 0.022;
  const b = box(
    s.min.x - (flush.has('west') ? out : 0),
    s.min.y,
    s.min.z - (flush.has('north') ? out : 0),
    s.max.x + (flush.has('east') ? out : 0),
    s.max.y + 0.006,
    s.max.z + (flush.has('south') ? out : 0),
  );
  // No bottom face: its two centimetre overhang threw a sawtooth shadow down the wall below.
  addBox(ctx.batches.gloss, b, PALETTE.vermilion, { skip: ['bottom'] });

  // Upward chevrons on the wall below, wherever a lower roof leads up to this edge.
  for (const side of flush) {
    if (side === 'top' || side === 'bottom') continue;
    const face = side as Face;
    const f = faceFrame(s, face);
    const width = face === 'north' || face === 'south' ? s.max.x - s.min.x : s.max.z - s.min.z;
    const groups = Math.max(1, Math.round(width / 6));
    for (let g = 0; g < groups; g++) {
      const a = -width / 2 + (width * (g + 0.5)) / groups;
      const p = onFace(f, a, 0, 1.2);
      const below = ctx.supportUnder(p[0], p[2], s.min.y - 0.1, 5);
      if (!below) continue;
      const rise = s.min.y - below.max.y;
      if (rise < 0.9) continue;
      const step = Math.min(0.5, (rise - 0.55) / 3);
      for (let i = 0; i < 3; i++) {
        const y = below.max.y + 0.25 + i * step - s.min.y;
        const lift = 0.015;
        const pts = (ax: number, ay: number, bx: number, by: number, cx2: number, cy2: number, dx: number, dy: number): Point[] => [
          onFace(f, a + ax, ay, lift),
          onFace(f, a + bx, by, lift),
          onFace(f, a + cx2, cy2, lift),
          onFace(f, a + dx, dy, lift),
        ];
        const t = 0.13;
        ctx.batches.paint.polygon(pts(-0.45, y, -0.45, y + t, 0, y + 0.3 + t, 0, y + 0.3), f.normal, PALETTE.vermilion);
        ctx.batches.paint.polygon(pts(0, y + 0.3, 0, y + 0.3 + t, 0.45, y + t, 0.45, y), f.normal, PALETTE.vermilion);
      }
    }
  }
}

function addBridge(ctx: BuildContext, s: Solid): void {
  const d = size(s);
  const alongX = d.x >= d.z;
  const rim = 0.14;
  const deck = alongX
    ? box(s.min.x, s.min.y, s.min.z + rim, s.max.x, s.max.y, s.max.z - rim)
    : box(s.min.x + rim, s.min.y, s.min.z, s.max.x - rim, s.max.y, s.max.z);
  addSide(ctx.batches.grating, deck, 'top', PALETTE.cap, { tile: [TILE.grating, TILE.grating] });
  addSide(ctx.batches.metal, s, 'bottom', PALETTE.darkGray);
  for (const side of alongX ? (['east', 'west'] as const) : (['north', 'south'] as const)) {
    addSide(ctx.batches.metal, deck, side, PALETTE.gray);
  }
  const channels: Aabb[] = alongX
    ? [box(s.min.x, s.min.y, s.min.z, s.max.x, s.max.y, s.min.z + rim), box(s.min.x, s.min.y, s.max.z - rim, s.max.x, s.max.y, s.max.z)]
    : [box(s.min.x, s.min.y, s.min.z, s.min.x + rim, s.max.y, s.max.z), box(s.max.x - rim, s.min.y, s.min.z, s.max.x, s.max.y, s.max.z)];
  for (const c of channels) {
    addBox(ctx.batches.metal, c, PALETTE.steel, { skip: [] });
    addBox(ctx.batches.metal, grow(slice(c, c.max.y - 0.06, c.max.y), 0.012), PALETTE.lightGray, { skip: [] });
    addBox(ctx.batches.metal, grow(slice(c, c.min.y, c.min.y + 0.06), 0.012), PALETTE.lightGray, { skip: [] });
  }
  // Under-slung braces back to the towers at both ends.
  const length = alongX ? d.x : d.z;
  for (const across of [0.2, 0.8]) {
    const offset = alongX ? s.min.z + d.z * across : s.min.x + d.x * across;
    const at = (t: number, y: number): THREE.Vector3 => (alongX ? v3(s.min.x + t, y, offset) : v3(offset, y, s.min.z + t));
    addBeam(ctx.batches.metal, at(0, s.min.y - 1.3), at(length * 0.42, s.min.y), 0.13, PALETTE.darkGray);
    addBeam(ctx.batches.metal, at(length, s.min.y - 1.3), at(length * 0.58, s.min.y), 0.13, PALETTE.darkGray);
  }
}

export function addLedge(ctx: BuildContext, s: Solid): void {
  if (s.color === 'red') addGrabEdge(ctx, s);
  else addBridge(ctx, s);
}
