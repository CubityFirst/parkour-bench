import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { FIXED_DT, MOVE } from '../player/MovementConfig';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController, type InputFrame } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { Level } from '../world/Level';
import { insideZone, type CheckpointDef } from '../world/LevelData';
import { formatTime, loadBestTime, loadSettings, RunState, saveBestTime, saveSettings, type Phase, type Settings } from './GameState';
import { Input } from './Input';

const MAX_STEPS_PER_FRAME = 10;

/** Render quality tiers, best last. The game steps down automatically if frames run slow. */
const QUALITY = [
  { pixelRatio: 1, shadowMap: 1024 },
  { pixelRatio: 1.25, shadowMap: 2048 },
  { pixelRatio: 1.75, shadowMap: 4096 },
];

/**
 * Top-level orchestration: owns the renderer and the fixed-timestep loop and wires
 * input -> player simulation -> camera / audio / HUD. Simulation runs at 120 Hz and
 * rendering interpolates between the last two physics states.
 */
export class Game {
  phase: Phase = 'menu';

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly level: Level;
  private readonly player: PlayerController;
  private readonly rig: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly input: Input;
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly checkpoints: Checkpoints;
  private readonly run = new RunState();
  private settings: Settings;
  private bestTime: number | null;

  private accumulator = 0;
  private lastFrame = 0;
  private rafId = 0;
  private menuClock = 0;
  private lockRetries = 0;
  private wantsLock = false;
  private quality = QUALITY.length - 1;
  private frameAverage = 16;
  private slowTime = 0;
  /** When set (automated checks only), the frame loop renders but does not advance the simulation. */
  debugManual = false;
  private readonly prev = new THREE.Vector3();
  private readonly curr = new THREE.Vector3();
  private readonly view = new THREE.Vector3();
  private readonly orbitTarget = new THREE.Vector3();

  constructor(private readonly canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    if (this.renderer.capabilities.maxTextureSize < 8192) this.quality = 1;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].pixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap; // soft-filtered PCF
    this.renderer.toneMapping = THREE.NeutralToneMapping; // keeps the reds saturated and the whites clean
    this.renderer.toneMappingExposure = 1.0;
    this.renderer.autoClear = false;
    this.renderer.info.autoReset = false;

    this.settings = loadSettings();
    this.bestTime = loadBestTime();

    this.level = new Level(this.scene, this.renderer);
    this.level.setShadowMapSize(QUALITY[this.quality].shadowMap);
    this.checkpoints = new Checkpoints(this.level.data.checkpoints);
    this.player = new PlayerController(this.level.collision);
    this.rig = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.body = new PlayerBody();
    this.body.worldGroup.visible = false;
    this.scene.add(this.body.worldGroup);

    this.input = new Input(canvas);
    this.input.onRestartCheckpoint = () => {
      if (this.phase === 'playing') this.respawn(false);
    };

