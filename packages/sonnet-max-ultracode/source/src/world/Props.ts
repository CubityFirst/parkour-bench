/**
 * Procedural rooftop props. Every PropKind is built from boxes / cylinders / bars that fill the
 * PropInstance bounding box (w, h, d) exactly: local x in [-w/2, w/2], y in [0, h],
 * z in [-d/2, d/2] around the base centre, local +Z = front; the finished geometry is rotated
 * about Y by rotY and moved to (x, y, z) (rotation convention = three.js rotation.y).
 *
 * Everything static is merged per (spatial cell, material) so a whole level of props costs a
 * handful of draw calls; flag pennants are the only animated parts (one mesh per cloth colour,
 * vertices updated on the CPU in update()).
 *
 * Colour rules: props are neutral (white / light metal / dark grate / orange accents) unless
 * `red: true`, which paints the structural parts in the saturated Runner-Vision red.
 */
import * as THREE from 'three';
import { PALETTE } from '../config';
import type { MaterialId, PropInstance, PropKind } from '../types';
import { canvasToTexture } from './gfxCanvas';
import { Bucket, radialSegments } from './gfxGeometry';
import { paintBillboardAtlas } from './gfxTextures';
import { DEFAULT_TILE } from './Materials';
import type { MaterialLibrary } from './Materials';

/** Material keys: the shared library ids plus a few prop-only materials owned by this module. */
type MatKey = MaterialId | 'orange' | 'billboard' | 'lampGlow';
type ClothKey = 'clothOrange' | 'clothRed';

/** Pennant described in prop-local coordinates (see updateCloth). */
interface ClothLocal {
  key: ClothKey;
  /** x of the pole axis, y of the top edge, length along +x, height at the pole. */
  px: number;
  yTop: number;
  len: number;
  ch: number;
  /** Sway amplitude at the tip (m). */
  amp: number;
  /** 0 = triangular pennant, 1 = rectangular banner. */
  rect: number;
  phase: number;
}

interface PropCtx {
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly hw: number;
  readonly hd: number;
  readonly red: boolean;
  readonly variant: number;
  b(key: MatKey): Bucket;
  box(key: MatKey, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void;
  boxC(key: MatKey, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number): void;
  /** Vertical cylinder from y0 to y1 at (cx, cz). */
  cyl(key: MatKey, cx: number, cz: number, y0: number, y1: number, r: number, capTop?: boolean): void;
  /** Vertical frustum from y0 (radius r0) to y1 (radius r1). */
  cone(key: MatKey, cx: number, cz: number, y0: number, y1: number, r0: number, r1: number): void;
  bar(key: MatKey, ax: number, ay: number, az: number, bx: number, by: number, bz: number, t: number): void;
  readonly cloth: ClothLocal[];
}

const clamp = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v));
const tileOf = (key: MatKey): number => (key in DEFAULT_TILE ? DEFAULT_TILE[key as MaterialId] : 2);

/* -------------------------------------------------------------------------- */
/*  Prop builders (local coordinates)                                          */
/* -------------------------------------------------------------------------- */

function acUnit(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const body: MatKey = c.red ? 'red' : 'metal';
  const plinth = Math.min(0.1, h * 0.15);
  const lip = Math.min(0.06, h * 0.12);
  const sideT = 0.012;
  // feet, casing (front 3 cm recessed for the louvre grille), side vent plates
  c.box('dark', -hw + 0.03, 0, -hd + 0.03, hw - 0.03, plinth, hd - 0.03);
  c.box(body, -hw + sideT, plinth, -hd, hw - sideT, h - lip, hd - 0.03);
  const vy0 = plinth + Math.min(0.12, h * 0.15);
  const vy1 = h - lip - Math.min(0.12, h * 0.15);
  if (vy1 > vy0 + 0.05) {
    for (const s of [-1, 1]) {
      c.box('dark', s > 0 ? hw - sideT - 0.002 : -hw, vy0, -hd * 0.6, s > 0 ? hw : -hw + sideT + 0.002, vy1, hd * 0.45);
    }
    // front louvres: dark backing + light slats
    const fx = hw * 0.8;
    c.box('dark', -fx, vy0, hd - 0.03, fx, vy1, hd - 0.014);
    const n = Math.max(2, Math.floor((vy1 - vy0) / 0.07));
    const pitch = (vy1 - vy0) / n;
    for (let i = 0; i < n; i++) {
      const y = vy0 + i * pitch + pitch * 0.15;
      c.box(body, -fx, y, hd - 0.03, fx, y + pitch * 0.45, hd);
    }
  }
  // top: shroud ring, dark fan well, crossed blades + hub
  const R = Math.min(w, d) * 0.4;
  c.cyl(body, 0, 0, h - lip, h, R);
  c.cyl('dark', 0, 0, h - lip, h - 0.008, R * 0.92);
  const bl = R * 1.7;
  c.boxC('metal', 0, h - 0.014, 0, bl, 0.012, 0.05);
  c.boxC('metal', 0, h - 0.014, 0, 0.05, 0.012, bl);
  c.cyl('white', 0, 0, h - 0.014, h - 0.004, R * 0.14);
  // corner posts: give the unit its full footprint and a framed look
  const cp = 0.03;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      c.box(body, sx > 0 ? hw - cp : -hw, plinth, sz > 0 ? hd - cp : -hd, sx > 0 ? hw : -hw + cp, h - lip, sz > 0 ? hd : -hd + cp);
    }
  }
}

