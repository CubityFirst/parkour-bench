import {
  NeutralToneMapping,
  PCFShadowMap,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { AudioManager } from '../audio/AudioManager';
import { RouteBot } from '../dev/RouteBot';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { emptyInput } from '../player/PlayerState';
import type { InputFrame, PlayerEvent } from '../player/PlayerState';
import { FIXED_DT } from '../player/PlayerTuning';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { generateCity } from '../world/CityGenerator';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel } from '../world/Level';
import { buildLevelMeshes } from '../world/LevelMesher';
import type { LevelMeshes } from '../world/LevelMesher';
import type { CheckpointDef, HintDef, LevelDefinition, Region } from '../world/LevelTypes';
import { createMaterials } from '../world/Materials';
import type { MaterialSet } from '../world/Materials';
import { Environment } from '../world/Sky';
import { FixedStepper } from './FixedStep';
import {
  BASE_LOOK_SPEED,
  RunTimer,
  formatTime,
  loadBest,
  loadSettings,
  saveBest,
  saveSettings,
} from './GameState';
import type { GamePhase, RunRecord, Settings } from './GameState';
import { Input } from './Input';

function inside(r: Region, x: number, y: number, z: number): boolean {
  return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1 && z >= r.z0 && z <= r.z1;
}

/** Most pixels the game will render per frame. Larger windows scale down slightly. */
const MAX_PIXELS = 4_400_000;

/**
 * Owns the frame loop and wires the systems together: input -> fixed-step
 * player physics -> camera, body, audio and HUD -> render. It also runs the
 * run itself: checkpoints, respawns, the clock and the finish.
 */
export class Game {
  phase: GamePhase = 'menu';

  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly environment: Environment;
  private readonly materials: MaterialSet;
  private readonly level: LevelDefinition;
  private readonly levelMeshes: LevelMeshes;
  private readonly player: PlayerController;
  private readonly view: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly checkpoints: Checkpoints;
  private readonly input = new Input();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly audio = new AudioManager();
  private readonly stepper = new FixedStepper(FIXED_DT);
  private readonly timer = new RunTimer();
  private readonly settings: Settings;
  private readonly idleInput: InputFrame = emptyInput();
  private readonly focus = new Vector3();

  private best: RunRecord | null;
  private respawns = 0;
  private topSpeed = 0;
  private flash = 0;
  private finishDelay = 0;
  private lastTime = 0;
  private elapsed = 0;
  private strafe = 0;
  private activeHint: HintDef | null = null;
  private running = false;
  private frameHandle = 0;
  private bot: RouteBot | null = null;
  private held = false;

  constructor(
    canvas: HTMLCanvasElement,
    hudRoot: HTMLElement,
    menuRoot: HTMLElement,
    fade: HTMLElement,
  ) {
    this.settings = loadSettings();
    this.best = loadBest();

    this.renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;

    this.environment = new Environment(this.scene, this.renderer, -66, 2048);
    this.materials = createMaterials(this.environment.envMap, this.renderer.capabilities.getMaxAnisotropy());

    // The level is plain data: the same description builds what you see and what you collide with.
    this.level = buildLevel();
    generateCity(this.level);
    this.levelMeshes = buildLevelMeshes(this.level, this.materials, this.environment.patchFog);
    this.scene.add(this.levelMeshes.group);

    const world = CollisionWorld.fromSolids(this.level.solids);
    this.player = new PlayerController(world);

    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    this.view = new FirstPersonCamera(aspect);
    this.body = new PlayerBody(aspect, this.environment.sunDirection);
    this.scene.add(this.body.worldGroup);

    this.checkpoints = new Checkpoints(this.level.checkpoints, this.level.finish, this.environment.patchFog);
    this.scene.add(this.checkpoints.group);

    this.hud = new HUD(hudRoot, fade);
    this.hud.setProgressTotal(this.checkpoints.total + 1);
    this.menu = new Menu(menuRoot, this.settings, {
      start: () => {
        this.audio.unlock();
        this.resetRun();
        void this.capture();
      },
      resume: () => {
        this.audio.unlock();
        void this.capture();
      },
      restartCheckpoint: () => {
        this.respawn(false);
        void this.capture();
      },
      restartRun: () => {
        this.audio.unlock();
        this.resetRun();
        void this.capture();
      },
      quit: () => this.toTitle(),
      settingsChanged: () => this.applySettings(true),
      uiSound: () => {
        this.audio.unlock();
        this.audio.click();
      },
    });
    this.menu.setBest(this.best);

    this.input.attach(canvas);
    this.input.onLook = (dx, dy) => {
      this.view.look(dx, dy, BASE_LOOK_SPEED * this.settings.sensitivity);
    };
    this.input.onAction = (action) => {
      if (action === 'restart') this.onRestartKey();
      else this.onPauseKey();
    };
    this.input.onLockChange = (locked) => {
      if (!locked && this.phase === 'playing') this.pause();
    };

    window.addEventListener('resize', this.onResize);
    document.addEventListener('visibilitychange', this.onVisibility);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    // Clicking the view while paused is the natural way to carry on.
    canvas.addEventListener('click', () => {
      if (this.phase === 'paused' && !this.menu.visible) void this.capture();
    });

    this.applySettings(false);
    this.onResize();
    this.resetRun();
    this.menu.show('main');
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.frameHandle = requestAnimationFrame(this.frame);
  }

