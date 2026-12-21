import { Vector3 } from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { Input } from '../input/Input.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController } from '../player/PlayerController.ts';
import type { PlayerEvent, PlayerInput } from '../player/PlayerController.ts';
import { TUNING } from '../player/tuning.ts';
import { Pipeline, QUALITY, ResolutionGovernor } from '../render/Pipeline.ts';
import type { Quality } from '../render/Pipeline.ts';
import { HUD } from '../ui/HUD.ts';
import type { HintContent } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { CheckpointTracker, inZone } from '../world/Checkpoints.ts';
import { nextFrame } from '../world/Sky.ts';
import { World } from '../world/World.ts';
import { RunState } from './GameState.ts';
import type { Phase } from './GameState.ts';
import { Settings } from './Settings.ts';
import type { SettingsData } from './Settings.ts';

const STEP = TUNING.fixedStep;
/** After a long stall the simulation slows down instead of trying to catch up. */
const MAX_STEPS = 14;
const FADE_OUT = 0.16;
const FADE_IN = 0.3;
const HOLD_TO_RESTART = 0.9;

const VAULT_HINT: HintContent = { id: 'ctx-vault', keys: ['E'], text: 'Vault' };
const KICK_HINT: HintContent = { id: 'ctx-kick', keys: ['SPACE'], text: 'Kick off the wall' };

/** Slow camera moves behind the title: start, end, and what they look at. */
const SHOTS: { from: [number, number, number]; to: [number, number, number]; look: [number, number, number]; lookTo: [number, number, number] }[] = [
  { from: [4.2, 3.6, 6.5], to: [2.2, 3.2, 1], look: [-2, 0.4, -40], lookTo: [0, 0.4, -44] },
  { from: [74, 3.4, -180], to: [80, 2.2, -184], look: [104, -2, -196], lookTo: [106, -2.4, -194] },
  { from: [133, 9, -300], to: [129, 7.6, -306], look: [80, -16, -386], lookTo: [76, -16, -388] },
  { from: [2, -11, -383], to: [-6, -13, -386], look: [-52, -13, -400], lookTo: [-54, -14, -399] },
];
const SHOT_TIME = 13;

const startingQuality = (chosen: SettingsData['quality']): Quality => (chosen === 'auto' ? 'high' : chosen);

/** Ties everything together: phases, the fixed-step loop, respawns and the UI. */
export class Game {
  readonly world: World;
  readonly player: PlayerController;
  readonly input: Input;
  readonly run = new RunState();
  readonly tracker: CheckpointTracker;
  phase: Phase = 'loading';

  private readonly settings = new Settings();
  private readonly pipeline: Pipeline;
  private readonly view = new FirstPersonCamera();
  private readonly body = new PlayerBody();
  private readonly audio = new AudioManager();
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly governor = new ResolutionGovernor();
  private chosenQuality: SettingsData['quality'] = 'auto';
  private readonly command: PlayerInput = {
    forward: 0, strafe: 0, yaw: 0, sprint: false, jumpHeld: false, slideHeld: false,
    jumpPressed: false, slidePressed: false, vaultPressed: false,
  };

  private last = 0;
  private time = 0;
  private accumulator = 0;
  /** Counts down while the picture fades out before a respawn. */
  private respawnIn = -1;
  private fadeIn = 1;
  private restartHeld = 0;
  private finishDelay = -1;
  private lockFailures = 0;
  private shotTime = 0;
  private readonly focus = new Vector3();
  private readonly lookAt = new Vector3();

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.pipeline = new Pipeline(canvas);
    this.pipeline.quality = startingQuality(this.settings.data.quality);
    this.world = new World();
    const { level } = this.world;
    this.player = new PlayerController(level.builder.world);
    this.player.parkour.ziplines.push(...level.ziplines);
    this.tracker = new CheckpointTracker(level.checkpoints, level.finish);
    this.input = new Input(canvas);
    this.menu = new Menu(this.settings, {
      start: () => this.begin(),
      resume: () => this.resume(),
      restart: () => this.begin(),
      quit: () => this.toMenu(),
      click: () => {
        this.audio.unlock();
        this.audio.tick();
      },
    });
    ui.append(this.hud.root, this.menu.root);

