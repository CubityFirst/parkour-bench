/**
 * Turns a flat list of `Part`s into a few merged meshes (one per material, split into
 * spatial chunks where that pays off), with world-scaled UVs and vertex colours that carry
 * baked ambient occlusion and each part's tint.
 *
 * Geometry is written straight into typed arrays: no per-part geometry objects, so
 * a level of a thousand parts builds in a few milliseconds.
 */
import { Box3, BufferAttribute, BufferGeometry, Group, Mesh, Sphere, Vector3 } from 'three';
import type { BuildMergedMeshes, MaterialKey, Part } from './types';

// --- chunking ---------------------------------------------------------------------------------

/** Preferred size of a spatial chunk in X and Z, so frustum culling can drop what is off screen. */
const CHUNK_METRES = 80;
/** A chunk must be worth its draw call: a material is only split while its chunks average this many vertices. */
const MIN_CHUNK_VERTICES = 2400;
/** Upper bound on chunks per material, which keeps the draw-call count predictable for any level size. */
const MAX_CHUNKS_PER_MATERIAL = 6;

// --- ambient occlusion (vertex-colour multipliers, 1 = fully open) ------------------------------

/** Faces that look straight down. */
const OCCLUSION_UNDERSIDE = 0.74;
/** Bottom edge of a short prop: the gradient spans its whole height, so it reads strong and tight. */
const OCCLUSION_PROP_BASE = 0.74;
/** Bottom edge of a tall wall. */
const OCCLUSION_WALL_BASE = 0.8;
/** Upright parts at least this tall get an extra edge loop that keeps the contact shadow short. */
const TALL_PART_METRES = 2.5;
/** Height of that edge loop above the base. */
const CONTACT_METRES = 1;
/** Above the contact shadow a wall keeps a long, gentle gradient that deepens with its height (street canyons). */
const WALL_GRADIENT_MIN = 0.03;
const WALL_GRADIENT_PER_METRE = 0.0018;
const WALL_GRADIENT_MAX = 0.12;
/** Per-part brightness spread, so repeated props do not look stamped. */
const BRIGHTNESS_VARIATION = 0.025;
/** Large parts are often neighbours in one wall or floor: they get a smaller spread so no tone step shows. */
const BRIGHTNESS_VARIATION_LARGE = 0.01;
const SMALL_PART_METRES = 4;
const LARGE_PART_METRES = 16;

// --- primitives -------------------------------------------------------------------------------

/**
 * Box faces as rows of: normal, tangent a, tangent b (local axes), with a x b = normal, so the
 * corners (-a,-b) (+a,-b) (+a,+b) (-a,+b) wind counter-clockwise seen from outside.
 * The four side faces come first and have b = +Y: their vertex rows run bottom to top.
 */
const BOX_FACES = [
  1, 0, 0, 0, 0, -1, 0, 1, 0,
  -1, 0, 0, 0, 0, 1, 0, 1, 0,
  0, 0, 1, 1, 0, 0, 0, 1, 0,
  0, 0, -1, -1, 0, 0, 0, 1, 0,
  0, 1, 0, 0, 0, 1, 1, 0, 0,
  0, -1, 0, 1, 0, 0, 0, 0, 1,
];

const THIN_CYLINDER_METRES = 0.6;

function cylinderSegments(part: Part): number {
  return Math.max(part.sx, part.sz) < THIN_CYLINDER_METRES ? 12 : 16;
}

const unitCircles = new Map<number, Float32Array>();

/** Interleaved cos / sin of `segments + 1` evenly spaced angles (the last repeats the first: the UV seam). */
function unitCircle(segments: number): Float32Array {
  let circle = unitCircles.get(segments);
  if (!circle) {
    circle = new Float32Array((segments + 1) * 2);
    for (let step = 0; step <= segments; step++) {
      const angle = ((step % segments) / segments) * Math.PI * 2;
      circle[step * 2] = Math.cos(angle);
      circle[step * 2 + 1] = Math.sin(angle);
    }
    unitCircles.set(segments, circle);
  }
  return circle;
}

/** True when the part's sides get the extra contact-shadow edge loop. Only upright parts: their local Y is world Y. */
function hasContactLoop(part: Part, occlusion: boolean): boolean {
  return occlusion && part.sy >= TALL_PART_METRES && !part.rotX && !part.rotZ;
}

