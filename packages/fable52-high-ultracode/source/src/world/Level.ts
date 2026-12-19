/**
 * Builds the visible meshes for a LevelLayout.
 *
 * The layout is pure data (axis-aligned boxes plus a small set of decorations).
 * This file turns every box STYLE into designed geometry - roof slabs with an
 * edge trim, facades, railings, ribbed ducts, AC units, framed glass - whose
 * outer extent always equals the collision box, and merges everything by
 * material, so a level with hundreds of boxes is a few dozen draw calls.
 *
 * Only a handful of things are dynamic: fan rotors, beacons, checkpoint pads
 * and the finish marker. They are instanced and animated in `update`.
 */
import * as THREE from 'three';
import { PALETTE, SUN_DIRECTION } from '../core/constants';
import type { BoxStyle, DecorItem, FacadeKind, LevelBox, LevelLayout, MaterialKey, TriggerBox, Vec3Like, Vec3Tuple } from '../core/types';
import { facadeBays, facadeFloors } from './Materials';
import type { MaterialLibrary } from './Materials';

type V3 = readonly [number, number, number];

// Box face indices / bit masks.
const FACE_PX = 0;
const FACE_NX = 1;
const FACE_PY = 2;
const FACE_NY = 3;
const FACE_PZ = 4;
const FACE_NZ = 5;
const SIDE_FACES = [FACE_PX, FACE_NX, FACE_PZ, FACE_NZ] as const;
const ALL_FACES = [FACE_PX, FACE_NX, FACE_PY, FACE_NY, FACE_PZ, FACE_NZ] as const;

/** Floor decals float this far above their surface (plus polygon offset in the material). */
const DECAL_LIFT = 0.012;
/**
 * Box styles whose mesh is the plain closed box: only these can hide a face of a
 * neighbouring box (see `coveredFaces`).
 */
const SOLID_STYLES: ReadonlySet<BoxStyle> = new Set<BoxStyle>(['plain', 'roof', 'building']);
/** Height above its floor of the shadow-only underside of a box standing on a roof (see `addShadowFloor`). */
const SHADOW_FLOOR_LIFT = 0.08;
/** ...and how far that underside stays away from the sunlit sides of the box. */
const SHADOW_FLOOR_INSET = 0.1;
/** Pipes are never drawn thinner than this: a slimmer one breaks into dashes at a distance. */
const MIN_PIPE_RADIUS = 0.12;
/** Wall-run bands and other wall plates stand this far proud of the facade behind them. */
const WALL_PLATE_DEPTH = 0.02;
/** Fans further than this from the player are not animated. */
const FAN_ANIMATION_RANGE = 120;

const MATERIAL_COLORS: Record<MaterialKey, number> = {
  white: PALETTE.white,
  panel: PALETTE.panel,
  concrete: PALETTE.concrete,
  gray: PALETTE.gray,
  dark: PALETTE.dark,
  metal: PALETTE.metal,
  red: PALETTE.red,
  glass: PALETTE.glass,
};

// ---------------------------------------------------------------------------
// Geometry batching
// ---------------------------------------------------------------------------

/** Growing vertex / index lists for everything that shares one material. */
class Batch {
  readonly positions: number[] = [];
  readonly normals: number[] = [];
  readonly uvs: number[] = [];
  readonly indices: number[] = [];
  vertexCount = 0;

