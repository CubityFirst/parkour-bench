import * as THREE from 'three';
import type { Face, GeometryBatcher } from '../GeometryBatcher.ts';
import type { MaterialKey } from '../Materials.ts';
import { PANE_WIDTH } from '../SurfaceTextures.ts';

/**
 * Building blocks shared by the rooftop props.
 *
 * Wall-mounted pieces are drawn on the local xy plane facing +z; use `onSide`
 * to put them on any side of a box, or the `FLOOR` matrix to lay them flat
 * (+y of the drawing then points to -z, the running direction).
 */

export type Vec3 = [number, number, number];
export type Point2 = [number, number];
export type Side = 'front' | 'back' | 'left' | 'right';

export const FLOOR = new THREE.Matrix4().makeRotationX(-Math.PI / 2);

/** Paint on the floor sits this high: clear of the contact shadows and of depth fighting. */
export const PAINT = 0.016;

/** Tints that turn the shared paints into their quieter variants. */
export const DEEP_RED = 0xa8a0a0;
export const SHADED_METAL = 0xb4bbc2;
export const MID_GREY = 0x9aa3ab;
/** Turns the white wall paint into fair-faced concrete; the concrete texture itself has joints far too large for small parts. */
export const CONCRETE = 0xcdd3d8;

const SIDE_YAW: Record<Side, number> = { front: Math.PI, back: 0, left: -Math.PI / 2, right: Math.PI / 2 };
export const SIDES: Side[] = ['front', 'back', 'left', 'right'];

/** Free-form flat-faced geometry with UVs in metres. */
export class Patch {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];
  private readonly indices: number[] = [];
  private count = 0;

  /**
   * Convex polygon. With `normals` the winding is corrected to match them,
   * without it the polygon must be counter-clockwise seen from outside. `uv`
   * pins the whole face to one spot of the texture.
   */
  face(points: Vec3[], options: { normals?: Vec3[]; shades?: number[]; alphas?: number[]; uv?: Point2 } = {}): void {
    const [p0, p1, p2] = points.map((p) => new THREE.Vector3(...p));
    const geometric = p1.clone().sub(p0).cross(p2.sub(p0)).normalize();
    const mean = geometric.clone();
    let flip = false;
    if (options.normals) {
      mean.set(0, 0, 0);
      for (const normal of options.normals) mean.add(new THREE.Vector3(...normal));
      flip = mean.dot(geometric) < 0;
    }
    const ax = Math.abs(mean.x), ay = Math.abs(mean.y), az = Math.abs(mean.z);
    const flat = ay > ax && ay > az;
    const sideways = !flat && ax > az;
    points.forEach((point, i) => {
      const normal = options.normals?.[i] ?? [geometric.x, geometric.y, geometric.z];
      const shade = options.shades?.[i] ?? 1;
      this.positions.push(...point);
      this.normals.push(...normal);
      if (options.uv) this.uvs.push(...options.uv);
      else this.uvs.push(sideways ? point[2] : point[0], flat ? -point[2] : point[1]);
      this.colors.push(shade, shade, shade, options.alphas?.[i] ?? 1);
    });
    for (let i = 1; i < points.length - 1; i++) {
      if (flip) this.indices.push(this.count, this.count + i + 1, this.count + i);
      else this.indices.push(this.count, this.count + i, this.count + i + 1);
    }
    this.count += points.length;
  }

  addTo(b: GeometryBatcher, material: MaterialKey, matrix?: THREE.Matrix4, tint?: THREE.ColorRepresentation): void {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 4));
    geometry.setIndex(this.indices);
    b.add(material, geometry, matrix, tint);
    geometry.dispose();
  }
}

export interface BevelOptions {
  bevel?: number;
  tint?: THREE.ColorRepresentation;
  /** 0..1, darkening of the bottom edge. */
  ao?: number;
  yaw?: number;
  pitch?: number;
  roll?: number;
  /** Big faces nobody can see (their bevels stay). */
  skip?: ReadonlyArray<Face>;
}

/**
 * Box with chamfered edges whose normals blend from face to face, so edges
 * catch the sun like pressed sheet metal. 44 triangles.
 */
