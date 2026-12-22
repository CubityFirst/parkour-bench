/**
 * Layout of the cumulus banks: each is a row of overlapping round lobes on a flat base, which the sky
 * shader merges into one plump cloud. Angles are in radians; azimuth 0 faces north (-Z), east positive.
 */
import * as THREE from 'three';
import { mulberry32 } from '../../core/math.ts';

/** (azimuth, base elevation, half width, height) */
const BANKS: [number, number, number, number][] = [
  [0.08, 0.085, 0.4, 0.23],
  [-0.66, 0.15, 0.2, 0.11],
  [-1.3, 0.08, 0.5, 0.28],
  [-1.9, 0.23, 0.2, 0.1],
  [-2.45, 0.09, 0.4, 0.2],
  [-3.05, 0.26, 0.22, 0.12],
  [2.55, 0.08, 0.44, 0.23],
  [1.95, 0.17, 0.26, 0.14],
  [1.22, 0.07, 0.42, 0.21],
  [0.7, 0.24, 0.17, 0.09],
  [-0.25, 0.4, 0.13, 0.065],
  [-2.05, 0.48, 0.18, 0.085],
  [1.5, 0.58, 0.15, 0.07],
];

export const BANK_COUNT = BANKS.length;
export const LOBES_PER_BANK = 11;

export interface CloudField {
  /** xyzw = azimuth, base elevation, half width, height. */
  banks: THREE.Vector4[];
  /** xyz = azimuth offset from the bank centre, elevation, radius. */
  lobes: THREE.Vector4[];
}

export function createCloudField(seed = 3): CloudField {
  const random = mulberry32(seed);
  const banks: THREE.Vector4[] = [];
  const lobes: THREE.Vector4[] = [];
  for (const [azimuth, base, halfWidth, height] of BANKS) {
    banks.push(new THREE.Vector4(azimuth, base, halfWidth, height));
    // The main row: biggest in the middle, small ones trailing off at the ends.
    const row = LOBES_PER_BANK - 3;
    for (let i = 0; i < row; i++) {
      const x = (i / (row - 1)) * 2 - 1 + (random() - 0.5) * 0.14;
      const taper = 1 - 0.62 * x * x;
      const radius = Math.max((halfWidth / row) * 1.7, height * (0.34 + random() * 0.2) * taper);
      lobes.push(new THREE.Vector4(x * halfWidth * 0.86, base + radius * 0.35 + random() * height * 0.14 * taper, radius, 0));
    }
    // Three billows piled on top, off centre so no two banks look alike.
    const lean = (random() - 0.5) * 0.7;
    for (let i = 0; i < 3; i++) {
      const x = lean + (i - 1) * 0.3 + (random() - 0.5) * 0.18;
      const radius = height * (0.27 + random() * 0.2) * (i === 1 ? 1.25 : 1);
      lobes.push(new THREE.Vector4(x * halfWidth, base + height * (0.42 + random() * 0.18) * (i === 1 ? 1.15 : 0.85), radius, 0));
    }
  }
  return { banks, lobes };
}
