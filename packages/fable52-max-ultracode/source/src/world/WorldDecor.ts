/**
 * How scenery is drawn: flat paint on decks and walls, lettering, and the few things with volume
 * that stand out of the player's reach (masts, tanks, cables, lamps, the Terminus disc).
 */
import type * as THREE from 'three';
import type { AABB } from '../core/math';
import { PALETTE } from '../core/Palette';
import type { Decor, FinishLine, Tone } from './LevelTypes';
import type { LabelTone, Materials } from './Materials';
import { deckFrame, FACE, faceFrame, TUBE_AXES, type BoxSide, type Frame, type MeshWriter } from './WorldGeometry';
import { DASH_WIDTH, layoutDashes, layoutRow } from './WorldMarks';
import type { WorldSite } from './WorldSite';
import { ground, shadowRole, toneMaterial, type WorldContext } from './WorldSolids';
import { writeLettering } from './WorldStops';

/** Threshold keys: this wide, at this pitch, with this much of the strip left free at either end. */
const KEY_WIDTH = 0.15;
const KEY_PITCH = 0.45;
const KEY_MARGIN = 0.15;
/** Rings in front of the Terminus lie within this distance of the finish position. */
const FINISH_RING_REACH = 12;
/** Width of the white line that runs down the Terminus from its disc. */
const TERMINUS_LINE = 0.9;
/** Paint thinner than this is flat: it gets no edges of its own. */
const MIN_EDGE = 0.015;
/** Anything smaller than this across is not drawn. */
const MIN_SIZE = 0.01;
/** Thickness of ink linework: skylight frames, the arms of a mast. */
const LINE = 0.06;
/** Thickness of a cable or stay. */
const CABLE = 0.03;

/** A surface that paint lies on: its frame on the surface itself, and how thick the paint is. */
interface PaintSurface {
  frame: Frame;
  thickness: number;
  onDeck: boolean;
}

/** The surface a thin paint box lies on: its thinnest axis is the normal. */
function paintSurface(box: AABB, yaw: number | undefined, site: WorldSite): PaintSurface | null {
  const sizeX = box.maxX - box.minX;
  const sizeY = box.maxY - box.minY;
  const sizeZ = box.maxZ - box.minZ;
  if (!(sizeX >= 0 && sizeY >= 0 && sizeZ >= 0)) return null;
  let side: BoxSide;
  let thickness: number;
  if (sizeY <= sizeX && sizeY <= sizeZ) {
    side = 'top';
    thickness = sizeY;
  } else {
    const alongX = sizeX <= sizeZ;
    thickness = alongX ? sizeX : sizeZ;
    const cx = (box.minX + box.maxX) / 2;
    const cy = (box.minY + box.maxY) / 2;
    const cz = (box.minZ + box.maxZ) / 2;
    const probe = 0.03;
    // Paint faces away from the solid it lies against; `yaw` decides where that does not.
    const behindPlus = alongX ? site.isInsideSolid(box.maxX + probe, cy, cz) : site.isInsideSolid(cx, cy, box.maxZ + probe);
    const behindMinus = alongX ? site.isInsideSolid(box.minX - probe, cy, cz) : site.isInsideSolid(cx, cy, box.minZ - probe);
    let positive = true;
    if (behindPlus !== behindMinus) positive = behindMinus;
    else if (yaw !== undefined && Number.isFinite(yaw)) positive = (alongX ? -Math.sin(yaw) : -Math.cos(yaw)) >= 0;
    side = alongX ? (positive ? 'east' : 'west') : positive ? 'south' : 'north';
  }
  // The frame of the surface is that of the box squeezed flat onto it.
  const flat: AABB = { ...box };
  if (side === 'top') flat.maxY = box.minY;
  else if (side === 'east') flat.maxX = box.minX;
  else if (side === 'west') flat.minX = box.maxX;
  else if (side === 'south') flat.maxZ = box.minZ;
  else flat.minZ = box.maxZ;
  const frame = faceFrame(flat, side);
  if (!(frame.width >= MIN_SIZE && frame.height >= MIN_SIZE)) return null;
  return { frame, thickness, onDeck: side === 'top' };
}

