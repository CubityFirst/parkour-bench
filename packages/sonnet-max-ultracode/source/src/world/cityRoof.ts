/**
 * Rooftop detail for one planned building: parapets, mechanical clutter, helipads, orange accents
 * (bands, billboards, flags) and crown details (spires / masts, orange collars on landmarks).
 *
 * Unique geometry goes into the shared vertex-coloured "detail" buffer. The REPEATED plain boxes (AC units,
 * stair huts, penthouses, tank legs, antenna masts) go to an InstanceSink instead (see cityInstances.ts) and are
 * drawn as one InstancedMesh per chunk. Everything stays inside the building footprint (except the 0.3 m
 * orange band, which the planner keeps away from the route).
 */
import { createRng, lerp } from '../utils/math';
import { GeoBuffer, hexLinear } from './cityGeometry';
import type { InstanceSink } from './cityInstances';
import type { CityBuilding, Rect } from './cityPlan';
import { tierTopAt } from './cityPlan';

type RGB = [number, number, number];

const METAL = hexLinear(0xc3cad1);
const METAL_D = hexLinear(0x8d979f);
const DARK = hexLinear(0x3b4249);
const WHITE = hexLinear(0xf3f5f7);
const CONCRETE = hexLinear(0xdde2e8);
const PARAPET = hexLinear(0xeceff3);
const ORANGE = hexLinear(0xf08a24);
const SOLAR = hexLinear(0x2d4c6e);
const TANK = hexLinear(0xe2e6ea);
const TANK_ROOF = hexLinear(0x9ba5ae);
const PAD = hexLinear(0xd4dae0);

/** Flat roof tint (sRGB-ish grey-white) used by the generator for roof quads. */
export const ROOF_HEX = 0xdfe3e8;

const rgb = (c: RGB): [number, number, number] => c;

/** Door quad on the +Z face of a box. */
function door(buf: GeoBuffer, x: number, y: number, zFace: number, w: number, h: number): void {
  buf.wall(x, zFace + 0.03, x + w, zFace + 0.03, y, y + h, y + h, ...rgb(DARK));
}

/**
 * @param inst  optional sink for the repeated plain boxes; without one they are baked into `buf` instead.
 */
