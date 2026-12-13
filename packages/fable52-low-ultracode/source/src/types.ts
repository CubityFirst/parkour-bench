/**
 * SHARED CONTRACT. Every module is written against these types. Do not change
 * a signature here without updating all users.
 *
 * Conventions
 *  - Units are metres / seconds. Y is up.
 *  - yaw = 0 looks down -Z. forward = (-sin(yaw), 0, -cos(yaw)),
 *    right = (cos(yaw), 0, -sin(yaw)). Positive pitch looks up.
 *    Camera uses rotation order 'YXZ' with rotation.y = yaw, rotation.x = pitch.
 *  - PlayerState.position is the player's FEET (bottom centre of the collider).
 *  - All world collision is axis-aligned boxes (AABB). Nothing in the level is
 *    rotated, which keeps collision simple and exact.
 */
import type * as THREE from 'three';

// ---------------------------------------------------------------- collision

export interface Collider {
  minX: number; minY: number; minZ: number;
  maxX: number; maxY: number; maxZ: number;
  /** Wall running is allowed on the vertical faces of this box. */
  wallRun: boolean;
  /** Free-form label for debugging ("roof", "duct", "vaultBox" ...). */
  tag: string;
}

export interface ColliderOptions {
  wallRun?: boolean;
  tag?: string;
}

export interface RayHit {
  distance: number;
  /** Axis-aligned unit normal of the face that was hit. */
  nx: number; ny: number; nz: number;
  collider: Collider;
}

/** Implemented by src/world/CollisionWorld.ts (class CollisionWorld). */
export interface ICollisionWorld {
  readonly colliders: Collider[];
  /** Add a box by centre + full size. Call build() after all boxes are added. */
  addBox(cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, opts?: ColliderOptions): Collider;
  /** (Re)build the broadphase grid. Must be called before queries. */
  build(): void;
  /** Push every collider overlapping the given AABB into `out` (cleared first) and return it. */
  query(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number, out: Collider[]): Collider[];
  /** True if the AABB overlaps (with positive penetration) any collider. */
  overlaps(minX: number, minY: number, minZ: number, maxX: number, maxY: number, maxZ: number): boolean;
  /** Ray vs all boxes; direction need not be normalised by the caller (it is normalised inside). */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDistance: number): RayHit | null;
  clear(): void;
}

// -------------------------------------------------------------------- input

/** One fixed step worth of input. Edge flags are true for exactly one step. */
export interface InputFrame {
  /** -1..1, +1 = strafe right (D). */
  moveX: number;
  /** -1..1, +1 = forward (W). */
  moveZ: number;
  sprint: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
  slideHeld: boolean;
  slidePressed: boolean;
  /** E key edge. */
  vaultPressed: boolean;
}

/** Held keys for the debug / test harness. */
export interface SimInput {
  forward?: boolean; back?: boolean; left?: boolean; right?: boolean;
  sprint?: boolean; jump?: boolean; slide?: boolean; vault?: boolean;
}

/**
 * Implemented by src/input/Input.ts (class Input).
 * Keyboard: WASD/arrows move, Shift sprint, Space jump, Ctrl or C slide, E vault, R restart.
 */
export interface IInput {
  /** Attach DOM listeners (keydown/keyup/mousemove/blur). */
  attach(element: HTMLElement): void;
  dispose(): void;
  /** Build the frame for the next fixed step and clear edge flags. */
  consumeFrame(): InputFrame;
  /** Accumulated mouse delta since last call, in pixels (only while pointer is locked). */
  consumeLook(): { dx: number; dy: number };
  /** True once per R key press. */
  consumeRestart(): boolean;
  /** Drop all held keys (on pause / blur). */
  reset(): void;
  /** Test harness override: when non-null, keyboard is ignored and these held keys are used.
   *  Edges are derived from transitions between successive setSim calls / frames. */
  setSim(sim: SimInput | null): void;
}

// ------------------------------------------------------------------- player

export type MoveMode = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

export type PlayerEvent =
  | { type: 'jump' }
  | { type: 'wallJump' }
  | { type: 'land'; impact: number } // impact = downward speed at touchdown (m/s)
  | { type: 'footstep'; sprint: boolean }
  | { type: 'slideStart' }
  | { type: 'slideEnd' }
  | { type: 'wallRunStart'; side: -1 | 1 }
  | { type: 'wallRunEnd' }
  | { type: 'vault' }
  | { type: 'mantle' }
  | { type: 'respawn' };

