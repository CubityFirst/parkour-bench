import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { PlayerController } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { CheckpointManager } from '../world/Checkpoints';
import { buildCitySkyline, CityResult } from '../world/CityGenerator';
import { buildParkourLevel, COURSE_FINISH_Z, COURSE_START, LevelBuildResult } from '../world/Level';
import { GameSettings, GameState } from './GameState';

const FIXED_DT = 1 / 120;

export class Game {
  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly state = new GameState();
  private readonly audio = new AudioManager();
  private readonly checkpoints = new CheckpointManager();
  private readonly player: PlayerController;
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly level: LevelBuildResult;
  private readonly city: CityResult;

  private rafId: number | null = null;
  private lastTime = 0;
  private accumulator = 0;
  private animTime = 0;
  private pointerLocked = false;
  private menuCamTime = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;

    // Renderer configured for crisp bright daylight aesthetics
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    // Scene & bright atmospheric distance fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bd2f5);
    this.scene.fog = new THREE.FogExp2(0xc4e3f6, 0.0024);

    // Camera + player
    this.player = new PlayerController(window.innerWidth / Math.max(1, window.innerHeight), this.audio);
    this.scene.add(this.player.fpCamera.camera);

    // Lighting: bright sunlight + cool blue sky bounce for crisp white/blue contrast
    this.setupLighting();

    // World
    this.city = buildCitySkyline();
    this.scene.add(this.city.group);
    this.level = buildParkourLevel();
    this.scene.add(this.level.group);

    this.player.respawn(COURSE_START.x, COURSE_START.y, COURSE_START.z, COURSE_START.yaw);

    // UI
    this.menu = new Menu(
      {
        onStart: () => this.startRun(),
        onResume: () => this.resumeRun(),
        onRestartCheckpoint: () => this.respawnAtCheckpoint(),
        onRestartLevel: () => this.startRun(),
        onReturnToMenu: () => this.returnToMenu(),
        onSettingsChange: (patch) => this.updateSettings(patch),
      },
      this.state.settings
    );
    this.menu.showMain(this.state.bestTimeSec);
    this.hud.setVisible(false);

