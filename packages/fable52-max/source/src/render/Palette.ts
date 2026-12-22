/**
 * The look of the game in one place: a high-key palette of white architecture, blue sky
 * and haze, with a single saturated red reserved for the route.
 *
 * All colours here are linear-light values for the HDR pipeline (sunlit white lands a
 * little above 1.0 and is rolled off by the tone mapper).
 */
import * as THREE from 'three';

export const PALETTE = {
  skyZenith: new THREE.Color(0.075, 0.24, 0.66),
  skyMid: new THREE.Color(0.2, 0.47, 0.9),
  skyHorizon: new THREE.Color(0.74, 0.86, 0.98),
  /** The haze layer the city stands in; also the fog colour. */
  haze: new THREE.Color(0.8, 0.89, 0.985),
  /** Warm sunlight; together with the cool fill it adds up to a neutral white. */
  sun: new THREE.Color(1.0, 0.88, 0.68),
  /** Fill light: sky from above, light bounced off the white roofs from below. */
  fillSky: new THREE.Color(0.9, 0.94, 1.0),
  fillGround: new THREE.Color(0.95, 0.93, 0.9),
  sunGlow: new THREE.Color(1.0, 0.93, 0.8),
  cloud: new THREE.Color(1.0, 1.0, 1.0),
  cloudShade: new THREE.Color(0.7, 0.79, 0.93),
} as const;

/** sRGB hex colours for surfaces (converted by three's colour management). */
export const SURFACE = {
  roof: 0xf1f2f0,
  roofGray: 0xa9aeb2,
  wall: 0xf6f6f3,
  concrete: 0xc3c7ca,
  trim: 0xe6e8e9,
  red: 0xdf1f26,
  metal: 0xb9c0c6,
  dark: 0x2a2f36,
  unit: 0xd9dde0,
  hedge: 0x4f8a3c,
  planter: 0xcfd2d3,
  yellow: 0xf5c400,
  door: 0x58697b,
} as const;

export const SUN_INTENSITY = 4.7;
export const ENV_INTENSITY = 0.7;
export const FILL_INTENSITY = 0.8;
export const EXPOSURE = 1.0;
