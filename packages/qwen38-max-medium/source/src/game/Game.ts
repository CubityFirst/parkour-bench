import * as THREE from 'three';
import { GameState } from './GameState';
import { Input } from '../player/Input';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { buildLevel, type LevelData } from '../world/Level';
import { createCity, makeSkyMesh, type CityResult } from '../world/CityGenerator';
import { inZone } from '../world/Checkpoints';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { clamp } from '../player/PlayerPhysics';

const FIXED_STEP = 1 / 120;

/**
 * Owns the renderer, the fixed-timestep simulation loop, phase transitions
 * (menu / playing / paused / finished) and all cross-system wiring.
 */
export class Game {
  readonly state = new GameState();
  readonly input = new Input();
  readonly player: PlayerController;
  readonly rig = new FirstPersonCamera();
  readonly audio = new AudioManager();
  readonly level: LevelData;

  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly body = new PlayerBody();
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly city: CityResult;
  private readonly sun: THREE.DirectionalLight;
  private readonly sunOffset = new THREE.Vector3(55, 95, 40);

  private raf = 0;
  private lastTime = performance.now() / 1000;
  private accumulator = 0;
  private stepPhase = 0;
  private prevRestart = false;
  private wasLocked = false;
  private disposed = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.22;

    // sky + image-based reflections for the glass towers
    const sky = makeSkyMesh();
    this.scene.add(sky);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const skyScene = new THREE.Scene();
    skyScene.add(makeSkyMesh());
    this.scene.environment = pmrem.fromScene(skyScene, 0.04).texture;
    pmrem.dispose();

    this.scene.fog = new THREE.Fog(0xe6eff5, 90, 540);