    // Bind events
    this.bindEvents();
    this.lastTime = performance.now();
    this.loop(this.lastTime);
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xcbe8ff, 0x7c97b0, 1.05);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffcf2, 2.15);
    sun.position.set(-70, 115, -40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 360;
    sun.shadow.camera.left = -95;
    sun.shadow.camera.right = 95;
    sun.shadow.camera.top = 130;
    sun.shadow.camera.bottom = -130;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.04;
    this.scene.add(sun);

    // Subtle cool rim fill from opposite horizon
    const rim = new THREE.DirectionalLight(0x88c4f4, 0.52);
    rim.position.set(80, 45, 60);
    this.scene.add(rim);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('mousemove', this.onMouseMove);
    this.canvas.addEventListener('click', this.onCanvasClick);
  }

  private onResize = (): void => {
    const w = window.innerWidth;
    const h = Math.max(1, window.innerHeight);
    this.renderer.setSize(w, h);
    this.player.fpCamera.resize(w, h);
  };

  private onCanvasClick = (): void => {
    if (this.state.phase === 'playing' && !this.pointerLocked) {
      this.requestPointerLockSafe();
    }
  };

  private requestPointerLockSafe(): void {
    try {
      if (this.canvas.requestPointerLock) {
        const res = this.canvas.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === 'function') {
          res.catch(() => {
            // Pointer lock may be blocked in automated/headless contexts
          });
        }
      }
    } catch {
      // Ignore gracefully
    }
  }

  private exitPointerLockSafe(): void {
    try {
      if (document.pointerLockElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    } catch {
      // Ignore
    }
  }

  private onPointerLockChange = (): void => {
    this.pointerLocked = document.pointerLockElement === this.canvas;
    if (!this.pointerLocked && this.state.phase === 'playing') {
      this.pauseRun();
    }
  };

  private onMouseMove = (e: MouseEvent): void => {
    if (this.state.phase !== 'playing') return;
    if (this.pointerLocked) {
      this.player.onMouseMove(e.movementX, e.movementY, this.state.settings.mouseSensitivity);
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.code === 'Space' && this.state.phase === 'playing') {
      e.preventDefault();
    }
    if (e.code === 'Escape') {
      if (this.state.phase === 'playing') {
        this.pauseRun();
      } else if (this.state.phase === 'paused') {
        this.resumeRun();
      }
      return;
    }
    if (this.state.phase !== 'playing') return;

    if (e.code === 'KeyR') {
      this.respawnAtCheckpoint();
      return;
    }
    this.player.onKeyDown(e.code);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.player.onKeyUp(e.code);
  };

  private updateSettings(patch: Partial<GameSettings>): void {
    this.state.settings = { ...this.state.settings, ...patch };
    this.state.saveSettings();
    this.menu.syncSettings(this.state.settings);
  }

  private startRun(): void {
    this.audio.unlock();
    this.checkpoints.reset();
    this.state.startNewRun();
    this.player.clearInput();
    this.player.respawn(COURSE_START.x, COURSE_START.y, COURSE_START.z, COURSE_START.yaw);
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.hud.showCheckpoint('01 // LAUNCH');
    this.accumulator = 0;
    this.requestPointerLockSafe();
  }

  private pauseRun(): void {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.player.clearInput();
    this.audio.updateSlide(false);
    this.audio.updateWind(0, 12.6);
    this.menu.showPause();
    this.exitPointerLockSafe();
  }

  private resumeRun(): void {
    if (this.state.phase !== 'paused') return;
    this.audio.unlock();
    this.state.phase = 'playing';
    this.menu.hideAll();
    this.hud.setVisible(true);
    this.requestPointerLockSafe();
  }

  private respawnAtCheckpoint(): void {
    const sp = this.checkpoints.getSpawn();
    this.player.respawn(sp.x, sp.y, sp.z, sp.yaw);
    if (this.state.phase === 'paused') {
      this.resumeRun();
    }
  }

  private returnToMenu(): void {
    this.state.phase = 'menu';
    this.player.clearInput();
    this.audio.updateSlide(false);
    this.audio.updateWind(0, 12.6);
    this.hud.setVisible(false);
    this.menu.showMain(this.state.bestTimeSec);
    this.exitPointerLockSafe();
  }

  private loop = (now: number): void => {
    this.rafId = requestAnimationFrame(this.loop);
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.0001, rawDt));
    this.animTime += dt;

    // Ambient world animation (flags waving, finish beacon ring spinning)
    for (let i = 0; i < this.level.animatedFlags.length; i++) {
      const flag = this.level.animatedFlags[i];
      flag.rotation.y = 0.25 + Math.sin(this.animTime * 4.2 + i * 1.1) * 0.16;
    }
    if (this.level.beaconRing) {
      this.level.beaconRing.rotation.y = this.animTime * 0.9;
    }

    if (this.state.phase === 'playing') {
      this.accumulator += dt;
      let snapshot = null;
      while (this.accumulator >= FIXED_DT) {
        snapshot = this.player.fixedUpdate(
          this.level.world,
          FIXED_DT,
          this.state.settings.reduceMotion
        );
        this.accumulator -= FIXED_DT;
        this.state.runTimeSec += FIXED_DT;

        const k = this.player.kinematics;

        // Fall respawn check
        if (k.y < this.level.world.killY) {
          this.respawnAtCheckpoint();
          break;
        }

        // Checkpoint check
        const newCp = this.checkpoints.check(k.x, k.y, k.z, this.level.world);
        if (newCp) {
          this.state.currentSectionIndex = newCp.id;
          this.state.currentSectionName = newCp.name;
          this.hud.showCheckpoint(newCp.name);
          this.audio.playCheckpoint();
        }

        // Finish check
        if (
          this.level.world.finishTrigger &&
          this.level.world.pointInTrigger(k.x, k.y, k.z, this.level.world.finishTrigger)
        ) {
          const isRecord = this.state.completeRun();
          this.audio.updateSlide(false);
          this.audio.updateWind(0, 12.6);
          this.audio.playFinish();
          this.hud.setVisible(false);
          this.menu.showFinish(this.state.runTimeSec, this.state.bestTimeSec, isRecord);
          this.exitPointerLockSafe();
          break;
        }
      }

      if (this.state.phase === 'playing' && snapshot) {
        const k = this.player.kinematics;
        const progress = Math.max(0, Math.min(1, -k.z / Math.abs(COURSE_FINISH_Z)));
        let activeHint: string | null = null;
        for (const h of this.level.world.hints) {
          if (this.level.world.pointInTrigger(k.x, k.y, k.z, h)) {
            activeHint = h.hint ?? null;
            break;
          }
        }
        this.hud.update(
          dt,
          this.state.runTimeSec,
          this.checkpoints.getCurrentName(),
          progress,
          snapshot,
          activeHint
        );
      }
    } else if (this.state.phase === 'menu') {
      // Hero framing overlooking the sunlit starting rooftop, red ramp, lattice tower, and city
      this.menuCamTime += dt;
      const sway = Math.sin(this.menuCamTime * 0.25) * 1.4;
      this.player.fpCamera.camera.position.set(1.8 + sway, 3.6, 3.2);
      this.player.fpCamera.camera.lookAt(-0.4, 2.1, -24.0);
    }

    // Keep sky dome centered around player/camera horizontally so horizon never clips
    this.city.skyMesh.position.x = this.player.fpCamera.camera.position.x;
    this.city.skyMesh.position.z = this.player.fpCamera.camera.position.z;

    this.renderer.render(this.scene, this.player.fpCamera.camera);
  };

  dispose(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    document.removeEventListener('mousemove', this.onMouseMove);
    this.canvas.removeEventListener('click', this.onCanvasClick);
    this.level.dispose();
    this.city.dispose();
    this.audio.dispose();
    this.renderer.dispose();
  }
}
