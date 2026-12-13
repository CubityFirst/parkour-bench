/**
 * ROOFTOP FLOW - reusable rooftop prop kits.
 *
 * Every function here returns plain `Brush[]` in WORLD SPACE, so `LevelData.ts`
 * reads as a list of placements rather than a wall of box literals. This module
 * is deliberately three-free and DOM-free: the same data drives the renderer,
 * the collision world and the headless completability test.
 *
 * Conventions used throughout:
 *   - "north" is -Z, "south" is +Z, "east" is +X, "west" is -X.
 *   - A brush's `pos` is its CENTRE; `size` is full extents before `rotY`.
 *   - `rotY` follows three.js' Y rotation, so local (lx, lz) lands at world
 *     (lx*cos + lz*sin, -lx*sin + lz*cos). Hence rotY = 0 points local +X at
 *     world +X, and rotY = PI/2 points it at world -Z.
 *   - Red is reserved for traversal: things you vault, wall-run, land on, run up
 *     or must aim at. The only exception is the small flag bunting from the
 *     reference photo, which uses the deeper `redDark` and never sits on a deck.
 */

import type { Brush, MaterialKey } from '../core/Types.ts';

/* ------------------------------------------------------------------ */
/* Shared dimensions                                                    */
/* ------------------------------------------------------------------ */

/** Thickness of a roof deck slab; the tower body hangs below this. */
const DECK_THICKNESS = 0.6;
/** Standard parapet height and thickness (SPEC section 4). */
const PARAPET_HEIGHT = 1.0;
const PARAPET_THICKNESS = 0.35;
/** The deck overhangs the tower body by this much on every side. */
const TOWER_INSET = 0.2;
/** Every tower body reaches this far down so nothing ever looks like it floats. */
const TOWER_BOTTOM = -400;
/** Height of a red runner-vision kerb strip. */
const KERB_HEIGHT = 0.08;
/** How far a kerb strip is inset from the edge it marks. */
const KERB_INSET = 0.3;

type Side = 'north' | 'south' | 'east' | 'west';

const ALL_SIDES: Side[] = ['north', 'south', 'east', 'west'];

/* ------------------------------------------------------------------ */
/* Small internal builders                                              */
/* ------------------------------------------------------------------ */

/** Solid box helper. */
function box(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: MaterialKey,
  tag: string,
): Brush {
  return { pos: [x, y, z], size: [w, h, d], mat, tag };
}

/** Decorative (non-colliding) box helper - trim, stripes, flags, grates. */
function decor(
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  mat: MaterialKey,
  tag: string,
): Brush {
  return {
    pos: [x, y, z],
    size: [w, h, d],
    mat,
    tag,
    solid: false,
    castShadow: false,
  };
}

/** Rotate a local offset into world space the same way three.js rotates a mesh. */
function rotOffsetX(lx: number, lz: number, cos: number, sin: number): number {
  return lx * cos + lz * sin;
}

function rotOffsetZ(lx: number, lz: number, cos: number, sin: number): number {
  return -lx * sin + lz * cos;
}

/* ------------------------------------------------------------------ */
/* Roof slabs                                                           */
/* ------------------------------------------------------------------ */

/**
 * A rooftop slab plus the tower body under it, down to y = -400.
 *
 * `top` is the walkable surface. Parapets sit ON the deck, so they never alter
 * the walkable height; pass `parapetSides` to leave take-off and landing edges
 * clean (mark those with `redKerb` instead).
 */
