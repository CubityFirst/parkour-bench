import * as THREE from 'three';
import { Input } from './Input';
import { Phase, Settings, loadSettings, loadBest, saveBest } from './GameState';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { Checkpoints, inside } from '../world/Checkpoints';
import { generateCity } from '../world/CityGenerator';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

const FIXED_DT = 1 / 120;
const SUN_DIR = new THREE.Vector3(0.45, 0.6, 0.35).normalize();

export class Game {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly world = new CollisionWorld();
  readonly level: Level;
  readonly player: PlayerController;
  readonly fpCam: FirstPersonCamera;
  readonly input: Input;
  readonly checkpoints: Checkpoints;
  readonly audio = new AudioManager();
  private hud = new HUD();
  private menu: Menu;
  private settings: Settings = loadSettings();
  private sun: THREE.DirectionalLight;

  phase: Phase = 'menu';
  runTime = 0;
  private accumulator = 0;
  private last = performance.now();
  private prevPos = new THREE.Vector3();
  private renderPos = new THREE.Vector3();
  private clockTime = 0;

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.input = new Input(this.renderer.domElement);

    // Lighting: strong sun + sky/ground hemisphere + haze.
    this.scene.fog = new THREE.Fog(0xd4e6f4, 90, 760);
    this.scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x8a8f96, 1.15));
    this.sun = new THREE.DirectionalLight(0xfff3e2, 2.6);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.left = -45; sc.right = 45; sc.top = 45; sc.bottom = -45; sc.near = 1; sc.far = 220;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun, this.sun.target);

    this.level = new Level(this.world);
    this.scene.add(this.level.group);
    generateCity(this.scene);
    this.checkpoints = new Checkpoints(this.level.checkpoints);

    this.player = new PlayerController(this.world);
    this.fpCam = new FirstPersonCamera(window.innerWidth / window.innerHeight, this.settings);
    this.scene.add(this.fpCam.camera);
    this.wireEvents();

    this.menu = new Menu(this.settings, {
      start: () => this.startRun(),
      resume: () => this.resume(),
      restartCheckpoint: () => { this.respawn(); this.resume(); },
      restartRun: () => this.startRun(),
      toMenu: () => this.toMenu(),
      settingsChanged: () => this.audio.setVolume(this.settings.volume),
    });
    this.menu.setBest(loadBest());
    this.checkpoints.reset();
    this.respawn();

    window.addEventListener('resize', () => {
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.fpCam.resize(window.innerWidth / window.innerHeight);
    });
    document.addEventListener('pointerlockchange', () => {
      if (!this.input.locked && this.phase === 'playing') this.pause();
    });
    this.renderer.domElement.addEventListener('click', () => {
      if (this.phase === 'playing' && !this.input.locked) this.input.lock();
    });
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.phase === 'paused') { /* browser handles unlock; resume via button */ }
      if (e.code === 'KeyP' && this.phase === 'playing') this.pause();
    });

    requestAnimationFrame(this.frame);
  }

  private wireEvents(): void {
    const a = this.audio;
    this.player.events = {
      onJump: () => { a.jump(); this.fpCam.onJump(); },
      onLand: (i) => { if (i > 3) { a.land(i); this.fpCam.onLand(i); } },
      onFootstep: (s) => a.footstep(s),
      onSlideStart: () => a.slideStart(),
      onSlideEnd: () => a.slideEnd(),
      onWallRunStart: () => a.wallRun(),
      onVault: () => a.vault(),
    };
  }

  // ------------------------------------------------------------ state flow
  startRun(): void {
    this.audio.init();
    this.audio.setVolume(this.settings.volume);
    this.checkpoints.reset();
    this.respawn();
    this.runTime = 0;
    this.phase = 'playing';
    this.menu.show(null);
    this.hud.show(true);
    this.hud.setSection('SECTION 1 · TUTORIAL');
    this.input.clearPressed();
    this.input.lock();
  }

  resume(): void {
    this.phase = 'playing';
    this.menu.show(null);
    this.hud.show(true);
    this.audio.resume();
    this.input.clearPressed();
    this.last = performance.now();
    // Browsers refuse re-locking shortly after Esc; fall back to the pause menu.
    void this.input.lock().then((ok) => { if (!ok && this.phase === 'playing') this.pause(); });
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.input.unlock();
    this.audio.slideEnd();
    this.audio.updateWind(0, false);
    this.menu.show('pause');
  }

  toMenu(): void {
    this.phase = 'menu';
    this.input.unlock();
    this.hud.show(false);
    this.menu.setBest(loadBest());
    this.menu.show('menu');
    this.audio.updateWind(0, false);
  }

  respawn(): void {
    const cp = this.checkpoints.current;
    this.player.respawn(cp.spawn, cp.yaw);
    this.prevPos.copy(this.player.body.pos);
    this.audio.slideEnd();
  }

  private finish(): void {
    this.phase = 'finished';
    this.input.unlock();
    this.audio.finish();
    this.audio.slideEnd();
    this.audio.updateWind(0, false);
    const prev = loadBest();
    const isNew = prev === null || this.runTime < prev;
    if (isNew) saveBest(this.runTime);
    this.menu.showFinish(this.runTime, isNew ? this.runTime : prev!, isNew);
    this.hud.show(false);
  }

  // ------------------------------------------------------------------ loop
  private frame = (now: number): void => {
    requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.step(dt);
  };

  /** Advance the game by `dt` real seconds (public for automated testing). */
  step(dt: number): void {
    this.clockTime += dt;
    if (this.phase === 'playing') {
      // Mouse look happens per frame for minimum latency.
      const [mx, my] = this.input.takeMouse();
      const sens = 0.0022 * this.settings.sensitivity;
      this.player.yaw -= mx * sens;
      this.player.pitch = THREE.MathUtils.clamp(this.player.pitch - my * sens, -1.5, 1.5);

      if (this.input.consume('KeyR')) { this.respawn(); this.audio.respawn(); }

      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < 24) {
        this.prevPos.copy(this.player.body.pos);
        this.player.update(FIXED_DT, this.input);
        this.runTime += FIXED_DT;
        this.accumulator -= FIXED_DT;
        steps++;
        this.gameplayChecks();
        if (this.phase !== 'playing') break;
      }
      if (steps >= 24) this.accumulator = 0;
    } else {
      this.input.takeMouse();
      this.accumulator = 0;
    }
    this.render(dt);
  }

  private gameplayChecks(): void {
    const p = this.player.body.pos;
    if (p.y < this.level.killY) {
      this.respawn();
      this.audio.respawn();
      this.hud.showToast('RESPAWN', 0.9);
      return;
    }
    const cp = this.checkpoints.update(p);
    if (cp) {
      this.audio.checkpoint();
      this.hud.showToast(`CHECKPOINT · ${cp.name}`);
      const idx = this.checkpoints.index;
      const names = ['TUTORIAL', 'SLIDE YARD', 'WALL RUN', 'COMBINATION', 'FINAL SPRINT'];
      this.hud.setSection(`SECTION ${idx + 2} · ${names[idx] ?? ''}`);
    }
    if (inside(p, this.level.finish)) this.finish();
  }

  private render(dt: number): void {
    const alpha = this.phase === 'playing' ? this.accumulator / FIXED_DT : 1;
    this.renderPos.lerpVectors(this.prevPos, this.player.body.pos, alpha);
    const eye = this.renderPos.clone(); eye.y += this.player.eyeHeight;
    this.fpCam.update(dt, this.player, eye, this.phase === 'playing' ? this.input.strafe : 0);

    // Shadow frustum follows the player.
    const focus = this.renderPos;
    this.sun.position.copy(focus).addScaledVector(SUN_DIR, 110);
    this.sun.target.position.copy(focus);
    const sky = this.scene.userData.sky as THREE.Object3D | undefined;
    if (sky) sky.position.copy(this.fpCam.camera.position);

    // HUD
    if (this.phase === 'playing') {
      this.hud.setTime(this.runTime);
      const sp = this.player.horizontalSpeed;
      this.hud.setSpeed(sp);
      this.hud.setSpeedFx((sp - 9) / 5);
      let hint: string | null = null;
      for (const h of this.level.hints) if (inside(this.player.body.pos, h.box)) { hint = h.text; break; }
      this.hud.setHint(hint);
      this.audio.updateWind(sp, this.player.state === 'air' || this.player.state === 'wallrun');
    }
    this.hud.update(dt);

    // Animate flags and checkpoint gates.
    for (const o of this.level.animated) {
      if (o.userData.flag !== undefined) o.rotation.y = Math.sin(this.clockTime * 3 + o.userData.flag) * 0.35;
      const plane = o.userData.checkpointPlane as THREE.Mesh | undefined;
      if (plane) {
        const m = plane.material as THREE.MeshBasicMaterial;
        m.opacity = o.userData.active ? 0.06 : 0.16 + Math.sin(this.clockTime * 4) * 0.06;
        m.color.setHex(o.userData.active ? 0xffffff : 0xff3322);
      }
    }
    this.renderer.render(this.scene, this.fpCam.camera);
  }
}
