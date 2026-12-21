/** Wires simulation, rendering, UI and audio together and owns the fixed-step loop. */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { MOVE } from '../config.ts';
import { Input } from '../core/Input.ts';
import { clamp, vec3 } from '../core/math.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerBody } from '../player/PlayerBody.ts';
import { PlayerController } from '../player/PlayerController.ts';
import type { Intent, PlayerEvent } from '../player/types.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { Checkpoints, inside } from '../world/Checkpoints.ts';
import { CityGenerator } from '../world/CityGenerator.ts';
import { CollisionWorld } from '../world/CollisionWorld.ts';
import { Environment } from '../world/Environment.ts';
import { buildLevel } from '../world/Level.ts';
import { LevelView } from '../world/LevelView.ts';
import { formatTime, loadBest, loadSettings, saveBest, saveSettings, type Phase, type Settings } from './GameState.ts';

export class Game {
  phase: Phase = 'menu';
  time = 0;
  readonly level = buildLevel();
  readonly player: PlayerController;
  readonly checkpoints = new Checkpoints(this.level);
  readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly view = new FirstPersonCamera();
  private readonly body: PlayerBody;
  private readonly environment: Environment;
  private readonly levelView: LevelView;
  private readonly city: CityGenerator;
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly input: Input;
  private settings: Settings = loadSettings();
  private accumulator = 0;
  private last = 0;
  private clock = 0;
  private readonly prevPos = vec3();
  private readonly renderPos = vec3();
  private hint: string | null = null;
  private frameEvents: PlayerEvent[] = [];
  private readonly listeners = new AbortController();
  private disposed = false;

