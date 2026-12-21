import {
  DirectionalLight, FogExp2, HemisphereLight, NeutralToneMapping, PCFShadowMap, Scene, SRGBColorSpace, Vector3, WebGLRenderer,
} from 'three';
import { AudioManager } from '../audio/AudioManager';
import { Input } from '../input/Input';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints } from '../world/Checkpoints';
import { buildLevel } from '../world/Level';
import { LevelView } from '../world/LevelView';
import { createSky, HAZE, SUN_DIR } from '../world/Sky';
import { GameState } from './GameState';

/** The simulation always advances in steps of this length, whatever the display rate. */
const STEP = 1 / 120;
const MAX_FRAME = 0.1;

/** Owns the renderer and the main loop, and connects simulation, view, UI and sound. */
export class Game {
  readonly state = new GameState();
  readonly level = buildLevel();
  readonly player = new PlayerController(this.level.world);
  readonly checkpoints = new Checkpoints(this.level);
  readonly view = new FirstPersonCamera();
  readonly renderer: WebGLRenderer;

  private readonly scene = new Scene();
  private readonly input: Input;
  private readonly audio = new AudioManager();
  private readonly body = new PlayerBody();
  private readonly levelView: LevelView;
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly sun = new DirectionalLight('#fff1dc', 4.1);
  private readonly shadowCentre = new Vector3(1e9, 0, 0);

  private accumulator = 0;
  private last = 0;
  private clock = 0;

  // Lowers the pixel ratio on machines that can't hold the frame rate.
  private pixelRatio = Math.min(window.devicePixelRatio, 2);
  private slowTime = 0;
  private average = 1 / 60;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    // The course doesn't move, so shadows are redrawn only when the covered area shifts.
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.autoClear = false;

    createSky(this.renderer, this.scene);
    this.scene.environmentIntensity = 0.62;
    this.scene.fog = new FogExp2(HAZE, 0.0021);
    this.scene.add(new HemisphereLight('#cfe2fb', '#a3adba', 0.62));
    this.setupSun();
    this.levelView = new LevelView(this.level);
    this.scene.add(this.levelView.group);