export interface PlayerState {
  /** Feet position. */
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  yaw: number;
  pitch: number;
  mode: MoveMode;
  /** Seconds spent in the current mode. */
  modeTime: number;
  onGround: boolean;
  /** Current collider height (standHeight .. slideHeight, changes instantly). */
  height: number;
  /** Horizontal speed, m/s. */
  speed: number;
  sprinting: boolean;
  /** -1 = wall on the player's left, +1 = right, 0 = none. Valid in 'wallrun'. */
  wallSide: -1 | 0 | 1;
  /** Wall-run time left as 0..1 (1 = fresh). */
  wallRunFraction: number;
  /** 0..1 progress through a vault or mantle, else 0. */
  actionProgress: number;
  /** Events generated since the last drain. Game drains this once per rendered frame. */
  events: PlayerEvent[];
  /** Context flags for HUD hints, refreshed every fixed step. */
  canVault: boolean;
}

/**
 * Implemented by src/player/PlayerController.ts (class PlayerController).
 * constructor(world: ICollisionWorld)
 * PlayerController owns the state machine and delegates to PlayerPhysics
 * (integration + collision) and ParkourSystem (wall run / vault / mantle detection).
 */
export interface IPlayerController {
  readonly state: PlayerState;
  /** Apply mouse look (radians already scaled by sensitivity). Pitch is clamped. */
  look(dYaw: number, dPitch: number): void;
  /** Advance exactly one fixed step. */
  fixedUpdate(dt: number, input: InputFrame): void;
  /** Teleport, zero velocity, reset every movement state/timer, push a 'respawn' event. */
  respawn(position: THREE.Vector3, yaw: number): void;
}

// -------------------------------------------------------------------- world

export interface SpawnPoint {
  position: THREE.Vector3; // feet
  yaw: number;
}

