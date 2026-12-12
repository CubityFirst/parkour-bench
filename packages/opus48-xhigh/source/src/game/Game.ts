import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  DirectionalLight,
  Fog,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
  Mesh,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { State, GameState } from './GameState';
import { Input, ActionKey } from './Input';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { PlayerBody } from '../player/PlayerBody';
import { Move } from '../player/ParkourSystem';
import { PHYS } from '../player/PlayerPhysics';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { LEVEL } from '../world/LevelData';

const FIXED = 1 / 120;

export class Game {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera: PerspectiveCamera;
  private composer: EffectComposer;
  private bloom: UnrealBloomPass;

  private sun!: DirectionalLight;

  private world = new CollisionWorld();
  private level: Level;
  private fpsCam: FirstPersonCamera;
  private player: PlayerController;
  private audio = new AudioManager();
  private input: Input;
  private hud: HUD;
  private menu: Menu;

  private gs = new GameState();

  private last = performance.now();
  private acc = 0;
  private cinematicAngle = 0;
  private wasLocked = false;

  constructor(private container: HTMLElement) {
    // --- renderer ---
    this.renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = 2; // PCFSoftShadowMap
    container.appendChild(this.renderer.domElement);

    // --- camera ---
    this.camera = new PerspectiveCamera(76, window.innerWidth / window.innerHeight, 0.1, 1200);
    this.camera.position.set(18, 12, 24);
    this.scene.add(this.camera);

    // --- scene atmosphere ---
    this.scene.fog = new Fog(0xd6e8f6, 55, 360);
    this.setupSky();
    this.setupLights();

    // --- world ---
    this.level = new Level(this.scene, this.world);
    new CityGenerator(this.scene);

    // --- player ---
    this.fpsCam = new FirstPersonCamera(this.camera);
    const body = new PlayerBody(this.scene, this.camera);
    this.input = new Input(this.renderer.domElement);
    this.player = new PlayerController(this.world, this.fpsCam, this.input, this.audio, body);
    this.player.setSpawn(new Vector3(LEVEL.spawn.x, LEVEL.spawn.y, LEVEL.spawn.z), LEVEL.spawn.yaw);

    // --- UI ---
    this.hud = new HUD(this.container);
    this.menu = new Menu(this.container);

    // --- post ---
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bloom = new UnrealBloomPass(new Vector2(window.innerWidth, window.innerHeight), 0.34, 0.5, 0.86);
    this.composer.addPass(this.bloom);
    this.composer.addPass(new OutputPass());

    this.bindEvents();
    this.applySettings();

    this.gs.state = State.Menu;
    this.menu.showMain();
    this.hud.setBest(this.gs.bestTime);

    // expose a tiny debug surface for the headless smoke test
    (window as unknown as { game: Game }).game = this;

    window.addEventListener('resize', this.onResize);
    requestAnimationFrame(this.loop);
  }

