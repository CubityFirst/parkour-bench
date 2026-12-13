import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { CheckpointTracker } from '../world/Checkpoints';
import { buildCity } from '../world/CityGenerator';
import { type Command, PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { InputManager } from '../input/InputManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { Settings } from './Settings';
import { type GamePhase, loadBestTime, saveBestTime } from './GameState';

/** Simulation runs at a fixed 120 Hz, so movement does not depend on the render frame rate. */
const FIXED_DT = 1 / 120;
const MAX_FRAME_SECONDS = 0.1;

/**
 * Top-level orchestrator: owns the renderer, the scene, the run state machine (menu → playing →
 * paused/finished) and the fixed-step main loop.
 */
export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly world = new CollisionWorld();
  private readonly level: Level;
  private readonly checkpoints: CheckpointTracker;
  private readonly controller: PlayerController;
  private readonly fpCam = new FirstPersonCamera();
  private readonly input = new InputManager();
  private readonly hud = new HUD();
  private readonly audio = new AudioManager();
  private readonly settings = new Settings();
  private readonly menu: Menu;
  private readonly sun: THREE.DirectionalLight;

  private phase: GamePhase = 'menu';
  private runMs = 0;
  private accumulator = 0;
  private lastTime = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.fog = new THREE.FogExp2(0xbfdcf0, 0.0042);
    this.scene.add(new THREE.HemisphereLight(0xcfe9ff, 0xd8d2c4, 0.85));

    this.sun = new THREE.DirectionalLight(0xfff1dc, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const shadowCam = this.sun.shadow.camera;
    shadowCam.left = -45;
    shadowCam.right = 45;
    shadowCam.top = 45;
    shadowCam.bottom = -45;
    shadowCam.near = 1;
    shadowCam.far = 260;
    shadowCam.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    buildCity(this.scene);
    this.level = new Level(this.scene, this.world);
    this.checkpoints = new CheckpointTracker(this.level.checkpoints, this.level.spawn);
    this.controller = new PlayerController(this.world);
    this.controller.spawn(this.level.spawn);
    this.scene.add(this.fpCam.camera);

    this.menu = new Menu(
      {
        onStart: () => this.startRun(),
        onResume: () => this.resume(),
        onCheckpoint: () => {
          this.respawn();
          this.resume();
        },
        onRestart: () => this.startRun(),
        onMainMenu: () => this.toMenu(),
      },
      this.settings,
    );

    window.addEventListener('resize', () => this.resize());
    document.addEventListener('pointerlockchange', () => {
      // Pressing Esc releases the pointer lock; treat that as pausing.
      if (!document.pointerLockElement) this.pause();
    });
    this.resize();
  }

  start(): void {
    this.toMenu();
    requestAnimationFrame(this.loop);
  }

  // ---- Run state machine -------------------------------------------------------

  private toMenu(): void {
    this.phase = 'menu';
    this.hud.setVisible(false);
    this.menu.setBest(loadBestTime());
    this.menu.show('menu');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private startRun(): void {
    this.audio.init();
    this.checkpoints.reset();
    this.controller.spawn(this.level.spawn);
    this.runMs = 0;
    this.accumulator = 0;
    this.phase = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.hud.setTime(0);
    this.canvas.requestPointerLock();
  }

  private resume(): void {
    if (this.phase !== 'paused') return;
    this.phase = 'playing';
    this.menu.hideAll();
    this.canvas.requestPointerLock();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.menu.show('pause');
  }

  private finish(): void {
    this.phase = 'finished';
    const time = this.runMs;
    const previous = loadBestTime();
    const isNewBest = previous === null || time < previous;
    if (isNewBest) saveBestTime(time);
    this.hud.setVisible(false);
    this.audio.complete();
    this.menu.showFinish(time, isNewBest ? time : previous, isNewBest);
    if (document.pointerLockElement) document.exitPointerLock();
  }

  /** Returns to the last checkpoint, or the start. Used for falls and the R key. */
  private respawn(): void {
    this.controller.spawn(this.checkpoints.respawnPoint());
    this.hud.flashScreen();
    this.hud.showToast('BACK TO CHECKPOINT');
  }

  // ---- Main loop ---------------------------------------------------------------

  private readonly loop = (now: number): void => {
    requestAnimationFrame(this.loop);
    const dt = this.lastTime === 0 ? 0 : Math.min(MAX_FRAME_SECONDS, (now - this.lastTime) / 1000);
    this.lastTime = now;

    const mouse = this.input.consumeMouse();
    if (this.phase === 'playing') {
      this.controller.look(mouse.x, mouse.y, this.settings.sensitivity);
      this.runMs += dt * 1000;
      if (this.input.consumeRestart()) this.respawn();

      this.accumulator += dt;
      const cmd = this.input.snapshot();
      let first = true;
      while (this.accumulator >= FIXED_DT && this.phase === 'playing') {
        // Presses belong to the first fixed step of the frame only.
        this.simulate(FIXED_DT, first ? cmd : { ...cmd, jumpPressed: false, vaultPressed: false });
        if (first) this.input.consumeEdges();
        first = false;
        this.accumulator -= FIXED_DT;
      }
    } else {
      this.accumulator = 0;
      this.input.consumeEdges();
      this.input.consumeRestart();
    }

    const physics = this.controller.physics;
    this.fpCam.update(dt, this.controller.snapshot(), this.settings.motion);
    this.updateSun();
    this.level.update(now / 1000);

    const hs = physics.horizontalSpeed();
    if (this.phase === 'playing') {
      this.hud.setTime(this.runMs);
      this.hud.setSpeed(hs);
      const z = physics.pos.z;
      const hint = this.level.hints.find((h) => z <= h.from && z >= h.to);
      this.hud.setHint(hint ? hint.text : null);
    }
    this.audio.setWind(hs);
    this.audio.setSliding(physics.sliding && physics.onGround);

    this.renderer.render(this.scene, this.fpCam.camera);
  };

  private simulate(dt: number, cmd: Command): void {
    this.controller.fixedStep(dt, cmd);
    this.handleEvents();

    const pos = this.controller.physics.pos;
    if (pos.y < this.level.killY) {
      this.respawn();
      return;
    }
    const reached = this.checkpoints.check(pos);
    if (reached) {
      this.audio.checkpoint();
      this.hud.showToast(`CHECKPOINT ${reached.id} / ${this.checkpoints.total}`);
    }
    if (pos.z <= this.level.finishZ) this.finish();
  }

  private handleEvents(): void {
    const motion = this.settings.motion;
    for (const ev of this.controller.events) {
      switch (ev.type) {
        case 'jump':
          this.audio.jump();
          this.fpCam.onJump(motion);
          break;
        case 'walljump':
          this.audio.jump();
          this.fpCam.onJump(motion);
          break;
        case 'land':
          this.audio.land(ev.impact);
          this.fpCam.onLand(ev.impact, motion);
          break;
        case 'footstep':
          this.audio.footstep(ev.sprint);
          break;
        case 'vault':
        case 'mantle':
          this.audio.vault();
          break;
        case 'wallrun':
          this.audio.wallRun();
          break;
        case 'slide':
          // The slide sound is continuous and handled in the frame loop.
          break;
      }
    }
    this.controller.events.length = 0;
  }

  /** Keeps shadows centred on the player, so the shadow map resolution stays useful. */
  private updateSun(): void {
    const p = this.controller.physics.pos;
    this.sun.position.set(p.x - 45, p.y + 80, p.z + 30);
    this.sun.target.position.set(p.x, p.y, p.z);
  }

  private resize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.fpCam.camera.aspect = w / h;
    this.fpCam.camera.updateProjectionMatrix();
  }
}
