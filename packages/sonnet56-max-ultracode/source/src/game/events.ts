/** Things that happened during a simulation step. Audio, camera, body and HUD react to these. */

export type JumpKind = 'ground' | 'slide' | 'coyote' | 'wall' | 'springboard' | 'zip';
export type LandKind = 'soft' | 'medium' | 'hard' | 'roll';

export type PlayerEvent =
  | { type: 'jump'; kind: JumpKind }
  /** `impact` is the downward speed in m/s at touchdown. */
  | { type: 'land'; impact: number; kind: LandKind }
  /** A footfall while running or wall running. `foot` alternates -1 (left) / 1 (right). */
  | { type: 'step'; speed: number; foot: -1 | 1; surface: 'roof' | 'metal' | 'wall' }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  /** `side` -1: wall on the player's left, 1: on the right. */
  | { type: 'wallRunStart'; side: -1 | 1 }
  | { type: 'wallRunEnd' }
  | { type: 'vault'; duration: number }
  | { type: 'mantle'; duration: number }
  | { type: 'zipStart' }
  | { type: 'zipEnd' }
  /** Ran head first into something at speed. */
  | { type: 'bonk'; speed: number }
  /** Fell off the route; a respawn follows. */
  | { type: 'fall' }
  | { type: 'respawn' }
  | { type: 'checkpoint'; index: number; name: string; time: number; split: number }
  | { type: 'finish'; time: number; best: number | null; isNewBest: boolean };
