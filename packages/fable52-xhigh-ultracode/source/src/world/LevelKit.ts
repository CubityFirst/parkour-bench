/**
 * Level construction kit: small builders for architecture, roof furniture and the teal
 * "Wayline" traversal affordances. Everything appends plain `Part`s / colliders to a
 * `LevelKit`, so the level itself reads as a list of placed things.
 *
 * Conventions
 * - North is -Z, east is +X. `Facing` names the direction a face or a door looks toward.
 * - Multi-part props get ONE simple collision box (machinery is flagged `NoWallRun`), so the
 *   player never snags on trim and nobody sticks to an AC unit by accident.
 * - Thin overlays (paint, pavers, decking) are a few centimetres tall and do not collide.
 */
import { ColliderFlags } from './types';
import type { AABB, ColliderSpec, Footprint, MaterialKey, Part } from './types';

/** Axis-aligned rectangle on the ground plane. */
export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type Facing = 'north' | 'south' | 'east' | 'west';
export type Axis = 'x' | 'z';

/** A stretch along an edge, in world coordinates (x for north / south edges, z for east / west). */
export type Span = readonly [number, number];

/** Linear multiplier on a material's colour, per channel: another tone of the same paint without another material. */
type Tone = readonly [number, number, number];

interface BoxOptions {
  collide?: boolean;
  flags?: number;
  shadow?: boolean;
  tint?: Tone;
}

/** Machinery and furniture: solid, but never a wall-run surface. */
const FURNITURE = ColliderFlags.NoWallRun;
/** Things too slim or too awkward to stand on: no wall run, no vault, no ledge grab. */
const UNCLIMBABLE = ColliderFlags.NoWallRun | ColliderFlags.NoLedge;

/**
 * Bronze paint for steel that is big enough to be looked at: doors and sign plates. The plain dark
 * paint ('metalDark') is right for rails, ribs and feet, but a door in it is a black hole as soon
 * as it stands in shade: it gives back a fiftieth of the light. This tone of it gives back four
 * times as much and leans warm, so the surface still shows its shading out of the sun.
 */
const BRONZE_PAINT: Tone = [5.2, 3.7, 2.3];
/** A deeper coat of the same for sign plates: the teal on it has to carry across a roof. */
const SIGN_BRONZE: Tone = [3, 2.2, 1.5];
/** Charcoal for the plant housings of the slide trunks: still dark under the light trunk, but not two black walls to slide between. */
const CHARCOAL_PAINT: Tone = [2.6, 2.5, 2.4];
/** Galvanised steel for frames (a tone of the light 'metal' sheet), and the brighter bare steel of handles and kick plates. */
const FRAME_STEEL: Tone = [0.42, 0.42, 0.42];
const BARE_STEEL: Tone = [0.78, 0.78, 0.78];

/** Coordinates are snapped to a tenth of a millimetre so derived values stay exact and repeatable. */
function snap(value: number): number {
  return Math.round(value * 10000) / 10000;
}

/** Unit vector (x, z) a facing points toward. */
function facingVector(facing: Facing): { x: number; z: number } {
  switch (facing) {
    case 'north':
      return { x: 0, z: -1 };
    case 'south':
      return { x: 0, z: 1 };
    case 'east':
      return { x: 1, z: 0 };
    case 'west':
      return { x: -1, z: 0 };
  }
}

/** Evenly spaced positions strictly inside [from, to], roughly `spacing` apart, never fewer than `minimum`. */
function spaced(from: number, to: number, spacing: number, minimum = 0): number[] {
  const count = Math.max(minimum, Math.round(Math.abs(to - from) / spacing) - 1);
  const positions: number[] = [];
  for (let i = 1; i <= count; i++) positions.push(from + ((to - from) * i) / (count + 1));
  return positions;
}

/** Collects the parts, collision boxes and building footprints of a level under construction. */
export class LevelKit {
  readonly parts: Part[] = [];
  readonly colliders: ColliderSpec[] = [];
  readonly buildings: Footprint[] = [];

  /** Adds a box given by its bounds. */
  box(
    mat: MaterialKey,
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    options: BoxOptions = {},
  ): void {
    const part: Part = {
      shape: 'box',
      x: snap((minX + maxX) / 2),
      y: snap((minY + maxY) / 2),
      z: snap((minZ + maxZ) / 2),
      sx: snap(maxX - minX),
      sy: snap(maxY - minY),
      sz: snap(maxZ - minZ),
      mat,
    };
    if (options.collide) part.collide = true;
    if (options.flags) part.flags = options.flags;
    if (options.shadow === false) part.shadow = false;
    if (options.tint) part.tint = options.tint;
    this.parts.push(part);
  }

  /** Adds a box that is free to be rotated: visual only. `shadow: false` for paint and thin trim. */
  slab(
    mat: MaterialKey,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    options: { rotX?: number; rotY?: number; rotZ?: number; shadow?: false } = {},
  ): void {
    this.parts.push({ shape: 'box', x: snap(x), y: snap(y), z: snap(z), sx, sy, sz, mat, ...options });
  }

  /** Adds an upright cylinder standing on `baseY` (visual only). */
  cylinder(mat: MaterialKey, x: number, baseY: number, z: number, diameter: number, height: number, shadow = true): void {
    const part: Part = {
      shape: 'cylinder',
      x: snap(x),
      y: snap(baseY + height / 2),
      z: snap(z),
      sx: diameter,
      sy: snap(height),
      sz: diameter,
      mat,
    };
    if (!shadow) part.shadow = false;
    this.parts.push(part);
  }

  /** Adds a cylinder lying along the X or Z axis between `from` and `to` (visual only). */
  rod(mat: MaterialKey, axis: Axis, from: number, to: number, cross: number, y: number, diameter: number): void {
    const middle = snap((from + to) / 2);
    this.parts.push({
      shape: 'cylinder',
      x: axis === 'x' ? middle : snap(cross),
      y: snap(y),
      z: axis === 'x' ? snap(cross) : middle,
      sx: diameter,
      sy: snap(Math.abs(to - from)),
      sz: diameter,
      // A cylinder's length runs along its local Y axis: tip it over onto the wanted axis.
      ...(axis === 'x' ? { rotZ: Math.PI / 2 } : { rotX: Math.PI / 2 }),
      mat,
      shadow: false,
    });
  }

  /** Adds a collision-only box. Use it to give a multi-part prop one simple solid. */
  solid(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, flags = 0): void {
    const collider: ColliderSpec = {
      minX: snap(minX),
      minY: snap(minY),
      minZ: snap(minZ),
      maxX: snap(maxX),
      maxY: snap(maxY),
      maxZ: snap(maxZ),
    };
    if (flags) collider.flags = flags;
    this.colliders.push(collider);
  }
}

// ------------------------------------------------------------------------------- architecture

export interface BuildingStyle {
  /** Windowed facade from the street up to the attic band. */
  facade: MaterialKey;
  /** Plain band below the roof line; the parapets continue it. */
  attic: MaterialKey;
}

const ATTIC_HEIGHT = 2.2;
const ROOF_PLATE = 0.08;

/**
 * A playable building: one solid from the street to the roof, so there is nothing to stand
 * on between the roof and the street. Registers its footprint for the background city.
 *
 * Its facades are not wall-run surfaces. Only the glass towers are, so the marked runs are the
 * only way a wall carries the player anywhere: a run along the outside of a building used to
 * lead around the slide trunks and back in over the parapet.
 */