  toGeometry(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geometry.setIndex(this.vertexCount > 65535 ? new THREE.Uint32BufferAttribute(this.indices, 1) : new THREE.Uint16BufferAttribute(this.indices, 1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** One face of an axis-aligned box: origin corner plus two edge directions (u x v = outward normal). */
interface FaceFrame {
  origin: V3;
  uDir: V3;
  vDir: V3;
  uLength: number;
  vLength: number;
  /** World-anchored texture coordinates (meters) at the origin corner. */
  u0: number;
  v0: number;
}

function faceFrame(min: V3, max: V3, face: number): FaceFrame {
  const sizeX = max[0] - min[0];
  const sizeY = max[1] - min[1];
  const sizeZ = max[2] - min[2];
  switch (face) {
    case FACE_PX:
      return { origin: [max[0], min[1], max[2]], uDir: [0, 0, -1], vDir: [0, 1, 0], uLength: sizeZ, vLength: sizeY, u0: -max[2], v0: min[1] };
    case FACE_NX:
      return { origin: [min[0], min[1], min[2]], uDir: [0, 0, 1], vDir: [0, 1, 0], uLength: sizeZ, vLength: sizeY, u0: min[2], v0: min[1] };
    case FACE_PY:
      return { origin: [min[0], max[1], max[2]], uDir: [1, 0, 0], vDir: [0, 0, -1], uLength: sizeX, vLength: sizeZ, u0: min[0], v0: -max[2] };
    case FACE_NY:
      return { origin: [min[0], min[1], min[2]], uDir: [1, 0, 0], vDir: [0, 0, 1], uLength: sizeX, vLength: sizeZ, u0: min[0], v0: min[2] };
    case FACE_PZ:
      return { origin: [min[0], min[1], max[2]], uDir: [1, 0, 0], vDir: [0, 1, 0], uLength: sizeX, vLength: sizeY, u0: min[0], v0: min[1] };
    default:
      return { origin: [max[0], min[1], min[2]], uDir: [-1, 0, 0], vDir: [0, 1, 0], uLength: sizeX, vLength: sizeY, u0: -max[0], v0: min[1] };
  }
}

/**
 * Collects geometry into named buckets (one per material). All primitives emit
 * positions, normals and UVs in meters; an optional rigid `transform` is
 * applied to everything that is added while it is set (used for the crane).
 */
class MeshBuilder {
  readonly batches = new Map<string, Batch>();
  transform: THREE.Matrix4 | null = null;
  private readonly point = new THREE.Vector3();
  private readonly direction = new THREE.Vector3();

  private batch(bucket: string): Batch {
    let batch = this.batches.get(bucket);
    if (!batch) {
      batch = new Batch();
      this.batches.set(bucket, batch);
    }
    return batch;
  }

  private vertex(batch: Batch, x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number {
    if (this.transform) {
      const p = this.point.set(x, y, z).applyMatrix4(this.transform);
      const n = this.direction.set(nx, ny, nz).transformDirection(this.transform);
      batch.positions.push(p.x, p.y, p.z);
      batch.normals.push(n.x, n.y, n.z);
    } else {
      batch.positions.push(x, y, z);
      batch.normals.push(nx, ny, nz);
    }
    batch.uvs.push(u, v);
    return batch.vertexCount++;
  }

  /**
   * A rectangle spanned by two perpendicular unit directions. The front side
   * faces uDir x vDir. UVs start at (u0, v0) and advance by the given scales
   * per meter (1 = UVs in meters).
   */
  rect(bucket: string, origin: V3, uDir: V3, uLength: number, vDir: V3, vLength: number, u0 = 0, v0 = 0, uScale = 1, vScale = 1): void {
    if (uLength <= 1e-5 || vLength <= 1e-5) return;
    const batch = this.batch(bucket);
    const nx = uDir[1] * vDir[2] - uDir[2] * vDir[1];
    const ny = uDir[2] * vDir[0] - uDir[0] * vDir[2];
    const nz = uDir[0] * vDir[1] - uDir[1] * vDir[0];
    const ux = uDir[0] * uLength;
    const uy = uDir[1] * uLength;
    const uz = uDir[2] * uLength;
    const vx = vDir[0] * vLength;
    const vy = vDir[1] * vLength;
    const vz = vDir[2] * vLength;
    const u1 = u0 + uLength * uScale;
    const v1 = v0 + vLength * vScale;
    const a = this.vertex(batch, origin[0], origin[1], origin[2], nx, ny, nz, u0, v0);
    const b = this.vertex(batch, origin[0] + ux, origin[1] + uy, origin[2] + uz, nx, ny, nz, u1, v0);
    const c = this.vertex(batch, origin[0] + ux + vx, origin[1] + uy + vy, origin[2] + uz + vz, nx, ny, nz, u1, v1);
    const d = this.vertex(batch, origin[0] + vx, origin[1] + vy, origin[2] + vz, nx, ny, nz, u0, v1);
    batch.indices.push(a, b, c, a, c, d);
  }

  /** One face of an axis-aligned box, with world-anchored UVs in meters. */
  boxFace(bucket: string, min: V3, max: V3, face: number): void {
    const f = faceFrame(min, max, face);
    this.rect(bucket, f.origin, f.uDir, f.uLength, f.vDir, f.vLength, f.u0, f.v0);
  }

  /** An axis-aligned box (all faces, or only the listed ones). */
  box(bucket: string, min: V3, max: V3, faces: readonly number[] = ALL_FACES): void {
    for (const face of faces) this.boxFace(bucket, min, max, face);
  }

  /**
   * A box face split into a border (frame bucket) and an inner panel (inner
   * bucket). The pieces are coplanar and do not overlap, so there is no
   * z-fighting and the face stays exactly on the box.
   * Border widths are given along the face's u (left / right) and v (bottom / top) axes.
   */
  framedBoxFace(
    frameBucket: string,
    innerBucket: string,
    min: V3,
    max: V3,
    face: number,
    left: number,
    right: number,
    bottom: number,
    top: number,
    worldAnchoredInner = false,
  ): void {
    const f = faceFrame(min, max, face);
    const innerU = f.uLength - left - right;
    const innerV = f.vLength - bottom - top;
    if (innerU <= 0.02 || innerV <= 0.02) {
      this.rect(frameBucket, f.origin, f.uDir, f.uLength, f.vDir, f.vLength, f.u0, f.v0);
      return;
    }
    const at = (u: number, v: number): V3 => [
      f.origin[0] + f.uDir[0] * u + f.vDir[0] * v,
      f.origin[1] + f.uDir[1] * u + f.vDir[1] * v,
      f.origin[2] + f.uDir[2] * u + f.vDir[2] * v,
    ];
    // Bottom and top strips span the full width; left and right fill the gap between them.
    this.rect(frameBucket, at(0, 0), f.uDir, f.uLength, f.vDir, bottom, f.u0, f.v0);
    this.rect(frameBucket, at(0, f.vLength - top), f.uDir, f.uLength, f.vDir, top, f.u0, f.v0 + f.vLength - top);
    this.rect(frameBucket, at(0, bottom), f.uDir, left, f.vDir, innerV, f.u0, f.v0 + bottom);
    this.rect(frameBucket, at(f.uLength - right, bottom), f.uDir, right, f.vDir, innerV, f.u0 + f.uLength - right, f.v0 + bottom);
    // Inner panel: local UVs so a louvre texture starts at the panel edge, or the same
    // world-anchored UVs as the border so a surface pattern continues across boxes.
    if (worldAnchoredInner) this.rect(innerBucket, at(left, bottom), f.uDir, innerU, f.vDir, innerV, f.u0 + left, f.v0 + bottom);
    else this.rect(innerBucket, at(left, bottom), f.uDir, innerU, f.vDir, innerV, 0, 0);
  }

  /** A box with arbitrary orientation: centre, three unit axes and half sizes along them. */
  orientedBox(bucket: string, center: V3, axisX: V3, axisY: V3, axisZ: V3, halfX: number, halfY: number, halfZ: number): void {
    const corner = (sx: number, sy: number, sz: number): V3 => [
      center[0] + axisX[0] * halfX * sx + axisY[0] * halfY * sy + axisZ[0] * halfZ * sz,
      center[1] + axisX[1] * halfX * sx + axisY[1] * halfY * sy + axisZ[1] * halfZ * sz,
      center[2] + axisX[2] * halfX * sx + axisY[2] * halfY * sy + axisZ[2] * halfZ * sz,
    ];
    const negate = (v: V3): V3 => [-v[0], -v[1], -v[2]];
    const sizeX = halfX * 2;
    const sizeY = halfY * 2;
    const sizeZ = halfZ * 2;
    this.rect(bucket, corner(1, -1, 1), negate(axisZ), sizeZ, axisY, sizeY); // +X
    this.rect(bucket, corner(-1, -1, -1), axisZ, sizeZ, axisY, sizeY); // -X
    this.rect(bucket, corner(-1, 1, 1), axisX, sizeX, negate(axisZ), sizeZ); // +Y
    this.rect(bucket, corner(-1, -1, -1), axisX, sizeX, axisZ, sizeZ); // -Y
    this.rect(bucket, corner(-1, -1, 1), axisX, sizeX, axisY, sizeY); // +Z
    this.rect(bucket, corner(1, -1, -1), negate(axisX), sizeX, axisY, sizeY); // -Z
  }

  /** A square-section bar from `from` to `to` (lattice members, cables, arms). */
  beam(bucket: string, from: V3, to: V3, thickness: number, depth = thickness): void {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-5) return;
    const axisY: V3 = [dx / length, dy / length, dz / length];
    // Any vector not parallel to the bar gives a stable side axis.
    const reference: V3 = Math.abs(axisY[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    let ax = reference[1] * axisY[2] - reference[2] * axisY[1];
    let ay = reference[2] * axisY[0] - reference[0] * axisY[2];
    let az = reference[0] * axisY[1] - reference[1] * axisY[0];
    const al = Math.hypot(ax, ay, az);
    ax /= al;
    ay /= al;
    az /= al;
    const axisX: V3 = [ax, ay, az];
    const axisZ: V3 = [
      axisX[1] * axisY[2] - axisX[2] * axisY[1],
      axisX[2] * axisY[0] - axisX[0] * axisY[2],
      axisX[0] * axisY[1] - axisX[1] * axisY[0],
    ];
    const center: V3 = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2];
    this.orientedBox(bucket, center, axisX, axisY, axisZ, thickness / 2, length / 2, depth / 2);
  }

  /** A smooth cylinder between two points, optionally capped. */
  cylinder(bucket: string, from: V3, to: V3, radius: number, segments: number, capStart = true, capEnd = true): void {
    const batch = this.batch(bucket);
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dz = to[2] - from[2];
    const length = Math.hypot(dx, dy, dz);
    if (length < 1e-5 || radius <= 0) return;
    const axis: V3 = [dx / length, dy / length, dz / length];
    const reference: V3 = Math.abs(axis[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
    let sx = reference[1] * axis[2] - reference[2] * axis[1];
    let sy = reference[2] * axis[0] - reference[0] * axis[2];
    let sz = reference[0] * axis[1] - reference[1] * axis[0];
    const sl = Math.hypot(sx, sy, sz);
    sx /= sl;
    sy /= sl;
    sz /= sl;
    // Second radial axis = axis x side, so (side, tangent, axis) is a right-handed frame.
    const tx = axis[1] * sz - axis[2] * sy;
    const ty = axis[2] * sx - axis[0] * sz;
    const tz = axis[0] * sy - axis[1] * sx;

    const ringStart: number[] = [];
    const ringEnd: number[] = [];
    const circumference = Math.PI * 2 * radius;
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      const nx = sx * c + tx * s;
      const ny = sy * c + ty * s;
      const nz = sz * c + tz * s;
      const u = (i / segments) * circumference;
      ringStart.push(this.vertex(batch, from[0] + nx * radius, from[1] + ny * radius, from[2] + nz * radius, nx, ny, nz, u, 0));
      ringEnd.push(this.vertex(batch, to[0] + nx * radius, to[1] + ny * radius, to[2] + nz * radius, nx, ny, nz, u, length));
    }
    for (let i = 0; i < segments; i++) {
      // Wound so the outside is the front: (side, tangent, axis) is right-handed.
      batch.indices.push(ringStart[i]!, ringStart[i + 1]!, ringEnd[i + 1]!, ringStart[i]!, ringEnd[i + 1]!, ringEnd[i]!);
    }
    const cap = (center: V3, direction: number): void => {
      const nx = axis[0] * direction;
      const ny = axis[1] * direction;
      const nz = axis[2] * direction;
      const hub = this.vertex(batch, center[0], center[1], center[2], nx, ny, nz, 0, 0);
      const rim: number[] = [];
      for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * Math.PI * 2;
        const c = Math.cos(angle) * radius;
        const s = Math.sin(angle) * radius;
        rim.push(this.vertex(batch, center[0] + sx * c + tx * s, center[1] + sy * c + ty * s, center[2] + sz * c + tz * s, nx, ny, nz, c, s));
      }
      for (let i = 0; i < segments; i++) {
        if (direction > 0) batch.indices.push(hub, rim[i]!, rim[i + 1]!);
        else batch.indices.push(hub, rim[i + 1]!, rim[i]!);
      }
    };
    if (capStart) cap(from, -1);
    if (capEnd) cap(to, 1);
  }

  /** A flat ring (or disc when innerRadius is 0) facing +Y. */
  flatRing(bucket: string, center: V3, innerRadius: number, outerRadius: number, segments: number): void {
    const batch = this.batch(bucket);
    const inner: number[] = [];
    const outer: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      inner.push(this.vertex(batch, center[0] + c * innerRadius, center[1], center[2] + s * innerRadius, 0, 1, 0, c * innerRadius, s * innerRadius));
      outer.push(this.vertex(batch, center[0] + c * outerRadius, center[1], center[2] + s * outerRadius, 0, 1, 0, c * outerRadius, s * outerRadius));
    }
    for (let i = 0; i < segments; i++) {
      batch.indices.push(inner[i]!, inner[i + 1]!, outer[i + 1]!, inner[i]!, outer[i + 1]!, outer[i]!);
    }
  }

  /** An upright open tube with wall thickness: outer wall, inner wall and the top rim (fan shrouds). */
  shroud(bucket: string, center: V3, innerRadius: number, outerRadius: number, height: number, segments: number): void {
    const batch = this.batch(bucket);
    const [cx, cy, cz] = center;
    const top = cy + height;
    for (let i = 0; i < segments; i++) {
      const a0 = (i / segments) * Math.PI * 2;
      const a1 = ((i + 1) / segments) * Math.PI * 2;
      const c0 = Math.cos(a0);
      const s0 = Math.sin(a0);
      const c1 = Math.cos(a1);
      const s1 = Math.sin(a1);
      // Outer wall (faces outwards).
      const o0 = this.vertex(batch, cx + c0 * outerRadius, cy, cz + s0 * outerRadius, c0, 0, s0, 0, 0);
      const o1 = this.vertex(batch, cx + c1 * outerRadius, cy, cz + s1 * outerRadius, c1, 0, s1, 0, 0);
      const o2 = this.vertex(batch, cx + c1 * outerRadius, top, cz + s1 * outerRadius, c1, 0, s1, 0, 0);
      const o3 = this.vertex(batch, cx + c0 * outerRadius, top, cz + s0 * outerRadius, c0, 0, s0, 0, 0);
      batch.indices.push(o0, o2, o1, o0, o3, o2);
      // Inner wall (faces the axis).
      const i0 = this.vertex(batch, cx + c0 * innerRadius, cy, cz + s0 * innerRadius, -c0, 0, -s0, 0, 0);
      const i1 = this.vertex(batch, cx + c1 * innerRadius, cy, cz + s1 * innerRadius, -c1, 0, -s1, 0, 0);
      const i2 = this.vertex(batch, cx + c1 * innerRadius, top, cz + s1 * innerRadius, -c1, 0, -s1, 0, 0);
      const i3 = this.vertex(batch, cx + c0 * innerRadius, top, cz + s0 * innerRadius, -c0, 0, -s0, 0, 0);
      batch.indices.push(i0, i1, i2, i0, i2, i3);
      // Top rim.
      const r0 = this.vertex(batch, cx + c0 * innerRadius, top, cz + s0 * innerRadius, 0, 1, 0, 0, 0);
      const r1 = this.vertex(batch, cx + c1 * innerRadius, top, cz + s1 * innerRadius, 0, 1, 0, 0, 0);
      const r2 = this.vertex(batch, cx + c1 * outerRadius, top, cz + s1 * outerRadius, 0, 1, 0, 0, 0);
      const r3 = this.vertex(batch, cx + c0 * outerRadius, top, cz + s0 * outerRadius, 0, 1, 0, 0, 0);
      batch.indices.push(r0, r1, r2, r0, r2, r3);
    }
  }

  /**
   * A flat convex polygon facing +Y. Points are (x, z) pairs in any winding;
   * the triangle fan is flipped as needed so the front faces up.
   */
  flatPolygon(bucket: string, y: number, points: ReadonlyArray<readonly [number, number]>): void {
    if (points.length < 3) return;
    const batch = this.batch(bucket);
    // Signed area in the XZ plane: positive means the fan would face -Y.
    let area = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i]!;
      const q = points[(i + 1) % points.length]!;
      area += p[0] * q[1] - q[0] * p[1];
    }
    const indices = points.map((p) => this.vertex(batch, p[0], y, p[1], 0, 1, 0, p[0], p[1]));
    for (let i = 1; i < points.length - 1; i++) {
      if (area > 0) batch.indices.push(indices[0]!, indices[i + 1]!, indices[i]!);
      else batch.indices.push(indices[0]!, indices[i]!, indices[i + 1]!);
    }
  }
}

// ---------------------------------------------------------------------------
// Glow shaders (beacons, finish marker)
// ---------------------------------------------------------------------------

const GLOW_VERTEX = /* glsl */ `
attribute vec2 glow;      // x: 0 = soft column, 1 = floor glow disc, 2 = light curtain; y: 0..1 falloff coordinate
varying vec2 vGlow;
varying vec3 vTint;
varying vec3 vViewNormal;
varying vec3 vViewPosition;

void main() {
  vGlow = glow;
  vec4 local = vec4( position, 1.0 );
  vec3 localNormal = normal;
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
    localNormal = mat3( instanceMatrix ) * localNormal;
  #endif
  #ifdef USE_INSTANCING_COLOR
    vTint = instanceColor;
  #else
    vTint = vec3( 1.0 );
  #endif
  vec4 viewPosition = modelViewMatrix * local;
  vViewNormal = normalize( normalMatrix * localNormal );
  vViewPosition = viewPosition.xyz;
  gl_Position = projectionMatrix * viewPosition;
}
`;

const GLOW_FRAGMENT = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uTime;
varying vec2 vGlow;
varying vec3 vTint;
varying vec3 vViewNormal;
varying vec3 vViewPosition;

#include <common>

void main() {
  float alpha;
  // Clamped: with multisampling a varying can overshoot at triangle edges, and pow() of a negative is undefined.
  float falloff = clamp( 1.0 - vGlow.y, 0.0, 1.0 );
  if ( vGlow.x < 0.5 ) {
    // Column of light: brightest at the base, fading upwards, soft at the silhouette.
    float facing = abs( dot( normalize( vViewNormal ), normalize( vViewPosition ) ) );
    alpha = pow( falloff, 1.6 ) * facing * facing * 0.6;
  } else if ( vGlow.x < 1.5 ) {
    // Pool of light on the floor.
    alpha = pow( falloff, 2.2 ) * 0.55;
  } else {
    // Light curtain: a thin sheet that fades out quickly above the floor, with slow bands of
    // light drifting up. Kept faint: red blended over white roofs and sky turns pink.
    float rise = pow( falloff, 3.0 );
    float bands = 0.7 + 0.3 * sin( vGlow.y * 26.0 - uTime * 3.2 );
    alpha = rise * bands * 0.42;
  }
  gl_FragColor = vec4( uColor * vTint * uIntensity, alpha );
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

// ---------------------------------------------------------------------------
// Small pure helpers
// ---------------------------------------------------------------------------

/** Material used for the edge trim around a roof surface of the given material. */
function roofTrimKey(mat: MaterialKey): MaterialKey {
  if (mat === 'white' || mat === 'panel') return 'concrete';
  if (mat === 'concrete') return 'gray';
  return mat;
}

/** Frame / post material for glass or railing parts whose box material is 'glass'. */
function frameKey(mat: MaterialKey): MaterialKey {
  return mat === 'glass' ? 'metal' : mat;
}

/** Converts a mutable 3-element array back to a tuple. */
function toV3(values: readonly number[]): V3 {
  return [values[0]!, values[1]!, values[2]!];
}

/**
 * Lowest and highest walkable roof surface of a layout (falls back to the
 * start spawn height when a layout has no 'roof' boxes).
 */
export function roofHeightRange(layout: LevelLayout): { low: number; high: number } {
  let low = Infinity;
  let high = -Infinity;
  for (const box of layout.boxes) {
    if (box.style !== 'roof') continue;
    low = Math.min(low, box.max[1]);
    high = Math.max(high, box.max[1]);
  }
  if (low === Infinity) {
    const fallback = layout.checkpoints[0]?.spawn.position[1] ?? layout.streetY + 60;
    return { low: fallback, high: fallback };
  }
  return { low, high };
}

/**
 * For each of the six faces of `box`: true when the solid boxes lying directly against it
 * (or around it) cover it completely between them, so the face can never be seen.
 *
 * Such faces are not just wasted triangles. Seen edge-on, the slope-scaled depth offset of
 * the surface materials pulls a hidden horizontal face through whatever stands a few
 * centimetres in front of it (a pale hairline across a red wall panel), and in the sun's
 * depth map a hidden face that is coplanar with the surface it rests on z-fights with that
 * surface (a comb of light and dark teeth along the foot of every wall).
 */
function coveredFaces(box: LevelBox, solids: readonly LevelBox[]): boolean[] {
  const eps = 1e-4;
  const covered = [false, false, false, false, false, false];
  for (const face of ALL_FACES) {
    const axis = face >> 1;
    const positive = (face & 1) === 0;
    const plane = positive ? box.max[axis]! : box.min[axis]!;
    const b = (axis + 1) % 3;
    const c = (axis + 2) % 3;
    // The part of the face each neighbour hides: [b0, b1, c0, c1].
    const patches: Array<readonly [number, number, number, number]> = [];
    for (const other of solids) {
      if (other === box) continue;
      // `other` must have volume on the outer side of the face plane, starting at or before it.
      if (positive ? other.min[axis]! > plane + eps || other.max[axis]! <= plane + eps : other.max[axis]! < plane - eps || other.min[axis]! >= plane - eps) continue;
      const b0 = Math.max(other.min[b]!, box.min[b]!);
      const b1 = Math.min(other.max[b]!, box.max[b]!);
      const c0 = Math.max(other.min[c]!, box.min[c]!);
      const c1 = Math.min(other.max[c]!, box.max[c]!);
      if (b1 - b0 > eps && c1 - c0 > eps) patches.push([b0, b1, c0, c1]);
    }
    if (patches.length === 0) continue;
    // Exact test: cut the face along every patch edge and look for a cell no patch contains.
    const cuts = (lo: number, hi: number, from: 0 | 2): number[] => {
      const values = [lo, hi];
      for (const patch of patches) values.push(patch[from], patch[from + 1]!);
      return values.sort((p, q) => p - q);
    };
    const bCuts = cuts(box.min[b]!, box.max[b]!, 0);
    const cCuts = cuts(box.min[c]!, box.max[c]!, 2);
    let open = false;
    for (let i = 0; i + 1 < bCuts.length && !open; i++) {
      if (bCuts[i + 1]! - bCuts[i]! <= eps) continue;
      const bMid = (bCuts[i]! + bCuts[i + 1]!) / 2;
      for (let j = 0; j + 1 < cCuts.length && !open; j++) {
        if (cCuts[j + 1]! - cCuts[j]! <= eps) continue;
        const cMid = (cCuts[j]! + cCuts[j + 1]!) / 2;
        open = !patches.some((patch) => bMid > patch[0] && bMid < patch[1] && cMid > patch[2] && cMid < patch[3]);
      }
    }
    covered[face] = !open;
  }
  return covered;
}

const NOT_COVERED: readonly boolean[] = [false, false, false, false, false, false];

/** Horizontal distance from a point to a trigger box footprint (0 when inside). */
function distanceToFootprint(x: number, z: number, box: TriggerBox): number {
  const dx = Math.max(box.min[0] - x, 0, x - box.max[0]);
  const dz = Math.max(box.min[2] - z, 0, z - box.max[2]);
  return Math.hypot(dx, dz);
}

/**
 * Height of the walkable surface under (x, z): the highest collidable box top
 * that is not above `maxY`. Falls back to `fallback` over a gap.
 */
function floorHeightAt(boxes: readonly LevelBox[], x: number, z: number, maxY: number, fallback: number): number {
  let best = -Infinity;
  for (const box of boxes) {
    if (box.collide === false) continue;
    if (x < box.min[0] || x > box.max[0] || z < box.min[2] || z > box.max[2]) continue;
    const top = box.max[1];
    if (top <= maxY && top > best) best = top;
  }
  return best === -Infinity ? fallback : best;
}

interface FanInstance {
  x: number;
  y: number;
  z: number;
  radius: number;
  speed: number;
  phase: number;
}

interface BeaconInstance {
  x: number;
  y: number;
  z: number;
  height: number;
  color: THREE.Color;
  /** Checkpoint this beacon marks, -1 when it is a free-standing / finish beacon. */
  checkpoint: number;
  phase: number;
}

interface CheckpointPad {
  index: number;
  x: number;
  y: number;
  z: number;
}

// ---------------------------------------------------------------------------
// Level
// ---------------------------------------------------------------------------

export class Level {
  /** Everything visible of the level. Add it to the scene. */
  readonly group = new THREE.Group();

  private readonly materials: MaterialLibrary;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly ownedMaterials: THREE.Material[] = [];

  private readonly fans: FanInstance[] = [];
  private fanMesh: THREE.InstancedMesh | null = null;

  private readonly beacons: BeaconInstance[] = [];
  private beaconCores: THREE.InstancedMesh | null = null;
  private beaconGlows: THREE.InstancedMesh | null = null;

  private readonly pads: CheckpointPad[] = [];
  private padMesh: THREE.InstancedMesh | null = null;
  private padPulseMesh: THREE.Mesh | null = null;
  private padPulseMaterial: THREE.MeshBasicMaterial | null = null;
  private padPulseTime = -1;

  private finishMaterial: THREE.ShaderMaterial | null = null;

  /** Layout boxes drawn as plain closed boxes (they can hide faces of their neighbours). */
  private solids: readonly LevelBox[] = [];
  private readonly boxesByName = new Map<string, LevelBox>();

  private activeCheckpoint = 0;
  private readonly matrix = new THREE.Matrix4();
  private readonly quaternion = new THREE.Quaternion();
  private readonly position = new THREE.Vector3();
  private readonly scale = new THREE.Vector3();
  private readonly color = new THREE.Color();
  private static readonly UP = new THREE.Vector3(0, 1, 0);
  private static readonly PENDING_COLOR = new THREE.Color(PALETTE.red);
  private static readonly REACHED_COLOR = new THREE.Color(0xbfe0ff);

  constructor(layout: LevelLayout, materials: MaterialLibrary) {
    this.materials = materials;
    this.group.name = `level:${layout.name}`;

    this.solids = layout.boxes.filter((box) => SOLID_STYLES.has(box.style));
    for (const box of layout.boxes) if (box.name) this.boxesByName.set(box.name, box);

    const builder = new MeshBuilder();
    for (const box of layout.boxes) this.addBox(builder, box, layout.streetY);
    this.addWallRunBands(builder, layout);
    for (const item of layout.decor) this.addDecor(builder, item, layout);
    this.addFinishOutline(builder, layout);
    this.createStaticMeshes(builder);

    this.createFans();
    this.createBeacons();
    this.createCheckpointPads(layout);
    this.createFinishCurtain(layout);
    this.configureHaze(layout);
    this.setActiveCheckpoint(0);
    // Only needed while building.
    this.solids = [];
    this.boxesByName.clear();
  }

  /**
   * Visual feedback for checkpoints: pads (and beacons standing at a
   * checkpoint) are red while still ahead and turn a calm pale blue once
   * reached. Activating a new checkpoint plays a short expanding ring.
   */
  setActiveCheckpoint(index: number): void {
    const advanced = index > this.activeCheckpoint;
    this.activeCheckpoint = index;
    if (this.padMesh) {
      this.pads.forEach((pad, i) => {
        const reached = pad.index <= index;
        this.color.copy(reached ? Level.REACHED_COLOR : Level.PENDING_COLOR).multiplyScalar(reached ? 0.9 : 1.25);
        this.padMesh!.setColorAt(i, this.color);
      });
      if (this.padMesh.instanceColor) this.padMesh.instanceColor.needsUpdate = true;
    }
    const pad = this.pads.find((candidate) => candidate.index === index);
    if (advanced && pad && this.padPulseMesh) {
      this.padPulseMesh.position.set(pad.x, pad.y + DECAL_LIFT * 2, pad.z);
      this.padPulseMesh.visible = true;
      this.padPulseTime = 0;
    }
  }

  /** Animates fan rotors (near the player only), beacons, the checkpoint ring and the finish marker. */
  update(dt: number, elapsed: number, playerPosition: Vec3Like): void {
    // --- Fans ----------------------------------------------------------------
    if (this.fanMesh) {
      const rangeSquared = FAN_ANIMATION_RANGE * FAN_ANIMATION_RANGE;
      let changed = false;
      for (let i = 0; i < this.fans.length; i++) {
        const fan = this.fans[i]!;
        const dx = fan.x - playerPosition.x;
        const dz = fan.z - playerPosition.z;
        if (dx * dx + dz * dz > rangeSquared) continue;
        this.writeFanMatrix(i, fan, elapsed);
        changed = true;
      }
      if (changed) this.fanMesh.instanceMatrix.needsUpdate = true;
    }

    // --- Beacons -------------------------------------------------------------
    if (this.beaconCores && this.beaconGlows) {
      for (let i = 0; i < this.beacons.length; i++) {
        const beacon = this.beacons[i]!;
        const reached = beacon.checkpoint >= 0 && beacon.checkpoint <= this.activeCheckpoint;
        if (reached) {
          // A passed checkpoint calms down: steady, pale, dim.
          this.color.copy(Level.REACHED_COLOR).multiplyScalar(0.55);
          this.beaconGlows.setColorAt(i, this.color);
          this.color.copy(Level.REACHED_COLOR).multiplyScalar(0.9);
          this.beaconCores.setColorAt(i, this.color);
        } else {
          const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.6 + beacon.phase);
          this.color.copy(beacon.color).multiplyScalar(0.85 + 0.4 * pulse);
          this.beaconGlows.setColorAt(i, this.color);
          // The core goes a little over 1.0 so it catches the bloom.
          this.color.copy(beacon.color).multiplyScalar(1.5 + 0.7 * pulse);
          this.beaconCores.setColorAt(i, this.color);
        }
      }
      if (this.beaconCores.instanceColor) this.beaconCores.instanceColor.needsUpdate = true;
      if (this.beaconGlows.instanceColor) this.beaconGlows.instanceColor.needsUpdate = true;
    }

    // --- Checkpoint activation ring -------------------------------------------
    if (this.padPulseMesh && this.padPulseMaterial && this.padPulseTime >= 0) {
      this.padPulseTime += dt;
      const t = this.padPulseTime / 0.9;
      if (t >= 1) {
        this.padPulseTime = -1;
        this.padPulseMesh.visible = false;
      } else {
        const eased = 1 - (1 - t) * (1 - t);
        this.padPulseMesh.scale.setScalar(0.9 + eased * 3.2);
        this.padPulseMaterial.opacity = (1 - t) * 0.9;
      }
    }

    // --- Finish marker ---------------------------------------------------------
    if (this.finishMaterial) {
      this.finishMaterial.uniforms.uTime!.value = elapsed;
      this.finishMaterial.uniforms.uIntensity!.value = 1.0 + 0.25 * Math.sin(elapsed * 3.1);
    }
  }

  dispose(): void {
    this.group.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.ownedMaterials) material.dispose();
    for (const mesh of [this.fanMesh, this.beaconCores, this.beaconGlows, this.padMesh]) mesh?.dispose();
    this.group.clear();
    this.geometries.length = 0;
    this.ownedMaterials.length = 0;
    this.fanMesh = null;
    this.beaconCores = null;
    this.beaconGlows = null;
    this.padMesh = null;
    this.padPulseMesh = null;
    this.padPulseMaterial = null;
    this.finishMaterial = null;
  }

  // -------------------------------------------------------------------------
  // Boxes
  // -------------------------------------------------------------------------

  private addBox(builder: MeshBuilder, box: LevelBox, streetY: number): void {
    const sizeX = box.max[0] - box.min[0];
    const sizeY = box.max[1] - box.min[1];
    const sizeZ = box.max[2] - box.min[2];
    if (sizeX <= 0 || sizeY <= 0 || sizeZ <= 0) return;
    switch (box.style) {
      case 'roof':
        this.addRoof(builder, box, coveredFaces(box, this.solids));
        break;
      case 'building':
        this.addBuilding(builder, box, streetY, coveredFaces(box, this.solids));
        break;
      case 'railing':
        this.addRailing(builder, box);
        break;
      case 'vent': {
        const covered = coveredFaces(box, this.solids);
        this.addVent(builder, box, covered);
        this.addShadowFloor(builder, box, covered);
        break;
      }
      case 'acUnit': {
        const covered = coveredFaces(box, this.solids);
        this.addAcUnit(builder, box, covered);
        this.addShadowFloor(builder, box, covered);
        break;
      }
      case 'glassPanel':
        this.addGlassPanel(builder, box);
        break;
      default: {
        if (this.addDoor(builder, box)) break;
        const covered = coveredFaces(box, this.solids);
        builder.box(`mat:${box.mat}`, box.min, box.max, ALL_FACES.filter((face) => !covered[face]));
        this.addShadowFloor(builder, box, covered);
        break;
      }
    }
  }

  /**
   * Shadow-only underside for a box that stands on a roof.
   *
   * The sun's depth map is drawn from back faces. The real underside of such a box is
   * coplanar with the roof it shadows, so right at the foot of the box the depth test is a
   * coin toss per shadow texel: a comb of sunlit teeth along the shaded side, dark teeth
   * along the sunlit side. That face is hidden anyway and is not drawn (see `coveredFaces`);
   * this one replaces it a little higher up inside the box.
   *  - Along the shaded foot it is clearly in front of the roof (more than the depth range
   *    of the 3x3 shadow filter), so the contact shadow is solid.
   *  - It stays clear of the sunlit sides and well below the top, so a ray of sunlight has
   *    travelled a filter-width into the box before it meets it: the sunlit faces and the
   *    roof in front of them never see it.
   * It lies inside a closed box (never visible) and uses the plain white material, the only
   * surface material without a depth offset.
   */
  private addShadowFloor(builder: MeshBuilder, box: LevelBox, covered: readonly boolean[]): void {
    if (!covered[FACE_NY]) return;
    const { min, max } = box;
    const height = max[1] - min[1];
    const inset = SHADOW_FLOOR_INSET;
    if (height < 0.2 || Math.min(max[0] - min[0], max[2] - min[2]) < inset + 0.15) return;
    const y = min[1] + Math.min(SHADOW_FLOOR_LIFT, height * 0.4);
    const x0 = SUN_DIRECTION[0] < 0 ? min[0] + inset : min[0];
    const x1 = SUN_DIRECTION[0] > 0 ? max[0] - inset : max[0];
    const z0 = SUN_DIRECTION[2] < 0 ? min[2] + inset : min[2];
    const z1 = SUN_DIRECTION[2] > 0 ? max[2] - inset : max[2];
    builder.boxFace('mat:white', [x0, y, z0], [x1, max[1], z1], FACE_NY);
  }

  /**
   * Rooftop slab: the bright walkable surface with a slightly darker coping
   * band running around its edge and down the top of its sides.
   */
  private addRoof(builder: MeshBuilder, box: LevelBox, covered: readonly boolean[] = NOT_COVERED): void {
    const { min, max } = box;
    const surface = `mat:${box.mat}`;
    const trimMaterial = roofTrimKey(box.mat);
    const trim = `mat:${trimMaterial}`;
    const sizeX = max[0] - min[0];
    const sizeY = max[1] - min[1];
    const sizeZ = max[2] - min[2];

    // Top: coping band around the surface (skipped on narrow beams and on accent-coloured platforms).
    const smallest = Math.min(sizeX, sizeZ);
    const band = trimMaterial === box.mat ? 0 : smallest >= 3 ? 0.24 : smallest >= 1.2 ? 0.1 : 0;
    if (band > 0) builder.framedBoxFace(trim, surface, min, max, FACE_PY, band, band, band, band, true);
    else builder.boxFace(surface, min, max, FACE_PY);

    // Sides: coping lip on top, the slab body below it.
    const lip = Math.min(sizeY, 0.3);
    const body = box.mat === 'white' ? 'mat:panel' : surface;
    const lipBottom = max[1] - lip;
    const sides = SIDE_FACES.filter((face) => !covered[face]);
    builder.box(trim, [min[0], lipBottom, min[2]], max, sides);
    if (sizeY > lip + 1e-3) {
      builder.box(body, min, [max[0], lipBottom, max[2]], sides);
    }
    // The underside is hidden when the building body below is flush with the slab.
    if (!covered[FACE_NY]) builder.boxFace(body, min, max, FACE_NY);
  }

  /** Building body: facade on the four walls with whole bays / floors, plain top, no bottom at street level. */
  private addBuilding(builder: MeshBuilder, box: LevelBox, streetY: number, covered: readonly boolean[] = NOT_COVERED): void {
    const { min, max } = box;
    const kind: FacadeKind = box.facade ?? 'office';
    const bucket = `facade:${kind}`;
    const height = max[1] - min[1];
    const floors = facadeFloors(height);
    for (const face of SIDE_FACES) {
      if (covered[face]) continue;
      const f = faceFrame(min, max, face);
      const bays = facadeBays(f.uLength);
      // U: 0..bays from the left edge. V: -floors at the bottom up to 0 at the roof line.
      builder.rect(bucket, f.origin, f.uDir, f.uLength, f.vDir, f.vLength, 0, -floors, bays / f.uLength, floors / f.vLength);
    }
    // The top is normally hidden under the roof slab.
    if (!covered[FACE_PY]) builder.boxFace(`mat:${box.mat === 'glass' ? 'concrete' : box.mat}`, min, max, FACE_PY);
    if (min[1] > streetY + 0.5 && !covered[FACE_NY]) builder.boxFace('mat:concrete', min, max, FACE_NY);
  }

  /**
   * A blank band of cladding behind every wall-run panel.
   *
   * The red wall-run panels are laid over a facade whose window grid knows nothing about
   * them, so without this, slivers of window show above and below the red, and the windows
   * of the tower run straight into the floor of the roofs beside it. The band replaces the
   * window rows the panel touches along the whole wall - from the facade floor line below
   * the adjoining roofs up to the first floor line above the panel - so the red sits on a
   * solid wall and the roofs meet a plain base. Visual only, 2 cm proud of the facade.
   */
  private addWallRunBands(builder: MeshBuilder, layout: LevelLayout): void {
    const eps = 1e-3;
    const buildings = layout.boxes.filter((box) => box.style === 'building');
    const done = new Set<string>();
    for (const panel of layout.boxes) {
      if (panel.style !== 'plain' || panel.mat !== 'red' || panel.collide !== false) continue;
      const axis = panel.max[0] - panel.min[0] <= panel.max[2] - panel.min[2] ? 0 : 2;
      const along = axis === 0 ? 2 : 0;
      const length = panel.max[along]! - panel.min[along]!;
      // A wall-run surface is a long, thin, horizontal band; a "climb here" panel or a door is not.
      if (panel.max[axis]! - panel.min[axis]! > 0.1 || length < (panel.max[1] - panel.min[1]) * 3) continue;

      for (const positive of [true, false]) {
        // The wall the panel lies on: the building face it touches from outside.
        const plane = positive ? panel.min[axis]! : panel.max[axis]!;
        const facePlane = (box: LevelBox): number => (positive ? box.max[axis]! : box.min[axis]!);
        const host = buildings.find(
          (box) =>
            Math.abs(facePlane(box) - plane) < eps &&
            box.min[along]! < panel.max[along]! - eps &&
            box.max[along]! > panel.min[along]! + eps &&
            box.min[1] <= panel.min[1] &&
            box.max[1] >= panel.max[1],
        );
        if (!host) continue;

        // A long wall may be built from several building boxes side by side: follow it.
        let from = host.min[along]!;
        let to = host.max[along]!;
        for (let grown = true; grown; ) {
          grown = false;
          for (const box of buildings) {
            if (Math.abs(facePlane(box) - plane) > eps || Math.abs(box.max[1] - host.max[1]) > eps || box.min[1] > panel.min[1]) continue;
            if (box.max[along]! < from - eps || box.min[along]! > to + eps) continue;
            if (box.min[along]! < from - eps || box.max[along]! > to + eps) {
              from = Math.min(from, box.min[along]!);
              to = Math.max(to, box.max[along]!);
              grown = true;
            }
          }
        }
        const key = `${axis}:${positive}:${plane.toFixed(3)}:${from.toFixed(3)}:${to.toFixed(3)}`;
        if (done.has(key)) continue;
        done.add(key);

        // Start below the surface of every roof that meets this wall near the panel.
        let bottom = panel.min[1];
        const top = panel.max[1];
        for (const roof of layout.boxes) {
          if (roof.style !== 'roof' || Math.abs((positive ? roof.min[axis]! : roof.max[axis]!) - plane) > eps) continue;
          if (roof.max[along]! < from + eps || roof.min[along]! > to - eps) continue;
          if (roof.max[1] > panel.min[1] - 3 && roof.max[1] < top) bottom = Math.min(bottom, roof.max[1]);
        }
        // Snap outwards to the facade's floor lines (V = whole floors, counted from the top).
        const wallTop = host.max[1];
        const height = wallTop - host.min[1];
        const floorHeight = height / facadeFloors(height);
        const bandTop = Math.min(wallTop, wallTop - Math.floor((wallTop - top - 0.3) / floorHeight) * floorHeight);
        const bandBottom = Math.max(host.min[1], wallTop - Math.ceil((wallTop - bottom + 0.05) / floorHeight) * floorHeight);
        const lo = [0, bandBottom, 0];
        const hi = [0, bandTop, 0];
        lo[along] = from;
        hi[along] = to;
        lo[axis] = positive ? plane : plane - WALL_PLATE_DEPTH;
        hi[axis] = positive ? plane + WALL_PLATE_DEPTH : plane;
        // Everything except the side that lies on the facade.
        const hidden = positive ? axis * 2 + 1 : axis * 2;
        builder.box('mat:panel', toV3(lo), toV3(hi), ALL_FACES.filter((face) => face !== hidden));
      }
    }
  }

  /**
   * Stair-hut door: a frame, a leaf with a panel groove and a handle. The layout describes
   * a door as two visual boxes, `<name>:door-frame` (a plate on the wall) and `<name>:door`
   * (the slab on top of it); both are drawn here when the frame comes by. Returns false for
   * every other box.
   */
  private addDoor(builder: MeshBuilder, box: LevelBox): boolean {
    const name = box.name;
    if (!name || box.collide !== false) return false;
    if (name.endsWith(':door')) {
      // Drawn together with its frame.
      return this.boxesByName.has(`${name}-frame`);
    }
    if (!name.endsWith(':door-frame')) return false;
    const leaf = this.boxesByName.get(name.slice(0, -'-frame'.length));
    if (!leaf || leaf.collide !== false) return false;

    // `axis` runs through the wall, `along` across the door.
    const axis = box.max[0] - box.min[0] <= box.max[2] - box.min[2] ? 0 : 2;
    const along = axis === 0 ? 2 : 0;
    const outward = leaf.min[axis]! + leaf.max[axis]! >= box.min[axis]! + box.max[axis]! ? 1 : -1;
    const wall = outward > 0 ? box.min[axis]! : box.max[axis]!;
    const plateFace = outward > 0 ? box.max[axis]! : box.min[axis]!;
    const leafFace = outward > 0 ? leaf.max[axis]! : leaf.min[axis]!;
    /** A box between two distances from the wall plane. */
    const part = (bucket: string, d0: number, d1: number, a0: number, a1: number, y0: number, y1: number): void => {
      if (a1 - a0 < 1e-4 || y1 - y0 < 1e-4) return;
      const lo = [0, y0, 0];
      const hi = [0, y1, 0];
      lo[axis] = Math.min(wall + outward * d0, wall + outward * d1);
      hi[axis] = Math.max(wall + outward * d0, wall + outward * d1);
      lo[along] = a0;
      hi[along] = a1;
      // The side on the wall is never seen.
      const hidden = outward > 0 ? axis * 2 + 1 : axis * 2;
      builder.box(bucket, toV3(lo), toV3(hi), ALL_FACES.filter((face) => face !== hidden || d0 > 1e-4));
    };
    const plateDepth = Math.abs(plateFace - wall);
    const leafDepth = Math.abs(leafFace - wall);
    const frameDepth = leafDepth + 0.015;
    const frame = `mat:${box.mat}`;
    // A plain dark slab would be a black hole in the wall: dark doors get a gray leaf.
    const leafBucket = `mat:${leaf.mat === 'dark' ? 'gray' : leaf.mat}`;
    const floor = leaf.min[1];
    const a0 = leaf.min[along]!;
    const a1 = leaf.max[along]!;

    // Frame: two jambs and a head around the leaf, standing a little proud of it.
    part(frame, 0, frameDepth, box.min[along]!, a0, box.min[1], box.max[1]);
    part(frame, 0, frameDepth, a1, box.max[along]!, box.min[1], box.max[1]);
    part(frame, 0, frameDepth, a0, a1, leaf.max[1], box.max[1]);

    // Leaf in two panels with a dark groove between them (real geometry: nothing coplanar).
    const grooveY = floor + Math.min(0.9, (leaf.max[1] - floor) * 0.42);
    const groove = 0.03;
    part(leafBucket, 0, leafDepth, a0, a1, floor, grooveY);
    part(leafBucket, 0, leafDepth, a0, a1, grooveY + groove, leaf.max[1]);
    part(frame, 0, plateDepth, a0, a1, grooveY, grooveY + groove);

    // Lever handle on the side away from the hinges.
    const handleInset = Math.min(0.11, (a1 - a0) * 0.12);
    part('mat:metal', leafDepth, leafDepth + 0.05, a1 - handleInset - 0.04, a1 - handleInset, grooveY + groove + 0.06, grooveY + groove + 0.24);
    return true;
  }

  /**
   * Railing: posts, a top rail and a kick rail, with a glass infill so it reads
   * as the solid barrier that its collision box is.
   */
  private addRailing(builder: MeshBuilder, box: LevelBox): void {
    const { min, max } = box;
    const sizeX = max[0] - min[0];
    const sizeY = max[1] - min[1];
    const sizeZ = max[2] - min[2];
    const key = `mat:${frameKey(box.mat)}`;
    const alongX = sizeX >= sizeZ;
    const length = alongX ? sizeX : sizeZ;
    const thickness = alongX ? sizeZ : sizeX;
    if (sizeY < 0.35 || length < 0.3) {
      builder.box(key, min, max);
      return;
    }
    // Maps (distance along the railing, offset across it, height) to world space.
    const across = alongX ? (min[2] + max[2]) / 2 : (min[0] + max[0]) / 2;
    const start = alongX ? min[0] : min[2];
    const part = (a0: number, a1: number, halfT: number, y0: number, y1: number, bucket: string, faces: readonly number[] = ALL_FACES): void => {
      const lo: V3 = alongX ? [start + a0, y0, across - halfT] : [across - halfT, y0, start + a0];
      const hi: V3 = alongX ? [start + a1, y1, across + halfT] : [across + halfT, y1, start + a1];
      builder.box(bucket, lo, hi, faces);
    };

    const half = thickness / 2;
    const post = Math.min(thickness, 0.07);
    const railHeight = Math.min(0.06, sizeY * 0.1);
    const kickBottom = min[1] + Math.min(0.07, sizeY * 0.1);
    const kickTop = kickBottom + 0.04;
    // Top rail spans the whole box width so the silhouette equals the collision box.
    part(0, length, half, max[1] - railHeight, max[1], key);
    part(0, length, Math.min(half, 0.025), kickBottom, kickTop, key);

    const postCount = Math.max(2, Math.ceil(length / 1.9) + 1);
    for (let i = 0; i < postCount; i++) {
      const center = post / 2 + ((length - post) * i) / (postCount - 1);
      part(center - post / 2, center + post / 2, Math.min(half, post / 2), min[1], max[1] - railHeight, key);
    }

    // Glass infill: only the two large faces are drawn.
    const glassFaces = alongX ? [FACE_PZ, FACE_NZ] : [FACE_PX, FACE_NX];
    part(post, length - post, Math.min(half, 0.008), kickTop, max[1] - railHeight, 'glassPane', glassFaces);
  }

  /** Ventilation duct: a slightly recessed body with a flange rib every metre and louvred ends. */
  private addVent(builder: MeshBuilder, box: LevelBox, covered: readonly boolean[] = NOT_COVERED): void {
    const key = `mat:${box.mat === 'glass' ? 'metal' : box.mat}`;
    const min = [box.min[0], box.min[1], box.min[2]];
    const max = [box.max[0], box.max[1], box.max[2]];
    const size = [max[0]! - min[0]!, max[1]! - min[1]!, max[2]! - min[2]!];
    // The duct runs along its longest dimension (horizontal wins a tie).
    let axis = size[0]! >= size[2]! ? 0 : 2;
    if (size[1]! > size[axis]! * 1.05) axis = 1;
    const crossA = axis === 0 ? 1 : 0;
    const crossB = axis === 2 ? 1 : 2;
    const length = size[axis]!;

    // Bigger ducts get deeper, wider flanges so the ribs still read from a distance.
    const section = Math.min(size[crossA]!, size[crossB]!);
    const inset = section > 0.3 ? Math.min(0.055, Math.max(0.03, section * 0.045)) : 0;
    const rib = Math.min(section > 0.9 ? 0.1 : 0.07, length / 4);
    if (inset === 0 || length < 0.3) {
      builder.box(key, box.min, box.max, ALL_FACES.filter((face) => !(face === FACE_NY && covered[face])));
      return;
    }

    // Recessed body between the two end flanges.
    const bodyMin = [...min];
    const bodyMax = [...max];
    bodyMin[crossA]! += inset;
    bodyMax[crossA]! -= inset;
    bodyMin[crossB]! += inset;
    bodyMax[crossB]! -= inset;
    bodyMin[axis]! += rib;
    bodyMax[axis]! -= rib;
    const sideFaces = ALL_FACES.filter((face) => Math.floor(face / 2) !== axis);
    builder.box(key, toV3(bodyMin), toV3(bodyMax), sideFaces);

    // Flange ribs at full section, evenly spaced, one at each end.
    const ribCount = Math.max(2, Math.round(length / 1.1) + 1);
    const louvred = Math.min(size[crossA]!, size[crossB]!) >= 0.45;
    const endFacePositive = axis * 2;
    const endFaceNegative = axis * 2 + 1;
    for (let i = 0; i < ribCount; i++) {
      const offset = ((length - rib) * i) / (ribCount - 1);
      const ribMin = [...min];
      const ribMax = [...max];
      ribMin[axis] = min[axis]! + offset;
      ribMax[axis] = min[axis]! + offset + rib;
      const first = i === 0;
      const last = i === ribCount - 1;
      for (const face of ALL_FACES) {
        // A duct lying on a roof: the undersides of its flanges are hidden.
        if (face === FACE_NY && covered[FACE_NY]) continue;
        const isOuterEnd = (first && face === endFaceNegative) || (last && face === endFacePositive);
        if (isOuterEnd && louvred) {
          builder.framedBoxFace(key, 'grille', toV3(ribMin), toV3(ribMax), face, 0.07, 0.07, 0.07, 0.07);
        } else {
          builder.boxFace(key, toV3(ribMin), toV3(ribMax), face);
        }
      }
    }
  }

  /** Air-conditioning unit: casing with louvre panels on the sides and shrouded fans on top. */
  private addAcUnit(builder: MeshBuilder, box: LevelBox, covered: readonly boolean[] = NOT_COVERED): void {
    const { min, max } = box;
    const key = `mat:${box.mat === 'glass' ? 'metal' : box.mat}`;
    const sizeX = max[0] - min[0];
    const sizeY = max[1] - min[1];
    const sizeZ = max[2] - min[2];
    const shroudHeight = sizeY > 0.45 && Math.min(sizeX, sizeZ) > 0.5 ? 0.05 : 0;
    const casingMax: V3 = [max[0], max[1] - shroudHeight, max[2]];

    for (const face of SIDE_FACES) {
      const width = face === FACE_PX || face === FACE_NX ? sizeZ : sizeX;
      if (width >= 0.55 && sizeY >= 0.45) {
        builder.framedBoxFace(key, 'grille', min, casingMax, face, 0.07, 0.07, 0.09, 0.11);
      } else {
        builder.boxFace(key, min, casingMax, face);
      }
    }
    builder.boxFace(key, min, casingMax, FACE_PY);
    if (!covered[FACE_NY]) builder.boxFace(key, min, casingMax, FACE_NY);
    if (shroudHeight === 0) return;

    // One fan per roughly square section of the top.
    const alongX = sizeX >= sizeZ;
    const long = alongX ? sizeX : sizeZ;
    const short = alongX ? sizeZ : sizeX;
    const fanCount = Math.max(1, Math.min(3, Math.round(long / short)));
    const cell = long / fanCount;
    const radius = Math.min(short, cell) * 0.4;
    const casingTop = casingMax[1];
    for (let i = 0; i < fanCount; i++) {
      const along = (i + 0.5) * cell;
      const cx = alongX ? min[0] + along : (min[0] + max[0]) / 2;
      const cz = alongX ? (min[2] + max[2]) / 2 : min[2] + along;
      builder.shroud(key, [cx, casingTop, cz], radius, radius + 0.035, shroudHeight, 20);
      builder.flatRing('decal:dark', [cx, casingTop + 0.004, cz], 0, radius, 20);
      // Guard bars across the opening, flush with the top of the collision box.
      const bar = 0.022;
      builder.box('mat:metal', [cx - radius, max[1] - bar, cz - bar / 2], [cx + radius, max[1], cz + bar / 2]);
      builder.box('mat:metal', [cx - bar / 2, max[1] - bar, cz - radius], [cx + bar / 2, max[1], cz + radius]);
      this.fans.push({ x: cx, y: casingTop + shroudHeight * 0.45, z: cz, radius: radius * 0.93, speed: 10 + (i % 2) * 1.5, phase: this.fans.length * 1.7 });
    }
  }

  /** Glass barrier / skylight: a transparent pane in a thin frame around the box's largest face. */
  private addGlassPanel(builder: MeshBuilder, box: LevelBox): void {
    const min = [box.min[0], box.min[1], box.min[2]];
    const max = [box.max[0], box.max[1], box.max[2]];
    const size = [max[0]! - min[0]!, max[1]! - min[1]!, max[2]! - min[2]!];
    // The pane is perpendicular to the thinnest dimension.
    let thin = 0;
    if (size[1]! < size[thin]!) thin = 1;
    if (size[2]! < size[thin]!) thin = 2;
    const planeA = thin === 0 ? 1 : 0;
    const planeB = thin === 2 ? 1 : 2;
    if (size[thin]! > 0.6) {
      // A solid glass volume rather than a panel.
      builder.box('glassPane', box.min, box.max);
      return;
    }
    // A skylight (the pane lies flat) is a low curb around a dark well. Its curb is far too
    // low and thin for the sun's depth map - it would only cast a comb of blue teeth - so it
    // goes into a bucket that does not cast shadows.
    const skylight = thin === 1;
    const frame = `${skylight ? 'trim' : 'mat'}:${frameKey(box.mat)}`;
    const width = Math.min(skylight ? 0.07 : 0.05, size[planeA]! * 0.2, size[planeB]! * 0.2);

    // Four frame members around the pane (the two along A span the full width).
    const member = (aLo: number, aHi: number, bLo: number, bHi: number): void => {
      const lo = [...min];
      const hi = [...max];
      lo[planeA] = aLo;
      hi[planeA] = aHi;
      lo[planeB] = bLo;
      hi[planeB] = bHi;
      // A skylight curb stands on the roof: its underside is never seen.
      builder.box(frame, toV3(lo), toV3(hi), skylight ? ALL_FACES.filter((face) => face !== FACE_NY) : ALL_FACES);
    };
    member(min[planeA]!, max[planeA]!, min[planeB]!, min[planeB]! + width);
    member(min[planeA]!, max[planeA]!, max[planeB]! - width, max[planeB]!);
    member(min[planeA]!, min[planeA]! + width, min[planeB]! + width, max[planeB]! - width);
    member(max[planeA]! - width, max[planeA]!, min[planeB]! + width, max[planeB]! - width);

    // The pane itself: only its two large faces.
    const paneMin = [...min];
    const paneMax = [...max];
    paneMin[planeA]! += width;
    paneMax[planeA]! -= width;
    paneMin[planeB]! += width;
    paneMax[planeB]! -= width;
    // A skylight pane sits high in its curb, over a dark backing just above the roof: the
    // glass then reads as dark blue glass with the sky in it instead of a tinted white roof.
    const middle = skylight ? min[thin]! + size[thin]! * 0.72 : (min[thin]! + max[thin]!) / 2;
    const halfPane = Math.min(size[thin]! / 2, 0.012);
    if (skylight) {
      const wellY = min[1]! + Math.min(0.03, size[1]! * 0.2);
      builder.boxFace('mat:dark', [paneMin[0]!, min[1]!, paneMin[2]!], [paneMax[0]!, wellY, paneMax[2]!], FACE_PY);
    }
    paneMin[thin] = middle - halfPane;
    paneMax[thin] = middle + halfPane;
    builder.box('glassPane', toV3(paneMin), toV3(paneMax), skylight ? [FACE_PY] : [thin * 2, thin * 2 + 1]);
  }

  // -------------------------------------------------------------------------
  // Decor
  // -------------------------------------------------------------------------

  private addDecor(builder: MeshBuilder, item: DecorItem, layout: LevelLayout): void {
    switch (item.type) {
      case 'pipe':
        this.addPipe(builder, item.from, item.to, item.radius, item.mat);
        break;
      case 'floorMark':
        this.addFloorMark(builder, item);
        break;
      case 'antenna':
        this.addAntenna(builder, item.base, item.height);
        break;
      case 'fan':
        this.addRoofFan(builder, item.center, item.radius);
        break;
      case 'beacon':
        this.addBeacon(item.base, item.height, item.mat, layout);
        break;
      case 'crane':
        this.addCrane(builder, item.base, item.height, item.jibLength, item.yaw);
        break;
    }
  }

  /** Straight pipe with a flange at each end and at regular joints in between. */
  private addPipe(builder: MeshBuilder, from: Vec3Tuple, to: Vec3Tuple, layoutRadius: number, mat: MaterialKey): void {
    const radius = Math.max(layoutRadius, MIN_PIPE_RADIUS);
    const bucket = `mat:${mat === 'glass' ? 'metal' : mat}`;
    const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
    if (length < 1e-4) return;
    builder.cylinder(bucket, from, to, radius, 12);
    const flangeLength = Math.min(0.07, length * 0.2);
    const flangeRadius = radius * 1.4 + 0.01;
    const joints = Math.max(1, Math.round(length / 3));
    const along = (t: number): V3 => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];
    for (let i = 0; i <= joints; i++) {
      // End flanges sit inside the pipe's length; the others are centred on their joint.
      const center = (i / joints) * (length - flangeLength) + flangeLength / 2;
      builder.cylinder(bucket, along((center - flangeLength / 2) / length), along((center + flangeLength / 2) / length), flangeRadius, 12);
    }
  }

