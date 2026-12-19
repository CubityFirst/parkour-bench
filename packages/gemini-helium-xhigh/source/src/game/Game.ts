import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
  type CheckpointSplit,
  type GamePhase,
  type GameSettings,
  type GameSnapshot,
  loadBestTime,
  loadSettings,
  saveBestTime,
  saveSettings,
} from './GameState';
import {
  buildSkyEnvironment,
  createMaterialLibrary,
  type MaterialLibrary,
} from '../world/Materials';
import { buildLevel, type LevelBuildResult } from '../world/Level';
import { buildSurroundingCity, type CityBuildResult } from '../world/CityGenerator';
import { PlayerController } from '../player/PlayerController';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerBody } from '../player/PlayerBody';
import { AudioManager } from '../audio/AudioManager';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { createEmptyEvents } from '../player/PlayerPhysics';

export class Game {
  private readonly container: HTMLElement;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly fpCamera: FirstPersonCamera;
  private readonly mats: MaterialLibrary;
  private readonly envTarget: THREE.WebGLRenderTarget;
  private readonly level: LevelBuildResult;
  private readonly city: CityBuildResult;
  private readonly skyDome: THREE.Mesh;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly sunTarget = new THREE.Object3D();

  private readonly player: PlayerController;
  private readonly body: PlayerBody;
  private readonly audio: AudioManager;
  private readonly hud: HUD;
  private readonly menu: Menu;

  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;

  private settings: GameSettings;
  private phase: GamePhase = 'menu';
  private elapsedTime = 0;
  private bestTime: number | null;
  private isNewBest = false;
  private currentSection = '1 · Movement Tutorial';
  private activeHint: string | null = null;
  private checkpointToast: string | null = null;
  private toastTimer = 0;
  private splits: CheckpointSplit[] = [];
  private pointerLocked = false;

  private rafId: number | null = null;
  private lastFrameTime = 0;
  private totalTime = 0;
  private disposed = false;

  private readonly sunDirection = new THREE.Vector3(-0.48, 0.72, -0.5).normalize();