export interface CheckpointDef {
  id: number; // 0 = start, ascending along the route
  name: string; // e.g. "ROOFTOP JUMPS"
  spawn: SpawnPoint;
  /** Trigger volume; entering it activates the checkpoint. */
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export interface HintZone {
  min: THREE.Vector3;
  max: THREE.Vector3;
  /** e.g. "HOLD SHIFT TO SPRINT". Shown while the player is inside. */
  text: string;
}

/** A point on the intended route, used by automated play-testing. */
export interface RouteNode {
  position: THREE.Vector3;
  /** What the runner should do on the way TO this node. */
  action: 'run' | 'jump' | 'slide' | 'wallrun-left' | 'wallrun-right' | 'vault' | 'mantle';
  note?: string;
}

/**
 * Implemented by src/world/Level.ts (class Level).
 * constructor(scene: THREE.Scene, world: ICollisionWorld)
 * The constructor builds every mesh (via CityGenerator for the backdrop city),
 * lights, sky and fog, registers all colliders, and calls world.build().
 */
export interface ILevel {
  readonly spawn: SpawnPoint;
  readonly checkpoints: CheckpointDef[];
  readonly hints: HintZone[];
  readonly finishMin: THREE.Vector3;
  readonly finishMax: THREE.Vector3;
  /** Falling below this Y respawns the player. */
  readonly killY: number;
  /** Ordered waypoints of the intended route from spawn to finish. */
  readonly route: RouteNode[];
  /** Per-frame cosmetic animation (finish beacon pulse, checkpoint markers...). */
  update(dt: number, elapsed: number, playerPosition: THREE.Vector3): void;
  /** Visually mark a checkpoint as reached. */
  setCheckpointReached(id: number): void;
  /** Reset checkpoint visuals for a fresh run. */
  resetVisuals(): void;
  dispose(): void;
}

/**
 * Implemented by src/world/Checkpoints.ts (class Checkpoints).
 * constructor(level: ILevel)
 */
export interface ICheckpoints {
  /** Index of the latest activated checkpoint. */
  readonly currentId: number;
  readonly current: CheckpointDef;
  /** Returns a newly activated checkpoint (only ever moves forward), else null. */
  update(playerPosition: THREE.Vector3): CheckpointDef | null;
  isInFinish(playerPosition: THREE.Vector3): boolean;
  reset(): void;
}

// ------------------------------------------------------------- presentation

export interface Settings {
  /** Radians per pixel = sensitivity * 0.0022. Range 0.2 .. 3, default 1. */
  sensitivity: number;
  /** When true: no head bob, no roll, no FOV kick, no landing dip (wall tilt halved). */
  reducedMotion: boolean;
  /** 0..1 */
  volume: number;
}

/**
 * Implemented by src/player/FirstPersonCamera.ts (class FirstPersonCamera).
 * constructor(camera: THREE.PerspectiveCamera)
 * Pure presentation: reads PlayerState, never writes it.
 */
export interface IFirstPersonCamera {
  /** alpha = interpolation factor between the previous and current fixed step (0..1). */
  update(dt: number, state: PlayerState, events: readonly PlayerEvent[], settings: Settings, alpha: number): void;
  /** Snap all smoothing (after respawn / teleport). */
  reset(state: PlayerState): void;
}

/**
 * Implemented by src/player/PlayerBody.ts (class PlayerBody).
 * constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera)
 * Low-poly arms/hands (camera-attached) and legs/feet (seen when looking down).
 */
export interface IPlayerBody {
  update(dt: number, state: PlayerState, events: readonly PlayerEvent[], settings: Settings): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

/**
 * Implemented by src/audio/AudioManager.ts (class AudioManager).
 * All sounds are synthesised with the Web Audio API. The context is created
 * lazily in unlock() (must be called from a user gesture).
 */
export interface IAudioManager {
  unlock(): void;
  setVolume(volume: number): void;
  /** React to player events (jump, land, footstep, slide, vault ...). */
  handleEvents(events: readonly PlayerEvent[], state: PlayerState): void;
  /** Continuous layers: wind (speed based), slide scrape, wall-run scrape. */
  update(dt: number, state: PlayerState, active: boolean): void;
  playCheckpoint(): void;
  playFinish(): void;
  playUiClick(): void;
  /** Silence continuous layers (pause/menu). */
  suspend(): void;
  resume(): void;
}

// ----------------------------------------------------------------------- ui

export type GamePhase = 'menu' | 'playing' | 'paused' | 'finished';

/**
 * Implemented by src/ui/HUD.ts (class HUD). constructor(root: HTMLElement)
 * Builds its own DOM inside root (#ui).
 */
export interface IHUD {
  setVisible(visible: boolean): void;
  setTimer(seconds: number): void;
  /** Speed readout / speed bar, m/s. */
  setSpeed(speed: number): void;
  /** Big transient banner: "CHECKPOINT — ROOFTOP JUMPS". */
  showCheckpoint(name: string): void;
  /** Small contextual hint; null hides it. */
  setHint(text: string | null): void;
  /** 0..1 wall-run stamina arc; hidden when not wall running. */
  setWallRun(fraction: number | null): void;
  /** Short flash message, e.g. "RESPAWN". */
  flash(text: string): void;
}

export interface MenuCallbacks {
  onStart(): void; // from main menu
  onResume(): void; // from pause
  onRestartRun(): void; // full restart (pause menu / finish screen)
  onQuitToMenu(): void;
  onSettingsChanged(settings: Settings): void;
}

/**
 * Implemented by src/ui/Menu.ts (class Menu).
 * constructor(root: HTMLElement, settings: Settings, callbacks: MenuCallbacks)
 * Main menu (title, Start, Controls, sensitivity slider, camera-motion toggle,
 * volume), pause menu and finish screen. Persists settings to localStorage.
 */
export interface IMenu {
  showMain(): void;
  showPause(): void;
  /** "LEVEL COMPLETE", time, best time, new-record flag, Restart button. */
  showFinish(timeSeconds: number, bestSeconds: number, isNewBest: boolean): void;
  hide(): void;
}

/** Format seconds as M:SS.mmm — implemented in src/game/GameState.ts as formatTime(). */
export type FormatTime = (seconds: number) => string;

// -------------------------------------------------------------------- debug

export interface DebugState {
  phase: GamePhase;
  x: number; y: number; z: number;
  vx: number; vy: number; vz: number;
  yaw: number; pitch: number;
  mode: MoveMode;
  onGround: boolean;
  speed: number;
  height: number;
  checkpoint: number;
  time: number;
  finished: boolean;
  respawns: number;
}

/**
 * window.game — deterministic test hooks, implemented by Game.
 * debugSimulate steps the FIXED update synchronously (no rendering, no
 * wall-clock), including checkpoint / kill-plane / finish logic.
 */
export interface DebugApi {
  debugStart(): void; // start a run without needing pointer lock
  debugState(): DebugState;
  debugTeleport(x: number, y: number, z: number, yaw: number, pitch?: number): void;
  debugLook(yaw: number, pitch?: number): void;
  debugSimulate(seconds: number, input: SimInput): DebugState;
  /** Render one frame now (for screenshots). */
  debugRender(): void;
  /** Level data for bots. */
  debugLevel(): {
    spawn: { x: number; y: number; z: number; yaw: number };
    checkpoints: { id: number; name: string; x: number; y: number; z: number; yaw: number }[];
    route: { x: number; y: number; z: number; action: string; note?: string }[];
    finish: { minX: number; minY: number; minZ: number; maxX: number; maxY: number; maxZ: number };
    killY: number;
    colliders: Collider[];
  };
}
