import { BufferGeometry, Color, Float32BufferAttribute, type Material, type Matrix4, Mesh, Vector3 } from 'three';
import type { Box } from './CollisionWorld';

export type Point = readonly [x: number, y: number, z: number];
/** Vertical sides are named by the compass, as in LevelLayout. */
export type Side = 'n' | 's' | 'e' | 'w';
export type BoxFace = Side | 'top' | 'bottom';

/** Part of a texture atlas, in texture coordinates. */
export interface UvRect { left: number; bottom: number; right: number; top: number }

export const SIDES: readonly Side[] = ['n', 's', 'e', 'w'];
const ALL_FACES: readonly BoxFace[] = [...SIDES, 'top', 'bottom'];

/** Outward direction of each vertical side on the X and Z axes. */
export const OUTWARD: Record<Side, readonly [x: number, z: number]> = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] };

export function sideWidth(box: Box, side: Side): number {
  return side === 'n' || side === 's' ? box.maxX - box.minX : box.maxZ - box.minZ;
}

/**
 * A point on the side of a box, as seen by someone looking straight at it:
 * `right` is metres from its left edge, `y` is world height and `out` is how
 * far the point stands proud of the face.
 */
export function pointOnSide(box: Box, side: Side, right: number, y: number, out: number): Point {
  switch (side) {
    case 's': return [box.minX + right, y, box.maxZ + out];
    case 'n': return [box.maxX - right, y, box.minZ - out];
    case 'e': return [box.maxX + out, y, box.maxZ - right];
    case 'w': return [box.minX - out, y, box.minZ + right];
  }
}

/** A box attached to the side of another, in the same terms as pointOnSide. */
export function boxOnSide(box: Box, side: Side, left: number, right: number, bottom: number, top: number, out: number, inset = 0): Box {
  const a = pointOnSide(box, side, left, bottom, out);
  const b = pointOnSide(box, side, right, top, -inset);
  return {
    minX: Math.min(a[0], b[0]), minY: bottom, minZ: Math.min(a[2], b[2]),
    maxX: Math.max(a[0], b[0]), maxY: top, maxZ: Math.max(a[2], b[2]),
  };
}

export function boxAt(x: number, y: number, z: number, width: number, height: number, depth: number): Box {
  return { minX: x - width / 2, maxX: x + width / 2, minY: y, maxY: y + height, minZ: z - depth / 2, maxZ: z + depth / 2 };
}

/** Corners of a face, anticlockwise from the bottom left as seen from outside. */
function faceCorners(b: Box, face: BoxFace): [Point, Point, Point, Point] {
  if (face === 'top') return [[b.minX, b.maxY, b.maxZ], [b.maxX, b.maxY, b.maxZ], [b.maxX, b.maxY, b.minZ], [b.minX, b.maxY, b.minZ]];
  if (face === 'bottom') return [[b.minX, b.minY, b.minZ], [b.maxX, b.minY, b.minZ], [b.maxX, b.minY, b.maxZ], [b.minX, b.minY, b.maxZ]];
  const width = sideWidth(b, face);
  return [
    pointOnSide(b, face, 0, b.minY, 0), pointOnSide(b, face, width, b.minY, 0),
    pointOnSide(b, face, width, b.maxY, 0), pointOnSide(b, face, 0, b.maxY, 0),
  ];
}

/**
 * Collects shapes that share one material into a single mesh. Colours are
 * stored per vertex, so hundreds of differently coloured parts cost one draw.
 * Texture coordinates come from world position unless an atlas area is given,
 * which keeps concrete joints continuous from one part to the next.
 */
