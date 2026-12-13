/**
 * ROOFTOP FLOW - shared data contracts.
 *
 * These types are the interface between the level data, the renderer and the
 * collision world. The level is pure data: one array of boxes that is consumed
 * by BOTH the mesh builder and the collision world, so what you see is exactly
 * what you collide with.
 */

export type Vec3Tuple = [number, number, number];

/** Named surface looks. See world/Materials.ts for the concrete materials. */
export type MaterialKey =
  | 'roof' // bright white rooftop deck
  | 'roofEdge' // slightly grey parapet / kerb
  | 'concrete' // mid grey structural concrete
  | 'wall' // white building wall
  | 'glass' // blue tinted reflective glass
  | 'metal' // light brushed metal (HVAC, ducts)
  | 'darkMetal' // dark grey metal (grates, frames)
  | 'red' // signature signal red (runner vision)
  | 'redDark' // deeper red for shadowed red parts
  | 'rubber' // black roof matting / grate pads
  | 'sign'; // off-white signage panel

/**
 * One axis-aligned-in-local-space box. `rotY` yaw-rotates it around its own
 * centre; because the rotation is yaw-only the vertical player capsule stays a
 * vertical capsule in box space, so collision remains exact and cheap.
 */
export interface Brush {
  /** Centre of the box in world space. */
  pos: Vec3Tuple;
  /** Full extents (width, height, depth) before rotation. */
  size: Vec3Tuple;
  /** Surface look. */
  mat: MaterialKey;
  /** Yaw rotation in radians. Default 0. */
  rotY?: number;
  /** Participates in collision. Default true. */
  solid?: boolean;
  /** Casts shadows. Default true for solids. */
  castShadow?: boolean;
  /** Receives shadows. Default true. */
  receiveShadow?: boolean;
  /** Vertical faces of this box can be wall-run. */
  wallrun?: boolean;
  /** This box can be vaulted over with E. */
  vault?: boolean;
  /** Free-form debug/analysis label. */
  tag?: string;
}

/** A respawn point the player activates by walking through its trigger. */
export interface CheckpointDef {
  /** Index in the level's checkpoint list; 0 is the start. */
  id: number;
  /** Feet position the player respawns at. */
  spawn: Vec3Tuple;
  /** Yaw (radians) the player faces on respawn. */
  yaw: number;
  /** Centre of the axis-aligned activation trigger. */
  trigger: Vec3Tuple;
  /** Full extents of the activation trigger. */
  triggerSize: Vec3Tuple;
  /** Short name shown in the HUD, e.g. "ROOFTOP JUMPS". */
  name: string;
}

/** The finish line trigger. */
export interface FinishDef {
  trigger: Vec3Tuple;
  triggerSize: Vec3Tuple;
  /**
   * Top of the deck the gate stands on. The trigger box is deliberately tall
   * and reaches below the deck, so it cannot be used to seat the marker mesh.
   */
  deckY: number;
}

/** A contextual hint shown while the player is inside the volume. */
export interface HintDef {
  pos: Vec3Tuple;
  size: Vec3Tuple;
  /** Markup-free text, e.g. "SHIFT to sprint". */
  text: string;
  /** Show at most once. Default true. */
  once?: boolean;
}

/**
 * One node of the intended route.
 *
 * The route is the designer's own description of how the level is meant to be
 * played. It is consumed by the headless autopilot (tests/level.test.mjs) which
 * proves the level is completable with the real physics, and by the optional
 * "show the way" guidance arrow. It is never drawn as a painted path.
 */
export interface RouteNode {
  /** Target position (feet height). The runner steers towards this. */
  pos: Vec3Tuple;
  /** What the player is expected to do on approach to this node. */
  action?: 'jump' | 'slide' | 'vault' | 'wallrun' | 'mantle';
  /** Distance before `pos` at which `action` should be triggered. Default 1.6. */
  actionAt?: number;
  /** Sprint on the way to this node. Default true. */
  sprint?: boolean;
  /** How close (horizontally) counts as reaching this node. Default 2.2. */
  radius?: number;
}

/** Everything that makes up the playable level. */
export interface LevelDef {
  name: string;
  /** Collision + rendering geometry. */
  brushes: Brush[];
  checkpoints: CheckpointDef[];
  finish: FinishDef;
  hints: HintDef[];
  /** The intended line through the level, start to finish. */
  route: RouteNode[];
  /** Where the camera looks on the main menu (position, lookAt target). */
  menuCamera: { pos: Vec3Tuple; target: Vec3Tuple };
  /** Bounds of the playable area, used to fit the shadow camera. */
  bounds: { min: Vec3Tuple; max: Vec3Tuple };
}

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */

