import * as THREE from 'three';
import { InputManager } from '../core/InputManager';
import { CollisionWorld } from '../world/CollisionWorld';
import { Materials } from '../world/Materials';
import { Level } from '../world/Level';
import { CityGenerator } from '../world/CityGenerator';
import { PlayerController } from '../player/PlayerController';
import { PlayerBody } from '../player/PlayerBody';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';
import { GameState } from './GameState';

interface ZoneHint {
  z: number;
  text: string;
}

const ZONE_HINTS: ZoneHint[] = [
  { z: -8, text: 'WASD to move — hold Shift to sprint' },
  { z: 6, text: 'Space to jump, or press E to vault the obstacle' },
  { z: 20, text: 'Sprint and time your jumps across the gaps' },
  { z: 55, text: 'Hold Ctrl or C to slide under the ducts' },
  { z: 79, text: 'Run alongside the wall to wall-run — Space to jump off it' },
  { z: 108, text: 'Chain vaults, slides and wall-runs to keep your momentum' },
  { z: 176, text: 'Final stretch — sprint for the finish!' },
];

const SUN_OFFSET = new THREE.Vector3(55, 85, 25);

export class Game {
  private readonly scene = new THREE.Scene();
  private readonly renderer: THREE.WebGLRenderer;
  private readonly clock = new THREE.Clock();

  private readonly input: InputManager;
  private readonly world = new CollisionWorld();
  private readonly materials = new Materials();
  private readonly level: Level;
  private readonly playerController: PlayerController;
  private readonly playerBody = new PlayerBody();

  private readonly hud = new HUD();
  private readonly menu = new Menu();
  private readonly audio = new AudioManager();
  private readonly gameState = new GameState();

  private readonly sunLight: THREE.DirectionalLight;
  private readonly shownHints = new Set<number>();
  private readonly spawnPosition: THREE.Vector3;
  private readonly spawnYaw: number;

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;

    this.scene.background = new THREE.Color(0xdcefff);
    this.scene.fog = new THREE.Fog(0xcfe6f5, 95, 340);
    this.scene.add(this.createSky());

