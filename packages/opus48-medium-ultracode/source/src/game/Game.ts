import * as THREE from 'three';
import { FIXED_DT, TUNING } from '../core/constants';
import type { InputSnapshot } from '../core/types';
import { CollisionWorld } from '../world/CollisionWorld';
import { Checkpoints } from '../world/Checkpoints';
import { Level, type LevelBuildResult } from '../world/Level';
import { PlayerController } from '../player/PlayerController';
import { Input } from './Input';
import { GameState } from './GameState';
import { HUD } from '../ui/HUD';
import { Menu, type MenuSettings } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

/** Top-level game: owns rendering, the fixed-timestep loop and all wiring. */
export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private sun!: THREE.DirectionalLight;

  private world = new CollisionWorld();
  private checkpoints = new Checkpoints();
  private level: LevelBuildResult;
  private player: PlayerController;

  private input: Input;
  private state = new GameState();
  private hud: HUD;
  private menu: Menu;
  private audio = new AudioManager();

  private settings: MenuSettings = { sensitivity: 1, reduceMotion: false, muted: false };

  private accumulator = 0;
  private lastTime = 0;
  private running = false;
  private finishMin: THREE.Vector3;
  private finishMax: THREE.Vector3;

  constructor(private readonly container: HTMLElement) {
    // --- Renderer ---
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.classList.add('game-canvas');
    container.appendChild(this.renderer.domElement);

    // --- Camera ---
    this.camera = new THREE.PerspectiveCamera(TUNING.fovBase, window.innerWidth / window.innerHeight, 0.1, 1500);
    this.scene.add(this.camera);

    this.buildEnvironment();

    // --- Level ---
    const level = new Level(this.world, this.checkpoints);
    this.level = level.build();
    this.scene.add(this.level.group);
    this.finishMin = this.level.finishMin;
    this.finishMax = this.level.finishMax;

    // --- Player ---
    this.player = new PlayerController(this.world, this.camera, this.level.spawn, this.level.spawnYaw);
    this.wirePlayerAudio();

    // --- UI ---
    this.input = new Input(this.renderer.domElement);
    this.hud = new HUD(container);
    this.hud.show(false);
    this.menu = new Menu(container, {
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestart: () => this.restartLevel(),
      onSensitivity: (v) => { this.settings.sensitivity = v; this.player.fpCamera.sensitivity = TUNING.mouseSensitivity * v; },
      onMotion: (r) => { this.settings.reduceMotion = r; this.player.fpCamera.reduceMotion = r; },
      onMute: (m) => { this.settings.muted = m; this.audio.setMuted(m); },
    }, this.settings);

    this.setupEvents();
    this.lastTime = performance.now();
    this.running = true;
    requestAnimationFrame(this.loop);
  }

  // ------------------------------------------------------------- environment

  private buildEnvironment(): void {
    // Sky gradient dome + distance fog tuned to the horizon colour.
    const horizon = new THREE.Color(0xeaf4fd);
    const zenith = new THREE.Color(0x4f9ae2);
    this.scene.background = horizon.clone();
    this.scene.fog = new THREE.Fog(0xdfeefb, 150, 700);

    const skyGeo = new THREE.SphereGeometry(900, 32, 16);
    const skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        top: { value: zenith },
        bottom: { value: horizon },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vPos;
        uniform vec3 top;
        uniform vec3 bottom;
        void main() {
          float h = normalize(vPos).y * 0.5 + 0.5;
          gl_FragColor = vec4(mix(bottom, top, clamp(h, 0.0, 1.0)), 1.0);
        }
      `,
    });
    const sky = new THREE.Mesh(skyGeo, skyMat);
    sky.frustumCulled = false;
    this.scene.add(sky);

    // Lights: bright directional sun + hemisphere fill.
    const hemi = new THREE.HemisphereLight(0xeaf4ff, 0xccd2d8, 1.5);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff7ec, 2.4);
    sun.position.set(40, 80, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = 200;
    const s = 38;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;
  }

  private wirePlayerAudio(): void {
    this.player.events = {
      onJump: () => this.audio.jump(),
      onLand: (i) => this.audio.land(i),
      onStep: () => this.audio.footstep(),
      onSlide: () => this.audio.slide(),
      onWall: () => this.audio.wall(),
      onWallJump: () => this.audio.jump(),
      onVault: () => this.audio.wall(),
    };
  }

  // ----------------------------------------------------------------- events

  private setupEvents(): void {
    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape') {
        if (this.state.phase === 'playing') this.pause();
      }
    });
    this.renderer.domElement.addEventListener('click', () => {
      if (this.state.phase === 'playing') this.requestLock();
    });
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (!locked && this.state.phase === 'playing') {
      this.pause();
    }
  };

  private requestLock(): void {
    const el = this.renderer.domElement as HTMLElement & { requestPointerLock(): void };
    el.requestPointerLock?.();
  }

  // ------------------------------------------------------------- game phases

  private startGame(): void {
    this.audio.resume();
    this.audio.setMuted(this.settings.muted);
    this.player.fpCamera.sensitivity = TUNING.mouseSensitivity * this.settings.sensitivity;
    this.player.fpCamera.reduceMotion = this.settings.reduceMotion;
    this.checkpoints.reset();
    this.respawnToCheckpoint();
    this.state.startRun();
    this.menu.hide();
    this.hud.show(true);
    this.input.enabled = true;
    this.requestLock();
  }

  private restartLevel(): void {
    this.checkpoints.reset();
    this.state.bestTime = this.state.bestTime; // keep best
    this.respawnToCheckpoint();
    this.state.startRun();
    this.menu.hide();
    this.hud.show(true);
    this.input.enabled = true;
    this.requestLock();
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.enabled = false;
    this.menu.showPause();
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.menu.hide();
    this.hud.show(true);
    this.input.enabled = true;
    this.requestLock();
  }

  private finishRun(): void {
    const time = this.state.finish();
    this.audio.finish();
    this.input.enabled = false;
    this.hud.show(false);
    if (document.pointerLockElement) document.exitPointerLock();
    this.menu.showFinish(time, this.state.bestTime);
  }

  private respawnToCheckpoint(): void {
    const cp = this.checkpoints.respawnTarget();
    this.player.respawn(cp.position, cp.yaw);
  }

  // -------------------------------------------------------------------- loop

  private loop = (now: number): void => {
    if (!this.running) return;
    requestAnimationFrame(this.loop);

    let frameDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (frameDt > 0.1) frameDt = 0.1; // avoid spiral-of-death after a stall

    const snap = this.input.snapshot();

    if (this.state.phase === 'playing') {
      // Mouse look (per frame).
      const m = this.input.consumeMouse();
      if (m.dx !== 0 || m.dy !== 0) this.player.look(m.dx, m.dy);

      // Fixed-timestep physics. Edge-triggered inputs only fire on first step.
      this.accumulator += frameDt;
      let sub: InputSnapshot = snap;
      let first = true;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 8) {
        if (!first) {
          sub = { ...snap, jumpPressed: false, slidePressed: false, vault: false, restart: false };
        }
        this.player.fixedUpdate(sub);
        this.accumulator -= FIXED_DT;
        first = false;
        steps++;
      }
      if (steps >= 8) this.accumulator = 0;

      // Manual restart.
      if (snap.restart) this.respawnToCheckpoint();

      this.state.tick(frameDt);
      this.postPhysics();
    }

    // Camera + body FX (per frame, always when a run is active or paused).
    this.player.render(frameDt, snap);
    this.updateSun();
    this.audio.setWind(this.player.state.speed, TUNING.sprintSpeed);

    if (this.state.phase === 'playing') {
      this.hud.update(this.state, this.player.state.speed, frameDt);
      this.hud.setHint(this.hintFor(this.player.state.position.z));
    }

    this.input.endFrame();
    this.renderer.render(this.scene, this.camera);
  };

  private postPhysics(): void {
    const pos = this.player.state.position;

    // Fell off the rooftops?
    if (this.player.needsRespawn()) {
      this.respawnToCheckpoint();
      return;
    }

    // Checkpoint?
    const cpIdx = this.checkpoints.test(pos);
    if (cpIdx > 0) {
      this.audio.checkpoint();
      const cp = this.checkpoints.list[cpIdx];
      this.hud.toast(`CHECKPOINT · ${cp.name}`);
    }

    // Finish line?
    if (
      pos.x >= this.finishMin.x && pos.x <= this.finishMax.x &&
      pos.y >= this.finishMin.y - 1 && pos.y <= this.finishMax.y &&
      pos.z >= this.finishMin.z && pos.z <= this.finishMax.z
    ) {
      this.finishRun();
    }
  }

  private updateSun(): void {
    // Keep the shadow frustum centred on the player.
    const p = this.player.state.position;
    this.sun.position.set(p.x + 40, p.y + 80, p.z + 30);
    this.sun.target.position.set(p.x, p.y, p.z);
    this.sun.target.updateMatrixWorld();
  }

  private hintFor(z: number): string {
    if (z > -20) return 'WASD move · SHIFT sprint · SPACE jump · CTRL slide';
    if (z > -40) return 'Sprint and jump across the gap';
    if (z > -82) return 'Hop between rooftops — red pads mark the landings';
    if (z > -114) return 'Hold CTRL to slide under the red vents';
    if (z > -125) return 'Sprint at the red wall and run along it — SPACE to leap off';
    if (z > -168) return 'Chain it: vault (E), slide, and jump';
    if (z > -178) return 'Wall-run the red wall to cross the gap';
    return 'Final sprint — reach the red finish line!';
  }

  /** Test hook: drive input + step without real OS input. */
  get testApi() {
    return {
      input: this.input,
      player: this.player,
      state: this.state,
      start: () => this.startGame(),
    };
  }
}
