/**
 * Shared contracts between the world, player, camera, UI and audio modules.
 *
 * Conventions (everything in the project follows these):
 *  - Units are metres and seconds. +Y is up.
 *  - The whole collidable world is made of AXIS-ALIGNED boxes (no ramps, no rotation).
 *  - Player position is the FEET position (bottom-centre of the collider).
 *  - Yaw 0 looks down -Z; forward = (-sin(yaw), 0, -cos(yaw)); right = (cos(yaw), 0, -sin(yaw)).
 *    Positive pitch looks up.
 */

export type Vec3Tuple = [number, number, number];

/** Which shared material a box is drawn with. */
export type SurfaceKind =
  | 'roof' // main pale rooftop surface
  | 'concrete' // slightly darker structural concrete
  | 'wall' // pale vertical building wall
  | 'trim' // parapets, edging, light grey
  | 'metal' // AC units, vents, railings
  | 'dark' // dark grilles / gravel pads / solar panels
  | 'glass' // tinted reflective glass
  | 'accent'; // the single vivid guide colour ("flow line") - use sparingly

/** One axis-aligned box of level geometry. */
export interface BoxDef {
  id?: string;
  center: Vec3Tuple;
  size: Vec3Tuple;
  material: SurfaceKind;
  /** Default true. False = purely visual. */
  collide?: boolean;
  /** Vertical faces of this box may be wall-run on. Default false. */
  wallRun?: boolean;
  /** Obstacle is meant to be vaulted with E (still must fit the height limits). Default: any low box qualifies. */
  vaultable?: boolean;
  /** Ledges of this box cannot be mantled (e.g. railings, thin props). Default false. */
  noMantle?: boolean;
  /** Default true. */
  castShadow?: boolean;
}

export interface TriggerBox {
  center: Vec3Tuple;
  size: Vec3Tuple;
}

export interface CheckpointDef {
  id: string;
  /** Shown in the HUD notification, e.g. "ROOFTOP JUMPS". */
  name: string;
  /** Feet position to respawn at. */
  position: Vec3Tuple;
  /** Yaw to face when respawning. */
  yaw: number;
  /** Walking into this volume activates the checkpoint. */
  trigger: TriggerBox;
}

/** Contextual control hint shown while the player is inside the zone. */
export interface HintZone {
  id: string;
  text: string;
  trigger: TriggerBox;
}

export interface LevelData {
  boxes: BoxDef[];
  spawn: { position: Vec3Tuple; yaw: number };
  /** In route order. The spawn is implicitly checkpoint 0. */
  checkpoints: CheckpointDef[];
  finish: TriggerBox;
  /** Falling below this Y respawns the player. */
  killY: number;
  hints: HintZone[];
}

/* ------------------------------------------------------------------ */
/* Player                                                              */
/* ------------------------------------------------------------------ */

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

/** One fixed-step worth of input. `*Pressed` are edges: true for exactly one consumed step. */
export interface InputState {
  /** -1..1, +1 = strafe right. */
  moveX: number;
  /** -1..1, +1 = forward. */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  interactPressed: boolean;
}

/** Read-only view of the player used by camera, HUD, audio and body rendering. */
export interface PlayerSnapshot {
  /** Feet position. */
  position: { x: number; y: number; z: number };
  velocity: { x: number; y: number; z: number };
  yaw: number;
  pitch: number;
  state: MoveState;
  onGround: boolean;
  /** Horizontal speed, m/s. */
  speed: number;
  sprinting: boolean;
  /** Current collider height (standing vs sliding). */
  height: number;
  /** Current smoothed eye height above the feet. */
  eyeHeight: number;
  /** -1 = wall on the left, +1 = wall on the right, 0 = not wall running. */
  wallSide: -1 | 0 | 1;
  /** 0..1 progress of the current vault / mantle animation (0 otherwise). */
  actionProgress: number;
}

export interface PlayerEventMap {
  jump: { fromSlide: boolean };
  /** impact = downward speed at touchdown, m/s. */
  land: { impact: number };
  footstep: { sprinting: boolean };
  slideStart: {};
  slideEnd: {};
  wallRunStart: { side: -1 | 1 };
  wallRunEnd: {};
  wallJump: {};
  vault: {};
  mantle: {};
  respawn: {};
}

export type PlayerEventName = keyof PlayerEventMap;
