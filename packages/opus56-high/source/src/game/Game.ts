import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { InputManager } from '../input/InputManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import type { MoveIntent } from '../player/PlayerState';
import { FIXED_DT } from '../player/Tuning';
import { installHaze } from '../render/Atmosphere';
import { PostProcessing } from '../render/PostProcessing';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { inside } from '../world/Checkpoints';
import { Level } from '../world/Level';
import { formatTime, loadBest, loadSettings, saveBest, saveSettings, type Phase, type RunRecord } from './GameState';

/** Browsers expose this only in secure contexts, and TypeScript does not know it yet. */
interface KeyboardLock {
  lock?(keys: string[]): Promise<void>;
  unlock?(): void;
}

/** Ties everything together: phases, the fixed-step loop, run timing and rendering. */
export class Game {
  phase: Phase = 'menu';
  readonly level: Level;
  readonly player: PlayerController;
  readonly view = new FirstPersonCamera();
  /** Test hook: when set, replaces the keyboard as the source of movement intent. */
  driver: ((dt: number) => MoveIntent) | null = null;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly post: PostProcessing;
  private readonly input: InputManager;
  private readonly body = new PlayerBody();
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly settings = loadSettings();

  private best = loadBest();
  private runTime = 0;
  private timing = false;
  private splits: number[] = [];
  private falls = 0;

  private accumulator = 0;
  private lastFrame = 0;
  private strafe = 0;
  private fade = 0;
  private menuTime = 0;
  private resolutionScale = 1;
  private slowFrames = 0;
  private lockPending = false;

