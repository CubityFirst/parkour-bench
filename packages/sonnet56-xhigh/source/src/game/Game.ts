/** Owns the renderer and the frame loop and connects the systems together. */
import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { BodyView } from '../player/BodyView.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { createSurfaces } from '../render/materials.ts';
import { PostFX } from '../render/PostFX.ts';
import { setAnisotropy } from '../render/textures.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu, type MenuAction } from '../ui/Menu.ts';
import { CityGenerator } from '../world/CityGenerator.ts';
import { buildLevel, inZone, type Level } from '../world/Level.ts';
import { LevelMeshes } from '../world/LevelMeshes.ts';
import { HAZE, renderSky, SUN_DIRECTION } from '../world/Sky.ts';
import { FixedStep } from './FixedStep.ts';
import { formatTime, loadBest, loadSettings, saveBest, type Screen, type Settings } from './GameState.ts';
import { Input } from './Input.ts';
import { ResolutionGovernor } from './ResolutionGovernor.ts';
import { Run, type RunEvent } from './Run.ts';

const SHADOW_RANGE = 44;

export class Game {
  screen: Screen = 'title';
  readonly run: Run;
  readonly level: Level;
  private readonly settings: Settings = loadSettings();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly sun = new THREE.DirectionalLight(0xfff0d8, 2.5);
  private readonly rig = new FirstPersonCamera();
  private readonly body = new BodyView();
  private readonly post = new PostFX();
  private readonly input = new Input();
  private readonly audio = new AudioManager();
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly meshes: LevelMeshes;
  private readonly skyTarget: THREE.WebGLCubeRenderTarget;
  private readonly stepper = new FixedStep();
  private readonly flash = document.getElementById('flash')!;
  private splits: { name: string; time: number }[] = [];
  private best = loadBest();
  private frame = 0;
  private lastTime = performance.now();
  private clock = 0;
  private flashLeft = 0;
  private pixelRatio = 1;
  private readonly resolution = new ResolutionGovernor();

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    setAnisotropy(Math.min(8, this.renderer.capabilities.getMaxAnisotropy()));

    this.skyTarget = renderSky(this.renderer);
    this.scene.background = this.skyTarget.texture;
    this.scene.fog = new THREE.Fog(HAZE, 90, 950);
    this.addLights();

    this.level = buildLevel();
    const surfaces = createSurfaces(this.skyTarget.texture);
    this.meshes = new LevelMeshes(this.level, surfaces);
    this.scene.add(this.meshes.group);
    this.scene.add(new CityGenerator(this.level, surfaces, this.skyTarget.texture).group);
    this.run = new Run(this.level);