export function addRoofDetails(buf: GeoBuffer, b: CityBuilding, beacons: number[], inst?: InstanceSink): void {
  /** Plain box that is instanced when a sink is available (same colour either way). */
  const solid = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, c: RGB): void => {
    if (inst) inst.box(x0, y0, z0, x1, y1, z1, c[0], c[1], c[2]);
    else buf.box(x0, y0, z0, x1, y1, z1, c[0], c[1], c[2]);
  };
  const rng = createRng(b.seed);
  const top = b.tiers[b.tiers.length - 1]!;
  const flat = top.slantRise <= 0;
  const cx = (top.x0 + top.x1) / 2;
  const cz = (top.z0 + top.z1) / 2;

  /* ---------------------------------------------------------------- crown */
  if (b.crown !== 'none') {
    let px = cx, pz = cz;
    if (!flat) {
      // on a slanted top the crown sits near the high edge
      if (top.slantDir === 0) px = top.x1 - 2.5;
      else if (top.slantDir === 1) px = top.x0 + 2.5;
      else if (top.slantDir === 2) pz = top.z1 - 2.5;
      else pz = top.z0 + 2.5;
    }
    const y = tierTopAt(top, px, pz);
    if (b.crown === 'spire') {
      buf.box(px - 1.8, y, pz - 1.8, px + 1.8, y + 4, pz + 1.8, ...rgb(WHITE));
      buf.frustum(px, pz, y + 4, y + b.crownH, 1.25, 0, 6, ...rgb(METAL));
      if (b.landmark) buf.box(px - 2.0, y + 2.4, pz - 2.0, px + 2.0, y + 3.0, pz + 2.0, ...rgb(ORANGE));
    } else {
      buf.box(px - 0.22, y, pz - 0.22, px + 0.22, y + b.crownH, pz + 0.22, ...rgb(METAL));
      const yc = y + b.crownH * 0.72;
      buf.box(px - 1.8, yc, pz - 0.08, px + 1.8, yc + 0.16, pz + 0.08, ...rgb(METAL));
      buf.box(px - 0.08, yc + 2, pz - 1.4, px + 0.08, yc + 2.16, pz + 1.4, ...rgb(METAL));
    }
    if (b.topHeight >= 150) beacons.push(px, y + b.crownH, pz);
  } else if (b.roofY >= 150) {
    beacons.push(cx, b.roofY + 2.5, cz);
  }

  // orange collar on landmark towers (flat tops only: it hugs the top tier)
  if (b.landmark && flat) {
    const yb = top.y1 - top.floorH * 1.5;
    buf.box(top.x0 - 0.3, yb, top.z0 - 0.3, top.x1 + 0.3, yb + 0.9, top.z1 + 0.3, ...rgb(ORANGE));
  }

  /* --------------------------------------------------- orange band (white) */
  if (b.accent === 'band') {
    const t0 = b.tiers[0]!;
    const fl = Math.round((t0.y1 - t0.y0) / t0.floorH);
    if (fl >= 4) {
      const yb = t0.y0 + (fl - 2) * t0.floorH + 0.9;
      buf.box(t0.x0 - 0.3, yb, t0.z0 - 0.3, t0.x1 + 0.3, yb + 1.1, t0.z1 + 0.3, ...rgb(ORANGE));
    }
  }

  if (b.detail === 0 || !flat) return;

  /* ---------------------------------------------------------- roof clutter */
  const y = top.y1;
  const margin = b.detail === 2 ? 1.8 : 0.8;
  if (b.detail === 2) buf.frame(top.x0, top.z0, top.x1, top.z1, y, 0.9, 0.35, ...rgb(PARAPET));

  const ix0 = top.x0 + margin, ix1 = top.x1 - margin, iz0 = top.z0 + margin, iz1 = top.z1 - margin;
  const placed: Rect[] = [];
  const place = (w: number, d: number): Rect | null => {
    if (ix1 - ix0 < w || iz1 - iz0 < d) return null;
    for (let attempt = 0; attempt < 10; attempt++) {
      const x = lerp(ix0, ix1 - w, rng());
      const z = lerp(iz0, iz1 - d, rng());
      const r: Rect = { x0: x, x1: x + w, z0: z, z1: z + d };
      let ok = true;
      for (const p of placed) {
        if (r.x0 < p.x1 + 0.9 && r.x1 > p.x0 - 0.9 && r.z0 < p.z1 + 0.9 && r.z1 > p.z0 - 0.9) {
          ok = false;
          break;
        }
      }
      if (ok) {
        placed.push(r);
        return r;
      }
    }
    return null;
  };

  const topW = top.x1 - top.x0, topD = top.z1 - top.z0;

  // helipad on large roofs
  if (topW >= 32 && topD >= 32 && rng() < (b.detail === 2 ? 0.28 : 0.1)) {
    const rad = Math.min(9.5, Math.min(topW, topD) / 2 - 4);
    const hx = cx, hz = cz;
    placed.push({ x0: hx - rad, x1: hx + rad, z0: hz - rad, z1: hz + rad });
    buf.frustum(hx, hz, y, y + 0.3, rad + 0.4, rad + 0.4, 16, ...rgb(METAL_D), false);
    buf.disc(hx, hz, y + 0.3, rad + 0.4, 16, ...rgb(PAD));
    buf.annulus(hx, hz, y + 0.32, rad * 0.8, rad * 0.9, 24, ...rgb(ORANGE));
    const bw = rad * 0.1, bl = rad * 0.55;
    buf.roof(hx - rad * 0.3 - bw, hz - bl, hx - rad * 0.3 + bw, hz + bl, y + 0.34, ...rgb(WHITE));
    buf.roof(hx + rad * 0.3 - bw, hz - bl, hx + rad * 0.3 + bw, hz + bl, y + 0.34, ...rgb(WHITE));
    buf.roof(hx - rad * 0.3, hz - bw, hx + rad * 0.3, hz + bw, y + 0.34, ...rgb(WHITE));
  }

  // billboard / flag accents
  if (b.accent === 'billboard' && topW >= 18) {
    const pw = Math.min(14, topW - 6), ph = 4.2;
    const px = lerp(top.x0 + 2 + pw / 2, top.x1 - 2 - pw / 2, rng());
    const pz = top.z1 - 2.6;
    placed.push({ x0: px - pw / 2, x1: px + pw / 2, z0: pz - 0.5, z1: pz + 0.5 });
    buf.box(px - pw / 2 + 1, y, pz - 0.15, px - pw / 2 + 1.3, y + 2.2, pz + 0.15, ...rgb(METAL_D));
    buf.box(px + pw / 2 - 1.3, y, pz - 0.15, px + pw / 2 - 1, y + 2.2, pz + 0.15, ...rgb(METAL_D));
    buf.box(px - pw / 2, y + 2.2, pz - 0.2, px + pw / 2, y + 2.2 + ph, pz + 0.2, ...rgb(ORANGE));
    // abstract white mark on both faces
    buf.box(px - pw * 0.3, y + 3.0, pz - 0.24, px - pw * 0.3 + 1.2, y + 2.2 + ph - 0.8, pz + 0.24, ...rgb(WHITE));
    buf.box(px - pw * 0.3 + 2.2, y + 3.0, pz - 0.24, px + pw * 0.1, y + 3.7, pz + 0.24, ...rgb(WHITE));
  } else if (b.accent === 'flag') {
    const fx = top.x0 + 2.4, fz = top.z0 + 2.4;
    placed.push({ x0: fx - 1, x1: fx + 3, z0: fz - 1, z1: fz + 1 });
    buf.box(fx - 0.07, y, fz - 0.07, fx + 0.07, y + 7.5, fz + 0.07, ...rgb(METAL));
    const o = ORANGE;
    buf.tri(fx, y + 7.4, fz, fx + 2.5, y + 6.75, fz, fx, y + 6.1, fz, o[0], o[1], o[2]);
    buf.tri(fx, y + 7.4, fz, fx, y + 6.1, fz, fx + 2.5, y + 6.75, fz, o[0], o[1], o[2]);
  }

  const n = b.detail === 2 ? 6 + ((rng() * 8) | 0) : 2 + ((rng() * 3) | 0);
  let penthouses = 0;
  for (let i = 0; i < n; i++) {
    const pick = rng();
    if (pick < 0.12 && penthouses < 2 && topW > 14 && topD > 14) {
      // mechanical penthouse with door and cap slab
      const w = 6 + rng() * 6, d = 5 + rng() * 4, h = 3.2 + rng() * 2.2;
      const r = place(w, d);
      if (!r) continue;
      penthouses++;
      solid(r.x0, y, r.z0, r.x1, y + h, r.z1, WHITE);
      solid(r.x0 - 0.2, y + h, r.z0 - 0.2, r.x1 + 0.2, y + h + 0.3, r.z1 + 0.2, CONCRETE);
      door(buf, r.x0 + 1, y, r.z1, 1.5, 2.3);
      // louvre panel on the side
      buf.wall(r.x1 + 0.03, r.z1 - 1.2, r.x1 + 0.03, r.z0 + 1.2, y + 1, y + 2.6, y + 2.6, ...rgb(METAL_D));
    } else if (pick < 0.22) {
      // stair hut
      const r = place(3.2, 3.2);
      if (!r) continue;
      solid(r.x0, y, r.z0, r.x1, y + 2.7, r.z1, CONCRETE);
      door(buf, r.x0 + 0.8, y, r.z1, 1.2, 2.1);
    } else if (pick < 0.5) {
      // AC units in a row
      const cnt = 1 + ((rng() * 3) | 0);
      const uw = 1.9 + rng() * 1.2, ud = 1.3 + rng() * 0.7, uh = 1.1 + rng() * 0.7;
      const r = place(uw * cnt + (cnt - 1) * 0.4, ud);
      if (!r) continue;
      for (let k = 0; k < cnt; k++) {
        const x = r.x0 + k * (uw + 0.4);
        solid(x, y, r.z0, x + uw, y + uh, r.z1, METAL);
        buf.roof(x + 0.3, r.z0 + 0.3, x + uw - 0.3, r.z1 - 0.3, y + uh + 0.02, ...rgb(DARK));
      }
    } else if (pick < 0.62) {
      // water tank on legs
      const rad = 1.3 + rng() * 1.1, h = 2.4 + rng() * 1.6;
      const r = place(rad * 2 + 0.4, rad * 2 + 0.4);
      if (!r) continue;
      const tx = (r.x0 + r.x1) / 2, tz = (r.z0 + r.z1) / 2;
      const lg = rad * 0.7;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) solid(tx + sx * lg - 0.12, y, tz + sz * lg - 0.12, tx + sx * lg + 0.12, y + 1.2, tz + sz * lg + 0.12, METAL_D);
      buf.frustum(tx, tz, y + 1.2, y + 1.2 + h, rad, rad, 10, ...rgb(TANK), false);
      buf.frustum(tx, tz, y + 1.2 + h, y + 1.2 + h + 0.9, rad * 1.05, 0, 10, ...rgb(TANK_ROOF));
    } else if (pick < 0.72) {
      // ventilation stacks
      const cnt = 1 + ((rng() * 3) | 0);
      for (let k = 0; k < cnt; k++) {
        const r = place(1.2, 1.2);
        if (!r) break;
        const rad = 0.35 + rng() * 0.2, h = 1.6 + rng() * 1.8;
        buf.frustum((r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2, y, y + h, rad, rad, 6, ...rgb(METAL_D));
      }
    } else if (pick < 0.84) {
      // solar array: rows of tilted panels
      const rows = 2 + ((rng() * 3) | 0);
      const pw = 5 + rng() * 4;
      const r = place(pw, rows * 2.4);
      if (!r) continue;
      for (let k = 0; k < rows; k++) {
        const z0 = r.z0 + k * 2.4;
        buf.quad(r.x0, y + 1.1, z0, r.x0, y + 0.35, z0 + 1.9, r.x1, y + 0.35, z0 + 1.9, r.x1, y + 1.1, z0, ...rgb(SOLAR));
      }
    } else {
      // antenna mast
      const h = b.nearRoute ? 3 + rng() * 3 : 5 + rng() * 9; // near the route nothing may rise above minY + 12
      const r = place(1.4, 1.4);
      if (!r) continue;
      const mx = (r.x0 + r.x1) / 2, mz = (r.z0 + r.z1) / 2;
      solid(mx - 0.13, y, mz - 0.13, mx + 0.13, y + h, mz + 0.13, METAL);
      solid(mx - 0.8, y + h * 0.78, mz - 0.05, mx + 0.8, y + h * 0.78 + 0.1, mz + 0.05, METAL);
    }
  }
}