  constructor(container: HTMLElement, uiRoot: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(this.renderer.domElement);

    const world = new CollisionWorld(this.level.solids);
    this.player = new PlayerController(world, this.level.ziplines);
    this.environment = new Environment(this.renderer, this.scene);
    this.levelView = new LevelView(this.scene, this.level);
    this.city = new CityGenerator(this.scene, this.level);
    this.body = new PlayerBody(this.view.camera);
    this.scene.add(this.view.camera);

    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      start: () => this.startRun(),
      resume: () => this.resume(),
      restartCheckpoint: () => { this.respawn(); this.resume(); },
      quit: () => this.toMenu(),
      settings: (s) => this.applySettings(s),
    });
    this.input = new Input(this.renderer.domElement, {
      look: (dx, dy) => this.look(dx, dy),
      restartCheckpoint: () => { if (this.phase === 'playing') this.respawn(); },
      pause: () => this.pause(),
      lockLost: () => this.pause(),
    });
    const { signal } = this.listeners;
    window.addEventListener('resize', () => this.resize(), { signal });
    window.addEventListener('keydown', (e) => {
      // Esc / P also leave the pause screen
      if (this.phase === 'paused' && !e.defaultPrevented && !e.repeat && e.code === 'KeyP') this.resume();
    }, { signal });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.pause(); }, { signal });
    this.resize();
    this.applySettings(this.settings);
    this.toMenu();
    this.renderer.setAnimationLoop((t) => this.frame(t));
  }

  /** Stops the loop and releases listeners, DOM nodes, audio and GPU resources. */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.phase = 'menu';
    this.renderer.setAnimationLoop(null);
    this.listeners.abort();
    this.input.active = false;
    this.input.unlock();
    this.input.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.body.dispose();
    this.levelView.dispose();
    this.city.dispose();
    this.environment.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  startRun(): void {
    this.time = 0;
    this.checkpoints.reset();
    this.player.respawn(this.level.start.pos, this.level.start.yaw);
    this.resetView();
    this.audio.unlock();
    this.hud.reset();
    this.hud.notify('Deliver to the signal mast', 'Follow the red');
    this.resume();
  }

  resume(): void {
    this.phase = 'playing';
    this.input.clear();
    this.input.active = true;
    this.input.lock();
    this.menu.hide();
    this.hud.show(true);
    this.audio.resume();
    this.accumulator = 0;
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.active = false;
    this.input.clear();
    this.input.unlock();
    this.audio.suspend();
    this.menu.showPause();
  }

  private toMenu(): void {
    this.phase = 'menu';
    this.input.active = false;
    this.input.unlock();
    this.audio.suspend();
    this.checkpoints.reset();
    this.player.respawn(this.level.start.pos, this.level.start.yaw);
    this.resetView();
    this.hud.show(false);
    this.menu.showMain(loadBest());
  }

  private finish(): void {
    this.phase = 'finished';
    this.input.active = false;
    this.input.unlock();
    const previous = loadBest();
    const isRecord = previous === null || this.time < previous;
    if (isRecord) saveBest(this.time);
    this.audio.finish();
    this.hud.show(false);
    this.menu.showFinish(this.time, isRecord ? this.time : previous, isRecord);
  }

  private respawn(): void {
    const c = this.checkpoints.current;
    this.player.respawn(c.spawn, c.yaw);
    this.resetView();
    this.input.clearEdges();
    this.hud.flash();
  }

  private resetView(): void {
    Object.assign(this.prevPos, this.player.pos);
    this.frameEvents = [];
    this.view.reset();
  }

  private applySettings(s: Settings): void {
    this.settings = s;
    saveSettings(s);
    this.audio.setVolume(s.volume);
    document.body.classList.toggle('reduced-motion', s.reducedMotion);
  }

  private look(dx: number, dy: number): void {
    const k = 0.0022 * this.settings.sensitivity;
    this.player.yaw -= dx * k;
    this.player.pitch = clamp(this.player.pitch - dy * k, -1.5, 1.5);
  }

  /** One fixed simulation step. Public so tests can drive the game deterministically. */
  step(intent: Intent): void {
    if (this.phase !== 'playing') return;
    Object.assign(this.prevPos, this.player.pos);
    this.player.update(intent);
    this.time += MOVE.step;
    for (const e of this.player.events) {
      this.audio.handle(e);
      this.frameEvents.push(e);
    }
    this.player.events.length = 0;

    const reached = this.checkpoints.update(this.player.pos);
    if (reached) {
      this.hud.notify('Checkpoint', `${reached.name} — ${formatTime(this.time)}`);
      this.audio.checkpoint();
    }
    if (inside(this.player.pos, this.level.finish.min, this.level.finish.max)) this.finish();
    else if (this.checkpoints.fellOff(this.player.pos)) this.respawn();
  }

  private frame(now: number): void {
    const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : 0;
    this.last = now;
    this.clock += dt;

    if (this.phase === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= MOVE.step && this.phase === 'playing') {
        this.step(this.input.consume());
        this.accumulator -= MOVE.step;
      }
    }
    this.render(dt);
  }

  private render(dt: number): void {
    const alpha = this.phase === 'playing' ? this.accumulator / MOVE.step : 1;
    const p = this.player.pos;
    this.renderPos.x = this.prevPos.x + (p.x - this.prevPos.x) * alpha;
    this.renderPos.y = this.prevPos.y + (p.y - this.prevPos.y) * alpha;
    this.renderPos.z = this.prevPos.z + (p.z - this.prevPos.z) * alpha;
    const animDt = this.phase === 'paused' ? 0 : dt;

    this.view.update(this.player, this.renderPos, animDt, this.frameEvents, this.settings.reducedMotion);
    this.body.update(this.player, animDt, this.frameEvents, this.settings.reducedMotion);
    this.body.setVisible(this.phase === 'playing' || this.phase === 'paused');
    this.frameEvents = [];
    this.environment.update(this.renderPos, this.clock);
    this.levelView.update(this.clock, this.checkpoints.current.id);
    this.city.update(this.clock);
    this.audio.update(this.phase === 'playing' ? this.player.speed : 0, this.player.state, dt);

    if (this.phase === 'playing') {
      this.hud.setTime(this.time);
      this.hud.setSpeed(this.player.speed);
      const hint = this.level.hints.find((h) => inside(p, h.min, h.max))?.text ?? null;
      if (hint !== this.hint) { this.hint = hint; this.hud.setHint(hint); }
    } else if (this.phase === 'menu') {
      this.hint = null;
    }
    this.renderer.render(this.scene, this.view.camera);
  }

  private resize(): void {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.view.resize(window.innerWidth / window.innerHeight);
  }
}