function vertexCount(part: Part, contactLoop: boolean): number {
  const rows = contactLoop ? 3 : 2;
  if (part.shape === 'cylinder') {
    const segments = cylinderSegments(part);
    return (segments + 1) * rows + segments * 2;
  }
  return 8 + 8 * rows; // top + bottom, and four sides of `rows` vertex pairs
}

function indexCount(part: Part, contactLoop: boolean): number {
  const bands = contactLoop ? 2 : 1;
  if (part.shape === 'cylinder') {
    const segments = cylinderSegments(part);
    return segments * bands * 6 + (segments - 2) * 6;
  }
  return 12 + 24 * bands;
}

/** Deterministic brightness multiplier from the part's position (hashed at centimetre resolution). */
function partBrightness(part: Part): number {
  let hash =
    Math.imul(Math.round(part.x * 100), 0x9e3779b1) ^
    Math.imul(Math.round(part.y * 100), 0x85ebca6b) ^
    Math.imul(Math.round(part.z * 100), 0xc2b2ae35);
  hash = Math.imul(hash ^ (hash >>> 15), 0x2c1b3c6d);
  hash = Math.imul(hash ^ (hash >>> 12), 0x297a2d39);
  hash ^= hash >>> 15;
  const signed = (hash >>> 0) / 0x7fffffff - 1;
  const largest = Math.max(part.sx, part.sy, part.sz);
  const blend = Math.min(1, Math.max(0, (largest - SMALL_PART_METRES) / (LARGE_PART_METRES - SMALL_PART_METRES)));
  return 1 + signed * (BRIGHTNESS_VARIATION + (BRIGHTNESS_VARIATION_LARGE - BRIGHTNESS_VARIATION) * blend);
}

/** Writes the vertices and triangles of one chunk. `begin` sets up a part, then its primitives are pushed. */
class ChunkWriter {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly uvs: Float32Array;
  readonly colors: Float32Array;
  readonly indices: Uint16Array | Uint32Array;
  /** Number of vertices written so far (the index the next vertex will get). */
  vertices = 0;
  private indexCursor = 0;

  /** Where the current part's centre lies in its texture frame (see `begin`). */
  originX = 0;
  originY = 0;
  originZ = 0;

  // Rotation matrix (row-major) and centre of the current part.
  private m11 = 1;
  private m12 = 0;
  private m13 = 0;
  private m21 = 0;
  private m22 = 1;
  private m23 = 0;
  private m31 = 0;
  private m32 = 0;
  private m33 = 1;
  private centreX = 0;
  private centreY = 0;
  private centreZ = 0;

  // Ambient-occlusion profile of the current part.
  private baseY = 0;
  private height = 1;
  private contactLoop = false;
  private baseShade = 1;
  private wallShade = 1;
  private brightness = 1;

  // `Part.tint` of the current part.
  private tintR = 1;
  private tintG = 1;
  private tintB = 1;

  constructor(
    vertexTotal: number,
    indexTotal: number,
    /** Texture repeats per metre. */
    private readonly uvScale: number,
    private readonly occlusion: boolean,
  ) {
    this.positions = new Float32Array(vertexTotal * 3);
    this.normals = new Float32Array(vertexTotal * 3);
    this.uvs = new Float32Array(vertexTotal * 2);
    this.colors = new Float32Array(vertexTotal * 3);
    this.indices = vertexTotal > 65535 ? new Uint32Array(indexTotal) : new Uint16Array(indexTotal);
  }