  dispose(): void {
    this.running = false;
    cancelAnimationFrame(this.frameHandle);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    this.input.detach();
    this.levelMeshes.dispose();
    this.materials.dispose();
    this.checkpoints.dispose();
    this.body.dispose();
    this.environment.dispose();
    this.renderer.dispose();
  }

  // ---------------------------------------------------------------------------
  // Run flow
  // ---------------------------------------------------------------------------

  /** Puts the player back at the start with a fresh clock. */
  private resetRun(): void {
    const start = this.level.checkpoints[0];
    this.checkpoints.reset();
    this.timer.reset();
    this.respawns = 0;
    this.topSpeed = 0;
    this.finishDelay = 0;
    this.flash = 0;
    this.bot = null;
    this.player.teleport(start.x, start.y, start.z, start.yaw);
    this.view.snap(start.yaw, -0.04, this.player);
    this.stepper.reset();
    this.hud.reset();
    this.activeHint = null;
  }

  /** Captures the mouse and enters play. Falls back to the pause screen if refused. */
  private async capture(): Promise<void> {
    const ok = await this.input.requestLock();
    if (ok) {
      this.phase = 'playing';
      this.input.enabled = true;
      this.input.clear();
      this.menu.setNotice('');
      this.menu.hide();
      this.hud.setVisible(true);
      this.lastTime = performance.now();
    } else {
      this.phase = 'paused';
      this.input.enabled = false;
      this.hud.setVisible(true);
      this.menu.setNotice('The browser did not capture the mouse. Wait a moment, then click Resume.');
      this.menu.show('pause');
    }
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.menu.setNotice('');
    this.menu.show('pause');
  }

  private toTitle(): void {
    this.phase = 'menu';
    this.input.enabled = false;
    this.input.exitLock();
    this.hud.setVisible(false);
    this.hud.setFade(0);
    this.resetRun();
    this.menu.setBest(this.best);
    this.menu.show('main');
  }

  private onPauseKey(): void {
    if (this.phase === 'playing') {
      // With the mouse captured the browser handles Esc itself and we hear
      // about it through the lock change. This covers P and uncaptured play.
      if (this.input.locked) this.input.exitLock();
      else this.pause();
    } else if (this.phase === 'paused') {
      if (this.menu.screen === 'controls') this.menu.show('pause');
      else void this.capture();
    } else if (this.menu.screen === 'controls') {
      this.menu.show('main');
    }
  }

  private onRestartKey(): void {
    if (this.phase !== 'playing') return;
    // Before the first checkpoint a restart is a clean restart, clock included.
    if (this.checkpoints.current === 0) {
      this.resetRun();
      this.audio.respawn();
      this.flash = 0.6;
    } else {
      this.respawn(false);
    }
  }

  private respawn(fell: boolean): void {
    const cp = this.checkpoints.active;
    this.respawns++;
    this.bot = null;
    this.player.teleport(cp.x, cp.y, cp.z, cp.yaw);
    this.view.snap(cp.yaw, -0.04, this.player);
    this.stepper.reset();
    this.flash = fell ? 1 : 0.7;
    this.audio.respawn();
  }

  private onCheckpoint(cp: CheckpointDef): void {
    this.timer.splits[cp.index] = this.timer.time;
    this.hud.setProgress(cp.index);
    this.hud.showToast(`CHECKPOINT ${cp.index} / ${this.checkpoints.total}`, cp.name, formatTime(this.timer.time));
    const bestSplit = this.best?.splits[cp.index];
    this.hud.showSplit(typeof bestSplit === 'number' ? this.timer.time - bestSplit : null);
    this.audio.checkpoint();
  }

  private finishRun(): void {
    this.phase = 'finished';
    this.timer.stop();
    this.input.enabled = false;
    this.finishDelay = 1.1;
    const time = this.timer.time;
    const previousBest = this.best ? this.best.time : null;
    const newBest = previousBest === null || time < previousBest;
    if (newBest) {
      this.best = { time, splits: Array.from(this.timer.splits, (v) => (typeof v === 'number' ? v : null)) };
      saveBest(this.best);
    }
    this.hud.setProgress(this.checkpoints.total + 1);
    this.hud.setHint(null);
    this.menu.setFinish({ time, previousBest, newBest, respawns: this.respawns, topSpeed: this.topSpeed });
    this.menu.setBest(this.best);
    this.audio.finish();
  }

