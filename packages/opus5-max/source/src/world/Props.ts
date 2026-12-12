/**
 * Rooftop set dressing.
 *
 * Every prop is a handful of boxes pushed into the shared LevelBuilder, so the
 * whole level still merges down to a few dozen draw calls. Red props double as
 * runner-vision: anything you are meant to interact with is red.
 */

import { LevelBuilder } from './Builder';
import { ColliderFlags } from './CollisionWorld';
import { mulberry32 } from '../core/MathUtils';

const STATIC = ColliderFlags.NoWallRun | ColliderFlags.NoVault;
/** Parapets and railings are furniture: never climbed, vaulted or run on. */
const PARAPET = STATIC | ColliderFlags.NoMantle;
const RUNNER = ColliderFlags.Runner;

/** Air-conditioning box with a grille and a fan housing. */
export function acUnit(b: LevelBuilder, x: number, y: number, z: number, w = 2.0, h = 1.0, d = 1.6, red = false): void {
  b.box(x, y + h / 2, z, w, h, d, red ? 'red' : 'concrete', { flags: red ? RUNNER : 0 });
  b.box(x, y + h + 0.06, z, w * 0.82, 0.12, d * 0.82, 'darkMetal', { collide: false });
  b.cylinder(x, y + h + 0.16, z, Math.min(w, d) * 0.3, 0.14, 'darkMetal', { collide: false, segments: 12 });
  b.box(x, y + h * 0.55, z + d / 2 + 0.03, w * 0.7, h * 0.5, 0.06, 'grate', { collide: false });
}

/** Low red duct the player vaults over (or auto-vaults while sprinting). */
export function vaultDuct(b: LevelBuilder, x: number, y: number, z: number, length: number, height = 0.95, axis: 'x' | 'z' = 'z'): void {
  const sx = axis === 'z' ? 1.1 : length;
  const sz = axis === 'z' ? length : 1.1;
  b.box(x, y + height / 2, z, sx, height, sz, 'red', { flags: RUNNER });
  // ribs
  const n = Math.max(2, Math.round(length / 1.6));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5;
    const ox = axis === 'z' ? 0 : t * length;
    const oz = axis === 'z' ? t * length : 0;
    b.box(x + ox, y + height + 0.03, z + oz, axis === 'z' ? 1.22 : 0.16, 0.07, axis === 'z' ? 0.16 : 1.22, 'darkMetal', { collide: false });
  }
  // feet
  b.box(x, y + 0.04, z, sx * 1.15, 0.08, sz * 1.02, 'darkMetal', { collide: false });
}

/**
 * Overhead duct bridge: the underside is low enough that the player has to
 * slide through it. `clearance` is the free height above the roof.
 */
export function slideDuct(
  b: LevelBuilder,
  x: number, y: number, z: number,
  span: number, clearance = 1.2, axis: 'x' | 'z' = 'z', depth = 1.2,
): void {
  const h = 1.5;
  const sx = axis === 'z' ? depth : span;
  const sz = axis === 'z' ? span : depth;
  b.box(x, y + clearance + h / 2, z, sx, h, sz, 'red', { flags: STATIC | RUNNER });
  // Support legs at each end.
  for (const s of [-1, 1]) {
    const ox = axis === 'z' ? 0 : (s * span) / 2 - s * 0.3;
    const oz = axis === 'z' ? (s * span) / 2 - s * 0.3 : 0;
    b.box(x + ox, y + clearance / 2, z + oz, 0.34, clearance, 0.34, 'darkMetal', { flags: STATIC });
  }
  // Rib detail along the top.
  const n = Math.max(3, Math.round(span / 2));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n - 0.5;
    const ox = axis === 'z' ? 0 : t * span;
    const oz = axis === 'z' ? t * span : 0;
    b.box(x + ox, y + clearance + h + 0.05, z + oz,
      axis === 'z' ? depth + 0.12 : 0.18, 0.1, axis === 'z' ? 0.18 : depth + 0.12,
      'darkMetal', { collide: false });
  }
}

/** Parapet wall segment (never wall-runnable or vaultable). */
export function parapet(
  b: LevelBuilder,
  x0: number, z0: number, x1: number, z1: number, y: number, h = 0.92, t = 0.34,
): void {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const sx = Math.max(Math.abs(x1 - x0), t);
  const sz = Math.max(Math.abs(z1 - z0), t);
  b.box(cx, y + h / 2, cz, sx, h, sz, 'wall', { flags: PARAPET });
  b.box(cx, y + h + 0.045, cz, sx + 0.1, 0.09, sz + 0.1, 'trim', { collide: false });
}