function ventStack(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const body: MatKey = c.red ? 'red' : 'metal';
  const r = Math.min(w, d) / 2;
  const baseH = Math.min(0.35, h * 0.12);
  const capH = Math.min(0.2, h * 0.08);
  const rs = r * 0.72;
  c.box('concrete', -hw, 0, -hd, hw, baseH, hd);
  c.box('white', -hw + 0.03, baseH, -hd + 0.03, hw - 0.03, baseH + 0.03, hd - 0.03);
  c.cyl(body, 0, 0, baseH + 0.03, h - capH, rs);
  // collars
  const band = c.red ? 'white' : 'dark';
  for (const f of [0.28, 0.6]) {
    const y = baseH + (h - capH - baseH) * f;
    c.cyl(band, 0, 0, y, y + 0.07, rs + 0.014, true);
  }
  // rain hat
  c.cone('dark', 0, 0, h - capH, h, r * 0.98, rs * 0.45);
}

function cabinet(c: PropCtx): void {
  const { h, hw, hd } = c;
  const body: MatKey = c.red ? 'red' : 'metal';
  const base = Math.min(0.08, h * 0.08);
  const capH = Math.min(0.05, h * 0.06);
  const sideT = 0.012;
  c.box('dark', -hw + 0.02, 0, -hd + 0.02, hw - 0.02, base, hd - 0.02);
  c.box(body, -hw + sideT, base, -hd, hw - sideT, h - capH, hd - 0.03);
  c.box('white', -hw, h - capH, -hd, hw, h, hd);
  // two doors with a central gap
  const dy0 = base + 0.04;
  const dy1 = h - capH - 0.04;
  c.box(body, -hw + 0.04, dy0, hd - 0.03, -0.01, dy1, hd - 0.012);
  c.box(body, 0.01, dy0, hd - 0.03, hw - 0.04, dy1, hd - 0.012);
  // louvres on the lower part of both doors + both sides
  const ly0 = dy0 + 0.08;
  const ly1 = dy0 + (dy1 - dy0) * 0.5;
  const pitch = 0.055;
  for (let y = ly0; y + 0.025 < ly1; y += pitch) {
    c.box('dark', -hw + 0.1, y, hd - 0.012, -0.07, y + 0.022, hd);
    c.box('dark', 0.07, y, hd - 0.012, hw - 0.1, y + 0.022, hd);
    for (const s of [-1, 1]) {
      c.box('dark', s > 0 ? hw - sideT - 0.002 : -hw, y, -hd * 0.55, s > 0 ? hw : -hw + sideT + 0.002, y + 0.022, hd * 0.4);
    }
  }
  // handles + warning plate
  const hy = (dy0 + dy1) * 0.55;
  c.box('white', -0.05, hy - 0.1, hd - 0.012, -0.03, hy + 0.1, hd);
  c.box('white', 0.03, hy - 0.1, hd - 0.012, 0.05, hy + 0.1, hd);
  c.box('dark', -hw * 0.45, dy1 - 0.16, hd - 0.012, -hw * 0.15, dy1 - 0.06, hd);
}

function crate(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const body: MatKey = c.red ? 'red' : 'metal';
  const frame: MatKey = c.red ? 'white' : 'dark';
  const t = clamp(Math.min(w, h, d) * 0.14, 0.03, 0.07);
  // recessed panel body
  c.box(body, -hw + t * 0.5, t * 0.5, -hd + t * 0.5, hw - t * 0.5, h - t * 0.5, hd - t * 0.5);
  // 12 frame edges, full bbox
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x0 = sx > 0 ? hw - t : -hw;
      const z0 = sz > 0 ? hd - t : -hd;
      c.box(frame, x0, 0, z0, x0 + t, h, z0 + t);
    }
  }
  for (const y0 of [0, h - t]) {
    for (const sz of [-1, 1]) {
      const z0 = sz > 0 ? hd - t : -hd;
      c.box(frame, -hw + t, y0, z0, hw - t, y0 + t, z0 + t);
    }
    for (const sx of [-1, 1]) {
      const x0 = sx > 0 ? hw - t : -hw;
      c.box(frame, x0, y0, -hd + t, x0 + t, y0 + t, hd - t);
    }
  }
  // diagonal brace on the front panel
  const e = t * 1.3;
  c.bar(frame, -hw + e, e, hd - t * 0.5, hw - e, h - e, hd - t * 0.5, t * 0.6);
}

