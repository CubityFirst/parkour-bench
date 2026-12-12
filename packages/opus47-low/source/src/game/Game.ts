import * as THREE from 'three';
import { buildLevel, LevelData } from '../world/Level';
import { PlayerController, Input } from '../player/PlayerController';
import { HUD } from '../ui/HUD';
import { AudioManager } from '../audio/AudioManager';

const BEST_KEY = 'rooftop-flow-best';

export class Game {
  renderer!: THREE.WebGLRenderer;
  scene!: THREE.Scene;
  camera!: THREE.PerspectiveCamera;
  level!: LevelData;
  player!: PlayerController;
  hud: HUD;
  audio = new AudioManager();

  state: 'menu' | 'playing' | 'paused' | 'finished' = 'menu';
  input: Input = { forward: 0, right: 0, jumpHeld: false, jumpPressed: false, sprint: false, slideHeld: false, vaultPressed: false };
  keys = new Set<string>();

  runTime = 0;
  bestTime: number | null = null;
  currentCheckpoint = 0;
  hintShownUntil = 0;

  lastFrame = performance.now();
  accumulator = 0;
  fixedDt = 1 / 120;

  // Simple player body visuals
  armGroup!: THREE.Group;
  leftArm!: THREE.Mesh;
  rightArm!: THREE.Mesh;

  constructor(private container: HTMLElement) {
    this.hud = new HUD(container);
    const stored = localStorage.getItem(BEST_KEY);
    if (stored) this.bestTime = parseFloat(stored);
    this.hud.setBest(this.bestTime);
    this.hud.onStart = () => this.beginRun();
    this.hud.onRestart = () => this.beginRun();
    this.hud.onResume = () => this.resume();

    this.initThree();
    this.initWorld();
    this.initInput();
    window.addEventListener('resize', () => this.onResize());
  }