export function roofSlab(opts: {
  x: number;
  z: number;
  w: number;
  d: number;
  top: number;
  parapet?: number;
  parapetSides?: Array<'north' | 'south' | 'east' | 'west'>;
  facade?: MaterialKey;
  noTower?: boolean;
  tag?: string;
}): Brush[] {
  const { x, z, w, d, top } = opts;
  const parapet = opts.parapet === undefined ? PARAPET_HEIGHT : opts.parapet;
  const sides = opts.parapetSides === undefined ? ALL_SIDES : opts.parapetSides;
  const facade: MaterialKey = opts.facade === undefined ? 'wall' : opts.facade;
  const tag = opts.tag === undefined ? 'roof' : opts.tag;
  const out: Brush[] = [];

  // The walkable deck.
  out.push(box(x, top - DECK_THICKNESS * 0.5, z, w, DECK_THICKNESS, d, 'roof', tag));

  // The building underneath, inset so the deck reads as an overhanging lip.
  if (!opts.noTower) {
    const bodyTop = top - DECK_THICKNESS;
    const bodyH = bodyTop - TOWER_BOTTOM;
    out.push(
      box(
        x,
        bodyTop - bodyH * 0.5,
        z,
        w - TOWER_INSET * 2,
        bodyH,
        d - TOWER_INSET * 2,
        facade,
        'tower',
      ),
    );
    // A darker shadow band right under the lip reads as the soffit.
    out.push(decor(x, bodyTop - 0.18, z, w - 0.05, 0.36, d - 0.05, 'concrete', 'soffit'));
  }

  // Parapet walls. 1.0 m tall, 0.35 m thick, flush with the deck edge.
  if (parapet > 0) {
    const py = top + parapet * 0.5;
    const ht = PARAPET_THICKNESS * 0.5;
    for (let i = 0; i < sides.length; i++) {
      const s = sides[i];
      if (s === 'north') {
        out.push(box(x, py, z - d * 0.5 + ht, w, parapet, PARAPET_THICKNESS, 'roofEdge', 'parapet'));
      } else if (s === 'south') {
        out.push(box(x, py, z + d * 0.5 - ht, w, parapet, PARAPET_THICKNESS, 'roofEdge', 'parapet'));
      } else if (s === 'west') {
        out.push(box(x - w * 0.5 + ht, py, z, PARAPET_THICKNESS, parapet, d, 'roofEdge', 'parapet'));
      } else {
        out.push(box(x + w * 0.5 - ht, py, z, PARAPET_THICKNESS, parapet, d, 'roofEdge', 'parapet'));
      }
    }
  }

  return out;
}

/**
 * Runner-vision kerb: a 0.08 m red strip inset 0.3 m from an edge the route
 * crosses. Used instead of a parapet on every take-off and landing edge.
 * `length` runs along the edge; `side` is the edge of the roof it marks.
 */
export function redKerb(
  x: number,
  z: number,
  length: number,
  side: 'north' | 'south' | 'east' | 'west',
): Brush[] {
  const strip = 0.34;
  const y = KERB_HEIGHT * 0.5;
  if (side === 'north') {
    return [box(x, y, z + KERB_INSET, length, KERB_HEIGHT, strip, 'red', 'kerb')];
  }
  if (side === 'south') {
    return [box(x, y, z - KERB_INSET, length, KERB_HEIGHT, strip, 'red', 'kerb')];
  }
  if (side === 'west') {
    return [box(x + KERB_INSET, y, z, strip, KERB_HEIGHT, length, 'red', 'kerb')];
  }
  return [box(x - KERB_INSET, y, z, strip, KERB_HEIGHT, length, 'red', 'kerb')];
}

/* ------------------------------------------------------------------ */
/* Reference-B furniture                                                */
/* ------------------------------------------------------------------ */

/** Red lattice/antenna tower on a red base plate (reference B). */
export function redLatticeTower(x: number, z: number, baseY: number, height: number): Brush[] {
  const out: Brush[] = [];
  const half = 0.62; // leg offset from the centre
  const leg = 0.11;

  // Base plate and its bolt kerb.
  out.push(box(x, baseY + 0.06, z, 2.1, 0.12, 2.1, 'red', 'lattice-base'));
  out.push(decor(x, baseY + 0.17, z, 1.7, 0.1, 1.7, 'redDark', 'lattice-base'));

  // Four vertical legs.
  for (let i = 0; i < 4; i++) {
    const sx = i === 0 || i === 3 ? 1 : -1;
    const sz = i < 2 ? 1 : -1;
    out.push(
      box(x + sx * half, baseY + 0.12 + height * 0.5, z + sz * half, leg, height, leg, 'red', 'lattice'),
    );
  }

  // Horizontal rings - two bars per ring is enough to read as a lattice from
  // the running line, and keeps the brush budget sane.
  const rings = Math.max(2, Math.floor(height / 1.9));
  for (let r = 1; r <= rings; r++) {
    const ry = baseY + 0.12 + (height * r) / (rings + 1);
    out.push(decor(x, ry, z - half, half * 2 + leg, 0.08, 0.08, 'red', 'lattice'));
    out.push(decor(x, ry, z + half, half * 2 + leg, 0.08, 0.08, 'red', 'lattice'));
  }

  // Mast and crossarm on top.
  const topY = baseY + 0.12 + height;
  out.push(box(x, topY + 0.9, z, 0.14, 1.8, 0.14, 'metal', 'mast'));
  out.push(decor(x, topY + 1.5, z, 1.3, 0.07, 0.07, 'metal', 'mast'));
  out.push(decor(x, topY + 1.2, z, 0.9, 0.07, 0.07, 'metal', 'mast'));
  return out;
}

