import type { Settings, Vec3Tuple } from './types';

/** Fixed simulation step. The player is always simulated at this rate. */
export const FIXED_DT = 1 / 120;

/** Never simulate more than this many fixed steps for one rendered frame. */
export const MAX_STEPS_PER_FRAME = 10;

/**
 * Direction TOWARDS the sun (normalized by consumers). Shared so the sky,
 * the directional light and any level-design decisions agree.
 */
export const SUN_DIRECTION: Vec3Tuple = [0.42, 0.78, 0.46];

/** Palette shared by the 3D world and the HTML UI. */
export const PALETTE = {
  red: 0xe5231b,
  white: 0xf4f6f8,
  panel: 0xe3e7eb,
  concrete: 0xc9ced4,
  gray: 0x8d959e,
  dark: 0x2a2f36,
  metal: 0xaab2ba,
  glass: 0x5fa8dc,
  skyZenith: 0x2f7fe0,
  skyHorizon: 0xcfe6f7,
  haze: 0xcfe2f1,
} as const;

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  reduceMotion: false,
  volume: 0.7,
  bloom: true,
};

export const STORAGE_KEYS = {
  settings: 'rooftop-flow.settings.v1',
  bestTime: 'rooftop-flow.best-ms.v1',
} as const;

/** Radians of look rotation per pixel of mouse movement at sensitivity 1. */
export const BASE_MOUSE_SENSITIVITY = 0.0022;