  private initThree() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xd8ecf7);
    this.scene.fog = new THREE.Fog(0xd8ecf7, 120, 320);

    this.camera = new THREE.PerspectiveCamera(78, window.innerWidth / window.innerHeight, 0.1, 500);

    // Lighting
    const hemi = new THREE.HemisphereLight(0xeaf4ff, 0x7d868c, 0.9);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff2d6, 1.4);
    sun.position.set(60, 120, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -90;
    sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 150;
    sun.shadow.camera.bottom = -40;
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 260;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    // First-person arms (stylized)
    this.armGroup = new THREE.Group();
    const armMat = new THREE.MeshStandardMaterial({ color: 0xf6f6f6, roughness: 0.6 });
    const armGeo = new THREE.BoxGeometry(0.12, 0.12, 0.5);
    this.leftArm = new THREE.Mesh(armGeo, armMat);
    this.rightArm = new THREE.Mesh(armGeo, armMat);
    this.leftArm.position.set(-0.22, -0.18, -0.35);
    this.rightArm.position.set( 0.22, -0.18, -0.35);
    this.armGroup.add(this.leftArm);
    this.armGroup.add(this.rightArm);
    this.camera.add(this.armGroup);
    this.scene.add(this.camera);
  }

  private initWorld() {
    this.level = buildLevel();
    this.scene.add(this.level.group);
    this.player = new PlayerController(this.level.collision, this.audio);
    this.player.respawn(this.level.spawn);
  }

  private initInput() {
    const down = (e: KeyboardEvent) => {
      if (e.repeat) return;
      this.keys.add(e.code);
      if (e.code === 'Space') this.input.jumpPressed = true;
      if (e.code === 'KeyE') this.input.vaultPressed = true;
      if (e.code === 'KeyR' && this.state === 'playing') this.respawnToCheckpoint();
      if (e.code === 'Escape') this.togglePause();
    };
    const up = (e: KeyboardEvent) => this.keys.delete(e.code);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);

    // Pointer lock
    this.renderer.domElement.addEventListener('click', () => {
      if (this.state === 'playing') this.renderer.domElement.requestPointerLock();
    });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.state === 'playing') {
        this.pause();
      }
    });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== this.renderer.domElement) return;
      const s = this.hud.settings.sensitivity;
      this.player.addYawPitch(e.movementX * s, e.movementY * s);
    });
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  start() {
    this.lastFrame = performance.now();
    requestAnimationFrame(this.frame);
  }

  frame = (now: number) => {
    const dt = Math.min(0.08, (now - this.lastFrame) / 1000);
    this.lastFrame = now;

    if (this.state === 'playing') {
      this.sampleInput();
      this.accumulator += dt;
      while (this.accumulator >= this.fixedDt) {
        this.player.update(this.fixedDt, this.input, this.hud.settings.reducedMotion);
        this.accumulator -= this.fixedDt;
        this.consumePressedEdges();
      }
      this.runTime += dt;
      this.hud.setTimer(this.runTime);
      this.updateHints();
      this.checkCheckpointsAndFinish();
      this.updateCamera(dt);
      const speed = Math.hypot(this.player.vel.x, this.player.vel.z);
      this.hud.setSpeed(speed);
      if (this.player.pos.y < this.level.killY) this.respawnToCheckpoint();
    } else {
      this.updateCamera(dt);
    }

    this.renderer.render(this.scene, this.camera);
    requestAnimationFrame(this.frame);
  };

  private sampleInput() {
    const k = this.keys;
    let f = 0, r = 0;
    if (k.has('KeyW') || k.has('ArrowUp')) f += 1;
    if (k.has('KeyS') || k.has('ArrowDown')) f -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) r += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) r -= 1;
    this.input.forward = f;
    this.input.right = r;
    this.input.sprint = k.has('ShiftLeft') || k.has('ShiftRight');
    this.input.jumpHeld = k.has('Space');
    this.input.slideHeld = k.has('ControlLeft') || k.has('ControlRight') || k.has('KeyC');
  }

  private consumePressedEdges() {
    this.input.jumpPressed = false;
    this.input.vaultPressed = false;
  }

  private updateHints() {
    const t = performance.now();
    if (t > this.hintShownUntil) {
      // Suggest hints based on checkpoint index
      const i = this.currentCheckpoint;
      if (i === 0) this.hud.setHint('Sprint (Shift) + Jump (Space). Vault obstacles with E.');
      else if (i === 1) this.hud.setHint('Chain jumps between rooftops — keep momentum.');
      else if (i === 2) this.hud.setHint('Slide (Ctrl / C) while sprinting to pass low obstacles.');
      else if (i === 3) this.hud.setHint('Jump toward the wall and sprint along it to cross the gap.');
      else if (i === 4) this.hud.setHint('Combine vault, jump and slide — stay fast.');
      else this.hud.setHint('Final sprint — reach the red finish line!');
    }
  }

  private checkCheckpointsAndFinish() {
    for (const cp of this.level.checkpoints) {
      if (cp.index <= this.currentCheckpoint) continue;
      if (cp.pos.distanceTo(this.player.pos) < cp.radius + 1) {
        this.currentCheckpoint = cp.index;
        this.hud.toast('CHECKPOINT');
        this.audio.checkpoint();
        this.hintShownUntil = performance.now() + 1200;
      }
    }
    if (this.player.pos.distanceTo(this.level.finish) < this.level.finishRadius) {
      this.finishRun();
    }
  }

  private respawnToCheckpoint() {
    const cp = this.level.checkpoints.find(c => c.index === this.currentCheckpoint) ?? this.level.checkpoints[0];
    this.player.respawn(cp.pos);
    this.player.yaw = Math.PI;
    this.player.pitch = 0;
  }

  private beginRun() {
    this.state = 'playing';
    this.hud.setScreen('game');
    this.runTime = 0;
    this.currentCheckpoint = 0;
    this.player.respawn(this.level.spawn);
    this.player.yaw = Math.PI; this.player.pitch = 0;
    this.audio.init();
    this.renderer.domElement.requestPointerLock().catch(() => {});
  }

  private finishRun() {
    this.state = 'finished';
    if (this.bestTime === null || this.runTime < this.bestTime) {
      this.bestTime = this.runTime;
      localStorage.setItem(BEST_KEY, String(this.bestTime));
      this.hud.setBest(this.bestTime);
    }
    document.exitPointerLock?.();
    this.audio.finish();
    this.hud.showFinish(this.runTime);
  }

  private pause() {
    if (this.state !== 'playing') return;
    this.state = 'paused';
    document.exitPointerLock?.();
    this.hud.setScreen('pause');
  }
  private resume() {
    if (this.state !== 'paused') return;
    this.state = 'playing';
    this.hud.setScreen('game');
    this.renderer.domElement.requestPointerLock().catch(() => {});
  }
  private togglePause() {
    if (this.state === 'playing') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  private updateCamera(dt: number) {
    const p = this.player;
    const eyeY = p.pos.y + p.halfHeight - 0.15 + p.fx.bobOffset + p.fx.landingKick;
    this.camera.position.set(p.pos.x, eyeY, p.pos.z);

    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(p.pitch, p.yaw, p.fx.roll + p.fx.wallTilt, 'YXZ'));
    this.camera.quaternion.copy(q);

    const targetFov = 78 + p.fx.fovBoost;
    this.camera.fov = lerp(this.camera.fov, targetFov, 1 - Math.exp(-6 * dt));
    this.camera.updateProjectionMatrix();

    // Arm sway
    const speed = Math.hypot(p.vel.x, p.vel.z);
    const sway = Math.sin(performance.now() * 0.01) * 0.02 * Math.min(1, speed / p.sprintSpeed);
    this.leftArm.position.y = -0.18 + sway;
    this.rightArm.position.y = -0.18 - sway;
  }
}

function lerp(a: number, b: number, t: number) { return a + (b - a) * t; }
