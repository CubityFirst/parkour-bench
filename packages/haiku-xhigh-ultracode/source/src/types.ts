export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface InputSample {
  forward: number;      // -1..1 (W = +1)
  strafe: number;       // -1..1 (D = +1)
  sprintHeld: boolean;
  slideHeld: boolean;
  slidePressed: boolean;  // edge, consumed by one physics step
  jumpHeld: boolean;
  jumpPressed: boolean;   // edge, consumed by one physics step
  vaultPressed: boolean;  // edge, consumed by one physics step
}

export type GamePhase = 'menu' | 'playing' | 'paused' | 'complete';

export interface Settings {
  sensitivity: number;     // 0.2 .. 3
  reducedMotion: boolean;
}

export interface CheckpointInfo {
  index: number;
  name: string;
  position: Vec3; // feet position where the player respawns
}
