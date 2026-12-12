import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { CheckpointManager, Checkpoint } from '../world/Checkpoints';
import { Level } from '../world/Level';
import { createBackgroundCity } from '../world/CityGenerator';
import { InputState } from '../player/Input';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { Hands } from '../player/Hands';
import { HUD } from '../ui/HUD';
import { AudioManager } from '../audio/AudioManager';

export type GameMode = 'menu' | 'playing' | 'paused' | 'finished';

const FIXED_DT = 1 / 120;

export interface GameHandlers {
  onFinish: (time: number, best: number) => void;
  onPause: () => void;
  onPointerLockLost: () => void;
}

export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly world = new CollisionWorld();
  readonly checkpoints = new CheckpointManager();
  readonly level: Level;
  readonly player: PlayerController;
  readonly fpCamera: FirstPersonCamera;
  readonly hands: Hands;
  readonly input: InputState;
  readonly hud: HUD;
  readonly audio = new AudioManager();

  private canvas: HTMLCanvasElement;
  private accumulator = 0;
  private lastTs = performance.now();
  private running = false;
  private mode: GameMode = 'menu';
  private runTime = 0;
  private spawn: { position: THREE.Vector3; yaw: number };
  private handlers: GameHandlers;
  private resizeRaf = 0;
  private wasSliding = false;
  private lastFallVy = 0;
  private bestTime = 0;

  constructor(canvas: HTMLCanvasElement, hudRoot: HTMLElement, handlers: GameHandlers) {
    this.canvas = canvas;
    this.handlers = handlers;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.scene.background = new THREE.Color(0xd3e6f3);
    this.scene.fog = new THREE.Fog(0xd3e6f3, 160, 580);

    this.buildLighting();
    createBackgroundCity(this.scene);

    this.level = new Level(this.world, this.checkpoints);
    const build = this.level.build();
    this.scene.add(this.level.group);
    this.spawn = build.spawn;

    this.player = new PlayerController(this.world);
    this.player.teleport(this.spawn.position, this.spawn.yaw);

    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.scene.add(this.fpCamera.camera);
    this.fpCamera.resetTo(this.spawn.position, this.spawn.yaw);

    this.hands = new Hands();
    this.hands.attachTo(this.fpCamera.camera);

    this.input = new InputState(canvas);
    this.input.onUnlock = () => {
      if (this.mode === 'playing') {
        this.mode = 'paused';
        this.handlers.onPointerLockLost();
      }
    };

    this.hud = new HUD(hudRoot);

    this.checkpoints.onActivate = (cp, idx, total) => {
      this.hud.toast(`CHECKPOINT ${idx} / ${total}`);
      this.audio.checkpoint();
    };

    this.bestTime = loadBest();

    window.addEventListener('resize', this.handleResize);
    this.canvas.addEventListener('click', () => {
      if (this.mode === 'playing' && !this.input.locked) this.input.requestLock();
    });
  }

  private buildLighting() {
    const hemi = new THREE.HemisphereLight(0xdfecf7, 0x9aa5b1, 0.65);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.6);
    sun.position.set(150, 220, 80);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const d = 180;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 600;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.02;
    // Shadow camera needs to follow the player for distant sections; we'll update it in render loop.
    this.scene.add(sun);
    (this as any)._sun = sun;
  }

  handleResize = () => {
    cancelAnimationFrame(this.resizeRaf);
    this.resizeRaf = requestAnimationFrame(() => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      this.renderer.setSize(w, h, false);
      this.fpCamera.setAspect(w / h);
    });
  };

  setMode(mode: GameMode) {
    this.mode = mode;
    if (mode === 'playing') this.hud.show();
    else this.hud.hide();
  }

  startRun() {
    this.player.teleport(this.spawn.position, this.spawn.yaw);
    this.fpCamera.resetTo(this.spawn.position, this.spawn.yaw);
    this.checkpoints.reset();
    this.runTime = 0;
    this.audio.setWindLevel(0);
    this.setMode('playing');
    this.input.requestLock();
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.setMode('playing');
    this.input.requestLock();
  }

  pause() {
    if (this.mode === 'playing') {
      this.setMode('paused');
      this.input.releaseLock();
      this.handlers.onPause();
    }
  }

  quitToMenu() {
    this.input.releaseLock();
    this.setMode('menu');
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTs = performance.now();
    requestAnimationFrame(this.frame);
  }

  setSensitivity(v: number) {
    this.input.sensitivity = v;
  }
  setReduceMotion(v: boolean) {
    this.fpCamera.reduceMotion = v;
  }

  getBestTime() { return this.bestTime; }

  private frame = (ts: number) => {
    if (!this.running) return;
    requestAnimationFrame(this.frame);

    const now = ts;
    let dt = (now - this.lastTs) / 1000;
    this.lastTs = now;
    // Cap dt to prevent large steps after tab-blur.
    if (dt > 0.1) dt = 0.1;

    if (this.mode === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= FIXED_DT) {
        this.step(FIXED_DT);
        this.accumulator -= FIXED_DT;
      }
      this.runTime += dt;
    }

    this.fpCamera.update(this.player.state, dt);
    this.hands.update(this.player.state, dt);
    this.hud.setTimer(this.runTime);
    this.hud.setSpeed(this.player.state.speed);
    this.hud.tick(dt);

    // Context hint.
    if (this.mode === 'playing') {
      let hint: string | null = null;
      if (this.player.state.wallRunning) hint = 'SPACE: wall jump';
      else if (!this.player.state.grounded) hint = null;
      this.hud.setContextHint(hint);
    }

    // Shadow camera follows the player loosely.
    const sun = (this as any)._sun as THREE.DirectionalLight;
    if (sun) {
      sun.target.position.set(this.player.position.x, this.player.position.y, this.player.position.z);
      sun.position.set(this.player.position.x + 150, this.player.position.y + 220, this.player.position.z + 80);
      sun.target.updateMatrixWorld();
    }

    this.renderer.render(this.scene, this.fpCamera.camera);
  };

  private step(dt: number) {
    // Pause key handling (edge trigger).
    if (this.input.consumePress('pause')) {
      this.pause();
      return;
    }
    if (this.input.consumePress('restart')) {
      this.respawnToCheckpoint();
      return;
    }

    this.player.update(this.input, dt);

    // Trigger processing (check player's lower AABB).
    const center = new THREE.Vector3(
      this.player.position.x,
      this.player.position.y + this.player.state.height * 0.5,
      this.player.position.z
    );
    const half = new THREE.Vector3(0.4, this.player.state.height * 0.5, 0.4);
    const trig = this.world.triggerAt(center, half);
    if (trig) {
      if (trig.kind === 'checkpoint') {
        this.checkpoints.tryActivate(trig.id);
      } else if (trig.kind === 'finish') {
        this.completeRun();
      }
    }

    // Kill plane / world kill.
    if (this.player.position.y < this.world.killY) {
      this.respawnToCheckpoint();
    }

    // Audio hooks.
    this.audio.tickFootsteps(dt, this.player.state.speed, this.player.state.grounded);
    if (this.player.state.justJumped) this.audio.jump();
    if (this.player.state.justLanded) {
      const vy = Math.abs(this.lastFallVy);
      this.audio.land(Math.min(12, vy));
    }
    // Track falling velocity for landing intensity.
    if (!this.player.state.grounded && this.player.velocity.y < 0) {
      this.lastFallVy = this.player.velocity.y;
    } else if (this.player.state.grounded) {
      this.lastFallVy = 0;
    }

    if (this.player.state.sliding && !this.wasSliding) this.audio.startSliding();
    if (!this.player.state.sliding && this.wasSliding) this.audio.stopSliding();
    this.wasSliding = this.player.state.sliding;

    // Wind swells with speed.
    this.audio.setWindLevel(Math.min(1, Math.max(0, (this.player.state.speed - 7) / 6)));
  }

  private respawnToCheckpoint() {
    const cp = this.checkpoints.current ?? { position: this.spawn.position, yaw: this.spawn.yaw, id: 'start' } as Checkpoint;
    this.player.teleport(cp.position, cp.yaw);
    this.fpCamera.resetTo(cp.position, cp.yaw);
    this.lastFallVy = 0;
    this.hud.toast('RESPAWNED');
  }

  private completeRun() {
    if (this.mode !== 'playing') return;
    this.setMode('finished');
    this.input.releaseLock();
    const best = this.bestTime === 0 ? this.runTime : Math.min(this.bestTime, this.runTime);
    this.bestTime = best;
    saveBest(best);
    this.audio.finish();
    this.handlers.onFinish(this.runTime, best);
  }
}

const BEST_KEY = 'rooftop-flow.best';
function loadBest(): number {
  try {
    const v = parseFloat(localStorage.getItem(BEST_KEY) || '0');
    return isFinite(v) && v > 0 ? v : 0;
  } catch { return 0; }
}
function saveBest(v: number) {
  try { localStorage.setItem(BEST_KEY, String(v)); } catch {}
}