export function building(kit: LevelKit, rect: Rect, topY: number, streetY: number, style: BuildingStyle): void {
  const atticBase = topY - ATTIC_HEIGHT;
  kit.box(style.facade, rect.minX, streetY, rect.minZ, rect.maxX, atticBase, rect.maxZ);
  kit.box(style.attic, rect.minX, atticBase, rect.minZ, rect.maxX, topY - ROOF_PLATE, rect.maxZ);
  kit.box('roof', rect.minX, topY - ROOF_PLATE, rect.minZ, rect.maxX, topY, rect.maxZ);
  // A slim string course under the attic band gives every block the same shadow line.
  const course = 0.09;
  const courseTop = atticBase + 0.22;
  kit.box('concrete', rect.minX - course, atticBase, rect.minZ - course, rect.maxX + course, courseTop, rect.minZ, { shadow: false });
  kit.box('concrete', rect.minX - course, atticBase, rect.maxZ, rect.maxX + course, courseTop, rect.maxZ + course, { shadow: false });
  kit.box('concrete', rect.minX - course, atticBase, rect.minZ, rect.minX, courseTop, rect.maxZ, { shadow: false });
  kit.box('concrete', rect.maxX, atticBase, rect.minZ, rect.maxX + course, courseTop, rect.maxZ, { shadow: false });
  kit.solid(rect.minX, streetY, rect.minZ, rect.maxX, topY, rect.maxZ, ColliderFlags.NoWallRun);
  kit.buildings.push({ ...rect, topY });
}

/**
 * A glass tower beside the route: a single runnable solid with a recessed crown.
 * Its faces are wall-run surfaces wherever the route passes alongside.
 */
export function tower(kit: LevelKit, rect: Rect, topY: number, streetY: number, mat: MaterialKey): void {
  const crownInset = 2.4;
  const crownHeight = 4.5;
  kit.box(mat, rect.minX, streetY, rect.minZ, rect.maxX, topY, rect.maxZ, { collide: true });
  kit.box(
    'metalDark',
    rect.minX + crownInset,
    topY,
    rect.minZ + crownInset,
    rect.maxX - crownInset,
    topY + crownHeight,
    rect.maxZ - crownInset,
    { collide: true, flags: FURNITURE },
  );
  kit.box('concrete', rect.minX - 0.15, topY, rect.minZ - 0.15, rect.maxX + 0.15, topY + 0.5, rect.minZ + 0.6);
  kit.box('concrete', rect.minX - 0.15, topY, rect.maxZ - 0.6, rect.maxX + 0.15, topY + 0.5, rect.maxZ + 0.15);
  kit.box('concrete', rect.minX - 0.15, topY, rect.minZ + 0.6, rect.minX + 0.6, topY + 0.5, rect.maxZ - 0.6);
  kit.box('concrete', rect.maxX - 0.6, topY, rect.minZ + 0.6, rect.maxX + 0.15, topY + 0.5, rect.maxZ - 0.6);
  kit.buildings.push({ ...rect, topY: topY + crownHeight });
}

export const PARAPET_HEIGHT = 1.05;
const PARAPET_THICKNESS = 0.3;
const COPING_OVERHANG = 0.04;
const COPING_HEIGHT = 0.12;

/** Removes the `openings` from [from, to] and returns what is left, in order. */
function subtractSpans(from: number, to: number, openings: readonly Span[]): Array<[number, number]> {
  let remaining: Array<[number, number]> = [[from, to]];
  for (const [a, b] of openings) {
    const low = Math.min(a, b);
    const high = Math.max(a, b);
    const next: Array<[number, number]> = [];
    for (const [start, end] of remaining) {
      if (high <= start || low >= end) {
        next.push([start, end]);
        continue;
      }
      if (low - start > 0.05) next.push([start, low]);
      if (end - high > 0.05) next.push([high, end]);
    }
    remaining = next;
  }
  return remaining;
}

export interface ParapetOpenings {
  north?: readonly Span[];
  south?: readonly Span[];
  east?: readonly Span[];
  west?: readonly Span[];
}

/** One straight parapet piece: a wall that collides and a slightly wider coping on top. */
function parapetRun(kit: LevelKit, mat: MaterialKey, minX: number, minZ: number, maxX: number, maxZ: number, floorY: number): void {
  const top = floorY + PARAPET_HEIGHT;
  kit.box(mat, minX, floorY, minZ, maxX, top, maxZ, { collide: true });
  kit.box(
    'concrete',
    minX - COPING_OVERHANG,
    top - COPING_HEIGHT + 0.02,
    minZ - COPING_OVERHANG,
    maxX + COPING_OVERHANG,
    top + 0.02,
    maxZ + COPING_OVERHANG,
  );
}

/**
 * Parapets along the four edges of a roof, with openings where the route leaves or arrives
 * (a jump must never start by tripping over a wall). A span covering a whole edge removes it.
 */
export function parapet(kit: LevelKit, rect: Rect, floorY: number, mat: MaterialKey, openings: ParapetOpenings = {}): void {
  const t = PARAPET_THICKNESS;
  const north = subtractSpans(rect.minX, rect.maxX, openings.north ?? []);
  const south = subtractSpans(rect.minX, rect.maxX, openings.south ?? []);
  for (const [from, to] of north) parapetRun(kit, mat, from, rect.minZ, to, rect.minZ + t, floorY);
  for (const [from, to] of south) parapetRun(kit, mat, from, rect.maxZ - t, to, rect.maxZ, floorY);

  // The east / west runs stop short of a corner only where a north / south run already fills it.
  const fillsCorner = (runs: Array<[number, number]>, x: number): boolean =>
    runs.some(([from, to]) => from <= x + 0.01 && to >= x - 0.01 && to - from >= t);
  const sideRun = (x: number, spans: readonly Span[], cornerX: number): void => {
    const start = rect.minZ + (fillsCorner(north, cornerX) ? t : 0);
    const end = rect.maxZ - (fillsCorner(south, cornerX) ? t : 0);
    for (const [from, to] of subtractSpans(start, end, spans)) parapetRun(kit, mat, x, from, x + t, to, floorY);
  };
  sideRun(rect.minX, openings.west ?? [], rect.minX);
  sideRun(rect.maxX - t, openings.east ?? [], rect.maxX);
}

/** A free-standing wall with a coping (dividing walls, the shoulders either side of a vault block, stair cheeks). Never a wall-run surface. */
export function lowWall(kit: LevelKit, rect: Rect, floorY: number, height: number, mat: MaterialKey): void {
  const top = floorY + height;
  kit.box(mat, rect.minX, floorY, rect.minZ, rect.maxX, top, rect.maxZ, { collide: true, flags: FURNITURE });
  kit.box(
    'concrete',
    rect.minX - COPING_OVERHANG,
    top - COPING_HEIGHT + 0.02,
    rect.minZ - COPING_OVERHANG,
    rect.maxX + COPING_OVERHANG,
    top + 0.02,
    rect.maxZ + COPING_OVERHANG,
  );
}

/** Walkway pavers: a visual-only band on the roof that leads the eye along the racing line. */
export function paving(kit: LevelKit, rect: Rect, floorY: number): void {
  kit.box('paver', rect.minX, floorY, rect.minZ, rect.maxX, floorY + 0.03, rect.maxZ, { shadow: false });
}

/** Timber decking laid on the roof (visual only: a few centimetres tall). */
export function deck(kit: LevelKit, rect: Rect, floorY: number): void {
  kit.box('wood', rect.minX, floorY, rect.minZ, rect.maxX, floorY + 0.045, rect.maxZ, { shadow: false });
}