  // =========================================================================
  private setupSky() {
    const geo = new SphereGeometry(700, 24, 14);
    const mat = new ShaderMaterial({
      uniforms: {
        topColor: { value: new Color(0x3f7fd0) },
        bottomColor: { value: new Color(0xdfeefb) },
        offset: { value: 50 },
        exponent: { value: 0.7 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPosition = wp.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
          float t = pow(max(h, 0.0), exponent);
          gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
        }`,
      side: BackSide,
      depthWrite: false,
      fog: false,
    });
    const sky = new Mesh(geo, mat);
    this.scene.add(sky);
  }

  private setupLights() {
    const hemi = new HemisphereLight(0xe3f1ff, 0xaab2bd, 0.95);
    this.scene.add(hemi);

    const sun = new DirectionalLight(0xfff6ea, 2.75);
    sun.position.set(60, 90, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 240;
    const s = 46;
    sun.shadow.camera.left = -s;
    sun.shadow.camera.right = s;
    sun.shadow.camera.top = s;
    sun.shadow.camera.bottom = -s;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);
    this.scene.add(sun.target);
    this.sun = sun;
  }

  // =========================================================================
  private bindEvents() {
    this.menu.onStart = () => this.startRun(true);
    this.menu.onResume = () => this.resume();
    this.menu.onRestart = () => this.startRun(true);
    this.menu.onToMenu = () => this.toMenu();
    this.menu.onSettingsChange = () => this.applySettings();

    this.input.onPointerLockChange = (locked) => {
      if (locked) {
        this.wasLocked = true;
        if (this.gs.state === State.Paused) this.enterPlaying();
      } else {
        // Only treat a *real* unlock (Esc) as a pause; ignore a failed lock
        // request (e.g. headless) so the game never wedges out of Playing.
        if (this.wasLocked && this.gs.state === State.Playing) this.pause();
        this.wasLocked = false;
      }
    };

    this.level.onFinish = () => this.finishRun();
    this.level.checkpoints.onActivate = (cp, index) => {
      this.player.setSpawn(new Vector3(cp.x, cp.y + 0.05, cp.z), cp.yaw);
      this.hud.toast(cp.name);
      this.audio.checkpoint();
      this.level.markCheckpointActivated(index);
    };
  }

  private applySettings() {
    const s = this.menu.settings;
    this.fpsCam.setSensitivity(s.sensitivity);
    this.fpsCam.setReduceMotion(s.reduceMotion);
    this.audio.setVolume(s.volume);
  }

  // =========================================================================
  // state transitions
  // =========================================================================
  private startRun(resetToStart: boolean) {
    this.audio.resume();
    this.applySettings();
    if (resetToStart) {
      this.level.reset();
      this.player.setSpawn(new Vector3(LEVEL.spawn.x, LEVEL.spawn.y, LEVEL.spawn.z), LEVEL.spawn.yaw);
    }
    this.player.respawn();
    this.menu.hideAll();
    this.hud.show();
    this.gs.startRun();
    this.gs.state = State.Playing;
    this.acc = 0;
    this.input.requestLock();
  }

  private enterPlaying() {
    if (this.gs.state === State.Paused) {
      this.gs.resumeTimer();
    }
    this.gs.state = State.Playing;
    this.menu.hideAll();
    this.hud.show();
  }

  private resume() {
    this.audio.resume();
    this.input.requestLock();
  }

  private pause() {
    this.gs.state = State.Paused;
    this.gs.pauseTimer();
    this.silenceContinuous();
    this.menu.showPause();
  }

  /** Silence looping movement sfx when leaving active play. */
  private silenceContinuous() {
    this.audio.slide(false);
    this.audio.setWind(0);
  }

  private toMenu() {
    this.gs.state = State.Menu;
    this.gs.stopTimer();
    this.silenceContinuous();
    this.input.exitLock();
    this.menu.showMain();
    this.hud.hide();
    this.hud.setBest(this.gs.bestTime);
  }

  private finishRun() {
    this.gs.state = State.Finished;
    this.gs.stopTimer();
    this.silenceContinuous();
    const time = this.gs.runTime;
    const isNew = this.gs.trySaveBest(time);
    this.audio.finish();
    this.input.exitLock();
    this.hud.hide();
    this.menu.showFinish(time, this.gs.bestTime, isNew);
  }

  private respawnToCheckpoint() {
    this.player.respawn();
    this.hud.flash();
    this.acc = 0;
  }

  // =========================================================================
  // main loop
  // =========================================================================
  private loop = () => {
    requestAnimationFrame(this.loop);
    const now = performance.now();
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (dt > 0.1) dt = 0.1;

    if (this.gs.state === State.Playing) {
      this.updatePlaying(dt);
    } else {
      this.cinematicUpdate(dt);
    }

    this.updateSun();
    this.hud.update(dt);
    this.composer.render();
  };

  private updatePlaying(dt: number) {
    // mouse look (frame-rate smooth)
    const m = this.input.consumeMouse();
    if (m.dx !== 0 || m.dy !== 0) this.fpsCam.applyLook(m.dx, m.dy);

    // manual restart
    if (this.input.consumePressed('restart')) this.respawnToCheckpoint();

    // fixed-step physics
    this.acc += dt;
    let steps = 0;
    while (this.acc >= FIXED && steps < 5) {
      this.player.fixedUpdate(FIXED);
      this.level.checkpoints.update(this.player.pos);
      this.level.update(FIXED, this.player.pos);
      // fall / kill plane
      if (this.player.pos.y < PHYS.killY) {
        this.respawnToCheckpoint();
        break;
      }
      this.acc -= FIXED;
      steps++;
    }
    if (steps >= 5) this.acc = 0;

    this.player.renderUpdate(dt);
    this.gs.tick(dt);
    this.input.clearEdges();
    this.updateHUD();
  }

  private updateHUD() {
    this.hud.setTimer(this.gs.runTime);
    this.hud.setSpeed(this.player.speedKmh);
    this.hud.setBest(this.gs.bestTime);
    this.hud.setState(this.stateLabel());
    this.hud.setCrosshairActive(this.player.moveState !== Move.None);
    this.hud.setVignetteSpeed(this.player.speed > PHYS.sprintSpeed * 0.86);
    this.hud.showHint(this.level.getActiveHint(this.player.pos));
  }

  private stateLabel(): string {
    switch (this.player.moveState) {
      case Move.Slide:
        return 'SLIDE';
      case Move.WallRun:
        return 'WALL RUN';
      case Move.Vault:
        return 'VAULT';
      case Move.Mantle:
        return 'MANTLE';
      default:
        if (!this.player.grounded) return 'AIR';
        if (this.input.isDown('sprint') && this.player.speed > 7) return 'SPRINT';
        if (this.player.speed > 0.6) return 'RUN';
        return 'READY';
    }
  }

  private cinematicUpdate(dt: number) {
    this.cinematicAngle += dt * 0.07;
    const r = 30;
    const cx = 0;
    const cz = -24;
    this.camera.fov = 58;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(
      cx + Math.cos(this.cinematicAngle) * r,
      13 + Math.sin(this.cinematicAngle * 0.6) * 2,
      cz + Math.sin(this.cinematicAngle) * r,
    );
    this.camera.lookAt(0, 2, -42);
  }

  private updateSun() {
    // keep the shadow frustum centred near the player while playing
    const target = this.gs.state === State.Playing ? this.player.pos : new Vector3(0, 0, -40);
    this.sun.target.position.lerp(target, 0.2);
    this.sun.position.set(target.x + 60, target.y + 90, target.z + 40);
  }

  private onResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bloom.setSize(w, h);
  };

  // =========================================================================
  // Debug / headless-test surface (exposed as window.game)
  // =========================================================================
  debugStart() {
    this.startRun(true);
  }

  debugQuitToMenu() {
    this.toMenu();
  }

  get debugState() {
    return {
      phase: this.gs.state,
      state: this.player.moveState,
      grounded: this.player.grounded,
      speed: this.player.speed,
      yaw: this.fpsCam.yaw,
      time: this.gs.runTime,
      checkpoint: this.level.checkpoints.current,
      position: { x: this.player.pos.x, y: this.player.pos.y, z: this.player.pos.z },
    };
  }

  get debugRenderInfo() {
    return { calls: this.renderer.info.render.calls, triangles: this.renderer.info.render.triangles };
  }

  debugTeleport(x: number, y: number, z: number, yaw: number) {
    this.player.pos.set(x, y, z);
    this.player.vel.set(0, 0, 0);
    this.player.grounded = false;
    this.fpsCam.yaw = yaw;
    this.player.parkour.reset();
  }

  /** Advance the simulation deterministically with a scripted input for `seconds`. */
  debugSimulate(
    seconds: number,
    input: { forward?: number; strafe?: number; sprint?: boolean; jump?: boolean; slide?: boolean; vault?: boolean; pitch?: number } = {},
  ) {
    const held: Record<ActionKey, boolean> = {
      forward: !!input.forward && input.forward > 0,
      back: !!input.forward && input.forward < 0,
      left: (input.strafe ?? 0) < 0,
      right: (input.strafe ?? 0) > 0,
      sprint: !!input.sprint,
      jump: !!input.jump,
      slide: !!input.slide,
      vault: false,
      restart: false,
    };
    const pressed: ActionKey[] = [];
    if (input.jump) pressed.push('jump');
    if (input.vault) pressed.push('vault');
    if (input.slide) pressed.push('slide');
    this.input.setSim(held, pressed);
    if (input.pitch !== undefined) this.fpsCam.pitch = input.pitch;

    let t = 0;
    while (t < seconds) {
      this.player.fixedUpdate(FIXED);
      this.level.checkpoints.update(this.player.pos);
      this.level.update(FIXED, this.player.pos);
      if (this.player.pos.y < PHYS.killY) this.respawnToCheckpoint();
      t += FIXED;
    }
    this.input.clearSim();
    this.player.renderUpdate(1 / 60);
    return this.debugState;
  }
}