function tank(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const body: MatKey = c.red ? 'red' : 'metal';
  const R = Math.min(w, d) / 2 - 0.014; // hoop bands (R + 0.014) then touch the footprint exactly
  const legH = clamp(h * 0.3, Math.min(0.4, h * 0.4), 2.0);
  const domeH = Math.min(R * 0.45, (h - legH) * 0.3);
  const lt = 0.1;
  const deckT = 0.06;
  // support frame: deck slab (full footprint), 4 legs, X braces on the four sides
  c.box('dark', -hw, legH - deckT, -hd, hw, legH, hd);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x0 = sx > 0 ? hw - lt : -hw;
      const z0 = sz > 0 ? hd - lt : -hd;
      c.box(body === 'red' ? 'red' : 'metal', x0, 0, z0, x0 + lt, legH - deckT, z0 + lt);
    }
  }
  const bt = 0.04;
  const ya = 0.12;
  const yb = legH - deckT - 0.1;
  if (yb > ya + 0.2) {
    for (const s of [-1, 1]) {
      const z = s * (hd - lt / 2);
      c.bar('dark', -hw + lt / 2, ya, z, hw - lt / 2, yb, z, bt);
      c.bar('dark', hw - lt / 2, ya, z, -hw + lt / 2, yb, z, bt);
      const x = s * (hw - lt / 2);
      c.bar('dark', x, ya, -hd + lt / 2, x, yb, hd - lt / 2, bt);
      c.bar('dark', x, ya, hd - lt / 2, x, yb, -hd + lt / 2, bt);
    }
  }
  // tank shell, dome roof, hoop bands, hatch
  const topY = h - domeH;
  c.cyl(body, 0, 0, legH, topY, R);
  c.cone(body, 0, 0, topY, h, R, R * 0.22);
  for (const f of [0.2, 0.5, 0.8]) {
    const y = legH + (topY - legH) * f;
    c.cyl('dark', 0, 0, y - 0.03, y + 0.03, R + 0.014, true);
  }
  // ladder on the front when the footprint leaves room beside the shell
  if (hd - R >= 0.07 && topY - legH > 0.8) {
    const z0 = R + 0.012;
    for (const x of [-0.14, 0.14]) c.box('dark', x - 0.015, 0.05, z0, x + 0.015, topY - 0.1, z0 + 0.03);
    for (let y = 0.25; y < topY - 0.2; y += 0.3) c.box('dark', -0.14, y, z0, 0.14, y + 0.03, z0 + 0.03);
  }
}

function antenna(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const base = Math.min(0.15, h * 0.1);
  const mastR = clamp(Math.min(w, d) * 0.05, 0.03, 0.06);
  c.box('concrete', -hw, 0, -hd, hw, base, hd);
  // aviation style bands: red/white when red, orange/white otherwise
  const bandA: MatKey = c.red ? 'red' : 'orange';
  const mastH = h - base;
  const nBands = Math.max(3, Math.round(mastH / 0.9));
  const bh = mastH / nBands;
  for (let i = 0; i < nBands; i++) {
    c.cyl(i % 2 === 0 ? bandA : 'white', 0, 0, base + i * bh, base + (i + 1) * bh, mastR, i === nBands - 1);
  }
  // cross arm + dish
  const armY = base + mastH * 0.62;
  const armL = Math.max(0.2, w - 0.06);
  c.boxC('metal', 0, armY, 0, armL, 0.03, 0.03);
  for (const s of [-1, 1]) c.boxC('metal', s * armL * 0.5 * 0.9, armY, 0, 0.02, 0.2, 0.02);
  // dish radius: inside the footprint and low enough that the tilted rim stays below the mast top
  const R = Math.max(0.08, Math.min(Math.min(w, d) / 2 - 0.04, mastH * 0.15));
  const depth = R * 0.3;
  const dishY = base + mastH * 0.84;
  const start = c.b('white').vertexCount;
  const bk = c.b('white');
  // concave front shell + convex back shell, built along +Y then tipped to face +Z / slightly up
  bk.frustum('y', 0, 0, 0, R * 0.12, R, depth, 18, 1, false, false, true);
  bk.frustum('y', 0, -0.012, 0, R * 0.1, R * 0.985, depth, 18, 1, true, false, false);
  const bm = c.b('metal');
  const startM = bm.vertexCount;
  bm.bar(0, -depth * 0.1, 0, 0, depth * 0.5 + R * 0.55, 0, 0.02, 1);
  bm.boxC(0, depth * 0.5 + R * 0.55, 0, 0.06, 0.04, 0.06, 1);
  const m = new THREE.Matrix4().makeRotationX((65 * Math.PI) / 180).setPosition(0, dishY, 0);
  bk.transformRange(start, m);
  bm.transformRange(startM, m);
  // support arm between mast and dish back
  c.bar('metal', 0, dishY - 0.2, 0, 0, dishY, 0.0, 0.03);
}

