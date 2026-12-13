import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FIXED_DT, KILL_PLANE_Y, MAX_FRAME_DT, SPRINT_SPEED } from '../config';
import { InputManager } from '../input/InputManager';
import { CameraFeed, FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CollisionWorld, overlaps3 } from '../world/CollisionWorld';
import { CheckpointTracker } from '../world/Checkpoints';
import { createCity, createClouds, createSky, FOG_COLOR } from '../world/CityGenerator';
import { LevelData, buildLevel } from '../world/Level';
import { GameState } from './GameState';

/** Upper bound on physics steps per rendered frame, to avoid a spiral after stalls. */
const MAX_STEPS_PER_FRAME = 12;

/**
 * Owns the renderer, the fixed-timestep loop and the game flow:
 * menu -> playing -> paused -> complete. Physics runs at FIXED_DT; rendering
 * interpolates the player position between the last two physics steps.
 */
export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly fpCamera: FirstPersonCamera;
  private readonly sun: THREE.DirectionalLight;

  private readonly world = new CollisionWorld();
  private readonly level: LevelData;
  private readonly checkpoints: CheckpointTracker;
  private readonly player: PlayerController;
  private readonly input: InputManager;
  private readonly audio = new AudioManager();
  private readonly hud: HUD;
  private readonly menu: Menu;
  private readonly state = new GameState();

  private accumulator = 0;
  private lastFrameTime = 0;
  private footDistance = 0;
  private wasSliding = false;
  private lastStrafe = 0;

  constructor(canvas: HTMLCanvasElement, overlayRoot: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene.fog = new THREE.Fog(FOG_COLOR, 170, 640);
    createSky(this.scene);
    createClouds(this.scene);
    createCity(this.scene);

    // Sun and sky light. The shadow frustum is recentred on the player every frame.
    const hemi = new THREE.HemisphereLight(0xdcefff, 0xb7c1cc, 1.15);
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight(0xfff4e2, 2.7);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const cam = this.sun.shadow.camera;
    cam.left = -60;
    cam.right = 60;
    cam.top = 60;
    cam.bottom = -60;
    cam.near = 1;
    cam.far = 320;
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.level = buildLevel(this.scene, this.world);
    this.checkpoints = new CheckpointTracker(this.level.checkpoints);
    this.player = new PlayerController(this.world, this.level.spawn);

    this.fpCamera = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.fpCamera.setSettings(this.state.settings);
    this.fpCamera.setYaw(0);

    this.input = new InputManager(canvas);
    this.input.onRestartKey = () => {
      if (this.state.phase === 'playing') this.respawnAtCheckpoint();
    };
    this.input.onEscapeKey = () => this.pause(null);

    this.hud = new HUD(overlayRoot, this.level.checkpoints.length);
    this.menu = new Menu(overlayRoot, this.state.settings, this.state.bestTime, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartRun: () => this.startRun(),
      onMainMenu: () => this.toMainMenu(),
      onRestartFromFinish: () => this.startRun(),
      onSettingsChange: (s) => {
        this.state.settings = s;
        this.state.saveSettings();
        this.fpCamera.setSettings(s);
      },
    });

    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('pointerlockerror', this.onPointerLockError);
    window.addEventListener('resize', this.onResize);

    requestAnimationFrame(this.frame);
  }

  // ---------------------------------------------------------------------------
  // Game flow
  // ---------------------------------------------------------------------------

  /** Dev-only: state snapshot for automated checks. Not used by the game itself. */
  debugSnapshot(): Record<string, number | string | boolean> {
    const b = this.player.body;
    return {
      phase: this.state.phase,
      runTime: Number(this.state.runTime.toFixed(3)),
      x: Number(b.pos.x.toFixed(3)),
      y: Number(b.pos.y.toFixed(3)),
      z: Number(b.pos.z.toFixed(3)),
      vx: Number(b.vel.x.toFixed(3)),
      vy: Number(b.vel.y.toFixed(3)),
      vz: Number(b.vel.z.toFixed(3)),
      height: Number(b.height.toFixed(3)),
      grounded: b.grounded,
      sliding: this.player.sliding,
      wallRunning: this.player.isWallRunning,
      climbing: this.player.isClimbing,
      checkpoint: this.checkpoints.index,
      hspeed: Number(this.player.horizontalSpeed.toFixed(3)),
    };
  }

  /** Dev-only: starts a run without requesting pointer lock (headless test browsers). */
  debugStart(): void {
    this.checkpoints.reset();
    this.player.respawn(this.level.spawn);
    this.state.startRun();
    this.hud.setVisible(true);
    this.menu.hideAll();
  }

  /** Dev-only: places the player at a feet position and heading. */
  debugPlace(x: number, y: number, z: number, yaw: number): void {
    this.player.respawn({ x, y, z });
    this.fpCamera.setYaw(yaw);
  }

  private startRun(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.player.respawn(this.level.spawn);
    this.footDistance = 0;
    this.accumulator = 0;
    this.hud.setProgress(0);
    this.fpCamera.setYaw(0);
    this.state.startRun();
    this.hud.setVisible(true);
    this.menu.hideAll();
    this.input.requestPointerLock();
  }

  private resume(): void {
    this.audio.unlock();
    this.state.phase = 'playing';
    this.accumulator = 0;
    this.hud.setVisible(true);
    this.menu.hideAll();
    this.input.requestPointerLock();
  }

  private pause(note: string | null): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.releaseAll();
    this.hud.setVisible(false);
    this.audio.setSliding(false);
    this.audio.setWind(0);
    this.menu.show('pause');
    this.menu.setPauseNote(note, note !== null);
    if (this.input.isPointerLocked()) document.exitPointerLock();
  }

  private toMainMenu(): void {
    this.state.phase = 'menu';
    this.checkpoints.reset();
    this.player.respawn(this.level.spawn);
    this.hud.setVisible(false);
    this.audio.setSliding(false);
    this.audio.setWind(0);
    this.menu.setBestTime(this.state.bestTime);
    this.menu.show('main');
    if (this.input.isPointerLocked()) document.exitPointerLock();
  }

  private finishRun(): void {
    const isNewBest = this.state.completeRun();
    this.input.releaseAll();
    this.hud.setVisible(false);
    this.audio.levelComplete();
    this.audio.setSliding(false);
    this.audio.setWind(0);
    if (this.input.isPointerLocked()) document.exitPointerLock();
    this.menu.setBestTime(this.state.bestTime);
    this.menu.showFinish(this.state.completedTime ?? this.state.runTime, this.state.bestTime, isNewBest);
  }

  private respawnAtCheckpoint(): void {
    this.player.respawn(this.checkpoints.current.feet);
    this.footDistance = 0;
    this.hud.flashRespawn();
  }

  private readonly onPointerLockChange = (): void => {
    if (!this.input.isPointerLocked() && this.state.phase === 'playing') {
      this.pause(null);
    }
  };

  private readonly onPointerLockError = (): void => {
    if (this.state.phase === 'playing') {
      this.pause('The mouse could not be captured. Click Resume to try again.');
    }
  };

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.fpCamera.camera.aspect = w / h;
    this.fpCamera.camera.updateProjectionMatrix();
  };

  // ---------------------------------------------------------------------------
  // Loop
  // ---------------------------------------------------------------------------

  private readonly frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const frameDt = this.lastFrameTime ? Math.min(MAX_FRAME_DT, (now - this.lastFrameTime) / 1000) : 0;
    this.lastFrameTime = now;

    const mouse = this.input.takeMouseDelta();
    if (this.state.phase === 'playing') {
      if (this.input.isPointerLocked()) this.fpCamera.addLook(mouse.dx, mouse.dy);

      this.accumulator += frameDt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_STEPS_PER_FRAME && this.state.phase === 'playing') {
        this.fixedStep(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }
      if (steps >= MAX_STEPS_PER_FRAME) this.accumulator = 0;
    } else {
      this.accumulator = 0;
    }

    const alpha = this.accumulator / FIXED_DT;
    this.renderFrame(frameDt, alpha);
  };

  private fixedStep(dt: number): void {
    const sample = this.input.sample();
    this.lastStrafe = sample.strafe;
    this.player.update(dt, sample, this.fpCamera.heading);
    const events = this.player.drainEvents();

    if (events.jumped || events.wallJumped) {
      this.audio.jump();
      this.fpCamera.onJump();
    }
    if (events.landingFallSpeed > 2.2) {
      this.audio.land(Math.min(1, events.landingFallSpeed / 14));
      this.fpCamera.onLanding(events.landingFallSpeed);
    }
    if (events.slideStarted) this.audio.slideStart();
    if (events.wallRunStarted) this.audio.wallRun();
    if (events.climbStarted) this.audio.vault();

    if (this.player.sliding !== this.wasSliding) {
      this.wasSliding = this.player.sliding;
      this.audio.setSliding(this.wasSliding);
    }

    // Footsteps, one per stride length while grounded.
    if (this.player.isGrounded && !this.player.sliding && this.player.horizontalSpeed > 2) {
      this.footDistance += this.player.horizontalSpeed * dt;
      const stride = this.player.sprinting ? 2.4 : 1.9;
      if (this.footDistance >= stride) {
        this.footDistance = 0;
        this.audio.footstep(this.player.sprinting ? 1 : 0.7);
      }
    } else {
      this.footDistance = 0;
    }

    this.state.runTime += dt;

    const body = this.player.body;
    const aabb = this.player.physics.boxFor(body);

    const reached = this.checkpoints.check(aabb);
    if (reached) {
      this.hud.showCheckpoint(reached.name);
      this.hud.setProgress(this.checkpoints.index);
      this.audio.checkpoint();
    }

    let hint: string | null = null;
    for (const h of this.level.hints) {
      if (overlaps3(aabb, h.zone)) {
        hint = h.text;
        break;
      }
    }
    this.hud.setHint(hint);

    if (overlaps3(aabb, this.level.finish)) {
      this.finishRun();
      return;
    }

    if (body.pos.y < KILL_PLANE_Y) {
      this.respawnAtCheckpoint();
    }
  }

  private renderFrame(frameDt: number, alpha: number): void {
    const body = this.player.body;
    const prev = this.player.prevPos;
    const feed: CameraFeed = {
      x: prev.x + (body.pos.x - prev.x) * alpha,
      y: prev.y + (body.pos.y - prev.y) * alpha,
      z: prev.z + (body.pos.z - prev.z) * alpha,
      bodyHeight: body.height,
      horizontalSpeed: this.player.horizontalSpeed,
      grounded: this.player.isGrounded,
      strafe: this.state.phase === 'playing' ? this.lastStrafe : 0,
      wallSide: this.player.wallSide,
      climbProgress: this.player.climbProgress,
      climbing: this.player.isClimbing,
      stride: this.player.stride,
    };
    this.fpCamera.update(frameDt, feed);

    // Sun follows the player so shadows stay sharp around the route.
    this.sun.target.position.set(feed.x, feed.y, feed.z);
    this.sun.position.set(feed.x - 38, feed.y + 85, feed.z + 55);

    const playing = this.state.phase === 'playing';
    if (playing) {
      this.hud.setTime(this.state.runTime);
      this.hud.setSpeed(this.player.horizontalSpeed);
    }
    this.audio.setWind(playing ? this.player.horizontalSpeed / SPRINT_SPEED : 0);

    this.renderer.render(this.scene, this.fpCamera.camera);
  }
}