  /** Flat marking on a floor. Local +Y of the shape (its "forward") follows the player yaw convention. */
  private addFloorMark(builder: MeshBuilder, item: Extract<DecorItem, { type: 'floorMark' }>): void {
    const bucket = `decal:${item.mat}`;
    const [cx, cy, cz] = item.center;
    const y = cy + DECAL_LIFT;
    const forwardX = -Math.sin(item.yaw);
    const forwardZ = -Math.cos(item.yaw);
    const rightX = Math.cos(item.yaw);
    const rightZ = -Math.sin(item.yaw);
    // Shape space: s across (right), t along (forward).
    const toWorld = (s: number, t: number): readonly [number, number] => [cx + rightX * s + forwardX * t, cz + rightZ * s + forwardZ * t];
    const polygon = (points: ReadonlyArray<readonly [number, number]>): void => {
      builder.flatPolygon(bucket, y, points.map(([s, t]) => toWorld(s, t)));
    };
    const halfW = item.width / 2;
    const halfL = item.length / 2;

    switch (item.shape) {
      case 'rect':
        polygon([[-halfW, -halfL], [halfW, -halfL], [halfW, halfL], [-halfW, halfL]]);
        break;
      case 'arrow': {
        const head = Math.min(item.length * 0.48, item.width * 0.9);
        const shaft = item.width * 0.36;
        const neck = halfL - head;
        polygon([[-shaft / 2, -halfL], [shaft / 2, -halfL], [shaft / 2, neck], [-shaft / 2, neck]]);
        polygon([[-halfW, neck], [halfW, neck], [0, halfL]]);
        break;
      }
      case 'chevrons': {
        // A row of V shapes pointing forward, each made of two slanted arms.
        const count = Math.max(1, Math.min(6, Math.round(item.length / Math.max(item.width * 0.55, 0.4))));
        const cell = item.length / count;
        const rise = cell * 0.5;
        const thickness = cell * 0.36;
        for (let i = 0; i < count; i++) {
          const t0 = -halfL + i * cell;
          polygon([[-halfW, t0], [0, t0 + rise], [0, t0 + rise + thickness], [-halfW, t0 + thickness]]);
          polygon([[halfW, t0], [0, t0 + rise], [0, t0 + rise + thickness], [halfW, t0 + thickness]]);
        }
        break;
      }
      case 'stripe': {
        // Hazard band: slanted bars along the longer side of the rectangle.
        const alongLength = item.length >= item.width;
        const long = alongLength ? item.length : item.width;
        const short = alongLength ? item.width : item.length;
        const pitch = Math.max(short * 1.6, 0.3);
        const bars = Math.max(1, Math.round(long / pitch));
        const cell = long / bars;
        const bar = cell * 0.52;
        const slant = Math.min(short, cell - bar);
        for (let i = 0; i < bars; i++) {
          const a0 = -long / 2 + i * cell;
          // (a, b): a runs along the band, b across it.
          const corners: Array<readonly [number, number]> = [
            [a0, -short / 2],
            [a0 + bar, -short / 2],
            [a0 + bar + slant, short / 2],
            [a0 + slant, short / 2],
          ];
          polygon(corners.map(([a, b]) => (alongLength ? ([b, a] as const) : ([a, b] as const))));
        }
        break;
      }
    }
  }