/** Steel railing with red uprights — used on bridges and exposed edges. */
export function railing(
  b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, red = true, h = 1.0,
): void {
  const horizontal = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const len = horizontal ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const mat = red ? 'red' : 'darkMetal';
  for (const hy of [h, h * 0.55]) {
    b.box(cx, y + hy, cz, horizontal ? len : 0.07, 0.07, horizontal ? 0.07 : len, mat, { collide: false });
  }
  const posts = Math.max(2, Math.round(len / 2.2));
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    const px = x0 + (x1 - x0) * t;
    const pz = z0 + (z1 - z0) * t;
    b.box(px, y + h / 2, pz, 0.08, h, 0.08, mat, { collide: false });
  }
  // A thin collider so the player cannot walk through the railing.
  b.collider(
    Math.min(x0, x1) - (horizontal ? 0 : 0.12), y, Math.min(z0, z1) - (horizontal ? 0.12 : 0),
    Math.max(x0, x1) + (horizontal ? 0 : 0.12), y + h, Math.max(z0, z1) + (horizontal ? 0.12 : 0),
    PARAPET,
  );
}

/** Rooftop access block with a red door — classic Mirror's Edge furniture. */
export function roofDoor(b: LevelBuilder, x: number, y: number, z: number, facing: 'px' | 'nx' | 'pz' | 'nz'): void {
  const w = 2.6, h = 2.9, d = 2.2;
  b.box(x, y + h / 2, z, w, h, d, 'wall', { flags: STATIC });
  b.box(x, y + h + 0.08, z, w + 0.2, 0.16, d + 0.2, 'trim', { collide: false });
  const off = 0.02;
  const doorW = 1.1, doorH = 2.1;
  if (facing === 'px') b.box(x + w / 2 + off, y + doorH / 2, z, 0.08, doorH, doorW, 'red', { collide: false });
  else if (facing === 'nx') b.box(x - w / 2 - off, y + doorH / 2, z, 0.08, doorH, doorW, 'red', { collide: false });
  else if (facing === 'pz') b.box(x, y + doorH / 2, z + d / 2 + off, doorW, doorH, 0.08, 'red', { collide: false });
  else b.box(x, y + doorH / 2, z - d / 2 - off, doorW, doorH, 0.08, 'red', { collide: false });
}

/** Mast with guy wires and a red aircraft-warning band. */
export function antenna(b: LevelBuilder, x: number, y: number, z: number, h = 7): void {
  b.cylinder(x, y + h / 2, z, 0.12, h, 'darkMetal', { collide: false, segments: 8 });
  b.box(x, y + 0.12, z, 1.1, 0.24, 1.1, 'concrete', { flags: STATIC });
  for (let i = 1; i <= 3; i++) {
    const yy = y + (h * i) / 4;
    b.cylinder(x, yy, z, 0.34, 0.1, 'red', { collide: false, segments: 10, rotX: Math.PI / 2 });
  }
  b.cylinder(x, y + h + 0.2, z, 0.1, 0.4, 'red', { collide: false, segments: 8 });
}

/** Red pipe run along the roof — pure decoration, reads as "route" colour. */
export function pipeRun(
  b: LevelBuilder, x0: number, z0: number, x1: number, z1: number, y: number, r = 0.16, red = true,
): void {
  const horizontal = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const len = horizontal ? Math.abs(x1 - x0) : Math.abs(z1 - z0);
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  b.cylinder(cx, y + r + 0.22, cz, r, len, red ? 'red' : 'darkMetal', {
    collide: false, segments: 10,
    rotZ: horizontal ? Math.PI / 2 : 0,
    rotX: horizontal ? 0 : Math.PI / 2,
  });
  const brackets = Math.max(2, Math.round(len / 3.5));
  for (let i = 0; i <= brackets; i++) {
    const t = i / brackets;
    b.box(x0 + (x1 - x0) * t, y + 0.11, z0 + (z1 - z0) * t, 0.2, 0.22, 0.2, 'darkMetal', { collide: false });
  }
}

/** Dark steel walkway panel laid into the roof (see the reference shot). */
export function gratingPanel(b: LevelBuilder, x: number, y: number, z: number, w: number, d: number): void {
  // Flush with the deck, so it must not cast a shadow (that only produces acne).
  b.box(x, y + 0.03, z, w, 0.06, d, 'grate', { collide: false, castShadow: false });
  b.box(x, y + 0.015, z, w + 0.14, 0.05, d + 0.14, 'darkMetal', { collide: false, castShadow: false });
}

/** Glass penthouse / stair core sitting on a roof. */
export function penthouse(
  b: LevelBuilder, x: number, y: number, z: number, w: number, h: number, d: number, glass = true,
): void {
  b.box(x, y + h / 2, z, w, h, d, glass ? 'facadeGlass' : 'wall', { flags: STATIC, tileY: 10 });
  b.box(x, y + h + 0.1, z, w + 0.3, 0.2, d + 0.3, 'trim', { collide: false });
  b.box(x, y + 0.08, z, w + 0.24, 0.16, d + 0.24, 'concrete', { collide: false });
}