  begin(part: Part, contactLoop: boolean): void {
    const rotY = part.rotY ?? 0;
    const rotX = part.rotX ?? 0;
    const rotZ = part.rotZ ?? 0;
    if (rotY === 0 && rotX === 0 && rotZ === 0) {
      this.m11 = this.m22 = this.m33 = 1;
      this.m12 = this.m13 = this.m21 = this.m23 = this.m31 = this.m32 = 0;
    } else {
      // "Y, then X, then Z" is three.js Euler order 'YXZ' (R = Ry * Rx * Rz): the part is turned to
      // its heading first, then pitched and rolled about its own axes, like a first-person camera.
      const cx = Math.cos(rotX);
      const sx = Math.sin(rotX);
      const cy = Math.cos(rotY);
      const sy = Math.sin(rotY);
      const cz = Math.cos(rotZ);
      const sz = Math.sin(rotZ);
      this.m11 = cy * cz + sy * sz * sx;
      this.m12 = sy * cz * sx - cy * sz;
      this.m13 = cx * sy;
      this.m21 = cx * sz;
      this.m22 = cx * cz;
      this.m23 = -sx;
      this.m31 = cy * sz * sx - sy * cz;
      this.m32 = sy * sz + cy * cz * sx;
      this.m33 = cx * cy;
    }
    this.centreX = part.x;
    this.centreY = part.y;
    this.centreZ = part.z;

    // Textures are projected from world coordinates turned into the part's own frame (the inverse
    // rotation is the transpose). Unrotated parts therefore use plain world coordinates, and
    // neighbouring parts that share a rotation still line up with each other.
    this.originX = this.m11 * part.x + this.m21 * part.y + this.m31 * part.z;
    this.originY = this.m12 * part.x + this.m22 * part.y + this.m32 * part.z;
    this.originZ = this.m13 * part.x + this.m23 * part.y + this.m33 * part.z;

    this.tintR = part.tint?.[0] ?? 1;
    this.tintG = part.tint?.[1] ?? 1;
    this.tintB = part.tint?.[2] ?? 1;

    if (!this.occlusion) return;
    // Vertical half extent of the rotated primitive: how far its lowest point is below the centre.
    const halfX = part.sx / 2;
    const halfY = part.sy / 2;
    const halfZ = part.sz / 2;
    const halfExtent =
      part.shape === 'cylinder'
        ? Math.abs(this.m22) * halfY + Math.hypot(this.m21 * halfX, this.m23 * halfZ)
        : Math.abs(this.m21) * halfX + Math.abs(this.m22) * halfY + Math.abs(this.m23) * halfZ;
    this.baseY = part.y - halfExtent;
    this.height = Math.max(halfExtent * 2, 1e-4);
    this.contactLoop = contactLoop;
    this.baseShade = contactLoop ? OCCLUSION_WALL_BASE : OCCLUSION_PROP_BASE;
    this.wallShade =
      1 - Math.min(WALL_GRADIENT_MAX, WALL_GRADIENT_MIN + WALL_GRADIENT_PER_METRE * this.height);
    this.brightness = partBrightness(part);
  }

  /**
   * Adds a vertex given in the part's local frame and returns its index.
   * `u`, `v` are texture-frame metres (local coordinates plus `origin*`).
   */
  vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, v: number): number {
    const index = this.vertices++;
    const worldY = this.centreY + this.m21 * x + this.m22 * y + this.m23 * z;
    const normalY = this.m21 * nx + this.m22 * ny + this.m23 * nz;
    const offset = index * 3;
    this.positions[offset] = this.centreX + this.m11 * x + this.m12 * y + this.m13 * z;
    this.positions[offset + 1] = worldY;
    this.positions[offset + 2] = this.centreZ + this.m31 * x + this.m32 * y + this.m33 * z;
    this.normals[offset] = this.m11 * nx + this.m12 * ny + this.m13 * nz;
    this.normals[offset + 1] = normalY;
    this.normals[offset + 2] = this.m31 * nx + this.m32 * ny + this.m33 * nz;
    this.uvs[index * 2] = u * this.uvScale;
    this.uvs[index * 2 + 1] = v * this.uvScale;
    const shade = this.occlusion ? this.shade(normalY, worldY) : 1;
    this.colors[offset] = shade * this.tintR;
    this.colors[offset + 1] = shade * this.tintG;
    this.colors[offset + 2] = shade * this.tintB;
    return index;
  }

  /**
   * Ambient occlusion from two cheap cues: how high the vertex sits on its part (contact shadow
   * at the base) and which way its surface faces (open tops stay white, undersides are darkest).
   */
  private shade(normalY: number, worldY: number): number {
    const above = Math.min(this.height, Math.max(0, worldY - this.baseY));
    let side: number;
    if (!this.contactLoop) {
      side = this.baseShade + (1 - this.baseShade) * (above / this.height);
    } else if (above <= CONTACT_METRES) {
      side = this.baseShade + (this.wallShade - this.baseShade) * (above / CONTACT_METRES);
    } else {
      side = this.wallShade + (1 - this.wallShade) * ((above - CONTACT_METRES) / (this.height - CONTACT_METRES));
    }
    const facing = normalY >= 0 ? side + (1 - side) * normalY : side + (OCCLUSION_UNDERSIDE - side) * -normalY;
    return facing * this.brightness;
  }

  triangle(a: number, b: number, c: number): void {
    this.indices[this.indexCursor++] = a;
    this.indices[this.indexCursor++] = b;
    this.indices[this.indexCursor++] = c;
  }

  /** Two triangles for the quad a-b-c-d (given counter-clockwise). */
  quad(a: number, b: number, c: number, d: number): void {
    this.triangle(a, b, c);
    this.triangle(a, c, d);
  }
}