function flag(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const plateX = Math.min(w, Math.max(d, 0.2));
  const poleR = clamp(Math.min(w, d) * 0.06, 0.02, 0.04);
  const px = -hw + plateX / 2;
  c.box('concrete', -hw, 0, -hd, -hw + plateX, 0.05, hd);
  c.cyl('metal', px, 0, 0.05, h - 0.02, poleR);
  c.cone('white', px, 0, h - 0.02, h, poleR * 1.8, poleR * 0.4);
  const len = hw - (px + poleR);
  if (len > 0.1) {
    const ch = Math.min(h * 0.28, len * 0.7);
    c.cloth.push({
      key: c.red ? 'clothRed' : 'clothOrange',
      px: px + poleR,
      yTop: h - 0.04,
      len,
      ch,
      amp: Math.min(hd * 0.8, len * 0.18),
      rect: c.variant & 1 ? 1 : 0,
      phase: (c.variant * 1.7 + 0.3) % 6.28,
    });
  }
}

function crane(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const mat: MatKey = c.red ? 'red' : 'metal';
  const t = clamp(Math.min(w, d) * 0.1, 0.05, 0.14);
  const bt = t * 0.55;
  const foot = Math.min(0.1, h * 0.05);
  const deck = Math.min(0.06, h * 0.03);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x0 = sx > 0 ? hw - t : -hw;
      const z0 = sz > 0 ? hd - t : -hd;
      c.box(mat, x0, 0, z0, x0 + t, h - deck, z0 + t);
      const fx = sx > 0 ? hw - t * 2.2 : -hw;
      const fz = sz > 0 ? hd - t * 2.2 : -hd;
      c.box('concrete', fx, 0, fz, fx + t * 2.2, foot, fz + t * 2.2);
    }
  }
  // top deck (steel grate)
  c.box('dark', -hw, h - deck, -hd, hw, h, hd);
  const usable = h - deck - foot;
  const ph = clamp(Math.max(w, d) * 1.2, 0.8, 3.0);
  const n = Math.max(1, Math.round(usable / ph));
  const ys: number[] = [];
  for (let i = 0; i <= n; i++) ys.push(foot + (usable * i) / n);
  const cx = hw - t / 2;
  const cz = hd - t / 2;
  for (const y of ys) {
    for (const s of [-1, 1]) {
      c.boxC(mat, 0, y, s * cz, 2 * cx, bt, bt);
      c.boxC(mat, s * cx, y, 0, bt, bt, 2 * cz);
    }
  }
  for (let i = 0; i < n; i++) {
    const y0 = ys[i]!;
    const y1 = ys[i + 1]!;
    const flip = i % 2 === 0;
    for (const s of [-1, 1]) {
      // faces +-Z (diagonal along x) and +-X (diagonal along z); neighbouring faces alternate
      const a = flip === (s > 0) ? -cx : cx;
      c.bar(mat, a, y0, s * cz, -a, y1, s * cz, bt);
      const bz = flip === (s > 0) ? cz : -cz;
      c.bar(mat, s * cx, y0, -bz, s * cx, y1, bz, bt);
    }
  }
  // a short ladder on the front: rails + rungs between the two front legs' inner side
  if (w > 0.8 && h > 2) {
    const lx = Math.min(0.2, hw - t - 0.05);
    for (const s of [-1, 1]) c.box('white', s * lx - 0.015, foot, hd - t - 0.05, s * lx + 0.015, h - deck, hd - t - 0.02);
    for (let y = foot + 0.3; y < h - deck - 0.1; y += 0.3) c.box('white', -lx, y, hd - t - 0.05, lx, y + 0.025, hd - t - 0.02);
  }
}