/** Digital input sampled once per fixed step. */
export interface InputState {
  forward: boolean;
  back: boolean;
  left: boolean;
  right: boolean;
  jump: boolean;
  /** True on the step the jump key went down. */
  jumpPressed: boolean;
  sprint: boolean;
  slide: boolean;
  /** True on the step the slide key went down. */
  slidePressed: boolean;
  interact: boolean;
  /** True on the step the interact key went down. */
  interactPressed: boolean;
  /** Accumulated mouse delta in pixels since the last step. */
  lookX: number;
  lookY: number;
}

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** Events the player emits for the HUD, audio and camera to react to. */
export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'land'; impactSpeed: number }
  | { type: 'footstep'; sprinting: boolean }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallrunStart'; side: -1 | 1 }
  | { type: 'wallrunEnd' }
  | { type: 'walljump' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'respawn' };

/* ------------------------------------------------------------------ */
/* Collision                                                           */
/* ------------------------------------------------------------------ */

/** A solid box as stored by the collision world. */
export interface CollisionBox {
  /** Centre. */
  cx: number;
  cy: number;
  cz: number;
  /** Half extents in local (unrotated) space. */
  hx: number;
  hy: number;
  hz: number;
  /** Yaw rotation, radians. */
  rotY: number;
  /** Precomputed cos/sin of rotY. */
  cos: number;
  sin: number;
  wallrun: boolean;
  vault: boolean;
  /** Stable id used by anti-exploit wall tracking. */
  id: number;
  tag: string;
}

/** Result of resolving a vertical cylinder against the world. */
export interface CollisionResult {
  /** Resolved position (feet). */
  x: number;
  y: number;
  z: number;
  /** True if a surface below stopped downward motion this step. */
  grounded: boolean;
  /** True if a ceiling stopped upward motion this step. */
  ceiling: boolean;
  /** True if a vertical surface was touched. */
  wall: boolean;
  /** Id of the box the player is standing on, or -1. */
  groundId: number;
}

/** A wall found beside the player, used by the wall-run system. */
export interface WallHit {
  /** Outward normal of the wall face (points away from the wall, towards the player). */
  nx: number;
  nz: number;
  /** Distance from the collider surface to the wall. */
  distance: number;
  /** Box id, for the anti-exploit lockout. */
  id: number;
}

/** A ledge or obstacle found in front of the player. */
export interface LedgeHit {
  /** World Y of the obstacle's top surface. */
  topY: number;
  /** Distance from the player's centre to the obstacle's near face. */
  nearDist: number;
  /** Distance from the player's centre to the obstacle's far face along the probe direction. */
  farDist: number;
  /** The box was tagged vaultable. */
  vault: boolean;
  /** Box id. */
  id: number;
}

/** Live, read-only view of the player used by the camera, HUD, audio and bot. */
export interface PlayerSnapshot {
  /** Feet position. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  state: MoveState;
  grounded: boolean;
  /** Horizontal speed, m/s. */
  speed: number;
  /** Animated eye offset above the feet. */
  eyeHeight: number;
  /** Current collider height. */
  colliderHeight: number;
  sprinting: boolean;
  /** -1 = wall on the left, 1 = wall on the right, 0 = none. */
  wallSide: -1 | 0 | 1;
  wallrunTime: number;
  slideTime: number;
  /** 0..1 while a vault or mantle is playing, else 0. */
  actionProgress: number;
  /** Total horizontal distance travelled, for head bob phase. */
  distanceTravelled: number;
  /**
   * Gait phase in radians, advanced by PI per footstep and frozen whenever the
   * stride is not running (airborne, sliding, vaulting). Head bob and the arm
   * swing both read this so they can never drift out of step with the footstep
   * events the way a distance-times-frequency phase does.
   */
  stridePhase: number;
  /** Downward speed of the most recent landing, m/s. */
  lastLandImpact: number;
  /** Seconds airborne, reset on landing. */
  airTime: number;
}

/** Autopilot output. Only used by headless tests and the optional demo camera. */
export interface BotOutput {
  input: InputState;
  desiredYaw: number;
  desiredPitch: number;
}

/* ------------------------------------------------------------------ */
/* Settings                                                            */
/* ------------------------------------------------------------------ */

export interface GameSettings {
  /** 0.25 - 3.0 multiplier on MOUSE_SENSITIVITY_BASE. */
  sensitivity: number;
  /** 0 = no head bob/roll/dip, 1 = full. */
  cameraMotion: number;
  /** Master volume 0-1. */
  volume: number;
  /** Bloom + higher shadow resolution. */
  highQuality: boolean;
  /** Show the FPS / speed readout. */
  showStats: boolean;
}

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';
