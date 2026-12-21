/**
 * Owns the renderer and the main loop, and connects the simulation (player,
 * course, clock) to everything that presents it (camera, scene, UI, audio).
 */

import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager.ts';
import { FirstPersonCamera } from '../player/FirstPersonCamera.ts';
import { PlayerController, idleIntent, type PlayerEvent } from '../player/PlayerController.ts';
import { ViewModel } from '../player/ViewModel.ts';
import { PALETTE } from '../render/palette.ts';
import { Sky } from '../render/Sky.ts';
import { SpeedBlur } from '../render/SpeedBlur.ts';
import { HUD } from '../ui/HUD.ts';
import { Menu } from '../ui/Menu.ts';
import { Ambience } from '../world/Ambience.ts';
import { Checkpoints } from '../world/Checkpoints.ts';
import { City } from '../world/CityGenerator.ts';
import { createCollisionWorld, createLevel } from '../world/Level.ts';
import { LevelView } from '../world/LevelView.ts';
import { FIXED_DT, MOVE } from './config.ts';
import { FixedStep } from './FixedStep.ts';
import { loadSettings, RunClock, saveSettings, type Screen } from './GameState.ts';
import { Input } from './Input.ts';

const SUN = new THREE.Vector3(-0.42, 0.72, 0.55).normalize();
const SHADOW_SPAN = 32;
const SHADOW_MAP = 2048;
const MAX_PITCH = THREE.MathUtils.degToRad(89);
const MIN_PIXEL_RATIO = 0.7;