    this.input = new Input(canvas);
    this.hud = new HUD(this.checkpoints.total);
    this.menu = new Menu(this.state, {
      start: () => this.startRun(),
      resume: () => this.resume(),
      restartCheckpoint: () => {
        this.respawn();
        this.resume();
      },
      restartRun: () => this.startRun(),
      quit: () => this.toMenu(),
      settingsChanged: () => this.applySettings(),
      click: () => {
        this.audio.start();
        this.audio.click();
      },
    });
    this.wireInput(canvas);
    this.applySettings();
    this.toMenu();
    this.resize();
    window.addEventListener('resize', () => this.resize());
    window.addEventListener('beforeunload', (e) => {
      if (this.state.phase === 'playing') e.preventDefault();
    });
    this.renderer.compile(this.scene, this.view.camera);
    this.renderer.setAnimationLoop((t) => this.frame(t));
  }

  // --- Flow --------------------------------------------------------------------------------

  private wireInput(canvas: HTMLCanvasElement): void {
    this.input.onLook = (dx, dy) => this.view.look(dx, dy, this.state.settings.sensitivity);
    this.input.onRestart = () => {
      if (this.state.phase === 'playing') this.respawn();
    };
    this.input.onLockChange = (locked) => {
      if (locked && this.state.phase === 'paused') this.enterPlay();
      else if (!locked && this.state.phase === 'playing') this.pause();
    };
    this.input.onEscape = () => {
      if (this.state.phase === 'playing') this.pause();
    };
    // If the browser refused the pointer at the start, the next click asks again.
    canvas.addEventListener('click', () => {
      if (this.state.phase === 'playing' && !this.input.locked) this.input.lock();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state.phase === 'playing') this.pause();
    });
  }

  startRun(): void {
    this.state.startRun();
    this.checkpoints.reset();
    this.hud.setProgress(0);
    this.respawn();
    this.audio.start();
    this.enterPlay();
    this.input.lock();
  }

  /** Clears overlays and hands control to the player. */
  private enterPlay(): void {
    this.state.phase = 'playing';
    this.input.clear();
    this.input.active = true;
    this.accumulator = 0;
    this.menu.show(null);
    this.hud.setVisible(true);
  }

  private resume(): void {
    this.audio.start();
    // Play continues once the browser grants the pointer (see onLockChange).
    this.input.lock();
  }

  private pause(): void {
    this.state.phase = 'paused';
    this.input.active = false;
    this.input.clear();
    this.input.unlock();
    this.hud.setVisible(false);
    this.menu.show('pause');
  }

  private toMenu(): void {
    this.state.phase = 'menu';
    this.input.active = false;
    this.input.unlock();
    this.hud.setVisible(false);
    this.menu.show('main');
  }

  private respawn(): void {
    const c = this.checkpoints.current;
    this.player.respawn(c.spawn);
    this.view.reset(c.yaw);
    this.input.clear();
    this.hud.flash();
  }

  private finish(): void {
    const { previous, record } = this.state.finishRun();
    this.state.phase = 'finished';
    this.input.active = false;
    this.input.unlock();
    this.hud.setVisible(false);
    this.menu.showFinish(previous, record);
    this.audio.finish();
  }

  private applySettings(): void {
    const { settings } = this.state;
    this.view.reducedMotion = settings.reducedMotion;
    this.audio.setVolume(settings.volume);
    this.state.saveSettings();
  }

  // --- Loop --------------------------------------------------------------------------------

  private frame(now: number): void {
    const raw = (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(MAX_FRAME, Math.max(0, raw));
    this.clock += dt;
    if (this.state.phase === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= STEP && this.state.phase === 'playing') {
        this.accumulator -= STEP;
        this.step();
      }
      this.adaptResolution(raw);
    }
    this.render(dt);
  }

  /** One fixed simulation step plus everything that must react to it exactly once. */
  step(): void {
    const s = this.player.state;
    this.player.step(this.input.sample(this.view.yaw), STEP);
    this.state.time += STEP;
    if (s.stepSnap !== 0) {
      s.prevPos.y += s.stepSnap;
      this.view.addSnap(s.stepSnap);
      s.stepSnap = 0;
    }
    for (const e of s.events) {
      this.audio.onEvent(e);
      this.view.onEvent(e);
    }
    s.events.length = 0;

    const reached = this.checkpoints.update(s);
    if (reached) {
      const i = this.checkpoints.index - 1;
      this.state.splits[i] = this.state.time;
      const reference = this.state.best?.splits[i];
      this.hud.setProgress(this.checkpoints.index);
      this.hud.notify(reached.name, reference === undefined ? null : this.state.time - reference);
      this.audio.checkpoint();
    }
    if (this.checkpoints.hasFinished(s)) {
      this.finish();
    } else if (this.checkpoints.hasFallen(s)) {
      this.state.falls++;
      this.audio.fall();
      this.respawn();
    }
  }

  render(dt: number): void {
    const { camera } = this.view;
    const s = this.player.state;
    const inMenu = this.state.phase === 'menu';
    if (inMenu) {
      const t = this.clock * 0.06;
      camera.position.set(-15 + Math.sin(t) * 3, 9.5 + Math.sin(t * 0.7), 26 + Math.cos(t) * 2);
      camera.lookAt(30 + Math.sin(t * 0.8) * 8, -9, -95);
    } else if (this.state.phase !== 'paused') {
      const strafe = this.state.phase === 'playing' ? this.input.strafe : 0;
      this.view.update(s, Math.min(1, this.accumulator / STEP), strafe, dt);
    }
    if (this.state.phase === 'playing') {
      this.hud.setTime(this.state.time);
      const { x, z } = s.pos;
      this.hud.setHint(this.level.hints.find((h) => x > h.minX && x < h.maxX && z > h.minZ && z < h.maxZ) ?? null);
    }
    this.audio.update(s, this.state.phase === 'playing');
    this.levelView.update(this.clock, camera.position);
    this.moveSun(camera.position);

    this.renderer.clear();
    this.renderer.render(this.scene, camera);
    if (!inMenu) {
      this.body.update(s, camera, this.view.yaw, this.view.stridePhase, this.state.phase === 'paused' ? 0 : dt);
      this.renderer.clearDepth();
      this.renderer.render(this.body.scene, camera);
    }
  }

  // --- Rendering helpers -------------------------------------------------------------------

  private setupSun(): void {
    const { shadow } = this.sun;
    this.sun.castShadow = true;
    const size = Math.min(4096, this.renderer.capabilities.maxTextureSize);
    shadow.mapSize.set(size, size);
    const r = 72;
    Object.assign(shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 10, far: 330 });
    shadow.camera.updateProjectionMatrix();
    shadow.normalBias = 0.03;
    shadow.bias = -0.0002;
    shadow.radius = 1.6;
    this.scene.add(this.sun, this.sun.target);
  }

  /** Keeps the shadow area around (and mostly ahead of) the player, moving it in coarse steps. */
  private moveSun(eye: Vector3): void {
    const ahead = new Vector3(0, 0, -1).applyQuaternion(this.view.camera.quaternion).setY(0).normalize().multiplyScalar(30).add(eye);
    if (ahead.distanceToSquared(this.shadowCentre) < 12 * 12) return;
    this.shadowCentre.copy(ahead);
    this.sun.target.position.copy(ahead);
    this.sun.position.copy(ahead).addScaledVector(SUN_DIR, 170);
    this.sun.target.updateMatrixWorld();
    this.renderer.shadowMap.needsUpdate = true;
  }

  private adaptResolution(raw: number): void {
    if (raw > 0.25) return;
    this.average += (raw - this.average) * 0.05;
    this.slowTime = this.average > 1 / 48 ? this.slowTime + raw : 0;
    if (this.slowTime > 1.5 && this.pixelRatio > 0.75) {
      this.pixelRatio = Math.max(0.75, this.pixelRatio * 0.8);
      this.slowTime = 0;
      this.resize();
    }
  }

  private resize(): void {
    const w = window.innerWidth, h = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(w, h, false);
    this.view.camera.aspect = w / h;
    this.view.camera.updateProjectionMatrix();
  }

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    this.input.unlock();
    this.renderer.dispose();
  }
}