export function bevelBox(
  b: GeometryBatcher, material: MaterialKey,
  cx: number, cy: number, cz: number, width: number, height: number, depth: number,
  options: BevelOptions = {},
): void {
  const half: Vec3 = [width / 2, height / 2, depth / 2];
  const bevel = Math.min(options.bevel ?? 0.012, width * 0.45, height * 0.45, depth * 0.45);
  const lowShade = 1 - (options.ao ?? 0);
  const patch = new Patch();
  const signs = [-1, 1];

  /** The corner vertex that belongs to the face perpendicular to `axis`. */
  const vertex = (axis: number, s: Vec3): Vec3 =>
    [0, 1, 2].map((i) => s[i] * (i === axis ? half[i] : half[i] - bevel)) as Vec3;
  const normalOf = (axis: number, s: Vec3): Vec3 => [0, 1, 2].map((i) => (i === axis ? s[i] : 0)) as Vec3;
  const shadeOf = (s: Vec3) => (s[1] < 0 ? lowShade : 1);
  const withSigns = (a: number, sa: number, c: number, sc: number, e: number, se: number): Vec3 => {
    const s: Vec3 = [0, 0, 0];
    s[a] = sa; s[c] = sc; s[e] = se;
    return s;
  };

  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3, v = (axis + 2) % 3;
    for (const sign of signs) {
      const name = `${sign > 0 ? 'p' : 'n'}${'xyz'[axis]}` as Face;
      if (options.skip?.includes(name)) continue;
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([su, sv]) => withSigns(axis, sign, u, su, v, sv));
      patch.face(corners.map((s) => vertex(axis, s)), {
        normals: corners.map((s) => normalOf(axis, s)), shades: corners.map(shadeOf),
      });
    }
    // The four chamfers that run along this axis.
    for (const su of signs) for (const sv of signs) {
      const near = withSigns(axis, -1, u, su, v, sv);
      const far = withSigns(axis, 1, u, su, v, sv);
      patch.face([vertex(u, near), vertex(u, far), vertex(v, far), vertex(v, near)], {
        normals: [normalOf(u, near), normalOf(u, far), normalOf(v, far), normalOf(v, near)],
        shades: [near, far, far, near].map(shadeOf),
      });
    }
  }
  for (const sx of signs) for (const sy of signs) for (const sz of signs) {
    const s: Vec3 = [sx, sy, sz];
    patch.face([0, 1, 2].map((axis) => vertex(axis, s)), {
      normals: [0, 1, 2].map((axis) => normalOf(axis, s)), shades: [s, s, s].map(shadeOf),
    });
  }
  const matrix = new THREE.Matrix4()
    .makeRotationFromEuler(new THREE.Euler(options.pitch ?? 0, options.yaw ?? 0, options.roll ?? 0, 'YXZ'))
    .setPosition(cx, cy, cz);
  patch.addTo(b, material, matrix, options.tint);
}

/** `bevelBox` positioned by the centre of its underside. */
export function bevelBlock(
  b: GeometryBatcher, material: MaterialKey,
  cx: number, bottomY: number, cz: number, width: number, height: number, depth: number,
  options: BevelOptions = {},
): void {
  bevelBox(b, material, cx, bottomY + height / 2, cz, width, height, depth, options);
}

/** Runs `build` on one side of a box footprint: x to the right, y up, +z outwards. */
export function onSide(
  b: GeometryBatcher, side: Side, width: number, depth: number, build: (faceWidth: number) => void,
): void {
  const across = side === 'front' || side === 'back';
  const out = across ? depth / 2 : width / 2;
  const yaw = SIDE_YAW[side];
  b.at(Math.sin(yaw) * out, 0, Math.cos(yaw) * out, yaw, () => build(across ? width : depth));
}

export interface PlateOptions {
  bevel?: number;
  tint?: THREE.ColorRepresentation;
  matrix?: THREE.Matrix4;
  /** Leave the rim out on decals so thin that it cannot be seen. */
  sides?: boolean;
}