// ----------------------------------------------------------------------------- roof furniture

/**
 * A packaged air-conditioning unit: casing on skids, a louvre grille on `facing`, a fan on top.
 * A longer casing is a chiller with a row of fans; every size is the same height: a metre with
 * its skids, a little under a parapet, so whoever climbs onto one beside the edge of a roof
 * still has the parapet in front of them and not under them.
 */
export function acUnit(kit: LevelKit, x: number, z: number, floorY: number, facing: Facing, long = 1.6): void {
  const deep = 1.0;
  const skid = 0.1;
  const height = 0.9;
  const f = facingVector(facing);
  // The grille sits on a long side, so the casing's long axis runs across the facing.
  const halfX = (f.x !== 0 ? deep : long) / 2;
  const halfZ = (f.x !== 0 ? long : deep) / 2;
  const top = floorY + skid + height;
  kit.box('metalDark', x - halfX + 0.08, floorY, z - halfZ + 0.08, x + halfX - 0.08, floorY + skid, z + halfZ - 0.08);
  kit.box('metal', x - halfX, floorY + skid, z - halfZ, x + halfX, top, z + halfZ);
  const inset = 0.14;
  const proud = 0.03;
  if (f.x !== 0) {
    const face = x + f.x * halfX;
    kit.box('grate', Math.min(face, face + f.x * proud), floorY + skid + inset, z - halfZ + inset, Math.max(face, face + f.x * proud), top - inset, z + halfZ - inset, { shadow: false });
  } else {
    const face = z + f.z * halfZ;
    kit.box('grate', x - halfX + inset, floorY + skid + inset, Math.min(face, face + f.z * proud), x + halfX - inset, top - inset, Math.max(face, face + f.z * proud), { shadow: false });
  }
  const fans = Math.max(1, Math.round(long / 1.5));
  for (let fan = 0; fan < fans; fan++) {
    const along = ((fan + 0.5) / fans - 0.5) * long;
    kit.cylinder('grate', x + (f.x !== 0 ? 0 : along), top, z + (f.x !== 0 ? along : 0), 0.74, 0.05, false);
  }
  kit.solid(x - halfX, floorY, z - halfZ, x + halfX, top, z + halfZ, FURNITURE);
}

/** A round exhaust stack with a rain cap on a square flashing. */
export function ventStack(kit: LevelKit, x: number, z: number, floorY: number, height = 1.3, diameter = 0.44): void {
  kit.box('concrete', x - 0.36, floorY, z - 0.36, x + 0.36, floorY + 0.12, z + 0.36);
  kit.cylinder('metal', x, floorY + 0.12, z, diameter, height - 0.12);
  kit.cylinder('metalDark', x, floorY + height + 0.06, z, diameter + 0.24, 0.1);
  kit.cylinder('metalDark', x, floorY + height, z, 0.08, 0.06, false);
  const half = diameter / 2;
  kit.solid(x - half, floorY, z - half, x + half, floorY + height + 0.16, z + half, UNCLIMBABLE);
}

export interface DuctOptions {
  width?: number;
  height?: number;
  /** Gap between the roof and the underside of the duct (it rests on short stands). */
  lift?: number;
  mat?: MaterialKey;
}

/**
 * A rectangular duct lying along one axis, with flange ribs at a steady module.
 * It collides as one box from the roof to its top, so nothing can get wedged underneath.
 */
export function duct(kit: LevelKit, axis: Axis, from: number, to: number, cross: number, floorY: number, options: DuctOptions = {}): void {
  const width = options.width ?? 0.6;
  const height = options.height ?? 0.45;
  const lift = options.lift ?? 0.1;
  const mat = options.mat ?? 'metal';
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const bottom = floorY + lift;
  const top = bottom + height;
  const half = width / 2;
  const rib = 0.035;
  if (axis === 'x') {
    kit.box(mat, low, bottom, cross - half, high, top, cross + half);
    for (const at of spaced(low, high, 2.4, 1)) {
      kit.box('metalDark', at - 0.04, floorY, cross - half - rib, at + 0.04, top + rib, cross + half + rib, { shadow: false });
    }
    kit.solid(low, floorY, cross - half, high, top, cross + half, FURNITURE);
  } else {
    kit.box(mat, cross - half, bottom, low, cross + half, top, high);
    for (const at of spaced(low, high, 2.4, 1)) {
      kit.box('metalDark', cross - half - rib, floorY, at - 0.04, cross + half + rib, top + rib, at + 0.04, { shadow: false });
    }
    kit.solid(cross - half, floorY, low, cross + half, top, high, FURNITURE);
  }
}

/** A flat roof light: low enough (0.28 m) to be walked over without breaking stride. */
export function skylight(kit: LevelKit, rect: Rect, floorY: number): void {
  const curb = 0.2;
  const top = floorY + 0.28;
  kit.box('concrete', rect.minX, floorY, rect.minZ, rect.maxX, floorY + curb, rect.maxZ);
  kit.box('glassSmoke', rect.minX + 0.12, floorY + curb, rect.minZ + 0.12, rect.maxX - 0.12, top, rect.maxZ - 0.12, { shadow: false });
  const alongX = rect.maxX - rect.minX >= rect.maxZ - rect.minZ;
  const bars = alongX ? spaced(rect.minX, rect.maxX, 1.3) : spaced(rect.minZ, rect.maxZ, 1.3);
  for (const at of bars) {
    if (alongX) kit.box('metal', at - 0.03, floorY + curb, rect.minZ + 0.06, at + 0.03, top + 0.02, rect.maxZ - 0.06, { shadow: false });
    else kit.box('metal', rect.minX + 0.06, floorY + curb, at - 0.03, rect.maxX - 0.06, top + 0.02, at + 0.03, { shadow: false });
  }
  kit.solid(rect.minX, floorY, rect.minZ, rect.maxX, top, rect.maxZ, FURNITURE);
}

/**
 * Rows of tilted photovoltaic panels filling `rect`. `rowAxis` is the direction each row runs;
 * rows repeat across it. Every row collides as one low box.
 */
export function solarArray(kit: LevelKit, rect: Rect, floorY: number, rowAxis: Axis): void {
  const rowDepth = 1.25;
  const pitch = 1.9;
  const tilt = 0.36;
  const across = rowAxis === 'x' ? rect.maxZ - rect.minZ : rect.maxX - rect.minX;
  const rows = Math.max(1, Math.floor((across - rowDepth) / pitch) + 1);
  const used = (rows - 1) * pitch + rowDepth;
  const start = (rowAxis === 'x' ? rect.minZ : rect.minX) + (across - used) / 2;
  const length = rowAxis === 'x' ? rect.maxX - rect.minX : rect.maxZ - rect.minZ;
  const panelY = floorY + 0.5;
  const rise = Math.sin(tilt) * rowDepth;
  for (let row = 0; row < rows; row++) {
    const near = start + row * pitch;
    const middle = near + rowDepth / 2;
    if (rowAxis === 'x') {
      const centreX = (rect.minX + rect.maxX) / 2;
      kit.slab('solar', centreX, panelY, middle, length, 0.05, rowDepth, { rotX: tilt });
      kit.box('metalDark', rect.minX + 0.1, floorY, middle - 0.05, rect.maxX - 0.1, floorY + 0.42, middle + 0.05);
      kit.solid(rect.minX, floorY, near, rect.maxX, panelY + rise / 2 + 0.05, near + rowDepth, UNCLIMBABLE);
    } else {
      const centreZ = (rect.minZ + rect.maxZ) / 2;
      kit.slab('solar', middle, panelY, centreZ, rowDepth, 0.05, length, { rotZ: tilt });
      kit.box('metalDark', middle - 0.05, floorY, rect.minZ + 0.1, middle + 0.05, floorY + 0.42, rect.maxZ - 0.1);
      kit.solid(near, floorY, rect.minZ, near + rowDepth, panelY + rise / 2 + 0.05, rect.maxZ, UNCLIMBABLE);
    }
  }
}

