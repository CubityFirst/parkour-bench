/**
 * The game shell. Owns the renderer, the scene and every module, runs the fixed-step
 * simulation inside the render loop and drives the flow menu -> run -> pause -> finish.
 *
 * Rules that shape this file:
 * - The simulation advances in fixed ticks through ONE method (`tick`), whether it is
 *   driven by real time or by the debug `simulate()`, so a run plays out identically at
 *   any frame rate and in automated tests.
 * - Outside of automated tests the simulation only runs while the mouse is captured.
 * - The look direction is read from the input at render time, never through the tick.
 */
import {
  ACESFilmicToneMapping,
  PerspectiveCamera,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
  type Group,
} from 'three';
import { AudioManager, type AudioCue } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { createNeutralInput, type InputFrame, type PlayerEvent } from '../player/PlayerTypes';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CheckpointTracker, pointInBox } from '../world/Checkpoints';
import { buildCity, disposeCity } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel } from '../world/Level';
import { buildMergedMeshes, disposeGroup } from '../world/LevelMeshBuilder';
import { applyAtmosphere, Lighting, SHADOW_MAP_TYPE } from '../world/Lighting';
import { createMaterialLibrary } from '../world/Materials';
import { RouteMarkers } from '../world/RouteMarkers';
import { Sky } from '../world/Sky';
import type {
  CameraShot,
  CheckpointSpec,
  HintZone,
  LevelBlueprint,
  MaterialLibrary,
  SpawnPoint,
} from '../world/types';
import {
  formatSplitDelta,
  GameStateMachine,
  loadBestSplits,
  RunStats,
  saveBestSplits,
  type GameStateName,
} from './GameState';
import { HintTracker } from './HintTracker';
import { Input, type InputCommand, type InputSource } from './Input';
import { formatTime, Settings, type SettingsData } from './Settings';

/** Controls held for the whole of a `simulate()` call. Look angles are in radians and default to the current view. */
export interface HeldInput {
  moveX?: number;
  moveZ?: number;
  sprint?: boolean;
  jump?: boolean;
  slide?: boolean;
  interact?: boolean;
  yaw?: number;
  pitch?: number;
}

/** A free camera placement for beauty shots. `fov` is the vertical field of view in degrees. */
export interface FreeCameraShot extends CameraShot {
  fov?: number;
}

// --- frame loop ---
/** Longer frames are simulated as this much time: the game slows down instead of lurching. */
const MAX_FRAME_SECONDS = 0.1;
/** Lower bound for a frame time, so nothing downstream ever sees a zero-length frame. */
const MIN_FRAME_SECONDS = 0.001;
const MAX_TICKS_PER_FRAME = 12;
/** A gap this long is a stall (debugger, sleeping laptop...): simulation time is dropped, not caught up. */
const STALL_SECONDS = 0.5;
/** Frame time assumed by `renderOnce()`, which has no previous frame to measure against. */
const NOMINAL_FRAME_SECONDS = 1 / 60;
const MAX_PIXEL_RATIO = 2;
const FPS_WINDOW_SECONDS = 0.5;

const LOCK_NOTICE = 'Click to capture the mouse';
const CONTEXT_LOST_NOTICE = 'The graphics device was reset. Restoring the view...';

/**
 * In first person the sun's shadow frustum is centred this far in front of the player,
 * where the route is, instead of on the player: nobody sees the shadows behind them.
 */
const SHADOW_LOOK_AHEAD = 30;
/** Scripted cameras centre the shadow frustum on their subject, but at most this far away. */
const SHADOW_FOCUS_MAX_DISTANCE = 44;

// --- scripted cameras (menu backdrop, finish screen, free camera) ---
const CINEMATIC_FOV = 52;
const CINEMATIC_NEAR = 0.3;
const FREE_CAMERA_FOV = 55;
/** The menu camera rests on each scenic shot for this long before gliding on. */
const SHOT_HOLD_SECONDS = 16;
/** A glide lasts as long as its distance needs at this average speed (m/s)... */
const GLIDE_SPEED = 14;
/**
 * ...or as long as the turn between the two shots' lines of sight needs at this average rate
 * (rad/s, about 8 degrees a second), whichever is longer. Eased in and out, the turn peaks at
 * just under twice that.
 */
const GLIDE_TURN_SPEED = 0.14;
/** Either way a glide stays within these limits. */
const GLIDE_MIN_SECONDS = 6;
const GLIDE_MAX_SECONDS = 26;
/** A glide arcs upward by this share of its length (capped, in metres), so it passes over the roofs in between. */
const GLIDE_ARC_RATIO = 0.12;
const GLIDE_ARC_MAX = 30;
/** A glide keeps this far (m) from the level's geometry: room for the drift around it, plus some air. */
const GLIDE_CLEARANCE = 3;
/**
 * A glide whose straight line is blocked (a tower between two shots) bends around the
 * obstacle. Its control point is moved sideways by these shares of the glide's length, at
 * most `GLIDE_DETOUR_REACH` metres, and the gentlest bend that is clear wins.
 */
const GLIDE_DETOURS = [0, -0.25, 0.25, -0.5, 0.5, -0.8, 0.8];
const GLIDE_DETOUR_REACH = 120;
/** When no bend is clear at the normal arc height, the same bends are tried with these multiples of it. */
const GLIDE_ARC_SCALES = [1, 2];
/** Slow sway around a shot, in metres: enough parallax to feel alive, too little to read as movement. */
const DRIFT_SIDE = 1.6;
const DRIFT_RISE = 0.5;
/**
 * Finish screen: the camera circles the finish while backing away and rising a little. It
 * stays low and looks across the finish rather than down on it (about 11 degrees below level),
 * so the skyline and the evening sky stand behind the pad all the way round.
 */
const ORBIT_ANGULAR_SPEED = 0.14; // rad/s: one lap in about 45 s
const ORBIT_RISE_SECONDS = 9; // time constant of the move outward and upward
const ORBIT_RADIUS_START = 13;
const ORBIT_RADIUS_END = 22;
/** Heights are above the floor of the finish box. The start clears the roof the route arrives over. */
const ORBIT_HEIGHT_START = 6;
const ORBIT_HEIGHT_END = 7.5;
/** The camera aims this far above the finish, which puts the pad in the lower half of the view and the horizon in the upper third. */
const ORBIT_LOOK_HEIGHT = 3.2;
/**
 * The finish screen's panel covers the left of the view, so the orbit frames its subject
 * this far right of centre (as a share of the view's width).
 */
const ORBIT_SUBJECT_SHIFT = 0.15;
/** The orbit keeps this far (m) from the level's geometry... */
const ORBIT_CLEARANCE = 1.5;
/** ...by being raised as a whole, in steps, up to a limit. */
const ORBIT_LIFT_STEP = 1.5;
const ORBIT_LIFT_MAX = 15;
/** The path is checked over two laps: by then it has all but settled on its final circle. */
const ORBIT_CHECK_SECONDS = (4 * Math.PI) / ORBIT_ANGULAR_SPEED;
const ORBIT_CHECK_STEP_SECONDS = 0.5;