function billboard(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const panelH = clamp(h * 0.58, Math.min(0.6, h * 0.8), h - 0.2);
  const y0 = h - panelH;
  const tp = Math.min(d * 0.6, 0.22);
  const lip = clamp(Math.min(0.03, hd - tp / 2 - 0.002), 0.005, 0.03);
  const fw = Math.min(0.1, w * 0.04, panelH * 0.1);
  // posts + footings
  const pxs = [-hw * 0.55, hw * 0.55];
  for (const x of pxs) {
    c.box('metal', x - 0.07, 0, -Math.min(0.07, tp / 2), x + 0.07, y0 + 0.05, Math.min(0.07, tp / 2));
    c.box('concrete', Math.max(-hw, x - 0.25), 0, -hd, Math.min(hw, x + 0.25), 0.1, hd);
  }
  // panel body + white frame (front lip) + art
  c.box('dark', -hw, y0, -tp / 2, hw, h, tp / 2);
  const fz1 = tp / 2 + lip;
  c.box('white', -hw, y0, tp / 2, hw, y0 + fw, fz1);
  c.box('white', -hw, h - fw, tp / 2, hw, h, fz1);
  c.box('white', -hw, y0 + fw, tp / 2, -hw + fw, h - fw, fz1);
  c.box('white', hw - fw, y0 + fw, tp / 2, hw, h - fw, fz1);
  // art quad (atlas cell chosen by variant), slightly recessed behind the frame lip
  const v = c.variant & 3;
  const col = v & 1;
  const row = v >> 1;
  const e = 0.004;
  const u0 = col * 0.5 + e;
  const u1 = col * 0.5 + 0.5 - e;
  const v0 = 1 - (row + 1) * 0.5 + e;
  const v1 = 1 - row * 0.5 - e;
  const bk = c.b('billboard');
  const zf = tp / 2 + lip * 0.5;
  const ax0 = -hw + fw;
  const ax1 = hw - fw;
  const ay0 = y0 + fw;
  const ay1 = h - fw;
  const i0 = bk.vert(ax0, ay0, zf, 0, 0, 1, u0, v0);
  const i1 = bk.vert(ax1, ay0, zf, 0, 0, 1, u1, v0);
  const i2 = bk.vert(ax1, ay1, zf, 0, 0, 1, u1, v1);
  const i3 = bk.vert(ax0, ay1, zf, 0, 0, 1, u0, v1);
  bk.quadIdx(i0, i1, i2, i3);
  // top lamp arms when the depth leaves room in front of the panel
  const room = hd - fz1;
  if (room > 0.15) {
    const al = Math.min(0.4, room);
    for (const f of [-0.6, 0, 0.6]) {
      const x = hw * f;
      c.box('dark', x - 0.015, h - 0.05, fz1, x + 0.015, h, fz1 + al);
      c.box('white', x - 0.05, h - 0.09, fz1 + al - 0.07, x + 0.05, h - 0.05, fz1 + al);
    }
  }
}

function hut(c: PropCtx): void {
  const { w, h, hw, hd } = c;
  const body: MatKey = c.red ? 'red' : 'concrete';
  const capH = Math.min(0.1, h * 0.08);
  const ins = 0.04;
  c.box('dark', -hw + ins * 0.75, 0, -hd + ins * 0.75, hw - ins * 0.75, Math.min(0.14, h * 0.1), hd - ins * 0.75);
  c.box(body, -hw + ins, 0.02, -hd + ins, hw - ins, h - capH, hd - ins);
  c.box('white', -hw, h - capH, -hd, hw, h, hd);
  const zf = hd - ins;
  const dw = Math.min(1.0, (w - 0.3) * 0.55);
  const dh = Math.min(2.0, (h - capH - 0.25) * 0.92);
  if (dw > 0.3 && dh > 0.8) {
    const doorMat: MatKey = c.red ? 'dark' : 'red';
    c.box('white', -dw / 2 - 0.07, 0.02, zf, dw / 2 + 0.07, dh + 0.08, zf + 0.02);
    c.box(doorMat, -dw / 2, 0.02, zf, dw / 2, dh, zf + 0.035);
    c.box('metal', dw / 2 - 0.14, dh * 0.45, zf + 0.035, dw / 2 - 0.1, dh * 0.45 + 0.14, zf + 0.04);
    c.box('white', -0.12, dh + 0.14, zf, 0.12, dh + 0.2, zf + 0.04); // lamp over the door
    // door kick plate + small window slit
    c.box('dark', -dw / 2 + 0.1, dh * 0.62, zf + 0.035, dw / 2 - 0.1, dh * 0.62 + 0.22, zf + 0.042);
  }
  // side louvres
  const ly0 = h * 0.45;
  const ly1 = h - capH - 0.25;
  for (const s of [-1, 1]) {
    const xs = s > 0 ? hw - ins : -hw + ins;
    for (let y = ly0; y < ly1; y += 0.12) {
      c.box('dark', s > 0 ? xs : xs - 0.02, y, -hd * 0.3, s > 0 ? xs + 0.02 : xs, y + 0.05, hd * 0.3);
    }
  }
}

function ramp(c: PropCtx): void {
  const { h, hw, hd } = c;
  const centre: [number, number, number] = [0, h * 0.33, 0];
  const top: MatKey = c.red ? 'red' : 'concrete';
  // slope, back wall, underside, two side triangles
  c.b(top).quadAuto(centre, [-hw, 0, hd], [hw, 0, hd], [hw, h, -hd], [-hw, h, -hd], tileOf(top));
  c.b('concrete').quadAuto(centre, [-hw, 0, -hd], [hw, 0, -hd], [hw, h, -hd], [-hw, h, -hd], tileOf('concrete'));
  c.b('dark').quadAuto(centre, [-hw, 0, -hd], [hw, 0, -hd], [hw, 0, hd], [-hw, 0, hd], tileOf('dark'));
  for (const s of [-1, 1]) {
    c.b('metal').triAuto(centre, [s * hw, 0, hd], [s * hw, 0, -hd], [s * hw, h, -hd], tileOf('metal'));
  }
}