/** A timber water tank on a concrete plinth, with steel hoops and a shallow lid. */
export function waterTank(kit: LevelKit, x: number, z: number, floorY: number, diameter = 2.6, tankHeight = 2.5): void {
  const plinth = 0.55;
  const half = diameter / 2 + 0.15;
  kit.box('concrete', x - half, floorY, z - half, x + half, floorY + plinth, z + half);
  kit.cylinder('wood', x, floorY + plinth, z, diameter, tankHeight);
  for (const share of [0.22, 0.52, 0.82]) {
    kit.cylinder('metalDark', x, floorY + plinth + tankHeight * share, z, diameter + 0.06, 0.07, false);
  }
  const lidTop = floorY + plinth + tankHeight + 0.14;
  const hatch = diameter * 0.25;
  kit.cylinder('metalDark', x, floorY + plinth + tankHeight, z, diameter + 0.28, 0.14);
  kit.cylinder('metalDark', x, lidTop, z, hatch * 2, 0.16, false);
  kit.solid(x - half, floorY, z - half, x + half, lidTop, z + half, FURNITURE);
  // The hatch on the lid is a low step for anyone who has climbed up here, not a hologram.
  kit.solid(x - hatch, lidTop, z - hatch, x + hatch, lidTop + 0.16, z + hatch, FURNITURE);
}

export interface BulkheadOptions {
  height?: number;
  doorFacing: Facing;
  mat?: MaterialKey;
  /** For a bulkhead beside an edge that faces another roof, or within a jump of a slide trunk: its top is nobody's ledge, so it lends no height. */
  unclimbable?: boolean;
}

/**
 * A stair bulkhead: plastered box with a capping slab, a steel door in its frame and a louvre on
 * the opposite side. The door is a door and nothing else: bronze paint, never the Wayline's teal.
 */
export function bulkhead(kit: LevelKit, rect: Rect, floorY: number, options: BulkheadOptions): void {
  const height = options.height ?? 2.9;
  const top = floorY + height;
  const capping = 0.16;
  const flags = options.unclimbable ? UNCLIMBABLE : FURNITURE;
  kit.box(options.mat ?? 'plaster', rect.minX, floorY, rect.minZ, rect.maxX, top, rect.maxZ, { collide: true, flags });
  kit.box('concrete', rect.minX - 0.14, top, rect.minZ - 0.14, rect.maxX + 0.14, top + capping, rect.maxZ + 0.14);
  // Whoever climbs up here stands on the capping slab, not ankle-deep in it. Its slim overhang stays visual, like a coping's.
  kit.solid(rect.minX, top, rect.minZ, rect.maxX, top + capping, rect.maxZ, flags);

  const f = facingVector(options.doorFacing);
  const centreX = (rect.minX + rect.maxX) / 2;
  const centreZ = (rect.minZ + rect.maxZ) / 2;
  /**
   * Adds a flat piece standing `proud` of the door face (`side` +1) or of the face opposite (-1).
   * `from`..`to` run across the face, measured from its middle.
   */
  const piece = (side: 1 | -1, mat: MaterialKey, from: number, to: number, bottom: number, pieceTop: number, proud: number, tint?: Tone): void => {
    const dirX = f.x * side;
    const dirZ = f.z * side;
    if (dirX !== 0) {
      const face = dirX > 0 ? rect.maxX : rect.minX;
      kit.box(mat, Math.min(face, face + dirX * proud), floorY + bottom, centreZ + from, Math.max(face, face + dirX * proud), floorY + pieceTop, centreZ + to, { shadow: false, tint });
    } else {
      const face = dirZ > 0 ? rect.maxZ : rect.minZ;
      kit.box(mat, centreX + from, floorY + bottom, Math.min(face, face + dirZ * proud), centreX + to, floorY + pieceTop, Math.max(face, face + dirZ * proud), { shadow: false, tint });
    }
  };

  // The door: a frame of two jambs and a head, and the leaf set back between them. No two pieces
  // share a plane, and nothing stands further from the wall than a hand's breadth.
  const leaf = 0.5;
  const jamb = 0.1;
  const doorTop = 2.08;
  const frameProud = 0.08;
  const leafProud = 0.025;
  piece(1, 'metal', -leaf - jamb, -leaf, 0, doorTop + jamb, frameProud, FRAME_STEEL);
  piece(1, 'metal', leaf, leaf + jamb, 0, doorTop + jamb, frameProud, FRAME_STEEL);
  piece(1, 'metal', -leaf, leaf, doorTop, doorTop + jamb, frameProud, FRAME_STEEL);
  piece(1, 'metalDark', -leaf, leaf, 0.02, doorTop, leafProud, BRONZE_PAINT);
  piece(1, 'metal', -leaf + 0.06, leaf - 0.06, 0.07, 0.3, leafProud + 0.01, BARE_STEEL);
  // A pull bar on its plate, at the height of a hand.
  piece(1, 'metal', leaf - 0.17, leaf - 0.07, 0.88, 1.28, leafProud + 0.008, FRAME_STEEL);
  piece(1, 'metal', leaf - 0.135, leaf - 0.105, 0.92, 1.24, leafProud + 0.045, BARE_STEEL);

  // The louvre of the stair shaft: blades in a steel surround.
  piece(-1, 'metal', -0.62, 0.62, 1.43, 2.27, 0.02, FRAME_STEEL);
  piece(-1, 'grate', -0.55, 0.55, 1.5, 2.2, 0.035);
}

/**
 * A steel railing. The rails are thin, but the run still collides as one slim box so that it
 * behaves like the barrier it looks like (it can be vaulted like any waist-high obstacle).
 */
export function railing(kit: LevelKit, axis: Axis, from: number, to: number, cross: number, floorY: number): void {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const height = 1.0;
  const bar = 0.05;
  const posts = [low + bar / 2, ...spaced(low, high, 1.6), high - bar / 2];
  for (const at of posts) {
    if (axis === 'x') kit.box('metalDark', at - bar / 2, floorY, cross - bar / 2, at + bar / 2, floorY + height, cross + bar / 2, { shadow: false });
    else kit.box('metalDark', cross - bar / 2, floorY, at - bar / 2, cross + bar / 2, floorY + height, at + bar / 2, { shadow: false });
  }
  for (const railY of [floorY + height - bar, floorY + height * 0.5]) {
    if (axis === 'x') kit.box('metalDark', low, railY, cross - bar / 2, high, railY + bar, cross + bar / 2, { shadow: false });
    else kit.box('metalDark', cross - bar / 2, railY, low, cross + bar / 2, railY + bar, high, { shadow: false });
  }
  if (axis === 'x') kit.solid(low, floorY, cross - bar / 2, high, floorY + height, cross + bar / 2, FURNITURE);
  else kit.solid(cross - bar / 2, floorY, low, cross + bar / 2, floorY + height, high, FURNITURE);
}

/**
 * A slim pipe carried shin high on stands. Thin as it is, the run collides as one slim box from
 * the roof to its crown, like the railing: what can be seen can be bumped into, and nothing gets
 * wedged underneath. In Wayline teal it is a line to follow with the eye and a kerb along the way.
 */