  private readonly onResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.fpCamera.resize(w, h);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.resolution.set(w * 0.5, h * 0.5);
    }
  };

  private readonly onPointerLockChange = () => {
    const locked = document.pointerLockElement === this.renderer.domElement;
    this.pointerLocked = locked;
    if (!locked && this.phase === 'playing') {
      this.pause();
    }
  };

  private readonly onCanvasClick = () => {
    if (this.phase === 'playing' && !this.pointerLocked) {
      this.requestLock();
    }
  };

  private readonly onGlobalKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'KeyR' && !e.repeat && this.phase === 'playing') {
      this.restartFromCheckpoint();
    } else if (e.code === 'Escape' && !e.repeat) {
      if (this.phase === 'playing') {
        this.pause();
      } else if (this.phase === 'paused') {
        this.resume();
      }
    }
  };

  constructor(container: HTMLElement, uiRoot: HTMLElement) {
    this.container = container;
    this.settings = loadSettings();
    this.bestTime = loadBestTime();

    // --- Renderer ---
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    // --- Scene & Atmospheric Haze ---
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xcce4fa);
    this.scene.fog = new THREE.Fog(0xd8ecfb, 115, 760);

    // --- Camera ---
    this.fpCamera = new FirstPersonCamera(this.settings.fov, w / Math.max(1, h));
    this.scene.add(this.fpCamera.camera);

    // --- Materials, Sky Dome & PMREM Environment ---
    this.mats = createMaterialLibrary(this.sunDirection);
    this.envTarget = buildSkyEnvironment(this.renderer, this.mats.skyMaterial);
    this.scene.environment = this.envTarget.texture;
    this.scene.environmentIntensity = 0.85;

    const skyGeo = new THREE.SphereGeometry(980, 32, 20);
    this.skyDome = new THREE.Mesh(skyGeo, this.mats.skyMaterial);
    this.skyDome.frustumCulled = false;
    this.scene.add(this.skyDome);

    // --- Sunlit Daylight Lighting Rig ---
    const hemi = new THREE.HemisphereLight(0x88c8ff, 0xc3d5ec, 0.98);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfffaf0, 2.35);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    this.sunLight.shadow.camera.left = -52;
    this.sunLight.shadow.camera.right = 52;
    this.sunLight.shadow.camera.top = 52;
    this.sunLight.shadow.camera.bottom = -52;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunTarget);
    this.sunLight.target = this.sunTarget;

    // --- World: Level + Surrounding City Skyline ---
    this.level = buildLevel(this.mats);
    this.scene.add(this.level.group);

    this.city = buildSurroundingCity(this.mats);
    this.scene.add(this.city.group);

    // --- Player, Body & Audio ---
    this.player = new PlayerController(this.level.spawnPos, this.level.spawnYaw);
    this.player.setSensitivity(this.settings.mouseSensitivity);
    this.body = new PlayerBody(this.fpCamera.camera, this.scene);
    this.audio = new AudioManager();
    this.audio.setMuted(this.settings.muted);

    // --- Optional Subtle Sunlit Bloom Composer ---
    this.initPostProcessing(w, h);

    // --- UI ---
    this.hud = new HUD(uiRoot);
    this.menu = new Menu(uiRoot, this.settings, {
      onStart: () => this.startRun(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => this.restartFromCheckpoint(),
      onRestartRun: () => this.startRun(),
      onMainMenu: () => this.returnToMenu(),
      onSettingsChange: (next) => this.applySettings(next),
    });

    // --- Events ---
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onGlobalKeyDown);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.addEventListener('click', this.onCanvasClick);

    // Expose lightweight debug hooks strictly for non-invasive headless visual/state inspection
    (window as unknown as Record<string, unknown>).__rooftopDebug = {
      getState: () => ({
        phase: this.phase,
        pos: { ...this.player.state.pos },
        vel: { ...this.player.state.vel },
        yaw: this.player.state.yaw,
        pitch: this.player.state.pitch,
        action: this.player.state.action,
        grounded: this.player.state.grounded,
        checkpoint: this.level.checkpoints.getCurrentIndex(),
        elapsedTime: this.elapsedTime,
        section: this.currentSection,
        hint: this.activeHint,
      }),
      start: () => this.startRun(),
      setPose: (x: number, y: number, z: number, yaw = 0, pitch = 0) => {
        this.player.respawn({ x, y, z }, yaw);
        this.player.state.pitch = pitch;
        this.fpCamera.reset(this.settings.fov);
        this.fpCamera.update(this.player.state, createEmptyEvents(), this.settings, 0.016);
      },
      enterZiplineView: () => {
        const cable = this.level.collision.ziplines[0];
        if (!cable) return;
        this.player.state.activeZipline = cable;
        this.player.state.ziplineProgress = cable.length * 0.34;
        this.player.state.ziplineSpeed = 18.5;
        this.player.state.yaw = 0;
        this.player.state.pitch = -0.36;
        this.player.state.action = 'zipline';
      },
      finishNow: () => this.completeLevel(),
      setBloom: (enabled: boolean) => {
        this.settings.bloom = enabled;
      },
    };

    this.pushUI();
    this.lastFrameTime = performance.now();
    this.loop(this.lastFrameTime);
  }

  private initPostProcessing(w: number, h: number): void {
    try {
      const renderTarget = new THREE.WebGLRenderTarget(w, h, {
        type: THREE.HalfFloatType,
        samples: this.renderer.capabilities.isWebGL2 ? 4 : 0,
      });
      const composer = new EffectComposer(this.renderer, renderTarget);
      composer.addPass(new RenderPass(this.scene, this.fpCamera.camera));
      const bloom = new UnrealBloomPass(
        new THREE.Vector2(Math.max(1, w * 0.5), Math.max(1, h * 0.5)),
        0.18, // subtle Mirror's Edge sunlit bloom
        0.38,
        0.93 // high threshold: only bright sun glints & sky edge glow
      );
      composer.addPass(bloom);
      composer.addPass(new OutputPass());
      this.composer = composer;
      this.bloomPass = bloom;
    } catch {
      this.composer = null;
      this.bloomPass = null;
    }
  }

  private applySettings(next: GameSettings): void {
    this.settings = { ...next };
    saveSettings(this.settings);
    this.player.setSensitivity(this.settings.mouseSensitivity);
    this.audio.setMuted(this.settings.muted);
    if (this.phase !== 'playing') {
      this.fpCamera.reset(this.settings.fov);
    }
  }

  private requestLock(): void {
    try {
      const result = this.renderer.domElement.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          // Ignore pointer lock rejection in sandboxed or headless contexts
        });
      }
    } catch {
      // Ignore sync pointer lock errors
    }
  }

  private exitLock(): void {
    try {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
  }

  private startRun(): void {
    this.audio.unlock();
    this.level.checkpoints.reset();
    this.player.respawn(this.level.spawnPos, this.level.spawnYaw);
    this.player.setEnabled(true);
    this.fpCamera.reset(this.settings.fov);
    this.elapsedTime = 0;
    this.isNewBest = false;
    this.splits = [];
    this.currentSection = '1 · Movement Tutorial';
    this.activeHint = null;
    this.checkpointToast = null;
    this.toastTimer = 0;
    this.phase = 'playing';
    this.requestLock();
    this.pushUI();
  }

  private resume(): void {
    this.audio.unlock();
    this.phase = 'playing';
    this.player.setEnabled(true);
    this.requestLock();
    this.pushUI();
  }

  private pause(): void {
    if (this.phase !== 'playing') return;
    this.phase = 'paused';
    this.player.setEnabled(false);
    this.exitLock();
    this.pushUI();
  }

  private returnToMenu(): void {
    this.phase = 'menu';
    this.player.setEnabled(false);
    this.exitLock();
    this.pushUI();
  }

  private restartFromCheckpoint(): void {
    const cp = this.level.checkpoints.getCurrent();
    this.player.respawn(cp.spawnPos, cp.spawnYaw);
    this.fpCamera.reset(this.settings.fov);
    if (this.phase === 'paused') {
      this.resume();
    } else {
      this.pushUI();
    }
  }

  private completeLevel(): void {
    if (this.phase === 'finished') return;
    this.phase = 'finished';
    this.player.setEnabled(false);
    this.exitLock();
    this.isNewBest = saveBestTime(this.elapsedTime);
    this.bestTime = loadBestTime();
    this.audio.playFinish();
    this.pushUI();
  }

  private showToast(text: string): void {
    this.checkpointToast = text;
    this.toastTimer = 2.6;
  }

  private updateSunShadowAnchor(focusX: number, focusY: number, focusZ: number): void {
    const anchorZ = focusZ - 18;
    this.sunTarget.position.set(focusX, focusY, anchorZ);
    this.sunLight.position.set(
      focusX + this.sunDirection.x * 110,
      focusY + this.sunDirection.y * 110,
      anchorZ + this.sunDirection.z * 110
    );
  }

  private updateEnvironment(dt: number): void {
    this.totalTime += dt;
    this.mats.skyMaterial.uniforms.uTime.value = this.totalTime;
    this.level.checkpoints.update(this.totalTime);

    // Subtle wind flutter animation on all rooftop pennant flags
    for (const f of this.level.flags) {
      const attr = f.mesh.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const base = f.basePositions;
      for (let i = 0; i < attr.count; i++) {
        const ix = i * 3;
        const x = base[ix];
        const pinFactor = Math.min(1, x / 1.35);
        arr[ix + 2] =
          base[ix + 2] +
          Math.sin(this.totalTime * f.speed - x * 2.8 + f.phase) * 0.16 * pinFactor;
        arr[ix + 1] =
          base[ix + 1] +
          Math.cos(this.totalTime * f.speed * 0.7 - x * 1.9 + f.phase) * 0.045 * pinFactor;
      }
      attr.needsUpdate = true;
    }

    // Subtle shimmer on finish beacon
    const bMat = this.level.finishBeacon.material as THREE.MeshBasicMaterial;
    bMat.opacity = 0.12 + Math.sin(this.totalTime * 2.2) * 0.03;
  }

  private pushUI(): void {
    const speed = Math.hypot(this.player.state.vel.x, this.player.state.vel.z);
    const snap: GameSnapshot = {
      phase: this.phase,
      elapsedTime: this.elapsedTime,
      bestTime: this.bestTime,
      currentSection: this.currentSection,
      checkpointIndex: this.level.checkpoints.getCurrentIndex(),
      totalCheckpoints: this.level.checkpoints.getTotalCount(),
      speed,
      action: this.player.state.action,
      contextHint: this.player.state.contextHint ?? this.activeHint,
      checkpointToast: this.checkpointToast,
      splits: this.splits,
      pointerLocked: this.pointerLocked,
      isNewBest: this.isNewBest,
    };
    this.hud.update(snap, this.settings);
    this.menu.update(snap);
  }

  private readonly loop = (now: number) => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.updateEnvironment(dt);

    if (this.phase === 'playing') {
      this.elapsedTime += dt;
      const events = this.player.update(dt, this.level.collision);

      if (events.fell) {
        this.restartFromCheckpoint();
      }

      // Check triggers (hints, checkpoints, finish line)
      const hits = this.level.collision.queryTriggers(this.player.state.pos, this.player.state.height);
      let triggerHint: string | null = null;
      for (const trig of hits) {
        if (trig.section) this.currentSection = trig.section;
        if (trig.kind === 'hint' && trig.label) {
          triggerHint = trig.label;
        } else if (trig.kind === 'checkpoint' && typeof trig.checkpointIndex === 'number') {
          const activated = this.level.checkpoints.activate(trig.checkpointIndex);
          if (activated) {
            this.splits.push({
              index: activated.index,
              label: activated.label,
              time: this.elapsedTime,
            });
            this.showToast(`CHECKPOINT · ${activated.label}`);
            this.audio.playCheckpoint();
          }
        } else if (trig.kind === 'finish') {
          this.completeLevel();
        }
      }
      this.activeHint = triggerHint;

      if (this.toastTimer > 0) {
        this.toastTimer -= dt;
        if (this.toastTimer <= 0) {
          this.checkpointToast = null;
        }
      }

      this.fpCamera.update(this.player.state, events, this.settings, dt);
      this.body.update(this.player.state, dt, true);
      this.audio.update(this.player.state, events, true);

      this.updateSunShadowAnchor(
        this.player.state.pos.x,
        this.player.state.pos.y,
        this.player.state.pos.z
      );
    } else if (this.phase === 'menu') {
      // Live sunlit showcase camera gently drifting over the Hero Zipline Launch Rooftop!
      const v = this.level.heroZiplineView;
      const swayX = Math.sin(this.totalTime * 0.22) * 1.1;
      const swayY = Math.cos(this.totalTime * 0.17) * 0.28;
      this.fpCamera.camera.position.set(v.pos.x + swayX, v.pos.y + swayY, v.pos.z);
      this.fpCamera.camera.lookAt(v.target.x, v.target.y, v.target.z);
      this.body.update(this.player.state, dt, false);
      this.audio.update(this.player.state, createEmptyEvents(), false);
      this.updateSunShadowAnchor(v.pos.x, v.pos.y, v.pos.z);
    } else if (this.phase === 'finished') {
      // Celebratory sweeping orbit around the Finish Monument Arch!
      const f = this.level.finishPos;
      const ang = this.totalTime * 0.28;
      this.fpCamera.camera.position.set(
        f.x + Math.sin(ang) * 18,
        f.y + 8.5 + Math.sin(ang * 0.7) * 1.5,
        f.z + Math.cos(ang) * 18
      );
      this.fpCamera.camera.lookAt(f.x, f.y + 4.2, f.z);
      this.body.update(this.player.state, dt, false);
      this.audio.update(this.player.state, createEmptyEvents(), false);
      this.updateSunShadowAnchor(f.x, f.y, f.z);
    } else {
      // Paused: freeze view, silence wind/slide audio
      this.audio.update(this.player.state, createEmptyEvents(), false);
    }

    // Keep sky dome anchored at camera so infinite horizon never clips
    this.skyDome.position.copy(this.fpCamera.camera.position);

    this.pushUI();

    if (this.settings.bloom && this.composer) {
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.fpCamera.camera);
    }
  };

  dispose(): void {
    this.disposed = true;
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);

    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onGlobalKeyDown);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('click', this.onCanvasClick);

    this.player.dispose();
    this.body.dispose();
    this.audio.dispose();
    this.hud.dispose();
    this.menu.dispose();
    this.level.dispose();
    this.city.dispose();
    this.mats.dispose();
    this.envTarget.dispose();
    this.skyDome.geometry.dispose();
    this.composer?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
