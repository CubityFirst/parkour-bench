/**
 * The four marks of the route, painted in Route White on Service Magenta solids. The pattern is
 * the verb:
 *   along  dashes parallel to travel          run ALONG this
 *   over   one bar wrapped round the top      go OVER this
 *   under  a fringe of ticks at the lower edge   go UNDER this
 *   ring   a ring on each large face          go THROUGH here, or ARRIVE here
 * Marks are thin plates lying on the enamel, 2 cm proud of it, built only from rectangles and
 * circles. Faces hidden against a neighbour get none, and no plate ever reaches into one. The
 * face of a plate is paint; its edges are solid Route White (see MeshWriter.plate for why).
 */
import type { AABB } from '../core/math';
import type { SolidStyle } from './LevelTypes';
import { FACE, faceFrame, type BoxSide, type MeshWriter, type TubeAxes } from './WorldGeometry';

/** Route White marks stand this far off the enamel. */
const MARK_PROUD = 0.02;

/** Dashes: this long, this far apart, this wide. */
const DASH_ON = 3.6;
const DASH_OFF = 1.2;
export const DASH_WIDTH = 0.15;
/** The bar: this tall, its upper edge this far below the top of the object. */
const BAR_HEIGHT = 0.2;
const BAR_DROP = 0.1;
/** Fringe ticks: this wide and tall, at this pitch. */
const TICK_WIDTH = 0.12;
const TICK_HEIGHT = 0.3;
const TICK_PITCH = 0.36;
/** The ring on a small face, and how its stroke relates to its diameter. */
const RING_DIAMETER = 0.6;
const RING_STROKE_RATIO = 0.2;
/** A face must be at least this tall or wide to carry dashes. */
const MIN_DASH_FACE = 0.3;

/**
 * Where along a run of the given length the dashes go: whole dashes 3.6 m long and 1.2 m apart,
 * centred; a run too short for one whole dash gets a single shorter one. Positions are measured
 * from the middle of the run.
 */
export function layoutDashes(length: number): Array<[from: number, to: number]> {
  if (length < DASH_ON + 0.6) {
    const margin = Math.min(0.3, length * 0.15);
    return [[-length / 2 + margin, length / 2 - margin]];
  }
  const count = Math.floor((length + DASH_OFF) / (DASH_ON + DASH_OFF));
  const start = -(count * DASH_ON + (count - 1) * DASH_OFF) / 2;
  const dashes: Array<[number, number]> = [];
  for (let i = 0; i < count; i++) {
    const from = start + i * (DASH_ON + DASH_OFF);
    dashes.push([from, from + DASH_ON]);
  }
  return dashes;
}

/** Positions of marks `width` wide at `pitch` across a span, centred on it, as their near edges. */
export function layoutRow(span: number, width: number, pitch: number): number[] {
  const fitted = Math.min(width, span);
  const count = Math.max(1, Math.floor((span - fitted) / pitch) + 1);
  const start = -((count - 1) * pitch + fitted) / 2;
  const row: number[] = [];
  for (let i = 0; i < count; i++) row.push(start + i * pitch);
  return row;
}

/** Outer diameter of the ring that suits a face of the given size. */
function ringDiameter(width: number, height: number): number {
  const least = Math.min(width, height);
  return Math.min(Math.max(RING_DIAMETER, least * 0.55), least * 0.9);
}

/**
 * Paints the mark of a signal box onto its visible faces: plate faces, rings and discs with
 * `writer` (paint), plate edges with `edges` (solid). `hidden` are the faces (FACE flags) covered
 * by a neighbour.
 */
export function drawBoxMark(writer: MeshWriter, edges: MeshWriter, box: AABB, mark: SolidStyle, hidden: number): void {
  const sizeX = box.maxX - box.minX;
  const sizeY = box.maxY - box.minY;
  const sizeZ = box.maxZ - box.minZ;
  const alongX = sizeX >= sizeZ;
  /** The two wall faces that run along the box's longer horizontal axis. */
  const longSides: readonly BoxSide[] = alongX ? ['south', 'north'] : ['east', 'west'];
  const visible = (side: BoxSide): boolean => (hidden & FACE[side]) === 0;

  switch (mark) {
    case 'along': {
      const runs = layoutDashes(alongX ? sizeX : sizeZ);
      const across = alongX ? sizeZ : sizeX;
      if (sizeY >= MIN_DASH_FACE) {
        const half = Math.min(DASH_WIDTH, sizeY * 0.25) / 2;
        for (const side of longSides) {
          if (!visible(side)) continue;
          const frame = faceFrame(box, side);
          for (const [from, to] of runs) writer.plate(frame, from, -half, to, half, MARK_PROUD, edges);
        }
      }
      // On something walked along (a beam, a plank) the dashes also run down the middle of the top.
      if (across >= MIN_DASH_FACE && visible('top')) {
        const half = Math.min(DASH_WIDTH, across * 0.25) / 2;
        const frame = faceFrame(box, 'top');
        for (const [from, to] of runs) {
          if (alongX) writer.plate(frame, from, -half, to, half, MARK_PROUD, edges);
          else writer.plate(frame, -half, from, half, to, MARK_PROUD, edges);
        }
      }
      return;
    }
    case 'over': {
      const drop = Math.min(BAR_DROP, sizeY * 0.2);
      const tall = Math.min(BAR_HEIGHT, sizeY * 0.4);
      const upper = sizeY / 2 - drop;
      for (const side of ['south', 'north', 'east', 'west'] as const) {
        if (!visible(side)) continue;
        const frame = faceFrame(box, side);
        // The bars on the north and south faces close the corners, where the bar goes on round them.
        let left = 0;
        let right = 0;
        if (side === 'south') {
          left = visible('west') ? MARK_PROUD : 0;
          right = visible('east') ? MARK_PROUD : 0;
        } else if (side === 'north') {
          left = visible('east') ? MARK_PROUD : 0;
          right = visible('west') ? MARK_PROUD : 0;
        }
        writer.plate(frame, -frame.width / 2 - left, upper - tall, frame.width / 2 + right, upper, MARK_PROUD, edges);
      }
      return;
    }
    case 'under': {
      const tall = Math.min(TICK_HEIGHT, sizeY * 0.4);
      for (const side of longSides) {
        if (!visible(side)) continue;
        const frame = faceFrame(box, side);
        const width = Math.min(TICK_WIDTH, frame.width);
        for (const from of layoutRow(frame.width, TICK_WIDTH, TICK_PITCH)) {
          writer.plate(frame, from, -sizeY / 2, from + width, -sizeY / 2 + tall, MARK_PROUD, edges);
        }
      }
      return;
    }
    case 'ring': {
      // The pair of faces with the largest area; lying flat, only the top can be seen.
      const areaX = sizeY * sizeZ;
      const areaY = sizeX * sizeZ;
      const areaZ = sizeX * sizeY;
      const sides: readonly BoxSide[] = areaY > areaX && areaY > areaZ ? ['top'] : areaX > areaZ ? ['east', 'west'] : ['south', 'north'];
      for (const side of sides) {
        if (!visible(side)) continue;
        const frame = faceFrame(box, side);
        const radius = ringDiameter(frame.width, frame.height) / 2;
        writer.ring(frame, 0, 0, radius * (1 - 2 * RING_STROKE_RATIO), radius, MARK_PROUD / 2);
      }
      return;
    }
    default:
  }
}