/** True when a cube of half-size `margin` (m) around a point touches the level's geometry. */
type ObstructionTest = (x: number, y: number, z: number, margin: number) => boolean;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

/** The same change of heading as `radians`, taken the short way round: within half a turn either way. */
function shortestTurn(radians: number): number {
  const turn = radians % (2 * Math.PI);
  if (turn > Math.PI) return turn - 2 * Math.PI;
  if (turn < -Math.PI) return turn + 2 * Math.PI;
  return turn;
}

/** Ease in and out with zero velocity and zero acceleration at both ends. */
function smootherStep(t: number): number {
  const x = clamp(t, 0, 1);
  return x * x * x * (x * (x * 6 - 15) + 10);
}

/** One coordinate of a quadratic Bezier curve from `from` to `to`. */
function bezier(from: number, control: number, to: number, t: number): number {
  const u = 1 - t;
  return u * u * from + 2 * u * t * control + t * t * to;
}

/**
 * The menu backdrop: rests on each scenic shot of the level in turn and glides from one
 * to the next along a curve that is planned once, around the level's geometry. A pure
 * function of time, so it needs no per-frame state.
 */
class ShotTour {
  /** Duration of the glide that leaves each shot (0 when there is nowhere to glide to). */
  private readonly glideSeconds: number[] = [];
  /** Control point of the curve that leaves each shot. */
  private readonly controls: Vector3[] = [];
  /** Each shot's line of sight: heading around Y (0 = +Z) and pitch above level, in radians... */
  private readonly headings: number[] = [];
  private readonly pitches: number[] = [];
  /** ...and how far along it the shot's look point lies (m). */
  private readonly lookDistances: number[] = [];
  private readonly cycleSeconds: number;

  constructor(
    private readonly shots: readonly CameraShot[],
    isObstructed: ObstructionTest,
  ) {
    if (shots.length === 0) throw new Error('UPDRAFT: the level blueprint defines no camera shots');
    for (const shot of shots) {
      const dx = shot.lookX - shot.x;
      const dy = shot.lookY - shot.y;
      const dz = shot.lookZ - shot.z;
      this.headings.push(Math.atan2(dx, dz));
      this.pitches.push(Math.atan2(dy, Math.hypot(dx, dz)));
      this.lookDistances.push(Math.hypot(dx, dy, dz));
    }
    let cycle = 0;
    for (let i = 0; i < shots.length; i++) {
      const from = shots[i];
      const control = new Vector3(from.x, from.y, from.z);
      let glide = 0;
      if (shots.length > 1) {
        const next = (i + 1) % shots.length;
        const to = shots[next];
        ShotTour.planGlide(from, to, isObstructed, control);
        // Half of chord plus control polygon: a close estimate of the curve's length.
        const length =
          (Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) +
            Math.hypot(control.x - from.x, control.y - from.y, control.z - from.z) +
            Math.hypot(to.x - control.x, to.y - control.y, to.z - control.z)) /
          2;
        const turn = Math.max(
          Math.abs(shortestTurn(this.headings[next] - this.headings[i])),
          Math.abs(this.pitches[next] - this.pitches[i]),
        );
        // Far-apart shots get a longer glide, and so do shots that face different ways: the
        // camera never has to rush, and it never has to whirl round.
        glide = clamp(Math.max(length / GLIDE_SPEED, turn / GLIDE_TURN_SPEED), GLIDE_MIN_SECONDS, GLIDE_MAX_SECONDS);
      }
      this.controls.push(control);
      this.glideSeconds.push(glide);
      cycle += SHOT_HOLD_SECONDS + glide;
    }
    this.cycleSeconds = cycle;
  }

  /** Writes the camera position and its look target `time` seconds into the tour. */
  sample(time: number, position: Vector3, target: Vector3): void {
    const shots = this.shots;
    let index = 0;
    let local = time % this.cycleSeconds;
    while (index < shots.length - 1 && local >= SHOT_HOLD_SECONDS + this.glideSeconds[index]) {
      local -= SHOT_HOLD_SECONDS + this.glideSeconds[index];
      index++;
    }

    const from = shots[index];
    position.set(from.x, from.y, from.z);
    target.set(from.lookX, from.lookY, from.lookZ);
    const glide = this.glideSeconds[index];
    if (glide <= 0 || local <= SHOT_HOLD_SECONDS) return;

    const next = (index + 1) % shots.length;
    const to = shots[next];
    const control = this.controls[index];
    const t = smootherStep((local - SHOT_HOLD_SECONDS) / glide);
    position.set(
      bezier(from.x, control.x, to.x, t),
      bezier(from.y, control.y, to.y, t),
      bezier(from.z, control.z, to.z, t),
    );
    // The view turns from one shot's line of sight to the next's by heading and pitch. Blending
    // the two look points instead swings it through whatever lies between them: the roofs below
    // the arc of the glide, and straight down when the two shots face opposite ways.
    const heading = this.headings[index] + shortestTurn(this.headings[next] - this.headings[index]) * t;
    const pitch = lerp(this.pitches[index], this.pitches[next], t);
    const distance = lerp(this.lookDistances[index], this.lookDistances[next], t);
    const flat = Math.cos(pitch) * distance;
    target.set(
      position.x + Math.sin(heading) * flat,
      position.y + Math.sin(pitch) * distance,
      position.z + Math.cos(heading) * flat,
    );
  }

  /**
   * Chooses the control point of the glide from one shot to the next: the gentlest curve
   * that stays clear of the level's geometry, or the least obstructed one when none does.
   */
  private static planGlide(from: CameraShot, to: CameraShot, isObstructed: ObstructionTest, control: Vector3): void {
    const dx = to.x - from.x;
    const dz = to.z - from.z;
    const length = Math.hypot(dx, to.y - from.y, dz);
    const flat = Math.hypot(dx, dz);
    // Horizontal direction across the line of travel.
    const sideX = flat > 1e-6 ? -dz / flat : 0;
    const sideZ = flat > 1e-6 ? dx / flat : 0;
    const reach = Math.min(length, GLIDE_DETOUR_REACH);
    const arc = Math.min(length * GLIDE_ARC_RATIO, GLIDE_ARC_MAX);
    // Close enough together that the clearance cubes of neighbouring samples overlap.
    const samples = Math.max(8, Math.ceil(length / GLIDE_CLEARANCE));

    let fewestBlocked = Infinity;
    for (const arcScale of GLIDE_ARC_SCALES) {
      for (const detour of GLIDE_DETOURS) {
        // The curve passes half as far from the straight line as its control point lies.
        const controlX = (from.x + to.x) / 2 + sideX * detour * reach;
        const controlY = (from.y + to.y) / 2 + 2 * arc * arcScale;
        const controlZ = (from.z + to.z) / 2 + sideZ * detour * reach;
        let blocked = 0;
        for (let i = 1; i < samples; i++) {
          const t = i / samples;
          const x = bezier(from.x, controlX, to.x, t);
          const y = bezier(from.y, controlY, to.y, t);
          const z = bezier(from.z, controlZ, to.z, t);
          // Where a shot rests is the level's choice: the clearance grows from nothing at both ends.
          const fromEnds = Math.min(
            Math.hypot(x - from.x, y - from.y, z - from.z),
            Math.hypot(x - to.x, y - to.y, z - to.z),
          );
          if (isObstructed(x, y, z, Math.min(GLIDE_CLEARANCE, fromEnds / 2))) blocked++;
        }
        if (blocked < fewestBlocked) {
          fewestBlocked = blocked;
          control.set(controlX, controlY, controlZ);
        }
        if (blocked === 0) return;
      }
    }
  }
}

