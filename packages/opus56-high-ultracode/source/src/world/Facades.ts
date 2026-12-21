import type * as THREE from 'three';
import type { Face, GeometryBatcher } from './GeometryBatcher.ts';
import { Random } from './city/Random.ts';
import { FLOOR_HEIGHT, PANE_WIDTH } from './SurfaceTextures.ts';

export type FacadeStyle = 'strips' | 'grid' | 'curtain' | 'panel';

export interface BuildingSpec {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Height of the finished roof surface. */
  top: number;
  bottom: number;
  style: FacadeStyle;
  seed: number;
  /** 'near' models slabs, piers and mullions; 'far' keeps only the main relief. */
  detail: 'near' | 'far';
  /** Paints parts of one storey near the top in an accent colour. */
  accent?: THREE.ColorRepresentation;
  /** Colour of the walls and slabs; white if omitted. */
  wallColor?: THREE.ColorRepresentation;
}

const ROOF_THICKNESS = 0.35;
/** Shortest ground floor; the rest of the height is whole storeys. */
const MIN_BASE = 4;
const HIDDEN_CAPS: readonly Face[] = ['py', 'ny'];

interface Body extends BuildingSpec {
  batcher: GeometryBatcher;
  random: Random;
  width: number;
  depth: number;
  centerX: number;
  centerZ: number;
  /** Underside of the lowest regular storey. */
  floorsBottom: number;
  floors: number;
  /** Underside of the solid band below the roof. */
  bandBottom: number;
}

/** Only the painted parts take the wall colour; glass and louvres keep theirs. */
function wallTint(body: Body, material: string): THREE.ColorRepresentation | undefined {
  return material === 'white' || material === 'panel' ? body.wallColor : undefined;
}

/** Rectangular ring or block, `inset` metres inside the footprint on all sides. */
function layer(
  body: Body, material: 'white' | 'window' | 'glass' | 'grille' | 'panel' | 'concrete',
  bottom: number, top: number, inset: number,
  options: { tint?: THREE.ColorRepresentation; caps?: boolean } = {},
): void {
  body.batcher.box(
    material, body.centerX, (bottom + top) / 2, body.centerZ,
    body.width - inset * 2, top - bottom, body.depth - inset * 2,
    { tint: options.tint ?? wallTint(body, material), skip: options.caps ? undefined : HIDDEN_CAPS },
  );
}

/**
 * Vertical bars on all four sides. `positions` returns bar centres along a side
 * of the given length, measured from its left end.
 */
function verticals(
  body: Body, material: 'white' | 'panel', bottom: number, top: number,
  positions: (length: number) => number[],
  shape: { width: number | ((length: number) => number); inset: number; depth: number; tint?: THREE.ColorRepresentation },
): void {
  const { batcher, width, depth, centerX, centerZ, minX, maxX, minZ, maxZ } = body;
  const y = (bottom + top) / 2;
  const height = top - bottom;
  const offset = shape.inset + shape.depth / 2;
  const tint = shape.tint ?? body.wallColor;
  const barWidth = (length: number) => (typeof shape.width === 'number' ? shape.width : shape.width(length));
  for (const along of positions(width)) {
    const x = centerX - width / 2 + along;
    batcher.box(material, x, y, maxZ - offset, barWidth(width), height, shape.depth, { tint, skip: ['py', 'ny', 'nz'] });
    batcher.box(material, x, y, minZ + offset, barWidth(width), height, shape.depth, { tint, skip: ['py', 'ny', 'pz'] });
  }
  for (const along of positions(depth)) {
    const z = centerZ - depth / 2 + along;
    batcher.box(material, maxX - offset, y, z, shape.depth, height, barWidth(depth), { tint, skip: ['py', 'ny', 'nx'] });
    batcher.box(material, minX + offset, y, z, shape.depth, height, barWidth(depth), { tint, skip: ['py', 'ny', 'px'] });
  }
}

/** Bar centres every `pitch` metres, aligned with the window panes from the left. */
function everyPitch(pitch: number, inset: number, margin: number): (length: number) => number[] {
  return (length) => {
    const centres: number[] = [];
    for (let along = inset + pitch; along < length - margin; along += pitch) centres.push(along);
    return centres;
  };
}

