import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { PALETTE, PHYS, RENDER } from '../core/constants';
import { createSky, type SkyHandles } from '../world/Sky';
import { Materials } from '../world/Materials';
import { Level } from '../world/Level';
import { createBackgroundCity, type BackgroundCity } from '../world/CityGenerator';
import { Checkpoints } from '../world/Checkpoints';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { PlayerController, MoveState } from '../player/PlayerController';
import { AudioManager } from '../audio/AudioManager';
import { Input } from './Input';
import { GameState } from './GameState';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

/** Top-level game: owns rendering, the systems, the loop and all screen flow. */
export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly composer: EffectComposer;
  private readonly bloom: UnrealBloomPass;
  private readonly clock = new THREE.Clock();

  private readonly sky: SkyHandles;
  private readonly materials: Materials;
  private readonly level: Level;
  private readonly city: BackgroundCity;
  private readonly sun: THREE.DirectionalLight;

  private readonly fpsCam: FirstPersonCamera;
  private readonly body: PlayerBody;
  private readonly audio = new AudioManager();
  private readonly controller: PlayerController;

  private readonly input: Input;
  private readonly state = new GameState();
  private readonly checkpoints: Checkpoints;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private menuAngle = 0;
  private readonly tmp = new THREE.Vector3();

  constructor(private readonly mount: HTMLElement) {
    // ---- renderer ----
    this.renderer = new THREE.WebGLRenderer({
      antialias: false, // composer handles AA (MSAA RT)
      powerPreference: 'high-performance',
      stencil: false,
    });
    THREE.ColorManagement.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = RENDER.exposure;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap; // radius-honoring soft shadows on r171
    const ratio = Math.min(window.devicePixelRatio || 1, RENDER.dprCap);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setClearColor(PALETTE.clear, 1);
    mount.appendChild(this.renderer.domElement);

    // ---- scene basics ----
    this.scene.fog = new THREE.FogExp2(PALETTE.fog, RENDER.fogDensity);

    this.sky = createSky(this.renderer);
    this.scene.environment = this.sky.environment;
    this.scene.add(this.sky.group);

    this.setupLights();
    this.sun = this.scene.getObjectByName('sun') as THREE.DirectionalLight;

    this.materials = new Materials();
    this.level = new Level(this.materials);
    this.scene.add(this.level.group);

    this.city = createBackgroundCity();
    this.scene.add(this.city.group);

    // ---- player ----
    const aspect = window.innerWidth / window.innerHeight;
    this.fpsCam = new FirstPersonCamera(aspect);
    this.body = new PlayerBody(this.materials);
    this.fpsCam.camera.add(this.body.group);
    this.scene.add(this.fpsCam.camera);
    this.controller = new PlayerController(this.level.world, this.body, this.audio, this.fpsCam);

    // ---- post ----
    const db = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(db.x, db.y, {
      type: THREE.HalfFloatType,
      samples: 4,
    });
    this.composer = new EffectComposer(this.renderer, rt);
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    this.composer.addPass(new RenderPass(this.scene, this.fpsCam.camera));
    this.bloom = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      RENDER.bloomStrength,
      RENDER.bloomRadius,
      RENDER.bloomThreshold,
    );
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    // ---- UI + input ----
    this.hud = new HUD(mount);
    this.input = new Input(this.renderer.domElement);
    this.checkpoints = new Checkpoints(this.level);
    this.checkpoints.onActivate = (cp) => {
      this.hud.showToast(`CHECKPOINT ${cp.index}`);
      this.audio.checkpoint();
    };
    this.checkpoints.onFinish = () => this.finishLevel();

    this.menu = new Menu(mount, this.state, {
      onStart: () => this.startRun(),
      onResume: () => this.resumeGame(),
      onRestart: () => this.startRun(),
      onMainMenu: () => this.toMainMenu(),
      onSettingsChange: () => this.applySettings(),
    });

    this.input.onRestart = () => {
      if (this.state.phase === 'playing') this.respawn(false);
    };
    this.input.onPauseKey = () => {
      if (this.state.phase === 'playing') this.pauseGame();
      else if (this.state.phase === 'paused') this.resumeGame();
    };

    this.renderer.domElement.addEventListener('click', this.onCanvasClick);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    window.addEventListener('resize', this.onResize);

    this.applySettings();
    this.setMenuCamera();
    this.menu.showMain();
    this.clock.start();
    this.renderer.setAnimationLoop(this.loop);
  }

  private setupLights(): void {
    const sun = new THREE.DirectionalLight(PALETTE.sun, 3.0);
    sun.name = 'sun';
    sun.castShadow = true;
    sun.shadow.mapSize.set(RENDER.shadowMapSize, RENDER.shadowMapSize);
    const h = RENDER.shadowFrustumHalf;
    sun.shadow.camera.left = -h;
    sun.shadow.camera.right = h;
    sun.shadow.camera.top = h;
    sun.shadow.camera.bottom = -h;
    sun.shadow.camera.near = 0.5;
    sun.shadow.camera.far = RENDER.shadowCamFar;
    sun.shadow.bias = RENDER.shadowBias;
    sun.shadow.normalBias = RENDER.shadowNormalBias;
    sun.shadow.radius = RENDER.shadowRadius;
    this.scene.add(sun);
    this.scene.add(sun.target);

    const hemi = new THREE.HemisphereLight(PALETTE.hemiSky, PALETTE.hemiGround, 0.6);
    this.scene.add(hemi);
    const ambient = new THREE.AmbientLight('#cbd8e8', 0.1);
    this.scene.add(ambient);
    const fill = new THREE.DirectionalLight(PALETTE.fillLight, 0.2);
    fill.position.set(-60, 70, -40);
    this.scene.add(fill);
  }

  // ---- screen flow ----------------------------------------------------------

  private startRun(): void {
    this.audio.resume();
    this.applySettings();
    this.state.startRun();
    this.checkpoints.reset();
    const s = this.level.spawn;
    this.controller.teleportTo(s.x, s.y, s.z, s.yawDeg);
    this.menu.hide();
    this.hud.show();
    this.input.enabled = true;
    this.input.requestLock();
  }

  private pauseGame(): void {
    if (this.state.phase !== 'playing') return;
    this.state.pause();
    this.input.enabled = false;
    this.input.exitLock();
    this.audio.setWind(0);
    this.hud.hide();
    this.menu.showPause();
  }

  private resumeGame(): void {
    if (this.state.phase !== 'paused') return;
    this.state.resume();
    this.menu.hide();
    this.hud.show();
    this.input.enabled = true;
    this.input.requestLock();
  }

  private toMainMenu(): void {
    this.state.phase = 'menu';
    this.input.enabled = false;
    this.input.exitLock();
    this.audio.setWind(0);
    this.hud.hide();
    this.setMenuCamera();
    this.menu.showMain();
  }

  private finishLevel(): void {
    const result = this.state.finish();
    this.audio.finish();
    this.audio.setWind(0);
    this.input.enabled = false;
    this.input.exitLock();
    this.hud.hide();
    this.menu.showFinish(result);
  }

  private respawn(toStart: boolean): void {
    const cp = toStart ? this.level.checkpoints[0] : this.checkpoints.respawn;
    this.controller.teleportTo(cp.x, cp.y, cp.z, cp.yawDeg);
    this.audio.setWind(0);
    this.hud.showToast('RESPAWN');
  }

  private applySettings(): void {
    const s = this.state.settings;
    this.fpsCam.sensitivity = s.sensitivity;
    this.fpsCam.reducedMotion = s.reducedMotion;
    this.audio.setVolume(s.volume);
    this.audio.setEnabled(true);
  }

  private setMenuCamera(): void {
    const cam = this.fpsCam.camera;
    cam.position.set(-16, 27, -4);
    cam.lookAt(0, 20.5, 34);
  }

  // ---- loop -----------------------------------------------------------------

  private readonly loop = (): void => {
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.sky.update(dt);

    if (this.state.phase === 'playing') {
      this.controller.update(dt, this.input);
      this.state.tick(dt);
      this.checkpoints.update(this.controller.position);
      if (this.controller.position.y < this.level.killPlaneY) this.respawn(false);

      this.hud.setTime(this.state.runTime);
      this.hud.setSpeed(this.controller.speed / PHYS.sprintSpeed);
      this.hud.setHints(this.hintFor(this.controller.moveState));
      this.hud.update(dt);
    } else if (this.state.phase === 'menu') {
      this.menuAngle += dt * 0.06;
      const r = 30;
      this.fpsCam.camera.position.set(Math.sin(this.menuAngle) * r, 27, 34 + Math.cos(this.menuAngle) * r);
      this.fpsCam.camera.lookAt(0, 20.5, 150);
    }

    // Sun follows the player (keeps shadows crisp over the long course); snap to
    // a coarse grid to reduce edge crawl as it moves.
    const focus = this.state.phase === 'playing' ? this.controller.position : this.fpsCam.camera.position;
    const snap = 0.5;
    const fx = Math.round(focus.x / snap) * snap;
    const fz = Math.round(focus.z / snap) * snap;
    this.sun.position.set(fx + this.sky.sunDirection.x * 180, focus.y + this.sky.sunDirection.y * 180, fz + this.sky.sunDirection.z * 180);
    this.sun.target.position.set(fx, focus.y, fz);
    this.sun.target.updateMatrixWorld();

    // Sky dome recentres on the camera so it is never clipped.
    this.fpsCam.camera.getWorldPosition(this.tmp);
    this.sky.group.position.copy(this.tmp);

    // Flush input edges + mouse delta EVERY frame, not only while playing: an
    // edge latched (jump/slide/vault) in the instant before a pause would
    // otherwise survive the pause and fire on the first frame after resume.
    this.input.endFrame();

    this.composer.render();
  };

  private hintFor(state: MoveState): string {
    switch (state) {
      case MoveState.Sliding:
        return 'SLIDING — <b>Space</b> to jump out · release <b>Ctrl</b> to stand';
      case MoveState.WallRunLeft:
      case MoveState.WallRunRight:
        return 'WALL-RUNNING — <b>Space</b> to jump off the wall';
      case MoveState.Vaulting:
      case MoveState.Mantling:
        return 'VAULTING';
      case MoveState.Airborne:
        return 'AIRBORNE — steer with <b>WASD</b>';
      default:
        return '<b>WASD</b> move · <b>Shift</b> sprint · <b>Space</b> jump · <b>Ctrl</b> slide · <b>E</b> vault';
    }
  }

  private readonly onCanvasClick = (): void => {
    if (this.state.phase === 'playing' && !this.input.locked) this.input.requestLock();
  };

  private readonly onPointerLockChange = (): void => {
    if (!this.input.locked && this.state.phase === 'playing') this.pauseGame();
    this.hud.showLockPrompt(this.state.phase === 'playing' && !this.input.locked);
  };

  private readonly onResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, RENDER.dprCap);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(w, h);
    this.fpsCam.camera.aspect = w / h;
    this.fpsCam.camera.updateProjectionMatrix();
    this.composer.setPixelRatio(ratio);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
  };

  dispose(): void {
    this.renderer.setAnimationLoop(null);
    window.removeEventListener('resize', this.onResize);
    this.renderer.domElement.removeEventListener('click', this.onCanvasClick);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.input.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.sky.dispose();
    this.level.dispose();
    this.city.dispose();
    this.body.dispose();
    this.materials.dispose();
    this.audio.dispose();
    this.composer.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