  constructor(canvas: HTMLCanvasElement, overlay: HTMLElement) {
    installHaze();
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.post = new PostProcessing(this.renderer);

    this.level = new Level(this.renderer);
    this.player = new PlayerController(this.level.collision, this.level.course.cables);
    this.level.scene.add(this.body.root, this.view.camera);
    this.view.camera.add(this.body.viewRoot);

    this.input = new InputManager(canvas);
    this.input.onLook = (dx, dy) => this.view.look(dx, dy, this.settings.sensitivity);
    this.input.onRestart = () => this.respawn(false);
    this.input.onLockChange = (locked) => {
      if (!locked && this.phase === 'running') this.pause();
    };

    this.hud = new HUD(overlay);
    this.menu = new Menu(overlay, this.settings, {
      start: () => void this.beginRun(),
      resume: () => void this.resume(),
      restartRun: () => void this.beginRun(),
      restartCheckpoint: () => void this.resume(true),
      quit: () => this.toMenu(),
      settingsChanged: (s) => {
        saveSettings(s);
        this.applySettings();
      },
    });

    this.applySettings();
    this.resize();
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.onMenuKey);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.toMenu();
    this.renderer.setAnimationLoop(this.frame);
  }

  // ------------------------------------------------------------------ phases

  private toMenu(): void {
    this.phase = 'menu';
    this.input.enabled = false;
    this.input.unlock();
    this.leaveFullscreen();
    this.placeAtCheckpoint(true);
    this.body.visible = false;
    this.hud.visible = false;
    this.menu.setBest(this.best);
    this.menu.show('main');
  }

  private async beginRun(): Promise<void> {
    if (!(await this.capture())) return;
    this.runTime = 0;
    this.timing = false;
    this.splits = [];
    this.falls = 0;
    this.placeAtCheckpoint(true);
    this.hud.reset();
    this.hud.setProgress(0, this.level.checkpoints.count);
    this.enterRunning();
  }

  private async resume(fromCheckpoint = false): Promise<void> {
    if (this.phase !== 'paused' || !(await this.capture())) return;
    if (fromCheckpoint) this.respawn(false);
    this.enterRunning();
  }

  private enterRunning(): void {
    this.phase = 'running';
    this.accumulator = 0;
    this.input.clear();
    this.input.enabled = true;
    this.body.visible = true;
    this.hud.visible = true;
    this.menu.show(null);
  }

  private pause(): void {
    if (this.phase !== 'running') return;
    this.phase = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.input.unlock();
    this.hud.visible = false;
    this.audio.suspend();
    this.menu.show('pause');
  }

  private finish(): void {
    this.phase = 'finished';
    this.input.enabled = false;
    this.input.unlock();
    this.leaveFullscreen();
    this.hud.visible = false;
    this.audio.ambience(0, false, false, false);
    this.audio.finish();
    const run: RunRecord = { time: this.runTime, splits: [...this.splits, this.runTime] };
    const names = this.level.course.checkpoints.map((c, i) => (i === 0 ? 'Warm-up' : c.name));
    this.menu.showFinish(run, this.best, names, this.falls);
    if (!this.best || run.time < this.best.time) {
      this.best = run;
      saveBest(run);
    }
  }

  /** Claims fullscreen (if wanted) and the mouse. False if the browser refused the mouse. */
  private async capture(): Promise<boolean> {
    if (this.lockPending) return false;
    this.lockPending = true;
    this.audio.unlock();
    try {
      if (this.settings.fullscreen && !document.fullscreenElement) {
        try {
          await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
          // In fullscreen the browser lets us claim Ctrl+W, which would otherwise
          // close the tab when sliding (Ctrl) while running forward (W).
          await (navigator as { keyboard?: KeyboardLock }).keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyR', 'KeyE']);
        } catch {
          // Fullscreen is a preference, not a requirement.
        }
      }
      if (await this.input.lock()) return true;
      this.menu.setNote('The browser is still releasing the mouse. Wait a second and try again.');
      return false;
    } finally {
      this.lockPending = false;
    }
  }

  private leaveFullscreen(): void {
    (navigator as { keyboard?: KeyboardLock }).keyboard?.unlock?.();
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  }

  private placeAtCheckpoint(fromStart: boolean): void {
    const { checkpoints } = this.level;
    if (fromStart) checkpoints.reset();
    const { spawn } = checkpoints.active;
    this.player.state.reset(spawn.x, spawn.y, spawn.z);
    this.view.reset(this.player.state, spawn.yaw);
    this.accumulator = 0;
  }

  private respawn(fell: boolean): void {
    if (fell) this.falls++;
    this.placeAtCheckpoint(false);
    this.fade = 1;
    this.audio.respawn();
  }

  // -------------------------------------------------------------------- loop

  private readonly frame = (now: number): void => {
    const elapsed = this.lastFrame ? (now - this.lastFrame) / 1000 : 0;
    this.lastFrame = now;
    this.advance(Math.min(elapsed, 0.1));
    this.render();
    this.adaptResolution(elapsed);
  };

  /** Advances the game by real time in whole fixed steps, so physics is frame-rate independent. */
  advance(dt: number): void {
    if (this.phase === 'running') {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT && this.phase === 'running') {
        this.accumulator -= FIXED_DT;
        this.step();
      }
    }
    if (this.phase !== 'paused') this.level.update(dt);
    this.fade = Math.max(0, this.fade - dt * 2.6);

    if (this.phase === 'menu') {
      this.menuTime += dt;
      this.placeMenuCamera();
      return;
    }
    const p = this.player.state;
    const alpha = this.phase === 'running' ? this.accumulator / FIXED_DT : 1;
    if (this.phase === 'paused') return;
    this.view.update(p, this.strafe, alpha, dt);
    this.body.update(p, this.view.yaw, alpha, dt, this.view.motion);
    if (this.phase !== 'running') return;
    this.audio.ambience(Math.hypot(p.speed, p.vy * 0.6), !p.grounded, p.mode === 'slide', p.mode === 'cable');
    this.hud.update(this.runTime, p.flow);
  }

  private step(): void {
    const intent = this.driver ? this.driver(FIXED_DT) : this.input.consume(this.view.yaw);
    if (this.driver) this.view.yaw = intent.yaw;
    this.strafe = intent.strafe;
    const p = this.player.state;
    this.player.step(intent, FIXED_DT);
    this.handleEvents();

    // The clock waits for the first movement, so nobody loses time to the menu.
    if (!this.timing && (p.speed > 0.1 || !p.grounded)) this.timing = true;
    if (this.timing) this.runTime += FIXED_DT;

    if (this.player.hasFallen) {
      this.respawn(true);
      return;
    }
    const { checkpoints, course } = this.level;
    const from = checkpoints.index;
    const reached = checkpoints.update(p);
    if (reached) {
      for (let i = from; i < checkpoints.index; i++) this.splits[i] = this.runTime;
      const bestSplit = this.best?.splits[checkpoints.index - 1];
      this.hud.setProgress(checkpoints.index, checkpoints.count);
      this.hud.showNotice(reached.name, `Checkpoint ${formatTime(this.runTime)}`, bestSplit === undefined ? null : this.runTime - bestSplit);
      this.audio.checkpoint();
    }
    this.hud.setHint(course.hints.find((h) => inside(h.zone, p)) ?? null);
    if (inside(course.finish, p) && checkpoints.index === checkpoints.count - 1) this.finish();
  }

  private handleEvents(): void {
    const { events } = this.player.state;
    for (const e of events) {
      switch (e.type) {
        case 'step':
          this.audio.step(e.speed, e.surface === 'wall');
          break;
        case 'jump':
          this.view.onJump();
          this.audio.jump();
          break;
        case 'land':
          this.view.onLand(e.impact);
          this.audio.land(e.impact);
          break;
        case 'vault':
          this.view.onVault();
          this.audio.grab();
          break;
        case 'mantle':
          if (e.height > 0.6) this.view.onMantle();
          this.audio.grab();
          break;
        case 'slideStart':
        case 'wallStart':
        case 'cableStart':
          this.audio.grab();
          break;
        case 'cableEnd':
          break;
      }
    }
    events.length = 0;
  }

  // --------------------------------------------------------------- rendering

  private placeMenuCamera(): void {
    const { camera } = this.view;
    const t = this.menuTime * 0.09;
    camera.position.set(10.5 + Math.sin(t) * 1.6, 4.1 + Math.sin(t * 1.7) * 0.25, 7.5 + Math.cos(t) * 0.8);
    camera.rotation.set(-0.13, 0.5 + Math.sin(t * 0.8) * 0.035, 0);
    if (camera.fov !== 62) {
      camera.fov = 62;
      camera.updateProjectionMatrix();
    }
  }

  render(): void {
    const speed = this.phase === 'running' ? Math.hypot(this.player.state.speed, this.player.state.vy * 0.5) : 0;
    const blur = Math.min(1, Math.max(0, (speed - 8) / 10)) * 0.085 * (this.settings.reducedMotion ? 0 : 1);
    this.post.render(this.level.scene, this.view.camera, blur, this.fade * 0.85);
  }

  private applySettings(): void {
    this.view.baseFov = this.settings.fov;
    this.view.motion = this.settings.reducedMotion ? 0.12 : 1;
    this.audio.volume = this.settings.volume;
  }

  private readonly resize = (): void => {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const ratio = Math.min(window.devicePixelRatio, 1.5) * this.resolutionScale;
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(width, height, false);
    this.post.setSize(Math.round(width * ratio), Math.round(height * ratio));
    this.view.camera.aspect = width / height;
    this.view.camera.updateProjectionMatrix();
  };

  /** Lowers the internal resolution if the machine cannot hold about 50 fps. */
  private adaptResolution(elapsed: number): void {
    if (this.phase !== 'running' || elapsed > 0.25) return;
    this.slowFrames = elapsed > 0.0205 ? this.slowFrames + 1 : Math.max(0, this.slowFrames - 0.5);
    if (this.slowFrames > 75 && this.resolutionScale > 0.55) {
      this.resolutionScale *= 0.85;
      this.slowFrames = 0;
      if (this.resolutionScale < 0.7) this.level.trafficVisible = false;
      this.resize();
    }
  }

  // ----------------------------------------------------------- browser events

  private readonly onMenuKey = (e: KeyboardEvent): void => {
    if (e.code !== 'Escape' || e.repeat) return;
    if (this.menu.back()) return;
    // Normally Esc releases the pointer lock and that pauses; this covers the rest.
    if (this.phase === 'running') this.pause();
  };

  /** Outside fullscreen, Ctrl+W cannot be intercepted, so at least ask before leaving a run. */
  private readonly onBeforeUnload = (e: BeforeUnloadEvent): void => {
    if (this.phase === 'running' && this.timing) e.preventDefault();
  };

  private readonly onVisibility = (): void => {
    if (document.hidden) this.pause();
  };

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.onMenuKey);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.input.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.level.dispose();
    this.post.dispose();
    this.renderer.dispose();
  }
}