/** Solid corners, so window bands never meet in a paper-thin edge. */
function corners(body: Body, bottom: number, top: number, size: number, inset: number): void {
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      body.batcher.box(
        'white',
        body.centerX + sx * (body.width / 2 - inset - size / 2), (bottom + top) / 2,
        body.centerZ + sz * (body.depth / 2 - inset - size / 2),
        size, top - bottom, size, { tint: body.wallColor, skip: HIDDEN_CAPS },
      );
    }
  }
}

/** A storey of louvres or an accent-coloured storey, seated inside the slabs. */
function specialStoreys(body: Body, recess: number): void {
  const { random, floors, floorsBottom } = body;
  if (body.accent !== undefined && floors > 3) {
    // Painted walls fill whole storeys between the white slabs.
    const lowest = Math.max(1, floors - random.int(3, 4));
    for (const storey of [floors - 1, lowest]) {
      const y = floorsBottom + storey * FLOOR_HEIGHT;
      layer(body, 'white', y, y + FLOOR_HEIGHT, recess * 0.8, { tint: body.accent });
    }
  }
  if (floors > 8 && random.chance(0.55)) {
    const storey = random.int(3, floors - 4);
    const y = floorsBottom + storey * FLOOR_HEIGHT;
    layer(body, 'grille', y, y + FLOOR_HEIGHT, recess * 0.6);
  }
}

/** White floor slabs proud of dark window bands. */
function stripBuilding(body: Body): void {
  const { random, floors, floorsBottom, bandBottom } = body;
  const near = body.detail === 'near';
  const recess = near ? random.pick([0.4, 0.5, 0.6]) : 0.75;
  const slab = random.pick([1.25, 1.45, 1.7]);
  layer(body, 'window', floorsBottom, bandBottom, recess);
  for (let storey = 0; storey < floors; storey++) {
    const y = floorsBottom + storey * FLOOR_HEIGHT;
    layer(body, 'white', y, y + slab, 0, { caps: true });
    // Thin sill line under the glass, a second scale of relief.
    if (near) layer(body, 'white', y + slab, y + slab + 0.14, recess * 0.55, { tint: 0xb9c5d0, caps: true });
  }
  corners(body, floorsBottom, bandBottom, random.pick([0.9, 1.6, 2.4]), 0.06);
  if (near) {
    const pitch = PANE_WIDTH * random.pick([2, 3, 4]);
    verticals(body, 'white', floorsBottom, bandBottom, everyPitch(pitch, recess, 1.6), { width: 0.34, inset: 0.16, depth: recess });
  }
  specialStoreys(body, recess * 0.5);
}

/** White wall with a regular grid of deep, punched windows. */
function gridBuilding(body: Body): void {
  const { random, floors, floorsBottom, bandBottom } = body;
  const recess = body.detail === 'near' ? 0.45 : 0.7;
  const sill = random.pick([1.3, 1.6]);
  const pitch = PANE_WIDTH * 2;
  layer(body, 'window', floorsBottom, bandBottom, recess);
  for (let storey = 0; storey < floors; storey++) {
    const y = floorsBottom + storey * FLOOR_HEIGHT;
    layer(body, 'white', y, y + sill, 0.05, { caps: true });
  }
  corners(body, floorsBottom, bandBottom, 1.7, 0);
  verticals(body, 'white', floorsBottom, bandBottom, everyPitch(pitch, recess, 1.8), {
    width: random.pick([0.8, 1.15]), inset: 0, depth: recess + 0.1,
  });
  specialStoreys(body, recess * 0.8);
}

/** Blue glass with slim white ribs and a white band every few storeys. */
function curtainBuilding(body: Body): void {
  const { random, floors, floorsBottom, bandBottom } = body;
  const near = body.detail === 'near';
  const recess = near ? 0.28 : 0.45;
  layer(body, 'glass', floorsBottom, bandBottom, recess);
  const interval = random.pick([4, 5, 6]);
  for (let storey = floors - interval; storey > 0; storey -= interval) {
    const y = floorsBottom + storey * FLOOR_HEIGHT;
    layer(body, 'white', y - 0.3, y + 0.35, 0, { caps: true });
  }
  corners(body, floorsBottom, bandBottom, 0.5, 0.05);
  const pitch = PANE_WIDTH * (near ? random.pick([1, 2]) : 2);
  verticals(body, 'white', floorsBottom, bandBottom, everyPitch(pitch, recess, 0.7), {
    width: near ? 0.13 : 0.2, inset: 0.05, depth: recess, tint: 0xe6edf2,
  });
}