export function pipeRun(kit: LevelKit, axis: Axis, from: number, to: number, cross: number, floorY: number, mat: MaterialKey = 'metal', lift = 0.5): void {
  const diameter = 0.14;
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const y = floorY + lift;
  const half = diameter / 2;
  kit.rod(mat, axis, low, high, cross, y, diameter);
  for (const at of spaced(low, high, 3, 1)) {
    if (axis === 'x') kit.box('metalDark', at - 0.04, floorY, cross - 0.03, at + 0.04, y - half, cross + 0.03, { shadow: false });
    else kit.box('metalDark', cross - 0.03, floorY, at - 0.04, cross + 0.03, y - half, at + 0.04, { shadow: false });
  }
  if (axis === 'x') kit.solid(low, floorY, cross - half, high, y + half, cross + half, UNCLIMBABLE);
  else kit.solid(cross - half, floorY, low, cross + half, y + half, high, UNCLIMBABLE);
}

/** A timber planter with a clipped hedge. Box and hedge collide as one solid: nothing visible can be walked through. */
export function planter(kit: LevelKit, rect: Rect, floorY: number): void {
  const height = 0.55;
  kit.box('wood', rect.minX, floorY, rect.minZ, rect.maxX, floorY + height, rect.maxZ);
  kit.solid(rect.minX, floorY, rect.minZ, rect.maxX, floorY + height + 0.36, rect.maxZ, FURNITURE);
  const alongX = rect.maxX - rect.minX >= rect.maxZ - rect.minZ;
  const from = alongX ? rect.minX : rect.minZ;
  const to = alongX ? rect.maxX : rect.maxZ;
  const clumps = Math.max(1, Math.round((to - from) / 1.5));
  for (let i = 0; i < clumps; i++) {
    const start = from + ((to - from) * i) / clumps + 0.1;
    const end = from + ((to - from) * (i + 1)) / clumps - 0.1;
    // Alternating heights keep the hedge from reading as one extruded block.
    const top = floorY + height + (i % 2 === 0 ? 0.42 : 0.3);
    if (alongX) kit.box('foliage', start, floorY + height - 0.05, rect.minZ + 0.1, end, top, rect.maxZ - 0.1);
    else kit.box('foliage', rect.minX + 0.1, floorY + height - 0.05, start, rect.maxX - 0.1, top, end);
  }
}

/**
 * A concrete pad for a group of machines to stand on: what makes three units a plant instead of
 * three boxes left on a roof. Paint-thin like the pavers, so it adds no step and no height to
 * whatever stands on it (the reach to the slide trunks is measured from the machine tops).
 */
export function pad(kit: LevelKit, rect: Rect, floorY: number): void {
  kit.box('concrete', rect.minX, floorY, rect.minZ, rect.maxX, floorY + 0.035, rect.maxZ, { shadow: false });
}

/**
 * A covered cable tray on low feet, tying machines together along a parapet. Ankle high: a
 * stride steps over it, and it is too low to be offered as a vault.
 */
export function cableTray(kit: LevelKit, axis: Axis, from: number, to: number, cross: number, floorY: number, width = 0.32): void {
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const half = width / 2;
  const feet = 0.07;
  const top = floorY + 0.16;
  if (axis === 'x') {
    kit.box('metal', low, floorY + feet, cross - half, high, top, cross + half);
    for (const at of [low + 0.15, ...spaced(low, high, 2.2), high - 0.15]) {
      kit.box('metalDark', at - 0.05, floorY, cross - half - 0.03, at + 0.05, top + 0.015, cross + half + 0.03, { shadow: false });
    }
    kit.solid(low, floorY, cross - half, high, top, cross + half, UNCLIMBABLE);
  } else {
    kit.box('metal', cross - half, floorY + feet, low, cross + half, top, high);
    for (const at of [low + 0.15, ...spaced(low, high, 2.2), high - 0.15]) {
      kit.box('metalDark', cross - half - 0.03, floorY, at - 0.05, cross + half + 0.03, top + 0.015, at + 0.05, { shadow: false });
    }
    kit.solid(cross - half, floorY, low, cross + half, top, high, UNCLIMBABLE);
  }
}

/** A roof access hatch: a concrete upstand with a steel lid, low enough (0.3 m) to be stepped onto like a roof light. */
export function roofHatch(kit: LevelKit, x: number, z: number, floorY: number, size = 0.9): void {
  const half = size / 2;
  const curb = 0.22;
  const top = floorY + 0.3;
  kit.box('concrete', x - half, floorY, z - half, x + half, floorY + curb, z + half);
  kit.box('metalDark', x - half + 0.04, floorY + curb, z - half + 0.04, x + half - 0.04, top, z + half - 0.04, { shadow: false });
  kit.box('metal', x - 0.16, top, z - half + 0.14, x + 0.16, top + 0.03, z - half + 0.2, { shadow: false });
  kit.solid(x - half, floorY, z - half, x + half, top, z + half, FURNITURE);
}

/**
 * A cooling tower: a louvred steel box on a plinth with a fan cowl on top, the one tall machine in
 * the kit. At 2.8 m its top is out of reach of a jump even from a parapet, and it is nobody's
 * ledge, so it lends no height wherever it stands. What it gives a roof is a block of shadow.
 */
export function coolingTower(kit: LevelKit, x: number, z: number, floorY: number, size = 2.2, height = 2.8): void {
  const half = size / 2;
  const plinth = 0.2;
  const cowl = 0.22;
  const top = floorY + height;
  const casing = half - 0.06;
  kit.box('concrete', x - half, floorY, z - half, x + half, floorY + plinth, z + half);
  kit.box('metal', x - casing, floorY + plinth, z - casing, x + casing, top - cowl, z + casing);
  // The louvre band runs round all four sides, a little proud of the casing. It stops short of the
  // corners: the casing shows there as four posts, and the band reads as panels set between them.
  const post = 0.14;
  const band = casing + 0.03;
  kit.box('grate', x - band, floorY + plinth + 0.3, z - casing + post, x + band, floorY + plinth + 1.2, z + casing - post, { shadow: false });
  kit.box('grate', x - casing + post, floorY + plinth + 0.3, z - band, x + casing - post, floorY + plinth + 1.2, z + band, { shadow: false });
  kit.cylinder('metalDark', x, top - cowl, z, size * 0.7, cowl);
  kit.cylinder('grate', x, top, z, size * 0.6, 0.03, false);
  kit.solid(x - half, floorY, z - half, x + half, top + 0.03, z + half, UNCLIMBABLE);
}

/** A timber bench on two steel legs: a slatted seat along the longer side of `rect`. */
export function bench(kit: LevelKit, rect: Rect, floorY: number): void {
  const seatTop = floorY + 0.45;
  const alongX = rect.maxX - rect.minX >= rect.maxZ - rect.minZ;
  kit.box('wood', rect.minX, seatTop - 0.08, rect.minZ, rect.maxX, seatTop, rect.maxZ);
  for (const share of [0.14, 0.86]) {
    if (alongX) {
      const at = rect.minX + (rect.maxX - rect.minX) * share;
      kit.box('metalDark', at - 0.04, floorY, rect.minZ + 0.05, at + 0.04, seatTop - 0.08, rect.maxZ - 0.05, { shadow: false });
    } else {
      const at = rect.minZ + (rect.maxZ - rect.minZ) * share;
      kit.box('metalDark', rect.minX + 0.05, floorY, at - 0.04, rect.maxX - 0.05, seatTop - 0.08, at + 0.04, { shadow: false });
    }
  }
  kit.solid(rect.minX, floorY, rect.minZ, rect.maxX, seatTop, rect.maxZ, FURNITURE);
}

