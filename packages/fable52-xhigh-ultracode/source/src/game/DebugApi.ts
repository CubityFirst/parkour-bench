/**
 * `window.__updraft`: a small control surface for automated headless tests, also handy
 * in the browser console. Angles are in degrees here (radians inside the game).
 *
 * It can place the player anywhere and step the clock, so it is not part of the shipped
 * game: a development build installs it, a production build only when the page is opened
 * with `?debug` (see `isDebugApiEnabled`). A run it takes part in is never stored as a
 * record, whichever way the API was switched on (see `Game.runAssisted`).
 *
 * How time behaves under test:
 * - `start()` begins a run that needs no pointer lock. It advances in real time, like any
 *   run, until the first `teleport()` or `simulate()`. From then on only `simulate()` moves
 *   it forward, so a sequence of calls always gives the same result. `setInputSource()`
 *   hands the run back to real time.
 * - A run started through the Start button (with the mouse captured) always keeps running
 *   in real time; `teleport()` and `simulate()` simply act on top of it.
 * - `simulate()` only advances a run that is being played (`gameState === 'playing'`) and
 *   stops early when the run finishes. In every other state it changes nothing.
 */
import type { ContextAction, InputFrame, MoveMode, PlayerState } from '../player/PlayerTypes';
import type { MenuScreen } from '../ui/Menu';
import type { FreeCameraShot, Game } from './Game';
import type { GameStateName } from './GameState';

export interface DebugSnapshot {
  gameState: GameStateName;
  /** The overlay that is open ('none' during play). */
  menuScreen: MenuScreen;
  pointerLocked: boolean;
  /** Run time in seconds. */
  time: number;
  timerRunning: boolean;
  /** Latest checkpoint reached, -1 before the first one. */
  checkpointIndex: number;
  checkpointCount: number;
  respawns: number;
  /** Id of the tutorial hint zone the player is in, or null. */
  hint: string | null;
  fps: number;
  drawCalls: number;
  triangles: number;
  player: {
    /** Feet position. */
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    /** Horizontal speed in m/s. */
    speed: number;
    mode: MoveMode;
    grounded: boolean;
    sprinting: boolean;
    crouching: boolean;
    flow: number;
    wallSide: -1 | 0 | 1;
    yawDeg: number;
    pitchDeg: number;
    context: ContextAction;
  };
}

/** Controls held for the whole of a `simulate()` call. */
export interface DebugHeldInput {
  /** Strafe axis: -1 = left, +1 = right. */
  moveX?: number;
  /** Forward axis: +1 = forward, -1 = backward. */
  moveZ?: number;
  sprint?: boolean;
  jump?: boolean;
  slide?: boolean;
  interact?: boolean;
  /** Look direction; omitted angles keep their current value. */
  yawDeg?: number;
  pitchDeg?: number;
}

export interface UpdraftDebugApi {
  /** True once the first frame has been rendered. */
  readonly ready: boolean;
  /** Messages of uncaught errors and unhandled promise rejections since the page loaded. */
  readonly errors: string[];
  /** The game instance, for ad-hoc inspection. Null when start-up failed. */
  readonly game: Game | null;
  snapshot(): DebugSnapshot;
  /** Begins a run exactly like the Start button, but without needing the pointer lock. */
  start(): void;
  /** Places the player's feet at a position, with velocity and movement state cleared. */
  teleport(x: number, y: number, z: number, yawDeg?: number, pitchDeg?: number): void;
  setLook(yawDeg: number, pitchDeg: number): void;
  /**
   * Synchronously advances the run by `seconds` of game time with `input` held, through the
   * same per-tick code as the real-time loop (timer, checkpoints, finish, kill plane). The
   * jump / slide / interact presses fire on the first tick. Returns `snapshot()`.
   */
  simulate(seconds: number, input?: DebugHeldInput): DebugSnapshot;
  /** `source(playerState)` supplies the input of every tick of the real-time loop; null restores keyboard and mouse. */
  setInputSource(source: ((state: PlayerState) => InputFrame) | null): void;
  /** Renders a frame immediately (for screenshots after `simulate` / `teleport`). */
  renderOnce(): void;
  /**
   * Replaces the view with a fixed camera for beauty shots and hides the interface (HUD and
   * menus) while it is active; null restores the normal view.
   */
  freeCamera(shot: FreeCameraShot | null): void;
}

declare global {
  interface Window {
    __updraft?: UpdraftDebugApi;
  }
}