/** Flat plate with any outline, back at `z`, front (facing +z) at `z + thickness`. No back face. */
export function plate(
  b: GeometryBatcher, material: MaterialKey, outline: Point2[], z: number, thickness: number,
  options: PlateOptions = {},
): void {
  const points = outline.map(([x, y]) => new THREE.Vector2(x, y));
  if (THREE.ShapeUtils.area(points) < 0) points.reverse();
  const bevel = options.bevel ?? 0;
  const top = z + thickness;
  const patch = new Patch();
  const count = points.length;
  const outward = points.map((point, i) => {
    const edge = points[(i + 1) % count].clone().sub(point).normalize();
    return new THREE.Vector2(edge.y, -edge.x);
  });
  const inner = points.map((point, i) => {
    if (bevel === 0) return point;
    const before = outward[(i + count - 1) % count], after = outward[i];
    const mitre = before.clone().add(after);
    return point.clone().addScaledVector(mitre, -bevel / Math.max(0.25, 1 + before.dot(after)));
  });
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(inner, [])) {
    patch.face([inner[i], inner[j], inner[k]].map((p): Vec3 => [p.x, p.y, top]), { normals: [[0, 0, 1], [0, 0, 1], [0, 0, 1]] });
  }
  for (let i = 0; i < count; i++) {
    const j = (i + 1) % count;
    const out: Vec3 = [outward[i].x, outward[i].y, 0];
    const a = points[i], c = points[j];
    if (bevel > 0) {
      patch.face(
        [[a.x, a.y, top - bevel], [c.x, c.y, top - bevel], [inner[j].x, inner[j].y, top], [inner[i].x, inner[i].y, top]],
        { normals: [out, out, [0, 0, 1], [0, 0, 1]] });
    }
    if (options.sides ?? true) {
      patch.face([[a.x, a.y, z], [c.x, c.y, z], [c.x, c.y, top - bevel], [a.x, a.y, top - bevel]], { normals: [out, out, out, out] });
    }
  }
  patch.addTo(b, material, options.matrix, options.tint);
}

/** Paint on the floor. Outline y points along -z. */
export function floorPaint(
  b: GeometryBatcher, material: MaterialKey, outline: Point2[], options: { tint?: THREE.ColorRepresentation; lift?: number } = {},
): void {
  plate(b, material, outline, 0, PAINT + (options.lift ?? 0), { matrix: FLOOR, tint: options.tint, sides: false });
}

export function rectangle(x0: number, y0: number, x1: number, y1: number): Point2[] {
  return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
}

/** Chevron pointing to +y, its tip at (cx, tipY). `stroke` is measured along y. */
export function chevron(cx: number, tipY: number, width: number, rise: number, stroke: number): Point2[] {
  const half = width / 2;
  return [
    [cx - half, tipY - rise], [cx, tipY], [cx + half, tipY - rise],
    [cx + half, tipY - rise - stroke], [cx, tipY - stroke], [cx - half, tipY - rise - stroke],
  ];
}

export function turned(outline: Point2[], angle: number, cx = 0, cy = 0): Point2[] {
  const cos = Math.cos(angle), sin = Math.sin(angle);
  return outline.map(([x, y]): Point2 => [cx + x * cos - y * sin, cy + x * sin + y * cos]);
}

export function disc(cx: number, cy: number, radius: number, segments = 28): Point2[] {
  return Array.from({ length: segments }, (_, i): Point2 => {
    const angle = (i / segments) * Math.PI * 2;
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  });
}

/**
 * Louvre blades filling a w x h opening centred on the origin. The fold behind
 * each blade is shaded, so it keeps its depth even where no sunlight falls.
 */
export function louvres(
  b: GeometryBatcher, material: MaterialKey, cx: number, cy: number, z: number, w: number, h: number,
  options: { pitch?: number; depth?: number; tint?: THREE.ColorRepresentation; maxBlades?: number } = {},
): void {
  const blades = Math.min(options.maxBlades ?? 14, Math.max(3, Math.round(h / (options.pitch ?? 0.08))));
  const step = h / blades;
  const depth = options.depth ?? 0.03;
  const patch = new Patch();
  const x0 = cx - w / 2, x1 = cx + w / 2;
  for (let i = 0; i < blades; i++) {
    const top = cy + h / 2 - i * step;
    const lip = top - step * 0.72;
    const bottom = top - step;
    patch.face([[x0, lip, z + depth], [x1, lip, z + depth], [x1, top, z], [x0, top, z]], { shades: [1, 1, 0.5, 0.5] });
    patch.face([[x0, bottom, z], [x1, bottom, z], [x1, lip, z + depth], [x0, lip, z + depth]], { shades: [0.12, 0.12, 0.3, 0.3] });
  }
  patch.addTo(b, material, undefined, options.tint);
}

/** Rectangular frame around a w x h opening; `bar` is its face width, it projects from `z` to `z + depth`. */
export function frame(
  b: GeometryBatcher, material: MaterialKey, cx: number, cy: number, z: number,
  w: number, h: number, bar: number, depth: number, tint?: THREE.ColorRepresentation,
): void {
  const mid = z + depth / 2;
  for (const side of [-1, 1]) {
    b.box(material, cx, cy + side * (h + bar) / 2, mid, w + bar * 2, bar, depth, { tint, skip: ['nz'] });
    b.box(material, cx + side * (w + bar) / 2, cy, mid, bar, h, depth, { tint, skip: ['nz', 'py', 'ny'] });
  }
}