function writeBox(writer: ChunkWriter, part: Part, contactLoop: boolean): void {
  const halfX = part.sx / 2;
  const halfY = part.sy / 2;
  const halfZ = part.sz / 2;
  for (let face = 0; face < 6; face++) {
    const o = face * 9;
    const nx = BOX_FACES[o];
    const ny = BOX_FACES[o + 1];
    const nz = BOX_FACES[o + 2];
    const rows = contactLoop && ny === 0 ? 3 : 2;
    const first = writer.vertices;
    for (let row = 0; row < rows; row++) {
      // Position along tangent b in half sizes: bottom edge, (contact loop), top edge.
      const along = row === 0 ? -1 : row === rows - 1 ? 1 : -1 + CONTACT_METRES / halfY;
      for (let across = -1; across <= 1; across += 2) {
        const x = (nx + BOX_FACES[o + 3] * across + BOX_FACES[o + 6] * along) * halfX;
        const y = (ny + BOX_FACES[o + 4] * across + BOX_FACES[o + 7] * along) * halfY;
        const z = (nz + BOX_FACES[o + 5] * across + BOX_FACES[o + 8] * along) * halfZ;
        // Box projection: drop the axis the face looks along. Walls keep V vertical.
        const u = nx !== 0 ? z + writer.originZ : x + writer.originX;
        const v = ny !== 0 ? z + writer.originZ : y + writer.originY;
        writer.vertex(x, y, z, nx, ny, nz, u, v);
      }
    }
    for (let row = 0; row < rows - 1; row++) {
      const left = first + row * 2;
      writer.quad(left, left + 1, left + 3, left + 2);
    }
  }
}

function writeCylinder(writer: ChunkWriter, part: Part, contactLoop: boolean): void {
  const radiusX = part.sx / 2;
  const radiusZ = part.sz / 2;
  const halfY = part.sy / 2;
  const segments = cylinderSegments(part);
  const circle = unitCircle(segments);
  const rings = contactLoop ? 3 : 2;
  // The texture wraps around the barrel at its true scale; the unavoidable seam is offset by the
  // part's position so identical pipes do not all show the same slice of the tile.
  const arcMetres = (Math.PI * (radiusX + radiusZ)) / segments;
  const seam = writer.originX + writer.originZ;

  const firstSide = writer.vertices;
  for (let ring = 0; ring < rings; ring++) {
    const y = ring === 0 ? -halfY : ring === rings - 1 ? halfY : -halfY + CONTACT_METRES;
    for (let step = 0; step <= segments; step++) {
      const cos = circle[step * 2];
      const sin = circle[step * 2 + 1];
      // Normal of an ellipse (the gradient of its implicit equation); for a circle this is (cos, sin).
      const normalLength = Math.hypot(cos * radiusZ, sin * radiusX) || 1;
      writer.vertex(
        cos * radiusX,
        y,
        sin * radiusZ,
        (cos * radiusZ) / normalLength,
        0,
        (sin * radiusX) / normalLength,
        seam + step * arcMetres,
        y + writer.originY,
      );
    }
  }
  for (let ring = 0; ring < rings - 1; ring++) {
    for (let step = 0; step < segments; step++) {
      const lower = firstSide + ring * (segments + 1) + step;
      const upper = lower + segments + 1;
      // Angles advance from +X toward +Z, which is clockwise seen from above.
      writer.quad(lower, upper, upper + 1, lower + 1);
    }
  }

  for (let cap = -1; cap <= 1; cap += 2) {
    const firstCap = writer.vertices;
    for (let step = 0; step < segments; step++) {
      const x = circle[step * 2] * radiusX;
      const z = circle[step * 2 + 1] * radiusZ;
      writer.vertex(x, cap * halfY, z, 0, cap, 0, x + writer.originX, z + writer.originZ);
    }
    for (let step = 1; step < segments - 1; step++) {
      if (cap > 0) writer.triangle(firstCap, firstCap + step + 1, firstCap + step);
      else writer.triangle(firstCap, firstCap + step, firstCap + step + 1);
    }
  }
}

