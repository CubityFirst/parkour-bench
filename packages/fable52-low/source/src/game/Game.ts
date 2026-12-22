/**
 * Owns the renderer, the fixed-timestep loop and the game flow
 * (menu -> playing <-> paused -> finished).
 */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerController } from '../player/PlayerController.ts';
import { PlayerPhysics } from '../player/PlayerPhysics.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { Checkpoints, inside } from '../world/Checkpoints.ts';
import { Level } from '../world/Level.ts';
import type { GameState, Settings } from './GameState.ts';
import { loadBestTime, loadSettings, saveBestTime, saveSettings } from './GameState.ts';

const STEP = 1 / 120;
const MAX_STEPS_PER_FRAME = 10;

export class Game {
  state: GameState = 'menu';
  readonly physics: PlayerPhysics;
  readonly controller: PlayerController;
  readonly checkpoints: Checkpoints;
  readonly level: Level;
  runTime = 0;
  falls = 0;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private rig: FirstPersonCamera;
  private hud: HUD;
  private menu: Menu;
  private audio = new AudioManager();
  private settings: Settings;
  private canvas: HTMLCanvasElement;

  private accumulator = 0;
  private lastFrame = 0;
  private clock = 0;
  private timerRunning = false;
  private prevPos = new THREE.Vector3();
  private renderPos = new THREE.Vector3();
  private stepDistance = 0;
  private fallNoteShown = false;
  private raf = 0;