/** The paint material of a tone. Route paint has its own two; the rest is the city's quiet paint. */
function paintMaterial(m: Materials, tone: Tone, onDeck: boolean): THREE.Material {
  switch (tone) {
    case 'signal':
      return m.signalPaint;
    case 'white':
      return m.routeWhitePaint;
    case 'alt':
      return m.paint(PALETTE.boneLight);
    case 'dark':
      return m.paint(PALETTE.ink);
    case 'metal':
      return m.paint(PALETTE.plant);
    case 'glass':
      return m.paint(PALETTE.glassBody);
    default:
      return onDeck ? m.deckPaint : m.wallPaint;
  }
}

/**
 * The solid material for the edges of a thick band of route paint (see MeshWriter.plate). The
 * city's own paint is always flat.
 */
function edgeMaterial(m: Materials, tone: Tone): THREE.Material | null {
  if (tone === 'signal') return m.signal;
  return tone === 'white' ? m.routeWhite : null;
}

/** Draws one scenery item. Items it cannot make sense of are left out. */
export function drawDecor(item: Decor, context: WorldContext, finish: FinishLine): void {
  const { box } = item;
  const corners = [box.minX, box.minY, box.minZ, box.maxX, box.maxY, box.maxZ];
  if (!corners.every(Number.isFinite)) return;
  context.out.moveTo((box.minX + box.maxX) / 2, (box.minZ + box.maxZ) / 2);
  switch (item.kind) {
    case 'marking':
      marking(item, context, finish);
      return;
    case 'label':
      lettering(item, context);
      return;
    case 'mast':
      mast(item, context);
      return;
    case 'tank':
      tank(item, context);
      return;
    case 'line':
      cable(item, context);
      return;
    case 'light':
      lamp(item, context);
      return;
    case 'custom':
      if (item.style === 'terminus-disc') terminusDisc(item, context);
      return;
    default:
  }
}

function marking(item: Decor, context: WorldContext, finish: FinishLine): void {
  const { materials, out, site, stops } = context;
  const surface = paintSurface(item.box, item.yaw, site);
  if (!surface) return;
  const { frame, thickness } = surface;
  const halfWidth = frame.width / 2;
  const halfHeight = frame.height / 2;
  const writer = out.writer(paintMaterial(materials, item.tone, surface.onDeck), 'receive');

  switch (item.style) {
    case 'dashes':
      dashes(writer, frame, thickness);
      return;
    case 'keys':
      keys(writer, frame, thickness, item.yaw, surface.onDeck);
      return;
    case 'ring':
    case 'disc': {
      const radius = Math.min(halfWidth, halfHeight);
      const stroke = item.style === 'disc' ? radius : clampStroke(item.stroke, radius * 2, radius);
      if (item.style === 'ring' && item.tone === 'signal') {
        const ring = { frame, radius, stroke, lift: thickness };
        if (item.stop !== undefined) {
          stops.addStopRing(item.stop, ring);
          return;
        }
        const cx = (item.box.minX + item.box.maxX) / 2;
        const cz = (item.box.minZ + item.box.maxZ) / 2;
        if (Math.hypot(cx - finish.pos.x, cz - finish.pos.z) <= FINISH_RING_REACH) {
          stops.addFinishRing(ring);
          return;
        }
      }
      writer.ring(frame, 0, 0, Math.max(0, radius - stroke), radius, thickness);
      return;
    }
    case 'cross': {
      const reach = Math.min(halfWidth, halfHeight);
      const half = clampStroke(item.stroke, reach * 2, reach) / 2;
      writer.rect(frame, -reach, -half, reach, half, thickness);
      writer.rect(frame, -half, half, half, reach, thickness);
      writer.rect(frame, -half, -reach, half, -half, thickness);
      return;
    }
    default: {
      // 'band', and any style this renderer does not know: plain paint over the whole box.
      if (item.tone === 'glass') {
        skylight(frame, thickness, context);
        return;
      }
      const solid = thickness >= MIN_EDGE ? edgeMaterial(materials, item.tone) : null;
      if (solid) writer.plate(frame, -halfWidth, -halfHeight, halfWidth, halfHeight, thickness, out.writer(solid, 'receive'));
      else writer.rect(frame, -halfWidth, -halfHeight, halfWidth, halfHeight, thickness);
    }
  }
}

