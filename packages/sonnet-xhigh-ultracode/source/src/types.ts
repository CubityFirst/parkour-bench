/**
 * Shared types / module contracts for ROOFTOP FLOW.
 *
 * Everything that crosses a module boundary is declared here so that the
 * gameplay core, level, environment, UI and audio can be developed independently.
 * World units are metres, +Y is up, the player starts facing -Z (yaw = 0).
 */
import type * as THREE from 'three';

/* -------------------------------------------------------------------------- */
/* Geometry helpers                                                            */
/* -------------------------------------------------------------------------- */

export type Vec3Tuple = [number, number, number];

/** Axis-aligned box in world space. min* <= max* on every axis. */
export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/** Footprint on the XZ plane (x0 < x1, z0 < z1). */
export interface Rect {
  x0: number;
  z0: number;
  x1: number;
  z1: number;
}

/* -------------------------------------------------------------------------- */
/* Settings                                                                    */
/* -------------------------------------------------------------------------- */

export interface Settings {
  /** Multiplier on the base mouse sensitivity. 0.2 .. 3.0, default 1.0. */
  mouseSensitivity: number;
  /** When true, head-bob / roll / FOV kick / landing dip are heavily reduced. */
  reduceMotion: boolean;
  /** Master volume 0..1. */
  volume: number;
}

/* -------------------------------------------------------------------------- */
/* Player state exposed to camera / body / audio / HUD                         */
/* -------------------------------------------------------------------------- */

export type PlayerMode = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle';

/** Discrete things that happened during the fixed update (drained once per frame). */
export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'wallJump' }
  | { type: 'land'; impact: number } // impact = downward speed in m/s at touchdown
  | { type: 'step'; sprint: boolean } // a footfall
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: -1 | 1 } // -1 = wall on the left, +1 = wall on the right
  | { type: 'wallRunEnd' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'respawn' };

/** Render-time snapshot of the player (already interpolated between fixed steps). */
export interface PlayerView {
  mode: PlayerMode;
  /** Feet position (centre of the hull's bottom face), interpolated. */
  position: THREE.Vector3;
  /** Current velocity (m/s). */
  velocity: THREE.Vector3;
  horizontalSpeed: number;
  yaw: number; // radians, 0 = facing -Z, positive turns left (CCW seen from above)
  pitch: number; // radians, positive looks up
  grounded: boolean;
  sprinting: boolean;
  /** -1 wall on the left, +1 wall on the right, 0 not wall-running. */
  wallSide: -1 | 0 | 1;
  /** 0..1 progress through a vault / mantle, 0 otherwise. */
  actionProgress: number;
  actionKind: 'vault' | 'mantle' | null;
  /** 0 = standing, 1 = fully lowered (slide / crouch). Smoothed. */
  crouchAmount: number;
  /** Radians, grows with distance travelled on the ground (drives head bob + arm swing). */
  stridePhase: number;
  /** Raw movement intent: x = strafe (-1 left .. +1 right), y = forward (-1 back .. +1 fwd). */
  moveInput: { x: number; y: number };
  /** 0..1 build-up of sprint momentum. */
  momentum: number;
  /** Current collision hull height in metres (standing 1.8, sliding 0.85). */
  hullHeight: number;
}

/* -------------------------------------------------------------------------- */
/* Input                                                                       */
/* -------------------------------------------------------------------------- */

export interface InputSnapshot {
  /** Strafe axis -1..+1 (A/D). */
  moveX: number;
  /** Forward axis -1..+1 (S/W). */
  moveY: number;
  sprint: boolean;
  jumpHeld: boolean;
  slideHeld: boolean;
  /** Edge flags: true for the first fixed step after the key went down. */
  jumpPressed: boolean;
  slidePressed: boolean;
  vaultPressed: boolean;
}

/* -------------------------------------------------------------------------- */
/* Level                                                                       */
/* -------------------------------------------------------------------------- */

export interface SpawnPoint {
  position: Vec3Tuple; // feet
  yaw: number;
}

export interface CheckpointSpec {
  id: number; // 1-based order along the route
  label: string;
  trigger: AABB;
  spawn: SpawnPoint;
}

export interface HintSpec {
  id: string;
  trigger: AABB;
  /** Text shown in the HUD hint line. `{KEY}` tokens render as key caps, e.g. "{SHIFT} Sprint". */
  text: string;
}

/**
 * Surface kinds used by the level builder and by `Materials`.
 * 1 UV unit == `UV_METERS` metres in world space for the tiled kinds (see config.ts).
 */
export type MaterialKind =
  | 'white' // clean painted white concrete (walls, parapets)
  | 'roof' // light-grey roof membrane / concrete slab with panel seams
  | 'concrete' // mid-grey concrete (building bodies, undersides)
  | 'trim' // slightly bluish light-grey metal/trim
  | 'facade' // white office facade with a grid of blue-grey windows
  | 'glass' // blue-tinted reflective curtain-wall glass
  | 'red' // saturated "runner vision" red
  | 'darkGray' // dark metal / vents / hatches
  | 'grate' // dark perforated metal grate (like the floor grate in the reference)
  | 'black'; // pure dark (door frames, gaps)

export interface Materials {
  get(kind: MaterialKind): THREE.Material;
  dispose(): void;
}

/* -------------------------------------------------------------------------- */
/* Environment                                                                 */
/* -------------------------------------------------------------------------- */

export interface Environment {
  readonly sun: THREE.DirectionalLight;
  /** Unit vector from the scene towards the sun. */
  readonly sunDirection: THREE.Vector3;
  /**
   * Called every rendered frame. `focus` is the point the shadow frustum should follow
   * (usually the player's feet). Also re-centres the sky dome on the camera.
   */
  update(dt: number, focus: THREE.Vector3, camera: THREE.Camera): void;
  dispose(): void;
}

/* -------------------------------------------------------------------------- */
/* Audio                                                                       */
/* -------------------------------------------------------------------------- */

/** Continuous state pushed to the audio manager each rendered frame. */
export interface AudioFrame {
  horizontalSpeed: number; // m/s
  verticalSpeed: number; // m/s (negative = falling)
  sprinting: boolean;
  grounded: boolean;
  sliding: boolean;
  wallRunning: boolean;
  paused: boolean;
}

/* -------------------------------------------------------------------------- */
/* UI                                                                          */
/* -------------------------------------------------------------------------- */

export interface MenuCallbacks {
  /** "Start Game" on the main menu. Called inside the click handler (user gesture). */
  onStart(): void;
  /** "Resume" on the pause menu. Called inside the click handler (user gesture). */
  onResume(): void;
  /** Restart the whole run (timer + checkpoints reset). */
  onRestartRun(): void;
  /** Respawn at the latest checkpoint. */
  onRestartCheckpoint(): void;
  /** Back to the main menu. */
  onQuitToMenu(): void;
  /** Called whenever a setting changes (already clamped). Persisting is done by the caller. */
  onSettingsChange(settings: Settings): void;
}

export interface RunResult {
  time: number; // seconds
  best: number; // seconds (includes this run)
  newBest: boolean;
}
