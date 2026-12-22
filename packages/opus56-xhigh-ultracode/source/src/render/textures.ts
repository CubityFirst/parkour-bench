import * as THREE from 'three';
import { createRandom } from '../util/math';

type Painter = (ctx: CanvasRenderingContext2D, size: { w: number; h: number }, random: () => number) => void;

/** Paints a tiling canvas texture. `metres` is the real-world size one tile covers. */
export function canvasTexture(
  width: number,
  height: number,
  metres: { x: number; y: number },
  seed: number,
  paint: Painter,
  srgb = true,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: false })!;
  paint(ctx, { w: width, h: height }, createRandom(seed));
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  texture.anisotropy = 8;
  // Geometry UVs are in metres.
  texture.repeat.set(1 / metres.x, 1 / metres.y);
  return texture;
}

export function gray(value: number, alpha = 1): string {
  const v = Math.round(value * 255);
  return `rgba(${v},${v},${v},${alpha})`;
}

/** Soft speckle so that large white surfaces do not look like plastic. */
export function speckle(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  random: () => number,
  count: number,
  dark: number,
  alpha: number,
): void {
  for (let i = 0; i < count; i++) {
    const r = 0.5 + random() * 1.6;
    ctx.fillStyle = gray(random() < 0.6 ? dark : 1, alpha * random());
    ctx.fillRect(random() * w, random() * h, r, r);
  }
}