export class LevelMeshBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colours: number[] = [];
  private readonly indices: number[] = [];
  private readonly colour = new Color();
  private readonly edgeA = new Vector3();
  private readonly edgeB = new Vector3();
  private readonly normal = new Vector3();
  private readonly vertex = new Vector3();

  /** @param textureMetres Size in metres of one repeat of the material's texture. */
  constructor(private readonly textureMetres = 1) {}

  /** A flat quad. Corners go anticlockwise, or any way round if `facing` is given. */
  quad(corners: readonly [Point, Point, Point, Point], colour: number, uv?: UvRect, facing?: Point): this {
    const [a, b, c, d] = corners;
    this.edgeA.set(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
    this.edgeB.set(d[0] - b[0], d[1] - b[1], d[2] - b[2]);
    this.normal.crossVectors(this.edgeA, this.edgeB).normalize();
    let flipped = false;
    if (facing && this.normal.x * facing[0] + this.normal.y * facing[1] + this.normal.z * facing[2] < 0) {
      this.normal.negate();
      flipped = true;
    }
    const first = this.positions.length / 3;
    this.colour.set(colour);
    for (const corner of corners) this.pushVertex(corner[0], corner[1], corner[2]);
    if (uv) {
      this.uvs.splice(first * 2, 8, uv.left, uv.bottom, uv.right, uv.bottom, uv.right, uv.top, uv.left, uv.top);
    }
    if (flipped) this.indices.push(first, first + 2, first + 1, first, first + 3, first + 2);
    else this.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
    return this;
  }

  face(box: Box, face: BoxFace, colour: number, uv?: UvRect): this {
    return this.quad(faceCorners(box, face), colour, uv);
  }

  box(box: Box, colour: number, faces: readonly BoxFace[] = ALL_FACES): this {
    for (const face of faces) this.face(box, face, colour);
    return this;
  }

  /** A square bar between two points. */
  bar(from: Point, to: Point, thickness: number, colour: number): this {
    return this.tube(from, to, thickness * Math.SQRT1_2, 4, colour, true);
  }

  /** A round (or, with few sides, faceted) rod between two points. */
  tube(from: Point, to: Point, radius: number, sides: number, colour: number, flat = false): this {
    const along = new Vector3(to[0] - from[0], to[1] - from[1], to[2] - from[2]).normalize();
    const reference = Math.abs(along.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const u = new Vector3().crossVectors(reference, along).normalize();
    const v = new Vector3().crossVectors(along, u);
    const rim = (origin: Point, index: number): Point => {
      // Half a step of rotation puts the flats of a square bar up and sideways.
      const angle = ((index + 0.5) / sides) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      return [origin[0] + u.x * x + v.x * y, origin[1] + u.y * x + v.y * y, origin[2] + u.z * x + v.z * y];
    };
    for (let i = 0; i < sides; i++) {
      const start = this.normals.length;
      this.quad([rim(from, i), rim(from, i + 1), rim(to, i + 1), rim(to, i)], colour);
      if (flat) continue;
      [i, i + 1, i + 1, i].forEach((index, corner) => {
        const angle = ((index + 0.5) / sides) * Math.PI * 2;
        this.normal.copy(u).multiplyScalar(Math.cos(angle)).addScaledVector(v, Math.sin(angle)).toArray(this.normals, start + corner * 3);
      });
    }
    this.cap(to, along, (i) => rim(to, i), sides, colour);
    this.cap(from, along.clone().negate(), (i) => rim(from, -i), sides, colour);
    return this;
  }

  /** Adds a ready-made geometry. The geometry is copied and can be disposed. */
  geometry(source: BufferGeometry, transform: Matrix4, colour: number): this {
    const flat = source.index ? source.toNonIndexed() : source;
    const position = flat.getAttribute('position');
    const normal = flat.getAttribute('normal');
    this.colour.set(colour);
    for (let i = 0; i < position.count; i++) {
      this.vertex.fromBufferAttribute(position, i).applyMatrix4(transform);
      this.normal.fromBufferAttribute(normal, i).transformDirection(transform);
      this.indices.push(this.positions.length / 3);
      this.pushVertex(this.vertex.x, this.vertex.y, this.vertex.z);
    }
    if (flat !== source) flat.dispose();
    return this;
  }

  buildGeometry(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
    geometry.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(this.uvs, 2));
    geometry.setAttribute('color', new Float32BufferAttribute(this.colours, 3));
    geometry.setIndex(this.indices);
    return geometry;
  }

  buildMesh(material: Material, castShadow: boolean): Mesh {
    const mesh = new Mesh(this.buildGeometry(), material);
    mesh.name = `course-${material.name}`;
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    // The course is static and baked in world space.
    mesh.matrixAutoUpdate = false;
    return mesh;
  }

  private cap(centre: Point, facing: Vector3, rim: (index: number) => Point, sides: number, colour: number): void {
    this.colour.set(colour);
    this.normal.copy(facing);
    const first = this.positions.length / 3;
    this.pushVertex(centre[0], centre[1], centre[2]);
    for (let i = 0; i <= sides; i++) {
      const point = rim(i);
      this.pushVertex(point[0], point[1], point[2]);
      if (i > 0) this.indices.push(first, first + i, first + i + 1);
    }
  }

  private pushVertex(x: number, y: number, z: number): void {
    const { normal, colour, textureMetres: size } = this;
    this.positions.push(x, y, z);
    this.normals.push(normal.x, normal.y, normal.z);
    this.colours.push(colour.r, colour.g, colour.b);
    if (Math.abs(normal.y) > 0.7) this.uvs.push(x / size, -z / size);
    else if (Math.abs(normal.x) > 0.7) this.uvs.push(z / size, y / size);
    else this.uvs.push(x / size, y / size);
  }
}
