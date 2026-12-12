/**
 * Game — top-level orchestrator. Owns the renderer, scene, lighting, the level,
 * the player and all UI, and runs the fixed-timestep loop that ties them
 * together. Also manages the state machine: menu → playing → paused/finished.
 */

import * as THREE from 'three';
import { GameState } from './GameState';
import { Input } from '../core/Input';
import { AudioManager } from '../audio/AudioManager';
import { Level } from '../world/Level';
import { CityGenerator, Backdrop } from '../world/CityGenerator';
import { Checkpoints } from '../world/Checkpoints';
import { PlayerController } from '../player/PlayerController';
import { PHYS } from '../player/PlayerPhysics';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';

const FIXED_DT = 1 / 120;
const MAX_FRAME = 0.1;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private clock = new THREE.Clock();
  private accumulator = 0;

  private state = new GameState();
  private input: Input;
  private audio: AudioManager;

  private level: Level;
  private backdrop: Backdrop;
  private checkpoints = new Checkpoints();
  private player: PlayerController;

  private hud: HUD;
  private menu: Menu;

  private sun!: THREE.DirectionalLight;
  private sunTarget = new THREE.Object3D();

  private playerBox = new THREE.Box3();
  private _sunOffset = new THREE.Vector3();

  constructor(container: HTMLElement) {
    // --- Renderer ---
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // --- Scene base ---
    this.scene.background = new THREE.Color(0xdcecfa);
    this.scene.fog = new THREE.Fog(0xdcecfa, 70, 380);

    // --- Level ---
    this.level = new Level();
    this.level.build();
    this.scene.add(this.level.group);
    for (const cp of this.level.checkpoints) {
      this.checkpoints.add('CHECKPOINT · ' + cp.name, cp.spawn, cp.yaw, cp.trigger);
    }

    // --- Sky + skyline backdrop ---
    const sky = CityGenerator.createSky(this.level.sunDirection);
    this.scene.add(sky);
    this.backdrop = CityGenerator.createSkyline(this.level.center, this.level.length);
    this.scene.add(this.backdrop.group);

    // Environment reflections from the sky (nice on glass + skyline).
    this.setupEnvironment(sky);

    // --- Lighting ---
    this.setupLights();

    // --- Systems ---
    this.audio = new AudioManager(this.state);
    this.input = new Input(this.renderer.domElement);
    this.player = new PlayerController(
      this.level.collision,
      this.input,
      this.state,
      this.audio,
      window.innerWidth / window.innerHeight,
    );
    this.scene.add(this.player.camera);
    this.player.spawn(this.level.spawnPos, this.level.spawnYaw);

    // --- UI ---
    this.hud = new HUD(container);
    this.menu = new Menu(container, this.state, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestart: () => this.restartRun(),
      onToMenu: () => this.toMenu(),
    });

    // --- Input wiring ---
    this.input.onPointerUnlock = () => {
      if (this.state.phase === 'playing') this.pause();
    };
    this.input.onEscape = () => {
      if (this.state.phase === 'playing') this.pause();
      else if (this.state.phase === 'paused') this.resume();
    };
    this.input.onRestart = () => {
      if (this.state.phase === 'playing') this.respawn(true);
    };

    this.renderer.domElement.addEventListener('click', () => {
      if (this.state.phase === 'paused') this.resume();
    });

    window.addEventListener('resize', this.onResize);

    // Reveal: hide the loading screen, show menu.
    requestAnimationFrame(() => {
      this.menu.hideLoading();
      this.menu.showMenu();
    });

    this.clock.start();
    this.renderer.setAnimationLoop(this.loop);
  }

  private setupEnvironment(sky: THREE.Mesh) {
    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new THREE.Scene();
      const skyClone = new THREE.Mesh(sky.geometry, sky.material);
      envScene.add(skyClone);
      const rt = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = rt.texture;
      pmrem.dispose();
    } catch {
      /* reflections are optional */
    }
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight(0xdfefff, 0x9aa7b2, 0.75);
    this.scene.add(hemi);

    const ambient = new THREE.AmbientLight(0xffffff, 0.25);
    this.scene.add(ambient);

    this.sun = new THREE.DirectionalLight(0xfff3e2, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const cam = this.sun.shadow.camera;
    cam.near = 1;
    cam.far = 180;
    cam.left = -34;
    cam.right = 34;
    cam.top = 34;
    cam.bottom = -34;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun);
    this.scene.add(this.sunTarget);
    this.sun.target = this.sunTarget;
  }

  // ---------------------------------------------------------- state machine
  private startRun() {
    this.audio.resume();
    this.checkpoints.reset();
    this.player.spawn(this.level.spawnPos, this.level.spawnYaw);
    this.state.resetTimer();
    this.state.startTimer();
    this.menu.hideMenu();
    this.hud.resetHints();
    this.hud.show();
    this.state.phase = 'playing';
    this.input.requestLock();
  }

  private restartRun() {
    this.menu.hidePause();
    this.menu.hideFinish();
    this.startRun();
  }

  private pause() {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.input.exitLock();
    this.audio.setWind(0);
    this.menu.showPause();
  }

  private resume() {
    if (this.state.phase !== 'paused') return;
    this.menu.hidePause();
    this.state.phase = 'playing';
    this.audio.resume();
    this.input.requestLock();
  }

  private toMenu() {
    this.state.phase = 'menu';
    this.input.exitLock();
    this.audio.setWind(0);
    this.hud.hide();
    this.menu.hidePause();
    this.menu.hideFinish();
    this.menu.showMenu();
    // Reset the player to the start so the menu backdrop looks right.
    this.player.spawn(this.level.spawnPos, this.level.spawnYaw);
  }

  private finishLevel() {
    if (this.state.phase !== 'playing') return;
    const isBest = this.state.finishRun();
    this.state.phase = 'finished';
    this.input.exitLock();
    this.audio.setWind(0);
    this.audio.playFinish();
    this.hud.hide();
    this.menu.showFinish(this.state.runTime, this.state.bestTime, isBest);
  }

  private respawn(fromKey: boolean) {
    const { spawn, yaw } = this.checkpoints.respawn();
    this.player.spawn(spawn, yaw);
    this.hud.flash();
    if (!fromKey) this.audio.trigger('land', 2);
  }

  // ------------------------------------------------------------------ loop
  private loop = () => {
    let frameDt = this.clock.getDelta();
    if (frameDt > MAX_FRAME) frameDt = MAX_FRAME;

    if (this.state.phase === 'playing') {
      this.accumulator += frameDt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 8) {
        this.player.fixedUpdate(FIXED_DT);
        this.state.tickTimer(FIXED_DT);
        this.accumulator -= FIXED_DT;
        steps++;
      }
      // Avoid spiral if we fell badly behind.
      if (this.accumulator > FIXED_DT * 8) this.accumulator = 0;

      this.player.frameUpdate(frameDt);
      this.postPhysics();
      this.updateHud(frameDt);
    } else {
      // Keep the camera effects alive (gentle idle) without advancing physics.
      this.player.frameUpdate(frameDt);
    }

    this.updateSun();
    this.renderer.render(this.scene, this.player.camera);
    this.input.endFrame();
  };

  private postPhysics() {
    const feet = this.player.getFeet();

    // Fall death -> respawn at last checkpoint.
    if (feet.y < this.level.deathY) {
      this.respawn(false);
      return;
    }

    this.player.getBox(this.playerBox);

    // Checkpoints.
    const cp = this.checkpoints.update(this.playerBox);
    if (cp) {
      this.hud.showCheckpoint(cp.name.replace('CHECKPOINT · ', ''));
      this.audio.playCheckpoint();
    }

    // Finish.
    if (this.playerBox.intersectsBox(this.level.finishTrigger)) {
      this.finishLevel();
    }
  }

  private updateHud(dt: number) {
    this.hud.setTimer(this.state.runTime);
    const speed = this.player.physics.horizontalSpeed();
    this.hud.setSpeed(speed, PHYS.sprintSpeed * 1.4);

    // Section name by player X.
    const x = this.player.getFeet().x;
    let name = this.level.sections[0]?.name ?? '';
    for (const s of this.level.sections) if (x >= s.x) name = s.name;
    this.hud.setSection(name);

    const label = this.player.moveLabel;
    const interactive =
      label === 'WALL RUN' || label === 'SLIDE' || label === 'VAULT' || label === 'MANTLE';
    this.hud.setMoveState(label, interactive);
    this.hud.update(dt);
  }

  private updateSun() {
    // Keep the shadow frustum centred on the player for crisp nearby shadows.
    const feet = this.player.getFeet();
    this._sunOffset.copy(this.level.sunDirection).multiplyScalar(60);
    this.sun.position.copy(feet).add(this._sunOffset);
    this.sunTarget.position.copy(feet);
    this.sunTarget.updateMatrixWorld();
  }

  private onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.player.fpCamera.setAspect(w / h);
  };
}