/** Side of the square planter a tree stands in. */
export const TREE_PLANTER = 1.3;

/**
 * A clipped tree in a square timber planter: the one tall green thing on the roofs, for the
 * places that are gardens. It collides as a single post the size of its planter, from the roof
 * to the crown, and is nobody's ledge: at 3 m and more its top is out of reach of any jump, even
 * from a parapet or a hedge.
 */
export function tree(kit: LevelKit, x: number, z: number, floorY: number, height = 3.4): void {
  const half = TREE_PLANTER / 2;
  const box = 0.55;
  const crownBase = floorY + height - 1.75;
  const top = floorY + height;
  kit.box('wood', x - half, floorY, z - half, x + half, floorY + box, z + half);
  kit.box('foliage', x - half + 0.1, floorY + box - 0.05, z - half + 0.1, x + half - 0.1, floorY + box + 0.16, z + half - 0.1);
  kit.cylinder('metalDark', x, floorY + box, z, 0.16, crownBase - floorY - box + 0.1);
  // Two clipped drums: round where every hedge and machine on the roofs is square.
  kit.cylinder('foliage', x, crownBase, z, 2 * half, 1.05);
  kit.cylinder('foliage', x, crownBase + 1.05, z, 1.3 * half, 0.7);
  kit.solid(x - half, floorY, z - half, x + half, top, z + half, UNCLIMBABLE);
}

/** A guyed antenna mast on a concrete foot. The pole is as solid as it looks: a slim post nobody can climb. */
export function antennaMast(kit: LevelKit, x: number, z: number, floorY: number, height = 7): void {
  const pole = 0.09;
  kit.box('concrete', x - 0.3, floorY, z - 0.3, x + 0.3, floorY + 0.3, z + 0.3, { collide: true, flags: UNCLIMBABLE });
  // No shadow, like its crossbars: at two shadow texels across, the sun's map draws the pole as a
  // toothed band on any parapet face it falls on. The foot is what puts the mast on the roof.
  kit.cylinder('metalDark', x, floorY + 0.3, z, pole, height - 0.3, false);
  kit.solid(x - pole / 2, floorY + 0.3, z - pole / 2, x + pole / 2, floorY + height, z + pole / 2, UNCLIMBABLE);
  for (const share of [0.62, 0.78, 0.92]) {
    const y = floorY + height * share;
    const reach = 0.9 - share * 0.5;
    kit.rod('metalDark', 'x', x - reach, x + reach, z, y, 0.035);
    kit.rod('metalDark', 'z', z - reach, z + reach, x, y + 0.12, 0.035);
  }
}

/**
 * A straight flight of solid steps climbing toward `facing`. `rect` is the whole flight;
 * each riser stays well below the automatic step-up height, so it is simply run up.
 */
export function stairs(kit: LevelKit, rect: Rect, floorY: number, rise: number, facing: Facing, mat: MaterialKey = 'concrete'): void {
  const steps = Math.ceil(rise / 0.2 - 1e-9);
  const f = facingVector(facing);
  const alongX = f.x !== 0;
  const length = alongX ? rect.maxX - rect.minX : rect.maxZ - rect.minZ;
  const tread = length / steps;
  for (let step = 0; step < steps; step++) {
    const top = floorY + (rise * (step + 1)) / steps;
    // Each step is a full-depth block from its tread to the far end, so the flight is solid.
    if (alongX) {
      const near = f.x > 0 ? rect.minX + tread * step : rect.maxX - tread * step;
      const far = f.x > 0 ? rect.maxX : rect.minX;
      kit.box(mat, Math.min(near, far), top - rise / steps, rect.minZ, Math.max(near, far), top, rect.maxZ, { collide: true });
    } else {
      const near = f.z > 0 ? rect.minZ + tread * step : rect.maxZ - tread * step;
      const far = f.z > 0 ? rect.maxZ : rect.minZ;
      kit.box(mat, rect.minX, top - rise / steps, Math.min(near, far), rect.maxX, top, Math.max(near, far), { collide: true });
    }
  }
}

// --------------------------------------------------------------------- the Wayline (traversal)

const PAINT = 0.05;

/**
 * Flush teal plate at a take-off edge, with a bright line on the very lip. Paint-thin and
 * non-colliding, so there is nothing for a sprinting foot to trip on.
 */
export function launchPlate(kit: LevelKit, rect: Rect, floorY: number, edge: Facing): void {
  kit.box('accent', rect.minX, floorY, rect.minZ, rect.maxX, floorY + PAINT, rect.maxZ, { shadow: false });
  const line = 0.14;
  const lineTop = floorY + PAINT + 0.012;
  switch (edge) {
    case 'north':
      kit.box('accentGlow', rect.minX, floorY, rect.minZ, rect.maxX, lineTop, rect.minZ + line, { shadow: false });
      break;
    case 'south':
      kit.box('accentGlow', rect.minX, floorY, rect.maxZ - line, rect.maxX, lineTop, rect.maxZ, { shadow: false });
      break;
    case 'east':
      kit.box('accentGlow', rect.maxX - line, floorY, rect.minZ, rect.maxX, lineTop, rect.maxZ, { shadow: false });
      break;
    case 'west':
      kit.box('accentGlow', rect.minX, floorY, rect.minZ, rect.minX + line, lineTop, rect.maxZ, { shadow: false });
      break;
  }
}

/**
 * Teal lip on an edge the player arrives at or climbs onto: a band on the face just below
 * the roof line (seen from the far side of the gap) and a stripe on top (seen once above it).
 * `facing` is the direction the edge looks toward, i.e. where the player comes from.
 */
export function landingLip(kit: LevelKit, facing: Facing, plane: number, from: number, to: number, floorY: number, bandHeight = 0.4): void {
  const f = facingVector(facing);
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const proud = 0.04;
  const stripe = 0.28;
  if (f.x !== 0) {
    kit.box('accent', Math.min(plane, plane + f.x * proud), floorY - bandHeight, low, Math.max(plane, plane + f.x * proud), floorY, high, { shadow: false });
    kit.box('accent', Math.min(plane, plane - f.x * stripe), floorY, low, Math.max(plane, plane - f.x * stripe), floorY + PAINT, high, { shadow: false });
  } else {
    kit.box('accent', low, floorY - bandHeight, Math.min(plane, plane + f.z * proud), high, floorY, Math.max(plane, plane + f.z * proud), { shadow: false });
    kit.box('accent', low, floorY, Math.min(plane, plane - f.z * stripe), high, floorY + PAINT, Math.max(plane, plane - f.z * stripe), { shadow: false });
  }
}

/**
 * The long teal band that marks a wall-run surface at body height. `facing` is the direction
 * the wall looks toward and `plane` the coordinate of its face. Paint only: the wall behind it
 * is the collider, so the run follows one unbroken face.
 */
export function wallRunPanel(kit: LevelKit, facing: Facing, plane: number, from: number, to: number, bottomY: number, height = 0.6): void {
  const f = facingVector(facing);
  const low = Math.min(from, to);
  const high = Math.max(from, to);
  const proud = 0.035;
  const pinstripe = 0.07;
  const band = (mat: MaterialKey, minY: number, maxY: number, depth: number): void => {
    if (f.x !== 0) kit.box(mat, Math.min(plane, plane + f.x * depth), minY, low, Math.max(plane, plane + f.x * depth), maxY, high, { shadow: false });
    else kit.box(mat, low, minY, Math.min(plane, plane + f.z * depth), high, maxY, Math.max(plane, plane + f.z * depth), { shadow: false });
  };
  band('accent', bottomY, bottomY + height, proud);
  band('accentGlow', bottomY + height + 0.12, bottomY + height + 0.12 + pinstripe, proud);
}