function railing(c: PropCtx): void {
  const { w, h, d, hw } = c;
  const rail: MatKey = c.red ? 'red' : 'white';
  const post: MatKey = 'white';
  const pw = Math.min(0.06, w * 0.5);
  const n = Math.max(1, Math.ceil(w / 1.6));
  for (let i = 0; i <= n; i++) {
    const x = -hw + pw / 2 + (i * (w - pw)) / n;
    c.box(post, x - pw / 2, 0, -d / 2, x + pw / 2, h - 0.05, d / 2);
  }
  const rd = d * 0.7;
  c.box(rail, -hw, h - 0.05, -d / 2, hw, h, d / 2);
  c.box(rail, -hw, h * 0.52, -rd / 2, hw, h * 0.52 + 0.03, rd / 2);
  c.box(rail, -hw, Math.min(0.14, h * 0.15), -rd / 2, hw, Math.min(0.14, h * 0.15) + 0.03, rd / 2);
}

function skylight(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const curb = Math.min(0.22, h * 0.45);
  const ins = Math.min(w, d) * 0.28;
  // curb (white) + rim, glass hip roof (truncated pyramid) + mullions
  c.box('white', -hw, 0, -hd, hw, curb, hd);
  const centre: [number, number, number] = [0, (curb + h) / 2, 0];
  const g = c.b('glass');
  const gt = 3; // metres per glass texture repeat on skylights (panel pitch shows)
  const A: [number, number, number][] = [
    [-hw + 0.02, curb, hd - 0.02],
    [hw - 0.02, curb, hd - 0.02],
    [hw - 0.02, curb, -hd + 0.02],
    [-hw + 0.02, curb, -hd + 0.02],
  ];
  const B: [number, number, number][] = [
    [-hw + ins, h, hd - ins],
    [hw - ins, h, hd - ins],
    [hw - ins, h, -hd + ins],
    [-hw + ins, h, -hd + ins],
  ];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    g.quadAuto(centre, A[i]!, A[j]!, B[j]!, B[i]!, gt);
  }
  g.quadAuto(centre, B[0]!, B[1]!, B[2]!, B[3]!, gt);
  // glazing bars along the 4 hips and the top rim
  const bt = 0.035;
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    c.bar('white', A[i]![0], A[i]![1] + 0.01, A[i]![2], B[i]![0], B[i]![1] - bt / 2, B[i]![2], bt);
    c.bar('white', B[i]![0], B[i]![1] - bt / 2, B[i]![2], B[j]![0], B[j]![1] - bt / 2, B[j]![2], bt);
  }
}

function lamp(c: PropCtx): void {
  const { w, h, d, hw, hd } = c;
  const base = Math.min(0.1, h * 0.06);
  const poleR = clamp(Math.min(w, d) * 0.08, 0.03, 0.06);
  const z0 = -hd + Math.max(poleR + 0.02, Math.min(0.12, hd * 0.5));
  const headD = Math.min(0.4, d);
  c.box('concrete', -hw, 0, -hd, hw, base, hd);
  c.cyl('metal', 0, z0, base, h - 0.06, poleR);
  // arm reaching forward + lamp head with a glowing lens
  const armT = 0.05;
  c.box('metal', -armT / 2, h - 0.06, z0 - armT / 2, armT / 2, h, hd - headD / 2);
  const hz0 = hd - headD;
  c.box('white', -hw, h - 0.15, hz0, hw, h - 0.07, hd);
  c.box('white', -hw, h - 0.07, hz0, hw, h, hz0 + 0.02);
  c.box('white', -hw, h - 0.07, hd - 0.02, hw, h, hd);
  c.box('white', -hw, h - 0.07, hz0, -hw + 0.02, h, hd);
  c.box('white', hw - 0.02, h - 0.07, hz0, hw, h, hd);
  // glowing lens just below the head (faces down)
  const gl = c.b('lampGlow');
  const lx0 = -hw + 0.04;
  const lx1 = hw - 0.04;
  const lz0 = hz0 + 0.03;
  const lz1 = hd - 0.03;
  const ly = h - 0.152;
  const a = gl.vert(lx0, ly, lz0, 0, -1, 0, 0, 0);
  const b = gl.vert(lx1, ly, lz0, 0, -1, 0, 1, 0);
  const cc = gl.vert(lx1, ly, lz1, 0, -1, 0, 1, 1);
  const dd = gl.vert(lx0, ly, lz1, 0, -1, 0, 0, 1);
  gl.quadIdx(a, b, cc, dd);
}

const BUILDERS: Readonly<Record<PropKind, (c: PropCtx) => void>> = {
  acUnit,
  ventStack,
  cabinet,
  crate,
  tank,
  antenna,
  flag,
  crane,
  billboard,
  hut,
  ramp,
  railing,
  skylight,
  lamp,
};

/* -------------------------------------------------------------------------- */
/*  Cloth (flag pennants)                                                      */
/* -------------------------------------------------------------------------- */

const CLOTH_SEG = 7;

interface ClothWorld extends ClothLocal {
  cosR: number;
  sinR: number;
  tx: number;
  ty: number;
  tz: number;
}