    const hemi = new THREE.HemisphereLight(0xd8ecff, 0xf2f2f2, 1.1);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(0xfff4e0, 3.0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const cam = this.sun.shadow.camera;
    cam.left = -48;
    cam.right = 48;
    cam.top = 48;
    cam.bottom = -48;
    cam.near = 20;
    cam.far = 280;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.level = buildLevel();
    this.scene.add(this.level.group);
    this.city = createCity();
    this.scene.add(this.city.group);

    this.player = new PlayerController(this.level.world, this.input);
    this.scene.add(this.rig.camera);
    this.rig.camera.add(this.body.group);

    this.menu = new Menu(this.state, {
      onStart: () => this.startRun(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.startRun(),
      onQuitToMenu: () => this.quitToMenu()
    });

    this.input.attach(canvas);
    this.input.onLockChange = (locked) => this.onPointerLock(locked);

    this.wirePlayerEvents();

    this.player.respawn(this.level.spawn, this.level.spawnYaw);
    this.rig.reset(this.level.spawnYaw);
    this.menu.showMenu();
    this.hud.setVisible(false);

    window.addEventListener('resize', this.onResize);
    this.onResize();
  }

  /** Debug / smoke-test hook. */
  exposeDebug(): void {
    (window as unknown as Record<string, unknown>).__rooftopFlow = {
      game: this,
      player: this.player,
      input: this.input,
      rig: this.rig,
      level: this.level,
      state: this.state
    };
  }

  start(): void {
    this.lastTime = performance.now() / 1000;
    this.raf = requestAnimationFrame(this.loop);
  }

  dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.onResize);
    this.input.detach();
    this.level.dispose();
    this.city.dispose();
    this.renderer.dispose();
  }

  // ------------------------------------------------------------------ phases

  startRun(): void {
    this.audio.ensure();
    this.audio.resume();
    this.state.startRun();
    this.level.checkpoints.reset();
    this.player.respawn(this.level.spawn, this.level.spawnYaw);
    this.rig.reset(this.level.spawnYaw);
    this.accumulator = 0;
    this.stepPhase = 0;
    this.wasLocked = false;
    this.hud.setVisible(true);
    this.hud.setTimer(0);
    this.menu.hideAll();
    this.input.requestLock();
  }

  private resumeGame(): void {
    this.audio.resume();
    this.input.requestLock();
    // fallback when pointer lock is unavailable (e.g. headless smoke test)
    window.setTimeout(() => {
      if (this.state.phase === 'paused') {
        this.state.resume();
        this.menu.hidePause();
        this.hud.setVisible(true);
      }
    }, 350);
  }

  private quitToMenu(): void {
    this.state.toMenu();
    this.input.exitLock();
    this.audio.setWind(0);
    this.audio.setSliding(false);
    this.player.respawn(this.level.spawn, this.level.spawnYaw);
    this.rig.reset(this.level.spawnYaw);
    this.hud.setVisible(false);
    this.menu.showMenu();
  }

  private finishRun(): void {
    const time = this.state.runTime;
    const isNew = this.state.finishRun(time);
    this.audio.setWind(0);
    this.audio.setSliding(false);
    this.audio.finish();
    this.hud.setVisible(false);
    this.input.exitLock();
    this.menu.showFinish(time, this.state.bestTime, isNew);
  }

  private onPointerLock(locked: boolean): void {
    if (locked) {
      this.wasLocked = true;
      if (this.state.phase === 'paused') {
        this.state.resume();
        this.menu.hidePause();
        this.hud.setVisible(true);
        this.audio.resume();
      }
    } else if (this.state.phase === 'playing' && this.wasLocked) {
      this.state.pause();
      this.menu.showPause();
      this.hud.setVisible(false);
      this.audio.setWind(0);
      this.audio.setSliding(false);
      this.audio.suspend();
    }
  }

  // ------------------------------------------------------------------- loop

  private readonly loop = (): void => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.loop);
    const now = performance.now() / 1000;
    const frameDt = Math.min(0.1, now - this.lastTime);
    this.lastTime = now;

    if (this.state.phase === 'playing') {
      const mouse = this.input.consumeMouse();
      this.rig.applyMouse(mouse.dx, mouse.dy, this.state.settings.mouseSensitivity);

      this.state.runTime += frameDt;
      this.hud.setTimer(this.state.runTime);

      this.accumulator += frameDt;
      let steps = 0;
      while (this.accumulator >= FIXED_STEP && steps < 8) {
        this.player.yaw = this.rig.yaw;
        this.player.update(FIXED_STEP, now);
        this.accumulator -= FIXED_STEP;
        steps++;
      }
      if (steps >= 8) this.accumulator = 0;

      this.postSim(frameDt);
      this.rig.update(frameDt, this.player, this.input, this.state.settings);
      this.body.update(frameDt, this.player, this.rig.bobPhase);
    } else {
      this.input.consumeMouse();
      this.accumulator = 0;
      // idle camera drift on menus for a bit of life behind the overlays
      this.rig.update(frameDt, this.player, this.input, this.state.settings);
      this.body.update(frameDt, this.player, this.rig.bobPhase);
    }

    // sun shadow volume follows the player
    this.sun.position.copy(this.player.pos).add(this.sunOffset);
    this.sun.target.position.copy(this.player.pos);
    this.sun.target.updateMatrixWorld();

    this.renderer.render(this.scene, this.rig.camera);
  };

  /** Per-frame gameplay bookkeeping after the fixed-step simulation. */
  private postSim(dt: number): void {
    const p = this.player;

    // fell off the world -> back to the last checkpoint
    if (p.pos.y < this.level.fallY) {
      this.respawnAtCheckpoint();
      return;
    }

    // R: restart from checkpoint
    const restart = this.input.isRestartDown();
    if (restart && !this.prevRestart) this.respawnAtCheckpoint();
    this.prevRestart = restart;

    // checkpoints
    const cp = this.level.checkpoints.test(p.pos);
    if (cp) {
      this.hud.toast('CHECKPOINT');
      this.audio.checkpoint();
    }

    // contextual hints
    for (const h of this.level.hints) {
      if (inZone(p.pos, h)) {
        this.hud.showHint(h.text);
        break;
      }
    }

    // finish line
    if (inZone(p.pos, this.level.finishZone)) {
      this.finishRun();
      return;
    }

    // footsteps + wind
    const sliding = p.isSliding;
    if (p.grounded && !sliding && p.speed > 1.5) {
      this.stepPhase += p.speed * dt;
      if (this.stepPhase > 2.4) {
        this.stepPhase = 0;
        this.audio.footstep(clamp(p.speed / 9, 0.3, 1));
      }
    } else {
      this.stepPhase = 1.6;
    }
    this.audio.setWind(clamp((p.speed - 5.5) / 4.5, 0, 1));
  }

  private respawnAtCheckpoint(): void {
    const cp = this.level.checkpoints.respawn;
    this.player.respawn(cp.pos, cp.yaw);
    this.rig.reset(cp.yaw);
    this.audio.setSliding(false);
    this.audio.respawn();
    this.hud.toast('CHECKPOINT');
  }

  // ------------------------------------------------------------------ wiring

  private wirePlayerEvents(): void {
    this.player.events = {
      onJump: () => {
        this.audio.jump();
        this.rig.pitchKick(-0.5);
      },
      onLand: (impact) => {
        if (impact > 3) {
          this.audio.land(impact);
          this.rig.landDip(impact);
        }
      },
      onSlideStart: () => this.audio.setSliding(true),
      onSlideEnd: () => this.audio.setSliding(false),
      onVault: () => {
        this.audio.vault();
        this.rig.pitchKick(1.4);
      },
      onWallRunStart: () => this.audio.wallRun(),
      onLedge: () => {
        this.audio.vault();
        this.rig.pitchKick(2.0);
      }
    };
  }

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.rig.resize(w / h);
  };
}