/** A camera that is placed by code rather than by the player: menu backdrop, finish orbit, free camera. */
class ScriptedCamera {
  readonly camera: PerspectiveCamera;
  /** The point the camera looks at. */
  private readonly target = new Vector3();
  private readonly scratch = new Vector3();
  private readonly orbitCentre = new Vector3();
  private orbitStartAngle = 0;
  private orbitLift = 0;
  /** How far right of centre the look target is framed, as a share of the view's width. */
  private subjectShift = 0;

  constructor(aspect: number, far: number) {
    this.camera = new PerspectiveCamera(CINEMATIC_FOV, aspect, CINEMATIC_NEAR, far);
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Frames the look target off-centre by sliding the projection sideways. Unlike turning the
   * camera away from its subject, this keeps the perspective of the centred shot.
   */
  private setSubjectShift(shift: number): void {
    if (shift === this.subjectShift) return;
    this.subjectShift = shift;
    // In units of the full view: the visible window starts `shift` to the left of it.
    if (shift === 0) this.camera.clearViewOffset();
    else this.camera.setViewOffset(1, 1, -shift, 0, 1, 1);
  }

  /** Menu backdrop: follows the tour, with a gentle drift around wherever it currently is. */
  followTour(tour: ShotTour, time: number): void {
    const { position } = this.camera;
    const { target, scratch } = this;
    // The level composes its scenic shots for the whole frame.
    this.setSubjectShift(0);
    tour.sample(time, position, target);
    // The drift moves the camera across its line of sight while the subject stays put,
    // which reads as depth (parallax) rather than as camera movement. It runs on the same
    // clock through rests and glides, so there is never a seam between them.
    const side = scratch.set(target.z - position.z, 0, position.x - target.x);
    if (side.lengthSq() > 1e-6) position.addScaledVector(side.normalize(), Math.sin(time * 0.13) * DRIFT_SIDE);
    position.y += Math.sin(time * 0.09 + 1.3) * DRIFT_RISE;
    this.camera.lookAt(target);
  }

  /**
   * Sets up the finish orbit around `centre`, starting at `startAngle` (radians around Y,
   * 0 = +X). The finish is rarely the highest roof around, so the whole path is raised by
   * the smallest step that keeps it clear of the level's geometry.
   */
  planOrbit(centre: Vector3, startAngle: number, isObstructed: ObstructionTest): void {
    this.orbitCentre.copy(centre);
    this.orbitStartAngle = startAngle;
    this.orbitLift = 0;
    while (this.orbitLift < ORBIT_LIFT_MAX && this.isOrbitBlocked(isObstructed)) this.orbitLift += ORBIT_LIFT_STEP;
  }

  /** Finish screen: a slow, low orbit that eases outward and upward. */
  orbit(time: number): void {
    const centre = this.orbitCentre;
    this.setSubjectShift(ORBIT_SUBJECT_SHIFT);
    this.orbitPosition(time, this.camera.position);
    this.target.set(centre.x, centre.y + ORBIT_LOOK_HEIGHT, centre.z);
    this.camera.lookAt(this.target);
  }

  private isOrbitBlocked(isObstructed: ObstructionTest): boolean {
    const point = this.scratch;
    for (let time = 0; time < ORBIT_CHECK_SECONDS; time += ORBIT_CHECK_STEP_SECONDS) {
      this.orbitPosition(time, point);
      if (isObstructed(point.x, point.y, point.z, ORBIT_CLEARANCE)) return true;
    }
    return false;
  }

  private orbitPosition(time: number, out: Vector3): void {
    const centre = this.orbitCentre;
    const rise = 1 - Math.exp(-time / ORBIT_RISE_SECONDS);
    const angle = this.orbitStartAngle + time * ORBIT_ANGULAR_SPEED;
    const radius = lerp(ORBIT_RADIUS_START, ORBIT_RADIUS_END, rise);
    out.set(
      centre.x + Math.cos(angle) * radius,
      centre.y + this.orbitLift + lerp(ORBIT_HEIGHT_START, ORBIT_HEIGHT_END, rise),
      centre.z + Math.sin(angle) * radius,
    );
  }

  /** Places the camera exactly on a shot. */
  frame(shot: CameraShot, fov: number): void {
    this.camera.fov = fov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(shot.x, shot.y, shot.z);
    this.target.set(shot.lookX, shot.lookY, shot.lookZ);
    this.camera.lookAt(this.target);
  }

  /** Where the sun's shadows should be sharpest for this view: at its subject, or part of the way there. */
  getShadowFocus(out: Vector3): Vector3 {
    out.subVectors(this.target, this.camera.position);
    const distance = out.length();
    if (distance > SHADOW_FOCUS_MAX_DISTANCE) out.multiplyScalar(SHADOW_FOCUS_MAX_DISTANCE / distance);
    return out.add(this.camera.position);
  }
}

export class Game {
  readonly settings = new Settings();
  readonly state = new GameStateMachine();
  readonly scene = new Scene();
  readonly renderer: WebGLRenderer;
  readonly input: Input;
  readonly blueprint: LevelBlueprint;
  readonly world: CollisionWorld;
  readonly player: PlayerController;
  readonly checkpoints: CheckpointTracker;
  readonly stats: RunStats;
  readonly fpCamera: FirstPersonCamera;
  readonly body: PlayerBody;
  readonly hud: HUD;
  readonly menu: Menu;
  readonly audio: AudioManager;
  readonly materials: MaterialLibrary;
  readonly sky: Sky;
  readonly lighting: Lighting;
  readonly markers: RouteMarkers;

