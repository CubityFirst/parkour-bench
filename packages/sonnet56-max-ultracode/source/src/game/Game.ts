/**
 * Owns the renderer and wires everything together. The simulation runs at a fixed 120 Hz; rendering runs
 * at the display rate and interpolates between the last two simulation states.
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { clamp, copyVec, lerp, type Vec3 } from '../core/math.ts';
import { InputManager, type Command } from '../input/InputManager.ts';
import type { InputFrame } from '../input/InputFrame.ts';
import { emptyInput } from '../input/InputFrame.ts';
import { BodyModel } from '../player/BodyModel.ts';
import { FirstPersonCamera, type CameraPose } from '../player/FirstPersonCamera.ts';
import { TUNING } from '../player/tuning.ts';
import { Environment } from '../render/Environment.ts';
import { PostFX } from '../render/PostFX.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu, type FinishInfo } from '../ui/Menu.ts';
import { insideVolume } from '../world/Checkpoints.ts';
import { CityGenerator } from '../world/CityGenerator.ts';
import { createLevel } from '../world/Level.ts';
import { LevelRenderer } from '../world/LevelRenderer.ts';
import type { PlayerEvent } from './events.ts';
import { GameState, type PendingPlay } from './GameState.ts';
import { RunSession } from './RunSession.ts';
import { loadBestTime, loadSettings, saveBestTime, saveSettings, type Settings } from './Settings.ts';

const STEP = 1 / 120;
/** Longer frames (tab switches, hitches) are slowed rather than simulated all at once. */
const MAX_FRAME = 0.1;
/** Where the shadow map is centred while the menu flies over the city. */
const MENU_FOCUS = new THREE.Vector3(30, 20, -150);

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly overlayScene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(68, 1, 0.05, 2500);
  private readonly overlayCamera = new THREE.PerspectiveCamera(68, 1, 0.02, 20);

  private readonly session: RunSession;
  private readonly state = new GameState();
  private readonly settings: Settings;
  private readonly input: InputManager;
  private readonly view = new FirstPersonCamera();
  private readonly environment: Environment;
  private readonly postfx: PostFX;
  private readonly levelView: LevelRenderer;
  private readonly city: CityGenerator;
  private readonly body = new BodyModel();
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;

  private accumulator = 0;
  private lastFrame = 0;
  private time = 0;
  private frameHandle = 0;
  private previous: Vec3;
  private pose: CameraPose;
  private readonly abort = new AbortController();

  constructor(app: HTMLElement, ui: HTMLElement) {
    this.settings = loadSettings();
    const level = createLevel();
    this.session = new RunSession(level);
    this.session.best = loadBestTime();
    this.previous = copyVec(this.session.controller.position);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    app.appendChild(this.renderer.domElement);
    this.camera.rotation.order = 'YXZ';
    this.overlayCamera.rotation.order = 'YXZ';

    this.environment = new Environment(this.renderer, this.scene);
    this.environment.addOverlayLights(this.overlayScene);
    this.levelView = new LevelRenderer(level);
    this.city = new CityGenerator(level);
    this.scene.add(this.levelView.group, this.city.group);
    this.overlayScene.add(this.body.root);
    this.postfx = new PostFX(this.renderer);

    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      onStart: () => this.play('new'),
      onResume: () => this.play('resume'),
      onRestartCheckpoint: () => this.play('checkpoint'),
      onRestartLevel: () => this.play('new'),
      onMainMenu: () => this.openMainMenu(),
      onSettingsChange: (settings) => this.applySettings(settings, true),
      onUiSound: (kind) => this.audio.ui(kind),
    });

    this.input = new InputManager(this.renderer.domElement, {
      onLockChange: (locked) => this.onLockChange(locked),
      onLockError: () => this.onLockError(),
      onCommand: (command) => this.onCommand(command),
    });

    const signal = this.abort.signal;
    window.addEventListener('resize', () => this.resize(), { signal });
    window.addEventListener('beforeunload', (e) => this.guardUnload(e), { signal });
    // Audio can only start from a gesture; any first click or key will do.
    window.addEventListener('pointerdown', () => this.audio.unlock(), { signal });
    window.addEventListener('keydown', () => this.audio.unlock(), { signal });
    document.addEventListener(
      'visibilitychange',
      () => {
        if (document.hidden && this.state.mode === 'playing') this.pause();
      },
      { signal },
    );

    this.view.reset(this.session.spawnYaw);
    this.pose = this.menuPose();
    this.applySettings(this.settings, false);
    this.resize();
    this.menu.showMain(this.session.best);
  }

  start(): void {
    this.lastFrame = performance.now();
    const loop = (now: number): void => {
      this.frameHandle = requestAnimationFrame(loop);
      const dt = clamp((now - this.lastFrame) / 1000, 0, MAX_FRAME);
      this.lastFrame = now;
      this.frame(dt);
    };
    this.frameHandle = requestAnimationFrame(loop);
  }

  dispose(): void {
    cancelAnimationFrame(this.frameHandle);
    this.abort.abort();
    this.input.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.levelView.dispose();
    this.city.dispose();
    this.environment.dispose();
    this.postfx.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // ---------------------------------------------------------------------------------------------
  // Screens
  // ---------------------------------------------------------------------------------------------

  /** Capture the mouse, then start or continue once the browser agrees. */
  private play(pending: PendingPlay): void {
    this.audio.unlock();
    this.state.pending = pending;
    this.input.requestLock();
  }

  private onLockChange(locked: boolean): void {
    if (locked) {
      const pending = this.state.pending;
      if (!pending) return;
      this.state.pending = null;
      if (pending === 'new') this.beginRun();
      else if (pending === 'checkpoint') this.restartCheckpoint();
      this.state.to('playing');
      this.input.capturing = true;
      this.accumulator = 0;
      this.menu.hide();
      this.hud.show();
      (document.activeElement as HTMLElement | null)?.blur?.();
    } else if (this.state.mode === 'playing') {
      this.pause();
    }
  }

  private onLockError(): void {
    // `pending` stays: a lock that still arrives must act on it, and the next request overwrites it.
    this.menu.notice('The browser did not capture the mouse. Click again to continue.');
  }

  private pause(): void {
    if (!this.state.to('paused')) return;
    this.input.capturing = false;
    this.input.releaseAll();
    this.input.exitLock();
    this.menu.showPause({ time: this.session.time, sectionName: this.session.checkpoints.current.name });
  }

  private openMainMenu(): void {
    if (!this.state.to('menu')) return;
    this.state.pending = null;
    this.input.capturing = false;
    this.input.exitLock();
    this.hud.hide();
    this.hud.reset();
    this.beginRun();
    this.menu.showMain(this.session.best);
  }

  private beginRun(): void {
    this.session.restart();
    this.hud.reset();
    this.view.reset(this.session.spawnYaw);
    this.previous = copyVec(this.session.controller.position);
  }

  private restartCheckpoint(): void {
    this.session.restartFromCheckpoint();
    this.view.reset(this.session.spawnYaw);
    this.previous = copyVec(this.session.controller.position);
  }

  private onCommand(command: Command): void {
    if (command === 'fullscreen') {
      this.toggleFullscreen();
    } else if (this.state.mode !== 'playing') {
      return;
    } else if (command === 'restart') {
      this.restartCheckpoint();
    } else if (command === 'pause') {
      this.pause();
    }
  }

  /** Fullscreen also lets the browser hand Ctrl+W to the game instead of closing the tab. */
  private toggleFullscreen(): void {
    const keyboard = (navigator as Navigator & { keyboard?: { lock?(keys?: string[]): Promise<void>; unlock?(): void } }).keyboard;
    if (document.fullscreenElement) {
      keyboard?.unlock?.();
      void document.exitFullscreen().catch(() => {});
      return;
    }
    void document.documentElement
      .requestFullscreen?.()
      .then(() => keyboard?.lock?.(['ControlLeft', 'ControlRight', 'KeyW', 'KeyC', 'Space']))
      .catch(() => {});
  }

  private guardUnload(event: BeforeUnloadEvent): void {
    const midRun = (this.state.mode === 'playing' || this.state.mode === 'paused') && this.session.time > 3;
    if (midRun) event.preventDefault();
  }

  private finish(event: Extract<PlayerEvent, { type: 'finish' }>): void {
    if (event.isNewBest) saveBestTime(event.time);
    const checkpoints = this.session.level.checkpoints;
    const splits: FinishInfo['splits'] = [];
    let start = 0;
    for (let i = 0; i < checkpoints.length; i++) {
      const end = i + 1 < checkpoints.length ? this.session.splits[i + 1] : event.time;
      if (end === undefined) continue;
      splits.push({ name: checkpoints[i].name, seconds: end - start });
      start = end;
    }
    this.state.to('finished');
    this.input.capturing = false;
    this.input.releaseAll();
    this.input.exitLock();
    this.hud.hide();
    this.menu.showFinish({
      time: event.time,
      previousBest: event.best,
      best: event.isNewBest ? event.time : (event.best ?? event.time),
      isNewBest: event.isNewBest,
      falls: this.session.falls,
      splits,
    });
  }

  private applySettings(settings: Settings, persist: boolean): void {
    if (persist) saveSettings(settings);
    const high = settings.effects === 'high';
    this.postfx.enabled = high;
    this.environment.setQuality(settings.effects);
    this.audio.applySettings(settings);
    this.resize();
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, this.settings.effects === 'high' ? 1.75 : 1);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height);
    this.postfx.setSize(width, height, ratio);
    for (const camera of [this.camera, this.overlayCamera]) {
      camera.aspect = width / Math.max(1, height);
      camera.updateProjectionMatrix();
    }
  }

  // ---------------------------------------------------------------------------------------------
  // Frame
  // ---------------------------------------------------------------------------------------------

  private frame(dt: number): void {
    const playing = this.state.mode === 'playing';
    const frozen = this.state.mode === 'paused';
    if (!frozen) this.time += dt;

    if (playing) {
      const mouse = this.input.consumeMouse();
      this.view.look(mouse.dx, mouse.dy, this.settings.sensitivity);
      this.accumulator += dt;
      while (this.accumulator >= STEP && this.state.mode === 'playing') {
        this.accumulator -= STEP;
        this.simulate(this.input.poll());
      }
    }
    this.render(frozen ? 0 : dt, dt);
  }

  private simulate(input: InputFrame): void {
    this.previous = copyVec(this.session.controller.position);
    for (const event of this.session.step(input, this.view.yaw, STEP)) this.dispatch(event);
  }

  private dispatch(event: PlayerEvent): void {
    this.audio.handleEvent(event);
    this.view.handleEvent(event);
    this.body.handleEvent(event);
    this.hud.handleEvent(event);
    if (event.type === 'respawn') {
      this.view.reset(this.session.spawnYaw);
      this.previous = copyVec(this.session.controller.position);
    } else if (event.type === 'finish') {
      this.finish(event);
    }
  }

  /** A slow sweep over the course behind the main menu. */
  private menuPose(): CameraPose {
    const angle = 0.62 + this.time * 0.018;
    const centre = { x: 30, y: 16, z: -150 };
    const x = centre.x + Math.sin(angle) * 150;
    const z = centre.z + Math.cos(angle) * 150;
    const y = 58 + Math.sin(this.time * 0.07) * 6;
    const dx = centre.x - x;
    const dz = centre.z - z;
    return {
      x,
      y,
      z,
      yaw: Math.atan2(-dx, -dz),
      pitch: Math.atan2(centre.y - y, Math.hypot(dx, dz)),
      roll: 0,
      fov: 58,
    };
  }

  /** `dt` is world time (zero while paused); `frameTime` always advances, for audio fades. */
  private render(dt: number, frameTime: number): void {
    const controller = this.session.controller;
    const inMenu = this.state.mode === 'menu';
    const current = controller.position;
    const jumped = Math.hypot(current.x - this.previous.x, current.y - this.previous.y, current.z - this.previous.z) > 2;
    const alpha = this.state.mode === 'playing' && !jumped ? clamp(this.accumulator / STEP, 0, 1) : 1;
    const feet = {
      x: lerp(this.previous.x, current.x, alpha),
      y: lerp(this.previous.y, current.y, alpha),
      z: lerp(this.previous.z, current.z, alpha),
    };
    const reduceMotion = this.settings.cameraMotion === 'reduced';

    if (inMenu) {
      this.pose = this.menuPose();
    } else if (dt > 0) {
      this.pose = this.view.update(dt, {
        feet,
        height: controller.physics.height,
        state: controller.state,
        speed: controller.speed,
        strafe: this.input.strafe,
        stridePhase: controller.stridePhase,
        foot: controller.foot,
        wallSide: controller.wallSide,
        actionProgress: controller.actionProgress,
        lowCeiling: !controller.physics.isFree(current.x, current.y, current.z, TUNING.standHeight),
        reduceMotion,
      });
    }

    const pose = this.pose;
    this.camera.position.set(pose.x, pose.y, pose.z);
    this.camera.rotation.set(pose.pitch, pose.yaw, pose.roll);
    if (Math.abs(this.camera.fov - pose.fov) > 0.01) {
      this.camera.fov = pose.fov;
      this.camera.updateProjectionMatrix();
    }
    this.overlayCamera.position.copy(this.camera.position);
    this.overlayCamera.rotation.copy(this.camera.rotation);
    if (this.overlayCamera.fov !== this.camera.fov) {
      this.overlayCamera.fov = this.camera.fov;
      this.overlayCamera.updateProjectionMatrix();
    }

    // The results card stands over a still picture: no arms reaching up from under it, no speed blur.
    const finished = this.state.mode === 'finished';
    this.body.root.visible = !inMenu && !finished;
    if (!inMenu && dt > 0) {
      this.body.update({
        pose,
        feet,
        state: controller.state,
        speed: controller.speed,
        verticalSpeed: controller.velocity.y,
        stridePhase: controller.stridePhase,
        foot: controller.foot,
        wallSide: controller.wallSide,
        actionProgress: controller.actionProgress,
        dt,
        time: this.time,
        reduceMotion,
      });
    }

    this.levelView.update(this.time, dt, {
      checkpointIndex: this.session.checkpoints.index,
      finished: this.session.finished,
      riding: controller.state === 'zipline',
      boarding: controller.boarding,
    });
    this.city.update(this.time, dt);
    this.environment.update(inMenu ? MENU_FOCUS : this.camera.position);

    const zipping = controller.state === 'zipline';
    const speed01 = inMenu || finished
      ? 0
      : zipping
        ? clamp(controller.speed / TUNING.zipMaxSpeed, 0, 1)
        : clamp((controller.speed - TUNING.walkSpeed) / (TUNING.sprintSpeed + TUNING.flowBonus - TUNING.walkSpeed), 0, 1);
    this.postfx.render(this.scene, this.camera, this.overlayScene, this.overlayCamera, {
      speed: speed01,
      time: this.time,
      reduceMotion,
    });

    this.audio.update(frameTime, {
      speed: inMenu ? 0 : controller.speed,
      fallSpeed: inMenu ? 0 : Math.max(0, -controller.velocity.y),
      state: controller.state,
      paused: this.state.mode !== 'playing',
    });

    if (this.state.mode === 'playing') this.updateHud(frameTime);
  }

  private updateHud(dt: number): void {
    const controller = this.session.controller;
    const checkpoint = this.session.checkpoints.current;
    const hint = this.session.level.hints.find((h) => insideVolume(h.volume, controller.position));
    this.hud.update(
      {
        time: this.session.time,
        running: this.session.running,
        speed: controller.speed,
        flow: controller.flow,
        state: controller.state,
        sectionName: checkpoint.name,
        checkpointIndex: checkpoint.index,
        checkpointCount: this.session.level.checkpoints.length,
        prompt: controller.prompt,
        hint: hint ? hint.text : null,
        dropSafe: controller.dropSafe,
        best: this.session.best,
      },
      dt,
    );
  }

  // ---------------------------------------------------------------------------------------------
  // Test hooks (only exposed with ?debug in the URL)
  // ---------------------------------------------------------------------------------------------

  debugApi() {
    const snapshot = () => ({
      mode: this.state.mode,
      time: this.session.time,
      finished: this.session.finished,
      falls: this.session.falls,
      checkpoint: this.session.checkpoints.index,
      state: this.session.controller.state,
      speed: this.session.controller.speed,
      position: { ...this.session.controller.position },
      yaw: this.view.yaw,
    });
    return {
      snapshot,
      /** Move the player for inspection screenshots. */
      teleport: (x: number, y: number, z: number, yaw: number, pitch = 0) => {
        this.session.controller.respawn({ x, y, z });
        this.session.controller.drainEvents(); // a respawn event would turn the view back
        this.view.reset(yaw);
        this.view.pitch = pitch;
        this.previous = copyVec(this.session.controller.position);
        return snapshot();
      },
      /** Run fixed steps synchronously with the given input held, independent of frame rate. */
      advance: (seconds: number, held: Partial<InputFrame> = {}, yaw?: number) => {
        const steps = Math.round(seconds / STEP);
        for (let i = 0; i < steps && this.state.mode === 'playing'; i++) {
          const first = i === 0;
          if (yaw !== undefined) this.view.yaw = yaw;
          this.simulate({
            ...emptyInput(),
            ...held,
            jumpPressed: first && (held.jumpPressed ?? false),
            slidePressed: first && (held.slidePressed ?? false),
            usePressed: first && (held.usePressed ?? false),
          });
        }
        this.accumulator = 0;
        return snapshot();
      },
      renderInfo: () => ({ ...this.renderer.info.render, ...this.renderer.info.memory }),
    };
  }
}