/** Line width of a ring or cross: as given, else a tenth of the box, and never more than fits. */
function clampStroke(stroke: number | undefined, across: number, limit: number): number {
  const wanted = stroke !== undefined && stroke > 0 ? stroke : across / 10;
  return Math.min(wanted, limit);
}

/** Dashes down the middle of the surface, along its longer axis. */
function dashes(writer: MeshWriter, frame: Frame, lift: number): void {
  const alongU = frame.width >= frame.height;
  const half = Math.min(DASH_WIDTH, alongU ? frame.height : frame.width) / 2;
  for (const [from, to] of layoutDashes(alongU ? frame.width : frame.height)) {
    if (alongU) writer.rect(frame, from, -half, to, half, lift);
    else writer.rect(frame, -half, from, half, to, lift);
  }
}

/**
 * The teeth of a launch threshold: bars side by side across the strip, each pointing along `yaw`
 * (on a deck) or along the shorter side (where there is no heading to go by).
 */
function keys(writer: MeshWriter, frame: Frame, lift: number, yaw: number | undefined, onDeck: boolean): void {
  let pointAlongV = frame.height <= frame.width;
  if (onDeck && yaw !== undefined && Number.isFinite(yaw)) {
    // On a deck frame `u` is east and `v` north; yaw 0 heads north.
    pointAlongV = Math.abs(Math.cos(yaw)) >= Math.abs(Math.sin(yaw));
  }
  const span = pointAlongV ? frame.width : frame.height;
  const depth = pointAlongV ? frame.height : frame.width;
  const margin = Math.min(KEY_MARGIN, depth * 0.125);
  const width = Math.min(KEY_WIDTH, span);
  for (const from of layoutRow(span, KEY_WIDTH, KEY_PITCH)) {
    if (pointAlongV) writer.rect(frame, from, -depth / 2 + margin, from + width, depth / 2 - margin, lift);
    else writer.rect(frame, -depth / 2 + margin, from, depth / 2 - margin, from + width, lift);
  }
}

/** A flush skylight: glass in a thin ink frame. */
function skylight(frame: Frame, lift: number, context: WorldContext): void {
  const { materials: m, out } = context;
  const halfWidth = frame.width / 2;
  const halfHeight = frame.height / 2;
  const border = Math.min(LINE, halfWidth * 0.2, halfHeight * 0.2);
  out.writer(m.glass, 'receive').rect(frame, -halfWidth + border, -halfHeight + border, halfWidth - border, halfHeight - border, lift);
  const ink = out.writer(m.paint(PALETTE.ink), 'receive');
  ink.rect(frame, -halfWidth, -halfHeight, halfWidth, -halfHeight + border, lift);
  ink.rect(frame, -halfWidth, halfHeight - border, halfWidth, halfHeight, lift);
  ink.rect(frame, -halfWidth, -halfHeight + border, -halfWidth + border, halfHeight - border, lift);
  ink.rect(frame, halfWidth - border, -halfHeight + border, halfWidth, halfHeight - border, lift);
}

