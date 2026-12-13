/* ============================================================================
   Game — top-level orchestration. Owns the renderer, scene, fixed-timestep loop
   with render interpolation, pointer lock, and wires player / world / camera /
   UI / audio together.
   ========================================================================== */

import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { buildCollision, SPAWN, Checkpoint } from '../world/Level';
import { Materials } from '../world/Materials';
import { createEnvironment, EnvironmentHandles } from '../world/Environment';
import { WorldView } from '../world/WorldView';
import { createCity } from '../world/CityGenerator';
import { CheckpointSystem } from '../world/Checkpoints';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { Input } from '../player/Input';
import { InputFrame, StepEvents } from '../player/PlayerState';
import { HUD } from '../ui/HUD';
import { Menu, Settings, loadBest, saveBest } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { GameState } from './GameState';
import { FIXED_DT, MAX_SUBSTEPS, SPRINT_SPEED, BASE_FOV } from './constants';

const NEUTRAL_INPUT: InputFrame = {
  forward: false, back: false, left: false, right: false, sprint: false,
  jumpHeld: false, jumpPressed: false, slideHeld: false, slidePressed: false,
  vaultPressed: false, yaw: 0,
};

const SECTION_HINTS: Record<string, string> = {
  TUTORIAL: 'Move <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> · Sprint <kbd>Shift</kbd> · Jump <kbd>Space</kbd>',
  'ROOFTOP JUMPS': 'Sprint and jump across the gaps',
  SLIDE: 'Hold <kbd>Ctrl</kbd> to slide under the red bars',
  'WALL RUN': 'Sprint off the edge beside the red wall to run across',
  COMBINATION: 'Chain sprint · vault · wall-run · slide',
  'FINAL SPRINT': 'Sprint to the finish!',
};

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private env: EnvironmentHandles;
  private materials: Materials;
  private worldView: WorldView;
  private collision = new CollisionWorld();

  private player: PlayerController;
  private fpCam: FirstPersonCamera;
  private input = new Input();
  private checkpoints = new CheckpointSystem();
  private audio = new AudioManager();
  private hud: HUD;
  private menu: Menu;
  private gameState = new GameState();

  private accumulator = 0;
  private lastTime = 0;
  private clock = 0;
  private menuTime = 0;
  private lastInput: InputFrame = NEUTRAL_INPUT;
  private expectUnlock = false;

  constructor(private container: HTMLElement) {
    // --- renderer --------------------------------------------------------
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    // --- camera ----------------------------------------------------------
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, window.innerWidth / window.innerHeight, 0.05, 5000);
    this.scene.add(this.camera);

    // --- world -----------------------------------------------------------
    this.env = createEnvironment(this.renderer, this.scene);
    this.materials = new Materials(this.env.envMap);
    this.worldView = new WorldView(this.materials);
    this.scene.add(this.worldView.group);
    this.scene.add(createCity(this.materials));
    buildCollision(this.collision);

    // keep the sun shadow centred on the mid-course
    this.env.sun.target.position.set(0, 40, -150);
    this.env.sun.position.set(80, 170, -60);
    this.env.sun.target.updateMatrixWorld();

    // --- player + camera rig --------------------------------------------
    this.player = new PlayerController(SPAWN.x, SPAWN.y, SPAWN.z);
    this.fpCam = new FirstPersonCamera(this.camera);
    this.fpCam.reset(SPAWN.yaw);

    // --- UI --------------------------------------------------------------
    this.hud = new HUD(document.body);
    this.menu = new Menu(document.body, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestart: () => this.restart(),
      onQuit: () => this.quitToMenu(),
      onSettings: (s) => this.applySettings(s),
    });

    this.applySettings(this.menu.getSettings());
    this.attachEvents();

    this.menu.setLoading(false);
    this.menu.showMenu();
  }

  /* ------------------------------ events -------------------------------- */

  private attachEvents(): void {
    this.input.attach(window);
    this.input.onRestart = () => { if (this.gameState.isPlaying) this.respawn(); };

    window.addEventListener('resize', this.onResize);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
  }

  private onResize = (): void => {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.gameState.isPlaying && document.pointerLockElement === this.renderer.domElement) {
      this.fpCam.onMouseMove(e.movementX, e.movementY);
    }
  };

  private onPointerLockChange = (): void => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    if (!locked) {
      if (this.expectUnlock) { this.expectUnlock = false; return; }
      if (this.gameState.isPlaying) this.pauseGame();
    }
  };

  private requestLock(): void {
    const el = this.renderer.domElement;
    const p = el.requestPointerLock?.();
    if (p && typeof (p as Promise<void>).catch === 'function') (p as Promise<void>).catch(() => { /* ignore */ });
  }

  /* --------------------------- state changes ---------------------------- */

  private applySettings(s: Settings): void {
    this.fpCam.setSensitivity(s.sensitivity);
    this.fpCam.setReduceMotion(s.cameraMotion ? 0 : 1);
    this.audio.setMuted(!s.sound);
  }

  private resetRun(): void {
    this.player.respawn(SPAWN.x, SPAWN.y, SPAWN.z);
    this.fpCam.reset(SPAWN.yaw);
    this.checkpoints.reset();
    this.accumulator = 0;
    this.gameState.runTime = 0;
    this.audio.slideStop();
  }

  private startRun(): void {
    this.audio.init();
    this.applySettings(this.menu.getSettings());
    this.resetRun();
    this.menu.hideOverlays();
    this.hud.show();
    this.gameState.startRun();
    this.input.setEnabled(true);
    this.requestLock();
    this.hud.showToast('TUTORIAL');
    this.hud.showHint(SECTION_HINTS.TUTORIAL, 6);
  }

  private restart(): void {
    this.audio.init();
    this.resetRun();
    this.menu.hideOverlays();
    this.hud.show();
    this.gameState.startRun();
    this.input.setEnabled(true);
    this.requestLock();
    this.hud.showHint(SECTION_HINTS.TUTORIAL, 5);
  }

  private resume(): void {
    this.menu.hideOverlays();
    this.hud.show();
    this.gameState.resume();
    this.input.setEnabled(true);
    this.requestLock();
  }

  private pauseGame(): void {
    this.gameState.pause();
    this.input.setEnabled(false);
    this.audio.slideStop();
    this.hud.hide();
    this.menu.showPause();
  }

  private quitToMenu(): void {
    this.gameState.toMenu();
    this.input.setEnabled(false);
    this.audio.slideStop();
    this.hud.hide();
    this.menu.showMenu();
    if (document.pointerLockElement) { this.expectUnlock = true; document.exitPointerLock(); }
  }

  private respawn(): void {
    this.hud.flashFade();
    const r = this.checkpoints.respawn;
    this.player.respawn(r.x, r.y, r.z);
    this.fpCam.reset(r.yaw);
    this.audio.slideStop();
    this.accumulator = 0;
  }

  private onCheckpoint(cp: Checkpoint): void {
    this.audio.checkpoint();
    this.hud.showToast(`CHECKPOINT · ${cp.label}`);
    const hint = SECTION_HINTS[cp.label];
    if (hint) this.hud.showHint(hint, 4.5);
  }

  private onFinish(): void {
    const t = this.gameState.runTime;
    const prevBest = loadBest();
    const isRecord = prevBest === null || t < prevBest;
    if (isRecord) saveBest(t);
    this.gameState.finish();
    this.input.setEnabled(false);
    this.audio.slideStop();
    this.audio.finish();
    this.hud.hide();
    this.menu.showFinish(t, isRecord ? t : prevBest, isRecord);
    if (document.pointerLockElement) { this.expectUnlock = true; document.exitPointerLock(); }
  }

  /* ------------------------------- loop --------------------------------- */

  start(): void {
    this.lastTime = performance.now() / 1000;
    requestAnimationFrame(this.animate);
  }

  private animate = (): void => {
    requestAnimationFrame(this.animate);
    const now = performance.now() / 1000;
    let dt = now - this.lastTime;
    this.lastTime = now;
    if (dt > 0.1) dt = 0.1;
    this.clock += dt;

    if (this.gameState.isPlaying) {
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_DT && steps < MAX_SUBSTEPS) {
        this.fixedStep();
        this.accumulator -= FIXED_DT;
        steps++;
        if (!this.gameState.isPlaying) break; // finished / respawn mid-frame
      }
      if (steps === MAX_SUBSTEPS) this.accumulator = 0;
      const alpha = this.gameState.isPlaying ? this.accumulator / FIXED_DT : 1;
      this.updatePlayingCamera(dt, alpha);
    } else if (this.gameState.mode === 'menu') {
      this.updateMenuCamera(dt);
    }

    this.worldView.update(this.clock, this.checkpoints.current);
    this.hud.update(dt);
    this.renderer.render(this.scene, this.camera);
  };

  private fixedStep(): void {
    const input = this.input.frame(this.fpCam.yaw);
    this.lastInput = input;
    const ev = this.player.fixedStep(input, this.collision);
    this.input.endStep();
    this.gameState.runTime += FIXED_DT;

    this.routeEvents(ev);

    const cp = this.checkpoints.update(this.player.state);
    if (cp.fell) { this.respawn(); return; }
    if (cp.finished) { this.onFinish(); return; }
    if (cp.reached) this.onCheckpoint(cp.reached);
  }

  private routeEvents(ev: StepEvents): void {
    if (ev.jumped) this.audio.jump();
    if (ev.landed) this.audio.land(ev.landSpeed);
    if (ev.footstep) this.audio.footstep();
    if (ev.slideStart) this.audio.slideStart();
    if (ev.slideStop) this.audio.slideStop();
    if (ev.wallAttach !== 0) this.audio.wallAttach();
    this.fpCam.handleEvents(ev);
  }

  private updatePlayingCamera(dt: number, alpha: number): void {
    const pos = this.player.interpolatedPos(alpha);
    this.fpCam.update(dt, this.player.state, this.lastInput, pos);
    const spd = this.player.speed;
    this.audio.setWind(Math.min(1, spd / SPRINT_SPEED));
    this.hud.setSpeed(spd);
    this.hud.setTime(this.gameState.runTime);
    this.hud.setStage(this.currentStageLabel());
    this.hud.setCrosshairActive(this.player.state.mode === 'wallrun' || this.player.state.mode === 'mantle');
  }

  private currentStageLabel(): string {
    const labels = ['TUTORIAL', 'ROOFTOP JUMPS', 'SLIDE', 'WALL RUN', 'COMBINATION', 'FINAL SPRINT'];
    return labels[Math.min(this.checkpoints.current, labels.length - 1)];
  }

  private updateMenuCamera(dt: number): void {
    this.menuTime += dt;
    const r = 30;
    this.camera.position.set(Math.sin(this.menuTime * 0.06) * r, 57, 34 + Math.cos(this.menuTime * 0.06) * 8);
    this.camera.lookAt(0, 43, -40);
    this.camera.fov = 62;
    this.camera.updateProjectionMatrix();
  }
}
