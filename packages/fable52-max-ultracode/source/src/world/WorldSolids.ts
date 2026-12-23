/**
 * How every kind of solid is drawn. The rule above all others: what is drawn fills the solid's
 * box and never leaves it by more than a couple of centimetres of surface detail, because the box
 * is what the player collides with. The only things allowed outside are the extras the course
 * contract names: a mast's cross-arms and lamp, out of reach above the player.
 */
import type * as THREE from 'three';
import type { AABB } from '../core/math';
import { LOOK, PALETTE } from '../core/Palette';
import type { Solid, SolidKind, SolidStyle, Tone } from './LevelTypes';
import type { FacadePattern, Materials } from './Materials';
import type { ShadowRole, WorldBatches } from './WorldBatches';
import { FACE, faceFrame, TUBE_AXES, type BoxSide } from './WorldGeometry';
import { drawBoxMark, drawPipeMark, endFaces } from './WorldMarks';
import type { WorldSite } from './WorldSite';
import { writeCapNumerals, type WorldStops } from './WorldStops';

/** Everything a drawing function needs. */
export interface WorldContext {
  materials: Materials;
  out: WorldBatches;
  site: WorldSite;
  stops: WorldStops;
}

const MODULE = LOOK.module;
const STOREY = LOOK.storey;
/** Thinner things than this do not cast a shadow (see the shadow rules of the material library). */
const MIN_CASTER = 0.12;
/** A plate thinner than this is paint, and casts nothing even where it stands free. */
const MIN_PLATE = 0.03;
/** Thickness of ink linework: rail bars, frames, cross-arms. */
const LINE = 0.06;
/** A railing has a post about this often. */
const POST_SPACING = 1.5 * MODULE;
/** A duct run has a flanged joint about this often; each flange is this long. */
const JOINT_SPACING = 2 * MODULE;
const FLANGE_LENGTH = 0.08;
/** How far the body of a duct or a unit sits inside its flanges or plinth. */
const INSET = 0.03;
const PLINTH_HEIGHT = 0.15;
/** Contact shadows reach this far from the foot of a prop; a thin leg only darkens a hand's width. */
const SHADOW_SPREAD = 0.45;
const SHADOW_SPREAD_THIN = 0.18;
/** A duct or pipe this close above a deck still darkens it. */
const HOVER_REACH = 0.6;
/** Cross-arms of a mast stay above this height over its foot, out of the player's reach. */
const ARMS_ABOVE = 2.8;

const FACADE_PATTERNS: ReadonlySet<string> = new Set<FacadePattern>(['comb', 'grid', 'sheet', 'blank']);
const ROUTE_MARKS: ReadonlySet<string> = new Set<SolidStyle>(['along', 'over', 'under', 'ring', 'plain']);

/** The route mark a signal solid carries when the data names none. */
const DEFAULT_MARK: Partial<Record<SolidKind, SolidStyle>> = { panel: 'along', block: 'over', duct: 'under', door: 'ring' };

/** The plain material of a tone. */
export function toneMaterial(m: Materials, tone: Tone): THREE.Material {
  switch (tone) {
    case 'alt':
      return m.boneLight;
    case 'dark':
      return m.ink;
    case 'metal':
      return m.plant;
    case 'signal':
      return m.signal;
    case 'white':
      return m.routeWhite;
    case 'glass':
      return m.glass;
    default:
      return m.bone;
  }
}

/** Whether something of this thickness casts a shadow. */
function roleOf(thickness: number): ShadowRole {
  return thickness >= MIN_CASTER ? 'cast' : 'receive';
}

/**
 * Whether a box casts a shadow. A volume does and linework, thin both ways, does not. A plate
 * (a board, a screen) does unless it lies flat against a neighbour (`hidden`, as FACE flags),
 * where all it could cast is a sliver along its own edge.
 */