  // ---------------------------------------------------------------------------
  // Simulation
  // ---------------------------------------------------------------------------

  /** One fixed physics step plus everything that has to happen exactly once per step. */
  private stepOnce(input: InputFrame): void {
    const player = this.player;
    player.yaw = this.view.yaw;
    player.step(FIXED_DT, input);
    this.view.afterStep(player);
    for (const e of player.events) this.onPlayerEvent(e);
    player.events.length = 0;
    this.strafe = input.moveX;

    if (this.phase !== 'playing') return;

    if (!this.timer.started && (input.moveX !== 0 || input.moveZ !== 0 || input.jumpPressed)) this.timer.start();
    this.timer.tick(FIXED_DT);
    if (player.speed > this.topSpeed) this.topSpeed = player.speed;

    const { x, y, z } = player.body;
    const reached = this.checkpoints.update(x, y, z);
    if (reached) this.onCheckpoint(reached);

    if (inside(this.level.finish, x, y, z)) this.finishRun();
    else if (y < this.checkpoints.active.killY) this.respawn(true);
  }

  private onPlayerEvent(e: PlayerEvent): void {
    this.view.onEvent(e);
    switch (e.type) {
      case 'step':
        this.audio.footstep(e.speed, e.wall);
        break;
      case 'jump':
      case 'wallJump':
        this.audio.jump();
        break;
      case 'land':
        if (e.impact > 2.5) this.audio.land(e.impact, e.hard);
        break;
      case 'slideStart':
        this.audio.slideStart();
        break;
      case 'wallrunStart':
        this.audio.wallStart();
        break;
      case 'vault':
        this.audio.vault();
        break;
      case 'mantle':
        this.audio.mantle();
        break;
      default:
        break;
    }
  }

  private readonly frame = (now: number): void => {
    if (!this.running) return;
    this.frameHandle = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    const simulating = (this.phase === 'playing' || this.phase === 'finished') && !this.held;
    if (simulating) {
      let steps = this.stepper.advance(dt);
      while (steps-- > 0) {
        if (this.phase === 'playing') {
          this.stepOnce(this.bot ? this.botInput() : this.input.sample());
        } else {
          // After the finish the runner simply coasts to a stop.
          this.stepOnce(this.idleInput);
        }
      }
    }
    this.render(dt);
  };

  private render(dt: number): void {
    const player = this.player;
    const inRun = this.phase !== 'menu';

    if (inRun) {
      this.view.update(this.phase === 'paused' ? 0 : dt, this.stepper.alpha, player, this.strafe);
    } else {
      this.titleCamera();
    }
    const camera = this.view.camera;
    camera.updateMatrixWorld();

    this.body.update(dt, this.stepper.alpha, player, camera, this.view.pitch, inRun);
    this.checkpoints.animate(this.elapsed, dt);

    // Keep the shadow map centred a little ahead of where the player is looking.
    const ahead = inRun ? 26 : 0;
    this.focus.set(
      camera.position.x - Math.sin(this.view.yaw) * ahead,
      inRun ? player.body.y : 0,
      camera.position.z - Math.cos(this.view.yaw) * ahead,
    );
    this.environment.setShadowFocus(this.focus);
    this.environment.update(camera.position, this.elapsed);

    if (inRun) this.updateHud(dt);
    this.audio.update(
      player.speed,
      player.state === 'slide',
      Math.max(0, -player.vy),
      this.phase === 'playing' || this.phase === 'finished',
    );

    if (this.phase === 'finished' && this.finishDelay > 0) {
      this.finishDelay -= dt;
      if (this.finishDelay <= 0) {
        this.input.exitLock();
        this.menu.show('finish');
      }
    }

    this.renderer.render(this.scene, camera);
    if (inRun) {
      // Forearms are drawn in a second pass over a cleared depth buffer.
      this.renderer.autoClear = false;
      this.renderer.clearDepth();
      this.renderer.render(this.body.viewScene, this.body.viewCamera);
      this.renderer.autoClear = true;
    }
  }

