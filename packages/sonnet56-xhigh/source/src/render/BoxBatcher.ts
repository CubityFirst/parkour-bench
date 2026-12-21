/**
 * Merges thousands of boxes into one mesh per surface type. Texture
 * coordinates come from world position, so windows line up between buildings,
 * and vertex colours fake the darkening toward the street.
 */
import * as THREE from 'three';
import type { Surface } from '../world/Level.ts';
import type { Surfaces } from './materials.ts';

export interface BoxSpec {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  z0: number;
  z1: number;
  side: Surface;
  top?: Surface;
  /** Set false for thin decals and trim that should not cast shadows. */
  casts?: boolean;
}

interface Bucket {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[];
  indices: number[];
}

type Corner = [number, number, number];

export class BoxBatcher {
  private readonly buckets = new Map<string, { surface: Surface; casts: boolean; data: Bucket }>();
  private readonly surfaces: Surfaces;

  constructor(surfaces: Surfaces) {
    this.surfaces = surfaces;
  }

  add(box: BoxSpec): void {
    const { x0, x1, y0, y1, z0, z1 } = box;
    const casts = box.casts ?? true;
    const height = y1 - y0;
    // Tall buildings fade toward the street; rooftop objects get a soft base.
    const low = height > 12 ? 0.5 : height > 0.35 ? 0.82 : 1;
    const side = this.bucket(box.side, casts);
    const tile = this.surfaces[box.side];

    this.face(side, tile.tileU, tile.tileV, [1, 0, 0], [
      [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1],
    ], low, 'z', -1);
    this.face(side, tile.tileU, tile.tileV, [-1, 0, 0], [
      [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0],
    ], low, 'z', 1);
    this.face(side, tile.tileU, tile.tileV, [0, 0, 1], [
      [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1],
    ], low, 'x', 1);
    this.face(side, tile.tileU, tile.tileV, [0, 0, -1], [
      [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0],
    ], low, 'x', -1);

    const topName = box.top ?? box.side;
    const top = this.bucket(topName, casts);
    const topTile = this.surfaces[topName];
    this.quad(top, [0, 1, 0], [
      [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0],
    ], (p) => [p[0] / topTile.tileU, -p[2] / topTile.tileU], () => 1);

    // Undersides only matter for things the player can get beneath.
    if (y0 > -60) {
      this.quad(side, [0, -1, 0], [
        [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1],
      ], (p) => [p[0] / tile.tileU, p[2] / tile.tileU], () => 0.7);
    }
  }

  private bucket(surface: Surface, casts: boolean): Bucket {
    const key = `${surface}:${casts}`;
    let entry = this.buckets.get(key);
    if (!entry) {
      entry = { surface, casts, data: { positions: [], normals: [], uvs: [], colors: [], indices: [] } };
      this.buckets.set(key, entry);
    }
    return entry.data;
  }

  private face(
    bucket: Bucket,
    tileU: number,
    tileV: number,
    normal: Corner,
    corners: Corner[],
    low: number,
    uAxis: 'x' | 'z',
    uSign: number,
  ): void {
    const bottom = corners[0][1];
    const axis = uAxis === 'x' ? 0 : 2;
    this.quad(
      bucket,
      normal,
      corners,
      (p) => [(p[axis] * uSign) / tileU, p[1] / tileV],
      (p) => (p[1] === bottom ? low : 1),
    );
  }

  private quad(
    bucket: Bucket,
    normal: Corner,
    corners: Corner[],
    uv: (p: Corner) => [number, number],
    shade: (p: Corner) => number,
  ): void {
    const start = bucket.positions.length / 3;
    for (const corner of corners) {
      bucket.positions.push(...corner);
      bucket.normals.push(...normal);
      bucket.uvs.push(...uv(corner));
      const s = shade(corner);
      // Shadowed bases lean blue, like sky-lit concrete.
      bucket.colors.push(s * s, s * s * 1.02 > 1 ? 1 : s * s * 1.02, Math.min(1, s * 1.02));
    }
    bucket.indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }

  build(): THREE.Group {
    const group = new THREE.Group();
    for (const { surface, casts, data } of this.buckets.values()) {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(data.positions, 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(data.normals, 3));
      geometry.setAttribute('uv', new THREE.Float32BufferAttribute(data.uvs, 2));
      geometry.setAttribute('color', new THREE.Float32BufferAttribute(data.colors, 3));
      geometry.setIndex(data.indices);
      const mesh = new THREE.Mesh(geometry, this.surfaces[surface].material);
      mesh.castShadow = casts;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    return group;
  }
}
