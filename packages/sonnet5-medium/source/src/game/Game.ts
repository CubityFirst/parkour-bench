import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { Checkpoints } from '../world/Checkpoints';
import { CityGenerator } from '../world/CityGenerator';
import { PlayerController } from '../player/PlayerController';
import { PlayerPhysics, PHYSICS_STEP } from '../player/PlayerPhysics';
import { FirstPersonCamera } from '../player/FirstPersonCamera';
import { describeState } from '../player/ParkourSystem';
import { GameState } from './GameState';
import { HUD } from '../ui/HUD';
import { Menu } from '../ui/Menu';
import { AudioManager } from '../audio/AudioManager';

const MAX_FRAME_DT = 0.25;

export class Game {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private perspCamera: THREE.PerspectiveCamera;
  private clock = new THREE.Clock();
  private accumulator = 0;

  private collisionWorld = new CollisionWorld();
  private checkpoints = new Checkpoints();
  private level: Level;
  private physics: PlayerPhysics;
  private fpCamera: FirstPersonCamera;
  private controller: PlayerController;
  private state = new GameState();
  private hud = new HUD();
  private menu: Menu;
  private audio = new AudioManager();

  private armGroup = new THREE.Group();
  private hintTimer = 0;
  private footstepTimer = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.perspCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.05, 500);

    this.setupSky();
    this.setupLights();

    this.level = new Level(this.collisionWorld, this.checkpoints);
    this.scene.add(this.level.group);

    const city = new CityGenerator();
    this.scene.add(city.group);

    this.physics = new PlayerPhysics(this.collisionWorld);
    this.physics.reset(this.level.spawnPosition);

    this.fpCamera = new FirstPersonCamera(this.perspCamera, this.physics.eyeHeight);
    this.fpCamera.yaw = this.level.spawnYaw;

    this.controller = new PlayerController(canvas, (locked) => this.onLockChange(locked));

    this.setupArms();

    this.menu = new Menu({
      onStart: () => this.startGame(),
      onResume: () => this.resume(),
      onRestartCheckpoint: () => this.restartAtCheckpoint(),
      onQuitToMenu: () => this.quitToMenu(),
      onRestartRun: () => this.restartRun(),
      onSensitivityChange: (v) => (this.controller.sensitivity = v),
      onReduceMotionChange: (v) => (this.fpCamera.reduceMotion = v),
    });
    this.menu.showMenu();

    window.addEventListener('resize', () => this.onResize());
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.state.phase === 'playing') {
        this.pause();
      }
    });

    this.renderer.setAnimationLoop(() => this.loop());
  }

  private setupSky() {
    this.scene.background = new THREE.Color(0x8fc6ef);
    this.scene.fog = new THREE.Fog(0xaed7f2, 70, 320);
  }

  private setupLights() {
    const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x8a8f94, 1.1);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff6e0, 2.4);
    sun.position.set(60, 90, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 300;
    sun.shadow.camera.left = -90;
    sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 90;
    sun.shadow.camera.bottom = -90;
    sun.shadow.bias = -0.0015;
    this.scene.add(sun);
    this.scene.add(sun.target);

    const fill = new THREE.DirectionalLight(0xcfe3ff, 0.4);
    fill.position.set(-40, 30, -60);
    this.scene.add(fill);
  }

  private setupArms() {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe8b894, roughness: 0.8 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9 });
    const geo = new THREE.CapsuleGeometry(0.06, 0.26, 4, 8);

    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      const upper = new THREE.Mesh(geo, sleeveMat);
      upper.position.set(0, -0.08, 0);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
      hand.position.set(0, -0.26, 0);
      arm.add(upper, hand);
      arm.position.set(side * 0.22, -0.32, -0.42);
      arm.rotation.x = 0.35;
      this.armGroup.add(arm);
    }
    this.armGroup.renderOrder = 10;
    this.perspCamera.add(this.armGroup);
    this.scene.add(this.perspCamera);
  }

  // --- Flow control -------------------------------------------------

  private onLockChange(locked: boolean) {
    if (!locked && this.state.phase === 'playing') {
      this.pause();
    }
  }

  private startGame() {
    this.menu.hideAllScreens();
    this.hud.show();
    this.respawnAtCheckpoint(true);
    this.state.phase = 'playing';
    this.state.startRun();
    this.controller.requestLock();
  }

  private pause() {
    if (this.state.phase !== 'playing') return;
    this.state.phase = 'paused';
    this.state.stopRun();
    this.menu.showPause();
    this.controller.exitLock();
  }

  private resume() {
    this.menu.hideAllScreens();
    this.state.phase = 'playing';
    this.state.running = true;
    this.controller.requestLock();
  }

  private restartAtCheckpoint() {
    this.menu.hideAllScreens();
    this.respawnAtCheckpoint(false);
    this.state.phase = 'playing';
    this.state.running = true;
    this.controller.requestLock();
  }

  private restartRun() {
    this.menu.hideAllScreens();
    this.checkpoints.reset();
    this.checkpoints.markers[0].reached = true;
    this.checkpoints.activeIndex = 1;
    this.respawnAtCheckpoint(true);
    this.hud.show();
    this.state.phase = 'playing';
    this.state.startRun();
    this.controller.requestLock();
  }

  private quitToMenu() {
    this.menu.showMenu();
    this.hud.hide();
    this.state.phase = 'menu';
    this.state.stopRun();
    this.controller.exitLock();
  }

  private respawnAtCheckpoint(resetTimer: boolean) {
    const respawn = this.checkpoints.getRespawn();
    this.physics.reset(respawn.position);
    this.fpCamera.yaw = respawn.yaw;
    this.fpCamera.pitch = 0;
    if (resetTimer) this.state.elapsed = 0;
  }

  private finishLevel() {
    this.state.phase = 'finished';
    this.state.stopRun();
    this.controller.exitLock();
    this.audio.levelComplete();
    const best = this.state.saveBestTime(this.state.elapsed);
    this.hud.hide();
    this.menu.showFinish(
      GameState.formatTime(this.state.elapsed),
      `Best: ${GameState.formatTime(best)}`
    );
  }

  private onResize() {
    this.perspCamera.aspect = window.innerWidth / window.innerHeight;
    this.perspCamera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  // --- Main loop ------------------------------------------------------

  private loop() {
    const rawDt = Math.min(this.clock.getDelta(), MAX_FRAME_DT);

    if (this.state.phase === 'playing') {
      this.state.tick(rawDt);
      this.hud.updateTimer(this.state);

      this.accumulator += rawDt;
      const { dx, dy } = this.controller.consumeMouseDelta();
      this.fpCamera.setLook(dx, dy, this.controller.sensitivity);

      let steps = 0;
      while (this.accumulator >= PHYSICS_STEP && steps < 6) {
        this.runPhysicsStep(PHYSICS_STEP);
        this.accumulator -= PHYSICS_STEP;
        steps++;
      }

      const feet = this.physics.position;
      this.fpCamera.update(rawDt, this.physics, this.controller.input, feet);
      this.updateArms(rawDt);
      this.updateHint();
      this.audio.setWind(this.physics.horizontalSpeed > 7 ? Math.min(0.14, (this.physics.horizontalSpeed - 7) / 6) : 0);
    }

    this.renderer.render(this.scene, this.perspCamera);
  }

  private runPhysicsStep(dt: number) {
    const input = this.controller.input;
    const events = this.physics.step(input, dt, this.fpCamera.yaw);

    // Clear single-frame edge triggers after they've been consumed.
    input.jumpPressed = false;
    input.vaultPressed = false;
    input.restartPressed = false;

    this.fpCamera.notifyEvents(events);

    if (events.jumped) this.audio.jump();
    if (events.landed) this.audio.land();
    if (events.slideStarted) this.audio.slide();
    if (events.vaulted) this.audio.vault();

    if (events.fellOut) {
      this.respawnAtCheckpoint(false);
      return;
    }

    const reached = this.checkpoints.update(this.physics.position);
    if (reached) {
      this.hud.flashCheckpoint();
      this.audio.checkpoint();
    }

    if (this.collisionWorld.overlapsTag(
      new THREE.Vector3(this.physics.position.x, this.physics.position.y + this.physics.halfHeight, this.physics.position.z),
      new THREE.Vector3(0.35, this.physics.halfHeight, 0.35),
      'finish'
    )) {
      this.finishLevel();
    }

    if (this.physics.grounded && this.physics.horizontalSpeed > 1 && !this.physics.sliding) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.audio.footstep();
        this.footstepTimer = input.sprint ? 0.26 : 0.38;
      }
    }
  }

  private updateHint() {
    const checkpointIdx = this.checkpoints.activeIndex;
    let hint = '';
    if (checkpointIdx <= 1) hint = 'WASD to move · SHIFT to sprint · SPACE to jump · CTRL to slide';
    else if (checkpointIdx === 2) hint = 'Slide under the red ducts to keep your momentum';
    else if (checkpointIdx === 3) hint = 'Run at the wall and hold toward it to wall run across the gap';
    else hint = 'Combine sprinting, vaulting, wall running and sliding to reach the finish';
    this.hud.setHint(hint);
  }

  private updateArms(dt: number) {
    const speed = this.physics.horizontalSpeed;
    const moving = speed > 0.3 && this.physics.grounded;
    this.hintTimer += dt * (moving ? (this.controller.input.sprint ? 10 : 6) : 2);
    const swing = moving ? Math.sin(this.hintTimer) * 0.08 : Math.sin(this.hintTimer) * 0.02;
    this.armGroup.children.forEach((arm, i) => {
      const sign = i === 0 ? -1 : 1;
      arm.rotation.x = 0.35 + swing * sign * -1;
      arm.position.y = -0.32 + (this.physics.vaulting ? 0.1 : 0) + (this.physics.sliding ? -0.08 : 0);
    });
    this.armGroup.visible = true;
  }
}