    const hemi = new THREE.HemisphereLight(0xaed4ff, 0x9099a6, 0.9);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff4e0, 2.4);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.left = -35;
    this.sunLight.shadow.camera.right = 35;
    this.sunLight.shadow.camera.top = 35;
    this.sunLight.shadow.camera.bottom = -35;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 160;
    this.sunLight.shadow.bias = -0.0015;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.level = new Level(this.world, this.materials);
    const levelData = this.level.build();
    this.scene.add(this.level.group);
    this.spawnPosition = levelData.spawnPosition;
    this.spawnYaw = levelData.spawnYaw;

    const city = new CityGenerator(this.materials);
    city.build(2, 95, -4, 1337);
    this.scene.add(city.group);

    this.input = new InputManager(canvas);
    this.playerController = new PlayerController(this.world, this.input, window.innerWidth / window.innerHeight);
    this.playerController.spawnAt(levelData.spawnPosition, levelData.spawnYaw);
    this.scene.add(this.playerController.camera.camera);
    this.playerController.camera.camera.add(this.playerBody.armsGroup);
    this.scene.add(this.playerBody.legsGroup);

    this.applySettings(this.gameState.settings.sensitivity, this.gameState.settings.reducedMotion);

    this.wireUi();

    window.addEventListener('resize', () => this.onResize());
  }

  start(): void {
    this.renderer.setAnimationLoop(() => this.frame());
  }

  private createSky(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(400, 32, 16);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        topColor: { value: new THREE.Color(0x3d7fd6) },
        bottomColor: { value: new THREE.Color(0xdfefff) },
        offset: { value: 20 },
        exponent: { value: 0.6 },
      },
      vertexShader: `
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 bottomColor;
        uniform float offset;
        uniform float exponent;
        varying vec3 vWorldPosition;
        void main() {
          float h = normalize(vWorldPosition + vec3(0.0, offset, 0.0)).y;
          gl_FragColor = vec4(mix(bottomColor, topColor, max(pow(max(h, 0.0), exponent), 0.0)), 1.0);
        }
      `,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(2, 0, 95);
    return mesh;
  }

  private wireUi(): void {
    this.menu.onStart = () => this.startGame();
    this.menu.onRestart = () => this.restartFromFinish();
    this.menu.onSensitivityChange = (v) => this.setSensitivity(v);
    this.menu.onReducedMotionChange = (v) => this.setReducedMotion(v);

    this.hud.onResume = () => this.input.requestPointerLock();
    this.hud.onRestart = () => this.restartFromCheckpoint();
    this.hud.onQuit = () => this.quitToMenu();
    this.hud.onSensitivityChange = (v) => this.setSensitivity(v);
    this.hud.onReducedMotionChange = (v) => this.setReducedMotion(v);

    this.input.onPointerLockChange = (locked) => {
      if (this.gameState.mode === 'playing' || this.gameState.mode === 'paused') {
        this.gameState.mode = locked ? 'playing' : 'paused';
        this.hud.setPauseVisible(!locked);
      }
    };
  }

  private applySettings(sensitivity: number, reducedMotion: boolean): void {
    this.input.sensitivity = sensitivity;
    this.playerController.camera.reducedMotion = reducedMotion;
    this.hud.setSettingsDisplay(sensitivity, reducedMotion);
    this.menu.setSettingsDisplay(sensitivity, reducedMotion);
  }

  private setSensitivity(value: number): void {
    this.gameState.settings.sensitivity = value;
    this.gameState.saveSettings();
    this.applySettings(value, this.gameState.settings.reducedMotion);
  }

  private setReducedMotion(value: boolean): void {
    this.gameState.settings.reducedMotion = value;
    this.gameState.saveSettings();
    this.applySettings(this.gameState.settings.sensitivity, value);
  }

  private resetRun(): void {
    this.level.checkpoints.reset();
    this.shownHints.clear();
    this.gameState.elapsedTime = 0;
    this.playerController.spawnAt(this.spawnPosition, this.spawnYaw);
  }

  private startGame(): void {
    this.audio.ensureContext();
    this.resetRun();
    this.menu.hideMain();
    this.hud.setPlayingVisible(true);
    this.gameState.mode = 'playing';
    this.input.requestPointerLock();
  }

  private restartFromFinish(): void {
    this.audio.ensureContext();
    this.menu.hideFinish();
    this.resetRun();
    this.hud.setPlayingVisible(true);
    this.gameState.mode = 'playing';
    this.input.requestPointerLock();
  }

  private restartFromCheckpoint(): void {
    this.playerController.respawn();
    this.hud.setPauseVisible(false);
    this.input.requestPointerLock();
  }

  private quitToMenu(): void {
    this.resetRun();
    this.gameState.mode = 'menu';
    this.hud.setPlayingVisible(false);
    this.hud.setPauseVisible(false);
    this.menu.showMain();
  }

  private onFinish(): void {
    this.gameState.mode = 'finished';
    this.gameState.finalTime = this.gameState.elapsedTime;
    const isNewBest = GameState.saveBestTimeIfBetter(this.gameState.finalTime);
    this.audio.playFinish();
    this.input.exitPointerLock();
    this.hud.setPlayingVisible(false);
    this.menu.showFinish(this.gameState.finalTime, isNewBest);
  }

  private onResize(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h);
    this.playerController.camera.setAspect(w / h);
  }

  private updateHints(z: number): void {
    for (let i = 0; i < ZONE_HINTS.length; i++) {
      if (this.shownHints.has(i)) continue;
      if (z >= ZONE_HINTS[i].z) {
        this.shownHints.add(i);
        this.hud.showHint(ZONE_HINTS[i].text);
      }
    }
  }

  private updateSun(playerPos: THREE.Vector3): void {
    this.sunLight.position.copy(playerPos).add(SUN_OFFSET);
    this.sunLight.target.position.copy(playerPos);
    this.sunLight.target.updateMatrixWorld();
  }

  private frame(): void {
    const dt = Math.min(this.clock.getDelta(), 0.1);

    if (this.gameState.mode === 'playing') {
      const events = this.playerController.update(dt);
      const parkour = this.playerController.parkour;
      const physics = this.playerController.physics;
      const camera = this.playerController.camera;

      this.audio.updateMovementAudio(dt, physics.grounded, parkour.horizontalSpeed(), parkour.state);
      if (events.jumped) this.audio.playJump();
      if (events.landed) this.audio.playLand();
      if (events.slideStarted) this.audio.playSlideStart();
      if (events.vaultStarted || events.mantleStarted) this.audio.playVault();
      if (events.fellOut) this.hud.showHint('Respawned at checkpoint', 2);

      this.playerBody.update(dt, {
        grounded: physics.grounded,
        horizontalSpeed: parkour.horizontalSpeed(),
        state: parkour.state,
        scriptedType: parkour.scriptedType,
        scriptedProgress: parkour.scriptedProgress,
        cameraYaw: camera.yaw,
        cameraPitch: camera.pitch,
        bodyPosition: physics.position,
        bodyHeight: physics.height,
      });

      this.gameState.elapsedTime += dt;
      this.hud.updateTimer(this.gameState.elapsedTime);

      const aabb = physics.getAabb();
      const cpEvents = this.level.checkpoints.update(aabb);
      if (cpEvents.reached) {
        const respawn = this.level.checkpoints.getRespawn();
        if (respawn) this.playerController.setCheckpoint(respawn.position, respawn.yaw);
        this.hud.showCheckpointToast();
        this.audio.playCheckpoint();
      }
      if (cpEvents.finished) {
        this.onFinish();
      }

      this.updateSun(physics.position);
      this.updateHints(physics.position.z);
    }

    this.hud.tick();
    this.renderer.render(this.scene, this.playerController.camera.camera);
  }
}