  /** Slim rooftop antenna mast with a few dipoles and a red tip. */
  private addAntenna(builder: MeshBuilder, base: Vec3Tuple, height: number): void {
    const [x, y, z] = base;
    builder.box('mat:gray', [x - 0.2, y, z - 0.2], [x + 0.2, y + 0.05, z + 0.2]);
    const lower = height * 0.38;
    builder.cylinder('mat:metal', [x, y + 0.05, z], [x, y + lower, z], 0.05, 8, false, true);
    builder.cylinder('mat:metal', [x, y + lower, z], [x, y + height - 0.1, z], 0.025, 6, false, true);
    const arms: Array<readonly [number, number, boolean]> = [
      [0.56, Math.min(1.0, height * 0.18), true],
      [0.72, Math.min(0.75, height * 0.14), false],
      [0.86, Math.min(0.5, height * 0.1), true],
    ];
    for (const [fraction, halfLength, alongX] of arms) {
      const armY = y + height * fraction;
      if (alongX) builder.beam('mat:dark', [x - halfLength, armY, z], [x + halfLength, armY, z], 0.03);
      else builder.beam('mat:dark', [x, armY, z - halfLength], [x, armY, z + halfLength], 0.03);
    }
    builder.box('mat:red', [x - 0.045, y + height - 0.1, z - 0.045], [x + 0.045, y + height, z + 0.045]);
  }