    this.hud = new HUD(uiRoot, this.level.data.checkpoints.length);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.respawn(false);
        this.resume();
      },
      onRestartRun: () => this.startRun(),
      onQuit: () => this.toMenu(),
      onSettings: (s) => this.applySettings(s, true),
      onFullscreen: () => this.toggleFullscreen(),
      onUiSound: () => {
        this.audio.unlock();
        this.audio.ui();
      },
    });
    this.applySettings(this.settings, false);
    this.menu.setBest(this.bestTime);
    this.menu.show('main');

    this.placeAtCheckpoint(this.checkpoints.active);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    canvas.addEventListener('click', this.onCanvasClick);
    window.addEventListener('beforeunload', this.onBeforeUnload);
    window.addEventListener('keydown', this.onKeyDown);
  }

  start(): void {
    this.lastFrame = performance.now();
    this.rafId = requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------- flow

  /** Begins a fresh run from the first checkpoint. */
  startRun(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.run.reset();
    this.level.setActiveCheckpoint(0);
    this.placeAtCheckpoint(this.checkpoints.active);
    this.updateProgress();
    this.enterPlaying();
    this.requestLock();
  }

  private enterPlaying(): void {
    this.phase = 'playing';
    this.menu.show('none');
    this.menu.setPauseNote('');
    this.hud.setVisible(true);
    this.input.enabled = true;
    this.input.clear();
    this.body.worldGroup.visible = true;
    this.accumulator = 0;
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.enabled = false;
    this.input.clear();
    this.audio.setActive(false);
    this.menu.show('pause');
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    this.audio.unlock();
    this.enterPlaying();
    this.requestLock();
  }

  private toMenu(): void {
    this.phase = 'menu';
    this.wantsLock = false;
    this.input.enabled = false;
    this.audio.setActive(false);
    this.hud.setVisible(false);
    this.body.worldGroup.visible = false;
    this.menu.setBest(this.bestTime);
    this.menu.show('main');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private finish(): void {
    this.phase = 'finished';
    this.wantsLock = false;
    this.input.enabled = false;
    this.audio.setActive(false);
    this.audio.finish();
    const time = this.run.time;
    const previousBest = this.bestTime;
    const isNewBest = previousBest === null || time < previousBest;
    if (isNewBest) {
      this.bestTime = time;
      saveBestTime(time);
    }
    this.menu.setFinish({
      time,
      best: this.bestTime ?? time,
      previousBest,
      isNewBest,
      falls: this.run.falls,
      topSpeed: this.run.topSpeed,
    });
    this.hud.setVisible(false);
    this.body.worldGroup.visible = false;
    this.menu.show('finish');
    this.menuClock = 0;
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Puts the runner back on the active checkpoint with all motion cleared. */
  private respawn(fell: boolean): void {
    if (fell) {
      this.run.falls++;
      this.audio.fall();
    }
    this.placeAtCheckpoint(this.checkpoints.active);
    this.hud.flashScreen();
  }

  private placeAtCheckpoint(cp: CheckpointDef): void {
    this.player.reset(cp.x, cp.y, cp.z);
    this.input.setLook(cp.yaw, 0);
    this.rig.reset();
    const b = this.player.body;
    this.prev.set(b.x, b.y, b.z);
    this.curr.copy(this.prev);
  }

  private updateProgress(): void {
    const index = this.checkpoints.active.index;
    const sections = this.level.data.sections;
    let name = sections[0].name;
    for (const s of sections) if (index >= s.fromCheckpoint) name = s.name;
    this.hud.setProgress(index, name);
  }

  // ------------------------------------------------------- pointer lock

  private requestLock(): void {
    this.wantsLock = true;
    this.lockRetries = 0;
    this.tryLock();
  }

  private tryLock(): void {
    if (!this.wantsLock || document.pointerLockElement === this.canvas) return;
    try {
      const result = this.canvas.requestPointerLock() as unknown;
      if (result instanceof Promise) result.catch(() => this.onPointerLockError());
    } catch {
      this.onPointerLockError();
    }
  }

  private readonly onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.canvas;
    this.hud.setLockNote(false);
    if (locked) {
      this.lockRetries = 0;
      return;
    }
    // Losing the lock (Esc, alt-tab) pauses the run.
    if (this.phase === 'playing') {
      this.wantsLock = false;
      this.pause();
    }
  };

  private readonly onPointerLockError = (): void => {
    if (!this.wantsLock || this.phase !== 'playing') return;
    // Browsers refuse to re-lock for a moment after Esc; retry briefly, then ask for a click.
    if (this.lockRetries < 4) {
      this.lockRetries++;
      window.setTimeout(() => this.tryLock(), 320);
    } else {
      this.hud.setLockNote(true);
    }
  };

  private readonly onCanvasClick = (): void => {
    if (this.phase === 'playing' && document.pointerLockElement !== this.canvas) {
      this.requestLock();
    }
  };

  private readonly onKeyDown = (e: KeyboardEvent): void => {
    // Esc while the mouse is not captured (lock refused or simulated) still pauses.
    if (e.code === 'Escape' && this.phase === 'playing' && document.pointerLockElement !== this.canvas) {
      this.pause();
    } else if (e.code === 'Enter' && this.phase === 'finished') {
      this.startRun();
    }
  };

  private readonly onBeforeUnload = (e: BeforeUnloadEvent): void => {
    // Ctrl+W is one slip away from "slide forward": confirm before closing mid-run.
    if (this.phase === 'playing' && this.run.started) e.preventDefault();
  };

  private toggleFullscreen(): void {
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    const root = document.documentElement;
    void root
      .requestFullscreen()
      .then(() => {
        // In fullscreen the browser lets us keep Ctrl+W / Esc for the game where supported.
        const keyboard = (navigator as Navigator & { keyboard?: { lock?: (keys?: string[]) => Promise<void> } }).keyboard;
        void keyboard?.lock?.(['KeyW', 'KeyT', 'KeyN', 'KeyR', 'KeyD', 'KeyS', 'KeyE', 'KeyC']).catch(() => undefined);
      })
      .catch(() => undefined);
  }

  // ----------------------------------------------------------- settings

  private applySettings(s: Settings, persist: boolean): void {
    this.settings = { ...s };
    this.input.sensitivity = s.sensitivity;
    this.input.autoSprint = s.autoSprint;
    this.rig.motionScale = s.reducedMotion ? 0.22 : 1;
    this.audio.setVolume(s.volume);
    if (persist) saveSettings(this.settings);
  }

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, QUALITY[this.quality].pixelRatio));
    this.renderer.setSize(w, h, false);
    this.rig.setAspect(w / Math.max(1, h));
  };

  // --------------------------------------------------------- simulation

  /** One 120 Hz step of the whole game simulation. */
  private fixedStep(frame: InputFrame): void {
    const b = this.player.body;
    this.prev.set(b.x, b.y, b.z);

    if (!this.run.started && (frame.moveX !== 0 || frame.moveZ !== 0 || frame.jumpPressed)) this.run.started = true;
    if (this.run.started) this.run.time += FIXED_DT;

    this.player.step(frame, FIXED_DT);
    this.curr.set(b.x, b.y, b.z);
    this.run.topSpeed = Math.max(this.run.topSpeed, this.player.horizontalSpeed);

    for (const e of this.player.events) {
      switch (e.type) {
        case 'jump':
          this.audio.jump();
          this.rig.onJump();
          break;
        case 'land':
          this.audio.land(e.impact);
          this.rig.onLand(e.impact);
          break;
        case 'slideStart':
          this.audio.slideStart();
          break;
        case 'wallRunStart':
          this.audio.wallContact();
          break;
        case 'wallJump':
          this.audio.jump();
          this.rig.onJump();
          break;
        case 'vault':
        case 'climb':
          this.audio.vault();
          break;
        case 'footstep':
          this.audio.footstep(e.sprint);
          break;
      }
    }
    this.player.events.length = 0;

    const reached = this.checkpoints.update(b.x, b.y + 0.9, b.z);
    if (reached) {
      this.level.setActiveCheckpoint(reached.index);
      this.updateProgress();
      this.audio.checkpoint();
      this.hud.showToast('CHECKPOINT', `${reached.name} · ${formatTime(this.run.time)}`);
    }

    if (insideZone(this.level.data.finish, b.x, b.y + 0.9, b.z)) {
      this.finish();
      return;
    }
    if (b.y < this.level.data.killY) this.respawn(true);
  }

  private currentHint(): string {
    // Authored tutorial text wins; elsewhere fall back to the contextual vault / climb prompt.
    const b = this.player.body;
    for (const h of this.level.data.hints) {
      if (insideZone(h.zone, b.x, b.y + 0.9, b.z)) return h.text;
    }
    if (this.player.hint === 'vault') return 'Press E to vault';
    if (this.player.hint === 'climb') return 'Press E to climb';
    return '';
  }

  // -------------------------------------------------------------- frame

  private readonly frame = (now: number): void => {
    this.rafId = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, Math.max(0, (now - this.lastFrame) / 1000));
    this.lastFrame = now;

    if (this.phase === 'playing' && !this.debugManual) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME && this.phase === 'playing') {
        this.fixedStep(this.input.sample());
        this.accumulator -= FIXED_DT;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0; // drop time rather than spiral
      this.watchPerformance(dt);
    }
    this.render(dt);
  };

  /** Steps render quality down (never back up) when frames stay slow for a while. */
  private watchPerformance(dt: number): void {
    this.frameAverage += (dt * 1000 - this.frameAverage) * 0.05;
    this.slowTime = this.frameAverage > 24 ? this.slowTime + dt : Math.max(0, this.slowTime - dt);
    if (this.slowTime > 2.5 && this.quality > 0) {
      this.quality--;
      this.slowTime = 0;
      this.frameAverage = 16;
      this.level.setShadowMapSize(QUALITY[this.quality].shadowMap);
      this.onResize();
    }
  }

  private render(dt: number): void {
    const camera = this.rig.camera;
    const firstPerson = this.phase === 'playing' || this.phase === 'paused';

    if (firstPerson) {
      const alpha = this.phase === 'playing' ? Math.min(1, this.accumulator / FIXED_DT) : 1;
      this.view.lerpVectors(this.prev, this.curr, alpha);
      const frameDt = this.phase === 'playing' ? dt : 0;
      const strafe = this.strafeInput();
      this.rig.update(frameDt, this.player, this.view.x, this.view.y, this.view.z, this.input.yaw, this.input.pitch, strafe);
      this.body.update(frameDt, this.player, camera, this.view.x, this.view.y, this.view.z, this.input.yaw);
      this.level.update(frameDt, this.view, camera.position);

      if (this.phase === 'playing') {
        const speed = this.player.horizontalSpeed;
        this.audio.updateContinuous(speed, !this.player.grounded, this.player.state === 'slide');
        this.hud.setTime(this.run.time);
        this.hud.setSpeed(speed);
        this.hud.setHint(this.currentHint());
        this.hud.update(dt);
      }
    } else {
      this.menuClock += dt;
      this.orbitCamera(camera);
      this.level.update(dt, this.orbitTarget, camera.position);
    }

    this.renderer.info.reset();
    this.renderer.clear();
    this.renderer.render(this.scene, camera);
    if (firstPerson) {
      this.renderer.clearDepth();
      this.renderer.render(this.body.overlayScene, camera);
    }
  }

  private strafeInput(): number {
    const b = this.player.body;
    // Lateral velocity relative to the view, normalised: leans follow real motion.
    const rightX = Math.cos(this.input.yaw);
    const rightZ = -Math.sin(this.input.yaw);
    if (!this.player.grounded) return 0;
    return Math.max(-1, Math.min(1, (b.vx * rightX + b.vz * rightZ) / MOVE.walkSpeed));
  }

  /** Slow cinematic camera for the menu and the finish screen. */
  private orbitCamera(camera: THREE.PerspectiveCamera): void {
    const t = this.menuClock;
    if (this.phase === 'finished') {
      const gate = this.level.data.finishGate;
      this.orbitTarget.set(gate.x - 4, gate.y + 2.6, (gate.z0 + gate.z1) / 2);
      const a = Math.PI * 0.82 + t * 0.12;
      camera.position.set(this.orbitTarget.x + Math.cos(a) * 21, this.orbitTarget.y + 5.5, this.orbitTarget.z + Math.sin(a) * 21);
    } else {
      this.orbitTarget.set(30, 58, -96);
      const a = -Math.PI * 0.62 + Math.sin(t * 0.045) * 0.5;
      const radius = 86;
      camera.position.set(this.orbitTarget.x + Math.cos(a) * radius, 79 + Math.sin(t * 0.08) * 2.5, this.orbitTarget.z - Math.sin(a) * radius);
    }
    camera.up.set(0, 1, 0);
    camera.lookAt(this.orbitTarget);
    if (Math.abs(camera.fov - 58) > 0.01) {
      camera.fov = 58;
      camera.updateProjectionMatrix();
    }
  }

  // -------------------------------------------------------------- debug

  /**
   * Hooks for automated checks (enabled with ?debug): advance the simulation
   * deterministically with supplied input instead of real devices.
   */
  debugStep(frame: InputFrame, pitch = 0): void {
    if (this.phase !== 'playing') return;
    this.input.setLook(frame.yaw, pitch);
    this.fixedStep(frame);
    this.accumulator = 0;
  }

  debugTeleport(x: number, y: number, z: number, yaw = 0, pitch = 0): void {
    this.player.reset(x, y, z);
    this.input.setLook(yaw, pitch);
    this.prev.set(x, this.player.body.y, z);
    this.curr.copy(this.prev);
  }

  debugState(): Record<string, unknown> {
    const b = this.player.body;
    return {
      phase: this.phase,
      state: this.player.state,
      x: b.x,
      y: b.y,
      z: b.z,
      speed: this.player.horizontalSpeed,
      time: this.run.time,
      falls: this.run.falls,
      checkpoint: this.checkpoints.active.index,
      menu: this.menu.screen,
      yaw: this.input.yaw,
      pitch: this.input.pitch,
      quality: this.quality,
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('pointerlockerror', this.onPointerLockError);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    window.removeEventListener('beforeunload', this.onBeforeUnload);
    window.removeEventListener('keydown', this.onKeyDown);
    this.input.dispose();
    this.audio.dispose();
    this.body.dispose();
    this.level.dispose();
    this.renderer.dispose();
  }
}
