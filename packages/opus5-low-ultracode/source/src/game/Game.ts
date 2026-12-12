import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { Input } from '../player/Input';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController, PlayerEvent } from '../player/PlayerController';
import { TUNE } from '../player/PlayerPhysics';
import { createSky, generateCity, CityResult } from '../world/CityGenerator';
import { buildLevel, LevelData } from '../world/Level';
import { MaterialLibrary, PALETTE } from '../world/Materials';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { GameState } from './GameState';

/**
 * Top-level wiring: renderer, scene, the fixed-timestep loop and all the
 * glue between player events, audio, HUD and game phase.
 */
export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: FirstPersonCamera;
  private input: Input;
  private player: PlayerController;
  private body: PlayerBody;
  private audio = new AudioManager();
  private hud = new HUD();
  private menu: Menu;
  private state = new GameState();

  private level!: LevelData;
  private mats = new MaterialLibrary();
  private city!: CityResult;
  private sky!: { mesh: THREE.Mesh; dispose(): void };
  private sun!: THREE.DirectionalLight;

  private accumulator = 0;
  private lastFrame = 0;
  private running = false;
  private eventBuffer: PlayerEvent[] = [];
  private respawnFlashTimer = 0;

  constructor(canvas: HTMLCanvasElement) {
    // ---------------- renderer ----------------
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // ---------------- camera / input / player ----------------
    this.camera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.scene.add(this.camera.camera);
    this.input = new Input(canvas);

    this.buildWorld();

    this.player = new PlayerController(this.level.collision, this.camera, this.input);
    this.body = new PlayerBody(this.camera.camera);

    // ---------------- UI ----------------
    this.menu = new Menu(this.state, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => {
        this.respawnAtCheckpoint();
        this.resume();
      },
      onQuit: () => this.quitToMenu(),
      onRestartRun: () => this.startRun(),
      onSettingsChanged: () => this.applySettings(),
    });

    this.applySettings();
    this.level.checkpoints.onActivate = (cp) => {
      this.hud.showToast('CHECKPOINT · ' + cp.name);
      if (cp.hint) this.hud.showHint(cp.hint, 6);
      this.audio.checkpoint();
    };

    // ---------------- events ----------------
    this.input.onEscape = () => {
      if (this.state.phase === 'playing') this.pauseGame();
      else if (this.state.phase === 'paused') this.resume();
    };
    this.input.onLockChange = (locked) => {
      if (!locked && this.state.phase === 'playing') this.pauseGame();
    };
    canvas.addEventListener('click', () => {
      if (this.state.phase === 'playing' && !this.input.locked) this.input.requestLock();
    });
    window.addEventListener('resize', () => this.onResize());

    this.menu.hideLoading();
    this.menu.showMenu();
    this.resetPlayerToSpawn();
    // The loop runs from the start so the menu sits over a live scene.
    this.startLoop();
  }

  // =====================================================================
  // World construction
  // =====================================================================

  private buildWorld(): void {
    this.scene.background = new THREE.Color(PALETTE.sky);
    this.scene.fog = new THREE.Fog(PALETTE.haze, 160, 980);

    this.sky = createSky();
    this.scene.add(this.sky.mesh);

    this.level = buildLevel(this.mats);
    this.scene.add(this.level.group);

    this.city = generateCity(this.mats, this.level.bounds);
    this.scene.add(this.city.group);

    // ---------------- lighting ----------------
    const hemi = new THREE.HemisphereLight(0xe3f1ff, 0x9fabb5, 0.92);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e4, 2.7);
    sun.position.set(-52, 74, -46);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 220;
    const extent = 56;
    sun.shadow.camera.left = -extent;
    sun.shadow.camera.right = extent;
    sun.shadow.camera.top = extent;
    sun.shadow.camera.bottom = -extent;
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.045;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;

    // A weak fill from the opposite side keeps shadowed white walls readable
    // rather than going flat grey.
    const fill = new THREE.DirectionalLight(0xcfe3f5, 0.4);
    fill.position.set(46, 28, 52);
    this.scene.add(fill);
  }

  /** Keep the shadow frustum tight around the player for crisp shadows. */
  private updateSunTarget(): void {
    const p = this.player.state.pos;
    this.sun.target.position.set(p.x, p.y, p.z);
    // The sun sits behind-left of the direction of travel, so the faces the
    // player runs toward are the lit ones — red route markers stay saturated
    // instead of falling into shadow the moment you approach them.
    this.sun.position.set(p.x - 52, p.y + 74, p.z - 46);
    this.sun.target.updateMatrixWorld();
  }

  // =====================================================================
  // Phase transitions
  // =====================================================================

  private applySettings(): void {
    this.camera.sensitivity = this.state.settings.sensitivity;
    this.camera.motionScale = this.state.settings.motion;
  }

  private resetPlayerToSpawn(): void {
    this.level.checkpoints.reset();
    this.player.respawn(this.level.spawn, this.level.spawnYaw);
    this.updateSunTarget();
    this.renderFrame(0);
  }

  private startRun(): void {
    void this.audio.start();
    this.menu.hideAll();
    this.hud.show();
    this.hud.clearHint();
    this.resetPlayerToSpawn();
    this.state.startRun();
    this.input.clearAll();
    this.input.requestLock();
    const first = this.level.checkpoints.active;
    if (first.hint) this.hud.showHint(first.hint, 7);
    this.startLoop();
  }

  private pauseGame(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.releaseLock();
    this.input.clearAll();
    this.audio.setContinuous(0, false, true);
    this.menu.showPause();
  }

  private resume(): void {
    if (this.state.phase !== 'paused') return;
    this.menu.hidePause();
    this.state.phase = 'playing';
    this.input.clearAll();
    this.input.requestLock();
    this.lastFrame = performance.now();
  }

  private quitToMenu(): void {
    this.state.phase = 'menu';
    this.input.releaseLock();
    this.input.clearAll();
    this.hud.hide();
    this.hud.clearHint();
    this.audio.setContinuous(0, false, true);
    this.resetPlayerToSpawn();
    this.menu.showMenu();
  }

  private finishRun(): void {
    const time = this.state.finish();
    this.input.releaseLock();
    this.input.clearAll();
    this.audio.setContinuous(0, false, true);
    this.audio.finish();
    this.hud.clearHint();
    this.menu.showFinish(time, this.level.checkpoints.resets);
  }

  private respawnAtCheckpoint(): void {
    const cp = this.level.checkpoints.active;
    this.player.respawn(cp.spawn, cp.yaw);
    this.level.checkpoints.resets++;
    this.audio.respawn();
    this.respawnFlashTimer = 0.4;
    this.hud.setDanger(false);
    if (cp.hint) this.hud.showHint(cp.hint, 4);
  }

  // =====================================================================
  // Loop
  // =====================================================================

  private startLoop(): void {
    if (this.running) return;
    this.running = true;
    this.lastFrame = performance.now();
    this.accumulator = 0;
    const loop = (now: number) => {
      if (!this.running) return;
      requestAnimationFrame(loop);
      this.frame(now);
    };
    requestAnimationFrame(loop);
  }

  private frame(now: number): void {
    let dt = (now - this.lastFrame) / 1000;
    this.lastFrame = now;
    // Clamp so an alt-tab or a GC hitch can never teleport the player.
    if (dt > TUNE.MAX_FRAME_TIME) dt = TUNE.MAX_FRAME_TIME;
    if (dt < 0) dt = 0;

    if (this.state.phase === 'playing') {
      // Mouse look runs on the render frame for minimal input latency.
      const mouse = this.input.consumeMouse();
      if (this.input.locked) this.camera.applyMouse(mouse.dx, mouse.dy);

      // ---- fixed timestep physics ----
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= TUNE.FIXED_DT && steps < 240) {
        this.player.fixedUpdate(TUNE.FIXED_DT);
        this.accumulator -= TUNE.FIXED_DT;
        steps++;

        if (this.input.wasPressed('KeyR')) {
          this.respawnAtCheckpoint();
          break;
        }
        if (this.player.fellOff) {
          this.respawnAtCheckpoint();
          break;
        }
      }
      if (steps >= 240) this.accumulator = 0;

      this.state.tick(dt);
      this.handlePlayerEvents();
      this.level.checkpoints.update(this.player.state.pos);
      this.checkFinish();
    } else {
      this.input.consumeMouse();
    }

    this.renderFrame(dt);
  }

  private renderFrame(dt: number): void {
    const p = this.player;
    const motion = this.state.settings.motion;

    this.camera.update(
      {
        eye: p.eyePosition,
        horizontalSpeed: p.speed,
        grounded: p.state.grounded,
        sliding: p.isSliding,
        wallSide: p.wallSide,
        strafe: p.strafeInput,
        landImpact: p.landImpact,
        vaultProgress: p.parkour.vaultProgress,
        bobPhase: p.bobPhase,
      },
      dt
    );

    this.body.update(
      {
        speedRatio: Math.min(1, p.speed / TUNE.SPRINT_SPEED),
        grounded: p.state.grounded,
        sliding: p.isSliding,
        wallSide: p.wallSide,
        vaultProgress: p.parkour.vaultProgress,
        bobPhase: p.bobPhase,
        pitch: this.camera.pitch,
        motionScale: motion,
      },
      dt
    );

    this.updateSunTarget();
    this.sky.mesh.position.copy(this.camera.camera.position);

    if (this.state.phase === 'playing') {
      const speedRatio = Math.min(1, p.speed / TUNE.SPRINT_SPEED);
      this.audio.setContinuous(speedRatio, p.isSliding, false);
      this.hud.update(
        this.state.runTime,
        p.speed,
        p.stateLabel,
        p.parkour.wallActive || p.parkour.scripted
      );
      // Danger vignette once the player is well below the nearest roof.
      const falling = !p.state.grounded && p.state.vel.y < -16;
      if (this.respawnFlashTimer > 0) this.respawnFlashTimer -= dt;
      this.hud.setDanger(falling || this.respawnFlashTimer > 0);
    }

    this.renderer.render(this.scene, this.camera.camera);
  }

  private handlePlayerEvents(): void {
    const events = this.player.takeEvents(this.eventBuffer);
    const speedRatio = Math.min(1, this.player.speed / TUNE.SPRINT_SPEED);
    for (const e of events) {
      switch (e) {
        case 'step':
          this.audio.footstep(speedRatio);
          break;
        case 'jump':
          this.audio.jump();
          break;
        case 'land-soft':
          this.audio.land(false);
          break;
        case 'land-hard':
          this.audio.land(true);
          break;
        case 'slide-start':
          this.audio.slideStart();
          break;
        case 'wallrun-start':
        case 'wallrun-jump':
          this.audio.wallrun();
          break;
        case 'vault':
        case 'mantle':
          this.audio.vault();
          break;
        default:
          break;
      }
    }
  }

  private checkFinish(): void {
    const p = this.player.state.pos;
    const f = this.level.finish;
    if (
      p.x >= f.min.x &&
      p.x <= f.max.x &&
      p.y >= f.min.y &&
      p.y <= f.max.y &&
      p.z >= f.min.z &&
      p.z <= f.max.z
    ) {
      this.finishRun();
    }
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.camera.setAspect(w / h);
  }

  dispose(): void {
    this.running = false;
    this.input.dispose();
    this.body.dispose();
    this.city.dispose();
    this.sky.dispose();
    this.mats.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