/** Teal stripe painted on the roof: points from where the player lands to where the route leaves. */
export function floorStripe(kit: LevelKit, rect: Rect, floorY: number): void {
  kit.box('accent', rect.minX, floorY, rect.minZ, rect.maxX, floorY + PAINT, rect.maxZ, { shadow: false });
}

/** A point on the ground plane. */
export interface GroundPoint {
  x: number;
  z: number;
}

const STRIPE_WIDTH = 0.3;

/**
 * A Wayline stripe that takes a right-angled turn: straight in from `from`, across the corner
 * on a diagonal that starts `cut` metres before it, straight out to `to`. Both legs follow an
 * axis. The line bends away from whatever closes the way ahead (a stair head, a parapet) well
 * before it gets there, instead of running at it and turning at its foot.
 */
export function turnStripe(kit: LevelKit, from: GroundPoint, corner: GroundPoint, to: GroundPoint, floorY: number, cut: number): void {
  const half = STRIPE_WIDTH / 2;
  const inX = Math.sign(corner.x - from.x);
  const inZ = Math.sign(corner.z - from.z);
  const outX = Math.sign(to.x - corner.x);
  const outZ = Math.sign(to.z - corner.z);
  const bendFrom = { x: corner.x - inX * cut, z: corner.z - inZ * cut };
  const bendTo = { x: corner.x + outX * cut, z: corner.z + outZ * cut };
  const leg = (a: GroundPoint, b: GroundPoint): void => {
    const alongX = a.z === b.z;
    floorStripe(
      kit,
      {
        minX: Math.min(a.x, b.x) - (alongX ? 0 : half),
        maxX: Math.max(a.x, b.x) + (alongX ? 0 : half),
        minZ: Math.min(a.z, b.z) - (alongX ? half : 0),
        maxZ: Math.max(a.z, b.z) + (alongX ? half : 0),
      },
      floorY,
    );
  };
  leg(from, bendFrom);
  leg(bendTo, to);
  // The diagonal runs a little past both joints, so the outside of each bend is closed, and lies a
  // hair lower than the legs: where they overlap, one top face is above the other, not in its plane.
  const mitre = half * Math.tan(Math.PI / 8);
  const length = Math.hypot(bendTo.x - bendFrom.x, bendTo.z - bendFrom.z) + 2 * mitre;
  const thickness = PAINT - 0.002;
  kit.slab('accent', (bendFrom.x + bendTo.x) / 2, floorY + thickness / 2, (bendFrom.z + bendTo.z) / 2, length, thickness, STRIPE_WIDTH, {
    rotY: Math.atan2(-(bendTo.z - bendFrom.z), bendTo.x - bendFrom.x),
    shadow: false,
  });
}

/**
 * A wayfinding plate on a wall: two teal chevrons on bronze-painted steel, pointing along the wall the way
 * the route goes on. `facing` is the direction the wall looks toward and `plane` the coordinate
 * of its face; `pointing` is +1 for chevrons that point toward +X (on a wall facing north or
 * south) or +Z (on a wall facing east or west), -1 for the other way. Paint and sheet: no collision.
 */
export function directionSign(kit: LevelKit, facing: Facing, plane: number, centre: number, bottomY: number, pointing: 1 | -1): void {
  const f = facingVector(facing);
  const width = 1.3;
  const height = 1.0;
  const plateProud = 0.03;
  const arm = 0.5;
  const armWidth = 0.14;
  const armProud = 0.02;
  const middleY = bottomY + height / 2;
  const alongX = f.x === 0;
  const out = alongX ? f.z : f.x;
  const plate = { shadow: false, tint: SIGN_BRONZE };
  if (alongX) kit.box('metalDark', centre - width / 2, bottomY, Math.min(plane, plane + out * plateProud), centre + width / 2, bottomY + height, Math.max(plane, plane + out * plateProud), plate);
  else kit.box('metalDark', Math.min(plane, plane + out * plateProud), bottomY, centre - width / 2, Math.max(plane, plane + out * plateProud), bottomY + height, centre + width / 2, plate);

  // Each chevron is two arms that cross at its tip. Either arm runs half its own width past the tip,
  // which makes the point sharp, and the lower arm is a hair thicker, so the two never share a face.
  const diagonal = Math.SQRT1_2;
  const reach = (arm / 2 - armWidth / 2) * diagonal;
  for (const tipOffset of [-0.08, 0.34]) {
    const tip = centre + pointing * tipOffset;
    for (const rise of [1, -1]) {
      const depth = armProud + (rise < 0 ? 0.002 : 0);
      const across = plane + out * (plateProud + depth / 2);
      const along = tip - pointing * reach;
      const y = middleY + rise * reach;
      // The arm climbs away from the tip on the upper side and falls away from it on the lower one.
      if (alongX) kit.slab('accent', along, y, across, arm, armWidth, depth, { rotZ: -rise * pointing * (Math.PI / 4), shadow: false });
      else kit.slab('accent', across, y, along, depth, armWidth, arm, { rotX: rise * pointing * (Math.PI / 4), shadow: false });
    }
  }
}

/** Length of one sleeve of a vault block, joint to joint (the block is divided into equal sleeves about this long). */
const VAULT_SLEEVE = 1.2;
/** Tones of the Wayline paint on successive sleeves, and the deeper one of the flanges between them. */
const SLEEVE_TONES: readonly Tone[] = [
  [1, 1, 1],
  [0.82, 0.82, 0.82],
  [1.1, 1.1, 1.1],
  [0.9, 0.9, 0.9],
];
const FLANGE_TONE: Tone = [0.5, 0.5, 0.5];

/**
 * A teal block to vault (E) or hop: solid, waist-high and at most a metre deep.
 *
 * It is built like a length of duct: sleeves of folded sheet between flanged joints, each sleeve
 * a shade apart from its neighbours. All of it stays Wayline teal, because the whole block is the
 * thing to use; what the dress changes is that 7 m of it no longer read as one untextured slab.
 */
export function vaultBlock(kit: LevelKit, rect: Rect, floorY: number, height: number): void {
  const top = floorY + height;
  // The solid: the one box the player touches. The dress lies a few millimetres outside it.
  kit.box('accent', rect.minX, floorY, rect.minZ, rect.maxX, top, rect.maxZ, { collide: true, flags: FURNITURE });

  const alongX = rect.maxX - rect.minX >= rect.maxZ - rect.minZ;
  const from = alongX ? rect.minX : rect.minZ;
  const to = alongX ? rect.maxX : rect.maxZ;
  const sleeves = Math.max(1, Math.round((to - from) / VAULT_SLEEVE));
  const skin = 0.006;
  const flangeProud = 0.024;
  const flangeHalf = 0.03;
  // The two end flanges are wider: they take in the coping of the wall the block is set in.
  const endFlange = 0.05;
  /** Wraps the block's top and both long faces from `a0` to `a1`, standing `proud` of them. */
  const wrap = (a0: number, a1: number, proud: number, tint: Tone): void => {
    if (alongX) kit.box('accent', a0, floorY, rect.minZ - proud, a1, top + proud, rect.maxZ + proud, { shadow: false, tint });
    else kit.box('accent', rect.minX - proud, floorY, a0, rect.maxX + proud, top + proud, a1, { shadow: false, tint });
  };
  const flanges: Array<[number, number]> = [[from, from + endFlange]];
  for (const at of spaced(from, to, (to - from) / sleeves)) {
    // On whole millimetres, so that every sleeve meets its flanges exactly after snapping.
    const joint = Math.round(at * 1000) / 1000;
    flanges.push([joint - flangeHalf, joint + flangeHalf]);
  }
  flanges.push([to - endFlange, to]);
  flanges.forEach(([start, end], index) => {
    wrap(start, end, flangeProud, FLANGE_TONE);
    // A sleeve runs from this flange to the next one.
    if (index + 1 < flanges.length) wrap(end, flanges[index + 1][0], skin, SLEEVE_TONES[index % SLEEVE_TONES.length]);
  });
}

