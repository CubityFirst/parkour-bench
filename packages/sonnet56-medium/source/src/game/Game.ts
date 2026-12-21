/** Owns the renderer and the loop, and connects input, physics, camera, UI and sound. */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { BodyModel } from '../player/BodyModel';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController, type PlayerEvent } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { Checkpoints, inside } from '../world/Checkpoints';
import { createCity, createSky, HAZE, SUN_DIR } from '../world/CityGenerator';
import { buildLevel } from '../world/Level';
import { LevelMesh } from '../world/LevelMesh';
import { createMaterials } from '../world/materials';
import { loadSettings, RunState } from './GameState';
import { Input } from './Input';

const STEP = 1 / 120;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private sky = createSky();
  private sun = new THREE.DirectionalLight(0xfff0da, 2.6);
  private level = buildLevel();
  private levelMesh: LevelMesh;
  private player = new PlayerController(this.level);
  private checkpoints = new Checkpoints(this.level.checkpoints);
  private view = new FirstPersonCamera();
  private body = new BodyModel();
  private audio = new AudioManager();
  private hud = new HUD();
  private settings = loadSettings();
  private run = new RunState();
  private input: Input;
  private menu: Menu;
  private accumulator = 0;
  private last = performance.now();
  private clock = 0;
  private pausedAt = 0;
  private previous = new THREE.Vector3();
  private interpolated = new THREE.Vector3();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.autoClear = false;

    const materials = createMaterials();
    this.levelMesh = new LevelMesh(this.level, materials);
    this.scene.add(this.sky, createCity(this.level, materials), this.levelMesh.group);
    this.scene.fog = new THREE.Fog(HAZE, 110, 820);

    // Image-based light from the sky gives the glass something to reflect.
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.add(createSky());
    this.scene.environment = pmrem.fromScene(envScene, 0, 0.1, 1500).texture;
    this.scene.environmentIntensity = 0.55;
    this.body.scene.environment = this.scene.environment;
    this.body.scene.environmentIntensity = 0.3;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xcfe8ff, 0x9aa6b4, 0.75));
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const s = this.sun.shadow.camera;
    s.left = s.bottom = -48;
    s.right = s.top = 48;
    s.near = 1;
    s.far = 220;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.04;
    this.sun.shadow.radius = 2.5;
    this.scene.add(this.sun, this.sun.target);

    this.input = new Input(canvas);
    this.menu = new Menu(this.settings, {
      start: () => this.start(),
      resume: () => this.resume(),
      checkpoint: () => { this.respawn(false); this.resume(); },
      restart: () => this.start(),
      quit: () => this.quit(),
      settingsChanged: () => this.applySettings(),
    });
    this.input.onRestart = () => { if (this.run.phase === 'playing') this.respawn(false); };
    this.input.onEscape = () => {
      if (this.menu.screen === 'controls') this.menu.show(this.run.phase === 'paused' ? 'pause' : 'main');
      else if (this.run.phase === 'playing' && !this.input.locked) this.pause();
      // Some browsers also deliver the Esc press that released the mouse; do not undo that pause.
      else if (this.run.phase === 'paused' && performance.now() - this.pausedAt > 300) this.resume();
    };
    this.input.onLockChange = (locked) => {
      if (!locked && this.run.phase === 'playing') this.pause();
      this.hud.captureMouse(!locked && this.run.phase === 'playing');
    };
    canvas.addEventListener('click', () => {
      if (this.run.phase === 'playing' && !this.input.locked) this.input.lock();
    });
    // Ctrl+W cannot be blocked from script, so at least ask before the tab closes mid-run.
    window.addEventListener('beforeunload', (e) => {
      if (this.run.phase === 'playing' || this.run.phase === 'paused') e.preventDefault();
    });
    window.addEventListener('resize', () => this.resize());

    this.applySettings();
    this.resize();
    this.respawn(false);
    this.menu.setBest(this.run.best);
    this.menu.show('main');
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  private applySettings(): void {
    this.input.sensitivity = this.settings.sensitivity;
    this.view.reducedMotion = this.settings.reducedMotion;
    this.audio.setVolume(this.settings.volume);
  }

  private resize(): void {
    const w = window.innerWidth, h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    for (const cam of [this.view.camera, this.body.camera]) {
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
    }
  }

  private start(): void {
    this.audio.unlock();
    this.run.restart();
    this.checkpoints.reset();
    this.respawn(false);
    this.hud.clearToast();
    this.resume();
    this.hud.notify('Kestrel Post', 'Deliver to the red door. Follow the red.');
  }

  private resume(): void {
    this.audio.unlock();
    this.run.phase = 'playing';
    this.input.enabled = true;
    this.input.clear();
    this.menu.show('none');
    this.hud.show(true);
    this.hud.captureMouse(!this.input.locked);
    this.last = performance.now();
    this.input.lock();
  }

  private pause(): void {
    this.run.phase = 'paused';
    this.pausedAt = performance.now();
    this.input.enabled = false;
    this.input.clear();
    this.hud.captureMouse(false);
    this.menu.show('pause');
  }

  private quit(): void {
    this.run.phase = 'menu';
    this.input.enabled = false;
    this.input.unlock();
    this.hud.show(false);
    this.checkpoints.reset();
    this.respawn(false);
    this.menu.setBest(this.run.best);
    this.menu.show('main');
  }

  private finish(): void {
    const record = this.run.finish();
    this.run.phase = 'finished';
    this.input.enabled = false;
    this.input.clear();
    this.input.unlock();
    this.audio.finish();
    this.hud.show(false);
    this.menu.showFinish(this.run.time, this.run.best!, record, this.run.falls);
  }

  private respawn(fell: boolean): void {
    const c = this.checkpoints.current;
    this.player.reset(c.spawn.x, c.spawn.y, c.spawn.z);
    this.input.yaw = c.yaw;
    this.input.pitch = -0.05;
    this.input.clear();
    this.view.reset(c.spawn.y);
    this.previous.set(c.spawn.x, c.spawn.y, c.spawn.z);
    this.accumulator = 0;
    if (fell) {
      this.run.falls++;
      this.hud.flash();
      this.audio.fall();
    }
  }

  private handle(event: PlayerEvent): void {
    switch (event.type) {
      case 'land': this.audio.land(event.speed); this.view.land(event.speed); break;
      case 'jump': case 'walljump': this.audio.jump(); this.view.kick(0.5); break;
      case 'spring': this.audio.spring(); this.view.kick(0.9); break;
      case 'slide': case 'vault': case 'mantle': case 'wallrun': case 'zip': this.audio.move(); break;
      case 'zipend': break;
    }
  }

  private step(): void {
    this.previous.copy(this.player.body.pos);
    const input = this.input.read();
    if (!this.run.timing && (input.forward || input.right || input.jumpPressed)) this.run.timing = true;
    this.player.update(input, STEP);
    this.input.consume();
    if (this.run.timing) this.run.time += STEP;
    for (const event of this.player.events) this.handle(event);
    this.player.events.length = 0;

    const p = this.player.body.pos;
    const reached = this.checkpoints.update(p, this.player.body.grounded);
    if (reached) {
      this.audio.checkpoint();
      this.hud.notify('Checkpoint', reached.name);
    }
    if (p.y < this.level.killY) this.respawn(true);
    else if (inside(this.level.finish, p) && p.y > this.level.finish.y - 1 && p.y < this.level.finish.y + 4) this.finish();
  }

  private frame(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const phase = this.run.phase;
    if (phase !== 'paused') this.clock += dt;

    if (phase === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= STEP && this.run.phase === 'playing') {
        this.accumulator -= STEP;
        this.step();
      }
    }

    const body = this.player.body;
    const cam = this.view.camera;
    if (phase === 'menu') {
      // Slow fly-past over the course behind the title.
      const t = this.clock * 0.05;
      cam.position.set(-24 + Math.sin(t) * 8, 51, 6 - ((this.clock * 2) % 200));
      cam.lookAt(14, 39, cam.position.z - 48);
      cam.fov = 72;
      cam.updateProjectionMatrix();
    } else {
      this.interpolated.copy(this.previous).lerp(body.pos as THREE.Vector3, Math.min(1, this.accumulator / STEP));
      const step = phase === 'paused' ? 0 : dt;
      this.view.update(this.player, this.interpolated, this.input.yaw, this.input.pitch, this.input.strafe, step);
      this.body.update(this.player, this.input.pitch, this.view.bobPhase, step);
      if (this.view.stepped && phase === 'playing') this.audio.footstep();
    }

    const speed = body.horizontalSpeed;
    this.audio.update(speed, this.player.state === 'slide', this.player.state === 'zip', phase === 'playing');
    if (phase === 'playing') {
      const p = body.pos;
      const hint = this.level.hints.find((h) => inside(h, p));
      this.hud.hint(hint?.text ?? '');
      const rush = this.settings.reducedMotion ? 0 : THREE.MathUtils.clamp((speed - 10) / 7, 0, 0.8);
      this.hud.update(this.run.time, this.checkpoints.current.name, speed, rush, dt);
    }

    this.render();
  }

  private render(): void {
    const cam = this.view.camera;
    this.sky.position.copy(cam.position);
    // Keep the shadow box around the runner, snapped to reduce shimmer.
    const fx = Math.round(cam.position.x / 2) * 2, fz = Math.round((cam.position.z - 16) / 2) * 2;
    this.sun.target.position.set(fx, 39, fz);
    this.sun.position.copy(this.sun.target.position).addScaledVector(SUN_DIR, 100);
    this.levelMesh.update(this.clock);

    this.renderer.clear();
    this.renderer.render(this.scene, cam);
    if (this.run.phase === 'playing' || this.run.phase === 'paused') {
      this.renderer.clearDepth();
      this.renderer.render(this.body.scene, this.body.camera);
    }
  }

  /** Read-only hooks plus teleport for automated screenshots (enabled with ?debug). */
  debug() {
    return {
      player: this.player,
      input: this.input,
      run: this.run,
      renderer: this.renderer,
      teleport: (x: number, y: number, z: number, yaw: number, pitch = 0) => {
        this.player.reset(x, y, z);
        this.previous.set(x, y, z);
        this.view.reset(y);
        this.input.yaw = yaw;
        this.input.pitch = pitch;
      },
    };
  }
}