function buildChunkGeometry(parts: readonly Part[], metresPerTile: number, occlusion: boolean): BufferGeometry {
  let vertexTotal = 0;
  let indexTotal = 0;
  for (const part of parts) {
    const contactLoop = hasContactLoop(part, occlusion);
    vertexTotal += vertexCount(part, contactLoop);
    indexTotal += indexCount(part, contactLoop);
  }

  const writer = new ChunkWriter(vertexTotal, indexTotal, 1 / metresPerTile, occlusion);
  for (const part of parts) {
    const contactLoop = hasContactLoop(part, occlusion);
    writer.begin(part, contactLoop);
    if (part.shape === 'cylinder') writeCylinder(writer, part, contactLoop);
    else writeBox(writer, part, contactLoop);
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(writer.positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(writer.normals, 3));
  geometry.setAttribute('uv', new BufferAttribute(writer.uvs, 2));
  geometry.setAttribute('color', new BufferAttribute(writer.colors, 3));
  geometry.setIndex(new BufferAttribute(writer.indices, 1));

  // Bounds for frustum culling, straight from the typed array.
  const { positions } = writer;
  const box = new Box3();
  box.setFromArray(positions);
  const centre = box.getCenter(new Vector3());
  let radiusSquared = 0;
  for (let i = 0; i < positions.length; i += 3) {
    const dx = positions[i] - centre.x;
    const dy = positions[i + 1] - centre.y;
    const dz = positions[i + 2] - centre.z;
    radiusSquared = Math.max(radiusSquared, dx * dx + dy * dy + dz * dz);
  }
  geometry.boundingBox = box;
  geometry.boundingSphere = new Sphere(centre, Math.sqrt(radiusSquared));
  return geometry;
}

/** All parts that share a material and a shadow-casting state. */
interface Batch {
  key: MaterialKey;
  castsShadow: boolean;
  parts: Part[];
  vertices: number;
}

/**
 * Splits a batch into spatial chunks: 80 m cells where the batch is dense enough, otherwise
 * larger cells (doubling until the chunk budget is met), so sparse materials stay one draw call.
 */
function splitIntoChunks(batch: Batch): Part[][] {
  const budget = Math.min(MAX_CHUNKS_PER_MATERIAL, Math.floor(batch.vertices / MIN_CHUNK_VERTICES));
  if (budget <= 1) return [batch.parts];

  // Cells are measured from the batch's own corner, so one big enough cell always holds everything.
  let minX = Infinity;
  let minZ = Infinity;
  for (const part of batch.parts) {
    minX = Math.min(minX, part.x);
    minZ = Math.min(minZ, part.z);
  }
  for (let cellMetres = CHUNK_METRES; ; cellMetres *= 2) {
    const cells = new Map<number, Part[]>();
    for (const part of batch.parts) {
      const cell = Math.floor((part.x - minX) / cellMetres) * 65536 + Math.floor((part.z - minZ) / cellMetres);
      const members = cells.get(cell);
      if (members) members.push(part);
      else cells.set(cell, [part]);
    }
    if (cells.size <= budget) return [...cells.values()];
  }
}

/** Disposes every geometry created by `buildMergedMeshes` for this group (materials are shared and stay alive). */
export function disposeGroup(group: Group): void {
  group.traverse((object) => {
    if (object instanceof Mesh) object.geometry.dispose();
  });
  // Detach the meshes: rendering a disposed geometry would silently upload it again.
  group.clear();
}

export const buildMergedMeshes: BuildMergedMeshes = (parts, materials, options = {}) => {
  const castShadow = options.castShadow ?? true;
  const receiveShadow = options.receiveShadow ?? true;
  const occlusion = options.ambientOcclusion ?? true;
  const group = new Group();
  group.name = options.name ?? 'merged-parts';

  const batches = new Map<string, Batch>();
  for (const part of parts) {
    const castsShadow = castShadow && part.shadow !== false;
    const id = castsShadow ? part.mat : `${part.mat}:no-shadow`;
    let batch = batches.get(id);
    if (!batch) {
      batch = { key: part.mat, castsShadow, parts: [], vertices: 0 };
      batches.set(id, batch);
    }
    batch.parts.push(part);
    batch.vertices += vertexCount(part, hasContactLoop(part, occlusion));
  }

  for (const [id, batch] of batches) {
    const chunks = splitIntoChunks(batch);
    chunks.forEach((chunkParts, chunkIndex) => {
      const geometry = buildChunkGeometry(chunkParts, materials.tileSize(batch.key), occlusion);
      const mesh = new Mesh(geometry, materials.get(batch.key));
      mesh.name = chunks.length > 1 ? `${id}#${chunkIndex}` : id;
      mesh.castShadow = batch.castsShadow;
      mesh.receiveShadow = receiveShadow;
      // The transform is baked into the vertices: nothing to recompute per frame.
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    });
  }
  return group;
};
