import * as THREE from 'three';
import { SUN_DIRECTION } from '../Atmosphere.ts';

/** A box-shaped volume that casts a sun shadow. */
export interface Volume {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  top: number;
}

const horizontal = Math.hypot(SUN_DIRECTION.x, SUN_DIRECTION.z);
/** Horizontal unit direction towards the sun. */
const SUN_X = SUN_DIRECTION.x / horizontal;
const SUN_Z = SUN_DIRECTION.z / horizontal;
/** How much a shadow drops per metre away from the building. */
export const SUN_SLOPE = SUN_DIRECTION.y / horizontal;

/**
 * Distance from a point towards the sun until it enters the footprint, or -1
 * if it never does or the point is inside.
 */
export function distanceTowardsSun(x: number, z: number, footprint: Volume): number {
  const x1 = (footprint.minX - x) / SUN_X;
  const x2 = (footprint.maxX - x) / SUN_X;
  const z1 = (footprint.minZ - z) / SUN_Z;
  const z2 = (footprint.maxZ - z) / SUN_Z;
  const enter = Math.max(Math.min(x1, x2), Math.min(z1, z2));
  const leave = Math.min(Math.max(x1, x2), Math.max(z1, z2));
  return enter > 0 && enter < leave ? enter : -1;
}

/**
 * Bakes, for every map point, the height below which it lies in shadow (red)
 * and the smoothed height of the surrounding buildings (green), which darkens
 * street canyons.
 */
export class SunShade {
  readonly texture: THREE.DataTexture;
  /** xy: world position of the corner, zw: 1 / size, as the shader needs it. */
  readonly area: THREE.Vector4;
  private readonly shadow: Float32Array;
  private readonly resolution: number;
  private readonly originX: number;
  private readonly originZ: number;
  private readonly texel: number;

  constructor(volumes: readonly Volume[], options: { centerX: number; centerZ: number; size: number; resolution: number; ground: number }) {
    const { size, resolution, ground } = options;
    this.resolution = resolution;
    this.originX = options.centerX - size / 2;
    this.originZ = options.centerZ - size / 2;
    this.texel = size / resolution;
    this.area = new THREE.Vector4(this.originX, this.originZ, 1 / size, 1 / size);
    this.shadow = new Float32Array(resolution * resolution).fill(ground);
    for (const volume of volumes) this.castShadow(volume, ground);

    const canyon = this.surroundingHeights(volumes, ground);
    const data = new Uint16Array(resolution * resolution * 2);
    const toHalf = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < this.shadow.length; i++) {
      data[i * 2] = toHalf(this.shadow[i]);
      data[i * 2 + 1] = toHalf(canyon(i % resolution, Math.floor(i / resolution)));
    }
    this.texture = new THREE.DataTexture(data, resolution, resolution, THREE.RGFormat, THREE.HalfFloatType);
    this.texture.minFilter = this.texture.magFilter = THREE.LinearFilter;
    this.texture.needsUpdate = true;
  }

  /** Height below which the point is in shadow. */
  heightAt(x: number, z: number): number {
    const column = Math.floor((x - this.originX) / this.texel);
    const row = Math.floor((z - this.originZ) / this.texel);
    if (column < 0 || row < 0 || column >= this.resolution || row >= this.resolution) return -Infinity;
    return this.shadow[row * this.resolution + column];
  }

  private castShadow(volume: Volume, ground: number): void {
    const { resolution, texel, originX, originZ, shadow } = this;
    const reach = (volume.top - ground) / SUN_SLOPE;
    const endX = -SUN_X * reach;
    const endZ = -SUN_Z * reach;
    // The outermost texels stay lit, because the texture is clamped beyond them.
    const clampIndex = (value: number) => Math.min(resolution - 2, Math.max(1, value));
    const firstColumn = clampIndex(Math.floor((volume.minX + Math.min(0, endX) - originX) / texel));
    const lastColumn = clampIndex(Math.ceil((volume.maxX + Math.max(0, endX) - originX) / texel));
    const firstRow = clampIndex(Math.floor((volume.minZ + Math.min(0, endZ) - originZ) / texel));
    const lastRow = clampIndex(Math.ceil((volume.maxZ + Math.max(0, endZ) - originZ) / texel));
    for (let row = firstRow; row <= lastRow; row++) {
      const z = originZ + (row + 0.5) * texel;
      for (let column = firstColumn; column <= lastColumn; column++) {
        const distance = distanceTowardsSun(originX + (column + 0.5) * texel, z, volume);
        if (distance < 0) continue;
        const height = volume.top - distance * SUN_SLOPE;
        const index = row * resolution + column;
        if (height > shadow[index]) shadow[index] = height;
      }
    }
  }

  /** Building heights on a coarse grid, blurred, returned as a smooth lookup. */
  private surroundingHeights(volumes: readonly Volume[], ground: number): (column: number, row: number) => number {
    const step = 4;
    const n = Math.ceil(this.resolution / step);
    const cell = this.texel * step;
    let heights = new Float32Array(n * n).fill(ground);
    for (const volume of volumes) {
      const x0 = Math.max(0, Math.round((volume.minX - this.originX) / cell));
      const x1 = Math.min(n, Math.round((volume.maxX - this.originX) / cell));
      const z0 = Math.max(0, Math.round((volume.minZ - this.originZ) / cell));
      const z1 = Math.min(n, Math.round((volume.maxZ - this.originZ) / cell));
      for (let z = z0; z < z1; z++) {
        for (let x = x0; x < x1; x++) heights[z * n + x] = Math.max(heights[z * n + x], volume.top);
      }
    }
    const radius = Math.max(1, Math.round(11 / cell));
    for (let pass = 0; pass < 2; pass++) {
      for (const [strideAlong, strideAcross] of [[1, n], [n, 1]]) {
        const blurred = new Float32Array(n * n);
        for (let line = 0; line < n; line++) {
          for (let i = 0; i < n; i++) {
            let sum = 0;
            for (let k = -radius; k <= radius; k++) {
              sum += heights[line * strideAcross + Math.min(n - 1, Math.max(0, i + k)) * strideAlong];
            }
            blurred[line * strideAcross + i * strideAlong] = sum / (radius * 2 + 1);
          }
        }
        heights = blurred;
      }
    }
    return (column, row) => {
      const x = Math.min(n - 1.001, Math.max(0, column / step - 0.5));
      const z = Math.min(n - 1.001, Math.max(0, row / step - 0.5));
      const ix = Math.floor(x);
      const iz = Math.floor(z);
      const fx = x - ix;
      const fz = z - iz;
      const i = iz * n + ix;
      return (heights[i] * (1 - fx) + heights[i + 1] * fx) * (1 - fz)
        + (heights[i + n] * (1 - fx) + heights[i + n + 1] * fx) * fz;
    };
  }
}