class ClothSet {
  readonly mesh: THREE.Mesh;
  private readonly items: ClothWorld[];
  private readonly pos: THREE.BufferAttribute;
  private readonly nor: THREE.BufferAttribute;

  constructor(items: ClothWorld[], material: THREE.Material) {
    this.items = items;
    const vPer = (CLOTH_SEG + 1) * 2;
    const total = vPer * items.length;
    const pos = new Float32Array(total * 3);
    const nor = new Float32Array(total * 3);
    const uv = new Float32Array(total * 2);
    const idx: number[] = [];
    for (let f = 0; f < items.length; f++) {
      const o = f * vPer;
      for (let i = 0; i <= CLOTH_SEG; i++) {
        const s = i / CLOTH_SEG;
        uv.set([s, 1, s, 0], (o + i * 2) * 2);
      }
      for (let i = 0; i < CLOTH_SEG; i++) {
        const a = o + i * 2;
        idx.push(a, a + 1, a + 3, a, a + 3, a + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(pos, 3);
    this.nor = new THREE.BufferAttribute(nor, 3);
    this.pos.setUsage(THREE.DynamicDrawUsage);
    this.nor.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.pos);
    g.setAttribute('normal', this.nor);
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.matrixAutoUpdate = false;
    this.update(0);
    // static bounds: rest pose box grown by the largest sway amplitude (positions only change in z)
    g.computeBoundingBox();
    let amp = 0;
    for (const it of items) amp = Math.max(amp, it.amp);
    g.boundingBox!.expandByScalar(amp + 0.05);
    g.boundingSphere = g.boundingBox!.getBoundingSphere(new THREE.Sphere());
  }

  update(time: number): void {
    const vPer = (CLOTH_SEG + 1) * 2;
    const p = this.pos.array as Float32Array;
    const n = this.nor.array as Float32Array;
    for (let f = 0; f < this.items.length; f++) {
      const it = this.items[f]!;
      const cs = it.cosR;
      const sn = it.sinR;
      for (let i = 0; i <= CLOTH_SEG; i++) {
        const s = i / CLOTH_SEG;
        const th = time * 3.1 - s * 5.2 + it.phase;
        const sw = Math.pow(s, 1.3);
        const z = it.amp * sw * Math.sin(th);
        // d z / d x (per metre) -> normal tilt
        const dz = (it.amp * (1.3 * Math.pow(s, 0.3) * Math.sin(th) - 5.2 * sw * Math.cos(th))) / it.len;
        const nl = 1 / Math.hypot(dz, 1);
        const nxl = -dz * nl;
        const nzl = nl;
        const x = it.px + s * it.len;
        const height = it.ch * (1 - s * (it.rect ? 0.3 : 0.88));
        const o = (f * vPer + i * 2) * 3;
        for (let k = 0; k < 2; k++) {
          const y = it.yTop - k * height;
          const q = o + k * 3;
          p[q] = x * cs + z * sn + it.tx;
          p[q + 1] = y + it.ty;
          p[q + 2] = -x * sn + z * cs + it.tz;
          n[q] = nxl * cs + nzl * sn;
          n[q + 1] = 0;
          n[q + 2] = -nxl * sn + nzl * cs;
        }
      }
    }
    this.pos.needsUpdate = true;
    this.nor.needsUpdate = true;
  }
}

/* -------------------------------------------------------------------------- */
/*  Public API                                                                 */
/* -------------------------------------------------------------------------- */

export interface PropMeshes {
  readonly root: THREE.Group;
  /** Animates flag pennants (cheap CPU vertex update). */
  update(dt: number, time: number): void;
  dispose(): void;
  readonly stats: { meshes: number; triangles: number };
}

/** Spatial merge cell (m): bounds meshes so far props are frustum culled. */
const CELL = 160;

export function buildPropMeshes(props: readonly PropInstance[], materials: MaterialLibrary): PropMeshes {
  const root = new THREE.Group();
  root.name = 'props';

  // prop-only materials
  const atlas = canvasToTexture(paintBillboardAtlas(), { anisotropy: 8, repeat: false });
  const ownMats: Record<'orange' | 'billboard' | 'lampGlow' | ClothKey, THREE.Material> = {
    orange: new THREE.MeshStandardMaterial({ name: 'propOrange', color: 0xf08a24, roughness: 0.55, metalness: 0 }),
    billboard: new THREE.MeshStandardMaterial({ name: 'propBillboard', map: atlas, roughness: 0.5, metalness: 0 }),
    lampGlow: new THREE.MeshBasicMaterial({ name: 'propLampGlow', color: 0xfff1c9 }),
    clothOrange: new THREE.MeshStandardMaterial({
      name: 'clothOrange',
      color: 0xf08a24,
      roughness: 0.8,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
    clothRed: new THREE.MeshStandardMaterial({
      name: 'clothRed',
      color: PALETTE.RED,
      roughness: 0.7,
      metalness: 0,
      side: THREE.DoubleSide,
    }),
  };
  (ownMats.orange as THREE.MeshStandardMaterial).shadowSide = THREE.FrontSide;
  (ownMats.billboard as THREE.MeshStandardMaterial).shadowSide = THREE.FrontSide;

  const matFor = (key: MatKey): THREE.Material => (key in ownMats ? ownMats[key as 'orange'] : materials.get(key as MaterialId));

  const cells = new Map<string, Map<MatKey, Bucket>>();
  const cloth: Record<ClothKey, ClothWorld[]> = { clothOrange: [], clothRed: [] };
  const M = new THREE.Matrix4();

  for (const prop of props) {
    const cellKey = `${Math.floor(prop.x / CELL)},${Math.floor(prop.z / CELL)}`;
    let cell = cells.get(cellKey);
    if (!cell) {
      cell = new Map();
      cells.set(cellKey, cell);
    }
    const cellRef = cell;
    const starts = new Map<Bucket, number>();
    const get = (key: MatKey): Bucket => {
      let b = cellRef.get(key);
      if (!b) {
        b = new Bucket();
        cellRef.set(key, b);
      }
      if (!starts.has(b)) starts.set(b, b.vertexCount);
      return b;
    };
    const localCloth: ClothLocal[] = [];
    const w = prop.w;
    const h = prop.h;
    const d = prop.d;
    const ctx: PropCtx = {
      w,
      h,
      d,
      hw: w / 2,
      hd: d / 2,
      red: prop.red === true,
      variant: Math.floor(prop.variant ?? 0),
      b: get,
      box: (key, x0, y0, z0, x1, y1, z1) => {
        if (x1 - x0 > 1e-5 && y1 - y0 > 1e-5 && z1 - z0 > 1e-5) get(key).box(x0, y0, z0, x1, y1, z1, tileOf(key));
      },
      boxC: (key, cx, cy, cz, sx, sy, sz) => {
        if (sx > 1e-5 && sy > 1e-5 && sz > 1e-5) get(key).boxC(cx, cy, cz, sx, sy, sz, tileOf(key));
      },
      cyl: (key, cx, cz, y0, y1, r, capTop = true) => {
        if (y1 - y0 > 1e-5 && r > 1e-5) {
          get(key).frustum('y', cx, (y0 + y1) / 2, cz, r, r, y1 - y0, radialSegments(r), tileOf(key), true, capTop);
        }
      },
      cone: (key, cx, cz, y0, y1, r0, r1) => {
        if (y1 - y0 > 1e-5) {
          get(key).frustum('y', cx, (y0 + y1) / 2, cz, r0, r1, y1 - y0, radialSegments(Math.max(r0, r1)), tileOf(key), true, true);
        }
      },
      bar: (key, ax, ay, az, bx, by, bz, t) => get(key).bar(ax, ay, az, bx, by, bz, t, tileOf(key)),
      cloth: localCloth,
    };
    BUILDERS[prop.kind](ctx);
    // local -> world (rotation about Y like three's rotation.y, then translation)
    M.makeRotationY(prop.rotY).setPosition(prop.x, prop.y, prop.z);
    for (const [b, s] of starts) b.transformRange(s, M);
    const cr = Math.cos(prop.rotY);
    const sr = Math.sin(prop.rotY);
    for (const cl of localCloth) {
      cloth[cl.key].push({ ...cl, cosR: cr, sinR: sr, tx: prop.x, ty: prop.y, tz: prop.z });
    }
  }

  let meshes = 0;
  let triangles = 0;
  const geometries: THREE.BufferGeometry[] = [];
  for (const [cellKey, cell] of cells) {
    for (const [key, bucket] of cell) {
      const g = bucket.toGeometry();
      if (!g) continue;
      geometries.push(g);
      const mesh = new THREE.Mesh(g, matFor(key));
      mesh.name = `props:${cellKey}:${key}`;
      mesh.castShadow = key !== 'lampGlow';
      mesh.receiveShadow = key !== 'lampGlow';
      mesh.matrixAutoUpdate = false;
      root.add(mesh);
      meshes++;
      triangles += bucket.triangleCount;
    }
  }
  const clothSets: ClothSet[] = [];
  for (const key of ['clothOrange', 'clothRed'] as const) {
    if (cloth[key].length === 0) continue;
    const set = new ClothSet(cloth[key], ownMats[key]);
    set.mesh.name = `props:${key}`;
    root.add(set.mesh);
    clothSets.push(set);
    geometries.push(set.mesh.geometry);
    meshes++;
    triangles += cloth[key].length * CLOTH_SEG * 2;
  }

  return {
    root,
    stats: { meshes, triangles },
    update(_dt: number, time: number): void {
      for (const s of clothSets) s.update(time);
    },
    dispose(): void {
      root.removeFromParent();
      for (const g of geometries) g.dispose();
      for (const m of Object.values(ownMats)) m.dispose();
      atlas.dispose();
    },
  };
}