export function shadowRole(box: AABB, hidden = 0): ShadowRole {
  const sizeX = box.maxX - box.minX;
  const sizeY = box.maxY - box.minY;
  const sizeZ = box.maxZ - box.minZ;
  const thinnest = Math.min(sizeX, sizeY, sizeZ);
  if (thinnest >= MIN_CASTER) return 'cast';
  const middle = sizeX + sizeY + sizeZ - thinnest - Math.max(sizeX, sizeY, sizeZ);
  if (thinnest < MIN_PLATE || middle < MIN_CASTER) return 'receive';
  const faces = thinnest === sizeY ? FACE.top | FACE.bottom : thinnest === sizeX ? FACE.east | FACE.west : FACE.south | FACE.north;
  return hidden & faces ? 'receive' : 'cast';
}

/** The facade pattern the data asks for, if it names one. */
function facadePattern(solid: Solid): FacadePattern | null {
  return solid.style !== undefined && FACADE_PATTERNS.has(solid.style) ? (solid.style as FacadePattern) : null;
}

/** The route mark of a signal solid: the one named, or the default of its kind. */
function routeMark(solid: Solid): SolidStyle {
  if (solid.style !== undefined && ROUTE_MARKS.has(solid.style)) return solid.style;
  return DEFAULT_MARK[solid.kind] ?? 'plain';
}

/** Draws one solid. Never throws on data: what it cannot make sense of becomes a plain box. */
export function drawSolid(solid: Solid, context: WorldContext): void {
  // A box without a volume, or with a corner that is not a number, cannot be drawn.
  const size = [solid.maxX - solid.minX, solid.maxY - solid.minY, solid.maxZ - solid.minZ];
  if (!size.every((extent) => extent > 0 && Number.isFinite(extent))) return;
  context.out.moveTo((solid.minX + solid.maxX) / 2, (solid.minZ + solid.maxZ) / 2);
  const signal = solid.tone === 'signal';
  const cityTone = solid.tone === 'base' || solid.tone === 'alt' || solid.tone === 'glass';

  switch (solid.kind) {
    case 'building':
    case 'parapet':
      if (signal) enamelBox(solid, context);
      else if (cityTone) architecture(solid, context);
      else plainBox(solid, context);
      return;
    case 'wall':
      if (signal) enamelBox(solid, context);
      else if (cityTone) architecture(solid, context);
      else plainBox(solid, context);
      ground(solid, solid, context);
      return;
    case 'deck':
    case 'step':
      if (signal) enamelBox(solid, context);
      else plainBox(solid, context, solid.tone === 'base' ? context.materials.deck : undefined);
      return;
    case 'duct':
      if (signal) enamelBox(solid, context);
      else duct(solid, context);
      ground(solid, solid, context, HOVER_REACH);
      return;
    case 'unit':
      if (signal) enamelBox(solid, context);
      else unit(solid, context);
      ground(solid, solid, context);
      return;
    case 'rail':
      rail(solid, context);
      return;
    case 'pipe':
      pipe(solid, context);
      ground(solid, solid, context, HOVER_REACH);
      return;
    case 'door':
      if (signal) enamelBox(solid, context);
      else door(solid, context);
      return;
    case 'glass':
      if (signal) enamelBox(solid, context);
      else glassScreen(solid, context);
      ground(solid, solid, context);
      return;
    case 'totem':
      totem(solid, context);
      ground(solid, solid, context);
      return;
    case 'mast':
      drawMast(solid, toneMaterial(context.materials, solid.tone), solid, context);
      return;
    default:
      // block, panel, support, and any kind this renderer has not heard of.
      if (signal) enamelBox(solid, context);
      else plainBox(solid, context);
      ground(solid, solid, context);
  }
}

/** True if the top of a box is wide enough both ways to be walked on: one planning module. */
function hasWalkableTop(box: AABB): boolean {
  return box.maxX - box.minX >= MODULE - 0.01 && box.maxZ - box.minZ >= MODULE - 0.01;
}

