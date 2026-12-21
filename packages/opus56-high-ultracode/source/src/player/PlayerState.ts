/** What the runner is doing right now. Exactly one mode is active at a time. */
export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

/**
 * Read-only snapshot of the runner, refreshed once per rendered frame.
 * Camera, body, audio and HUD read this and never touch the physics directly.
 * Yaw 0 looks along -z; positive yaw turns left (three.js convention).
 */
export interface PlayerView {
  mode: MoveMode;
  /** Seconds spent in the current mode. */
  modeTime: number;
  /** 0..1 progress through a vault or mantle, otherwise 0. */
  actionProgress: number;
  /** Feet position, interpolated between physics steps. */
  x: number;
  y: number;
  z: number;
  /** World velocity, m/s. */
  vx: number;
  vy: number;
  vz: number;
  /** Horizontal speed, m/s. Jog is about 6, a full sprint about 10. */
  speed: number;
  /** Speed along the view's right-hand axis, m/s. */
  strafeSpeed: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
  /** True while standing up is blocked or the crouch key is held at low speed. */
  crouched: boolean;
  /** Distance covered on foot, metres. Drives the stride and footsteps. */
  strideDistance: number;
  /** -1 wall on the left, 1 wall on the right, 0 no wall run. */
  wallSide: -1 | 0 | 1;
  /** Current collision height, metres. */
  height: number;
}

/** One-shot things that happened during a physics step. */
export type PlayerEvent =
  | { type: 'jump'; from: 'ground' | 'slide' | 'wall' | 'zipline' }
  | { type: 'land'; impact: number }          // downward speed at touch-down, m/s
  | { type: 'footstep'; side: -1 | 1; speed: number; surface: 'roof' | 'metal' | 'wall' }
  | { type: 'slide-start' }
  | { type: 'slide-end' }
  | { type: 'wallrun-start'; side: -1 | 1 }
  | { type: 'wallrun-end' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'zipline-start' }
  | { type: 'zipline-end' };
