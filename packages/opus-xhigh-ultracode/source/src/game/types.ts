/**
 * Shared types used across modules (game, player, UI, audio, rendering).
 * Keep this file dependency-free so every module can import it.
 */

export type CameraMotion = 'full' | 'reduced';
export type GraphicsQuality = 'high' | 'performance';

export interface Settings {
  /** Mouse sensitivity multiplier, 0.1 .. 3.0 (1 = default). */
  sensitivity: number;
  /** 'reduced' scales down head bob, roll, FOV kick and impact shakes. */
  cameraMotion: CameraMotion;
  /** Invert vertical mouse look. */
  invertY: boolean;
  /** Horizontal field of view in degrees (vertical FOV is derived from the aspect ratio), 70 .. 100. */
  fov: number;
  /** 'performance' lowers pixel ratio, shadow resolution and disables bloom. */
  quality: GraphicsQuality;
  /** Master volume 0 .. 1. */
  volume: number;
}

export const DEFAULT_SETTINGS: Settings = {
  sensitivity: 1,
  cameraMotion: 'full',
  invertY: false,
  fov: 90,
  quality: 'high',
  volume: 0.7,
};

/** High level movement mode of the player, used by camera, body, audio and HUD. */
export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/**
 * Per-render-frame snapshot of the player that presentation modules
 * (camera effects, first-person body, audio) read. Never mutated by them.
 */
export interface PlayerPose {
  mode: MoveMode;
  /** Horizontal speed in m/s (sprint top speed is ~10.5, can briefly reach ~12.5). */
  speed: number;
  /** Vertical velocity in m/s (positive = up). */
  verticalSpeed: number;
  grounded: boolean;
  sprinting: boolean;
  /** Crouched under a low ceiling (after a slide ran out of speed). */
  crouched: boolean;
  /** Head bob / footstep cycle phase in radians; one full step every PI. Advances with distance on ground. */
  stridePhase: number;
  /** -1 = wall on the left, 1 = wall on the right, 0 = not wall running. */
  wallSide: -1 | 0 | 1;
  /** 0..1 progress of the current vault or mantle (0 when not in one). */
  actionProgress: number;
  /** Camera pitch in radians (negative = looking down). */
  pitch: number;
  /** Local strafe velocity (m/s, + = moving right) used for camera roll. */
  strafeSpeed: number;
  /** Seconds since the mode last changed. */
  modeTime: number;
}

export interface FinishResult {
  /** Completion time in seconds. */
  time: number;
  /** Best time in seconds (including this run), or null if none. */
  best: number | null;
  /** True when this run set a new best. */
  newBest: boolean;
  /** Number of falls / respawns during the run. */
  falls: number;
  /** Best time before this run, or null. */
  previousBest: number | null;
}
