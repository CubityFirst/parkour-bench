import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildLevel, LevelData, Zone } from '../world/Level';
import { PlayerController, TUNING } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { Input } from './Input';
import { GameState } from './GameState';
import { HUD, formatTime } from '../ui/HUD';
import { Menu, loadSettings, saveSettings, Settings } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

/** Fixed simulation step: 120 Hz, independent of render frame rate. */
const SIM_DT = 1 / 120;
const MAX_FRAME_DT = 0.1;

const inZoneXZ = (z: Zone, x: number, zPos: number): boolean =>
  x >= Math.min(z.x0, z.x1) && x <= Math.max(z.x0, z.x1) && zPos >= Math.min(z.z0, z.z1) && zPos <= Math.max(z.z0, z.z1);

/** Owns the renderer, simulation, level and UI. Runs the main loop. */
export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private world = new CollisionWorld();
  private level: LevelData;
  private player: PlayerController;
  private cam: FirstPersonCamera;
  private input: Input;
  private state = new GameState();
  private hud = new HUD();
  private menu: Menu;
  private audio = new AudioManager();
  private settings: Settings;

  private acc = 0;
  private lastFrame = 0;
  private landingImpact = 0;
  private stepDistance = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.settings = loadSettings();
    this.buildSky();
    this.buildLights();

    this.level = buildLevel(this.scene, this.world);
    this.player = new PlayerController(this.world);
    this.player.reset(this.level.spawn.x, this.level.spawn.y, this.level.spawn.z, this.level.spawn.yaw);

    this.cam = new FirstPersonCamera(window.innerWidth / window.innerHeight);
    this.cam.sensitivity = this.settings.sensitivity;
    this.cam.reduceMotion = this.settings.reduceMotion;

    this.input = new Input(canvas, {
      jump: () => { if (this.state.phase === 'playing') this.player.queueJump(); },
      climb: () => { if (this.state.phase === 'playing') this.player.queueClimb(); },
      restart: () => { if (this.state.phase === 'playing') this.respawn(); },
      pause: () => { if (this.state.phase === 'playing') this.pause(); },
      mute: () => { this.audio.toggleMute(); },
    });

    this.menu = new Menu({
      start: () => this.startRun(),
      resume: () => this.resume(),
      restartFromCheckpoint: () => { this.respawn(); this.resume(); },
      mainMenu: () => this.toMainMenu(),
      finishRestart: () => this.startRun(),
      sensitivityChanged: (v) => { this.settings.sensitivity = v; this.cam.sensitivity = v; saveSettings(this.settings); },
      reduceMotionChanged: (on) => { this.settings.reduceMotion = on; this.cam.reduceMotion = on; saveSettings(this.settings); },
    }, this.settings);

    canvas.addEventListener('click', () => {
      if (this.state.phase === 'playing' && !this.input.locked) canvas.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      // Browser released the mouse (Esc or alt-tab) while playing: show the pause menu.
      if (!this.input.locked && this.state.phase === 'playing') this.pause();
    });
    window.addEventListener('resize', () => this.onResize());

    this.menu.setMenuBest(this.bestText());
    this.menu.show('menu');
    this.hud.show(false);
    this.cam.update(0, this.player, 0, 0);
  }

  /** Starts the render loop. */
  start(): void {
    this.lastFrame = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(MAX_FRAME_DT, (now - this.lastFrame) / 1000);
      this.lastFrame = now;
      this.frame(dt, now / 1000);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  // ----------------------------------------------------------- main loop

  private frame(dt: number, time: number): void {
    const playing = this.state.phase === 'playing';

    if (playing) {
      const m = this.input.takeMouse();
      this.cam.look(m.dx, m.dy);
      this.acc += dt;
      while (this.acc >= SIM_DT) {
        this.simulate(SIM_DT);
        this.acc -= SIM_DT;
      }
    } else {
      this.input.takeMouse();
      this.acc = 0;
    }

    const strafe = playing ? (this.input.state().right ? 1 : 0) - (this.input.state().left ? 1 : 0) : 0;
    this.cam.update(dt, this.player, strafe, this.landingImpact);
    this.landingImpact = 0;

    const speedRatio = Math.min(1, this.player.speed / TUNING.sprintSpeed);
    this.audio.setWind(playing ? speedRatio : 0);
    this.level.update(time);

    if (playing) {
      this.hud.setTime(this.state.runMs);
      this.hud.setProgress(this.player.z + 156);
    }
    this.renderer.render(this.scene, this.cam.camera);
  }

  /** One fixed-timestep simulation tick. */
  private simulate(dt: number): void {
    const inp = this.input.state();
    this.player.step(dt, inp);
    this.state.runMs += dt * 1000;

    // Sound and camera feedback from discrete events.
    const ev = this.player.takeEvents();
    if (ev.jumped) this.audio.jump();
    if (ev.wallJumped) this.audio.wallJump();
    if (ev.landedImpact > 0) { this.audio.land(ev.landedImpact); this.landingImpact = Math.max(this.landingImpact, ev.landedImpact); }
    if (ev.slideStarted) this.audio.slide();
    if (ev.vaulted || ev.mantled) this.audio.vault();
    if (ev.wallRunStarted) this.audio.wallRun();

    // Footsteps while grounded and moving.
    if (this.player.grounded && !this.player.sliding && this.player.speed > 2) {
      this.stepDistance += this.player.speed * dt;
      if (this.stepDistance > 1.6) {
        this.stepDistance = 0;
        this.audio.footstep(performance.now() / 1000, speedRatio(this.player.speed));
      }
    }
    if (this.player.hasFallen(this.level.killY)) {
      this.respawn();
      return;
    }

    this.updateCheckpoints();
    this.updateFinish();
    this.updateHint();
  }

  private updateCheckpoints(): void {
    for (const cp of this.level.checkpoints) {
      if (cp.id <= this.state.checkpoint) continue;
      if (inZoneXZ(cp.zone, this.player.x, this.player.z) && this.player.grounded) {
        this.state.checkpoint = cp.id;
        this.hud.showCheckpoint(cp.name);
        this.audio.checkpoint();
      }
    }
  }

  private updateFinish(): void {
    const f = this.level.finish;
    // Crossing the gate line (z reaches the finish zone) while still above the course.
    if (this.player.z <= f.z0 && this.player.x >= f.x0 && this.player.x <= f.x1 && this.player.y > -2) {
      this.finishRun();
    }
  }

  private updateHint(): void {
    let text: string | null = null;
    for (const h of this.level.hints) {
      if (inZoneXZ(h.zone, this.player.x, this.player.z)) { text = h.text; break; }
    }
    this.hud.setHint(text);
  }

  // ----------------------------------------------------------- state changes

  private startRun(): void {
    this.audio.unlock();
    this.state.newRun();
    this.player.reset(this.level.spawn.x, this.level.spawn.y, this.level.spawn.z, 0);
    this.hud.setBest(this.state.bestMs);
    this.menu.show('none');
    this.hud.show(true);
    this.requestLock();
  }

  /** Respawns at the latest checkpoint. The run timer keeps going. */
  private respawn(): void {
    const cp = this.level.checkpoints[this.state.checkpoint];
    this.player.reset(cp.spawn.x, cp.spawn.y, cp.spawn.z, this.player.yaw);
    this.stepDistance = 0;
  }

  private finishRun(): void {
    this.state.complete();
    this.audio.complete();
    this.input.clear();
    this.exitLock();
    this.hud.show(false);
    this.menu.setFinish(formatTime(this.state.finalMs), this.bestText());
    this.menu.show('finish');
  }

  private pause(): void {
    this.state.phase = 'paused';
    this.input.clear();
    this.exitLock();
    this.menu.show('pause');
  }

  private resume(): void {
    this.state.phase = 'playing';
    this.menu.show('none');
    this.requestLock();
  }

  private toMainMenu(): void {
    this.state.phase = 'menu';
    this.input.clear();
    this.exitLock();
    this.hud.show(false);
    this.menu.setMenuBest(this.bestText());
    this.menu.show('menu');
  }

  private requestLock(): void {
    const canvas = this.renderer.domElement;
    if (!this.input.locked) canvas.requestPointerLock?.();
  }

  private exitLock(): void {
    if (this.input.locked) document.exitPointerLock();
  }

  private bestText(): string {
    return this.state.bestMs === null ? 'No best time yet' : `Best time ${formatTime(this.state.bestMs)}`;
  }

  // ----------------------------------------------------------- scene setup

  private buildSky(): void {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(900, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
        uniforms: {
          top: { value: new THREE.Color(0x2f8fe0) },
          horizon: { value: new THREE.Color(0xcfe9fb) },
        },
        vertexShader: `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: `
          uniform vec3 top; uniform vec3 horizon; varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y * 1.6, 0.0, 1.0);
            gl_FragColor = vec4(mix(horizon, top, pow(h, 0.7)), 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    );
    this.scene.add(sky);

    // Pale haze base far below the level so the gaps read as height, not void.
    const base = new THREE.Mesh(
      new THREE.PlaneGeometry(2000, 2000),
      new THREE.MeshStandardMaterial({ color: 0xc9d9e8, roughness: 1 }),
    );
    base.rotation.x = -Math.PI / 2;
    base.position.y = -30;
    this.scene.add(base);

    this.scene.fog = new THREE.Fog(0xcfe6f5, 160, 950);
  }

  private buildLights(): void {
    const hemi = new THREE.HemisphereLight(0xdcefff, 0x8d959e, 1.0);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff3dc, 2.6);
    sun.position.set(-70, 130, 60);
    sun.target.position.set(0, 0, -70);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    const cam = sun.shadow.camera;
    cam.left = -120; cam.right = 120; cam.top = 120; cam.bottom = -120;
    cam.near = 10; cam.far = 420;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun, sun.target);
  }

  private onResize(): void {
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.cam.resize(window.innerWidth / window.innerHeight);
  }
}

function speedRatio(sp: number): number {
  return Math.min(1, sp / TUNING.sprintSpeed);
}
