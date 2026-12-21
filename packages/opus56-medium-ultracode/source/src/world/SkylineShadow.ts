import { DataTexture, DataUtils, HalfFloatType, RedFormat, Vector4 } from 'three';

/**
 * Sun shadows for the whole city in one small texture.
 *
 * Nothing in the city moves, so instead of a huge shadow map we store, for each
 * small square of ground, how high the shadow above it reaches. A surface is in
 * sunlight when it is higher than that: a few texture reads, at any distance.
 */
export class SkylineShadow {
  private readonly heights: Float32Array;
  private readonly cell: number;

  constructor(
    private readonly originX: number,
    private readonly originZ: number,
    private readonly span: number,
    private readonly size = 2048,
  ) {
    this.cell = span / size;
    this.heights = new Float32Array(size * size).fill(-10000);
  }

  /** Raises the ground under a box to its roof. */
  addBox(minX: number, maxX: number, minZ: number, maxZ: number, top: number): void {
    const toCell = (value: number, origin: number): number =>
      Math.min(this.size, Math.max(0, Math.round((value - origin) / this.cell)));
    const x1 = toCell(maxX, this.originX);
    const z1 = toCell(maxZ, this.originZ);
    for (let z = toCell(minZ, this.originZ); z < z1; z++) {
      for (let x = toCell(minX, this.originX); x < x1; x++) {
        const i = z * this.size + x;
        this.heights[i] = Math.max(this.heights[i], top);
      }
    }
  }

  /**
   * Sweeps the heights away from the sun, one line of cells at a time. Every ray
   * keeps its own running height and picks its cell by rounding: blending
   * neighbouring rays instead would wear the corners of every shadow round.
   */
  build(sun: { x: number; y: number; z: number }): { texture: DataTexture; area: Vector4 } {
    const { size, heights } = this;
    const alongX = Math.abs(sun.x) >= Math.abs(sun.z);
    const major = alongX ? sun.x : sun.z;
    const sideways = (alongX ? sun.z : sun.x) / Math.abs(major);
    const drop = (this.cell * sun.y) / Math.abs(major);
    const majorStride = alongX ? 1 : size;
    const minorStride = alongX ? size : 1;

    // Rays also enter through the side of the map, so there are more than `size`.
    const drift = Math.round((size - 1) * sideways);
    const firstRay = Math.min(0, drift);
    const rays = new Float32Array(size + Math.abs(drift)).fill(-10000);
    for (let step = 0; step < size; step++) {
      const line = (major > 0 ? size - 1 - step : step) * majorStride;
      const ray = Math.round(step * sideways) - firstRay;
      for (let i = 0; i < size; i++) {
        const index = line + i * minorStride;
        const height = Math.max(heights[index], rays[ray + i] - drop);
        rays[ray + i] = height;
        heights[index] = height;
      }
    }

    // A plain loop: Uint16Array.from with a callback is many times slower.
    const texels = new Uint16Array(heights.length);
    for (let i = 0; i < texels.length; i++) texels[i] = DataUtils.toHalfFloat(heights[i]);
    const texture = new DataTexture(texels, size, size, RedFormat, HalfFloatType);
    texture.needsUpdate = true;
    return { texture, area: new Vector4(this.originX, this.originZ, 1 / this.span, 1 / this.span) };
  }
}
