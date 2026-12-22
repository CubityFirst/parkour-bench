import { RADIUS } from '../player/constants.ts';
import type { PlayerState } from '../player/types.ts';
import type { Volume } from './types.ts';

/**
 * Is the player in a trigger volume? The volume's floor is a roof, so the feet must be at or
 * above it: a body falling past the edge, head still level with the roof, has not arrived.
 */
export function playerInVolume(p: PlayerState, v: Volume): boolean {
  return (
    p.pos.x + RADIUS > v.min[0] &&
    p.pos.x - RADIUS < v.max[0] &&
    p.pos.y > v.min[1] - 0.1 &&
    p.pos.y < v.max[1] &&
    p.pos.z + RADIUS > v.min[2] &&
    p.pos.z - RADIUS < v.max[2]
  );
}