/** Red utility cabinet with a louvred face. Vaultable (1.1 m body). */
export function redCabinet(x: number, z: number, baseY: number, rotY?: number): Brush[] {
  const a = rotY === undefined ? 0 : rotY;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const w = 1.7;
  const d = 0.85;
  const h = 1.1;
  const out: Brush[] = [];

  // The body IS the vault target and nothing solid sits above or below it, so
  // probeLedge always reports a clean 1.1 m top: skirt and lid are pure trim.
  out.push({
    pos: [x, baseY + 0.06, z],
    size: [w + 0.16, 0.12, d + 0.16],
    mat: 'redDark',
    rotY: a,
    solid: false,
    castShadow: false,
    tag: 'cabinet-base',
  });
  out.push({
    pos: [x, baseY + h * 0.5, z],
    size: [w, h, d],
    mat: 'red',
    rotY: a,
    vault: true,
    tag: 'cabinet',
  });
  out.push({
    pos: [x, baseY + h + 0.04, z],
    size: [w + 0.12, 0.08, d + 0.12],
    mat: 'redDark',
    rotY: a,
    solid: false,
    castShadow: false,
    tag: 'cabinet-lid',
  });

  // Louvred vent face on the local +Z side.
  for (let i = 0; i < 5; i++) {
    const ly = baseY + 0.22 + i * 0.16;
    out.push({
      pos: [x + rotOffsetX(0, d * 0.5 + 0.03, cos, sin), ly, z + rotOffsetZ(0, d * 0.5 + 0.03, cos, sin)],
      size: [w - 0.3, 0.08, 0.06],
      mat: 'darkMetal',
      rotY: a,
      solid: false,
      castShadow: false,
      tag: 'louvre',
    });
  }
  return out;
}

/**
 * Flat red wedge ramp. Rises along local +X (rotated by rotY) and is built from
 * steps no taller than STEP_HEIGHT so the player runs up it without jumping.
 * (x, z) is the centre of the LOW edge.
 */
export function redRamp(
  x: number,
  z: number,
  baseY: number,
  w: number,
  len: number,
  rise: number,
  rotY: number,
): Brush[] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  // Risers of <= 0.3 m keep us comfortably under STEP_HEIGHT (0.42).
  const steps = Math.max(2, Math.ceil(rise / 0.3));
  const stepLen = len / steps;
  const out: Brush[] = [];

  for (let i = 0; i < steps; i++) {
    const h = (rise * (i + 1)) / steps;
    const lx = (i + 0.5) * stepLen;
    out.push({
      pos: [x + rotOffsetX(lx, 0, cos, sin), baseY + h * 0.5, z + rotOffsetZ(lx, 0, cos, sin)],
      size: [stepLen, h, w],
      mat: 'red',
      rotY,
      tag: 'ramp',
    });
  }

  // Dark red cheeks down both flanks so the wedge silhouette reads cleanly.
  for (let s = -1; s <= 1; s += 2) {
    const lz = s * (w * 0.5 + 0.04);
    out.push({
      pos: [
        x + rotOffsetX(len * 0.5, lz, cos, sin),
        baseY + rise * 0.5,
        z + rotOffsetZ(len * 0.5, lz, cos, sin),
      ],
      size: [len, rise, 0.08],
      mat: 'redDark',
      rotY,
      solid: false,
      castShadow: false,
      tag: 'ramp-cheek',
    });
  }
  return out;
}