  private readonly levelMeshes: Group;
  private readonly city: Group;
  private readonly cinematic: ScriptedCamera;
  private readonly menuTour: ShotTour;
  private freeCamera: ScriptedCamera | null = null;
  private activeCamera: PerspectiveCamera;
  /** The arms are only drawn, and the body only shown, in the player's own view. */
  private firstPersonView = false;
  private readonly shadowFocus = new Vector3();
  private readonly finishCentre = new Vector3();

  // --- flow ---
  /** A menu action asked to play and the pointer-lock request has not been answered yet. */
  private awaitingLock = false;
  /** The browser refused the latest lock request: a click on the view tries again. */
  private lockRefused = false;
  /**
   * Starting or resuming asks for the pointer lock and for fullscreen in one click, and some
   * browsers let the second undo the first: Firefox releases the lock the moment the page
   * becomes fullscreen, others may refuse a request that arrives in the middle of the switch
   * or blur the window for a moment. Whatever the switch did, the game asks for the lock
   * once more when the browser has reported it (inside fullscreen that needs no new click),
   * so the one click is enough. 'armed' from the fullscreen request on, 'pending' while
   * that second request waits for the switch to be reported.
   */
  private fullscreenResume: 'off' | 'armed' | 'pending' = 'off';
  /** The run was started through the debug API and may be simulated without the pointer lock. */
  private debugRun = false;
  /** A debug run is being positioned / stepped by hand: real time no longer advances it. */
  private manualStepping = false;
  /**
   * The debug API took part in the current run: it started it, placed or turned the player,
   * stepped the clock or supplied the input. Such a run is played and shown like any other,
   * but its time and splits are never stored as records.
   */
  private runAssisted = false;
  /** True from a run reset until play actually begins (times the start cue). */
  private runIsFresh = false;
  /** Inside `simulate()`: seconds of game time pass in an instant, so sounds stay silent. */
  private simulating = false;
  private contextLost = false;
  private readonly hints: HintTracker;
  private bestSplits: Map<string, number>;

  // --- frame loop ---
  private frameRequest = 0;
  private lastFrameTime = 0;
  private accumulator = 0;
  /** 0..1 position of the rendered frame between the previous and the latest tick. */
  private renderAlpha = 1;
  /** Seconds of rendered time since start-up (drives the marker animation). */
  private elapsed = 0;
  /** Seconds since the current game state was entered (drives the scripted cameras). */
  private stateTime = 0;
  private framesRendered = 0;
  private fpsValue = 0;
  private fpsFrames = 0;
  private fpsSeconds = 0;

  // --- viewport ---
  private viewWidth = 0;
  private viewHeight = 0;
  private pixelRatio = 0;
  private resizePending = false;
  private readonly resizeObserver: ResizeObserver;

  private disposed = false;
  private readonly domListeners = new AbortController();
  private readonly subscriptions: (() => void)[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly uiRoot: HTMLElement,
  ) {
    const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputColorSpace = SRGBColorSpace;
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = SHADOW_MAP_TYPE;
    // A frame is two passes into the same buffers (the world, then the first-person arms),
    // so clearing and the draw statistics are handled per frame in render().
    renderer.autoClear = false;
    renderer.info.autoReset = false;
    this.renderer = renderer;
    this.fitRendererToCanvas();
    const aspect = this.viewWidth / this.viewHeight;

    // Created before the menu on purpose: its key listener then runs first, so a key that
    // activates a menu button is seen as a menu key and Space on "Start" does not also jump.
    this.input = new Input(canvas, this.settings);

    this.materials = createMaterialLibrary({ anisotropy: renderer.capabilities.getMaxAnisotropy() });
    this.sky = new Sky();
    this.scene.add(this.sky.object);
    this.lighting = new Lighting(this.scene, this.sky.sunDirection);
    applyAtmosphere(this.scene);

    this.blueprint = buildLevel();
    this.levelMeshes = buildMergedMeshes(this.blueprint.parts, this.materials, { name: 'level' });
    this.city = buildCity(this.blueprint, this.materials);
    this.markers = new RouteMarkers(this.blueprint, this.materials);
    this.scene.add(this.levelMeshes, this.city, this.markers.group);

    this.world = CollisionWorld.fromBlueprint(this.blueprint);
    this.player = new PlayerController(this.world);
    this.fpCamera = new FirstPersonCamera(aspect, this.world);
    this.body = new PlayerBody(aspect, this.world);
    this.scene.add(this.body.worldGroup);
    this.cinematic = new ScriptedCamera(aspect, this.fpCamera.camera.far);
    this.menuTour = new ShotTour(this.blueprint.cameraShots, this.isObstructed);
    this.activeCamera = this.cinematic.camera;

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => {
        this.debugRun = false;
        this.resetRun();
        this.requestPlay();
      },
      onResume: () => this.requestPlay(),
      onRestartRun: () => {
        this.resetRun();
        this.requestPlay();
      },
      onRestartCheckpoint: () => {
        this.respawn();
        this.requestPlay();
      },
      onQuitToMenu: () => this.quitToMenu(),
      onUiSound: (kind) => {
        // A click is a user gesture, which is what browsers require before audio may start.
        if (kind === 'click') this.audio.unlock();
        this.audio.play(kind === 'click' ? 'uiClick' : 'uiHover');
      },
    });
    this.audio = new AudioManager(this.settings);
    this.checkpoints = new CheckpointTracker(this.blueprint.checkpoints, this.blueprint.spawn);
    this.hints = new HintTracker(this.blueprint.hints);
    this.materials.setEnvironment(this.sky.createEnvironment(renderer));

    this.stats = new RunStats(this.player.config.fixedDt);
    // Splits without a best time on record belong to a run that no longer counts.
    this.bestSplits = this.settings.getBestTime() === null ? new Map() : loadBestSplits();
    const finish = this.blueprint.finish;
    this.finishCentre.set((finish.minX + finish.maxX) / 2, finish.minY, (finish.minZ + finish.maxZ) / 2);