/** Sheet-metal panel with a shallow cross-break: four facets meeting at a raised centre. */
export function crossPanel(
  b: GeometryBatcher, material: MaterialKey, cx: number, cy: number, z: number, w: number, h: number,
  options: { rise?: number; tint?: THREE.ColorRepresentation; ao?: number; matrix?: THREE.Matrix4 } = {},
): void {
  const patch = new Patch();
  const centre: Vec3 = [cx, cy, z + (options.rise ?? 0.014)];
  const corners = rectangle(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2).map(([x, y]): Vec3 => [x, y, z]);
  const low = 1 - (options.ao ?? 0);
  const shades = [low, low, 1, 1];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    patch.face([corners[i], corners[j], centre], { shades: [shades[i], shades[j], (1 + low) / 2] });
  }
  patch.addTo(b, material, options.matrix, options.tint);
}

/** Soft shadow painted on a wall below a lip: strongest at `topY`, gone `drop` metres further down. */
export function lipShade(b: GeometryBatcher, x0: number, x1: number, topY: number, drop: number, z = 0, strength = 0.4): void {
  const patch = new Patch();
  const front = z + 0.004;
  const middle = topY - drop * 0.35;
  patch.face([[x0, middle, front], [x1, middle, front], [x1, topY, front], [x0, topY, front]],
    { alphas: [strength * 0.4, strength * 0.4, strength, strength] });
  patch.face([[x0, topY - drop, front], [x1, topY - drop, front], [x1, middle, front], [x0, middle, front]],
    { alphas: [0, 0, strength * 0.4, strength * 0.4] });
  patch.addTo(b, 'contact');
}

/** One-sided contact shadow on the floor: strongest along `z`, fading out `reach` metres towards +z. */
export function floorFade(b: GeometryBatcher, x0: number, x1: number, z: number, reach: number, strength: number): void {
  const patch = new Patch();
  const y = 0.012;
  const middle = z + reach * 0.35, end = z + reach;
  patch.face([[x0, y, middle], [x1, y, middle], [x1, y, z], [x0, y, z]], { alphas: [strength * 0.42, strength * 0.42, strength, strength] });
  patch.face([[x0, y, end], [x1, y, end], [x1, y, middle], [x0, y, middle]], { alphas: [0, 0, strength * 0.42, strength * 0.42] });
  patch.addTo(b, 'contact');
}

/** Contact shadow for things on feet: the soft rim plus the dark floor underneath. */
export function standingShade(b: GeometryBatcher, cx: number, cz: number, w: number, d: number, strength = 0.5, spread = 0.55): void {
  b.contact(cx, 0, cz, w, d, { strength, spread });
  const patch = new Patch();
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  patch.face([[x0, 0.012, z1], [x1, 0.012, z1], [x1, 0.012, z0], [x0, 0.012, z0]], { alphas: [strength, strength, strength, strength] });
  patch.addTo(b, 'contact');
}

/** Pipe through a list of points with rounded bends. */
export function bentPipe(
  b: GeometryBatcher, material: MaterialKey, points: ReadonlyArray<THREE.Vector3Like>, radius: number,
  options: { segments?: number; bend?: number; tint?: THREE.ColorRepresentation; caps?: boolean } = {},
): void {
  const path = points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
  const segments = options.segments ?? 10;
  const bend = options.bend ?? radius * 2.4;
  let cursor = path[0];
  for (let i = 1; i < path.length; i++) {
    const corner = path[i];
    const incoming = corner.clone().sub(path[i - 1]);
    if (i === path.length - 1) {
      b.rod(material, cursor, corner, radius, { segments, tint: options.tint, caps: options.caps ?? true });
      break;
    }
    const outgoing = path[i + 1].clone().sub(corner);
    const cut = Math.min(bend, incoming.length() * 0.45, outgoing.length() * 0.45);
    const start = corner.clone().addScaledVector(incoming.normalize(), -cut);
    const end = corner.clone().addScaledVector(outgoing.normalize(), cut);
    b.rod(material, cursor, start, radius, { segments, tint: options.tint, caps: i === 1 && (options.caps ?? true) });
    const elbow = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, corner, end), 5, radius, segments);
    b.add(material, elbow, undefined, options.tint);
    elbow.dispose();
    cursor = end;
  }
}

/** Surface of revolution about the y axis. Profile points are [radius, y], from bottom to top on the outside. */
export function lathe(
  b: GeometryBatcher, material: MaterialKey, cx: number, cy: number, cz: number, profile: Point2[], segments = 20,
  tint?: THREE.ColorRepresentation,
): void {
  const geometry = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segments);
  const uv = geometry.getAttribute('uv') as THREE.BufferAttribute;
  const position = geometry.getAttribute('position');
  const around = Math.max(...profile.map(([r]) => r)) * Math.PI * 2;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * around, position.getY(i));
  b.add(material, geometry, new THREE.Matrix4().makeTranslation(cx, cy, cz), tint);
  geometry.dispose();
}