/** White/metal air-conditioning unit with a grille. Vaultable when low. */
export function acUnit(
  x: number,
  z: number,
  baseY: number,
  w: number,
  d: number,
  h: number,
  rotY?: number,
): Brush[] {
  const a = rotY === undefined ? 0 : rotY;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  const vaultable = h >= 0.45 && h <= 1.4;
  const out: Brush[] = [];

  // Feet, body, lid.
  for (let s = -1; s <= 1; s += 2) {
    const lx = s * (w * 0.5 - 0.22);
    out.push({
      pos: [x + rotOffsetX(lx, 0, cos, sin), baseY + 0.06, z + rotOffsetZ(lx, 0, cos, sin)],
      size: [0.3, 0.12, d],
      mat: 'darkMetal',
      rotY: a,
      tag: 'ac-foot',
    });
  }
  out.push({
    pos: [x, baseY + 0.12 + h * 0.5, z],
    size: [w, h, d],
    mat: 'metal',
    rotY: a,
    vault: vaultable,
    tag: 'ac',
  });
  out.push({
    pos: [x, baseY + 0.12 + h + 0.05, z],
    size: [w + 0.14, 0.1, d + 0.14],
    mat: 'metal',
    rotY: a,
    tag: 'ac-lid',
  });

  // Fan grille on top, louvred intake on the local -Z face.
  out.push({
    pos: [x, baseY + 0.12 + h + 0.12, z],
    size: [Math.min(w, d) * 0.6, 0.06, Math.min(w, d) * 0.6],
    mat: 'darkMetal',
    rotY: a,
    solid: false,
    castShadow: false,
    tag: 'ac-grille',
  });
  for (let i = 0; i < 3; i++) {
    const ly = baseY + 0.3 + i * (h / 4);
    if (ly > baseY + 0.12 + h - 0.1) break;
    out.push({
      pos: [
        x + rotOffsetX(0, -(d * 0.5 + 0.03), cos, sin),
        ly,
        z + rotOffsetZ(0, -(d * 0.5 + 0.03), cos, sin),
      ],
      size: [w - 0.26, 0.07, 0.06],
      mat: 'darkMetal',
      rotY: a,
      solid: false,
      castShadow: false,
      tag: 'ac-louvre',
    });
  }
  return out;
}

/**
 * Long ventilation duct running along X or Z. `baseY` is the UNDERSIDE of the
 * duct, so a slide-under duct is placed at `roofTop + clearance`. Support legs
 * drop 1.2 m from the underside at both ends only - never in the middle, so the
 * slide line stays clear.
 */
export function ventDuct(
  x: number,
  z: number,
  baseY: number,
  length: number,
  height: number,
  axis: 'x' | 'z',
  red: boolean,
): Brush[] {
  const mat: MaterialKey = red ? 'red' : 'metal';
  const tag = red ? 'duct-red' : 'duct';
  const girth = 0.9;
  const alongX = axis === 'x';
  const out: Brush[] = [];
  const cy = baseY + height * 0.5;

  out.push({
    pos: [x, cy, z],
    size: alongX ? [length, height, girth] : [girth, height, length],
    mat,
    // Only a duct short enough to clear the vault band is flagged; the parkour
    // system still height-checks it, so an elevated slide-under duct (whose top
    // sits ~2 m up) can never be vaulted by accident.
    vault: height >= 0.45 && height <= 1.4,
    tag,
  });

  // End flanges + legs.
  for (let s = -1; s <= 1; s += 2) {
    const ex = alongX ? x + s * (length * 0.5 - 0.3) : x;
    const ez = alongX ? z : z + s * (length * 0.5 - 0.3);
    out.push({
      pos: [ex, cy, ez],
      size: alongX ? [0.14, height + 0.14, girth + 0.14] : [girth + 0.14, height + 0.14, 0.14],
      mat,
      solid: false,
      castShadow: false,
      tag: tag + '-flange',
    });
    out.push(box(ex, baseY - 0.6, ez, 0.16, 1.2, 0.16, 'darkMetal', 'duct-leg'));
  }

  // Ribs along the body (decorative only - they must not change the collision
  // profile of a duct the player slides under).
  const ribs = Math.max(1, Math.floor(length / 2.4));
  for (let i = 1; i < ribs; i++) {
    const t = -length * 0.5 + (length * i) / ribs;
    out.push(
      decor(
        alongX ? x + t : x,
        cy,
        alongX ? z : z + t,
        alongX ? 0.1 : girth + 0.1,
        height + 0.1,
        alongX ? girth + 0.1 : 0.1,
        red ? 'redDark' : 'metal',
        tag + '-rib',
      ),
    );
  }
  return out;
}

