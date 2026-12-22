import * as THREE from 'three';
import type { LevelDefinition, Piece } from '../types';
import { bevelBox, boltHead, contactSkirt, cornerShade, rod } from './props-geometry';
import { propMaterials, type PropMaterials } from './props-materials';
import type { ArtContext } from './types';

export type Point = readonly [number, number, number];

export interface PartOptions {
  /** Tint, multiplied with the material colour. */
  color?: number;
  /** Strength of the dark gradient at the foot of the piece, 0 to switch it off. */
  ao?: number;
}

export interface BoxOptions extends PartOptions {
  bevel?: number;
  /** Rotation about the box centre, radians. */
  pitch?: number;
  turn?: number;
  roll?: number;
}

/** Contact shading fades out over this height above the foot of a piece. */
const AO_HEIGHT = 0.34;
const UP = new THREE.Vector3(0, 1, 0);

/** Position plus rotation (applied in the order turn, pitch, roll) as a matrix. */
export function at(x: number, y: number, z: number, turn = 0, pitch = 0, roll = 0): THREE.Matrix4 {
  return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(pitch, turn, roll, 'YXZ')).setPosition(x, y, z);
}

/**
 * Where a drawing made in the XY plane (Y = up or forward on the drawing) ends up on a piece.
 * `front` faces the approaching runner.
 */
export const facing = {
  front: (x: number, y: number, z: number) => at(x, y, z),
  back: (x: number, y: number, z: number) => at(x, y, z, Math.PI),
  right: (x: number, y: number, z: number) => at(x, y, z, Math.PI / 2),
  left: (x: number, y: number, z: number) => at(x, y, z, -Math.PI / 2),
  /** Lying on top, +Y of the drawing pointing along local -Z. */
  up: (x: number, y: number, z: number) => at(x, y, z, 0, -Math.PI / 2),
  down: (x: number, y: number, z: number) => at(x, y, z, 0, Math.PI / 2),
} as const;

/**
 * Models one piece in its own coordinates: origin at the bottom centre of the piece's box,
 * +X right, +Y up, local -Z the running direction.
 */
export class PieceKit {
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly own: PropMaterials;
  /** Foot-of-object shading applies only where the piece stands on something. */
  grounded = true;
  private readonly toWorld: THREE.Matrix4;

  constructor(
    readonly piece: Piece,
    readonly context: ArtContext,
    /** Extra turn, for objects that are modelled along X but run along Z (width and depth swap). */
    quarterTurn = false,
  ) {
    this.w = quarterTurn ? piece.d : piece.w;
    this.h = piece.h;
    this.d = quarterTurn ? piece.w : piece.d;
    this.own = propMaterials(context.materials);
    this.toWorld = at(piece.x, piece.y, piece.z, piece.yaw + (quarterTurn ? Math.PI / 2 : 0));
  }

  get materials(): ArtContext['materials'] {
    return this.context.materials;
  }

  /** World matrix of a placement given in piece coordinates. */
  world(local: THREE.Matrix4): THREE.Matrix4 {
    return new THREE.Matrix4().multiplyMatrices(this.toWorld, local);
  }

  /** Adds any geometry, placed in piece coordinates. */
  part(material: THREE.Material, geometry: THREE.BufferGeometry, local: THREE.Matrix4, options: PartOptions = {}): this {
    const ao = this.grounded ? (options.ao ?? 0.36) : 0;
    if (ao > 0) shadeFoot(geometry, local, ao);
    this.context.batch.add(material, geometry, this.world(local), options.color);
    return this;
  }

  /** Bevelled box; (x, z) is its centre and y its bottom. */
  box(material: THREE.Material, x: number, y: number, z: number, w: number, h: number, d: number, options: BoxOptions = {}): this {
    const { bevel = 0.012, pitch = 0, turn = 0, roll = 0 } = options;
    // Tall sides get an edge loop where the contact shading ends.
    const row = this.grounded && y < AO_HEIGHT && y + h > AO_HEIGHT * 1.5 ? AO_HEIGHT - y - h / 2 : undefined;
    return this.part(material, bevelBox(w, h, d, bevel, row), at(x, y + h / 2, z, turn, pitch, roll), options);
  }

  /** Round bar between two points. */
  rod(material: THREE.Material, a: Point, b: Point, radius: number, options: PartOptions & { segments?: number } = {}): this {
    const from = new THREE.Vector3(...a);
    const axis = new THREE.Vector3(...b).sub(from);
    const length = axis.length();
    const rotation = new THREE.Quaternion().setFromUnitVectors(UP, axis.divideScalar(length));
    const local = new THREE.Matrix4().makeRotationFromQuaternion(rotation).setPosition(from);
    return this.part(material, rod(radius, length, options.segments ?? 8), local, options);
  }