  /** Rooftop exhaust fan: a low round housing with a spinning rotor under guard bars. */
  private addRoofFan(builder: MeshBuilder, center: Vec3Tuple, radius: number): void {
    const [x, y, z] = center;
    const housingHeight = Math.max(0.12, Math.min(0.4, radius * 0.45));
    const wall = Math.max(0.03, radius * 0.07);
    builder.shroud('mat:metal', [x, y, z], radius - wall, radius, housingHeight, 24);
    builder.flatRing('decal:dark', [x, y + 0.006, z], 0, radius - wall, 24);
    const bar = Math.max(0.02, radius * 0.035);
    const top = y + housingHeight;
    builder.box('mat:metal', [x - radius + wall, top - bar, z - bar / 2], [x + radius - wall, top, z + bar / 2]);
    builder.box('mat:metal', [x - bar / 2, top - bar, z - radius + wall], [x + bar / 2, top, z + radius - wall]);
    this.fans.push({ x, y: y + housingHeight * 0.5, z, radius: (radius - wall) * 0.95, speed: 7.5, phase: this.fans.length * 1.7 });
  }

  /** Registers a beacon instance and works out which checkpoint (if any) it marks. */
  private addBeacon(base: Vec3Tuple, height: number, mat: MaterialKey, layout: LevelLayout): void {
    const [x, y, z] = base;
    let checkpoint = -1;
    let best = 7;
    for (const candidate of layout.checkpoints) {
      if (candidate.index === 0) continue;
      const distance = distanceToFootprint(x, z, candidate.trigger);
      if (distance < best) {
        best = distance;
        checkpoint = candidate.index;
      }
    }
    // A beacon at the finish line stays red for the whole run.
    if (distanceToFootprint(x, z, layout.finish) <= best) checkpoint = -1;
    this.beacons.push({ x, y, z, height, color: new THREE.Color(MATERIAL_COLORS[mat]), checkpoint, phase: this.beacons.length * 1.3 });
  }