export interface DebugApiHandle {
  /** Connects the API to a running game. */
  attach(game: Game): void;
  /** Adds a message to `errors` (for failures that never reach the window, such as a caught start-up error). */
  reportError(message: string): void;
}

const DEGREES_TO_RADIANS = Math.PI / 180;
const RADIANS_TO_DEGREES = 180 / Math.PI;
/** A game that throws every frame must not grow the list without bound. */
const MAX_RECORDED_ERRORS = 100;

function describe(reason: unknown): string {
  if (reason instanceof Error) return reason.stack ?? `${reason.name}: ${reason.message}`;
  return String(reason);
}

function toRadians(degrees: number | undefined): number | undefined {
  return degrees === undefined ? undefined : degrees * DEGREES_TO_RADIANS;
}

/** Query parameter that switches the API on in a production build: `/?debug`. */
const DEBUG_QUERY_PARAMETER = 'debug';

/**
 * Whether the API is installed on this page.
 * @param developmentBuild `import.meta.env.DEV`
 * @param query the page's `location.search`
 */
export function isDebugApiEnabled(developmentBuild: boolean, query: string): boolean {
  return developmentBuild || new URLSearchParams(query).has(DEBUG_QUERY_PARAMETER);
}

/**
 * Installs `window.__updraft` and starts recording errors. Call it before the game is
 * created, so that a failing start-up is recorded too, then `attach()` the game.
 */
export function installDebugApi(): DebugApiHandle {
  const errors: string[] = [];
  let game: Game | null = null;

  const record = (message: string): void => {
    if (errors.length < MAX_RECORDED_ERRORS) errors.push(message);
  };
  window.addEventListener('error', (event) => {
    const location = event.filename ? ` (${event.filename}:${event.lineno})` : '';
    record(`${event.message}${location}`);
  });
  window.addEventListener('unhandledrejection', (event) => {
    record(`Unhandled rejection: ${describe(event.reason)}`);
  });

  const running = (): Game => {
    if (!game) throw new Error('UPDRAFT debug API: the game is not running');
    return game;
  };

  const api: UpdraftDebugApi = {
    get ready() {
      return game?.hasRendered ?? false;
    },
    errors,
    get game() {
      return game;
    },

    snapshot() {
      const current = running();
      const { stats, checkpoints, input } = current;
      const state = current.player.state;
      return {
        gameState: current.state.current,
        menuScreen: current.menu.screen,
        pointerLocked: input.isLocked,
        time: stats.time,
        timerRunning: stats.timerRunning,
        checkpointIndex: checkpoints.index,
        checkpointCount: checkpoints.count,
        respawns: stats.respawns,
        hint: current.hint?.id ?? null,
        fps: current.fps,
        drawCalls: current.drawCalls,
        triangles: current.triangles,
        player: {
          x: state.position.x,
          y: state.position.y,
          z: state.position.z,
          vx: state.velocity.x,
          vy: state.velocity.y,
          vz: state.velocity.z,
          speed: state.speed,
          mode: state.mode,
          grounded: state.grounded,
          sprinting: state.sprinting,
          crouching: state.crouching,
          flow: state.flow,
          wallSide: state.wallSide,
          yawDeg: input.yaw * RADIANS_TO_DEGREES,
          pitchDeg: input.pitch * RADIANS_TO_DEGREES,
          context: state.context,
        },
      };
    },

    start() {
      running().startWithoutLock();
    },

    teleport(x, y, z, yawDeg = 0, pitchDeg = 0) {
      running().teleport(x, y, z, yawDeg * DEGREES_TO_RADIANS, pitchDeg * DEGREES_TO_RADIANS);
    },

    setLook(yawDeg, pitchDeg) {
      running().setLook(yawDeg * DEGREES_TO_RADIANS, pitchDeg * DEGREES_TO_RADIANS);
    },

    simulate(seconds, input = {}) {
      running().simulate(seconds, {
        moveX: input.moveX,
        moveZ: input.moveZ,
        sprint: input.sprint,
        jump: input.jump,
        slide: input.slide,
        interact: input.interact,
        yaw: toRadians(input.yawDeg),
        pitch: toRadians(input.pitchDeg),
      });
      return api.snapshot();
    },

    setInputSource(source) {
      running().setInputSource(source);
    },

    renderOnce() {
      running().renderOnce();
    },

    freeCamera(shot) {
      running().setFreeCamera(shot);
    },
  };
  window.__updraft = api;

  return {
    attach(instance) {
      game = instance;
    },
    reportError: record,
  };
}
