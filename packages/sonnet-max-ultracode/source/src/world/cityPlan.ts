/**
 * City planning (pure data, no three.js): street grid, lots and building specifications.
 *
 * Everything is deterministic: each block derives its own RNG from (seed, block index), so the result
 * does not depend on iteration order. All rules about the route clearance live here so tests can
 * recompute them from the produced building list.
 */
import type { LevelData } from '../types';
import { clamp, createRng, lerp, smoothstep } from '../utils/math';

export const CITY_DEFAULT_SEED = 0x5eed1e5;

/** Plan-view clearance (m) of buildings that stay below the route roofs (<= minY + LOW_MARGIN). */
export const CLEAR_LOW = 18;
/** Plan-view clearance (m) of buildings taller than minY + LOW_MARGIN. */
export const CLEAR_TALL = 45;
export const LOW_MARGIN = 12;
/** Streets are generated this far (m) beyond the playable bounds; buildings up to BUILD_RADIUS. */
export const ROAD_EXTENT = 3300;
export const BUILD_RADIUS = 2400;
/** Plan distance from the playable area where the skyline towers start. */
export const SKYLINE_START = 220;

export interface Rect {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export type FacadeKind = 'white' | 'glass';
export type CrownKind = 'none' | 'spire' | 'mast';
export type AccentKind = 'none' | 'band' | 'billboard' | 'flag';

export interface Tier extends Rect {
  y0: number;
  y1: number;
  kind: FacadeKind;
  /** Floor height (m): one texture tile is one floor high. */
  floorH: number;
  /** Bay width (m): one texture tile is one bay wide. */
  bayW: number;
  /** Direction in which a slanted top rises (0:+x 1:-x 2:+z 3:-z); ignored if slantRise = 0. */
  slantDir: number;
  slantRise: number;
}

export interface CityBuilding {
  id: number;
  tiers: Tier[];
  /** Lowest tier footprint (contains every other tier and clutter). */
  footprint: Rect;
  /** y of the highest roof edge (slanted tops included), without crown. */
  roofY: number;
  /** Highest point including spire / mast. */
  topHeight: number;
  crown: CrownKind;
  crownH: number;
  accent: AccentKind;
  /** Facade tint (sRGB hex), multiplied with the texture. */
  tint: number;
  /** 0 = flat roof only, 1 = a little clutter, 2 = parapet + full clutter. */
  detail: 0 | 1 | 2;
  landmark: boolean;
  /** Within CLEAR_TALL of an exclusion box: roof + clutter stay below minY + LOW_MARGIN. */
  nearRoute: boolean;
  /** Plan distance from the playable bounds. */
  dp: number;
  /** Seed for clutter generation. */
  seed: number;
  /** District noise (0..1) at the lot. */
  district: number;
}

export interface Road {
  /** Centre line coordinate (x for N-S streets, z for E-W streets). */
  c: number;
  w: number;
  avenue: boolean;
}

export interface CityPlan {
  buildings: CityBuilding[];
  /** N-S streets (constant x), ascending. */
  xRoads: Road[];
  /** E-W streets (constant z), ascending. */
  zRoads: Road[];
  bounds: Rect;
  exclusion: Rect[];
  minY: number;
  centre: { x: number; z: number };
}

/* ------------------------------------------------------------------ helpers */

export function rectDist(a: Rect, b: Rect): number {
  const dx = Math.max(0, a.x0 - b.x1, b.x0 - a.x1);
  const dz = Math.max(0, a.z0 - b.z1, b.z0 - a.z1);
  return Math.hypot(dx, dz);
}

/** Highest point of the top tier flat/slanted roof along each tier. */
export function tierTopAt(t: Tier, x: number, z: number): number {
  if (t.slantRise <= 0) return t.y1;
  let f: number;
  switch (t.slantDir) {
    case 0: f = (x - t.x0) / (t.x1 - t.x0); break;
    case 1: f = (t.x1 - x) / (t.x1 - t.x0); break;
    case 2: f = (z - t.z0) / (t.z1 - t.z0); break;
    default: f = (t.z1 - z) / (t.z1 - t.z0); break;
  }
  return t.y1 + t.slantRise * clamp(f, 0, 1);
}

function hash3(seed: number, a: number, b: number): number {
  let h = (seed ^ Math.imul(a | 0, 0x27d4eb2d) ^ Math.imul(b | 0, 0x165667b1)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Smooth value noise in 0..1. */
function valueNoise(seed: number, x: number, z: number): number {
  const ix = Math.floor(x), iz = Math.floor(z);
  const fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const n = (a: number, b: number): number => hash3(seed, a, b) / 4294967296;
  return lerp(lerp(n(ix, iz), n(ix + 1, iz), sx), lerp(n(ix, iz + 1), n(ix + 1, iz + 1), sx), sz);
}

const WHITE_TINTS = [0xffffff, 0xf7f9fc, 0xf1f5f9, 0xfbf7ef, 0xeaf0f7, 0xf5f2ec, 0xf9fafb];
const GLASS_TINTS = [0xc8e0f2, 0xaed0ec, 0xbcd9e8, 0x9fc6e6, 0xb4d8dc, 0xc4d8f0, 0xa6c8e2];
const FLOOR_WHITE = [3.6, 3.9, 4.2];
const BAY_WHITE = [3.6, 4.2, 4.8];
const FLOOR_GLASS = [3.9, 4.2];
const BAY_GLASS = [4.5, 5.1, 5.7];

/** Street centre lines with widths; every 5th street is a wide avenue. */
function genRoads(rng: () => number, lo: number, hi: number, centre: number): Road[] {
  const roads: Road[] = [];
  let cursor = lo;
  let i = 0;
  while (cursor < hi) {
    const avenue = i % 5 === 2;
    const w = avenue ? 26 + rng() * 8 : 14 + rng() * 4;
    roads.push({ c: cursor + w / 2, w, avenue });
    cursor += w;
    // blocks grow slightly toward the horizon: fewer, larger lots for towers
    const far = smoothstep(1200, 3000, Math.abs(cursor - centre));
    cursor += (62 + rng() * 66) * (1 + 0.45 * far);
    i++;
  }
  return roads;
}

/**
 * Subtract the Chebyshev-expanded exclusion boxes from `rect` until every remainder keeps at least
 * `d` metres (Euclidean, in plan) from all of them. Returns null if nothing usable is left.
 */
function fitRect(rect: Rect, d: number, excl: Rect[], minSize: number): Rect | null {
  let r = rect;
  for (let iter = 0; iter < 10; iter++) {
    let hit: Rect | null = null;
    for (let i = 0; i < excl.length; i++) {
      if (rectDist(r, excl[i]!) < d) {
        hit = excl[i]!;
        break;
      }
    }
    if (!hit) return r;
    const e = d + 0.5;
    const cands: Rect[] = [
      { x0: r.x0, x1: Math.min(r.x1, hit.x0 - e), z0: r.z0, z1: r.z1 },
      { x0: Math.max(r.x0, hit.x1 + e), x1: r.x1, z0: r.z0, z1: r.z1 },
      { x0: r.x0, x1: r.x1, z0: r.z0, z1: Math.min(r.z1, hit.z0 - e) },
      { x0: r.x0, x1: r.x1, z0: Math.max(r.z0, hit.z1 + e), z1: r.z1 },
    ];
    let best: Rect | null = null;
    let bestArea = 0;
    for (const c of cands) {
      const w = c.x1 - c.x0, h = c.z1 - c.z0;
      if (w < minSize || h < minSize) continue;
      if (w * h > bestArea) {
        bestArea = w * h;
        best = c;
      }
    }
    if (!best) return null;
    r = best;
  }
  return null;
}

/** Shrink a rect by random per-side insets (fractions of its size); keeps >= minSize. */
function insetRect(r: () => number, rc: Rect, fMin: number, fMax: number, minSize: number): Rect {
  const w = rc.x1 - rc.x0, d = rc.z1 - rc.z0;
  const out = {
    x0: rc.x0 + w * lerp(fMin, fMax, r()),
    x1: rc.x1 - w * lerp(fMin, fMax, r()),
    z0: rc.z0 + d * lerp(fMin, fMax, r()),
    z1: rc.z1 - d * lerp(fMin, fMax, r()),
  };
  if (out.x1 - out.x0 < minSize || out.z1 - out.z0 < minSize) {
    const f = Math.min(fMin, 0.08);
    return { x0: rc.x0 + w * f, x1: rc.x1 - w * f, z0: rc.z0 + d * f, z1: rc.z1 - d * f };
  }
  return out;
}

/* --------------------------------------------------------------------- plan */

export function planCity(level: LevelData, seed: number = CITY_DEFAULT_SEED): CityPlan {
  const bb = level.bounds;
  const bounds: Rect = { x0: bb.minX, x1: bb.maxX, z0: bb.minZ, z1: bb.maxZ };
  const excl: Rect[] = level.exclusion.map((e) => ({ x0: e.minX, x1: e.maxX, z0: e.minZ, z1: e.maxZ }));
  const minY = bb.minY;
  const lowCap = minY + LOW_MARGIN;
  const cx = (bounds.x0 + bounds.x1) / 2;
  const cz = (bounds.z0 + bounds.z1) / 2;

  const roadRng = createRng(hash3(seed, 11, 22));
  const xRoads = genRoads(roadRng, bounds.x0 - ROAD_EXTENT - roadRng() * 90, bounds.x1 + ROAD_EXTENT, cx);
  const zRoads = genRoads(roadRng, bounds.z0 - ROAD_EXTENT - roadRng() * 90, bounds.z1 + ROAD_EXTENT, cz);

  const district = (x: number, z: number): number =>
    0.6 * valueNoise(seed ^ 0x1234, x / 900, z / 900) + 0.4 * valueNoise(seed ^ 0x9876, x / 330 + 17, z / 330 - 9);

  const buildings: CityBuilding[] = [];

  const tryBuilding = (r: () => number, lot: Rect, blockId: number): void => {
    let rect = lot;
    const w0 = rect.x1 - rect.x0, d0 = rect.z1 - rect.z0;
    if (Math.min(w0, d0) < 15) return;
    const dp0 = rectDist(rect, bounds);
    const dn = district((rect.x0 + rect.x1) / 2, (rect.z0 + rect.z1) / 2);

    /* ---- height by zone ---- */
    let H: number;
    let tower = false;
    if (dp0 < SKYLINE_START) {
      // below / around the route: 15..95 m, rooftops visible from above
      H = 15 + 80 * clamp(Math.pow(r(), 1.5) * (0.55 + 0.85 * dn), 0, 1);
    } else {
      const t = smoothstep(SKYLINE_START, 1800, dp0);
      const pTower = (0.03 + 0.3 * t) * (0.35 + 1.3 * dn);
      if (Math.min(w0, d0) >= 30 && r() < pTower) {
        tower = true;
        // roof 150..285 m; slant (<= 16 m), lantern (<= 13 m) and spire (<= 48 m) bring the tip to <= ~340 m
        H = 150 + 135 * Math.pow(r(), 1.2) * (0.5 + 0.5 * t);
      } else {
        H = Math.min(140, 20 + (65 + 60 * t) * Math.pow(r(), 1.4) * (0.55 + 0.9 * dn));
      }
    }

    /* ---- route rules ---- */
    if (rectDist(rect, bounds) < 10) H = Math.min(H, Math.max(15, minY - 6)); // stay below the playable roofs
    const exclDist = (rc: Rect): number => {
      let m = Infinity;
      for (let i = 0; i < excl.length; i++) m = Math.min(m, rectDist(rc, excl[i]!));
      return m;
    };
    // Anything within CLEAR_TALL of the route stays low: roof (plus <= 7 m of clutter) never exceeds minY + LOW_MARGIN,
    // and keeps CLEAR_LOW from every exclusion box. Taller buildings are only allowed beyond CLEAR_TALL.
    if (exclDist(rect) < CLEAR_TALL) H = Math.min(H, Math.max(12, lowCap - 7));
    if (exclDist(rect) < CLEAR_LOW) {
      const fitted = fitRect(rect, CLEAR_LOW, excl, 14);
      if (!fitted) return;
      rect = fitted;
    }
    const dEx = exclDist(rect);
    const nearRoute = dEx < CLEAR_TALL;

    const w = rect.x1 - rect.x0, d = rect.z1 - rect.z0;
    const minDim = Math.min(w, d);
    if (minDim < 14) return;
    // slenderness limits
    if (tower && minDim < 26) tower = false;
    H = Math.min(H, tower ? minDim * 7 + 20 : minDim * 5 + 24);
    if (!tower) H = Math.min(H, 140);
    H = Math.max(H, 12);

    /* ---- facade kind ---- */
    const pGlass = tower ? 0.8 : H > 70 ? 0.55 : H > 40 ? 0.34 : 0.2;
    const kind: FacadeKind = r() < pGlass ? 'glass' : 'white';
    const fhOf = (k: FacadeKind): number => (k === 'white' ? FLOOR_WHITE[(r() * 3) | 0]! : FLOOR_GLASS[(r() * 2) | 0]!);
    const bwOf = (k: FacadeKind): number => (k === 'white' ? BAY_WHITE[(r() * 3) | 0]! : BAY_GLASS[(r() * 3) | 0]!);
    const mk = (rc: Rect, y0: number, floors: number, k: FacadeKind, fh: number, bw: number): Tier => ({
      x0: rc.x0, x1: rc.x1, z0: rc.z0, z1: rc.z1,
      y0, y1: y0 + floors * fh, kind: k, floorH: fh, bayW: bw, slantDir: 0, slantRise: 0,
    });
    const floorsFor = (h: number, fh: number): number => Math.max(3, Math.floor(h / fh));

    /* ---- massing ---- */
    const tiers: Tier[] = [];
    const massing = r();
    if (H >= 80 && minDim >= 34 && massing < 0.28) {
      // podium + tower
      const pf = 3 + ((r() * 3) | 0);
      tiers.push(mk(rect, 0, pf, 'white', 4.5, 5.4));
      const upKind: FacadeKind = r() < 0.75 ? 'glass' : 'white';
      const fh = fhOf(upKind);
      const rc = insetRect(r, rect, 0.1, 0.22, 14);
      tiers.push(mk(rc, tiers[0]!.y1, floorsFor(H - tiers[0]!.y1, fh), upKind, fh, bwOf(upKind)));
    } else if (H >= 60 && minDim >= 24 && massing < 0.78) {
      // stepped / setback massing with one consistent window rhythm
      const fh = fhOf(kind);
      const bw = bwOf(kind);
      const fr = H >= 110 && r() < 0.6 ? [0.5, 0.3, 0.2] : [0.62, 0.38];
      let rc = rect;
      let y = 0;
      for (let i = 0; i < fr.length; i++) {
        const f = floorsFor(H * fr[i]!, fh);
        tiers.push(mk(rc, y, f, kind, fh, bw));
        y = tiers[i]!.y1;
        const next = insetRect(r, rc, 0.07, 0.2, 11);
        if (next.x1 - next.x0 < 11 || next.z1 - next.z0 < 11) break;
        rc = next;
      }
    } else {
      const fh = fhOf(kind);
      tiers.push(mk(rect, 0, floorsFor(H, fh), kind, fh, bwOf(kind)));
    }

    /* ---- crown ---- */
    let crown: CrownKind = 'none';
    let crownH = 0;
    const top = tiers[tiers.length - 1]!;
    if (tower) {
      if (r() < 0.55) {
        // lantern: a small glass cap above the roof
        const rc = insetRect(r, top, 0.2, 0.3, 8);
        const lantern = mk(rc, top.y1, 3, 'glass', top.floorH, top.bayW);
        tiers.push(lantern);
      } else if (top.kind === 'glass' && r() < 0.35 && top.x1 - top.x0 > 20 && top.z1 - top.z0 > 20) {
        top.slantDir = (r() * 4) | 0;
        const along = top.slantDir < 2 ? top.x1 - top.x0 : top.z1 - top.z0;
        top.slantRise = clamp(along * 0.22, 5, 16);
      }
      const c = r();
      if (c < 0.5) {
        crown = 'spire';
        crownH = 22 + r() * 26;
      } else if (c < 0.85) {
        crown = 'mast';
        crownH = 14 + r() * 18;
      }
    } else if (H >= 70 && r() < 0.12) {
      crown = 'mast';
      crownH = 10 + r() * 12;
    }

    const last = tiers[tiers.length - 1]!;
    const roofY = last.y1 + last.slantRise;
    const topHeight = roofY + crownH;
    // final safety net: the rules are about the tallest point
    if (nearRoute && topHeight > lowCap - 0.5) return;

    /* ---- accents / detail ---- */
    const dp = rectDist(rect, bounds);
    let accent: AccentKind = 'none';
    const ar = r();
    // (dp > 60: the orange band overhangs the footprint by 0.3 m, keep that well clear of the route)
    if (dp > 60 && dp < 1500 && tiers[0]!.kind === 'white' && H <= 120 && ar < 0.14) accent = 'band';
    else if (dp < 700 && H < 100 && ar > 0.14 && ar < 0.2) accent = 'billboard';
    else if (dp < 500 && !nearRoute && ar > 0.2 && ar < 0.25) accent = 'flag';

    const tintList = tiers[0]!.kind === 'white' ? WHITE_TINTS : GLASS_TINTS;
    const tint = tintList[(r() * tintList.length) | 0]!;
    const detail: 0 | 1 | 2 = dp < 450 ? 2 : dp < 1300 ? 1 : 0;

    buildings.push({
      id: buildings.length,
      tiers,
      footprint: { x0: tiers[0]!.x0, x1: tiers[0]!.x1, z0: tiers[0]!.z0, z1: tiers[0]!.z1 },
      roofY,
      topHeight,
      crown,
      crownH,
      accent,
      tint,
      detail,
      landmark: false,
      nearRoute,
      dp,
      seed: hash3(seed, blockId, buildings.length),
      district: dn,
    });
  };

  for (let ix = 0; ix + 1 < xRoads.length; ix++) {
    const rx0 = xRoads[ix]!, rx1 = xRoads[ix + 1]!;
    for (let iz = 0; iz + 1 < zRoads.length; iz++) {
      const rz0 = zRoads[iz]!, rz1 = zRoads[iz + 1]!;
      const block: Rect = { x0: rx0.c + rx0.w / 2, x1: rx1.c - rx1.w / 2, z0: rz0.c + rz0.w / 2, z1: rz1.c - rz1.w / 2 };
      if (rectDist(block, bounds) > BUILD_RADIUS) continue;
      const blockId = ix * 4099 + iz;
      const r = createRng(hash3(seed, ix, iz));
      const dpB = rectDist(block, bounds);
      const inset = 2.5 + r() * 2.5;
      const inner: Rect = { x0: block.x0 + inset, x1: block.x1 - inset, z0: block.z0 + inset, z1: block.z1 - inset };
      const W = inner.x1 - inner.x0, D = inner.z1 - inner.z0;
      if (W < 20 || D < 20) continue;
      const lotTarget = lerp(48, 95, smoothstep(300, 1800, dpB)) * (0.8 + 0.4 * r());
      const nx = clamp(Math.round(W / lotTarget), 1, 3);
      const nz = clamp(Math.round(D / lotTarget), 1, 3);
      // jittered split lines
      const cutsX: number[] = [inner.x0];
      for (let k = 1; k < nx; k++) cutsX.push(lerp(inner.x0, inner.x1, k / nx) + (r() - 0.5) * 0.24 * (W / nx));
      cutsX.push(inner.x1);
      const cutsZ: number[] = [inner.z0];
      for (let k = 1; k < nz; k++) cutsZ.push(lerp(inner.z0, inner.z1, k / nz) + (r() - 0.5) * 0.24 * (D / nz));
      cutsZ.push(inner.z1);
      const gap = 2 + r() * 3;
      for (let a = 0; a < nx; a++) {
        for (let b = 0; b < nz; b++) {
          const lot: Rect = {
            x0: cutsX[a]! + gap / 2, x1: cutsX[a + 1]! - gap / 2,
            z0: cutsZ[b]! + gap / 2, z1: cutsZ[b + 1]! - gap / 2,
          };
          tryBuilding(r, lot, blockId);
        }
      }
    }
  }

  // landmarks: the tallest towers at mid distance get a spire (and an orange collar)
  const cands = buildings
    .filter((b) => b.dp > 280 && b.dp < 1500 && b.topHeight > 170)
    .sort((a, b) => b.topHeight - a.topHeight || a.id - b.id)
    .slice(0, 14);
  for (const b of cands) {
    b.landmark = true;
    if (b.crown !== 'spire') {
      b.crown = 'spire';
      b.crownH = 28 + (b.id % 7) * 3;
      b.topHeight = b.roofY + b.crownH;
    }
  }

  return { buildings, xRoads, zRoads, bounds, exclusion: excl, minY, centre: { x: cx, z: cz } };
}