/**
 * The faces of a solid box that can be seen: not those hidden against a neighbour (`hidden`, as
 * FACE flags), and not the underside of a building, whose foot is lost in the haze far below.
 */
function seenFaces(solid: Solid, hidden: number): number {
  return FACE.all & ~hidden & ~(solid.kind === 'building' ? FACE.bottom : 0);
}

/** A closed box in one material, without the faces nobody can see. */
function plainBox(solid: Solid, context: WorldContext, material: THREE.Material = toneMaterial(context.materials, solid.tone)): void {
  const { materials, out, site } = context;
  const hidden = site.hiddenFaces(solid, solid);
  const role = shadowRole(solid, hidden);
  let faces = seenFaces(solid, hidden);
  // The base tone is bone on walls and roof deck on a top that can be walked on.
  if (material === materials.bone && faces & FACE.top && hasWalkableTop(solid)) {
    out.writer(materials.deck, role).box(solid, FACE.top);
    faces &= ~FACE.top;
  }
  out.writer(material, role).box(solid, faces);
}

/** A box of clean signal enamel carrying the Route White mark its style calls for. */
function enamelBox(solid: Solid, context: WorldContext): void {
  const { materials, out, site } = context;
  const hidden = site.hiddenFaces(solid, solid);
  out.writer(materials.signal, shadowRole(solid, hidden)).box(solid, seenFaces(solid, hidden));
  const mark = routeMark(solid);
  if (mark !== 'plain') drawBoxMark(out.writer(materials.routeWhitePaint, 'receive'), out.writer(materials.routeWhite, 'receive'), solid, mark, hidden);
}

/**
 * The soft dark decal on the deck round the foot of a prop. `reach` is how far above the deck
 * its underside may be: 0 for things that stand, more for ducts and pipes on short legs.
 */
export function ground(box: AABB, self: Solid | null, context: WorldContext, reach = 0): void {
  const support = context.site.supportBelow(box, self, reach);
  if (!support) return;
  const thin = Math.min(box.maxX - box.minX, box.maxZ - box.minZ) < 0.3;
  context.out.contactShadow(box, support.y, thin ? SHADOW_SPREAD_THIN : SHADOW_SPREAD, support);
}

/** Buildings, walls and parapets in the city's own tones: boxes of the facade material. */
function architecture(solid: Solid, context: WorldContext): void {
  const { out, site } = context;
  const height = solid.maxY - solid.minY;
  const glazed = solid.tone === 'glass';
  const named = facadePattern(solid);
  if (solid.kind === 'building') {
    out.facade(solid, {
      pattern: glazed ? 'sheet' : (named ?? 'comb'),
      // The lighter tone is the crown band drawn over the whole shaft.
      crown: solid.tone === 'alt' && !named ? height : STOREY,
      // Parapets on the rim continue the crown; the coping line is theirs then.
      coping: site.hasParapetOnRim(solid) ? 'none' : 'full',
      roof: 'deck',
    });
    return;
  }
  if (solid.kind === 'parapet') {
    // A parapet continues the crown of the building below it, so it is Bone Light all over.
    out.facade(solid, {
      pattern: glazed ? 'sheet' : 'blank',
      crown: glazed ? 0 : height,
      coping: 'line',
      roof: 'cap',
      baseBand: site.deckSides(solid),
    });
    return;
  }
  const pattern = glazed ? 'sheet' : (named ?? 'blank');
  // A structure with windows and at least two storeys gets the crown and coping of a building.
  const storeyed = pattern !== 'blank' && height >= 2 * STOREY - 0.01;
  const walkable = hasWalkableTop(solid);
  const hidden = site.hiddenFaces(solid, solid);
  out.facade(solid, {
    pattern,
    crown: solid.tone === 'alt' && pattern === 'blank' ? height : storeyed ? STOREY : 0,
    coping: storeyed ? 'full' : 'line',
    roof: hidden & FACE.top ? 'none' : walkable ? 'deck' : 'cap',
    baseBand: site.deckSides(solid),
    bottom: !(hidden & FACE.bottom),
  });
}

