/**
 * Shared contracts between the game's modules.
 *
 * Everything in this file is plain data / interfaces with NO dependency on
 * three.js or the DOM, so the simulation (collision, physics, parkour, level
 * layout, checkpoints) can run headlessly in Node for tests.
 *
 * Conventions used everywhere:
 *  - Units are meters and seconds. +Y is up.
 *  - The player position is the CENTER OF THE FEET (bottom-center of the
 *    collision box).
 *  - yaw = 0 looks down -Z. Positive yaw turns LEFT (counter-clockwise seen
 *    from above), exactly like `camera.rotation.y` with rotation order 'YXZ'.
 *      forward = (-sin(yaw), 0, -cos(yaw))
 *      right   = ( cos(yaw), 0, -sin(yaw))
 *  - pitch > 0 looks up. Clamped to roughly +-89 degrees.
 *  - All collision geometry is axis-aligned boxes.
 */

export type Vec3Tuple = readonly [number, number, number];

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

/**
 * Input sampled for ONE fixed simulation step.
 * `*Pressed` fields are edge triggers: true only on the first fixed step after
 * the physical key went down. Buffering (jump buffer etc.) is done by the
 * player controller, not by the input layer.
 */
export interface InputFrame {
  /** Strafe axis, -1 (left) .. +1 (right). */
  moveX: number;
  /** Forward axis, -1 (back) .. +1 (forward). */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  /** E: vault / interact. */
  interactPressed: boolean;
  /** Look direction (radians), already including mouse movement. */
  yaw: number;
  pitch: number;
}

// ---------------------------------------------------------------------------
// Player state exposed to camera / body / audio / HUD
// ---------------------------------------------------------------------------

export type MoveState =
  | 'ground' // standing / walking / sprinting on a surface
  | 'air' // jumping or falling
  | 'slide' // sliding on the ground (low collision box)
  | 'crouch' // forced crouch (slide ended without headroom)
  | 'wallrun'
  | 'vault' // scripted move over a low obstacle
  | 'mantle'; // scripted pull-up onto a ledge

/**
 * Live view of the player. The controller owns one instance and mutates it in
 * place every fixed step; consumers must treat it as read-only.
 */
export interface PlayerSnapshot {
  /** Feet center, after the latest fixed step. */
  position: Vec3Like;
  /** Feet center before the latest fixed step (for render interpolation). */
  prevPosition: Vec3Like;
  velocity: Vec3Like;
  yaw: number;
  pitch: number;
  state: MoveState;
  /** Seconds spent in the current state. */
  stateTime: number;
  grounded: boolean;
  /** Current collision box height (standing height .. slide height). */
  height: number;
  /** Smoothed eye height above the feet (already eased for slide / crouch). */
  eyeHeight: number;
  /** Eye height before the latest fixed step (for render interpolation). */
  prevEyeHeight: number;
  /** Horizontal speed in m/s. */
  speed: number;
  sprinting: boolean;
  /** -1 = wall on the player's left, +1 = wall on the right, 0 = no wall run. */
  wallSide: -1 | 0 | 1;
  /** Outward normal of the wall being run on (zero vector when not wall running). */
  wallNormal: Vec3Like;
  /** 0..1 progress of the current vault / mantle, otherwise 0. */
  actionProgress: number;
  /** Height (m) of the ledge / obstacle top above the feet at the start of a vault / mantle. */
  actionHeight: number;
  /** Total distance run on ground or wall, in meters (drives head bob, footsteps, arm swing). */
  stride: number;
  /** True while a vault with E is currently possible (drives the contextual hint). */
  canVault: boolean;
}

export type PlayerEvent =
  | { type: 'jump'; kind: 'ground' | 'slide' | 'wall' }
  | { type: 'land'; impactSpeed: number }
  | { type: 'footstep'; surface: 'ground' | 'wall'; foot: 0 | 1 }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallrunStart'; side: -1 | 1 }
  | { type: 'wallrunEnd' }
  | { type: 'vaultStart' }
  | { type: 'vaultEnd' }
  | { type: 'mantleStart'; height: number }
  | { type: 'mantleEnd' }
  | { type: 'respawn' };

// ---------------------------------------------------------------------------
// Level layout (pure data, built by world/LevelLayout.ts)
// ---------------------------------------------------------------------------

