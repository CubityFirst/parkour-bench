import type { GeometryBatcher } from '../GeometryBatcher.ts';
import type { MaterialKey } from '../Materials.ts';
import { CONCRETE, SHADED_METAL, bevelBlock, bolt, floorFade, lipShade, spread } from './shapes.ts';

/** Rails and low walls. Both run along local x, centred on the origin, at floor level. */

/** Handrail with a mid rail, posts on bolted plates and returns at both ends. */
export function railing(
  b: GeometryBatcher, length: number, height = 1.05, 
  options: { color?: 'white' | 'red' | 'metal'; /** Off for rails on open decks, where a floor shadow would hang in the air. */ floorShade?: boolean } = {},
): void {
  const paint: MaterialKey = options.color ?? 'metal';
  const half = length / 2;
  const bar = 0.024;
  const top = height - bar;
  const middle = height * 0.53;
  const posts = spread(length - 0.16, 1.6);

  b.rod(paint, { x: -half + bar, y: top, z: 0 }, { x: half - bar, y: top, z: 0 }, bar, { segments: 10 });
  b.rod(paint, { x: posts[0], y: middle, z: 0 }, { x: posts[posts.length - 1], y: middle, z: 0 }, bar * 0.75, { segments: 8, caps: false });
  for (const x of posts) {
    b.rod(paint, { x, y: 0.012, z: 0 }, { x, y: top, z: 0 }, bar * 0.9, { segments: 8, caps: false });
    bevelBlock(b, paint === 'white' ? 'metal' : paint, x, 0, 0, 0.13, 0.014, 0.11, { bevel: 0.005, tint: SHADED_METAL, skip: ['ny'] });
    for (const side of [-1, 1]) bolt(b, 'metal', x + side * 0.044, 0.014, side * 0.032, 0.012, SHADED_METAL);
    if (options.floorShade ?? true) b.contact(x, 0, 0, 0.1, 0.08, { strength: 0.3, spread: 0.16 });
  }
}

export interface ParapetOptions {
  cap?: boolean;
  /**
   * Which sides get a contact shadow on the floor: 'back' is local +z, 'front'
   * is -z. The default suits a roof edge with the roof on the +z side.
   */
  shade?: 'both' | 'front' | 'back' | 'none';
}

/** Low roof-edge wall with a jointed cap stone. */
export function parapet(b: GeometryBatcher, length: number, height: number, thickness: number, options: ParapetOptions = {}): void {
  const capped = options.cap ?? true;
  const shade = options.shade ?? 'back';
  const cap = capped ? Math.min(0.09, height * 0.3) : 0;
  const inset = capped ? Math.min(0.03, thickness * 0.12) : 0;
  const wallTop = height - cap;
  bevelBlock(b, 'white', 0, 0, 0, length, wallTop, thickness - inset * 2, { bevel: capped ? 0.002 : 0.02, ao: 0.24, skip: capped ? ['ny', 'py'] : ['ny'] });

  if (capped) {
    const joints = spread(length, 2.4);
    const gap = 0.012;
    b.block('dark', 0, wallTop, 0, length - 0.02, cap - 0.02, thickness - 0.06, { skip: ['py', 'ny'], tint: 0xc8ccd0 });
    for (let i = 0; i < joints.length - 1; i++) {
      const start = joints[i] + (i > 0 ? gap / 2 : 0);
      const end = joints[i + 1] - (i < joints.length - 2 ? gap / 2 : 0);
      bevelBlock(b, 'white', (start + end) / 2, wallTop, 0, end - start, cap, thickness, { bevel: 0.014, tint: CONCRETE });
    }
  }
  for (const [side, yaw] of [['back', 0], ['front', Math.PI]] as const) {
    b.at(0, 0, 0, yaw, () => {
      b.at(0, 0, thickness / 2 - inset, 0, () => {
        if (capped) lipShade(b, -length / 2, length / 2, wallTop, Math.min(0.16, wallTop * 0.5), 0, 0.4);
      });
      if (shade !== 'both' && shade !== side) return;
      floorFade(b, -length / 2, length / 2, thickness / 2 - inset, 0.5, 0.46);
    });
  }
}