/** Lettering filling its box: on a deck read by someone heading along `yaw`, on a wall upright. */
function lettering(item: Decor, context: WorldContext): void {
  if (!item.text) return;
  const { materials: m, out, site } = context;
  const surface = paintSurface(item.box, item.yaw, site);
  if (!surface) return;
  let tone: LabelTone = surface.onDeck ? 'deckPaint' : 'wallPaint';
  if (item.tone === 'signal') tone = 'signal';
  else if (item.tone === 'white') tone = 'routeWhite';
  else if (item.tone === 'dark') tone = 'ink';
  const label = m.label(item.text, { tone });
  let { frame } = surface;
  if (surface.onDeck) {
    const yaw = item.yaw !== undefined && Number.isFinite(item.yaw) ? item.yaw : 0;
    // Read from the side, the lettering runs along the box's other axis; askew, it stays inside both.
    const sin = Math.abs(Math.sin(yaw));
    const cos = Math.abs(Math.cos(yaw));
    const least = Math.min(frame.width, frame.height) * 0.7;
    const width = sin < 0.38 ? frame.width : cos < 0.38 ? frame.height : least;
    const height = sin < 0.38 ? frame.height : cos < 0.38 ? frame.width : least;
    frame = deckFrame(frame.ox, frame.oy, frame.oz, yaw, width, height);
  }
  writeLettering(out.lettering(label.material), frame, label, frame.width, frame.height / label.height, surface.thickness);
}

/** A slim antenna mast filling its box: a pole, three cross-arms as wide as the box, a lamp. */
function mast(item: Decor, context: WorldContext): void {
  const { materials: m, out } = context;
  const { box } = item;
  const sizeX = box.maxX - box.minX;
  const sizeY = box.maxY - box.minY;
  const sizeZ = box.maxZ - box.minZ;
  if (!(sizeX > MIN_SIZE && sizeY > MIN_SIZE && sizeZ > MIN_SIZE)) return;
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  const pole = Math.min(Math.max(Math.min(sizeX, sizeZ) * 0.18, 0.08), 0.24, sizeX, sizeZ) / 2;
  const lampHeight = Math.min(0.16, sizeY * 0.1);
  const material = toneMaterial(m, item.tone);
  const poleBox: AABB = { minX: cx - pole, maxX: cx + pole, minY: box.minY, maxY: box.maxY - lampHeight, minZ: cz - pole, maxZ: cz + pole };
  out.writer(material, shadowRole(poleBox)).box(poleBox, FACE.all & ~FACE.top);
  out.writer(m.boneLight, 'receive').box({ ...poleBox, minY: poleBox.maxY, maxY: box.maxY }, FACE.all & ~FACE.bottom);
  ground(poleBox, null, context);

  const arms = out.writer(material, 'receive');
  const arm = Math.min(LINE, pole * 2) / 2;
  // Arms shorten toward the top and alternate between the two horizontal directions.
  const levels: ReadonlyArray<readonly [at: number, reach: number]> = [[0.7, 1], [0.82, 0.75], [0.93, 0.5]];
  levels.forEach(([at, reach], index) => {
    const y = box.minY + sizeY * at;
    if (index % 2 === 0) {
      const half = (sizeX / 2) * reach;
      if (half > pole) arms.box({ minX: cx - half, maxX: cx + half, minY: y - arm, maxY: y + arm, minZ: cz - arm, maxZ: cz + arm });
    } else {
      const half = (sizeZ / 2) * reach;
      if (half > pole) arms.box({ minX: cx - arm, maxX: cx + arm, minY: y - arm, maxY: y + arm, minZ: cz - half, maxZ: cz + half });
    }
  });
}

