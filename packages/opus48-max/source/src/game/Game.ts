import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { PHYSICS, PLAYER, WORLD } from '../config';
import { CollisionWorld } from '../world/CollisionWorld';
import { Materials } from '../world/Materials';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { createSky, SkyRig } from '../world/Sky';
import { Checkpoints } from '../world/Checkpoints';
import { Input } from '../player/Input';
import { PlayerController } from '../player/PlayerController';
import { PlayerBody } from '../player/PlayerBody';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Settings } from '../ui/Settings';
import { AudioManager } from '../audio/AudioManager';
import { GameState, State } from './GameState';

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private composer: EffectComposer;
  private bloomPass: UnrealBloomPass;

  private sun: THREE.DirectionalLight;
  private sky: SkyRig;

  private world = new CollisionWorld();
  private materials = new Materials();
  private level: Level;
  private city: CityGenerator;
  private checkpoints: Checkpoints;

  private input = new Input();
  private controller: PlayerController;
  private body: PlayerBody;

  private hud: HUD;
  private menu: Menu;
  private settings = new Settings();
  private audio = new AudioManager();
  private gameState = new GameState();

  private accumulator = 0;
  private lastTime = 0;
  private elapsed = 0;
  private debugFrozen = false;

  constructor(root: HTMLElement) {
    // --- Renderer ---
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    root.appendChild(this.renderer.domElement);

    // --- Scene / fog / sky ---
    this.scene.fog = new THREE.Fog(WORLD.FOG_COLOR, WORLD.FOG_NEAR, WORLD.FOG_FAR);
    this.sky = createSky(this.scene);

    // --- Lights ---
    const hemi = new THREE.HemisphereLight(WORLD.HEMI_SKY, WORLD.HEMI_GROUND, WORLD.HEMI_INTENSITY);
    this.scene.add(hemi);

    this.sun = new THREE.DirectionalLight(WORLD.SUN_COLOR, WORLD.SUN_INTENSITY);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -48; sc.right = 48; sc.top = 48; sc.bottom = -48;
    sc.near = 1; sc.far = 420;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // --- World ---
    this.level = new Level(this.scene, this.world, this.materials);
    this.level.collectPulseMaterials();
    this.city = new CityGenerator(this.materials);
    this.scene.add(this.city.group);
    this.checkpoints = new Checkpoints(this.level);

    // --- Player ---
    const aspect = window.innerWidth / window.innerHeight;
    this.controller = new PlayerController(this.input, this.world, aspect, this.level.spawn.yaw);
    this.scene.add(this.controller.camera);
    this.body = new PlayerBody(this.controller.camera);
    this.controller.respawn(this.level.spawn.position, this.level.spawn.yaw);

    // --- Postprocessing (bloom) ---
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.controller.camera));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.38, // strength
      0.6, // radius
      0.86, // threshold
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // --- UI ---
    this.hud = new HUD(document.body);
    this.hud.setVisible(false);
    this.hud.setProgress(0, this.checkpoints.total);
    this.menu = new Menu(document.body, this.settings, {
      onStart: () => this.startGame(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.onRestart(),
      onMainMenu: () => this.toMainMenu(),
      onSettingsChanged: () => this.applySettings(),
    });

    this.applySettings();
    this.bindEvents();
    this.lastTime = performance.now();
    requestAnimationFrame(this.loop);
  }

  // --- settings / events ----------------------------------------------

  private applySettings(): void {
    this.controller.fpCam.setSensitivity(this.settings.sensitivityRadians);
    this.controller.fpCam.setMotionScale(this.settings.motionScale);
    this.audio.setEnabled(this.settings.data.audio);
    this.bloomPass.enabled = this.settings.data.bloom;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    // Clicking the canvas while playing (but unlocked) re-locks the pointer.
    this.renderer.domElement.addEventListener('click', () => {
      if (this.gameState.state === State.Playing && !document.pointerLockElement) {
        this.requestLock();
      }
    });
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloomPass.setSize(w, h);
    this.controller.fpCam.setAspect(w / h);
  };

  private requestLock(): void {
    this.renderer.domElement.requestPointerLock();
  }

  private onPointerLockChange = (): void => {
    const locked = !!document.pointerLockElement;
    if (locked) {
      this.input.setEnabled(true);
      if (this.gameState.state === State.Paused) {
        this.gameState.state = State.Playing;
        this.menu.hide();
        this.hud.setVisible(true);
      }
    } else {
      this.input.setEnabled(false);
      // Losing the lock mid-run pauses (e.g. the player pressed Esc).
      if (this.gameState.state === State.Playing) {
        this.gameState.state = State.Paused;
        this.menu.showPause();
        this.audio.setSlide(false, 0);
        this.audio.setWind(0);
      }
    }
  };

  // --- state transitions ----------------------------------------------

  private beginRun(): void {
    this.audio.resume();
    this.audio.setEnabled(this.settings.data.audio);
    this.checkpoints.reset();
    this.gameState.startRun();
    this.controller.respawn(this.level.spawn.position, this.level.spawn.yaw);
    this.hud.setVisible(true);
    this.hud.setProgress(0, this.checkpoints.total);
    this.menu.hide();
    this.accumulator = 0;
  }

  private startGame(): void {
    this.beginRun();
    this.requestLock();
  }

  /** Start a run without pointer lock — used only by the headless test harness. */
  debugStart(): void {
    this.beginRun();
    this.input.setEnabled(true);
  }

  /** Read-only state surface for the headless test harness. */
  get debug() {
    return {
      player: this.controller.player,
      controller: this.controller,
      checkpoints: this.checkpoints,
      state: () => this.gameState.state,
      runTime: () => this.gameState.runTime,
      freeze: (v: boolean) => { this.debugFrozen = v; },
      sample: () => this.debugSample(0),
      simulate: (
        frames: number,
        held: Record<string, boolean> = {},
        presses: Record<string, boolean> = {},
      ) => this.debugSimulate(frames, held, presses),
    };
  }

  private debugSample(yPeak: number) {
    const p = this.controller.player;
    return {
      x: +p.position.x.toFixed(2), y: +p.position.y.toFixed(2), z: +p.position.z.toFixed(2),
      speed: +p.horizontalSpeed.toFixed(2), mode: p.mode, grounded: p.grounded,
      height: +p.height.toFixed(2), yPeak: +yPeak.toFixed(2),
      finished: this.gameState.state === State.Finished,
      runTime: +this.gameState.runTime.toFixed(2),
    };
  }

  /** Deterministically advance the fixed-step simulation without rendering,
   *  so mechanics can be validated independent of (slow software) render FPS. */
  private debugSimulate(
    frames: number,
    held: Record<string, boolean>,
    presses: Record<string, boolean>,
  ) {
    this.debugFrozen = true;
    this.gameState.state = State.Playing;
    this.input.setEnabled(true);
    const holds = ['forward', 'back', 'left', 'right', 'sprint', 'slide', 'jump', 'interact'] as const;
    for (const a of holds) this.input.debugHold(a, !!held[a]);

    let yPeak = this.controller.player.position.y;
    for (let i = 0; i < frames; i++) {
      if (i === 0) {
        for (const a of Object.keys(presses)) {
          if (presses[a]) this.input.debugPressOnce(a as never);
        }
      }
      this.controller.beginFrame();
      this.controller.fixedStep(PHYSICS.FIXED_DT);
      this.gameState.tick(PHYSICS.FIXED_DT);
      this.controller.endFrame(PHYSICS.FIXED_DT);
      yPeak = Math.max(yPeak, this.controller.player.position.y);

      const ev = this.checkpoints.update(this.controller.player.position);
      if (ev.fell) this.respawnToCheckpoint();
      else if (ev.finished) { this.gameState.finishRun(); break; }
      else if (ev.reachedCheckpoint) {
        this.hud.setProgress(this.checkpoints.reachedCount, this.checkpoints.total);
      }
    }
    return this.debugSample(yPeak);
  }

  private resumeGame(): void {
    this.audio.resume();
    this.requestLock();
  }

  private onRestart(): void {
    if (this.gameState.state === State.Finished) {
      // Full restart from the finish screen.
      this.startGame();
    } else {
      // Restart at the latest checkpoint from the pause menu.
      this.respawnToCheckpoint();
      this.requestLock();
    }
  }

  private toMainMenu(): void {
    this.gameState.state = State.Menu;
    if (document.pointerLockElement) document.exitPointerLock();
    this.input.setEnabled(false);
    this.hud.setVisible(false);
    this.hud.clearHint();
    this.audio.setSlide(false, 0);
    this.audio.setWind(0);
    this.menu.showMain();
  }

  private respawnToCheckpoint(): void {
    const cp = this.checkpoints.current;
    this.controller.respawn(cp.position, cp.yaw);
    this.accumulator = 0;
    this.audio.setSlide(false, 0);
  }

  private finishLevel(): void {
    const isNew = this.gameState.finishRun();
    this.audio.finish();
    this.audio.setSlide(false, 0);
    this.audio.setWind(0);
    if (document.pointerLockElement) document.exitPointerLock();
    this.input.setEnabled(false);
    this.hud.setVisible(false);
    this.menu.showFinish(this.gameState.runTime, this.gameState.bestTime, isNew);
  }

  // --- main loop ------------------------------------------------------

  private loop = (now: number): void => {
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.elapsed += dt;

    if (this.debugFrozen) {
      // Headless harness drives the simulation manually; just render.
    } else if (this.gameState.state === State.Playing) {
      this.simulate(dt);
    } else {
      this.menuCamera();
    }

    // Keep the sun and its shadow frustum anchored around the player.
    this.updateSunAndShadow();
    this.level.update(this.elapsed);

    if (this.bloomPass.enabled) this.composer.render();
    else this.renderer.render(this.scene, this.controller.camera);

    requestAnimationFrame(this.loop);
  };

  private simulate(dt: number): void {
    const p = this.controller.player;
    this.controller.beginFrame();

    this.accumulator += dt;
    let steps = 0;
    while (this.accumulator >= PHYSICS.FIXED_DT && steps < PHYSICS.MAX_SUBSTEPS) {
      this.controller.fixedStep(PHYSICS.FIXED_DT);
      this.gameState.tick(PHYSICS.FIXED_DT);
      this.accumulator -= PHYSICS.FIXED_DT;
      steps++;
    }
    if (steps >= PHYSICS.MAX_SUBSTEPS) this.accumulator = 0;

    this.controller.endFrame(dt);
    this.body.update(dt, {
      speed: p.horizontalSpeed,
      grounded: p.grounded,
      sprinting: p.horizontalSpeed > PLAYER.WALK_SPEED + 0.5,
      mode: p.mode,
      armReach: p.actionArmReach,
      wallSide: p.wallSide,
    });

    this.handleFeedback();

    // Restart-at-checkpoint hotkey (R).
    if (this.controller.wantRestart) {
      this.controller.wantRestart = false;
      this.respawnToCheckpoint();
      return;
    }

    // Progress / finish / fall.
    const events = this.checkpoints.update(p.position);
    if (events.fell) {
      this.respawnToCheckpoint();
    } else if (events.finished) {
      this.finishLevel();
      return;
    } else {
      if (events.reachedCheckpoint) {
        this.audio.checkpoint();
        this.hud.showCheckpoint(events.reachedCheckpoint.label);
        this.hud.setProgress(this.checkpoints.reachedCount, this.checkpoints.total);
      }
      if (events.hint) this.hud.showHint(events.hint);
    }

    // HUD + ambient audio.
    this.hud.setTime(this.gameState.runTime);
    this.hud.setSpeed(p.horizontalSpeed);
    this.hud.update(dt);

    const speed01 = THREE.MathUtils.clamp(
      (p.horizontalSpeed - PLAYER.WALK_SPEED) / (PLAYER.SPRINT_SPEED - PLAYER.WALK_SPEED),
      0,
      1,
    );
    this.audio.setWind(p.grounded ? speed01 * 0.6 : speed01);
    this.audio.setSlide(p.mode === 'slide', speed01);
  }

  private handleFeedback(): void {
    const p = this.controller.player;
    if (p.justJumped && !p.justWallJump) this.audio.jump();
    if (p.justWallJump) this.audio.wallJump();
    if (p.justLanded) this.audio.land(p.landingImpact);
    if (p.footstep) this.audio.footstep();
  }

  private updateSunAndShadow(): void {
    const cam = this.controller.camera;
    // Anchor the shadow volume a little ahead of the camera along the route.
    const focusX = cam.position.x;
    const focusY = Math.max(cam.position.y - PLAYER.EYE_STAND, WORLD.GROUND_Y + 24);
    const focusZ = cam.position.z + 6;
    this.sun.target.position.set(focusX, focusY, focusZ);
    this.sun.position.set(
      focusX + this.sky.sunDir.x * 160,
      focusY + this.sky.sunDir.y * 160,
      focusZ + this.sky.sunDir.z * 160,
    );
    this.sun.target.updateMatrixWorld();
    // Keep the sun glow infinitely far in its fixed sky direction.
    this.sky.sunSprite.position.set(
      cam.position.x + this.sky.sunDir.x * 600,
      cam.position.y + this.sky.sunDir.y * 600,
      cam.position.z + this.sky.sunDir.z * 600,
    );
  }

  private menuCamera(): void {
    // Slow aerial orbit over the opening rooftops for the title screen.
    const t = this.elapsed * 0.08;
    const r = 40;
    const cam = this.controller.camera;
    cam.position.set(Math.sin(t) * r, 46, 44 - Math.cos(t) * r);
    cam.lookAt(0, 28, 70);
  }
}