    this.menu = new Menu(this.settings, (action) => this.onMenu(action), () => this.applySettings());
    this.applySettings();
    this.menu.setTitleBest(this.best);
    this.menu.show('title');
    this.bindEvents(canvas);
    this.frame = requestAnimationFrame((time) => this.tick(time));
  }

  private addLights(): void {
    const sky = new THREE.HemisphereLight(0xcadfff, 0x8494b0, 1.62);
    const shadow = this.sun.shadow;
    this.sun.castShadow = true;
    shadow.mapSize.set(2048, 2048);
    Object.assign(shadow.camera, {
      left: -SHADOW_RANGE,
      right: SHADOW_RANGE,
      top: SHADOW_RANGE,
      bottom: -SHADOW_RANGE,
      near: 1,
      far: 220,
    });
    shadow.camera.updateProjectionMatrix();
    shadow.bias = -0.00035;
    shadow.normalBias = 0.035;
    this.scene.add(sky, this.sun, this.sun.target);
  }

  private bindEvents(canvas: HTMLCanvasElement): void {
    window.addEventListener('resize', () => this.resize());
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === canvas) this.play();
      else if (this.screen === 'playing') this.pause();
    });
    document.addEventListener('pointerlockerror', () => this.lockRefused());
    canvas.addEventListener('click', () => {
      if (this.screen === 'playing' && document.pointerLockElement !== canvas) this.lockPointer();
    });
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && !this.menu.back() && this.screen === 'playing') this.pause();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.screen === 'playing') this.pause();
    });
    // Catches an accidental Ctrl+W in the middle of a run.
    window.addEventListener('beforeunload', (event) => {
      if (this.screen === 'playing' && this.run.started) event.preventDefault();
    });
    canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
    canvas.addEventListener('webglcontextrestored', () => location.reload());
  }

  private onMenu(action: MenuAction): void {
    this.audio.unlock();
    this.audio.click();
    switch (action) {
      case 'start':
        this.restart();
        this.lockPointer();
        break;
      case 'resume':
        this.lockPointer();
        break;
      case 'checkpoint':
        this.run.respawn(false);
        this.drainRunEvents();
        this.lockPointer();
        break;
      case 'restart':
        this.restart();
        this.lockPointer();
        break;
      case 'title':
        this.toTitle();
        break;
    }
  }

  private lockPointer(): void {
    const canvas = this.renderer.domElement;
    if (document.pointerLockElement === canvas) {
      this.play();
      return;
    }
    try {
      // Raw input avoids OS mouse acceleration where the browser allows it.
      const request = canvas.requestPointerLock({ unadjustedMovement: true }) as unknown as Promise<void> | undefined;
      request?.catch((error: Error) => {
        if (error.name === 'NotSupportedError') {
          void (canvas.requestPointerLock() as unknown as Promise<void> | undefined)?.catch(() => this.lockRefused());
        } else this.lockRefused();
      });
    } catch {
      this.lockRefused();
    }
  }

  /** Browsers refuse to re-lock for a second or so after Escape. */
  private lockRefused(): void {
    if (this.screen === 'playing') return;
    this.screen = 'paused';
    this.menu.setPauseNote('The browser did not release the mouse to the game yet. Press Resume again.');
    this.menu.show('pause');
  }

  private play(): void {
    this.screen = 'playing';
    this.input.clear();
    this.input.active = true;
    this.stepper.reset();
    this.menu.hide();
    this.menu.setPauseNote('');
    this.hud.show(true);
  }

  private pause(): void {
    this.screen = 'paused';
    this.input.active = false;
    this.input.clear();
    this.menu.show('pause');
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private restart(): void {
    this.run.restart();
    this.splits = [];
    this.rig.reset();
    this.stepper.reset();
    this.hud.clearToast();
    this.hud.setBest(this.best);
  }

  private toTitle(): void {
    this.screen = 'title';
    this.input.active = false;
    this.restart();
    this.hud.show(false);
    this.menu.setTitleBest(this.best);
    this.menu.show('title');
  }

  private finish(time: number): void {
    this.screen = 'finished';
    this.input.active = false;
    this.input.clear();
    this.splits.push({ name: this.run.checkpoints.current.name, time });
    const isRecord = this.best === null || time < this.best;
    if (isRecord) {
      this.best = time;
      saveBest(time);
    }
    this.audio.finish();
    this.hud.show(false);
    this.menu.showFinish({ time, best: this.best!, isRecord, falls: this.run.falls, splits: this.splits });
    if (document.pointerLockElement) document.exitPointerLock();
  }

  private applySettings(): void {
    const s = this.settings;
    this.audio.setVolume(s.volume);
    this.rig.reducedMotion = s.reducedMotion;
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, s.highQuality ? 1.5 : 1);
    this.resolution.reset();
    const mapSize = s.highQuality ? 2048 : 1024;
    if (this.sun.shadow.mapSize.x !== mapSize) {
      this.sun.shadow.mapSize.set(mapSize, mapSize);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
    this.resize();
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = Math.max(1, window.innerHeight);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height, false);
    this.rig.camera.aspect = width / height;
    this.rig.camera.updateProjectionMatrix();
    this.body.resize(width / height);
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2());
    this.post.setSize(size.x, size.y);
  }

  private adapt(dt: number): void {
    if (this.resolution.sample(dt, this.pixelRatio)) {
      this.pixelRatio = this.resolution.ratio;
      this.resize();
    }
  }

  private tick(now: number): void {
    this.frame = requestAnimationFrame((time) => this.tick(time));
    const dt = Math.min(0.1, Math.max(0, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.update(dt);
    this.draw();
  }

  private update(dt: number): void {
    const run = this.run;
    const player = run.player;
    const playing = this.screen === 'playing';
    if (this.screen !== 'paused') this.clock += dt;

    if (playing) {
      this.adapt(dt);
      const [dx, dy] = this.input.takeMouse();
      const scale = 0.0022 * this.settings.sensitivity;
      player.yaw -= dx * scale;
      player.pitch = THREE.MathUtils.clamp(player.pitch - dy * scale, -1.5, 1.5);
      if (this.input.takeRestart()) run.respawn(false);

      this.stepper.advance(dt, (step) => {
        if (this.screen !== 'playing') return;
        run.step(this.input.read(), step);
        for (const event of player.events) {
          this.rig.react(event);
          this.audio.play(event);
        }
        player.events.length = 0;
        this.drainRunEvents();
      });
    }

    if (this.screen === 'title') this.flyover();
    else if (this.screen !== 'paused') {
      this.rig.update(player, dt, playing ? this.stepper.alpha : 1);
      this.body.update(player, this.rig.camera, this.rig.eyeHeight, dt, this.settings.reducedMotion);
    }

    this.meshes.update(this.clock, run.checkpoints.index);
    this.audio.update(player, playing);
    this.updateHud(dt);
    this.flashLeft = Math.max(0, this.flashLeft - dt);
    this.flash.style.opacity = String((this.flashLeft / 0.45) * 0.9);
  }

  private drainRunEvents(): void {
    const events: RunEvent[] = this.run.events.splice(0);
    for (const event of events) {
      if (event.type === 'checkpoint') {
        const previous = this.level.checkpoints[this.run.checkpoints.index - 1];
        this.splits.push({ name: previous.name, time: event.split });
        this.hud.notify('Checkpoint', `${event.name} · ${formatTime(event.split)}`);
        this.audio.checkpoint();
      } else if (event.type === 'respawn') {
        this.rig.reset();
        this.stepper.reset();
        this.flashLeft = 0.45;
        this.audio.respawn();
      } else {
        this.finish(event.time);
      }
    }
  }

  private updateHud(dt: number): void {
    if (this.screen !== 'playing') return;
    const player = this.run.player;
    const speed = player.state === 'zip' ? (player.zip?.speed ?? 0) : player.horizontalSpeed;
    this.hud.setTimer(this.run.time);
    this.hud.setSection(this.run.checkpoints.current.name);
    this.hud.setSpeed(speed, player.momentum);
    this.hud.setHint(this.level.hints.find((h) => inZone(h.zone, player.pos))?.text ?? '');
    this.hud.update(dt);
  }

  /** The slow drift behind the title screen. */
  private flyover(): void {
    const camera = this.rig.camera;
    const t = this.settings.reducedMotion ? 0 : this.clock * 0.11;
    camera.position.set(7.5 + Math.sin(t) * 2.5, 6.4 + Math.sin(t * 0.7) * 0.6, 13);
    camera.lookAt(-7 + Math.sin(t * 0.8) * 3, 1.5, -34);
    if (camera.fov !== 64) {
      camera.fov = 64;
      camera.updateProjectionMatrix();
    }
    this.rig.speedBlur = 0;
  }

  /** Keeps the shadow box around the view, snapped so edges do not crawl. */
  private placeSun(): void {
    const camera = this.rig.camera;
    const focus = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize().multiplyScalar(20).add(camera.position);
    focus.y = camera.position.y - 4;
    const right = new THREE.Vector3(0, 1, 0).cross(SUN_DIRECTION).normalize();
    const up = SUN_DIRECTION.clone().cross(right);
    const texel = (SHADOW_RANGE * 2) / this.sun.shadow.mapSize.x;
    const snap = (v: number) => Math.round(v / texel) * texel;
    const snapped = right
      .clone()
      .multiplyScalar(snap(focus.dot(right)))
      .addScaledVector(up, snap(focus.dot(up)))
      .addScaledVector(SUN_DIRECTION, focus.dot(SUN_DIRECTION));
    this.sun.target.position.copy(snapped);
    this.sun.position.copy(snapped).addScaledVector(SUN_DIRECTION, 110);
  }

  private draw(): void {
    const renderer = this.renderer;
    this.placeSun();
    if (this.settings.highQuality) {
      this.post.render(renderer, this.scene, this.rig.camera, this.screen === 'title' ? 0 : this.rig.speedBlur);
    } else {
      renderer.render(this.scene, this.rig.camera);
    }
    if (this.screen === 'playing' || this.screen === 'paused') {
      renderer.autoClear = false;
      renderer.clearDepth();
      renderer.render(this.body.scene, this.body.camera);
      renderer.autoClear = true;
    }
  }

  /** Releases GPU resources when the page goes away. */
  dispose(): void {
    cancelAnimationFrame(this.frame);
    for (const root of [this.scene, this.body.scene]) {
      root.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        for (const material of [mesh.material].flat()) {
          if (!material) continue;
          (material as THREE.MeshLambertMaterial).map?.dispose();
          material.dispose();
        }
      });
    }
    this.sun.shadow.map?.dispose();
    this.skyTarget.dispose();
    this.post.dispose();
    this.renderer.dispose();
  }
}