/** The box's longest axis, and its extent along it. */
function longestAxis(box: AABB): 'x' | 'y' | 'z' {
  const sizeX = box.maxX - box.minX;
  const sizeY = box.maxY - box.minY;
  const sizeZ = box.maxZ - box.minZ;
  if (sizeY > sizeX && sizeY > sizeZ) return 'y';
  return sizeX >= sizeZ ? 'x' : 'z';
}

/** A copy of `box` with its extent along one axis replaced. */
function withSpan(box: AABB, axis: 'x' | 'y' | 'z', min: number, max: number): AABB {
  if (axis === 'x') return { ...box, minX: min, maxX: max };
  if (axis === 'y') return { ...box, minY: min, maxY: max };
  return { ...box, minZ: min, maxZ: max };
}

/** A copy of `box` drawn in by `inset` on the two axes other than `axis`. */
function insetAcross(box: AABB, axis: 'x' | 'y' | 'z', inset: number): AABB {
  return {
    minX: box.minX + (axis === 'x' ? 0 : inset),
    minY: box.minY + (axis === 'y' ? 0 : inset),
    minZ: box.minZ + (axis === 'z' ? 0 : inset),
    maxX: box.maxX - (axis === 'x' ? 0 : inset),
    maxY: box.maxY - (axis === 'y' ? 0 : inset),
    maxZ: box.maxZ - (axis === 'z' ? 0 : inset),
  };
}

/** A ventilation duct: a run along its longest axis, with a flange at both ends and at every joint between. */
function duct(solid: Solid, context: WorldContext): void {
  const { out, site } = context;
  const hidden = site.hiddenFaces(solid, solid);
  const writer = out.writer(toneMaterial(context.materials, solid.tone), shadowRole(solid, hidden));
  const axis = longestAxis(solid);
  const [nearEnd, farEnd] = endFaces(axis);
  const start = axis === 'x' ? solid.minX : axis === 'y' ? solid.minY : solid.minZ;
  const length = (axis === 'x' ? solid.maxX : axis === 'y' ? solid.maxY : solid.maxZ) - start;
  const across = Math.min(
    axis === 'x' ? Infinity : solid.maxX - solid.minX,
    axis === 'y' ? Infinity : solid.maxY - solid.minY,
    axis === 'z' ? Infinity : solid.maxZ - solid.minZ,
  );
  const inset = Math.min(INSET, across * 0.1);
  if (length < 4 * FLANGE_LENGTH) {
    writer.box(solid, FACE.all & ~hidden);
    return;
  }
  // The body runs between the two end flanges, which hide its own ends.
  const body = withSpan(insetAcross(solid, axis, inset), axis, start + FLANGE_LENGTH, start + length - FLANGE_LENGTH);
  writer.box(body, FACE.all & ~hidden & ~FACE[nearEnd] & ~FACE[farEnd]);
  const joints = Math.max(1, Math.round(length / JOINT_SPACING));
  for (let i = 0; i <= joints; i++) {
    const from = start + Math.min(length - FLANGE_LENGTH, Math.max(0, (length * i) / joints - FLANGE_LENGTH / 2));
    let faces = FACE.all;
    if (i === 0 && hidden & FACE[nearEnd]) faces &= ~FACE[nearEnd];
    if (i === joints && hidden & FACE[farEnd]) faces &= ~FACE[farEnd];
    writer.box(withSpan(solid, axis, from, from + FLANGE_LENGTH), faces);
  }
}

