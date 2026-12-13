import * as THREE from 'three';
import { CONFIG } from '../config';
import { GameState } from './GameState';
import { Input } from '../core/Input';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { createSky } from '../world/Sky';
import { CheckpointManager } from '../world/Checkpoints';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { createPlayerBody, PlayerBody } from '../player/PlayerBody';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import type { InputState } from '../types';

/**
 * Top-level game: owns rendering, the fixed-timestep loop, phase management and
 * wires every subsystem together.
 */
export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private cam: FirstPersonCamera;

  private collision = new CollisionWorld();
  private level: Level;
  private city = new CityGenerator();
  private checkpoints: CheckpointManager;

  private player: PlayerController;
  private body: PlayerBody;
  private input: Input;
  private hud: HUD;
  private menu: Menu;
  private audio = new AudioManager();
  private state = new GameState();

  private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh;
  private accumulator = 0;
  private lastTime = 0;
  private running = true;
  private finishLatched = false;

  // Latched edge-press inputs, held until a physics sub-tick consumes them so
  // taps are never lost on frames that run zero sub-ticks (high-refresh displays).
  private pendingJump = false;
  private pendingSlide = false;
  private pendingInteract = false;

  private tmpVec = new THREE.Vector3();
  private readonly canvasEl: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvasEl = canvas;
    // --- Renderer ---
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // --- Scene / fog ---
    this.scene.fog = new THREE.Fog(0xcfe2f2, 120, 620);
    this.sky = createSky();
    this.scene.add(this.sky);

    // --- Camera ---
    this.cam = new FirstPersonCamera(window.innerWidth / window.innerHeight);

    // --- Lighting ---
    const hemi = new THREE.HemisphereLight(0xdcefff, 0x9aa7b4, 0.9);
    this.scene.add(hemi);
    const ambient = new THREE.AmbientLight(0xffffff, 0.18);
    this.scene.add(ambient);

    this.sun = new THREE.DirectionalLight(0xfff4e2, 2.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 220;
    const d = 45;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // --- World ---
    this.level = new Level(this.collision);
    this.scene.add(this.level.group);
    this.scene.add(this.city.build());

    this.checkpoints = new CheckpointManager(CONFIG.KILL_Y);
    this.checkpoints.setCheckpoints(this.level.checkpoints);
    this.checkpoints.onActivate = (cp) => {
      if (cp.index > 0) {
        this.hud.showToast(`${cp.label}`);
        this.audio.checkpoint();
      }
    };

    // --- Player ---
    this.player = new PlayerController(this.cam, this.collision);
    this.body = createPlayerBody();
    this.cam.camera.add(this.body.group);
    this.scene.add(this.cam.camera);
    this.wirePlayerEvents();

    // --- UI / input / audio ---
    this.input = new Input(canvas);
    this.hud = new HUD(document.body);
    this.menu = new Menu(document.body, this.state, {
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestartRun: () => this.restartRun(),
      onReturnToMenu: () => this.returnToMenu(),
      onSettingsChange: () => this.applySettings(),
    });

    this.input.onRestart = () => {
      if (this.state.phase === 'playing') this.respawn();
    };
    this.input.onPointerLockChange = (locked) => {
      if (!locked && this.state.phase === 'playing') this.pause();
    };
    // Click-to-(re)lock: recover if a lock request was refused while playing
    // (e.g. Chrome's post-Esc cooldown) without a page reload.
    this.canvasEl.addEventListener('click', () => {
      if (this.state.phase === 'playing' && !this.input.locked) {
        this.input.requestLock();
      }
    });

    this.applySettings();
    this.spawnAtStart();

    window.addEventListener('resize', this.onResize);
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  private wirePlayerEvents(): void {
    this.player.setEvents({
      onJump: () => this.audio.jump(),
      onLand: (impact) => {
        this.audio.land(impact);
        this.body.pulse(Math.min(1, impact / 12));
      },
      onFootstep: () => this.audio.footstep(),
      onSlideStart: () => this.audio.slide(),
      onWallRunStart: () => this.audio.wallrun(),
      onVault: () => {
        this.audio.vault();
        this.body.triggerVault();
      },
      onMantle: () => {
        this.audio.vault();
        this.body.triggerVault();
      },
    });
  }

  // ----------------------------------------------------------------- phases

  private spawnAtStart(): void {
    this.checkpoints.reset();
    this.player.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.player.renderAlpha = 1;
    this.cam.update(this.player, 0.016, this.state.settings.reduceMotion);
  }

  private startGame(): void {
    this.applySettings();
    this.beginLevel(); // calls audio.init() + clears input on this user gesture
    this.input.requestLock();
  }

  private beginLevel(): void {
    this.finishLatched = false;
    this.accumulator = 0;
    this.pendingJump = this.pendingSlide = this.pendingInteract = false;
    this.audio.init(); // resume a suspended AudioContext (this is a user gesture)
    this.input.clearTransient();
    this.spawnAtStart();
    this.state.startRun();
    this.menu.hide();
    this.hud.setVisible(true);
  }

  private restartRun(): void {
    this.beginLevel();
    this.input.requestLock();
  }

  private respawn(): void {
    const t = this.checkpoints.respawnTransform();
    this.player.respawn(t.position, t.yaw);
    this.accumulator = 0;
  }

  private pause(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.hud.setVisible(false);
    this.menu.showPause();
    this.input.exitLock();
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.state.phase = 'playing';
    this.pendingJump = this.pendingSlide = this.pendingInteract = false;
    this.audio.init(); // resume a suspended AudioContext on this user gesture
    this.input.clearTransient();
    this.menu.hide();
    this.hud.setVisible(true);
    this.lastTime = performance.now();
    this.input.requestLock();
  }

  private returnToMenu(): void {
    this.state.phase = 'menu';
    this.hud.setVisible(false);
    this.input.exitLock();
    this.spawnAtStart();
    this.menu.showMenu();
  }

  private onFinish(): void {
    if (this.finishLatched) return;
    this.finishLatched = true;
    const isBest = this.state.finish();
    this.audio.finish();
    this.hud.setVisible(false);
    this.input.exitLock();
    this.menu.showFinish(isBest);
  }

  private applySettings(): void {
    this.audio.setVolume(this.state.settings.masterVolume);
  }

  // ------------------------------------------------------------------- loop

  private speedFrac(): number {
    return THREE.MathUtils.clamp(
      (this.player.speed - CONFIG.WALK_SPEED) / (CONFIG.SPRINT_SPEED * 1.4 - CONFIG.WALK_SPEED),
      0,
      1,
    );
  }

  private loop = (now: number): void => {
    if (!this.running) return;
    requestAnimationFrame(this.loop);

    let frameDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!Number.isFinite(frameDt) || frameDt < 0) frameDt = 0;
    frameDt = Math.min(frameDt, CONFIG.MAX_FRAME_DT);

    if (this.state.phase === 'playing') {
      this.updatePlaying(frameDt);
    }

    // Keep the sun shadow frustum centred on the player.
    const feet = this.player.getInterpolatedPosition(this.tmpVec);
    this.sun.position.set(feet.x + 42, feet.y + 75, feet.z + 28);
    this.sun.target.position.copy(feet);
    this.sun.target.updateMatrixWorld();

    this.renderer.render(this.scene, this.cam.camera);
  };

  private updatePlaying(frameDt: number): void {
    // Mouse look once per frame.
    const mouse = this.input.consumeMouse();
    this.cam.applyLook(mouse.dx, mouse.dy, this.state.settings.mouseSensitivity);

    // Fixed-timestep physics with render interpolation.
    const snapshot = this.input.consume();
    // Latch this frame's edge presses so they survive zero-sub-tick frames.
    this.pendingJump = this.pendingJump || snapshot.jumpPressed;
    this.pendingSlide = this.pendingSlide || snapshot.slidePressed;
    this.pendingInteract = this.pendingInteract || snapshot.interactPressed;

    this.accumulator += frameDt;
    let first = true;
    let safety = 0;
    while (this.accumulator >= CONFIG.FIXED_DT && safety < 240) {
      const tickInput: InputState = first
        ? {
            ...snapshot,
            jumpPressed: this.pendingJump,
            slidePressed: this.pendingSlide,
            interactPressed: this.pendingInteract,
          }
        : this.clearEdges(snapshot);
      this.player.fixedUpdate(tickInput, CONFIG.FIXED_DT);
      if (first) {
        // Edges consumed by the first sub-tick; clear the latch.
        this.pendingJump = false;
        this.pendingSlide = false;
        this.pendingInteract = false;
      }
      this.accumulator -= CONFIG.FIXED_DT;
      first = false;
      safety++;
    }
    this.player.renderAlpha = this.accumulator / CONFIG.FIXED_DT;

    this.state.tick(frameDt);

    // Checkpoints, kill plane, finish.
    this.checkpoints.update(this.player.position);
    if (this.checkpoints.isBelowKill(this.player.position.y)) {
      this.respawn();
    } else if (this.level.isAtFinish(this.player.position)) {
      this.onFinish();
      return;
    }

    // Camera + feedback.
    const reduce = this.state.settings.reduceMotion;
    this.cam.update(this.player, frameDt, reduce);
    this.body.update(this.player, frameDt, reduce);

    const sf = this.speedFrac();
    this.audio.setWind(sf);
    this.hud.update(this.state.runTime, this.player.speed, sf, frameDt);
    this.updateHints();
  }

  private clearEdges(input: InputState): InputState {
    return { ...input, jumpPressed: false, slidePressed: false, interactPressed: false };
  }

  private updateHints(): void {
    const p = this.player.position;
    for (const zone of this.level.hintZones) {
      const b = zone.trigger;
      if (
        p.x >= b.min.x && p.x <= b.max.x &&
        p.z >= b.min.z && p.z <= b.max.z &&
        p.y >= b.min.y && p.y <= b.max.y
      ) {
        this.hud.setHint(zone.id, zone.text);
        return;
      }
    }
    this.hud.setHint(null, '');
  }

  private onResize = (): void => {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.cam.onResize(window.innerWidth / window.innerHeight);
  };

  /** Expose internals for headless tests (not used in normal play). */
  getTestHandles() {
    return {
      player: this.player,
      collision: this.collision,
      level: this.level,
      state: this.state,
      checkpoints: this.checkpoints,
      input: this.input,
      stepFixed: (input: InputState, ticks: number) => {
        for (let i = 0; i < ticks; i++) this.player.fixedUpdate(input, CONFIG.FIXED_DT);
      },
    };
  }

  dispose(): void {
    this.running = false;
    window.removeEventListener('resize', this.onResize);
    this.input.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.audio.dispose();
    this.level.dispose();
    this.city.dispose();
    this.body.dispose();
    this.sky.geometry.dispose();
    (this.sky.material as THREE.Material).dispose();
    this.renderer.dispose();
  }
}
