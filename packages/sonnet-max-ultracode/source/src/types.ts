/**
 * ROOFTOP FLOW - shared type contracts.
 *
 * These types are the seams between the independent modules (level data, world
 * rendering, player simulation, camera, audio, UI). Change them deliberately.
 *
 * Conventions: metres / seconds / radians. +X east, +Y up, -Z north (yaw 0 faces -Z).
 */
import type { Vector3 } from 'three';

export type Vec3Tuple = readonly [number, number, number];

/** Axis aligned box. All collision in the game is made of these. */
export interface AABB {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/* -------------------------------------------------------------------------- */
/*  Level data                                                                 */
/* -------------------------------------------------------------------------- */

/** Bit flags describing how the parkour system may interact with a solid. */
export const SurfaceFlag = {
  NONE: 0,
  /** Vertical faces of this solid are runnable. These are always painted/marked red ("Runner Vision"). */
  WALL_RUN: 1 << 0,
  /** Never auto-targeted by vault / mantle (e.g. tower faces). */
  NO_GRAB: 1 << 1,
  /** Informational: intended vault obstacle (vaulting itself is detected geometrically). */
  VAULT: 1 << 2,
} as const;

/** A collidable box. `id` is unique within a level (the level builder assigns them). */
export interface SolidBox extends AABB {
  id: number;
  flags: number;
}

/**
 * Material palette shared between the level designer and the world renderer.
 * - roof:     walkable light concrete roofing surface (top faces of platforms)
 * - concrete: smooth white concrete (parapets, walls, huts, plinths)
 * - facade:   white office facade with ribbon windows (side faces of white buildings)
 * - glass:    blue-tinted reflective curtain wall (side faces of glass buildings)
 * - red:      saturated red paint - ONLY for traversal cues (Runner Vision)
 * - metal:    light gray brushed metal (ducts, AC units, beams)
 * - dark:     dark gray / black metal (grates, vents, rubber)
 * - white:    clean white painted trim (rails, thin edge caps)
 * - redGlow:  emissive red (finish line, checkpoint lights)
 */
export type MaterialId =
  | 'roof'
  | 'concrete'
  | 'facade'
  | 'glass'
  | 'red'
  | 'metal'
  | 'dark'
  | 'white'
  | 'redGlow';

/** Skip-face bit flags for VisualBox.skipFaces. */
export const Face = {
  PX: 1,
  NX: 2,
  PY: 4,
  NY: 8,
  PZ: 16,
  NZ: 32,
} as const;

/** A rendered box. Static: merged by (group, material) into big meshes by the world renderer. */
export interface VisualBox extends AABB {
  /** Material of the top (+Y) face. */
  top: MaterialId;
  /** Material of the four side faces. */
  side: MaterialId;
  /** Material of the bottom face (default: side). */
  bottom?: MaterialId;
  /** Default true. */
  castShadow?: boolean;
  /** Default true. */
  receiveShadow?: boolean;
  /** Chunk label (e.g. "s1", "s2"...): boxes of one group + material merge into one mesh (frustum culling unit). */
  group: string;
  /** World size in metres of one texture tile (renderer default per material if omitted). */
  tile?: number;
  /** Faces that are never visible (bitmask of Face.*), saves triangles. */
  skipFaces?: number;
}

/** Decorative cylinder (pipes, poles, tanks). Not collidable unless the designer adds a matching SolidBox. */
export interface CylinderVisual {
  axis: 'x' | 'y' | 'z';
  /** Centre of the cylinder. */
  cx: number;
  cy: number;
  cz: number;
  radius: number;
  /** Full length along the axis. */
  length: number;
  material: MaterialId;
  group: string;
  castShadow?: boolean;
}

/**
 * Props are rendered procedurally by the world renderer so that they fill the
 * given bounding box exactly. Collision is NOT implied: the designer adds a matching
 * SolidBox when the prop should be solid.
 *
 * Local frame: width along local X, depth along local Z, the "front" faces local +Z
 * (door side, vent grille, cabinet door...). `rotY` rotates around the Y axis.
 */
export type PropKind =
  | 'acUnit' //     rooftop air-conditioning unit with fan grille
  | 'ventStack' //  tall ventilation stack / chimney
  | 'cabinet' //    electrical cabinet with louvres (red = Runner Vision vault box)
  | 'crate' //      plain box / equipment crate
  | 'tank' //       cylindrical water tank on legs (bounding box = tank footprint)
  | 'antenna' //    thin mast with red/white bands + dish
  | 'flag' //       pole with a small pennant (never solid)
  | 'crane' //      lattice tower / scaffold (red = Runner Vision)
  | 'billboard' //  freestanding sign panel with an original abstract logo
  | 'hut' //        stairwell hut with a door on the front face
  | 'ramp' //       sloped panel (rises towards -Z local), decorative or low vaultable
  | 'railing' //    rooftop railing (posts + rails). width = length
  | 'skylight' //   glass skylight panel
  | 'lamp'; //      rooftop lamp / light mast

export interface PropInstance {
  kind: PropKind;
  /** Centre of the base. */
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  /** Rotation about Y (radians). Use multiples of PI/2 when the prop has a matching axis-aligned SolidBox. */
  rotY: number;
  /** Paint the prop in Runner Vision red where it makes sense. */
  red?: boolean;
  variant?: number;
}

export interface SpawnPoint {
  /** Feet position. */
  x: number;
  y: number;
  z: number;
  /** Facing (radians, 0 = -Z). */
  yaw: number;
}

export interface CheckpointDef {
  /** 1-based order; also the label number. */
  id: number;
  label: string;
  spawn: SpawnPoint;
  /** Entering this volume activates the checkpoint. */
  trigger: AABB;
  /** Gate visual: centre of the base, opening width/height, and the axis the gate plane extends along. */
  gate: { x: number; y: number; z: number; width: number; height: number; axis: 'x' | 'z' };
}

export interface FinishDef {
  trigger: AABB;
  /** Same format as the checkpoint gate; rendered larger and glowing. */
  gate: { x: number; y: number; z: number; width: number; height: number; axis: 'x' | 'z' };
}

/** Contextual control hint shown once when the player first enters `box`. Use [KEY] tokens for key caps, e.g. "Hold [SHIFT] to sprint". */
export interface HintDef {
  id: string;
  text: string;
  box: AABB;
  /** Seconds visible (default 4). */
  duration?: number;
}

/**
 * Intended route for the automated playtest bot (also used for debug overlays).
 *  - The bot sprints toward waypoint i. When its horizontal (x/z) distance to the waypoint is below `radius`
 *    (default 1.2 m) it performs `action` once and advances to waypoint i+1.
 *  - 'jump'  : press and hold Jump for ~0.45 s (full-height jump). Used for gap take-offs and wall-run exits.
 *  - 'slide' : press Slide and hold it until a later waypoint with action 'stand' (or 1.7 s).
 *  - 'stand' : release Slide.
 *  - 'vault' : press E.
 *  Between waypoints the bot only steers its yaw toward the next waypoint.
 */
export type RouteAction = 'jump' | 'slide' | 'stand' | 'vault';
export interface RouteWaypoint {
  x: number;
  y: number;
  z: number;
  action?: RouteAction;
  radius?: number;
  note?: string;
}

/** Everything the game needs to know about the level. Produced by world/Level.ts. */
export interface LevelData {
  name: string;
  solids: SolidBox[];
  boxes: VisualBox[];
  cylinders: CylinderVisual[];
  props: PropInstance[];
  start: SpawnPoint;
  /** Ordered along the route. */
  checkpoints: CheckpointDef[];
  finish: FinishDef;
  hints: HintDef[];
  route: RouteWaypoint[];
  /** Falling below this height always respawns. */
  killY: number;
  /** Bounding box of everything playable. */
  bounds: AABB;
  /** Full-height building volumes (down to the ground); the city generator keeps clear of them. */
  exclusion: AABB[];
  /** Cinematic vantage for the menu background: orbit `target` at `radius`, `height` above it. */
  menuView: { target: Vec3Tuple; radius: number; height: number };
}

/* -------------------------------------------------------------------------- */
/*  Player                                                                     */
/* -------------------------------------------------------------------------- */

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** One simulation step worth of player input (built by InputManager). */
export interface PlayerInput {
  /** Strafe: -1 left .. +1 right. */
  moveX: number;
  /** Forward: -1 back .. +1 forward. */
  moveY: number;
  sprint: boolean;
  jumpHeld: boolean;
  /** Edge: true only on the first simulation step after the key went down. */
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  /** Edge: E pressed. */
  vaultPressed: boolean;
}

/**
 * Read-only view of the player used by camera, body, audio, HUD.
 * `position` is the simulation position (feet centre); the renderer receives an
 * interpolated position separately.
 */
export interface PlayerState {
  readonly position: Vector3;
  readonly velocity: Vector3;
  /** Radians. 0 faces -Z, positive turns left. */
  yaw: number;
  /** Radians. Positive looks up. */
  pitch: number;
  mode: MoveMode;
  grounded: boolean;
  /** Horizontal speed (m/s). */
  speed: number;
  /** Current collider height (standing 1.8 / sliding 0.9). */
  height: number;
  /** Eye height above the feet the camera should settle at in the current pose. */
  eyeHeight: number;
  /** Wall side while wall running: -1 wall on the left, +1 on the right, 0 none. */
  wallSide: -1 | 0 | 1;
  /** 0..1 fraction of the wall run time budget used. */
  wallRunProgress: number;
  slideTime: number;
  /** 0..1 while vaulting. */
  vaultProgress: number;
  /** 0..1 while mantling. */
  mantleProgress: number;
  /** Local input: strafe -1..1. */
  inputX: number;
  /** Local input: forward -1..1. */
  inputY: number;
  sprinting: boolean;
  /** 0..1 sprint momentum meter. */
  momentum: number;
  /** Radians; advances with distance covered on ground/wall. A footstep lands each time it crosses a multiple of PI. */
  stridePhase: number;
  /** Negative metres (camera vertical smoothing after step-ups). Decays toward 0. */
  stepOffset: number;
  /** Vertical speed (m/s, positive) at the most recent touchdown. */
  lastLandImpact: number;
  /** Seconds since the last touchdown. */
  timeSinceLanding: number;
  /** Seconds airborne in the current fall/jump (0 on ground). */
  airTime: number;
}

/** Discrete things that happened during simulation; consumed by audio and camera. */
export interface PlayerEvents {
  jump: { fromSlide: boolean; fromWall: boolean };
  land: { impact: number; hard: boolean };
  /** One foot touches down. */
  footstep: { foot: 0 | 1; intensity: number; onWall: boolean };
  slideStart: { speed: number };
  slideEnd: Record<string, never>;
  wallRunStart: { side: -1 | 1 };
  wallRunEnd: { reason: 'jump' | 'timeout' | 'lost' | 'landed' | 'cancel' };
  vault: { height: number };
  mantle: { height: number };
  respawn: Record<string, never>;
  /** Ran into something solid at speed. */
  bump: { speed: number };
}

/* -------------------------------------------------------------------------- */
/*  Settings                                                                   */
/* -------------------------------------------------------------------------- */

export interface GameSettings {
  /** Mouse sensitivity multiplier, 0.2 .. 3.0 (default 1). */
  sensitivity: number;
  /** Reduce camera motion: dampens bob, roll, kicks and FOV changes. */
  reduceMotion: boolean;
  /** Master volume 0..1. */
  volume: number;
  /** Base field of view in degrees (default 75). */
  fov: number;
}