/** An air-handling unit: a louvred body on a low plinth, with fan wells in its top. */
function unit(solid: Solid, context: WorldContext): void {
  const { materials: m, out, site } = context;
  const hidden = site.hiddenFaces(solid, solid);
  const sizeX = solid.maxX - solid.minX;
  const sizeY = solid.maxY - solid.minY;
  const sizeZ = solid.maxZ - solid.minZ;
  const plinthHeight = sizeY >= 0.6 ? PLINTH_HEIGHT : 0;
  const inset = plinthHeight > 0 ? Math.min(INSET, Math.min(sizeX, sizeZ) * 0.1) : 0;
  const role = shadowRole(solid, hidden);
  if (plinthHeight > 0) {
    const plinth = withSpan(solid, 'y', solid.minY, solid.minY + plinthHeight);
    // A lighter unit stands on a plinth of the wall colour, every other one on Bone Light.
    out.writer(solid.tone === 'alt' ? m.bone : m.boneLight, role).box(plinth, FACE.all & ~(hidden & FACE.bottom));
  }
  const body = withSpan(insetAcross(solid, 'y', inset), 'y', solid.minY + plinthHeight, solid.maxY);
  const bodyMaterial = solid.tone === 'metal' ? m.plantLouvre : toneMaterial(m, solid.tone);
  // The underside rests on the plinth, or without one on whatever the unit stands on.
  const underside = plinthHeight > 0 ? FACE.bottom : hidden & FACE.bottom;
  out.writer(bodyMaterial, role).box(body, FACE.all & ~underside & ~(hidden & FACE.top));

  // Fan wells: one per square of the top, in a row along its longer side.
  const short = Math.min(sizeX, sizeZ) - 2 * inset;
  const long = Math.max(sizeX, sizeZ) - 2 * inset;
  if (short < 0.6 || hidden & FACE.top) return;
  const count = Math.max(1, Math.floor(long / short + 0.25));
  const cell = long / count;
  const radius = Math.min(short, cell) * 0.36;
  const top = faceFrame(body, 'top');
  const alongX = sizeX >= sizeZ;
  const well = out.writer(m.recess, 'receive');
  const rim = out.writer(m.paint(PALETTE.ink), 'receive');
  for (let i = 0; i < count; i++) {
    const offset = -long / 2 + cell * (i + 0.5);
    const a = alongX ? offset : 0;
    const b = alongX ? 0 : offset;
    well.ring(top, a, b, 0, radius);
    rim.ring(top, a, b, radius, radius + LINE, 0.002);
    rim.ring(top, a, b, 0, radius * 0.22, 0.002);
  }
}

/**
 * An open railing inside the box: posts, a top bar whose upper face is the top of the box, and a
 * mid bar. Too thin to cast a shadow. In the glass tone the mid bar gives way to a glazed infill.
 */
function rail(solid: Solid, context: WorldContext): void {
  const { materials: m, out } = context;
  const sizeX = solid.maxX - solid.minX;
  const sizeY = solid.maxY - solid.minY;
  const sizeZ = solid.maxZ - solid.minZ;
  const axis = sizeX >= sizeZ ? 'x' : 'z';
  const cross = axis === 'x' ? 'z' : 'x';
  const length = axis === 'x' ? sizeX : sizeZ;
  const start = axis === 'x' ? solid.minX : solid.minZ;
  const thickness = axis === 'x' ? sizeZ : sizeX;
  const bar = Math.min(LINE, thickness, sizeY / 2, length);
  const middle = (axis === 'x' ? solid.minZ + solid.maxZ : solid.minX + solid.maxX) / 2;
  const glazed = solid.tone === 'glass';
  const writer = out.writer(glazed ? m.ink : toneMaterial(m, solid.tone), roleOf(bar));
  // Everything is one bar thick and centred in the thickness of the box.
  const slim = withSpan(solid, cross, middle - bar / 2, middle + bar / 2);

  const topBar = withSpan(slim, 'y', solid.maxY - bar, solid.maxY);
  writer.box(topBar);
  const hasMidBar = !glazed && sizeY >= 0.5;
  const midY = solid.minY + sizeY * 0.5;
  if (hasMidBar) writer.box(withSpan(slim, 'y', midY - bar / 2, midY + bar / 2));

  // Posts stand between the bars, so no two faces of the railing lie in the same plane twice.
  const posts = Math.max(1, Math.round(length / POST_SPACING));
  const uprightFaces = FACE.all & ~FACE.top & ~FACE.bottom;
  for (let i = 0; i <= posts; i++) {
    const from = start + ((length - bar) * i) / posts;
    const post = withSpan(slim, axis, from, from + bar);
    if (hasMidBar) {
      writer.box(withSpan(post, 'y', solid.minY, midY - bar / 2), uprightFaces | FACE.bottom);
      writer.box(withSpan(post, 'y', midY + bar / 2, solid.maxY - bar), uprightFaces);
    } else {
      writer.box(withSpan(post, 'y', solid.minY, solid.maxY - bar), uprightFaces | FACE.bottom);
    }
  }
  if (glazed && sizeY > 4 * bar && length > 4 * bar) {
    const pane = Math.min(0.02, bar);
    const infill = withSpan(withSpan(solid, cross, middle - pane / 2, middle + pane / 2), 'y', solid.minY + bar, solid.maxY - 2 * bar);
    out.writer(m.glass, 'receive').box(withSpan(infill, axis, start + bar, start + length - bar));
  }
}