  constructor(canvas: HTMLCanvasElement, ui: HTMLElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.level = new Level(this.scene, this.renderer);
    this.physics = new PlayerPhysics(this.level.collision);
    this.checkpoints = new Checkpoints(this.level.data);
    this.rig = new FirstPersonCamera(this.scene, window.innerWidth / window.innerHeight);
    this.controller = new PlayerController(canvas);
    this.settings = loadSettings();

    this.hud = new HUD(ui);
    this.menu = new Menu(ui, this.settings, {
      start: () => void this.startRun(),
      resume: () => void this.resume(),
      restart: () => void this.startRun(),
      quit: () => this.toMenu(),
      settingsChanged: (s) => {
        this.applySettings();
        saveSettings(s);
      },
    });
    this.applySettings();

    this.controller.onRestartKey = () => {
      if (this.state === 'playing') this.respawn(false);
    };
    this.controller.onMuteKey = () => {
      this.hud.notify(this.audio.toggleMute() ? 'Sound off' : 'Sound on');
    };

    document.addEventListener('pointerlockchange', this.onLockChange);
    document.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('resize', this.onResize);
    canvas.addEventListener('click', () => {
      if (this.state === 'playing' && !this.controller.locked) void this.controller.requestLock();
    });

    this.resetRun();
    this.toMenu();
    this.lastFrame = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ------------------------------------------------------------------ flow

  private applySettings(): void {
    this.controller.sensitivity = this.settings.sensitivity;
    this.rig.motion = this.settings.reducedMotion ? 0.15 : 1;
  }

  private resetRun(): void {
    this.checkpoints.reset();
    this.runTime = 0;
    this.falls = 0;
    this.timerRunning = false;
    this.fallNoteShown = false;
    this.placeAtSpawn();
    this.hud.setProgress(0, this.checkpoints.total);
    this.hud.setTimer(0);
    this.hud.setHint('');
  }

  private placeAtSpawn(): void {
    const s = this.checkpoints.spawn;
    this.physics.respawn(s.x, s.y, s.z);
    this.controller.setLook(s.yaw, 0);
    this.controller.clearInput();
    this.prevPos.set(s.x, s.y, s.z);
    this.renderPos.copy(this.prevPos);
    this.rig.reset();
    this.accumulator = 0;
    this.stepDistance = 0;
  }

  async startRun(): Promise<void> {
    this.audio.unlock();
    this.resetRun();
    await this.enterPlay();
  }

  async resume(): Promise<void> {
    if (this.state !== 'paused') return;
    this.audio.unlock();
    await this.enterPlay();
  }

  private async enterPlay(): Promise<void> {
    const ok = await this.controller.requestLock();
    if (!ok || !this.controller.locked) {
      // Browsers refuse to re-lock for about a second after Esc.
      this.state = 'paused';
      this.controller.enabled = false;
      this.hud.setVisible(false);
      this.menu.showPause('Mouse capture was blocked by the browser — press Resume again.');
      return;
    }
    this.state = 'playing';
    this.controller.enabled = true;
    this.controller.clearInput();
    this.menu.show('none');
    this.hud.setVisible(true);
    this.lastFrame = performance.now();
  }

  pause(message = ''): void {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    this.controller.enabled = false;
    this.controller.clearInput();
    this.hud.setVisible(false);
    this.menu.showPause(message);
  }

  toMenu(): void {
    this.state = 'menu';
    this.controller.enabled = false;
    this.controller.releaseLock();
    this.hud.setVisible(false);
    this.resetRun();
    this.menu.showMain(loadBestTime());
  }

  private finish(): void {
    this.state = 'finished';
    this.timerRunning = false;
    this.controller.enabled = false;
    this.controller.clearInput();
    const previous = loadBestTime();
    const isRecord = previous === null || this.runTime < previous;
    if (isRecord) saveBestTime(this.runTime);
    this.audio.finish();
    this.hud.setVisible(false);
    this.menu.showFinish(this.runTime, isRecord ? this.runTime : previous!, isRecord, this.falls);
    this.controller.releaseLock();
  }

  private respawn(fell: boolean): void {
    if (fell) this.falls++;
    this.placeAtSpawn();
    this.audio.respawn();
    this.hud.flash();
    if (fell && !this.fallNoteShown) {
      this.fallNoteShown = true;
      this.hud.notify('Back to checkpoint', 'Press R any time to retry a section');
    }
  }

  // ------------------------------------------------------------------ events

  private onLockChange = (): void => {
    if (!this.controller.locked && this.state === 'playing') this.pause();
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Escape') {
      if (this.menu.controlsOpen) this.menu.closeControls();
      // While locked the browser itself releases the pointer, which pauses via onLockChange.
      else if (this.state === 'playing' && !this.controller.locked) this.pause();
    } else if (e.code === 'Enter' && !this.menu.controlsOpen && !(e.target instanceof HTMLButtonElement)) {
      if (this.state === 'menu' || this.state === 'finished') void this.startRun();
      else if (this.state === 'paused') void this.resume();
    }
  };

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.rig.camera.aspect = w / Math.max(h, 1);
    this.rig.camera.updateProjectionMatrix();
  };

  // ------------------------------------------------------------------ loop

  private frame = (now: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min((now - this.lastFrame) / 1000, 0.1);
    this.lastFrame = now;
    this.clock += dt;

    if (this.state === 'playing') {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= STEP && steps < MAX_STEPS_PER_FRAME && this.state === 'playing') {
        this.fixedStep();
        this.accumulator -= STEP;
        steps++;
      }
      if (steps === MAX_STEPS_PER_FRAME) this.accumulator = 0;
    }

    const p = this.physics;
    if (this.state === 'menu') {
      this.updateMenuCamera();
    } else {
      // Interpolate between the last two physics states for smooth motion at any refresh rate.
      const a = this.state === 'playing' ? this.accumulator / STEP : 1;
      this.renderPos.set(
        this.prevPos.x + (p.x - this.prevPos.x) * a,
        this.prevPos.y + (p.y - this.prevPos.y) * a,
        this.prevPos.z + (p.z - this.prevPos.z) * a,
      );
      if (this.state === 'playing') {
        this.rig.update(dt, p, this.renderPos, this.controller.yaw, this.controller.pitch, this.controller.strafe);
      }
    }

    const active = this.state === 'playing';
    this.audio.update(p.horizontalSpeed, p.sliding, p.wallRun !== null, active);
    if (active) {
      this.hud.setTimer(this.runTime);
      this.hud.setSpeed(p.horizontalSpeed);
      this.hud.update(dt);
    }

    this.level.update(this.rig.camera, this.state === 'menu' ? this.rig.camera.position : this.renderPos, this.clock);
    this.renderer.render(this.scene, this.rig.camera);
  };

  private fixedStep(): void {
    const p = this.physics;
    this.prevPos.set(p.x, p.y, p.z);
    const input = this.controller.sample(STEP);
    if (!this.timerRunning && (input.forward !== 0 || input.strafe !== 0 || input.jumpPressed)) {
      this.timerRunning = true;
    }
    const wasGrounded = p.grounded;
    p.step(input, STEP);
    if (this.timerRunning) this.runTime += STEP;

    for (const e of p.events) {
      this.rig.onEvent(e);
      switch (e.type) {
        case 'jump': case 'walljump': this.audio.jump(); break;
        case 'land': this.audio.land(e.value); break;
        case 'slide': this.audio.slideStart(); break;
        case 'vault': case 'mantle': this.audio.vault(); this.controller.consumeVault(); break;
        case 'wallrun': this.audio.footstep(1); break;
      }
    }
    p.events.length = 0;

    // Footsteps by distance travelled (also along walls).
    if ((p.grounded && wasGrounded && !p.sliding) || p.wallRun) {
      this.stepDistance += p.horizontalSpeed * STEP;
      if (this.stepDistance > 2.4) {
        this.stepDistance = 0;
        this.audio.footstep(Math.min(p.horizontalSpeed / 11, 1));
      }
    }

    const cp = this.checkpoints.update(p.x, p.y, p.z);
    if (cp) {
      this.audio.checkpoint();
      this.hud.notify('Checkpoint', cp.name);
      this.hud.setProgress(this.checkpoints.current + 1, this.checkpoints.total);
    }

    let hint = '';
    for (const h of this.level.data.hints) {
      if (inside(h.volume, p.x, p.y, p.z)) { hint = h.text; break; }
    }
    this.hud.setHint(hint);

    if (inside(this.level.data.finish, p.x, p.y, p.z)) {
      this.finish();
    } else if (p.y < this.checkpoints.killY) {
      this.respawn(true);
    }
  }

  /** Slow establishing shot over the start roof while the main menu is open. */
  private updateMenuCamera(): void {
    this.rig.hideBody();
    const cam = this.rig.camera;
    const t = this.clock * 0.05;
    cam.position.set(-15 + Math.sin(t) * 2, 8 + Math.sin(t * 1.7) * 0.5, 2 + Math.cos(t) * 2);
    cam.rotation.set(-0.2, -0.5 + Math.sin(t * 0.8) * 0.04, 0);
    if (cam.fov !== 62) {
      cam.fov = 62;
      cam.updateProjectionMatrix();
    }
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    document.removeEventListener('pointerlockchange', this.onLockChange);
    document.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('resize', this.onResize);
    this.controller.dispose();
    this.level.dispose();
    this.renderer.dispose();
  }

  get domElement(): HTMLCanvasElement {
    return this.canvas;
  }
}