/** Water tank on short legs. */
export function waterTank(b: LevelBuilder, x: number, y: number, z: number, r = 1.3, h = 2.2): void {
  b.cylinder(x, y + 0.9 + h / 2, z, r, h, 'trim', { collide: false, segments: 12 });
  b.cylinder(x, y + 0.9 + h + 0.12, z, r * 0.9, 0.24, 'darkMetal', { collide: false, segments: 12, radiusTop: r * 0.2 });
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
    b.box(x + dx * r * 0.62, y + 0.45, z + dz * r * 0.62, 0.14, 0.9, 0.14, 'darkMetal', { collide: false });
  }
  b.collider(x - r, y, z - r, x + r, y + 0.9 + h, z + r, STATIC);
}

/** Flat red paint marking on the deck — the game's primary route signpost. */
export function paintMark(b: LevelBuilder, x: number, y: number, z: number, w: number, d: number): void {
  b.box(x, y + 0.012, z, w, 0.024, d, 'redPaint', { collide: false, castShadow: false });
}

/** Red chevrons pointing the way. `dir` is a unit-ish direction in XZ. */
export function chevrons(
  b: LevelBuilder, x: number, y: number, z: number, dx: number, dz: number, count = 3, scale = 1,
): void {
  const len = Math.hypot(dx, dz) || 1;
  const ux = dx / len, uz = dz / len;
  const px = -uz, pz = ux;
  for (let i = 0; i < count; i++) {
    const ox = x + ux * i * 1.5 * scale;
    const oz = z + uz * i * 1.5 * scale;
    for (const s of [-1, 1]) {
      const cx = ox + px * s * 0.55 * scale - ux * 0.3 * scale;
      const cz = oz + pz * s * 0.55 * scale - uz * 0.3 * scale;
      b.box(cx, y + 0.012, cz, 0.22 * scale, 0.024, 1.5 * scale, 'redPaint', {
        collide: false, castShadow: false,
        rotY: Math.atan2(ux, uz) + s * 0.6,
      });
    }
  }
}

/** Small cluster of roof clutter, deterministic per seed. */
export function clutter(b: LevelBuilder, seed: number, x0: number, x1: number, z0: number, z1: number, y: number, count = 5): void {
  const rnd = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = x0 + rnd() * (x1 - x0);
    const z = z0 + rnd() * (z1 - z0);
    const pick = rnd();
    if (pick < 0.42) {
      acUnit(b, x, y, z, 1.4 + rnd() * 1.1, 0.7 + rnd() * 0.5, 1.1 + rnd() * 0.8);
    } else if (pick < 0.62) {
      b.box(x, y + 0.26, z, 1.0 + rnd(), 0.52, 0.9 + rnd() * 0.6, 'darkMetal', { flags: ColliderFlags.NoWallRun });
    } else if (pick < 0.78) {
      gratingPanel(b, x, y, z, 1.6 + rnd() * 1.4, 1.4 + rnd() * 1.2);
    } else if (pick < 0.9) {
      b.cylinder(x, y + 0.45, z, 0.32, 0.9, 'darkMetal', { collide: false, segments: 10 });
      b.cylinder(x, y + 0.92, z, 0.3, 0.1, 'red', { collide: false, segments: 10 });
    } else {
      waterTank(b, x, y, z, 1.0 + rnd() * 0.4, 1.8 + rnd() * 0.8);
    }
  }
}

/** Stepped ramp: a solid wedge visually, a short flight of steps to collide with. */
export function ramp(
  b: LevelBuilder,
  x0: number, x1: number, z0: number, z1: number, yBase: number, yTop: number, steps = 7,
): void {
  const len = x1 - x0;
  const rise = yTop - yBase;
  const angle = Math.atan2(rise, len);
  const hyp = Math.hypot(len, rise);
  // Visual slab, tilted.
  b.box((x0 + x1) / 2, yBase + rise / 2 + 0.06, (z0 + z1) / 2, hyp, 0.16, Math.abs(z1 - z0), 'red', {
    collide: false, rotZ: angle,
  });
  // Side cheeks so it reads as a solid wedge.
  for (const z of [z0 + 0.08, z1 - 0.08]) {
    b.box((x0 + x1) / 2, yBase + rise / 2, z, hyp, 0.1, 0.16, 'red', { collide: false, rotZ: angle });
  }
  // Collision stairs hidden under the slab.
  for (let i = 0; i < steps; i++) {
    const sx0 = x0 + (len * i) / steps;  // hidden collision stair under the slab
    const sx1 = x0 + (len * (i + 1)) / steps;
    const top = yBase + (rise * (i + 1)) / steps;
    b.collider(sx0, yBase - 0.4, Math.min(z0, z1), sx1, top, Math.max(z0, z1), ColliderFlags.NoWallRun | ColliderFlags.NoVault);
    b.box((sx0 + sx1) / 2, (yBase + top) / 2, (z0 + z1) / 2, sx1 - sx0, top - yBase, Math.abs(z1 - z0) - 0.3, 'red', {
      collide: false, castShadow: false,
    });
  }
}