/**
 * The same marks on a signal pipe, following its curve. `length` runs along the axis, `r1` and
 * `r2` are its half-widths (see TubeAxes); `upright` pipes have no top or underside, so only the
 * bar and the ring apply to them. `hidden` are the hidden faces of the pipe's box.
 */
export function drawPipeMark(
  writer: MeshWriter,
  axes: TubeAxes,
  cx: number, cy: number, cz: number,
  length: number, r1: number, r2: number,
  mark: SolidStyle,
  upright: boolean,
  hiddenEnds: readonly [boolean, boolean],
): void {
  const proud = MARK_PROUD * 0.75;
  const radius = Math.min(r1, r2);
  const outer1 = r1 + proud;
  const outer2 = r2 + proud;
  /** A strip along the pipe, centred on `angle` and `arc` metres wide on its surface. */
  const strip = (from: number, to: number, angle: number, arc: number, limit: number): void => {
    const half = Math.min(arc / radius, limit) / 2;
    writer.tube(axes, cx, cy, cz, from, to, outer1, outer2, angle - half, angle + half, 4);
  };

  switch (mark) {
    case 'along':
      if (upright) return;
      for (const [from, to] of layoutDashes(length)) {
        // The top, where it is walked on, and both flanks, where it is seen from beside.
        for (const angle of [0, Math.PI / 2, -Math.PI / 2]) strip(from, to, angle, DASH_WIDTH, 0.5);
      }
      return;
    case 'over':
      if (upright) {
        const drop = Math.min(BAR_DROP, length * 0.2);
        const tall = Math.min(BAR_HEIGHT, length * 0.4);
        writer.tube(axes, cx, cy, cz, length / 2 - drop - tall, length / 2 - drop, outer1, outer2);
        return;
      }
      // One bar along each flank, just below the crest.
      for (const angle of [0.9, -0.9]) strip(-length / 2, length / 2, angle, BAR_HEIGHT, 0.7);
      return;
    case 'under':
      if (upright) return;
      for (const from of layoutRow(length, TICK_WIDTH, TICK_PITCH)) {
        // Each tick hangs round the underside, from flank to flank.
        writer.tube(axes, cx, cy, cz, from, from + Math.min(TICK_WIDTH, length), outer1, outer2, Math.PI - 1.25, Math.PI + 1.25, 8);
      }
      return;
    case 'ring': {
      const ringOuter = radius * 0.8;
      const ends: ReadonlyArray<readonly [number, 1 | -1, boolean]> = [
        [length / 2, 1, hiddenEnds[1]],
        [-length / 2, -1, hiddenEnds[0]],
      ];
      for (const [t, sign, isHidden] of ends) {
        if (isHidden || ringOuter < 0.05) continue;
        // A frame on the end of the pipe: u and v are its cross axes, turned to face outward.
        const frame = {
          ox: cx + axes.ax * t,
          oy: cy + axes.ay * t,
          oz: cz + axes.az * t,
          ux: axes.e1x * sign,
          uy: axes.e1y * sign,
          uz: axes.e1z * sign,
          vx: axes.e2x,
          vy: axes.e2y,
          vz: axes.e2z,
          nx: axes.ax * sign,
          ny: axes.ay * sign,
          nz: axes.az * sign,
          width: r1 * 2,
          height: r2 * 2,
        };
        writer.ring(frame, 0, 0, ringOuter * (1 - 2 * RING_STROKE_RATIO), ringOuter, MARK_PROUD / 2);
      }
      return;
    }
    default:
  }
}

/** The two faces at the ends of an axis of a box: the one at its lower coordinate first. */
export function endFaces(axis: 'x' | 'y' | 'z'): readonly [BoxSide, BoxSide] {
  return axis === 'x' ? ['west', 'east'] : axis === 'y' ? ['bottom', 'top'] : ['north', 'south'];
}