/** Mostly blank cladding, opened by a few full-height window slots. */
function panelBuilding(body: Body): void {
  const { random, floors, floorsBottom, bandBottom } = body;
  const recess = body.detail === 'near' ? 0.5 : 0.8;
  layer(body, 'window', floorsBottom, bandBottom, recess);
  const slot = PANE_WIDTH * random.pick([1, 2]);
  const bay = random.range(7, 12);
  const bays = (length: number) => Math.max(1, Math.round(length / bay));
  const wall = (length: number) => (length - slot * (bays(length) - 1)) / bays(length);
  verticals(body, 'panel', floorsBottom, bandBottom,
    (length) => Array.from({ length: bays(length) }, (_, i) => wall(length) / 2 + i * (wall(length) + slot)),
    { width: wall, inset: 0, depth: recess + 0.1 });
  for (let storey = 0; storey < floors; storey++) {
    const y = floorsBottom + storey * FLOOR_HEIGHT;
    layer(body, 'white', y, y + 1.2, recess * 0.5, { caps: true });
  }
}

/**
 * Draws a building from `bottom` to `top`, including its flat roof exactly at
 * `top`. Everything stays inside the footprint.
 */
export function addBuilding(batcher: GeometryBatcher, spec: BuildingSpec): void {
  const random = new Random(spec.seed + 1);
  const height = spec.top - spec.bottom;
  const band = Math.min(height, spec.style === 'curtain' ? 1.5 : random.pick([1.9, 2.3, 2.8]));
  const floors = Math.max(0, Math.floor((height - band - MIN_BASE) / FLOOR_HEIGHT));
  const bandBottom = spec.top - band;
  const body: Body = {
    ...spec, batcher, random, floors, bandBottom,
    width: spec.maxX - spec.minX,
    depth: spec.maxZ - spec.minZ,
    centerX: (spec.minX + spec.maxX) / 2,
    centerZ: (spec.minZ + spec.maxZ) / 2,
    floorsBottom: bandBottom - floors * FLOOR_HEIGHT,
  };

  batcher.box('roof', body.centerX, spec.top - ROOF_THICKNESS / 2, body.centerZ, body.width, ROOF_THICKNESS, body.depth, { skip: ['ny'] });
  // A recessed joint under the roof slab draws a crisp line around every top.
  const joint = 0.14;
  layer(body, 'white', spec.top - ROOF_THICKNESS - joint, spec.top - ROOF_THICKNESS, 0.12, { tint: 0x6f8296 });
  layer(body, spec.style === 'panel' ? 'panel' : 'white', bandBottom, spec.top - ROOF_THICKNESS - joint, 0, { caps: true });

  if (body.floorsBottom - spec.bottom > 0.05) {
    // Ground floor: a set-back shop front under a deep white lintel.
    const lintel = Math.min(1.4, (body.floorsBottom - spec.bottom) / 2);
    layer(body, 'white', body.floorsBottom - lintel, body.floorsBottom, 0, { caps: true });
    layer(body, 'window', spec.bottom, body.floorsBottom - lintel, 0.55);
    corners(body, spec.bottom, body.floorsBottom - lintel, 1.4, 0.1);
    verticals(body, 'white', spec.bottom, body.floorsBottom - lintel, everyPitch(PANE_WIDTH * 3, 0.55, 2.2), { width: 0.5, inset: 0.1, depth: 0.5 });
  }
  if (floors === 0) return;

  switch (spec.style) {
    case 'strips': stripBuilding(body); break;
    case 'grid': gridBuilding(body); break;
    case 'curtain': curtainBuilding(body); break;
    case 'panel': panelBuilding(body); break;
  }
}