/** Rooftop stair housing with a red door. */
export function stairHousing(
  x: number,
  z: number,
  baseY: number,
  w: number,
  d: number,
  h: number,
  doorFace: 'north' | 'south' | 'east' | 'west',
): Brush[] {
  const out: Brush[] = [];
  out.push(box(x, baseY + h * 0.5, z, w, h, d, 'wall', 'housing'));
  out.push(box(x, baseY + h + 0.09, z, w + 0.26, 0.18, d + 0.26, 'roofEdge', 'housing-cap'));

  // Red door panel, 0.95 x 2.05, centred on the requested face.
  const doorH = 2.05;
  const doorW = 0.95;
  const dy = baseY + doorH * 0.5;
  if (doorFace === 'north') {
    out.push(box(x, dy, z - d * 0.5 - 0.04, doorW, doorH, 0.1, 'red', 'door'));
    out.push(decor(x, dy, z - d * 0.5 - 0.1, doorW + 0.18, doorH + 0.16, 0.06, 'roofEdge', 'door-frame'));
  } else if (doorFace === 'south') {
    out.push(box(x, dy, z + d * 0.5 + 0.04, doorW, doorH, 0.1, 'red', 'door'));
    out.push(decor(x, dy, z + d * 0.5 + 0.1, doorW + 0.18, doorH + 0.16, 0.06, 'roofEdge', 'door-frame'));
  } else if (doorFace === 'west') {
    out.push(box(x - w * 0.5 - 0.04, dy, z, 0.1, doorH, doorW, 'red', 'door'));
    out.push(decor(x - w * 0.5 - 0.1, dy, z, 0.06, doorH + 0.16, doorW + 0.18, 'roofEdge', 'door-frame'));
  } else {
    out.push(box(x + w * 0.5 + 0.04, dy, z, 0.1, doorH, doorW, 'red', 'door'));
    out.push(decor(x + w * 0.5 + 0.1, dy, z, 0.06, doorH + 0.16, doorW + 0.18, 'roofEdge', 'door-frame'));
  }

  // A small vent hood on the roof of the housing.
  out.push(box(x + w * 0.22, baseY + h + 0.45, z, 0.7, 0.6, 0.7, 'metal', 'housing-vent'));
  return out;
}

/** Black rubber grate mat lying on the deck (decorative, not solid). */
export function grateMat(x: number, z: number, y: number, w: number, d: number): Brush[] {
  const out: Brush[] = [];
  out.push({
    pos: [x, y + 0.015, z],
    size: [w, 0.03, d],
    mat: 'rubber',
    solid: false,
    castShadow: false,
    tag: 'grate',
  });
  // Slats across the short axis.
  const alongX = w >= d;
  const span = alongX ? w : d;
  const n = Math.max(2, Math.floor(span / 0.62));
  for (let i = 0; i < n; i++) {
    const t = -span * 0.5 + (span * (i + 0.5)) / n;
    out.push(
      decor(
        alongX ? x + t : x,
        y + 0.035,
        alongX ? z : z + t,
        alongX ? 0.14 : w - 0.1,
        0.03,
        alongX ? d - 0.1 : 0.14,
        'darkMetal',
        'grate-slat',
      ),
    );
  }
  return out;
}

/** Thin railing: posts + two rails. Solid. Red railings are vaultable. */
export function railing(
  x: number,
  z: number,
  length: number,
  axis: 'x' | 'z',
  y: number,
  red: boolean,
): Brush[] {
  const mat: MaterialKey = red ? 'red' : 'metal';
  const h = 1.0;
  const alongX = axis === 'x';
  const out: Brush[] = [];
  const posts = Math.max(2, Math.round(length / 1.7));

  for (let i = 0; i <= posts; i++) {
    const t = -length * 0.5 + (length * i) / posts;
    out.push({
      pos: [alongX ? x + t : x, y + h * 0.5, alongX ? z : z + t],
      size: [0.08, h, 0.08],
      mat,
      tag: 'railing-post',
    });
  }
  for (let r = 0; r < 2; r++) {
    const ry = y + (r === 0 ? 0.55 : 0.98);
    out.push({
      pos: [x, ry, z],
      size: alongX ? [length, 0.07, 0.07] : [0.07, 0.07, length],
      mat,
      vault: red,
      tag: 'railing',
    });
  }
  return out;
}