export interface SlideBeamOptions {
  /** Axis the player travels along while sliding through. */
  axis: Axis;
  /** Extent of the beam along the travel axis (its depth). */
  from: number;
  to: number;
  /** Extent across the travel axis: the beam is solid from end to end... */
  spanMin: number;
  spanMax: number;
  /** ...except for this opening, which is only passable sliding. */
  openMin: number;
  openMax: number;
  /**
   * How far the trunk itself reaches across the travel axis (default: the span). Carried on
   * over the parapets to the roof edge, it leaves no way around its ends along a parapet top.
   */
  reachMin?: number;
  reachMax?: number;
  floorY: number;
  /** +1 when the player arrives from the positive side of the travel axis, -1 from the negative side. */
  approachFrom: 1 | -1;
  /** Free height under the duct. */
  clearance?: number;
  ductHeight?: number;
}

/**
 * A ventilation trunk crossing the roof on two plant housings, leaving a low opening to slide
 * through. The leading lower edge of the opening carries the teal Wayline strip.
 */
export function slideBeam(kit: LevelKit, options: SlideBeamOptions): void {
  const clearance = options.clearance ?? 1.2;
  const ductHeight = options.ductHeight ?? 1.0;
  const low = Math.min(options.from, options.to);
  const high = Math.max(options.from, options.to);
  const { axis, spanMin, spanMax, openMin, openMax, floorY } = options;
  const underside = floorY + clearance;
  const top = underside + ductHeight;
  /** Adds a box given along-travel and across-travel extents, whatever the travel axis is. */
  const place = (mat: MaterialKey, a0: number, a1: number, c0: number, c1: number, minY: number, maxY: number, boxOptions: BoxOptions = {}): void => {
    if (axis === 'z') kit.box(mat, c0, minY, a0, c1, maxY, a1, boxOptions);
    else kit.box(mat, a0, minY, c0, a1, maxY, c1, boxOptions);
  };

  // The trunk itself: one solid from end to end. Its top is not a ledge: the way through is underneath.
  const reachMin = Math.min(options.reachMin ?? spanMin, spanMin);
  const reachMax = Math.max(options.reachMax ?? spanMax, spanMax);
  place('metal', low, high, reachMin, reachMax, underside, top, { collide: true, flags: UNCLIMBABLE });

  // Plant housings carry the trunk either side of the opening; louvres on both long faces. Their
  // faces are flush with the trunk's: set back under it they left a lip that a slide into a housing
  // ended under, crouched and unable to stand up. A sole flange along the joint keeps the two apart
  // for the eye; it stands a little less proud than the ribs, so no two faces share a plane.
  const soleFlange = 0.03;
  const housing = (c0: number, c1: number): void => {
    if (c1 - c0 < 0.2) return;
    place('metalDark', low, high, c0, c1, floorY, underside, { collide: true, flags: FURNITURE, tint: CHARCOAL_PAINT });
    place('metalDark', low - soleFlange, high + soleFlange, c0, c1, underside - 0.05, underside + 0.05, { shadow: false });
    const louvre = 0.03;
    for (const face of [low, high]) {
      const outward = face === low ? -louvre : louvre;
      place('grate', Math.min(face, face + outward), Math.max(face, face + outward), c0 + 0.25, c1 - 0.25, floorY + 0.2, underside - 0.2, { shadow: false });
    }
  };
  housing(spanMin, openMin);
  housing(openMax, spanMax);

  // Flange ribs frame the opening and repeat along the trunk.
  const rib = 0.04;
  const ribAt = [openMin, openMax, ...spaced(spanMin, openMin, 2.6), ...spaced(openMax, spanMax, 2.6)];
  for (const at of ribAt) {
    place('metalDark', low - rib, high + rib, at - 0.05, at + 0.05, underside - rib, top + rib, { shadow: false });
  }

  // Wayline: the mouth of the opening. A strip on the edge the player aims under, a lip on the
  // underside behind it, and a slimmer lip at the far edge for the way back. Between the two the
  // underside is the trunk's own sheet, with stiffeners along the way through: a slide passes
  // under a duct, not under a ceiling of teal.
  const strip = 0.16;
  const proud = 0.03;
  const soffit = 0.02;
  const mouthLip = 0.3;
  const farLip = 0.12;
  const inward = options.approachFrom > 0 ? -1 : 1;
  const front = options.approachFrom > 0 ? high : low;
  const back = options.approachFrom > 0 ? low : high;
  const frontOut = front - inward * proud;
  const mouthEnd = front + inward * mouthLip;
  const farEnd = back - inward * farLip;
  place('accent', Math.min(front, frontOut), Math.max(front, frontOut), openMin + 0.05, openMax - 0.05, underside, underside + strip, { shadow: false });
  place('accent', Math.min(frontOut, mouthEnd), Math.max(frontOut, mouthEnd), openMin + 0.05, openMax - 0.05, underside - soffit, underside, { shadow: false });
  place('accent', Math.min(back, farEnd), Math.max(back, farEnd), openMin + 0.05, openMax - 0.05, underside - soffit, underside, { shadow: false });
  for (const at of spaced(openMin, openMax, 1.3)) {
    place('metalDark', Math.min(mouthEnd, farEnd), Math.max(mouthEnd, farEnd), at - 0.03, at + 0.03, underside - soffit, underside, { shadow: false });
  }
}

/** Bounding box of a list of parts (rotation is ignored: rotated parts are thin trim). */
export function boundsOfParts(parts: readonly Part[]): AABB {
  const bounds: AABB = { minX: Infinity, minY: Infinity, minZ: Infinity, maxX: -Infinity, maxY: -Infinity, maxZ: -Infinity };
  for (const part of parts) {
    // A tipped-over cylinder reaches as far as its length in every direction, at most.
    const reach = part.shape === 'cylinder' || part.rotX || part.rotY || part.rotZ ? Math.max(part.sx, part.sy, part.sz) / 2 : 0;
    bounds.minX = Math.min(bounds.minX, part.x - Math.max(part.sx / 2, reach));
    bounds.maxX = Math.max(bounds.maxX, part.x + Math.max(part.sx / 2, reach));
    bounds.minY = Math.min(bounds.minY, part.y - Math.max(part.sy / 2, reach));
    bounds.maxY = Math.max(bounds.maxY, part.y + Math.max(part.sy / 2, reach));
    bounds.minZ = Math.min(bounds.minZ, part.z - Math.max(part.sz / 2, reach));
    bounds.maxZ = Math.max(bounds.maxZ, part.z + Math.max(part.sz / 2, reach));
  }
  return bounds;
}