/** A pipe: a tube along the box's longest axis that touches all four sides of its cross-section. */
function pipe(solid: Solid, context: WorldContext): void {
  const { materials: m, out, site } = context;
  const axis = longestAxis(solid);
  const axes = TUBE_AXES[axis];
  const cx = (solid.minX + solid.maxX) / 2;
  const cy = (solid.minY + solid.maxY) / 2;
  const cz = (solid.minZ + solid.maxZ) / 2;
  const half = { x: (solid.maxX - solid.minX) / 2, y: (solid.maxY - solid.minY) / 2, z: (solid.maxZ - solid.minZ) / 2 };
  const length = half[axis] * 2;
  // Half-widths along the tube's two cross axes (see TUBE_AXES): e1 and e2.
  const r1 = axis === 'y' ? half.z : half.y;
  const r2 = axis === 'x' ? half.z : half.x;
  const hidden = site.hiddenFaces(solid, solid);
  const [nearEnd, farEnd] = endFaces(axis);
  const nearHidden = (hidden & FACE[nearEnd]) !== 0;
  const farHidden = (hidden & FACE[farEnd]) !== 0;

  const writer = out.writer(toneMaterial(m, solid.tone), roleOf(2 * Math.min(r1, r2)));
  writer.tube(axes, cx, cy, cz, -length / 2, length / 2, r1, r2);
  if (!nearHidden) writer.tubeCap(axes, cx, cy, cz, -length / 2, r1, r2, -1);
  if (!farHidden) writer.tubeCap(axes, cx, cy, cz, length / 2, r1, r2, 1);
  if (solid.tone !== 'signal') return;
  const mark = routeMark(solid);
  if (mark === 'plain') return;
  drawPipeMark(out.writer(m.routeWhitePaint, 'receive'), axes, cx, cy, cz, length, r1, r2, mark, axis === 'y', [nearHidden, farHidden]);
}

