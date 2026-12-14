import * as THREE from 'three';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { PlayerController } from '../player/PlayerController';
import { CityGenerator } from '../world/CityGenerator';
import { Checkpoints } from '../world/Checkpoints';
import { Level } from '../world/Level';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { GameState, RunStats } from './GameState';
import { Input } from './Input';

const FIXED_STEP = 1 / 120;

export class Game {
  readonly stateHistory: GameState[] = [];
  state = GameState.Menu;
  readonly stats: RunStats = { time: 0, falls: 0, vaults: 0, wallRuns: 0, topSpeed: 0 };
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly firstPerson = new FirstPersonCamera();
  private readonly level: Level;
  private readonly city: CityGenerator;
  private readonly player: PlayerController;
  private readonly checkpoints = new Checkpoints();
  private readonly input: Input;
  private readonly audio = new AudioManager();
  private readonly hud = new HUD();
  private readonly menu: Menu;
  private readonly sun: THREE.DirectionalLight;
  private accumulator = 0;
  private elapsed = 0;
  private previousTime = performance.now();
  private muted = false;

  constructor(container: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.03;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.id = 'game-canvas';
    this.renderer.domElement.setAttribute('aria-label', 'ROOFTOP FLOW 3D game view');
    container.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(0x87c9eb);
    this.scene.fog = new THREE.Fog(0xa8d3df, 105, 610);
    this.buildSky();
    const hemisphere = new THREE.HemisphereLight(0xe9f8ff, 0x647781, 1.75);
    this.scene.add(hemisphere);
    this.sun = new THREE.DirectionalLight(0xfff6e7, 3.15);
    this.sun.position.set(35, 58, 24);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.left = -43;
    this.sun.shadow.camera.right = 43;
    this.sun.shadow.camera.top = 43;
    this.sun.shadow.camera.bottom = -43;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 165;
    this.sun.shadow.bias = -0.00012;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun, this.sun.target);

