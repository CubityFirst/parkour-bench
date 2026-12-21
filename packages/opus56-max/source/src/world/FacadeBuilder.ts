import { BufferAttribute, BufferGeometry, Color } from 'three';

export const Pattern = {
  ribbon: 0,
  punched: 1,
  curtain: 2,
  fins: 3,
  blank: 4,
} as const;
export type PatternId = (typeof Pattern)[keyof typeof Pattern];

export interface FacadeStyle {
  pattern: PatternId;
  floorHeight: number;
  bay: number;
  wall: number;
  glass: number;
  /** Varies blinds, tint and lit windows from one building to the next. */
  seed: number;
}

const wallColor = new Color();
const glassColor = new Color();

/**
 * Collects building walls into one mesh. A wall is a single quad: windows,
 * mullions and blinds are drawn by the facade shader from the attributes
 * stored here, so a tower costs four quads however many windows it has.
 */
export class FacadeBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  /** Metres from the left edge, metres down from the top, width, height. */
  private readonly spans: number[] = [];
  /** pattern, floor height, bay width, seed */
  private readonly styles: number[] = [];
  private readonly walls: number[] = [];
  private readonly glasses: number[] = [];
  private readonly indices: number[] = [];

  get vertexCount(): number {
    return this.positions.length / 3;
  }

  /**
   * One wall from (ax, az) to (bx, bz), given left to right as seen from
   * outside. The top corners may be pulled in for tapering towers.
   */
  wall(
    ax: number,
    az: number,
    bx: number,
    bz: number,
    bottom: number,
    top: number,
    style: FacadeStyle,
    lean?: { ax: number; az: number; bx: number; bz: number; topB?: number },
  ): void {
    const dx = bx - ax;
    const dz = bz - az;
    const width = Math.hypot(dx, dz);
    const height = top - bottom;
    const topAx = lean?.ax ?? ax;
    const topAz = lean?.az ?? az;
    const topBx = lean?.bx ?? bx;
    const topBz = lean?.bz ?? bz;
    const topB = lean?.topB ?? top;

    // Normal from the actual corners, so leaning walls shade correctly.
    const upX = topAx - ax;
    const upZ = topAz - az;
    const nx = -dz * height;
    const ny = dz * upX - dx * upZ;
    const nz = dx * height;
    const length = Math.hypot(nx, ny, nz) || 1;

    const first = this.vertexCount;
    this.positions.push(ax, bottom, az, bx, bottom, bz, topBx, topB, topBz, topAx, top, topAz);
    this.spans.push(0, height, width, height);
    this.spans.push(width, height, width, height);
    this.spans.push(width, top - topB, width, height);
    this.spans.push(0, 0, width, height);
    wallColor.setHex(style.wall);
    glassColor.setHex(style.glass);
    for (let i = 0; i < 4; i++) {
      this.normals.push(nx / length, ny / length, nz / length);
      this.styles.push(style.pattern, style.floorHeight, style.bay, style.seed);
      this.walls.push(wallColor.r, wallColor.g, wallColor.b);
      this.glasses.push(glassColor.r, glassColor.g, glassColor.b);
    }
    this.indices.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  /** Walls around a convex footprint listed counter-clockwise from above. */
  ring(
    corners: readonly (readonly [number, number])[],
    bottom: number,
    top: number,
    style: FacadeStyle,
    taper = 1,
  ): void {
    let centerX = 0;
    let centerZ = 0;
    for (const [x, z] of corners) {
      centerX += x / corners.length;
      centerZ += z / corners.length;
    }
    corners.forEach(([ax, az], i) => {
      const [bx, bz] = corners[(i + 1) % corners.length] as readonly [number, number];
      if (taper === 1) {
        this.wall(ax, az, bx, bz, bottom, top, style);
        return;
      }
      this.wall(ax, az, bx, bz, bottom, top, style, {
        ax: centerX + (ax - centerX) * taper,
        az: centerZ + (az - centerZ) * taper,
        bx: centerX + (bx - centerX) * taper,
        bz: centerZ + (bz - centerZ) * taper,
      });
    });
  }

  /** The four walls of an axis-aligned block. */
  block(
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    bottom: number,
    top: number,
    style: FacadeStyle,
  ): void {
    this.ring(
      [
        [x0, z1],
        [x1, z1],
        [x1, z0],
        [x0, z0],
      ],
      bottom,
      top,
      style,
    );
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    const floats = (data: number[], size: number): BufferAttribute =>
      new BufferAttribute(new Float32Array(data), size);
    geometry.setAttribute('position', floats(this.positions, 3));
    geometry.setAttribute('normal', floats(this.normals, 3));
    geometry.setAttribute('span', floats(this.spans, 4));
    geometry.setAttribute('facade', floats(this.styles, 4));
    geometry.setAttribute('wallColor', floats(this.walls, 3));
    geometry.setAttribute('glassColor', floats(this.glasses, 3));
    geometry.setIndex(new BufferAttribute(new Uint32Array(this.indices), 1));
    geometry.computeBoundingSphere();
    return geometry;
  }
}