/** Axial fan lying flat with its guard on top at `y + height`. */
export function fan(b: GeometryBatcher, cx: number, y: number, cz: number, radius: number, height: number, turn = 0): void {
  const segments = radius > 0.55 ? 24 : radius > 0.35 ? 18 : 14;
  const inner = radius - 0.035;
  lathe(b, 'metal', cx, y, cz, [[radius, 0], [radius, height], [inner, height], [inner, 0]], segments);
  plate(b, 'dark', disc(cx, -cz, inner, segments), y, 0.004, { matrix: FLOOR, sides: false, tint: 0x8a8f96 });

  const blades = new Patch();
  const bladeCount = 5;
  const low = height * 0.12, high = height * 0.72;
  for (let i = 0; i < bladeCount; i++) {
    const angle = turn + (i / bladeCount) * Math.PI * 2;
    const at = (r: number, offset: number, h: number): Vec3 => [cx + Math.cos(angle + offset) * r, y + h, cz + Math.sin(angle + offset) * r];
    const root = inner * 0.24, tip = inner * 0.94;
    blades.face([at(root, 0.75, low), at(tip, 0.62, low), at(tip, -0.1, high), at(root, -0.35, high)],
      { normals: Array(4).fill([0, 1, 0]) as Vec3[], shades: [0.55, 0.65, 1.25, 1] });
  }
  blades.addTo(b, 'metal', undefined, 0x7f8890);
  b.rod('metal', { x: cx, y, z: cz }, { x: cx, y: y + height * 0.9, z: cz }, inner * 0.26, { segments: 10, tint: SHADED_METAL });

  // Wire guard: concentric rings carried by spokes.
  const guard = new Patch();
  const wire = Math.max(0.005, radius * 0.012);
  const top = y + height;
  const up: Vec3[] = Array(4).fill([0, 1, 0]) as Vec3[];
  for (const fraction of [0.45, 0.72]) {
    const r = inner * fraction;
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2, c = ((i + 1) / segments) * Math.PI * 2;
      const at = (angle: number, rr: number): Vec3 => [cx + Math.cos(angle) * rr, top, cz + Math.sin(angle) * rr];
      guard.face([at(a, r - wire), at(c, r - wire), at(c, r + wire), at(a, r + wire)], { normals: up });
    }
  }
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.2;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    const at = (r: number, side: number): Vec3 => [cx + dx * r - dz * side * wire, top - 0.003, cz + dz * r + dx * side * wire];
    guard.face([at(0, -1), at(inner, -1), at(inner, 1), at(0, 1)], { normals: up });
  }
  guard.addTo(b, 'metal');
}

/** Hexagonal bolt head on a plate, pointing up. */
export function bolt(b: GeometryBatcher, material: MaterialKey, x: number, y: number, z: number, radius = 0.022, tint?: THREE.ColorRepresentation): void {
  const top = y + radius * 0.9;
  const head = new Patch();
  const corners = disc(x, z, radius, 6);
  corners.forEach(([ax, az], i) => {
    const [cx, cz] = corners[(i + 1) % 6];
    head.face([[ax, y, az], [cx, y, cz], [cx, top, cz], [ax, top, az]], { normals: Array(4).fill([(ax + cx) / 2 - x, 0, (az + cz) / 2 - z]) as Vec3[] });
  });
  head.face(corners.map(([ax, az]): Vec3 => [ax, top, az]), { normals: Array(6).fill([0, 1, 0]) as Vec3[] });
  head.addTo(b, material, undefined, tint);
}

/**
 * A spot in the middle of a plain pane of the window texture. The texture is
 * drawn at storey scale, so on small glazing its blinds would look like dirt.
 */
export function plainPane(index: number): Point2 {
  return [PANE_WIDTH * ((index % 8) + 0.5), 0.35];
}

/** Evenly spaced positions covering `length` with gaps no wider than `spacing`, both ends included. */
export function spread(length: number, spacing: number): number[] {
  const gaps = Math.max(1, Math.ceil(length / spacing - 0.01));
  return Array.from({ length: gaps + 1 }, (_, i) => -length / 2 + (i * length) / gaps);
}

/** Deterministic 0..1 noise for small variations. */
export function hash(seed: number): number {
  const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