/** Pipe run along a roof (cylinders approximated by thin boxes). */
export function pipeRun(
  x: number,
  z: number,
  y: number,
  length: number,
  axis: 'x' | 'z',
  red: boolean,
): Brush[] {
  const mat: MaterialKey = red ? 'red' : 'metal';
  const alongX = axis === 'x';
  const out: Brush[] = [];
  const offsets = [-0.26, 0, 0.26];
  const radii = [0.16, 0.2, 0.13];

  for (let i = 0; i < offsets.length; i++) {
    const r = radii[i];
    // Low enough (<= STEP_HEIGHT) that the player steps straight over them.
    out.push({
      pos: [alongX ? x : x + offsets[i], y + r * 0.5, alongX ? z + offsets[i] : z],
      size: alongX ? [length, r, r] : [r, r, length],
      mat,
      tag: 'pipe',
    });
  }
  // Saddle brackets every ~3 m.
  const n = Math.max(2, Math.round(length / 4.5));
  for (let i = 0; i <= n; i++) {
    const t = -length * 0.5 + (length * i) / n;
    out.push(
      decor(
        alongX ? x + t : x,
        y + 0.12,
        alongX ? z : z + t,
        alongX ? 0.1 : 0.8,
        0.24,
        alongX ? 0.8 : 0.1,
        'darkMetal',
        'pipe-saddle',
      ),
    );
  }
  return out;
}

/**
 * A wall-runnable panel: a tall slab tagged `wallrun`, with red stripe bands on
 * both faces so the runnable surface reads from the take-off. The stripes are
 * non-solid, so they cannot shift the collision face the wall probe finds.
 */
export function wallrunPanel(opts: {
  x: number;
  z: number;
  baseY: number;
  length: number;
  height: number;
  axis: 'x' | 'z';
  thickness?: number;
}): Brush[] {
  const { x, z, baseY, length, height, axis } = opts;
  const t = opts.thickness === undefined ? 0.5 : opts.thickness;
  const alongX = axis === 'x';
  const out: Brush[] = [];
  const cy = baseY + height * 0.5;

  out.push({
    pos: [x, cy, z],
    size: alongX ? [length, height, t] : [t, height, length],
    mat: 'concrete',
    wallrun: true,
    tag: 'wallrun',
  });

  // Red stripe bands at hand height on both faces.
  const bands = [0.34, 0.5, 0.66];
  for (let b = 0; b < bands.length; b++) {
    const by = baseY + height * bands[b];
    for (let s = -1; s <= 1; s += 2) {
      out.push(
        decor(
          alongX ? x : x + s * (t * 0.5 + 0.03),
          by,
          alongX ? z + s * (t * 0.5 + 0.03) : z,
          alongX ? length : 0.06,
          b === 1 ? 0.5 : 0.22,
          alongX ? 0.06 : length,
          b === 1 ? 'red' : 'redDark',
          'wallrun-stripe',
        ),
      );
    }
  }

  // Capping beam so the top edge reads as architecture, not a floating slab.
  out.push({
    pos: [x, baseY + height + 0.1, z],
    size: alongX ? [length, 0.2, t + 0.22] : [t + 0.22, 0.2, length],
    mat: 'roofEdge',
    tag: 'wallrun-cap',
  });
  return out;
}

/** Small orange/red flag on a thin pole (decorative, never solid). */
export function flagPole(x: number, z: number, baseY: number, height: number): Brush[] {
  return [
    decor(x, baseY + 0.05, z, 0.34, 0.1, 0.34, 'darkMetal', 'flag-base'),
    decor(x, baseY + height * 0.5, z, 0.07, height, 0.07, 'metal', 'flag-pole'),
    // Deliberately `redDark`, not signal red: bunting is never a traversal cue.
    decor(x + 0.48, baseY + height - 0.42, z, 0.9, 0.55, 0.03, 'redDark', 'flag'),
  ];
}

