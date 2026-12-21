/**
 * Every printed graphic in the city lives in one square atlas, so all of them
 * share a texture and a draw call. This file holds the layout; the artwork is
 * drawn in signArt.ts.
 */
export const SIGN_ATLAS_SIZE = 2048;

/** Pixel rectangles: x, y, width, height. */
export const SIGNS = {
  kite: [0, 0, 1024, 512],
  tea: [1024, 0, 1024, 512],
  pool: [0, 512, 1024, 512],
  radio: [1024, 512, 512, 512],
  electric: [1536, 512, 512, 512],
  arrow: [0, 1024, 1024, 512],
  library: [1024, 1024, 256, 768],
  transit: [1280, 1024, 256, 768],
  roofAccess: [1536, 1024, 512, 128],
  lowDuct: [1536, 1152, 512, 128],
  serviceOnly: [1536, 1280, 512, 128],
  mindTheEdge: [1536, 1408, 512, 128],
  type: [1536, 1536, 512, 512],
  one: [0, 1536, 256, 256],
  two: [256, 1536, 256, 256],
  three: [512, 1536, 256, 256],
  four: [768, 1536, 256, 256],
  five: [0, 1792, 256, 256],
  six: [256, 1792, 256, 256],
  finish: [512, 1792, 512, 256],
} as const satisfies Record<string, readonly [number, number, number, number]>;

export type SignId = keyof typeof SIGNS;

export interface SignSpec {
  id: SignId;
  /** Centre of the sign. */
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  /** Direction the sign faces, around the vertical axis (0 faces +Z). */
  yaw: number;
  /** Lies on the floor, readable when walking away from its yaw direction. */
  floor?: boolean;
}