    this.view.camera.add(this.body.arms);
    this.world.scene.add(this.view.camera, this.body.group);
    this.body.visible = false;
    this.connect();
  }

  private connect(): void {
    this.input.onLockChange = (locked) => {
      if (locked) this.lockFailures = 0;
      else if (this.phase === 'playing') this.pause();
    };
    this.input.onLockError = () => this.lockFailed();
    this.input.onPause = () => {
      if (this.phase === 'playing') this.pause();
      else if (this.phase === 'paused') this.resume();
    };
    this.input.onRestart = () => {
      if (this.phase === 'playing') this.respawn();
    };
    this.settings.onChange((data) => {
      this.input.sensitivity = data.sensitivity;
      this.audio.setVolume(data.volume);
      if (data.quality !== this.chosenQuality) {
        this.chosenQuality = data.quality;
        this.setQuality(startingQuality(data.quality));
      }
      if (!data.fullscreen && document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    });
    this.chosenQuality = this.settings.data.quality;
    this.input.sensitivity = this.settings.data.sensitivity;
    this.audio.setVolume(this.settings.data.volume);

    window.addEventListener('resize', () => this.resize());
    window.addEventListener('blur', () => {
      if (this.phase === 'playing') this.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.phase === 'playing') this.pause();
    });
    // Ctrl is a slide key, and Ctrl+W closes the tab. The browser will not let a
    // page cancel that shortcut, but it will ask first if we say so.
    window.addEventListener('beforeunload', (event) => {
      if (this.phase === 'playing' && this.input.isDown('slide')) event.preventDefault();
    });
    this.pipeline.renderer.domElement.addEventListener('webglcontextlost', (event) => {
      event.preventDefault();
      if (this.phase === 'playing') this.pause();
      this.phase = 'loading';
      this.menu.error('The graphics driver was reset. Reload the page to carry on.');
    });
  }

  async load(): Promise<void> {
    this.menu.loading();
    // The billboards are drawn with the page font, so it has to be there first.
    await Promise.race([
      document.fonts.load('800 40px "Archivo Variable"').catch(() => []),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
    this.resize();
    await this.world.load(this.pipeline.renderer, this.pipeline.level.shadowSize, (done, label) => this.menu.setProgress(done, label));
    this.world.showProgress(0);
    await this.warmUp();
    this.menu.setProgress(1, 'Ready');
    await nextFrame();
    this.toMenu();
    this.last = performance.now();
    requestAnimationFrame((now) => this.frame(now));
  }

  /** Compiles every shader and uploads every mesh now, so none of it hitches later. */
  private async warmUp(): Promise<void> {
    const { renderer } = this.pipeline;
    const { scene } = this.world;
    this.body.visible = true;
    this.placeAt(0);
    this.updateView(1 / 60, 1);
    renderer.setRenderTarget(this.pipeline.sceneTarget);
    await renderer.compileAsync(scene, this.view.camera);
    const culled: { frustumCulled: boolean }[] = [];
    scene.traverse((o) => {
      if (o.frustumCulled) {
        o.frustumCulled = false;
        culled.push(o);
      }
    });
    this.world.update(0, 0, this.focus);
    this.pipeline.render(scene, this.view.camera, { speed: 0.05, fade: 1, wash: 0 });
    for (const o of culled) o.frustumCulled = true;
    await nextFrame();
  }

  private setQuality(quality: Quality): void {
    this.pipeline.quality = quality;
    this.pipeline.scale = 1;
    this.governor.reset();
    this.world.setShadowSize(QUALITY[quality].shadowSize);
    this.resize();
  }

  /** A sharp picture with fewer effects beats a blurred one, so 'auto' gives up effects first. */
  private easeOff(scale: number): void {
    const { quality } = this.pipeline;
    if (this.settings.data.quality === 'auto' && scale < 0.8 && quality !== 'low') {
      this.setQuality(quality === 'high' ? 'medium' : 'low');
      return;
    }
    this.pipeline.scale = scale;
    this.resize();
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.pipeline.resize(width, height);
    this.view.camera.aspect = width / Math.max(1, height);
    this.view.camera.updateProjectionMatrix();
  }

  // ------------------------------------------------------------------ phases

  private toMenu(): void {
    this.phase = 'menu';
    this.input.active = false;
    this.input.unlock();
    this.audio.setPaused(true);
    this.hud.show(false);
    this.hud.reset();
    this.body.visible = false;
    this.world.showProgress(0);
    this.shotTime = 0;
    this.fadeIn = 0;
    this.finishDelay = -1;
    this.menu.main(this.run.best?.time ?? null);
  }

  /** Starts a fresh run from the first roof. */
  private begin(): void {
    this.run.reset();
    this.tracker.reset();
    this.world.showProgress(0);
    this.finishDelay = -1;
    this.placeAt(0);
    this.fadeIn = 0;
    this.hud.reset();
    this.play();
  }

  private resume(): void {
    if (this.phase === 'paused') this.play();
  }

  private play(): void {
    this.phase = 'playing';
    this.body.visible = true;
    this.menu.close();
    this.hud.show(true);
    this.audio.unlock();
    this.audio.setPaused(false);
    this.input.release();
    this.input.active = true;
    this.input.lock();
    if (this.settings.data.fullscreen) this.enterFullscreen();
  }

  private pause(notice = ''): void {
    this.phase = 'paused';
    this.input.active = false;
    this.input.release();
    this.input.unlock();
    this.audio.setPaused(true);
    this.hud.show(false);
    this.menu.pause(this.run.time, notice);
  }

  /** Browsers refuse to re-capture the mouse for a moment after Escape. */
  private lockFailed(): void {
    if (this.phase !== 'playing' || this.input.locked) return;
    this.lockFailures++;
    if (this.lockFailures >= 3) {
      // Not a cooldown: capture is not available here. Play with a free cursor.
      this.input.allowUnlockedLook();
      return;
    }
    this.pause('The browser needs a second before it can capture the mouse again. Press Resume.');
  }

  private enterFullscreen(): void {
    if (document.fullscreenElement || !document.documentElement.requestFullscreen) return;
    document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => {
      // In full screen, Chromium lets a page claim Ctrl+W and friends for itself.
      const keyboard = (navigator as Navigator & { keyboard?: { lock?(keys: string[]): Promise<void> } }).keyboard;
      return keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyE', 'KeyR', 'Space', 'ControlLeft', 'ControlRight']);
    }).catch(() => {
      // Full screen is a convenience; the game is fine without it.
    });
  }

  // ---------------------------------------------------------------- respawns

  private placeAt(index: number): void {
    const { spawn, yaw } = this.tracker.list[index]!;
    this.player.respawn(spawn.x, spawn.y, spawn.z);
    this.input.face(yaw);
    this.view.reset();
    this.accumulator = 0;
    this.respawnIn = -1;
    this.restartHeld = 0;
  }

  private respawn(): void {
    this.placeAt(this.tracker.current);
    this.fadeIn = 0.35;
  }

  private fall(): void {
    if (this.respawnIn >= 0) return;
    this.run.falls++;
    this.respawnIn = FADE_OUT;
    this.audio.fall();
  }

  // -------------------------------------------------------------------- loop

  private frame(now: number): void {
    requestAnimationFrame((next) => this.frame(next));
    const real = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    const dt = Math.min(real, 0.1);
    if (this.phase === 'loading') return;
    this.time += dt;

    if (this.phase === 'playing' || this.finishDelay >= 0) this.advance(dt);
    const { fade, wash } = this.updateFade(dt);
    if (this.phase === 'menu') this.updateMenuShot(dt);
    else this.updateView(dt, this.accumulator / STEP);
    this.world.update(this.time, dt, this.focus);
    this.pipeline.render(this.world.scene, this.view.camera, {
      speed: this.phase === 'playing' ? this.view.streaks(this.player, this.settings.data.reduceMotion) : 0,
      fade, wash,
    });

    if (!document.hidden) {
      const scale = this.governor.sample(real, this.pipeline.gpuTime);
      if (scale !== null) this.easeOff(scale);
    }
  }

  /** Runs as many fixed steps as the elapsed time calls for. */
  private advance(dt: number): void {
    this.accumulator += dt;
    let steps = Math.floor(this.accumulator / STEP);
    if (steps > MAX_STEPS) {
      steps = MAX_STEPS;
      this.accumulator = steps * STEP;
    }
    if (steps === 0) return;
    this.accumulator -= steps * STEP;

    const { command } = this;
    if (this.phase === 'playing') {
      this.input.read(command);
      if (!this.run.started && (command.forward || command.strafe || command.jumpPressed || command.slidePressed)) {
        this.run.started = true;
      }
    } else {
      // Past the finish line: coast to a stop.
      Object.assign(command, { forward: 0, strafe: 0, sprint: false, jumpHeld: false, slideHeld: false, jumpPressed: false, slidePressed: false, vaultPressed: false });
    }
    for (let i = 0; i < steps; i++) {
      this.simulate(command);
      command.jumpPressed = command.slidePressed = command.vaultPressed = false;
      if (this.respawnIn === 0) break;
    }
    this.audio.update(this.player);
    if (this.phase === 'playing') this.afterSteps(dt);
    if (this.finishDelay >= 0) {
      this.finishDelay -= dt;
      if (this.finishDelay < 0) this.showResult();
    }
  }

  /** One fixed step of the whole game. */
  private simulate(command: PlayerInput): void {
    const { player } = this;
    player.step(STEP, command);
    for (const event of player.events) this.onPlayerEvent(event);
    player.events.length = 0;
    if (this.phase !== 'playing') return;
    this.run.tick(STEP);

    const { pos } = player.body;
    const reached = this.tracker.update(pos);
    if (reached && this.respawnIn < 0) {
      const index = this.tracker.current;
      this.hud.checkpoint(index, this.tracker.list.length - 1, reached.name, this.run.time, this.run.split(index));
      this.world.showProgress(index);
      this.audio.checkpoint();
    }
    if (this.tracker.finished(pos)) this.finish();
    else if (this.tracker.fallen(pos)) this.fall();

    if (this.respawnIn >= 0) {
      this.respawnIn = Math.max(0, this.respawnIn - STEP);
      if (this.respawnIn === 0) {
        this.placeAt(this.tracker.current);
        this.fadeIn = 0;
      }
    }
  }

  private onPlayerEvent(event: PlayerEvent): void {
    this.view.onEvent(event);
    this.audio.onEvent(event);
    if (event.type === 'crash' && this.phase === 'playing') this.fall();
  }

  /** Things that only need checking once per frame. */
  private afterSteps(dt: number): void {
    const { player, hud, input } = this;
    this.restartHeld = input.isDown('restart') ? this.restartHeld + dt : 0;
    if (this.restartHeld > HOLD_TO_RESTART) {
      input.release();
      this.begin();
      return;
    }
    const canVault = player.canVault(this.command);
    hud.update(this.run.time, player.momentum, canVault);
    hud.setHint(this.pickHint(canVault));
  }

  /** Prompts are for learning: they stop once a run has been finished, unless this one is going badly. */
  private pickHint(canVault: boolean): HintContent | null {
    if (this.run.best && this.run.falls === 0) return null;
    if (this.player.state === 'wall') return this.player.stateTime > 0.25 ? KICK_HINT : null;
    if (canVault) return VAULT_HINT;
    const { pos } = this.player.body;
    return this.world.level.hints.find((h) => inZone(h.zone, pos)) ?? null;
  }

  private finish(): void {
    this.phase = 'finished';
    this.input.active = false;
    this.input.release();
    this.finishDelay = 0.85;
    this.hud.update(this.run.time, this.player.momentum, false);
    this.hud.setHint(null);
    this.world.celebrate();
    this.audio.finish(this.run.best === null || this.run.time < this.run.best.time);
  }

  private showResult(): void {
    this.finishDelay = -1;
    this.input.unlock();
    this.audio.setPaused(true);
    this.hud.show(false);
    this.menu.finish(this.run.finish(), this.tracker.list.slice(1).map((c) => c.name));
  }

  // ------------------------------------------------------------------ camera

  private updateView(dt: number, alpha: number): void {
    const { data } = this.settings;
    const { view, input, player } = this;
    view.update(dt, Math.min(1, alpha), player, input.yaw, input.pitch, this.command.strafe, data);
    this.body.update(dt, player, view.camera, view.feet, view.eyeHeight, input.yaw);
    // Look ahead a little, so the detailed shadows cover what the runner sees.
    this.focus.set(view.feet.x - Math.sin(input.yaw) * 22, view.feet.y, view.feet.z - Math.cos(input.yaw) * 22);
  }

  private updateMenuShot(dt: number): void {
    this.shotTime += dt;
    const still = this.settings.data.reduceMotion;
    const shot = SHOTS[still ? 0 : Math.floor(this.shotTime / SHOT_TIME) % SHOTS.length]!;
    const t = still ? 0.5 : (this.shotTime % SHOT_TIME) / SHOT_TIME;
    const mix = (a: number, b: number): number => a + (b - a) * t;
    const { camera } = this.view;
    camera.position.set(mix(shot.from[0], shot.to[0]), mix(shot.from[1], shot.to[1]), mix(shot.from[2], shot.to[2]));
    this.lookAt.set(mix(shot.look[0], shot.lookTo[0]), mix(shot.look[1], shot.lookTo[1]), mix(shot.look[2], shot.lookTo[2]));
    camera.lookAt(this.lookAt);
    if (Math.abs(camera.fov - 58) > 0.01) {
      camera.fov = 58;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    this.focus.set((camera.position.x + this.lookAt.x) / 2, this.lookAt.y, (camera.position.z + this.lookAt.z) / 2);
  }

  /** Falls fade through black, new runs and menu shots open from white. */
  private updateFade(dt: number): { fade: number; wash: number } {
    this.fadeIn = Math.min(1, this.fadeIn + dt / FADE_IN);
    if (this.phase === 'menu') {
      if (this.settings.data.reduceMotion) return { fade: 1, wash: 0 };
      const into = this.shotTime % SHOT_TIME;
      return { fade: 1, wash: Math.max(0, 1 - into / 0.6, 1 - (SHOT_TIME - into) / 0.6) };
    }
    const out = this.respawnIn >= 0 ? this.respawnIn / FADE_OUT : 1;
    return { fade: Math.min(out, 1), wash: out < 1 ? 0 : (1 - this.fadeIn) * 0.9 };
  }
}