/** A vertical drum on a low square plinth, filling its box. */
function tank(item: Decor, context: WorldContext): void {
  const { materials: m, out } = context;
  const { box } = item;
  const sizeX = box.maxX - box.minX;
  const sizeY = box.maxY - box.minY;
  const sizeZ = box.maxZ - box.minZ;
  if (!(sizeX > MIN_SIZE && sizeY > MIN_SIZE && sizeZ > MIN_SIZE)) return;
  const cx = (box.minX + box.maxX) / 2;
  const cz = (box.minZ + box.maxZ) / 2;
  const plinthHeight = Math.min(0.15, sizeY * 0.1);
  const plinth: AABB = { ...box, maxY: box.minY + plinthHeight };
  out.writer(item.tone === 'alt' ? m.bone : m.boneLight, 'cast').box(plinth, FACE.all & ~FACE.bottom);
  ground(plinth, null, context);

  // The drum stands a little inside its plinth. Upright tubes have e1 along Z and e2 along X.
  const inset = Math.min(0.1, Math.min(sizeX, sizeZ) * 0.1);
  const radiusZ = sizeZ / 2 - inset;
  const radiusX = sizeX / 2 - inset;
  const height = sizeY - plinthHeight;
  const cy = box.minY + plinthHeight + height / 2;
  const drum = out.writer(toneMaterial(m, item.tone), 'cast');
  drum.tube(TUBE_AXES.y, cx, cy, cz, -height / 2, height / 2, radiusZ, radiusX);
  drum.tubeCap(TUBE_AXES.y, cx, cy, cz, height / 2, radiusZ, radiusX, 1);
  // The hatch: a small ink disc on the lid, seen from the roofs above.
  const lid: Frame = { ...faceFrame(box, 'top') };
  out.writer(m.paint(PALETTE.ink), 'receive').ring(lid, 0, 0, 0, Math.min(radiusX, radiusZ) * 0.22, 0.002);
}

/** A thin straight cable or stay between two points. */
function cable(item: Decor, context: WorldContext): void {
  const { from, to } = item;
  if (!from || !to) return;
  const ends = [from.x, from.y, from.z, to.x, to.y, to.z];
  if (!ends.every(Number.isFinite)) return;
  context.out.writer(toneMaterial(context.materials, item.tone), 'receive').strut(from.x, from.y, from.z, to.x, to.y, to.z, CABLE);
}

/** A small fitting filling its box: an ink base under a pale lens. */
function lamp(item: Decor, context: WorldContext): void {
  const { materials: m, out } = context;
  const { box } = item;
  if (!(box.maxX - box.minX > MIN_SIZE && box.maxY - box.minY > MIN_SIZE && box.maxZ - box.minZ > MIN_SIZE)) return;
  const split = box.minY + (box.maxY - box.minY) * 0.35;
  out.writer(toneMaterial(m, item.tone === 'base' ? 'dark' : item.tone), shadowRole(box)).box({ ...box, maxY: split }, FACE.all & ~FACE.top);
  out.writer(m.boneLight, shadowRole(box)).box({ ...box, minY: split }, FACE.all & ~FACE.bottom);
}

/**
 * The Terminus mark: a disc filling the square of the box, flat against the face it lies on, and
 * a line running from it straight down that face to the foot of the solid behind it.
 */
function terminusDisc(item: Decor, context: WorldContext): void {
  const { materials: m, out, site } = context;
  const surface = paintSurface(item.box, item.yaw, site);
  if (!surface) return;
  const { frame, thickness } = surface;
  const radius = Math.min(frame.width, frame.height) / 2;
  const writer = out.writer(paintMaterial(m, item.tone, surface.onDeck), 'receive');
  writer.ring(frame, 0, 0, 0, radius, thickness);
  if (surface.onDeck) return;
  const behind = site.solidBehind(item.box, frame.nx, frame.nz);
  if (!behind) return;
  const half = Math.min(TERMINUS_LINE / 2, radius * 0.4);
  // The line starts where its corners meet the rim of the disc. On a wall frame `v` is up.
  const top = -Math.sqrt(radius * radius - half * half);
  const foot = behind.minY - frame.oy;
  if (foot < top) writer.rect(frame, -half, foot, half, top, thickness);
}