  private updateHud(dt: number): void {
    const player = this.player;
    const motion = this.settings.reducedMotion ? 0.3 : 1;
    this.hud.setTimer(this.timer.time);
    this.hud.setSpeed(player.speed, motion);
    this.hud.update(dt);

    // Contextual hint for wherever the player is standing.
    if (this.phase === 'playing') {
      const { x, y, z } = player.body;
      let hint = this.activeHint;
      if (!hint || !inside(hint.region, x, y, z)) {
        hint = null;
        for (const h of this.level.hints) {
          if (inside(h.region, x, y, z)) {
            hint = h;
            break;
          }
        }
        this.activeHint = hint;
      }
      if (hint) this.hud.setHint(hint.keys, hint.text);
      else this.hud.setHint(null);
    }

    // Fade towards the mist on a long fall, and flash out of a respawn.
    this.flash = Math.max(0, this.flash - dt * 2.6);
    const cp = this.checkpoints.active;
    const fall = this.phase === 'playing' ? Math.min(1, Math.max(0, (cp.y - 5 - player.body.y) / 9)) : 0;
    this.hud.setFade(Math.max(this.flash, fall * fall));
  }

  /** Slow drift over the first roof behind the title screen. */
  private titleCamera(): void {
    const t = this.elapsed * 0.06;
    const camera = this.view.camera;
    camera.position.set(-15 + Math.sin(t) * 3.5, 8.5 + Math.sin(t * 0.7) * 1.2, 22 + Math.cos(t) * 2.5);
    camera.lookAt(9, -1.5, -46);
    if (camera.fov !== 56) {
      camera.fov = 56;
      camera.updateProjectionMatrix();
    }
  }

  // ---------------------------------------------------------------------------
  // Settings, window and page events
  // ---------------------------------------------------------------------------

  private applySettings(save: boolean): void {
    this.view.motion = this.settings.reducedMotion ? 0.3 : 1;
    this.view.baseFov = this.settings.fov;
    this.audio.setVolume(this.settings.volume);
    if (save) saveSettings(this.settings);
  }

  private readonly onResize = (): void => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    const ratio = Math.max(0.6, Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h))));
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h, false);
    this.view.camera.aspect = w / h;
    this.view.camera.updateProjectionMatrix();
    this.body.setAspect(w / h);
  };

  private readonly onVisibility = (): void => {
    if (document.hidden && this.phase === 'playing') {
      this.input.exitLock();
      this.pause();
    }
  };

  private readonly onBeforeUnload = (e: BeforeUnloadEvent): void => {
    // Ctrl+W closes a tab and cannot be intercepted. Asking first saves a run
    // from a slide (Ctrl) pressed together with forward (W).
    if ((this.phase === 'playing' || this.phase === 'paused') && this.timer.started) {
      e.preventDefault();
      e.returnValue = '';
    }
  };

  // ---------------------------------------------------------------------------
  // Development tools (see main.ts). Not used during normal play.
  // ---------------------------------------------------------------------------

  private botInput(): InputFrame {
    const bot = this.bot as RouteBot;
    const input = bot.update(FIXED_DT, this.player);
    this.view.yaw = bot.yaw;
    this.view.pitch = -0.07;
    return input;
  }

  /** Dev: status snapshot. */
  debugState(): Record<string, unknown> {
    const p = this.player;
    return {
      phase: this.phase,
      state: p.state,
      x: +p.body.x.toFixed(2),
      y: +p.body.y.toFixed(2),
      z: +p.body.z.toFixed(2),
      speed: +p.speed.toFixed(2),
      time: +this.timer.time.toFixed(2),
      checkpoint: this.checkpoints.current,
      respawns: this.respawns,
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      pixelRatio: this.renderer.getPixelRatio(),
    };
  }

  /** Dev: enter play without the title screen. Still goes through pointer lock. */
  async debugStart(): Promise<void> {
    this.resetRun();
    await this.capture();
  }

  /** Dev: run the scripted route for a number of simulated seconds, synchronously. */
  debugBot(seconds: number): Record<string, unknown> {
    if (!this.bot) {
      const b = this.player.body;
      this.bot = new RouteBot(this.level.route, b.x, b.z, this.view.yaw);
    }
    const steps = Math.round(seconds / FIXED_DT);
    for (let i = 0; i < steps && this.phase === 'playing'; i++) this.stepOnce(this.botInput());
    return this.debugState();
  }

  /** Dev: freeze or release the simulation so a frame can be inspected. */
  debugHold(held: boolean): void {
    this.held = held;
    this.lastTime = performance.now();
    this.stepper.reset();
  }

  /** Dev: place the player and the camera. */
  debugPlace(x: number, y: number, z: number, yaw: number, pitch: number): void {
    this.bot = null;
    this.player.teleport(x, y, z, yaw);
    this.view.snap(yaw, pitch, this.player);
    this.stepper.reset();
  }

  /** Dev: step the simulation with a fixed input, synchronously. */
  debugStep(seconds: number, partial: Partial<InputFrame>): Record<string, unknown> {
    const input = { ...emptyInput(), ...partial };
    const steps = Math.round(seconds / FIXED_DT);
    for (let i = 0; i < steps; i++) {
      this.stepOnce(input);
      input.jumpPressed = false;
      input.slidePressed = false;
      input.vaultPressed = false;
    }
    return this.debugState();
  }
}