    this.subscriptions.push(
      this.player.onEvent(this.onPlayerEvent),
      this.state.onChange(this.onStateChange),
      this.settings.onChange(this.applySettings),
      this.input.onLockChange(this.onLockChange),
      this.input.onLockError(this.onLockError),
      this.input.onFullscreenChange(this.onFullscreenChange),
      this.input.onCommand(this.onCommand),
    );
    const listenerOptions: AddEventListenerOptions = { signal: this.domListeners.signal };
    window.addEventListener('blur', this.onWindowBlur, listenerOptions);
    window.addEventListener('resize', this.requestResize, listenerOptions);
    window.addEventListener('mousedown', this.onMouseDown, { ...listenerOptions, capture: true });
    document.addEventListener('visibilitychange', this.onVisibilityChange, listenerOptions);
    canvas.addEventListener('click', this.onCanvasClick, listenerOptions);
    canvas.addEventListener('webglcontextlost', this.onContextLost, listenerOptions);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored, listenerOptions);
    this.resizeObserver = new ResizeObserver(this.requestResize);
    this.resizeObserver.observe(canvas);

    this.applySettings(this.settings.values);
    this.resetRun();
    this.body.setVisible(false);
    this.onStateChange(this.state.current, this.state.current);
  }

  // ---------------------------------------------------------------- public surface

  /**
   * Pays the one-off costs of drawing now, behind the menu. Left to the renderer, each
   * shader program is compiled on the frame its object is first drawn (the arms on the
   * first sprint, the legs on the first look down), which shows as a hitch in the middle of
   * a run; the browser does the same with the layers of the HUD. Sound has its share too:
   * the noise all of it is made from is generated here, not in the click on Start.
   */
  prewarm(): void {
    this.renderer.compile(this.scene, this.fpCamera.camera);
    this.renderer.compile(this.body.viewScene, this.body.viewCamera);
    this.hud.prewarm();
    this.audio.prepare();
    this.rehearseFirstPersonFrame();
  }

  /**
   * One simulation tick from the spawn and one update of the first-person view, drawn
   * nowhere, after which the run is put back to its start. The browser compiles a function
   * when it is first called, and the first calls of all the movement and view code would
   * otherwise fall into the first frame of the first run: half of that frame's time, and on
   * a slow machine enough to make it miss its turn.
   */
  private rehearseFirstPersonFrame(): void {
    if (!this.state.is('menu')) return;
    this.tick(createNeutralInput());
    const { yaw, pitch } = this.input;
    this.fpCamera.update(0, this.player.state, yaw, pitch, 1);
    this.body.update(0, this.player.state, this.fpCamera.camera, yaw, pitch, 1);
    this.resetRun();
  }

  /** Starts the render loop. */
  start(): void {
    if (this.frameRequest !== 0 || this.disposed) return;
    this.lastFrameTime = performance.now();
    this.frameRequest = requestAnimationFrame(this.onFrame);
  }

  /** True once the first frame has been drawn. */
  get hasRendered(): boolean {
    return this.framesRendered > 0;
  }

  /** Frames per second, averaged over the last half second. */
  get fps(): number {
    return this.fpsValue;
  }

  /** Draw calls of the latest frame (shadow pass, world and first-person arms together). */
  get drawCalls(): number {
    return this.renderer.info.render.calls;
  }

  /** Triangles drawn in the latest frame. */
  get triangles(): number {
    return this.renderer.info.render.triangles;
  }

  /** The tutorial hint zone the player is standing in, if any. */
  get hint(): HintZone | null {
    return this.hints.zone;
  }

  /**
   * Debug API: begins a run like the Start button does, but without capturing the mouse.
   * Such a run advances in real time until `teleport()` or `simulate()` take manual control.
   */
  startWithoutLock(): void {
    this.debugRun = true;
    this.resetRun();
    this.enterPlaying();
  }

  /** Debug API: places the player (feet position) with velocity and movement state cleared. */
  teleport(x: number, y: number, z: number, yaw = 0, pitch = 0): void {
    this.takeManualControl();
    this.placePlayer({ x, y, z, yaw });
    this.input.setLook(yaw, pitch);
  }

  /** Debug API: sets the look direction in radians. */
  setLook(yaw: number, pitch: number): void {
    this.runAssisted = true;
    this.input.setLook(yaw, pitch);
  }

  /**
   * Debug API: synchronously advances the run by `seconds` of game time with the given
   * controls held, through the very same per-tick method as the real-time loop. The press
   * edges (jump, slide, interact) fire on the first tick. Only a run that is being played
   * advances, and the call returns early when the run finishes.
   */
  simulate(seconds: number, held: HeldInput = {}): void {
    if (!this.state.is('playing')) return;
    this.takeManualControl();
    if (held.yaw !== undefined || held.pitch !== undefined) {
      this.input.setLook(held.yaw ?? this.input.yaw, held.pitch ?? this.input.pitch);
    }
    const frame = createNeutralInput();
    frame.moveX = held.moveX ?? 0;
    frame.moveZ = held.moveZ ?? 0;
    frame.sprint = held.sprint === true;
    frame.jumpHeld = held.jump === true;
    frame.slideHeld = held.slide === true;

    const fixedDt = this.player.config.fixedDt;
    const ticks = Math.max(0, Math.round(seconds / fixedDt));
    this.simulating = true;
    try {
      for (let i = 0; i < ticks && this.state.is('playing'); i++) {
        const firstTick = i === 0;
        frame.jumpPressed = firstTick && frame.jumpHeld;
        frame.slidePressed = firstTick && frame.slideHeld;
        frame.interactPressed = firstTick && held.interact === true;
        // Like a mouse that is not being moved: the look only changes when the game itself
        // turns the player around (a respawn).
        frame.yaw = this.input.yaw;
        frame.pitch = this.input.pitch;
        this.tick(frame);
        // The view advances with the simulation. Its springs receive every jump and landing
        // of these ticks, and without the matching time they would all fire at once in the
        // next rendered frame.
        this.fpCamera.update(fixedDt, this.player.state, this.input.yaw, this.input.pitch, 1);
        this.body.update(fixedDt, this.player.state, this.fpCamera.camera, this.input.yaw, this.input.pitch, 1);
      }
    } finally {
      this.simulating = false;
    }
  }

  /**
   * Replaces keyboard and mouse with `source` in the real-time loop (null restores them).
   * While a source is set the simulation may run without the captured mouse. Either way
   * the run is handed back to real time if it was being stepped by hand.
   */
  setInputSource(source: InputSource | null): void {
    this.input.setSource(source);
    if (source) this.runAssisted = true;
    this.manualStepping = false;
    if (this.state.is('playing') && this.lockRequired && !this.input.isLocked) this.pause();
  }

  /** Draws a frame right now, without advancing the simulation (screenshots after `simulate` / `teleport`). */
  renderOnce(): void {
    this.syncViewport();
    this.updateFrame(NOMINAL_FRAME_SECONDS);
    this.render();
  }

  /**
   * Replaces the view with a fixed camera for beauty shots, and takes the interface off the
   * screen so that nothing covers the picture. Null restores the normal view.
   */
  setFreeCamera(shot: FreeCameraShot | null): void {
    this.uiRoot.style.display = shot ? 'none' : '';
    if (!shot) {
      this.freeCamera = null;
      return;
    }
    this.freeCamera ??= new ScriptedCamera(this.viewWidth / this.viewHeight, this.fpCamera.camera.far);
    this.freeCamera.frame(shot, shot.fov ?? FREE_CAMERA_FOV);
  }

  /** Stops the loop and releases every resource and listener. The instance cannot be used afterwards. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    cancelAnimationFrame(this.frameRequest);
    this.resizeObserver.disconnect();
    this.domListeners.abort();
    for (const unsubscribe of this.subscriptions) unsubscribe();
    this.subscriptions.length = 0;

    this.input.dispose();
    this.menu.dispose();
    this.hud.dispose();
    this.audio.dispose();
    this.uiRoot.style.display = '';

    this.scene.remove(this.levelMeshes, this.city, this.markers.group, this.body.worldGroup);
    this.markers.dispose();
    this.body.dispose();
    this.lighting.dispose();
    disposeGroup(this.levelMeshes);
    disposeCity(this.city);
    this.materials.setEnvironment(null);
    this.sky.dispose();
    this.materials.dispose();
    this.renderer.dispose();
  }

  // ---------------------------------------------------------------- frame loop

  private readonly onFrame = (now: number): void => {
    this.frameRequest = requestAnimationFrame(this.onFrame);
    const elapsed = Math.max(0, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;
    const dt = clamp(elapsed, MIN_FRAME_SECONDS, MAX_FRAME_SECONDS);

    this.syncViewport();
    // Safety net behind the pointer-lock events: a run never plays on without the mouse.
    if (this.state.is('playing') && this.lockRequired && !this.input.isLocked) this.pause();
    if (this.state.is('playing') && !this.manualStepping) {
      // After a stall, or while the tab cannot be seen, the lost time is dropped: the run
      // carries on from where the player last saw it.
      if (elapsed > STALL_SECONDS || document.hidden) this.accumulator = 0;
      else this.advanceSimulation(dt);
    }
    this.updateFrame(dt);
    this.render();
    this.measureFps(elapsed);
  };

  private advanceSimulation(dt: number): void {
    const fixedDt = this.player.config.fixedDt;
    this.accumulator += dt;
    let ticks = 0;
    while (this.accumulator >= fixedDt && ticks < MAX_TICKS_PER_FRAME && this.state.is('playing')) {
      this.accumulator -= fixedDt;
      this.tick(this.input.sample(this.player.state));
      ticks++;
    }
    // A tick that ended the run (finish) already reset the interpolation for the new state.
    if (!this.state.is('playing')) return;
    // Still behind after a full budget of ticks: drop the backlog rather than chase it.
    if (this.accumulator >= fixedDt) this.accumulator %= fixedDt;
    this.renderAlpha = this.accumulator / fixedDt;
  }

  /**
   * One fixed simulation tick and every rule that is evaluated per tick: run timer,
   * checkpoints, finish line, kill plane and tutorial hints. The real-time loop and the
   * debug `simulate()` both go through here, and nothing else advances the run.
   */
  private tick(frame: InputFrame): void {
    // The view times its reactions to jumps and landings by the tick they happened in.
    this.fpCamera.beginTick(this.player.state);
    this.player.step(frame);
    // The clock waits for a deliberate input. A jump key that is merely still held from
    // the menu (Space on "Start Game") is not one, hence the press edge.
    this.stats.tick(frame.moveX !== 0 || frame.moveZ !== 0 || frame.jumpPressed);

    let feet = this.player.state.position;
    const checkpoint = this.checkpoints.update(feet.x, feet.y, feet.z);
    if (checkpoint) this.reachCheckpoint(checkpoint);

    if (pointInBox(feet.x, feet.y, feet.z, this.blueprint.finish)) {
      this.finishRun();
      return;
    }
    if (feet.y < this.blueprint.killY) {
      this.respawn();
      feet = this.player.state.position;
    }
    this.hints.update(this.player.config.fixedDt, feet.x, feet.y, feet.z);
  }

  /** Keeps the scripted cameras out of the level's geometry (see `ObstructionTest`). */
  private readonly isObstructed: ObstructionTest = (x, y, z, margin) =>
    this.world.overlapsBounds(x - margin, y - margin, z - margin, x + margin, y + margin, z + margin);

  /** Per-frame work that is not simulation: cameras, lighting, sky, markers, HUD and continuous audio. */
  private updateFrame(dt: number): void {
    this.elapsed += dt;
    this.stateTime += dt;
    const state = this.state.current;
    const playerState = this.player.state;

    let camera: PerspectiveCamera;
    let firstPerson = false;
    if (this.freeCamera) {
      camera = this.freeCamera.camera;
      this.freeCamera.getShadowFocus(this.shadowFocus);
    } else if (state === 'menu' || state === 'finished') {
      if (state === 'menu') this.cinematic.followTour(this.menuTour, this.stateTime);
      else this.cinematic.orbit(this.stateTime);
      camera = this.cinematic.camera;
      this.cinematic.getShadowFocus(this.shadowFocus);
    } else {
      // Playing or paused. The look angles come straight from the input, so the view
      // follows the mouse on the very frame it moved.
      firstPerson = true;
      const yaw = this.input.yaw;
      const pitch = this.input.pitch;
      // The view's own motion (springs, arm swing) only moves on while the simulation does:
      // a paused run is a still image, and a run stepped by hand looks the same on every frame.
      const viewDt = state === 'playing' && !this.manualStepping ? dt : 0;
      this.fpCamera.update(viewDt, playerState, yaw, pitch, this.renderAlpha);
      this.body.update(viewDt, playerState, this.fpCamera.camera, yaw, pitch, this.renderAlpha);
      camera = this.fpCamera.camera;
      // forward = (-sin yaw, 0, -cos yaw)
      this.shadowFocus.set(
        camera.position.x - Math.sin(yaw) * SHADOW_LOOK_AHEAD,
        camera.position.y,
        camera.position.z - Math.cos(yaw) * SHADOW_LOOK_AHEAD,
      );
    }
    if (firstPerson !== this.firstPersonView) {
      this.firstPersonView = firstPerson;
      this.body.setVisible(firstPerson);
    }
    this.activeCamera = camera;

    this.lighting.update(this.shadowFocus);
    this.sky.update(dt, camera);
    this.markers.update(dt, this.elapsed, camera.position);

    const playing = state === 'playing';
    if (playing) this.updateHud();
    // The wind and the slide scrape follow a player that is moving in real time. A run that
    // is suspended, or stepped by hand, would hold them on a frozen speed.
    this.audio.update(dt, playing && !this.manualStepping ? playerState : null);
  }

  private updateHud(): void {
    const playerState = this.player.state;
    this.hud.setTimer(this.stats.time, this.stats.timerRunning);
    this.hud.setMomentum(playerState.speed, playerState.flow);
    this.hud.setContextAction(playerState.context);
    this.hud.setHint(this.hints.shown);
  }

  private render(): void {
    if (this.contextLost) return;
    const renderer = this.renderer;
    renderer.info.reset();
    renderer.clear();
    renderer.render(this.scene, this.activeCamera);
    if (this.firstPersonView) {
      // The arms get a fresh depth buffer, so they are drawn over the world and can never
      // poke into a wall the player is hugging.
      renderer.clearDepth();
      renderer.render(this.body.viewScene, this.body.viewCamera);
    }
    this.framesRendered++;
  }

  private measureFps(frameSeconds: number): void {
    this.fpsFrames++;
    this.fpsSeconds += frameSeconds;
    if (this.fpsSeconds < FPS_WINDOW_SECONDS) return;
    this.fpsValue = this.fpsFrames / this.fpsSeconds;
    this.fpsFrames = 0;
    this.fpsSeconds = 0;
  }

  // ---------------------------------------------------------------- viewport

  /**
   * The new size is applied at the start of the next frame: resizing the drawing buffer
   * clears it, and doing that between two frames would show as a flicker.
   */
  private readonly requestResize = (): void => {
    this.resizePending = true;
  };

  /** Device pixels per CSS pixel the drawing buffer is given: the display's, up to a limit. */
  private displayPixelRatio(): number {
    return Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  }

  /**
   * Start of a frame: applies a requested resize. A new device pixel ratio can come without
   * one (the window dragged to a display with another scale, or the display's scale changed
   * under it, leaves the window and the canvas at the same CSS size, so neither the resize
   * event nor the observer fires). One comparison a frame catches that case.
   */
  private syncViewport(): void {
    if (this.resizePending || this.displayPixelRatio() !== this.pixelRatio) this.applyResize();
  }

  /** Matches the drawing buffer to the canvas' CSS size. Returns false when nothing changed. */
  private fitRendererToCanvas(): boolean {
    const width = Math.max(1, this.canvas.clientWidth || window.innerWidth);
    const height = Math.max(1, this.canvas.clientHeight || window.innerHeight);
    const pixelRatio = this.displayPixelRatio();
    if (width === this.viewWidth && height === this.viewHeight && pixelRatio === this.pixelRatio) return false;
    this.viewWidth = width;
    this.viewHeight = height;
    this.pixelRatio = pixelRatio;
    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(width, height, false);
    return true;
  }

  private applyResize(): void {
    this.resizePending = false;
    if (!this.fitRendererToCanvas()) return;
    const aspect = this.viewWidth / this.viewHeight;
    this.fpCamera.setAspect(aspect);
    this.body.setAspect(aspect);
    this.cinematic.setAspect(aspect);
    this.freeCamera?.setAspect(aspect);
  }

  // ---------------------------------------------------------------- run rules

  /** Puts everything back to the start of the level and arms the timer. */
  private resetRun(): void {
    this.checkpoints.reset();
    this.stats.reset();
    this.placePlayer(this.blueprint.spawn);
    this.manualStepping = false;
    // A run begun by the debug API, or fed by an input source, is assisted from its first tick.
    this.runAssisted = this.debugRun || this.input.hasSource;
    this.runIsFresh = true;
    this.hints.reset();
    this.hud.setProgress(0, this.checkpoints.count);
    this.markers.setProgress(-1);
  }

  /** Moves the player to a spawn point, facing its direction, with a settled view. */
  private placePlayer(spawn: SpawnPoint): void {
    this.player.respawn(spawn);
    this.input.setLook(spawn.yaw, 0);
    this.fpCamera.reset();
    this.body.reset();
    this.hints.handleRelocation();
  }

  /** Back to the latest checkpoint (after a fall, or on request). The run timer keeps going. */
  private respawn(): void {
    this.placePlayer(this.checkpoints.respawnPoint);
    this.stats.addRespawn();
    this.hud.flash('respawn');
    this.playCue('respawn');
  }

  private reachCheckpoint(checkpoint: CheckpointSpec): void {
    const split = this.stats.addSplit(checkpoint.id, checkpoint.label);
    const bestSplit = this.bestSplits.get(checkpoint.id);
    this.hud.showCheckpoint(
      checkpoint.label,
      formatTime(split.time),
      bestSplit === undefined ? undefined : formatSplitDelta(split.time, bestSplit),
    );
    this.hud.setProgress(this.checkpoints.index + 1, this.checkpoints.count);
    this.markers.setProgress(this.checkpoints.index);
    this.playCue('checkpoint');
  }

  private finishRun(): void {
    if (!this.state.transition('finished')) return;
    const { stats, settings } = this;
    stats.stop();
    const time = stats.time;
    const previousBest = settings.getBestTime();
    const recorded = !this.runAssisted;
    const isNewBest = recorded && settings.submitTime(time);
    if (isNewBest) {
      this.bestSplits = new Map(stats.splits.map((split) => [split.checkpointId, split.time]));
      saveBestSplits(this.bestSplits);
    }

    // The orbit starts on the side the player arrived from, so the cut to it looks back at the finish.
    const feet = this.player.state.position;
    const arrivalAngle = Math.atan2(feet.z - this.finishCentre.z, feet.x - this.finishCentre.x);
    this.cinematic.planOrbit(this.finishCentre, arrivalAngle, this.isObstructed);

    this.input.exitLock();
    // The wash starts first, so the finish screen appears out of it rather than ahead of it.
    this.hud.flash('finish');
    this.menu.showFinish({
      time,
      best: isNewBest ? time : previousBest,
      previousBest,
      isNewBest,
      recorded,
      splits: stats.splits.map((split) => ({ label: split.label, time: split.time })),
      respawns: stats.respawns,
    });
    this.playCue('finish');
  }

  // ---------------------------------------------------------------- flow

  /** The mouse must be captured to play, unless a test drives the run. */
  private get lockRequired(): boolean {
    return !this.debugRun && !this.input.hasSource;
  }

  /**
   * A menu action wants to play. With the mouse already captured (or not needed) that
   * happens at once; otherwise the lock is requested here, inside the user gesture, and
   * play begins when the browser grants it (see onLockChange / onLockError).
   */
  private requestPlay(): void {
    if (this.state.is('playing') || this.contextLost) return;
    this.audio.unlock();
    if (!this.lockRequired || this.input.isLocked) {
      this.enterPlaying();
      return;
    }
    this.awaitingLock = true;
    // The lock comes first: asking for fullscreen uses up the click, asking for the lock does not.
    this.input.requestLock();
    this.fullscreenResume = this.input.enterFullscreen() ? 'armed' : 'off';
  }

  private enterPlaying(): void {
    this.awaitingLock = false;
    this.lockRefused = false;
    this.menu.setNotice(null);
    this.state.transition('playing');
    if (this.runIsFresh) {
      this.runIsFresh = false;
      this.playCue('start');
    }
  }

  /** Suspends a run that is being played. Does nothing in any other state. */
  private pause(): void {
    if (!this.state.is('playing')) return;
    this.state.transition('paused');
    this.menu.setNotice(null);
    this.input.exitLock();
  }

  /**
   * The browser interrupted the run: it took the pointer lock away (the player pressed Esc)
   * or the window lost focus. See `fullscreenResume` for the one case that is undone.
   */
  private interrupt(): void {
    if (!this.state.is('playing')) return;
    this.pause();
    this.recaptureAfterFullscreenSwitch();
  }

  /**
   * The lock was just lost or refused. If that happened inside the switch to fullscreen that
   * this very start or resume asked for, it is asked for again when the switch is complete
   * (see `fullscreenResume`).
   */
  private recaptureAfterFullscreenSwitch(): void {
    if (this.fullscreenResume !== 'armed' || !this.input.isSwitchingToFullscreen) return;
    // Until the browser has reported the switch, a new request could be dropped like the
    // last one: onFullscreenChange picks this up.
    if (this.input.isAwaitingFullscreen) this.fullscreenResume = 'pending';
    else this.resumeAfterFullscreenSwitch();
  }

  private resumeAfterFullscreenSwitch(): void {
    this.fullscreenResume = 'off';
    // Inside fullscreen browsers grant the pointer lock without a new click. If this one
    // does not, the usual notice asks for it. Outside fullscreen (the player left it again
    // at once) nothing may be asked for without a click, so the run simply stays paused.
    if (this.input.isFullscreen) this.retryPlay();
  }

  /**
   * What a click on the open part of the view does: resumes a paused run, or repeats a start
   * that the browser refused. Not behind the controls screen, which is only left through its
   * own Back button.
   */
  private retryPlay(): void {
    if (this.menu.screen === 'controls') return;
    if (this.state.is('paused') || this.lockRefused) this.requestPlay();
  }

  private quitToMenu(): void {
    this.awaitingLock = false;
    this.lockRefused = false;
    this.fullscreenResume = 'off';
    this.debugRun = false;
    this.manualStepping = false;
    // The abandoned run is over: its clock must not read as running behind the menu.
    this.stats.stop();
    this.menu.setNotice(null);
    this.input.exitLock();
    this.state.transition('menu');
  }

  /**
   * See `manualStepping`: a test that positions or steps the player by hand needs the
   * result to stay exactly as it left it between its calls.
   */
  private takeManualControl(): void {
    this.runAssisted = true;
    if (this.debugRun) this.manualStepping = true;
    this.accumulator = 0;
    this.renderAlpha = 1;
  }

  private playCue(cue: AudioCue): void {
    if (!this.simulating) this.audio.play(cue);
  }

  // ---------------------------------------------------------------- event handlers

  /** Everything that follows from being in a state, in one place. */
  private readonly onStateChange = (next: GameStateName, previous: GameStateName): void => {
    const playing = next === 'playing';
    this.stateTime = 0;
    // A pause freezes the picture exactly where it was last drawn and a resume carries on from
    // there: resetting the interpolation would hop the view up to one tick forward. The carried
    // remainder is always less than one tick. Every other change of state starts clean.
    const pauseOrResume = (next === 'paused' && previous === 'playing') || (playing && previous === 'paused');
    if (!pauseOrResume) {
      this.accumulator = 0;
      this.renderAlpha = 1;
    }
    // The HUD fades back in showing this run, not whatever the last frame of play left on it.
    if (playing) this.updateHud();
    this.hud.setVisible(playing);
    this.audio.setPaused(!playing);
    this.input.setGameplayActive(playing);
    this.input.setRunInProgress(playing || next === 'paused');
    // The finish screen is shown by finishRun(), together with its summary.
    if (next === 'menu') this.menu.show('main');
    else if (next === 'paused') this.menu.show('pause');
    else if (playing) this.menu.show('none');
  };

  private readonly onPlayerEvent = (event: PlayerEvent): void => {
    this.hints.handlePlayerEvent(event);
    this.fpCamera.handlePlayerEvent(event);
    this.body.handlePlayerEvent(event);
    if (!this.simulating) this.audio.handlePlayerEvent(event);
  };

  private readonly applySettings = (values: Readonly<SettingsData>): void => {
    this.fpCamera.setReduceMotion(values.reduceMotion);
    this.body.setReduceMotion(values.reduceMotion);
  };

  private readonly onLockChange = (locked: boolean): void => {
    if (locked) {
      if (this.awaitingLock) this.enterPlaying();
      // A grant that nobody is waiting for any more must not leave the mouse captured in a menu.
      else if (!this.state.is('playing')) this.input.exitLock();
    } else {
      this.interrupt();
    }
  };

  private readonly onFullscreenChange = (active: boolean): void => {
    if (active && this.fullscreenResume === 'pending') this.resumeAfterFullscreenSwitch();
    else if (!active) this.fullscreenResume = 'off';
  };

  private readonly onLockError = (): void => {
    if (!this.awaitingLock) return;
    this.awaitingLock = false;
    this.lockRefused = true;
    // Browsers refuse to re-lock for about a second after Esc. No retry on a timer: the
    // notice asks for another click, which is also the gesture a new request needs.
    // The finish screen has no status line, so a restart from there waits behind the pause menu.
    if (this.state.is('finished')) this.state.transition('paused');
    this.menu.setNotice(LOCK_NOTICE);
    // The one exception needs no gesture: a refusal caused by the switch to fullscreen.
    this.recaptureAfterFullscreenSwitch();
  };

  private readonly onCanvasClick = (): void => {
    // Whatever part of the view the menu leaves open works as one large "resume" button.
    this.retryPlay();
  };

  /**
   * Sound starts on the press of the mouse button, not on the click that completes it.
   * Opening the audio device is the browser's own work and holds the page up for 5 to 35 ms
   * the first time. On the press, that pause falls behind the menu; in the click on Start it
   * would be the first frame of the run.
   */
  private readonly onMouseDown = (event: MouseEvent): void => {
    if (event.button === 0) this.audio.unlock();
  };

  private readonly onCommand = (command: InputCommand): void => {
    const state = this.state.current;
    if (command === 'respawn') {
      if (state === 'playing') this.respawn();
    } else if (state === 'playing') {
      this.pause();
    } else if (command === 'togglePause' && state === 'paused' && this.menu.screen === 'pause') {
      // Only from the pause menu itself: on the controls screen the keys belong to the menu
      // (Escape goes back there), and a run must not resume behind a screen that is being read.
      this.requestPlay();
    }
  };

  private readonly onWindowBlur = (): void => {
    // A run driven by a test has no keyboard focus to lose and nobody to click "Resume".
    if (this.lockRequired) this.interrupt();
  };

  private readonly onVisibilityChange = (): void => {
    if (document.hidden) this.pause();
  };

  private readonly onContextLost = (event: Event): void => {
    // Without preventDefault the browser would never restore the context.
    event.preventDefault();
    this.contextLost = true;
    this.pause();
    this.menu.setNotice(CONTEXT_LOST_NOTICE);
  };

  private readonly onContextRestored = (): void => {
    // Every GPU resource is gone, including the rendered sky reflection map. Reloading
    // rebuilds all of it reliably; the leave-page guard is lifted first so it does not ask.
    this.input.setRunInProgress(false);
    window.location.reload();
  };
}
