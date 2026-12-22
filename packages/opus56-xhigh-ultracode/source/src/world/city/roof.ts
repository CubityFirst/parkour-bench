import * as THREE from 'three';
import type { GeometryBatch } from '../../render/GeometryBatch';
import { SHADOW_SHIFT } from './clearance';
import { clipToRect, convexHull, corners, overlaps, toWorld, type Point, type Rect } from './geometry2d';
import { capGeometry, regularRing } from './prism';
import { propSize, type PropKind, type PropSet } from './propLibrary';

const IDENTITY = new THREE.Matrix4();

/** Width of the parapet; props and shadows stay inside it. */
export const PARAPET_WIDTH = 0.4;

/**
 * One flat roof while it is being furnished: knows what is already standing on it and draws the
 * shadows of everything that is put there. The sun never moves, so these shadows are simply
 * polygons in the colour of shaded roofing - crisp at any distance and free at run time.
 */
export class Roof {
  private readonly taken: Rect[] = [];
  private readonly inner: Rect;

  constructor(
    area: Rect,
    readonly y: number,
    private readonly shade: GeometryBatch,
    private readonly shadeMaterial: THREE.Material,
    private readonly props: PropSet,
    private readonly random: () => number,
  ) {
    this.inner = { ...area, w: area.w - PARAPET_WIDTH * 2, d: area.d - PARAPET_WIDTH * 2 };
  }

  get size(): number {
    return this.inner.w * this.inner.d;
  }

  get rect(): Rect {
    return this.inner;
  }

  occupy(rect: Rect): void {
    this.taken.push(rect);
  }

  /** Shadow of an upright shape that spans the heights from..to above the roof. */
  shadow(outline: readonly Point[], to: number, from = 0): void {
    const cast = [from, to].flatMap((h) => outline.map((p) => ({ x: p.x + SHADOW_SHIFT.x * h, z: p.z + SHADOW_SHIFT.z * h })));
    const visible = clipToRect(convexHull(cast), this.inner);
    if (visible.length < 3) return;
    // clipToRect keeps the winding of the hull, which runs clockwise seen from above.
    this.shade.add(this.shadeMaterial, capGeometry(visible.reverse(), this.y + 0.03), IDENTITY);
  }

  /** Free place for a footprint, aligned with the building. `edge` pushes it against a parapet. */
  find(w: number, d: number, clear = 0.7, edge = false): Rect | null {
    const { inner, random } = this;
    for (let attempt = 0; attempt < 10; attempt++) {
      const turned = random() < 0.5;
      const [alongX, alongZ] = turned ? [d, w] : [w, d];
      const rangeX = (inner.w - alongX) / 2 - 0.4;
      const rangeZ = (inner.d - alongZ) / 2 - 0.4;
      if (rangeX < 0 || rangeZ < 0) continue;
      let lx = (random() * 2 - 1) * rangeX;
      let lz = (random() * 2 - 1) * rangeZ;
      if (edge && turned) lx = Math.sign(lx) * rangeX;
      else if (edge) lz = Math.sign(lz) * rangeZ;
      const at = toWorld(inner, lx, lz);
      const rect: Rect = { ...at, w, d, yaw: inner.yaw + (turned ? Math.PI / 2 : 0) };
      if (this.taken.some((t) => overlaps(t, rect, clear))) continue;
      this.taken.push(rect);
      return rect;
    }
    return null;
  }

  /** A row of equal props side by side. Returns false if there was no room. */
  row(kind: PropKind, count: number, options: { gap?: number; tint?: number; edge?: boolean; rows?: number } = {}): boolean {
    const { gap = 0.5, tint, edge = false, rows = 1 } = options;
    const size = propSize(kind);
    const pitch = { x: size.w + gap, z: size.d + gap + 0.5 };
    const field = this.find(count * pitch.x - gap, rows * pitch.z - gap - 0.5, 0.8, edge);
    if (!field) return false;
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < rows; k++) {
        const at = toWorld(field, (i - (count - 1) / 2) * pitch.x, (k - (rows - 1) / 2) * pitch.z);
        this.put(kind, at, field.yaw, tint);
      }
    }
    return true;
  }

  /** Puts a prop on the roof without checking for space, including its shadow. */
  put(kind: PropKind, at: Point, yaw: number, tint?: number, scale = 1): void {
    const { w, h, d, shadow } = propSize(kind);
    this.props.add(kind, at.x, this.y, at.z, yaw, scale, tint);
    if (shadow === 'thin') this.shadow(corners({ ...at, w: 0.24, d: 0.24, yaw }), h * scale);
    else if (shadow === 'round') this.shadow(regularRing(at, (w / 2) * scale, (d / 2) * scale, 8, yaw), h * scale * 0.92, h * scale * 0.3);
    else this.shadow(corners({ ...at, w: w * scale, d: d * scale, yaw }), h * scale);
  }
}