    this.city = new CityGenerator(this.scene);
    this.level = new Level(this.scene);
    this.player = new PlayerController(this.level.collision);
    this.scene.add(this.firstPerson.camera);
    this.input = new Input(this.renderer.domElement);
    this.menu = new Menu({
      start: () => void this.startRun(),
      resume: () => void this.resume(),
      restart: () => void this.startRun(),
      checkpoint: () => void this.resumeFromCheckpoint(),
      menu: () => this.showMenu(),
      sensitivity: (value) => { this.firstPerson.sensitivity = value; },
      motion: (reduced) => { this.firstPerson.reducedMotion = reduced; },
    });
    this.firstPerson.sensitivity = this.menu.sensitivity;
    this.firstPerson.reducedMotion = this.menu.reducedMotion;
    this.firstPerson.resize(window.innerWidth, window.innerHeight);
    this.player.reset(this.checkpoints.spawn);
    this.level.activateCheckpoint(0);

    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && this.state === GameState.Playing) this.pause();
    });
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', (event) => {
      if (event.code === 'Escape' && this.state === GameState.Playing) this.pause();
    });
    this.renderer.domElement.addEventListener('click', () => {
      if (this.state === GameState.Playing && document.pointerLockElement !== this.renderer.domElement) this.lockPointer();
    });
    document.getElementById('mute-button')?.addEventListener('click', () => this.toggleMute());
    this.menu.showMenu();
    this.hud.show(false);
    this.setState(GameState.Menu);
    this.frame();
  }

  async startRun(): Promise<void> {
    await this.audio.unlock();
    this.checkpoints.reset();
    this.stats.time = 0;
    this.stats.falls = 0;
    this.stats.vaults = 0;
    this.stats.wallRuns = 0;
    this.stats.topSpeed = 0;
    this.player.reset(this.checkpoints.spawn, 0);
    this.firstPerson.resetView(0);
    this.firstPerson.setPlaying(true);
    this.level.activateCheckpoint(0);
    this.accumulator = 0;
    this.menu.showPlaying();
    this.hud.show(true);
    this.input.setEnabled(true);
    this.setState(GameState.Playing);
    this.lockPointer();
  }

  async resume(): Promise<void> {
    if (this.state !== GameState.Paused) return;
    await this.audio.unlock();
    this.menu.showPlaying();
    this.input.setEnabled(true);
    this.setState(GameState.Playing);
    this.lockPointer();
  }

  async resumeFromCheckpoint(): Promise<void> {
    this.respawn(false);
    await this.resume();
  }

  pause(): void {
    if (this.state !== GameState.Playing) return;
    this.setState(GameState.Paused);
    this.input.setEnabled(false);
    this.menu.showPause();
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
  }

  showMenu(): void {
    this.setState(GameState.Menu);
    this.input.setEnabled(false);
    this.hud.show(false);
    this.firstPerson.setPlaying(false);
    this.menu.showMenu();
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
  }

  respawn(countFall = true): void {
    if (countFall) this.stats.falls++;
    this.player.reset(this.checkpoints.spawn, 0);
    this.firstPerson.resetView(0);
    this.accumulator = 0;
    this.hud.notifyRespawn();
    this.audio.respawn();
  }

  complete(): void {
    if (this.state !== GameState.Playing) return;
    this.setState(GameState.Complete);
    this.input.setEnabled(false);
    this.hud.show(false);
    this.firstPerson.setPlaying(false);
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
    const previousBest = Number(localStorage.getItem('rf-best-time') ?? 0);
    const record = previousBest === 0 || this.stats.time < previousBest;
    const best = record ? this.stats.time : previousBest;
    if (record) localStorage.setItem('rf-best-time', String(this.stats.time));
    this.audio.finish();
    this.menu.showComplete(this.stats, best, record);
  }

  private frame = (): void => {
    requestAnimationFrame(this.frame);
    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0, (now - this.previousTime) / 1000));
    this.previousTime = now;
    this.elapsed += dt;

    if (this.state === GameState.Playing) {
      const mouse = this.input.consumeMouse();
      this.firstPerson.handleMouse(mouse.x, mouse.y);
      this.player.yaw = this.firstPerson.yaw;
      this.accumulator += dt;
      let steps = 0;
      while (this.accumulator >= FIXED_STEP && steps < 8 && this.state === GameState.Playing) {
        this.fixedUpdate(FIXED_STEP);
        this.accumulator -= FIXED_STEP;
        steps++;
      }
      if (steps === 8) this.accumulator = 0;
      this.firstPerson.update(this.player, dt);
      this.updateHUD();
      this.stats.topSpeed = Math.max(this.stats.topSpeed, this.player.speed);
      this.updateShadow();
    } else if (this.state === GameState.Menu) {
      this.firstPerson.updateMenu(this.elapsed);
      this.updateShadow(new THREE.Vector3(0, 0, -5));
    }

    this.city.update(this.elapsed);
    this.level.update(this.elapsed);
    this.audio.update(this.player.speed, this.player.sliding, this.state === GameState.Playing);
    this.renderer.render(this.scene, this.firstPerson.camera);
  };

  private fixedUpdate(dt: number): void {
    if (this.input.wasPressed('KeyR')) this.respawn(false);
    if (this.input.wasPressed('KeyM')) this.toggleMute();
    this.player.fixedUpdate(dt, this.input);
    this.stats.time += dt;
    for (const event of this.player.drainEvents()) {
      this.audio.play(event);
      if (event === 'vault') this.stats.vaults++;
      if (event === 'wallrun') this.stats.wallRuns++;
      if (event.startsWith('land:')) this.firstPerson.land(Number(event.split(':')[1]));
    }
    const checkpoint = this.checkpoints.update(this.player.position);
    if (checkpoint) {
      const index = this.checkpoints.current;
      this.level.activateCheckpoint(index);
      this.hud.notifyCheckpoint(checkpoint.name, index);
      this.audio.checkpoint();
    }
    if (this.player.position.y < -20) this.respawn(true);
    if (this.player.position.z <= this.level.finishZ && this.player.position.y > 0) this.complete();
    this.input.endStep();
  }

  private updateHUD(): void {
    const z = this.player.position.z;
    let section = '01 / FIND YOUR FLOW';
    let hint = '<kbd>WASD</kbd> MOVE <span>·</span> <kbd>SHIFT</kbd> SPRINT <span>·</span> <kbd>SPACE</kbd> JUMP';
    if (z < -6 && z > -27) hint = '<kbd>E</kbd> VAULT THE RED UNIT <span>·</span> KEEP YOUR MOMENTUM';
    if (z <= -27 && z > -97) {
      section = '02 / ROOFTOP RHYTHM';
      hint = '<kbd>SHIFT</kbd> + <kbd>SPACE</kbd> SPRINT-JUMP THE GAPS';
    }
    if (z <= -97 && z > -171) {
      section = z < -130 ? '03 / UNDER & OVER' : '02 / ROOFTOP RHYTHM';
      hint = z < -130 ? '<kbd>CTRL</kbd> / <kbd>C</kbd> SLIDE UNDER THE RED DUCTS' : '<kbd>R</kbd> RESTART FROM CHECKPOINT';
    }
    if (z <= -171 && z > -224) {
      section = '04 / RED LINE';
      hint = z < -184 ? 'STEER <kbd>D</kbd> TO THE RED WALL <span>·</span> JUMP <span>·</span> <kbd>SPACE</kbd> TO KICK OFF' : 'THE NEXT GAP NEEDS A WALL RUN';
    }
    if (z <= -224 && z > -319) {
      section = '05 / LINK THE LINE';
      hint = z < -257 ? '<kbd>E</kbd> VAULT <span>·</span> <kbd>CTRL</kbd> SLIDE <span>·</span> WALL RUN LEFT' : '<kbd>E</kbd> VAULT THE RED BARRIER';
    }
    if (z <= -319) {
      section = '06 / FINAL SPRINT';
      hint = z < -360 ? 'FINAL ROOFS <span>·</span> HOLD YOUR LINE' : '<kbd>SHIFT</kbd> KEEP YOUR SPEED FOR THE FINAL GAPS';
    }
    if (this.player.parkour.wallRunning) hint = '<kbd>SPACE</kbd> WALL JUMP <span>·</span> AIM FOR THE WHITE ROOF';
    this.hud.update(this.player, {
      time: this.stats.time,
      checkpoint: this.checkpoints.current,
      checkpoints: this.checkpoints.points.length - 1,
      progress: (10 - z) / (10 - this.level.finishZ),
      section,
      hint,
    }, this.firstPerson.reducedMotion);
  }

  private toggleMute(): void {
    this.muted = this.audio.toggleMute();
    const button = document.getElementById('mute-button');
    if (button) {
      button.textContent = this.muted ? 'SOUND OFF' : 'SOUND ON';
      button.classList.toggle('muted', this.muted);
    }
  }

  private lockPointer(): void {
    try {
      const request = this.renderer.domElement.requestPointerLock();
      if (request) void request.catch(() => this.pause());
    } catch {
      this.pause();
    }
  }

  private readonly onPointerLockChange = (): void => {
    if (this.state === GameState.Playing && document.pointerLockElement !== this.renderer.domElement) this.pause();
  };

  private readonly onResize = (): void => {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.firstPerson.resize(window.innerWidth, window.innerHeight);
  };

  private updateShadow(target = this.player.position): void {
    this.sun.position.set(target.x + 35, target.y + 58, target.z + 24);
    this.sun.target.position.set(target.x, target.y, target.z - 14);
    this.sun.target.updateMatrixWorld();
  }

  private setState(state: GameState): void {
    this.state = state;
    this.stateHistory.push(state);
  }

  private buildSky(): void {
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(850, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          topColor: { value: new THREE.Color(0x3f9dd3) },
          horizonColor: { value: new THREE.Color(0xd5edf1) },
        },
        vertexShader: 'varying vec3 vPosition; void main(){ vPosition = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vPosition; void main(){ float h = normalize(vPosition).y; float t = smoothstep(-0.08, 0.72, h); gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0); }',
      }),
    );
    sky.position.set(0, 0, -210);
    this.scene.add(sky);
  }
}