/** A door: a leaf set back a little inside a frame, with a pull on both faces. */
function door(solid: Solid, context: WorldContext): void {
  const { materials: m, out, site } = context;
  const hidden = site.hiddenFaces(solid, solid);
  const sizeX = solid.maxX - solid.minX;
  const sizeY = solid.maxY - solid.minY;
  const sizeZ = solid.maxZ - solid.minZ;
  // The leaf faces along the thinner horizontal axis and is `width` wide along the other.
  const across: 'x' | 'z' = sizeX <= sizeZ ? 'x' : 'z';
  const along: 'x' | 'z' = across === 'x' ? 'z' : 'x';
  const width = along === 'x' ? sizeX : sizeZ;
  const depth = across === 'x' ? sizeX : sizeZ;
  const start = along === 'x' ? solid.minX : solid.minZ;
  const front = across === 'x' ? solid.minX : solid.minZ;
  const frameWidth = Math.min(LINE + 0.02, width * 0.12, sizeY * 0.12);
  const setBack = Math.min(0.02, depth * 0.25);
  // The frame has to show against its leaf and against the wall it is set in: ink round a leaf
  // of any tone but ink itself, which gets the slate of a shadow gap (a light frame is lost on a
  // bone wall). The pull is of the frame's colour, or light on an ink leaf, where slate is lost.
  const dark = solid.tone === 'dark';
  const role = shadowRole(solid, hidden);
  const frame = out.writer(solid.tone === 'white' ? m.routeWhite : dark ? m.matte(PALETTE.recess) : m.ink, role);
  const pulls = dark ? out.writer(m.boneLight, 'receive') : frame;
  const leaf = out.writer(toneMaterial(m, solid.tone), role);
  const visible = FACE.all & ~hidden;

  frame.box(withSpan(solid, along, start, start + frameWidth), visible);
  frame.box(withSpan(solid, along, start + width - frameWidth, start + width), visible);
  const between = withSpan(solid, along, start + frameWidth, start + width - frameWidth);
  const [nearSide, farSide] = endFaces(along);
  const inner = visible & ~FACE[nearSide] & ~FACE[farSide];
  const head = withSpan(between, 'y', solid.maxY - frameWidth, solid.maxY);
  frame.box(head, inner & ~FACE.bottom);
  // The strip of the head's underside in front of the leaf sees only the bright haze below, which
  // would make it paler than the frame it belongs to: it is drawn as the shadow it stands for.
  out.writer(m.ink, role).box(head, FACE.bottom);
  const leafBox = withSpan(withSpan(between, 'y', solid.minY, solid.maxY - frameWidth), across, front + setBack, front + depth - setBack);
  leaf.box(leafBox, inner & ~FACE.top);

  // The pull: a short upright bar at hand height near the edge that opens, on each face in view.
  if (sizeY < 1.6 || width < 0.6 || setBack < 0.005) return;
  const pullFrom = start + width - frameWidth - 0.16;
  const pull = withSpan(withSpan(solid, along, pullFrom, pullFrom + 0.04), 'y', solid.minY + 0.92, solid.minY + 1.16);
  const [frontSide, backSide] = endFaces(across);
  if (visible & FACE[frontSide]) pulls.box(withSpan(pull, across, front, front + setBack), FACE.all & ~FACE[backSide]);
  if (visible & FACE[backSide]) pulls.box(withSpan(pull, across, front + depth - setBack, front + depth), FACE.all & ~FACE[frontSide]);
}

/** A glazed screen: glass with a thin ink rail along its top edge. Thick glazing is a plain glass box. */
function glassScreen(solid: Solid, context: WorldContext): void {
  const { materials: m, out, site } = context;
  const thickness = Math.min(solid.maxX - solid.minX, solid.maxZ - solid.minZ);
  const height = solid.maxY - solid.minY;
  if (solid.tone !== 'glass' || thickness > 0.3 || height < 0.6) {
    plainBox(solid, context);
    return;
  }
  const hidden = site.hiddenFaces(solid, solid);
  const role = shadowRole(solid, hidden);
  const railHeight = LINE - 0.01;
  out.writer(m.glass, role).box(withSpan(solid, 'y', solid.minY, solid.maxY - railHeight), FACE.all & ~hidden & ~FACE.top);
  out.writer(m.ink, role).box(withSpan(solid, 'y', solid.maxY - railHeight, solid.maxY), FACE.all & ~hidden & ~FACE.bottom);
}

/**
 * A stop's marker pillar: the shaft, and a cap carrying the solid's text on all four sides. The
 * cap of a signal totem that belongs to a stop changes when the stop is reached; see WorldStops.
 */