  /**
   * Tower crane: lattice mast, slewing unit with cab, tower head, a long
   * trussed jib along `yaw`, a short counter-jib with ballast and tie bars.
   * Built in a local frame (jib along -Z) and rotated into place.
   */
  private addCrane(builder: MeshBuilder, base: Vec3Tuple, height: number, jibLength: number, yaw: number): void {
    const red = 'mat:red';
    builder.transform = new THREE.Matrix4().makeRotationY(yaw).setPosition(base[0], base[1], base[2]);

    const mastWidth = Math.max(1.2, Math.min(2.4, height * 0.04));
    const half = mastWidth / 2;
    const chord = mastWidth * 0.1;
    const brace = chord * 0.6;

    // --- Mast: four chords, a ring and one diagonal per side on every bay.
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) builder.beam(red, [sx * half, 0, sz * half], [sx * half, height, sz * half], chord);
    }
    const bays = Math.max(2, Math.round(height / (mastWidth * 1.5)));
    const bayHeight = height / bays;
    const corners: V3[] = [[-half, 0, -half], [half, 0, -half], [half, 0, half], [-half, 0, half]];
    for (let bay = 0; bay <= bays; bay++) {
      const y = bay * bayHeight;
      for (let side = 0; side < 4; side++) {
        const a = corners[side]!;
        const b = corners[(side + 1) % 4]!;
        builder.beam(red, [a[0], y, a[2]], [b[0], y, b[2]], brace);
        if (bay < bays) {
          // Alternate the diagonal direction so the lattice zig-zags up the mast.
          const flip = (bay + side) % 2 === 0;
          const lower = flip ? a : b;
          const upper = flip ? b : a;
          builder.beam(red, [lower[0], y, lower[2]], [upper[0], y + bayHeight, upper[2]], brace);
        }
      }
    }

    // --- Slewing unit and operator cab.
    const slewTop = height + 0.9;
    builder.box('mat:gray', [-half * 1.25, height, -half * 1.25], [half * 1.25, slewTop, half * 1.25]);
    builder.box('mat:white', [half * 1.25, height - 0.5, -1.5], [half * 1.25 + 1.3, height + 1.3, 0.3]);
    // Cab window: dark glass (shares the 'dark' batch; a mirror-glass batch of its own would be two more draw calls for 24 triangles).
    builder.box('mat:dark', [half * 1.25 + 0.1, height + 0.2, -1.56], [half * 1.25 + 1.2, height + 1.15, -1.5]);

    // --- Tower head (apex the tie bars hang from).
    const apexHeight = Math.max(3, Math.min(9, jibLength * 0.17));
    const apex: V3 = [0, slewTop + apexHeight, 0];
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) builder.beam(red, [sx * half * 0.8, slewTop, sz * half * 0.8], apex, chord * 0.8);
    }

    // --- Jib: triangular truss (two bottom chords, one top chord, zig-zag bracing).
    const jibHalf = mastWidth * 0.3;
    const jibRise = mastWidth * 0.62;
    const jibStart = -half;
    const jibEnd = -jibLength;
    const jibY = slewTop - 0.2;
    builder.beam(red, [-jibHalf, jibY, jibStart], [-jibHalf, jibY, jibEnd], chord * 0.8);
    builder.beam(red, [jibHalf, jibY, jibStart], [jibHalf, jibY, jibEnd], chord * 0.8);
    builder.beam(red, [0, jibY + jibRise, jibStart], [0, jibY + jibRise, jibEnd + jibRise], chord * 0.8);
    builder.beam(red, [0, jibY + jibRise, jibEnd + jibRise], [0, jibY, jibEnd], chord * 0.8);
    const panels = Math.max(3, Math.round((jibLength - half) / (jibRise * 1.9)));
    const panelLength = (jibStart - jibEnd) / panels;
    for (let panel = 0; panel < panels; panel++) {
      const z0 = jibStart - panel * panelLength;
      const z1 = z0 - panelLength;
      const zMid = (z0 + z1) / 2;
      builder.beam(red, [-jibHalf, jibY, z0], [jibHalf, jibY, z0], brace * 0.8);
      // The last panel tapers into the nose, so it gets no bracing above the chords.
      if (zMid < jibEnd + jibRise) continue;
      for (const sx of [-1, 1]) {
        builder.beam(red, [sx * jibHalf, jibY, z0], [0, jibY + jibRise, zMid], brace * 0.8);
        builder.beam(red, [0, jibY + jibRise, zMid], [sx * jibHalf, jibY, z1], brace * 0.8);
      }
    }
    builder.beam(red, [-jibHalf, jibY, jibEnd], [jibHalf, jibY, jibEnd], brace * 0.8);

    // --- Counter-jib with ballast blocks.
    const counterLength = jibLength * 0.32;
    builder.beam(red, [-jibHalf, jibY, half], [-jibHalf, jibY, counterLength], chord * 0.8);
    builder.beam(red, [jibHalf, jibY, half], [jibHalf, jibY, counterLength], chord * 0.8);
    builder.box('mat:gray', [-jibHalf, jibY - 0.05, half], [jibHalf, jibY + 0.02, counterLength]);
    builder.box('mat:concrete', [-jibHalf * 1.3, jibY - 1.5, counterLength * 0.68], [jibHalf * 1.3, jibY + 0.5, counterLength * 0.98]);

    // --- Tie bars from the apex to both jibs.
    builder.beam('mat:dark', apex, [0, jibY + jibRise, -jibLength * 0.34], 0.07);
    builder.beam('mat:dark', apex, [0, jibY + jibRise, -jibLength * 0.7], 0.07);
    builder.beam('mat:dark', apex, [0, jibY + 0.1, counterLength * 0.94], 0.07);

    // --- Trolley, hoist rope and hook block.
    const trolleyZ = -jibLength * 0.57;
    const rope = Math.min(height * 0.32, 16);
    builder.box('mat:dark', [-jibHalf * 1.1, jibY - 0.3, trolleyZ - 0.6], [jibHalf * 1.1, jibY - 0.05, trolleyZ + 0.6]);
    builder.beam('mat:dark', [0, jibY - 0.3, trolleyZ], [0, jibY - 0.3 - rope, trolleyZ], 0.05);
    builder.box(red, [-0.28, jibY - 0.3 - rope - 0.55, trolleyZ - 0.2], [0.28, jibY - 0.3 - rope, trolleyZ + 0.2]);

    builder.transform = null;
  }

  // -------------------------------------------------------------------------
  // Mesh creation
  // -------------------------------------------------------------------------

  /** Turns every bucket of merged geometry into one static mesh. */
  private createStaticMeshes(builder: MeshBuilder): void {
    for (const [bucket, batch] of builder.batches) {
      if (batch.vertexCount === 0) continue;
      const geometry = batch.toGeometry();
      this.geometries.push(geometry);
      let material: THREE.Material;
      let castShadow = true;
      let receiveShadow = true;
      if (bucket.startsWith('mat:')) {
        material = this.materials.get(bucket.slice(4) as MaterialKey);
      } else if (bucket.startsWith('trim:')) {
        // Low, thin trim (skylight curbs): same material, but too small to cast a clean shadow.
        material = this.materials.get(bucket.slice(5) as MaterialKey);
        castShadow = false;
      } else if (bucket.startsWith('facade:')) {
        material = this.materials.facade(bucket.slice(7) as FacadeKind);
      } else if (bucket.startsWith('decal:')) {
        material = this.materials.decal(bucket.slice(6) as MaterialKey);
        castShadow = false;
      } else if (bucket === 'grille') {
        // Louvre panels close the casing they sit in, so they must cast shadows with it.
        material = this.materials.grille;
      } else {
        material = this.materials.glassPane;
        castShadow = false;
        receiveShadow = false;
      }
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = bucket;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    }
  }

  /** All fan rotors as one InstancedMesh of a small unit rotor. */
  private createFans(): void {
    if (this.fans.length === 0) return;
    const rotor = new MeshBuilder();
    rotor.flatRing('rotor', [0, 0, 0], 0, 0.2, 10);
    const blades = 5;
    for (let i = 0; i < blades; i++) {
      const a0 = (i / blades) * Math.PI * 2;
      const a1 = a0 + 0.62;
      const inner = 0.16;
      rotor.flatPolygon('rotor', 0, [
        [Math.cos(a0) * inner, Math.sin(a0) * inner],
        [Math.cos(a0 + 0.12) * 1.0, Math.sin(a0 + 0.12) * 1.0],
        [Math.cos(a1) * 1.0, Math.sin(a1) * 1.0],
        [Math.cos(a1 - 0.3) * inner, Math.sin(a1 - 0.3) * inner],
      ]);
    }
    const geometry = rotor.batches.get('rotor')!.toGeometry();
    this.geometries.push(geometry);
    const mesh = new THREE.InstancedMesh(geometry, this.materials.get('metal'), this.fans.length);
    mesh.name = 'fan-rotors';
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.fanMesh = mesh;
    this.fans.forEach((fan, i) => this.writeFanMatrix(i, fan, 0));
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  private writeFanMatrix(index: number, fan: FanInstance, elapsed: number): void {
    this.quaternion.setFromAxisAngle(Level.UP, elapsed * fan.speed + fan.phase);
    this.position.set(fan.x, fan.y, fan.z);
    this.scale.set(fan.radius, 1, fan.radius);
    this.matrix.compose(this.position, this.quaternion, this.scale);
    this.fanMesh!.setMatrixAt(index, this.matrix);
  }

  /** Beacons: a hot thin core plus a soft translucent column and a pool of light on the floor. */
  private createBeacons(): void {
    if (this.beacons.length === 0) return;

    // Core: unit cylinder, base at y = 0.
    const coreGeometry = new THREE.CylinderGeometry(1, 1, 1, 8, 1, false);
    coreGeometry.translate(0, 0.5, 0);
    const coreMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });
    coreMaterial.name = 'beacon-core';
    const cores = new THREE.InstancedMesh(coreGeometry, coreMaterial, this.beacons.length);
    cores.name = 'beacon-cores';
    cores.frustumCulled = false;

    // Glow: open unit cylinder (column) + a flat disc at the base (floor glow).
    const segments = 20;
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const glow: number[] = [];
    const indices: number[] = [];
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      positions.push(c, 0, s, c, 1, s);
      normals.push(c, 0, s, c, 0, s);
      uvs.push(i / segments, 0, i / segments, 1);
      glow.push(0, 0, 0, 1);
    }
    for (let i = 0; i < segments; i++) {
      const a = i * 2;
      indices.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
    const discRadius = 3.2;
    const hub = positions.length / 3;
    positions.push(0, 0, 0);
    normals.push(0, 1, 0);
    uvs.push(0, 0);
    glow.push(1, 0);
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      positions.push(Math.cos(angle) * discRadius, 0, Math.sin(angle) * discRadius);
      normals.push(0, 1, 0);
      uvs.push(0, 0);
      glow.push(1, 1);
    }
    for (let i = 0; i < segments; i++) indices.push(hub, hub + 2 + i, hub + 1 + i);
    const glowGeometry = new THREE.BufferGeometry();
    glowGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    glowGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    glowGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    glowGeometry.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 2));
    glowGeometry.setIndex(indices);
    const glowMaterial = this.createGlowMaterial(1);
    const glows = new THREE.InstancedMesh(glowGeometry, glowMaterial, this.beacons.length);
    glows.name = 'beacon-glows';
    glows.frustumCulled = false;
    glows.renderOrder = 2;

    this.beacons.forEach((beacon, i) => {
      this.quaternion.identity();
      this.position.set(beacon.x, beacon.y, beacon.z);
      this.scale.set(0.05, beacon.height, 0.05);
      cores.setMatrixAt(i, this.matrix.compose(this.position, this.quaternion, this.scale));
      cores.setColorAt(i, beacon.color);
      this.position.set(beacon.x, beacon.y + DECAL_LIFT, beacon.z);
      // A slim column: any wider and the translucent red reads as a pink haze up close.
      this.scale.set(0.3, beacon.height, 0.3);
      glows.setMatrixAt(i, this.matrix.compose(this.position, this.quaternion, this.scale));
      glows.setColorAt(i, beacon.color);
    });
    cores.instanceMatrix.needsUpdate = true;
    glows.instanceMatrix.needsUpdate = true;
    cores.instanceColor?.setUsage(THREE.DynamicDrawUsage);
    glows.instanceColor?.setUsage(THREE.DynamicDrawUsage);

    this.geometries.push(coreGeometry, glowGeometry);
    this.ownedMaterials.push(coreMaterial, glowMaterial);
    this.beaconCores = cores;
    this.beaconGlows = glows;
    this.group.add(cores, glows);
  }

  /** Soft translucent glow material shared by the beacons (instanced) and the finish curtain. */
  private createGlowMaterial(intensity: number, color: THREE.ColorRepresentation = 0xffffff): THREE.ShaderMaterial {
    const material = new THREE.ShaderMaterial({
      name: 'glow',
      vertexShader: GLOW_VERTEX,
      fragmentShader: GLOW_FRAGMENT,
      uniforms: {
        uColor: { value: new THREE.Color(color) },
        uIntensity: { value: intensity },
        uTime: { value: 0 },
      },
      transparent: true,
      // Plain alpha blending: an additive red would wash out to pink against white roofs and the bright sky.
      blending: THREE.NormalBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    return material;
  }

  /** A thin ring on the floor at every checkpoint's respawn point (not at the level start). */
  private createCheckpointPads(layout: LevelLayout): void {
    for (const checkpoint of layout.checkpoints) {
      if (checkpoint.index === 0) continue;
      const [x, y, z] = checkpoint.spawn.position;
      this.pads.push({ index: checkpoint.index, x, y: floorHeightAt(layout.boxes, x, z, y + 0.4, y), z });
    }
    if (this.pads.length === 0) return;

    // Unit pad: an outer ring and a thin inner ring, flat on the floor.
    const pad = new MeshBuilder();
    pad.flatRing('pad', [0, 0, 0], 0.86, 1, 40);
    pad.flatRing('pad', [0, 0, 0], 0.6, 0.64, 40);
    const padGeometry = pad.batches.get('pad')!.toGeometry();
    const padMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    padMaterial.name = 'checkpoint-pad';
    const mesh = new THREE.InstancedMesh(padGeometry, padMaterial, this.pads.length);
    mesh.name = 'checkpoint-pads';
    mesh.frustumCulled = false;
    this.pads.forEach((entry, i) => {
      this.quaternion.identity();
      this.position.set(entry.x, entry.y + DECAL_LIFT, entry.z);
      this.scale.set(0.8, 1, 0.8);
      mesh.setMatrixAt(i, this.matrix.compose(this.position, this.quaternion, this.scale));
      mesh.setColorAt(i, Level.PENDING_COLOR);
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.padMesh = mesh;

    // Expanding ring played once when a checkpoint is activated.
    const pulse = new MeshBuilder();
    pulse.flatRing('pulse', [0, 0, 0], 0.9, 1, 40);
    const pulseGeometry = pulse.batches.get('pulse')!.toGeometry();
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: Level.REACHED_COLOR,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -8,
    });
    pulseMaterial.name = 'checkpoint-pulse';
    const pulseMesh = new THREE.Mesh(pulseGeometry, pulseMaterial);
    pulseMesh.name = 'checkpoint-pulse';
    pulseMesh.visible = false;
    this.padPulseMesh = pulseMesh;
    this.padPulseMaterial = pulseMaterial;

    this.geometries.push(padGeometry, pulseGeometry);
    this.ownedMaterials.push(padMaterial, pulseMaterial);
    this.group.add(mesh, pulseMesh);
  }

  /** Floor height and footprint of the finish zone (the trigger may start below or above the roof). */
  private finishFootprint(layout: LevelLayout): { min: V3; max: V3; floor: number } {
    const { min, max } = layout.finish;
    const centerX = (min[0] + max[0]) / 2;
    const centerZ = (min[2] + max[2]) / 2;
    const floor = floorHeightAt(layout.boxes, centerX, centerZ, min[1] + 1.2, min[1]);
    return { min, max, floor };
  }

  /** Crisp red outline of the finish zone painted on the floor (static, merged with the decals). */
  private addFinishOutline(builder: MeshBuilder, layout: LevelLayout): void {
    const { min, max, floor } = this.finishFootprint(layout);
    const width = 0.14;
    const y = floor + DECAL_LIFT;
    const x0 = min[0];
    const x1 = max[0];
    const z0 = min[2];
    const z1 = max[2];
    if (x1 - x0 < width * 3 || z1 - z0 < width * 3) {
      builder.flatPolygon('decal:red', y, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]);
      return;
    }
    builder.flatPolygon('decal:red', y, [[x0, z0], [x1, z0], [x1, z0 + width], [x0, z0 + width]]);
    builder.flatPolygon('decal:red', y, [[x0, z1 - width], [x1, z1 - width], [x1, z1], [x0, z1]]);
    builder.flatPolygon('decal:red', y, [[x0, z0 + width], [x0 + width, z0 + width], [x0 + width, z1 - width], [x0, z1 - width]]);
    builder.flatPolygon('decal:red', y, [[x1 - width, z0 + width], [x1, z0 + width], [x1, z1 - width], [x1 - width, z1 - width]]);
  }

  /** Animated red light curtain rising from the outline of the finish zone. */
  private createFinishCurtain(layout: LevelLayout): void {
    const { min, max, floor } = this.finishFootprint(layout);
    const height = Math.max(1.5, Math.min(3.2, max[1] - floor));
    const corners: Array<readonly [number, number]> = [[min[0], min[2]], [max[0], min[2]], [max[0], max[2]], [min[0], max[2]]];
    const positions: number[] = [];
    const normals: number[] = [];
    const uvs: number[] = [];
    const glow: number[] = [];
    const indices: number[] = [];
    let distance = 0;
    for (let side = 0; side < 4; side++) {
      const a = corners[side]!;
      const b = corners[(side + 1) % 4]!;
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (length < 1e-3) continue;
      const nx = (b[1] - a[1]) / length;
      const nz = -(b[0] - a[0]) / length;
      const base = positions.length / 3;
      positions.push(a[0], floor, a[1], b[0], floor, b[1], b[0], floor + height, b[1], a[0], floor + height, a[1]);
      normals.push(nx, 0, nz, nx, 0, nz, nx, 0, nz, nx, 0, nz);
      uvs.push(distance, 0, distance + length, 0, distance + length, 1, distance, 1);
      glow.push(2, 0, 2, 0, 2, 1, 2, 1);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
      distance += length;
    }
    if (indices.length === 0) return;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setAttribute('glow', new THREE.Float32BufferAttribute(glow, 2));
    geometry.setIndex(indices);
    const material = this.createGlowMaterial(1, PALETTE.red);
    material.name = 'finish-curtain';
    material.polygonOffset = false;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'finish-curtain';
    mesh.renderOrder = 2;
    this.finishMaterial = material;
    this.geometries.push(geometry);
    this.ownedMaterials.push(material);
    this.group.add(mesh);
  }

  /** Ground haze starts a little below the lowest rooftop and is densest at street level. */
  private configureHaze(layout: LevelLayout): void {
    const range = roofHeightRange(layout);
    this.materials.routeRoofRange = range;
    this.materials.setGroundHaze(layout.streetY, Math.max(range.low - 5, layout.streetY + 10));
  }
}