export type MaterialKey =
  | 'white' // bright rooftop / wall white
  | 'panel' // slightly darker off-white panel
  | 'concrete' // light gray concrete
  | 'gray' // mid gray
  | 'dark' // dark gray / near black (grates, door frames, trim)
  | 'metal' // brushed metal
  | 'red' // runner-vision red
  | 'glass'; // blue-tinted reflective glass

/**
 * How the mesh builder should draw a box. Collision is ALWAYS the plain box
 * given by min / max regardless of style.
 */
export type BoxStyle =
  | 'plain' // a box in the given material
  | 'roof' // walkable rooftop slab (top face is the roof surface)
  | 'building' // tall building body below a roof; sides get the facade
  | 'railing' // posts + rails filling the box bounds
  | 'vent' // ventilation duct with ribs / flanges
  | 'acUnit' // air conditioning unit (grille sides, fan on top)
  | 'glassPanel'; // transparent glass barrier / skylight

export type FacadeKind = 'glass' | 'office' | 'concrete';

export interface LevelBox {
  min: Vec3Tuple;
  max: Vec3Tuple;
  mat: MaterialKey;
  style: BoxStyle;
  /** Only for style 'building'. Defaults to 'office'. */
  facade?: FacadeKind;
  /** Default true. When false the box is visual only (signs, wall panels, doors). */
  collide?: boolean;
  /** Wall running is allowed on any tall enough wall unless this is set. */
  noWallRun?: boolean;
  /** Vaulting / mantling is allowed on any suitable box unless this is set. */
  noClimb?: boolean;
  /** Optional debug label. */
  name?: string;
}

/** Visual-only decoration. A small closed set the mesh builder knows how to draw. */
export type DecorItem =
  | { type: 'pipe'; from: Vec3Tuple; to: Vec3Tuple; radius: number; mat: MaterialKey }
  /** Flat marking painted on a floor (normal +Y). `yaw` follows the player yaw convention; the arrow points along `forward(yaw)`. */
  | { type: 'floorMark'; shape: 'arrow' | 'chevrons' | 'stripe' | 'rect'; center: Vec3Tuple; width: number; length: number; yaw: number; mat: MaterialKey }
  | { type: 'antenna'; base: Vec3Tuple; height: number }
  | { type: 'fan'; center: Vec3Tuple; radius: number }
  /** Tall thin glowing marker (checkpoint / finish beacon). */
  | { type: 'beacon'; base: Vec3Tuple; height: number; mat: MaterialKey }
  /** Red tower crane landmark, purely scenic. `yaw` is the direction of the jib. */
  | { type: 'crane'; base: Vec3Tuple; height: number; jibLength: number; yaw: number };

export interface SpawnPoint {
  position: Vec3Tuple;
  yaw: number;
}

export interface TriggerBox {
  min: Vec3Tuple;
  max: Vec3Tuple;
}

export interface CheckpointDef {
  /** Index in route order. Checkpoint 0 is the level start. */
  index: number;
  /** Short label shown in the HUD, e.g. "ROOFTOP JUMPS". */
  label: string;
  trigger: TriggerBox;
  spawn: SpawnPoint;
}

export interface HintZone {
  trigger: TriggerBox;
  /** Short hint, may contain key names in square brackets, e.g. "[SHIFT] Sprint". */
  text: string;
}

export interface LevelLayout {
  name: string;
  boxes: LevelBox[];
  decor: DecorItem[];
  /** Route-ordered checkpoints; checkpoints[0].spawn is the level start. */
  checkpoints: CheckpointDef[];
  finish: TriggerBox;
  hints: HintZone[];
  /** Falling below this Y respawns the player at the latest checkpoint. */
  killY: number;
  /** AABB around the whole playable level; the background city stays outside it. */
  bounds: { min: Vec3Tuple; max: Vec3Tuple };
  /** Y of the street level far below (used for the ground plane / building bases). */
  streetY: number;
}

// ---------------------------------------------------------------------------
// Settings (persisted in localStorage by game/Settings.ts)
// ---------------------------------------------------------------------------

export interface Settings {
  /** Mouse sensitivity multiplier, 0.2 .. 3.0 (1.0 = default). */
  sensitivity: number;
  /** When true, camera bob / roll / tilt / FOV kick are strongly reduced. */
  reduceMotion: boolean;
  /** Master volume 0..1. */
  volume: number;
  /** Subtle bloom post effect. */
  bloom: boolean;
}

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';