function totem(solid: Solid, context: WorldContext): void {
  const { materials: m, out, site, stops } = context;
  const hidden = site.hiddenFaces(solid, solid);
  const width = Math.min(solid.maxX - solid.minX, solid.maxZ - solid.minZ);
  const height = solid.maxY - solid.minY;
  const capHeight = Math.min(2 * width, height * 0.25);
  const shaft = withSpan(solid, 'y', solid.minY, solid.maxY - capHeight);
  const cap = withSpan(solid, 'y', solid.maxY - capHeight, solid.maxY);
  const role = shadowRole(solid, hidden);
  out.writer(toneMaterial(m, solid.tone), role).box(shaft, FACE.all & ~hidden & ~FACE.top);
  const capFaces = FACE.all & ~FACE.bottom & ~(hidden & FACE.top);
  if (solid.tone === 'signal' && solid.stop !== undefined) {
    stops.addTotemCap(solid.stop, cap, capFaces, solid.text);
    return;
  }
  // Only the route's own totems wear its colours; any other gets a light cap lettered in ink.
  const routeLivery = solid.tone === 'signal';
  out.writer(routeLivery ? m.routeWhite : solid.tone === 'alt' ? m.bone : m.boneLight, role).box(cap, capFaces);
  if (!solid.text) return;
  const label = m.label(solid.text, { tone: routeLivery ? 'signal' : 'ink' });
  writeCapNumerals(out.lettering(label.material), cap, label);
}

/**
 * An antenna mast: a pole filling `box`, and above the player's reach three cross-arms and a
 * lamp that do not collide (the extras the course contract allows outside the box).
 */
function drawMast(box: AABB, material: THREE.Material, self: Solid | null, context: WorldContext): void {
  const { materials: m, out, site } = context;
  const hidden = site.hiddenFaces(box, self);
  const width = Math.min(box.maxX - box.minX, box.maxZ - box.minZ);
  const height = box.maxY - box.minY;
  out.writer(material, roleOf(width)).box(box, FACE.all & ~hidden);
  ground(box, self, context);

  const probe = out.probe;
  if (probe) probe.paused = true;
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  const arms = out.writer(material, 'receive');
  const arm = Math.min(LINE, width);
  // Arms shorten toward the top and alternate between the two horizontal directions.
  const levels: ReadonlyArray<readonly [at: number, reach: number]> = [[0.7, 0.75], [0.82, 0.55], [0.93, 0.35]];
  levels.forEach(([at, reach], index) => {
    const y = box.minY + height * at;
    if (y - box.minY < ARMS_ABOVE) return;
    const sides: readonly BoxSide[] = index % 2 === 0 ? ['east', 'west'] : ['south', 'north'];
    for (const side of sides) {
      const sign = side === 'east' || side === 'south' ? 1 : -1;
      if (side === 'east' || side === 'west') {
        const from = sign > 0 ? box.maxX : box.minX - reach;
        arms.box({ minX: from, maxX: from + reach, minY: y - arm / 2, maxY: y + arm / 2, minZ: cz - arm / 2, maxZ: cz + arm / 2 }, FACE.all & ~FACE[side === 'east' ? 'west' : 'east']);
      } else {
        const from = sign > 0 ? box.maxZ : box.minZ - reach;
        arms.box({ minX: cx - arm / 2, maxX: cx + arm / 2, minY: y - arm / 2, maxY: y + arm / 2, minZ: from, maxZ: from + reach }, FACE.all & ~FACE[side === 'south' ? 'north' : 'south']);
      }
    }
  });
  if (!(hidden & FACE.top)) {
    const lamp = Math.max(0.1, width * 0.7) / 2;
    out.writer(m.boneLight, 'receive').box({ minX: cx - lamp, maxX: cx + lamp, minY: box.maxY, maxY: box.maxY + 2 * lamp, minZ: cz - lamp, maxZ: cz + lamp }, FACE.all & ~FACE.bottom);
  }
  if (probe) probe.paused = false;
}