  /** Square bar between two points, one pair of faces kept vertical. */
  bar(material: THREE.Material, a: Point, b: Point, size: number, options: PartOptions & { bevel?: number } = {}): this {
    const from = new THREE.Vector3(...a);
    const to = new THREE.Vector3(...b);
    const z = to.clone().sub(from);
    const length = z.length();
    z.divideScalar(length);
    const x = new THREE.Vector3().crossVectors(Math.abs(z.y) > 0.99 ? new THREE.Vector3(0, 0, 1) : UP, z).normalize();
    const local = new THREE.Matrix4().makeBasis(x, new THREE.Vector3().crossVectors(z, x), z);
    local.setPosition(from.add(to).multiplyScalar(0.5));
    // Bevels on thin braces would cost triangles nobody sees.
    const bevel = options.bevel ?? (size < 0.05 ? 0 : size * 0.12);
    return this.part(material, bevelBox(size, size, length, bevel), local, options);
  }

  /** Bent round tube through the given points; `steps` is the number of rings between two of them. */
  hose(
    material: THREE.Material,
    points: Point[],
    radius: number,
    options: PartOptions & { segments?: number; steps?: number } = {},
  ): this {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35);
    const geometry = new THREE.TubeGeometry(curve, (points.length - 1) * (options.steps ?? 5), radius, options.segments ?? 6);
    return this.part(material, geometry, new THREE.Matrix4(), options);
  }

  /** Flat drawing (made in the XY plane) painted onto a surface. */
  paint(material: THREE.Material, drawing: THREE.Shape | THREE.BufferGeometry, local: THREE.Matrix4, color?: number): this {
    const geometry = drawing instanceof THREE.Shape ? new THREE.ShapeGeometry(drawing, 24) : drawing;
    return this.part(material, geometry, local, { color, ao: 0 });
  }

  /** Hexagon bolt head sitting on a surface, axis along +Z of the placement. */
  bolt(material: THREE.Material, local: THREE.Matrix4, radius = 0.02, color?: number): this {
    const upright = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    return this.part(material, boltHead(radius), local.clone().multiply(upright), { color, ao: 0 });
  }

  /** Soft contact shadow on the floor around a footprint. */
  contact(x: number, z: number, w: number, d: number, spread = 0.4, strength = 0.42, filled = true): this {
    return this.part(this.own.contact, contactSkirt(w, d, spread, strength, filled), at(x, 0.006, z), { ao: 0 });
  }
}

/** Multiplies the vertex colours with a gradient that is darkest at the floor. */
function shadeFoot(geometry: THREE.BufferGeometry, local: THREE.Matrix4, strength: number): void {
  const position = geometry.getAttribute('position');
  const existing = geometry.getAttribute('color');
  const colors = new Float32Array(position.count * 3);
  const e = local.elements;
  for (let i = 0; i < position.count; i++) {
    const y = e[1] * position.getX(i) + e[5] * position.getY(i) + e[9] * position.getZ(i) + e[13];
    const [r, g, b] = cornerShade(strength * Math.max(0, 1 - Math.max(0, y) / AO_HEIGHT));
    const base = existing ? existing.getX(i) : 1;
    colors.set([base * r, base * g, base * b], i * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
}

/** On which local side (+1 = +X) the course passes a piece, and how high the feet are above its bottom there. */
export function courseBeside(piece: Piece, level: LevelDefinition): { side: number; height: number } {
  const [cos, sin] = [Math.cos(piece.yaw), Math.sin(piece.yaw)];
  let best = { side: 1, height: piece.h / 2 };
  let nearest = Infinity;
  for (let i = 1; i < level.path.length; i++) {
    const [a, b] = [level.path[i - 1], level.path[i]];
    for (let step = 0; step <= 20; step++) {
      const t = step / 20;
      const dx = a.x + (b.x - a.x) * t - piece.x;
      const dz = a.z + (b.z - a.z) * t - piece.z;
      const across = dx * cos - dz * sin;
      const distance = Math.hypot(dx, dz);
      if (distance >= nearest) continue;
      nearest = distance;
      best = { side: Math.sign(across) || 1, height: a.y + (b.y - a.y) * t - piece.y };
    }
  }
  return best;
}