/** Camera path for the title screen: [position, look-at] pairs. */
const TOUR: [[number, number, number], [number, number, number]][] = [
  [[-11, 7.5, 13], [3, -1, -34]],
  [[13, 6, -34], [-1, -1, -84]],
  [[-12, 8, -96], [10, -1, -134]],
  [[34, 11, -106], [66, -1, -138]],
  [[72, 10, -114], [98, -1, -160]],
  [[72, 7, -190], [97, -2, -228]],
  [[68, 9, -262], [126, -5, -290]],
  [[126, 6, -265], [194, -4, -292]],
];

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly level = createLevel();
  private readonly player = new PlayerController(createCollisionWorld(this.level));
  private readonly course = new Checkpoints(this.level);
  private readonly clock = new RunClock();
  private readonly fixed = new FixedStep();
  private readonly settings = loadSettings();
  private readonly view = new FirstPersonCamera();
  private readonly tourCamera = new THREE.PerspectiveCamera(62, 1, 0.1, 2400);
  private readonly tourPath = new THREE.CatmullRomCurve3(TOUR.map(([p]) => new THREE.Vector3(...p)));
  private readonly tourAim = new THREE.CatmullRomCurve3(TOUR.map(([, a]) => new THREE.Vector3(...a)));
  private readonly body = new ViewModel(SUN);
  private readonly sky = new Sky(SUN);
  private readonly sun = new THREE.DirectionalLight(PALETTE.sun, 3.4);
  private readonly levelView = new LevelView(this.level);
  private readonly city = new City(this.level);
  private readonly ambience = new Ambience(this.level);
  private readonly blur = new SpeedBlur();
  private readonly audio = new AudioManager();
  private readonly input: Input;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private screen: Screen = 'title';
  private yaw = 0;
  private pitch = 0;
  private readonly previous = new THREE.Vector3();
  private readonly at = new THREE.Vector3();
  private respawnLeft = 0;
  private respawnTotal = 0;
  private respawned = true;
  private time = 0;
  private last = 0;
  private frames = 0;
  private pixelRatio = 1;
  private readonly maxPixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
  private sampleTime = 0;
  private sampleFrames = 0;
  /** A resolution drop still on trial, and whether drops have proved pointless. */
  private trial: { average: number; ratio: number; steps: number } | null = null;
  private frameCapped = false;
  /** Set between pressing Resume and the browser handing over the mouse. */
  private resuming = false;
  private action: 'vault' | 'climb' | null = null;

  constructor(canvas: HTMLCanvasElement, root: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.autoClear = false;
    this.pixelRatio = this.maxPixelRatio;
    this.buildScene();

    this.hud = new HUD(this.course.count);
    this.menu = new Menu(this.settings, {
      start: () => this.startRun(),
      resume: () => void this.resume(),
      restartCheckpoint: () => this.restartCheckpoint(),
      restartRun: () => this.startRun(),
      quit: () => this.quit(),
      fullscreen: () => void this.toggleFullscreen(),
      settingsChanged: () => this.applySettings(),
      click: () => {
        this.audio.unlock();
        this.audio.click();
      },
    });
    root.replaceChildren(this.hud.element, this.hud.fadeLayer, this.menu.element);
    this.input = new Input(canvas, {
      pause: () => this.pause(),
      restart: () => this.restartCheckpoint(),
      lockChanged: (locked) => {
        if (!locked && this.screen === 'playing') this.pause();
        else if (locked && this.screen === 'paused') {
          // Not every browser returns a promise from the lock request, so a
          // wanted resume finishes here. A late lock nobody asked for is undone.
          if (this.resuming) this.enterPlay();
          else this.input.unlock();
        }
      },
    });

    canvas.addEventListener('click', () => {
      if (this.screen === 'playing') void this.input.lock();
    });
    window.addEventListener('keydown', (event) => {
      if (this.screen !== 'playing' && event.code === 'Escape' && this.menu.back()) event.preventDefault();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.pause();
    });
    // Ctrl+W cannot be blocked from a page, so at least ask before leaving mid-run.
    window.addEventListener('beforeunload', (event) => {
      if (this.clock.running && this.screen !== 'finished' && this.screen !== 'title') event.preventDefault();
    });
    window.addEventListener('resize', () => this.resize());

    this.placeAtCheckpoint();
    this.applySettings();
    this.resize();
    this.menu.setBest(this.clock.best);
    this.menu.show('title');
    if (import.meta.env.DEV) Object.assign(window, { __vermilion: this });
  }

  start(): void {
    this.last = performance.now();
    this.renderer.setAnimationLoop((now) => this.frame(now));
  }

  // --- setup -------------------------------------------------------------------

  private buildScene(): void {
    const scene = this.scene;
    scene.fog = new THREE.FogExp2(PALETTE.horizon, 0.0019);

    const sun = this.sun;
    sun.castShadow = true;
    sun.shadow.mapSize.set(SHADOW_MAP, SHADOW_MAP);
    Object.assign(sun.shadow.camera, { left: -SHADOW_SPAN, right: SHADOW_SPAN, top: SHADOW_SPAN, bottom: -SHADOW_SPAN, near: 1, far: 190 });
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.035;
    sun.shadow.radius = 1.5;

    scene.add(sun, sun.target, new THREE.HemisphereLight(0xbcd8ff, 0xd6d0c4, 1.0));
    scene.environment = this.sky.environment(this.renderer);
    scene.environmentIntensity = 0.55;
    scene.add(this.sky.mesh, this.levelView.group, this.city.group, this.ambience.group);
  }

  private resize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(width, height);
    for (const camera of [this.view.camera, this.tourCamera]) {
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    }
    this.body.resize(width / height);
  }

  private applySettings(): void {
    saveSettings(this.settings);
    this.audio.setVolume(this.settings.volume);
    this.audio.setMusic(this.settings.music);
  }

  // --- screens ------------------------------------------------------------------

  private startRun(): void {
    this.audio.unlock();
    this.course.reset();
    this.clock.reset();
    this.respawnLeft = 0;
    this.respawned = true;
    this.hud.setFade(0);
    this.placeAtCheckpoint();
    this.enterPlay();
    this.hud.setBest(this.clock.best);
    this.hud.setSection(0, this.course.current.name);
    this.hud.announce('DELIVERY 07', 'Get the package to the drop point');
    void this.input.lock();
  }

  private enterPlay(): void {
    this.screen = 'playing';
    this.resuming = false;
    this.menu.show('none');
    this.hud.show(true);
    this.input.clear();
    this.input.active = true;
    this.fixed.reset();
    (document.activeElement as HTMLElement | null)?.blur();
  }

  private pause(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'paused';
    this.resuming = false;
    this.input.active = false;
    this.input.clear();
    this.input.unlock();
    this.menu.show('pause');
  }

  private async resume(): Promise<void> {
    if (this.screen !== 'paused') return;
    this.audio.unlock();
    this.resuming = true;
    await this.input.lock();
    // Give a browser without promise-based locking a moment to report back.
    await new Promise((resolve) => setTimeout(resolve, 150));
    if (this.screen !== 'paused') return;
    if (this.input.locked) this.enterPlay();
    else this.menu.setNotice('The browser has not handed over the mouse yet. Click Resume again.');
  }

  private restartCheckpoint(): void {
    if (this.screen === 'paused') {
      this.beginRespawn(false);
      void this.resume();
    } else if (this.screen === 'playing' && this.respawned) {
      this.beginRespawn(false);
    }
  }

  private quit(): void {
    this.screen = 'title';
    this.input.active = false;
    this.input.unlock();
    this.hud.show(false);
    this.hud.setFade(0);
    this.hud.clearAnnouncement();
    this.course.reset();
    this.clock.reset();
    this.respawnLeft = 0;
    this.respawned = true;
    this.placeAtCheckpoint();
    this.menu.setBest(this.clock.best);
    this.menu.show('title');
  }

  private finish(): void {
    const record = this.clock.finish();
    this.clock.splits[this.course.count - 1] = this.clock.time;
    this.screen = 'finished';
    this.input.active = false;
    this.input.unlock();
    this.input.clear();
    this.audio.finish();
    this.hud.setHint([], '');
    this.hud.setPrompt('', '');
    this.hud.clearAnnouncement();
    this.hud.show(false);
    // A skipped checkpoint inherits the next split, so the table stays whole.
    const sections = this.level.checkpoints.map((checkpoint, i) => {
      let time = this.clock.time;
      for (let j = i; j < this.course.count; j++) {
        if (this.clock.splits[j] !== undefined) {
          time = this.clock.splits[j]!;
          break;
        }
      }
      return { name: checkpoint.name, time };
    });
    this.menu.showResult({ time: this.clock.time, best: this.clock.best, record, falls: this.clock.falls, sections });
  }

  private async toggleFullscreen(): Promise<void> {
    const keyboard = (navigator as Navigator & { keyboard?: { lock?: (keys: string[]) => Promise<void>; unlock?: () => void } }).keyboard;
    try {
      if (document.fullscreenElement) {
        keyboard?.unlock?.();
        await document.exitFullscreen();
      } else {
        await document.documentElement.requestFullscreen();
        await keyboard?.lock?.(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'ControlLeft', 'ControlRight', 'Space']);
      }
    } catch {
      this.menu.setNotice('Fullscreen is not available here.');
    }
  }

  // --- respawning ----------------------------------------------------------------

  private placeAtCheckpoint(): void {
    const { spawn, yaw } = this.course.current;
    this.player.respawn(spawn.x, spawn.y, spawn.z);
    this.previous.set(spawn.x, spawn.y, spawn.z);
    this.at.copy(this.previous);
    this.yaw = yaw;
    this.pitch = 0;
    this.view.reset();
    this.body.reset();
  }

  private beginRespawn(fell: boolean): void {
    this.respawnTotal = this.respawnLeft = fell ? 0.7 : 0.36;
    this.respawned = false;
    if (fell) {
      this.clock.falls++;
      this.audio.respawn();
    }
  }

  /** Fade to white, move the runner at the midpoint, fade back. */
  private stepRespawn(): void {
    this.respawnLeft -= FIXED_DT;
    const half = this.respawnTotal / 2;
    if (!this.respawned && this.respawnLeft <= half) {
      this.placeAtCheckpoint();
      this.respawned = true;
    }
    const fade = this.respawned ? this.respawnLeft / half : 1 - (this.respawnLeft - half) / half;
    this.hud.setFade(THREE.MathUtils.clamp(fade, 0, 1));
  }

  // --- the loop --------------------------------------------------------------------

  private frame(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    this.time += dt;
    this.frames++;

    if (this.screen === 'playing') {
      this.updateRun(dt);
      this.tunePerformance(dt);
    } else if (this.screen === 'finished') {
      this.coast(dt);
    }
    this.audio.frame(this.player.speed, -this.player.body.vy, this.player.mode === 'slide', this.screen === 'playing');
    this.levelView.update(this.time);
    this.city.update(this.time);
    this.ambience.update(this.time);
    this.render();
  }

  private updateRun(dt: number): void {
    const [dx, dy] = this.input.takeLook();
    const scale = 0.0022 * this.settings.sensitivity;
    this.yaw -= dx * scale;
    this.pitch = THREE.MathUtils.clamp(this.pitch - dy * scale, -MAX_PITCH, MAX_PITCH);

    const alpha = this.fixed.advance(dt, () => this.step());
    for (const event of this.player.events.splice(0)) this.react(event);
    if (this.screen !== 'playing') return;

    const b = this.player.body;
    this.at.set(b.x, b.y, b.z).lerp(this.previous, 1 - alpha);
    this.updateView(dt, this.input.strafe);
    this.updateHud();
  }

  /** One fixed step of the run. */
  private step(): void {
    if (this.screen !== 'playing') return;
    const b = this.player.body;
    this.previous.set(b.x, b.y, b.z);
    this.clock.tick(FIXED_DT);

    if (this.respawnLeft > 0) {
      // Keep falling while the screen fades, rather than freezing mid-air.
      if (!this.respawned && this.respawnTotal > 0.5) this.player.step(idleIntent(this.yaw), FIXED_DT);
      this.stepRespawn();
      this.input.intent(this.yaw);
      return;
    }

    const intent = this.input.intent(this.yaw);
    if (!this.clock.running && (intent.forward !== 0 || intent.strafe !== 0 || intent.jumpPressed)) this.clock.running = true;
    this.player.step(intent, FIXED_DT);

    const event = this.course.update(this.player.body);
    if (event?.type === 'checkpoint') {
      this.clock.splits[event.index - 1] = this.clock.time;
      this.hud.announce('CHECKPOINT', event.name);
      this.hud.setSection(event.index, event.name);
      this.audio.checkpoint();
    } else if (event?.type === 'finish') {
      this.finish();
    } else if (event?.type === 'fell') {
      this.beginRespawn(true);
    }
  }

  /** After the finish line: let the runner glide to a stop. */
  private coast(dt: number): void {
    const alpha = this.fixed.advance(dt, () => {
      const b = this.player.body;
      this.previous.set(b.x, b.y, b.z);
      this.player.step(idleIntent(this.yaw), FIXED_DT);
    });
    for (const event of this.player.events.splice(0)) this.react(event);
    const b = this.player.body;
    this.at.set(b.x, b.y, b.z).lerp(this.previous, 1 - alpha);
    this.updateView(dt, 0);
  }

  private updateView(dt: number, strafe: number): void {
    this.view.update(dt, this.player, this.at, this.yaw, this.pitch, strafe, this.settings);
    this.body.update(dt, this.player, {
      yaw: this.yaw,
      pitch: this.view.pitch,
      roll: this.view.roll,
      eye: this.view.eye,
      reduced: this.settings.reducedMotion,
    });
  }

  private react(event: PlayerEvent): void {
    this.view.react(event, this.settings);
    const audio = this.audio;
    switch (event.type) {
      case 'jump':
        audio.jump();
        break;
      case 'land':
        if (event.speed > 3) audio.land(event.speed);
        break;
      case 'step':
        audio.step(event.speed, event.wall);
        break;
      case 'slideStart':
        audio.slide();
        break;
      case 'wallrunStart':
        audio.wallGrab();
        break;
      case 'walljump':
        audio.wallJump();
        break;
      case 'vault':
        audio.vault();
        break;
      case 'mantle':
        audio.mantle();
        break;
      default:
        break;
    }
  }

  private updateHud(): void {
    const b = this.player.body;
    this.hud.setClock(this.clock.time);
    this.hud.setSpeed((this.player.speed - 2) / (MOVE.sprintSpeed + 0.6 - 2));

    const zone = this.level.hints.find(
      ({ box }) => b.x > box.minX && b.x < box.maxX && b.y > box.minY && b.y < box.maxY && b.z > box.minZ && b.z < box.maxZ,
    );
    if (!this.input.locked) this.hud.setHint(['CLICK'], 'Capture the mouse to look around');
    else this.hud.setHint(zone?.keys ?? [], zone?.text ?? '');

    if (this.player.mode === 'wallrun') {
      this.hud.setPrompt('SPACE', 'Kick off');
    } else {
      // The query is cheap but there is no need to run it every frame.
      if (this.frames % 5 === 0) this.action = this.player.availableAction(this.yaw);
      this.hud.setPrompt('E', this.action === 'vault' ? 'Vault' : this.action === 'climb' ? 'Climb' : '');
    }
  }

  /** Trade resolution for frame rate if the machine can't keep up. */
  private tunePerformance(dt: number): void {
    this.sampleTime += dt;
    this.sampleFrames++;
    if (this.sampleTime < 2) return;
    const average = this.sampleTime / this.sampleFrames;
    this.sampleTime = this.sampleFrames = 0;
    const slow = average > 1 / 50;
    if (!slow) this.frameCapped = false;

    const atFloor = this.pixelRatio <= MIN_PIXEL_RATIO + 0.01;
    if (this.trial && (!slow || atFloor || this.trial.steps >= 2)) {
      // If fewer pixels bought nothing, the limit is elsewhere (a 30 Hz
      // display, battery saver), so give the sharpness back.
      if (slow && average > this.trial.average * 0.9) {
        this.setPixelRatio(this.trial.ratio);
        this.frameCapped = true;
      }
      this.trial = null;
    } else if (slow && !this.frameCapped && !atFloor) {
      this.trial ??= { average, ratio: this.pixelRatio, steps: 0 };
      this.trial.steps++;
      this.setPixelRatio(Math.max(MIN_PIXEL_RATIO, this.pixelRatio - 0.15));
    } else if (average < 1 / 58) {
      this.setPixelRatio(Math.min(this.maxPixelRatio, this.pixelRatio + 0.1));
    }
  }

  private setPixelRatio(ratio: number): void {
    if (Math.abs(ratio - this.pixelRatio) <= 0.01) return;
    this.pixelRatio = ratio;
    this.resize();
  }

  private render(): void {
    const touring = this.screen === 'title';
    let camera = this.view.camera;
    if (touring) {
      camera = this.tourCamera;
      // Drift along the course and back again.
      const u = 0.5 - 0.5 * Math.cos(this.time * 0.032);
      camera.position.copy(this.tourPath.getPointAt(u));
      camera.lookAt(this.tourAim.getPointAt(u));
    }
    const eye = camera.position;
    this.sky.update(this.time, eye);
    this.followShadows(touring ? this.tourAim.getPointAt(0.5 - 0.5 * Math.cos(this.time * 0.032)) : this.at);
    const height = this.renderer.domElement.height;
    this.ambience.setPointScale(height / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)));

    this.renderer.clear();
    this.renderer.render(this.scene, camera);
    if (!touring) {
      this.blur.apply(this.renderer, this.settings.reducedMotion ? 0 : this.view.rush);
      this.renderer.clearDepth();
      this.renderer.render(this.body.scene, this.body.camera);
    }
  }

  /** Centre the shadow map on the action, snapped to whole texels so edges don't crawl. */
  private followShadows(focus: THREE.Vector3): void {
    const texel = (SHADOW_SPAN * 2) / SHADOW_MAP;
    const forward = SUN.clone().negate();
    const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3().crossVectors(right, forward);
    const target = right
      .multiplyScalar(Math.round(focus.dot(right) / texel) * texel)
      .addScaledVector(up, Math.round(focus.dot(up) / texel) * texel)
      .addScaledVector(forward, focus.dot(forward));
    this.sun.target.position.copy(target);
    this.sun.position.copy(target).addScaledVector(SUN, 90);
  }
}
