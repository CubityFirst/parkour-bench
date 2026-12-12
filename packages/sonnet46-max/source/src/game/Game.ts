import * as THREE from 'three';
import { GameState } from './GameState';
import { CollisionWorld } from '../world/CollisionWorld';
import { CheckpointSystem } from '../world/Checkpoints';
import { buildLevel } from '../world/Level';
import { PlayerController } from '../player/PlayerController';
import { PlayerPhysics } from '../player/PlayerPhysics';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

const FIXED_DT = 1 / 60;
const FALL_DEATH_Y = -20;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private state = new GameState();
  private collision = new CollisionWorld();
  private checkpoints = new CheckpointSystem();
  private controller = new PlayerController();
  private audio = new AudioManager();
  private fpsCam = new FirstPersonCamera();
  private physics: PlayerPhysics;
  private hud: HUD;
  private menu: Menu;
  private uiRoot: HTMLElement;

  private rafId = 0;
  private lastTime = 0;
  private accumulator = 0;
  private locked = false;

  constructor(canvas: HTMLCanvasElement, uiRoot: HTMLElement) {
    this.uiRoot = uiRoot;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Build level
    buildLevel(this.scene, this.collision, this.checkpoints);

    // Player
    this.physics = new PlayerPhysics(this.collision, this.audio);
    this.physics.respawn(this.checkpoints.getSpawn(0));

    // UI
    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.state);

    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLock);

    this.menu.show(() => this.startGame());
  }

  private startGame() {
    this.state.phase = 'playing';
    this.state.elapsedMs = 0;
    this.state.checkpointIndex = 0;
    this.physics.respawn(this.checkpoints.getSpawn(0));
    this.fpsCam.yaw = 0; this.fpsCam.pitch = -0.1;
    this.hud.showHUD(true);
    this.hud.setHint('WASD to move · SHIFT to sprint · SPACE to jump');
    canvas_ref.requestPointerLock();
    this.startLoop();
  }

  private startLoop() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.lastTime = performance.now();
    this.loop();
  }

  private loop = () => {
    this.rafId = requestAnimationFrame(this.loop);
    const now = performance.now();
    let frame = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (frame > 0.1) frame = 0.1;

    if (this.state.phase === 'playing') {
      this.accumulator += frame;
      while (this.accumulator >= FIXED_DT) {
        this.fixedUpdate(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }
      this.state.elapsedMs += frame * 1000;
      this.hud.updateTimer(this.state.elapsedMs, this.state);
      this.hud.update(frame);
    }

    this.renderer.render(this.scene, this.fpsCam.camera);
  };

  private fixedUpdate(dt: number) {
    this.controller.update(dt);
    const input = this.controller.state;

    // Mouse look (only when locked)
    if (this.locked) {
      const { dx, dy } = this.controller.consumeMouseDelta();
      this.fpsCam.look(dx, dy, this.state.settings.mouseSensitivity);
    } else {
      this.controller.consumeMouseDelta();
    }

    // Pause
    if (input.pause) {
      this.pause();
      return;
    }

    // Restart
    if (input.restart) {
      this.respawnAtCheckpoint();
      return;
    }

    const { landed, hardLand } = this.physics.update(input, this.fpsCam, dt);
    if (landed) this.audio.land(hardLand);

    // State hint
    this.hud.setStateLabel(
      this.physics.moveState === 'wallrun' ? 'WALL RUN' :
      this.physics.moveState === 'sliding' ? 'SLIDE' :
      this.physics.moveState === 'vaulting' ? 'VAULT' : ''
    );

    // Checkpoint / finish
    const { reachedCheckpoint, reachedFinish } = this.checkpoints.checkPlayer(
      this.physics.pos, this.state.checkpointIndex
    );
    if (reachedCheckpoint !== null) {
      this.state.checkpointIndex = reachedCheckpoint;
      this.hud.notifyCheckpoint();
      this.audio.checkpoint();
    }
    if (reachedFinish && this.state.phase === 'playing') {
      this.onFinish();
    }

    // Fall death
    if (this.physics.pos.y < FALL_DEATH_Y) {
      this.respawnAtCheckpoint();
    }
  }

  private respawnAtCheckpoint() {
    this.hud.flashDeath();
    this.physics.respawn(this.checkpoints.getSpawn(this.state.checkpointIndex));
    this.audio.land(true);
  }

  private onFinish() {
    this.state.phase = 'finished';
    if (this.state.bestMs === null || this.state.elapsedMs < this.state.bestMs) {
      this.state.saveBest();
    }
    this.audio.finish();
    document.exitPointerLock();
    this.hud.showHUD(false);
    this.hud.showFinish(
      this.state,
      () => { this.hud.hideFinish(); this.startGame(); },
      () => { this.hud.hideFinish(); this.showMainMenu(); }
    );
  }

  private pause() {
    this.state.phase = 'paused';
    document.exitPointerLock();
    this.hud.showPause(
      true,
      () => { this.resume(); },
      () => { this.hud.showPause(false, () => {}, () => {}); this.showMainMenu(); }
    );
  }

  private resume() {
    this.state.phase = 'playing';
    this.hud.showPause(false, () => {}, () => {});
    canvas_ref.requestPointerLock();
  }

  private showMainMenu() {
    this.state.phase = 'menu';
    this.hud.showHUD(false);
    if (this.rafId) cancelAnimationFrame(this.rafId);
    this.menu.show(() => this.startGame());
  }

  private onPointerLock = () => {
    this.locked = document.pointerLockElement === canvas_ref;
  };

  private onResize = () => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.fpsCam.resize();
  };

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('pointerlockchange', this.onPointerLock);
    this.controller.destroy();
    this.renderer.dispose();
  }
}

// canvas reference needed for pointer lock — set by main.ts
let canvas_ref: HTMLCanvasElement;
export function setCanvasRef(c: HTMLCanvasElement) { canvas_ref = c; }
