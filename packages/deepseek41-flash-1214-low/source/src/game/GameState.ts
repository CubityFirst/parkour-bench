export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

export interface GameSettings {
  sensitivity: number;
  reducedMotion: boolean;
  soundOn: boolean;
}

export interface Hint {
  keys: string;
  text: string;
}

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface CheckpointDef {
  index: number;
  label: string;
  section: string;
  /** Where the player is placed after falling or restarting from this checkpoint. */
  respawn: { x: number; y: number; z: number; yaw: number };
  /** Axis-aligned activation volume. */
  trigger: { minX: number; maxX: number; minZ: number; maxZ: number; minY: number; maxY: number };
}

export interface SectionDef {
  index: number;
  label: string;
  shortName: string;
  minZ: number;
  maxZ: number;
}

export const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1,
  reducedMotion: false,
  soundOn: true,
};

export const SETTINGS_STORAGE_KEY = 'rooftop-flow-settings-v1';
export const BEST_TIME_STORAGE_KEY = 'rooftop-flow-best-time-v1';