/** A narrow bridge/plank between two roofs. `y` is the walking surface. */
export function bridge(
  x1: number,
  z1: number,
  x2: number,
  z2: number,
  y: number,
  width: number,
  red: boolean,
): Brush[] {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const len = Math.sqrt(dx * dx + dz * dz);
  // Local +X must point from p1 to p2 under the three.js Y rotation.
  const rotY = Math.atan2(-dz, dx);
  const cx = (x1 + x2) * 0.5;
  const cz = (z1 + z2) * 0.5;
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const out: Brush[] = [];

  out.push({
    pos: [cx, y - 0.12, cz],
    size: [len, 0.24, width],
    mat: 'darkMetal',
    rotY,
    tag: 'bridge',
  });
  // Under-beams.
  for (let s = -1; s <= 1; s += 2) {
    const lz = s * (width * 0.5 - 0.15);
    out.push({
      pos: [cx + rotOffsetX(0, lz, cos, sin), y - 0.45, cz + rotOffsetZ(0, lz, cos, sin)],
      size: [len, 0.42, 0.18],
      mat: 'darkMetal',
      rotY,
      tag: 'bridge-beam',
    });
  }
  // Kerbs: low enough to step over, so they guide without blocking.
  for (let s = -1; s <= 1; s += 2) {
    const lz = s * (width * 0.5 - 0.06);
    out.push({
      pos: [cx + rotOffsetX(0, lz, cos, sin), y + 0.06, cz + rotOffsetZ(0, lz, cos, sin)],
      size: [len, 0.12, 0.12],
      mat: red ? 'red' : 'metal',
      rotY,
      tag: red ? 'bridge-kerb-red' : 'bridge-kerb',
    });
  }
  return out;
}

/** Skylight: a glass box set into the deck (solid; low enough to step onto). */
export function skylight(x: number, z: number, y: number, w: number, d: number): Brush[] {
  const h = 0.34; // under STEP_HEIGHT so it never trips the player
  const out: Brush[] = [];
  out.push(box(x, y + h * 0.5, z, w, h, d, 'glass', 'skylight'));
  // Frame rails around the opening.
  out.push(decor(x, y + h + 0.03, z, w + 0.14, 0.08, 0.14, 'darkMetal', 'skylight-frame'));
  out.push(decor(x, y + h + 0.03, z, 0.14, 0.08, d + 0.14, 'darkMetal', 'skylight-frame'));
  out.push(box(x - w * 0.5 - 0.06, y + h * 0.5, z, 0.12, h + 0.08, d + 0.12, 'darkMetal', 'skylight-kerb'));
  out.push(box(x + w * 0.5 + 0.06, y + h * 0.5, z, 0.12, h + 0.08, d + 0.12, 'darkMetal', 'skylight-kerb'));
  return out;
}

/** Slim antenna mast with crossarms and a dish (decorative, non-solid above 1 m). */
export function antennaMast(x: number, z: number, baseY: number, height: number): Brush[] {
  const out: Brush[] = [];
  out.push(box(x, baseY + 0.08, z, 0.8, 0.16, 0.8, 'darkMetal', 'mast-base'));
  out.push(box(x, baseY + 0.16 + height * 0.5, z, 0.16, height, 0.16, 'metal', 'mast'));
  for (let i = 1; i <= 3; i++) {
    const ay = baseY + 0.16 + (height * i) / 4;
    out.push(decor(x, ay, z, 1.6 - i * 0.3, 0.06, 0.06, 'metal', 'mast-arm'));
  }
  out.push(decor(x + 0.45, baseY + height * 0.62, z, 0.12, 1.0, 1.0, 'sign', 'mast-dish'));
  out.push(decor(x, baseY + 0.16 + height + 0.3, z, 0.07, 0.6, 0.07, 'metal', 'mast-tip'));
  return out;
}

/**
 * Signage panel bolted to a tower facade. `face` is the side of the building it
 * hangs on; `accent` paints it as one of the reference's orange/red bands.
 */
export function signPanel(
  x: number,
  z: number,
  y: number,
  w: number,
  h: number,
  face: 'north' | 'south' | 'east' | 'west',
  accent: boolean,
): Brush[] {
  const mat: MaterialKey = accent ? 'redDark' : 'sign';
  const alongX = face === 'north' || face === 'south';
  const out: Brush[] = [];
  out.push({
    pos: [x, y, z],
    size: alongX ? [w, h, 0.3] : [0.3, h, w],
    mat,
    solid: false,
    castShadow: false,
    tag: 'sign',
  });
  // Mounting rails.
  for (let s = -1; s <= 1; s += 2) {
    out.push(
      decor(
        alongX ? x + s * (w * 0.5 - 0.3) : x,
        y,
        alongX ? z : z + s * (w * 0.5 - 0.3),
        alongX ? 0.12 : 0.36,
        h + 0.2,
        alongX ? 0.36 : 0.12,
        'darkMetal',
        'sign-rail',
      ),
    );
  }
  return out;
}
