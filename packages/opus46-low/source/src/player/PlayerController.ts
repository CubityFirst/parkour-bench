import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { Level } from '../world/Level';
import { GameState } from '../game/GameState';
import { AudioManager } from '../audio/AudioManager';

type MoveState = 'ground' | 'air' | 'sliding' | 'wallrun' | 'vaulting' | 'mantling';

export class PlayerController {
  camera: THREE.PerspectiveCamera;
  collision: CollisionWorld;
  level: Level;
  state: GameState;
  audio: AudioManager;

  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  yaw = 0;
  pitch = 0;
  moveState: MoveState = 'air';

  private standHeight = 1.7;
  private slideHeight = 0.7;
  private currentHeight = 1.7;
  private radius = 0.35;

  private keys: Record<string, boolean> = {};
  private baseFov = 75;
  private currentFov = 75;

  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private wallRunTimer = 0;
  private wallRunSide = 0;
  private wallRunNormal = new THREE.Vector3();

  private vaultTarget: THREE.Vector3 | null = null;
  private vaultStart: THREE.Vector3 | null = null;
  private vaultProgress = 0;

  private mantleTarget = 0;
  private mantleProgress = 0;

  private headBob = 0;
  private landImpact = 0;
  private prevGrounded = false;
  private footstepTimer = 0;

  private checkpointReached: Set<number> = new Set();
  private hintTimer = 0;

  constructor(camera: THREE.PerspectiveCamera, collision: CollisionWorld, level: Level, state: GameState, audio: AudioManager) {
    this.camera = camera;
    this.collision = collision;
    this.level = level;
    this.state = state;
    this.audio = audio;

    document.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyR' && this.state.phase === 'playing') this.respawn();
    });
    document.addEventListener('keyup', (e) => { this.keys[e.code] = false; });
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement && this.state.phase === 'playing') {
        this.yaw -= e.movementX * this.state.sensitivity;
        this.pitch -= e.movementY * this.state.sensitivity;
        this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
      }
    });

    this.reset();
  }

  reset() {
    this.position.copy(this.level.spawnPos);
    this.velocity.set(0, 0, 0);
    this.yaw = 0;
    this.pitch = 0;
    this.moveState = 'air';
    this.currentHeight = this.standHeight;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.wallRunTimer = 0;
    this.checkpointReached.clear();
  }

  respawn() {
    const cp = this.level.getCheckpointPos(this.state.currentCheckpoint);
    this.position.copy(cp);
    this.velocity.set(0, 0, 0);
    this.moveState = 'air';
    this.currentHeight = this.standHeight;
  }

  private get forward(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
  }

  private get right(): THREE.Vector3 {
    return new THREE.Vector3(-Math.cos(this.yaw), 0, Math.sin(this.yaw)).normalize();
  }

  private get sprinting(): boolean {
    return this.keys['ShiftLeft'] || this.keys['ShiftRight'];
  }

  update(dt: number) {
    const substeps = 3;
    const subDt = dt / substeps;
    for (let i = 0; i < substeps; i++) {
      this.stepPhysics(subDt);
    }
    this.updateCamera(dt);
    this.checkTriggers();
  }

  private stepPhysics(dt: number) {
    if (this.moveState === 'vaulting') return this.updateVault(dt);
    if (this.moveState === 'mantling') return this.updateMantle(dt);

    const wantsSlide = this.keys['ControlLeft'] || this.keys['ControlRight'] || this.keys['KeyC'];
    const wantsJump = this.keys['Space'];

    if (wantsJump) this.jumpBuffer = 0.15;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    // Gravity
    if (this.moveState !== 'wallrun') {
      this.velocity.y -= 25 * dt;
    } else {
      this.velocity.y -= 5 * dt;
    }

    // Movement input
    const inputDir = new THREE.Vector3();
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inputDir.add(this.forward);
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inputDir.sub(this.forward);
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputDir.sub(this.right);
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inputDir.add(this.right);

    if (inputDir.length() > 0) inputDir.normalize();

    const isGrounded = this.moveState === 'ground' || this.moveState === 'sliding';
    const maxSpeed = this.sprinting ? 12 : 7;
    const accel = isGrounded ? 60 : 15;

    if (this.moveState !== 'wallrun') {
      const hVel = new THREE.Vector3(this.velocity.x, 0, this.velocity.z);
      const targetVel = inputDir.clone().multiplyScalar(maxSpeed);

      if (isGrounded) {
        hVel.lerp(targetVel, Math.min(1, accel * dt / maxSpeed));
      } else {
        const airInput = inputDir.clone().multiplyScalar(accel * dt * 0.5);
        hVel.add(airInput);
        if (hVel.length() > Math.max(maxSpeed, hVel.length())) {
          hVel.setLength(Math.max(maxSpeed, hVel.length()));
        }
      }

      this.velocity.x = hVel.x;
      this.velocity.z = hVel.z;
    }

    // Friction
    if (isGrounded && inputDir.length() === 0) {
      const friction = this.moveState === 'sliding' ? 3 : 15;
      const hSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
      if (hSpeed > 0) {
        const drop = Math.min(hSpeed, friction * dt);
        const scale = Math.max(0, hSpeed - drop) / hSpeed;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      }
    }

    // Apply velocity
    this.position.add(this.velocity.clone().multiplyScalar(dt));

    // Ground check
    const groundY = this.collision.getGroundHeight(this.position.x, this.position.z, this.position.y + 0.5);
    const wasGrounded = isGrounded;

    if (groundY !== null && this.position.y <= groundY + 0.05 && this.velocity.y <= 0) {
      this.position.y = groundY;
      if (!wasGrounded && this.velocity.y < -3) {
        this.landImpact = Math.min(1, Math.abs(this.velocity.y) / 15);
        this.audio.playLand();
      }
      this.velocity.y = 0;

      if (wantsSlide && Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2) > 3) {
        this.moveState = 'sliding';
      } else if (this.moveState !== 'sliding' || !wantsSlide) {
        this.moveState = 'ground';
      }
      this.coyoteTimer = 0.12;
    } else {
      if (isGrounded) {
        this.coyoteTimer -= dt;
        if (this.coyoteTimer <= 0) this.moveState = 'air';
      } else if (this.moveState !== 'wallrun') {
        this.moveState = 'air';
      }
    }

    // Sliding
    if (this.moveState === 'sliding') {
      this.currentHeight = THREE.MathUtils.lerp(this.currentHeight, this.slideHeight, 10 * dt);
      const hSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
      if (hSpeed < 1.5 || !wantsSlide) {
        const ceiling = this.collision.checkCeiling(this.position.x, this.position.z, this.position.y + this.standHeight);
        if (!ceiling || ceiling > this.position.y + this.standHeight + 0.1) {
          this.moveState = 'ground';
        }
      }
    } else if (this.moveState !== 'wallrun') {
      this.currentHeight = THREE.MathUtils.lerp(this.currentHeight, this.standHeight, 10 * dt);
    }

    // Jumping
    if (this.jumpBuffer > 0 && (this.moveState === 'ground' || this.moveState === 'sliding' || this.coyoteTimer > 0)) {
      this.velocity.y = 9;
      this.moveState = 'air';
      this.jumpBuffer = 0;
      this.coyoteTimer = 0;
      this.currentHeight = this.standHeight;
      this.audio.playJump();
    }

    // Wall run jump
    if (this.jumpBuffer > 0 && this.moveState === 'wallrun') {
      this.velocity.y = 8;
      const wallPush = this.wallRunNormal.clone().multiplyScalar(6);
      this.velocity.add(wallPush);
      this.moveState = 'air';
      this.jumpBuffer = 0;
      this.wallRunTimer = 0;
      this.audio.playJump();
    }

    // Wall running
    if (this.moveState === 'air' && this.velocity.y < 2 && this.velocity.y > -8) {
      const wallHit = this.collision.findWallRun(this.position, this.velocity, this.radius);
      if (wallHit) {
        this.moveState = 'wallrun';
        this.wallRunTimer = 1.2;
        this.wallRunNormal.copy(wallHit.normal);
        this.wallRunSide = wallHit.normal.x !== 0
          ? (wallHit.normal.x > 0 ? 1 : -1)
          : (wallHit.normal.z > 0 ? 1 : -1);
        this.velocity.y = 2;
      }
    }

    if (this.moveState === 'wallrun') {
      this.wallRunTimer -= dt;
      if (this.wallRunTimer <= 0 || inputDir.length() === 0) {
        this.moveState = 'air';
      } else {
        // Align velocity along wall
        const along = new THREE.Vector3(-this.wallRunNormal.z, 0, this.wallRunNormal.x);
        const dot = this.velocity.x * along.x + this.velocity.z * along.z;
        const speed = Math.abs(dot);
        const dir = dot > 0 ? along : along.clone().negate();
        this.velocity.x = dir.x * speed;
        this.velocity.z = dir.z * speed;
      }
    }

    // Vaulting
    if (this.keys['KeyE'] && (this.moveState === 'ground' || this.moveState === 'air')) {
      const vaultTarget = this.collision.findVaultTarget(this.position, this.forward, this.standHeight);
      if (vaultTarget) {
        this.vaultStart = this.position.clone();
        this.vaultTarget = vaultTarget.far;
        this.vaultTarget.y = vaultTarget.top + 0.05;
        this.vaultProgress = 0;
        this.moveState = 'vaulting';
        this.audio.playJump();
      }
    }

    // Ledge grab
    if (this.moveState === 'air' && this.velocity.y < 0 && this.velocity.y > -10) {
      const ledge = this.collision.findLedge(this.position, this.velocity, this.standHeight);
      if (ledge) {
        this.mantleTarget = ledge.y;
        this.mantleProgress = 0;
        this.moveState = 'mantling';
        this.velocity.set(0, 0, 0);
        this.position.add(ledge.push);
      }
    }

    // Wall collision
    const push = this.collision.checkWallCollision(this.position, this.radius, this.currentHeight);
    this.position.add(push);

    // Fall respawn
    if (this.position.y < -10) {
      this.respawn();
    }

    // Footsteps
    if (this.moveState === 'ground' || this.moveState === 'sliding') {
      const hSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
      if (hSpeed > 1) {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = this.sprinting ? 0.3 : 0.45;
          this.audio.playFootstep();
        }
      }
    }
  }

  private updateVault(dt: number) {
    if (!this.vaultStart || !this.vaultTarget) return;
    this.vaultProgress += dt * 3;
    if (this.vaultProgress >= 1) {
      this.position.copy(this.vaultTarget);
      this.moveState = 'ground';
      this.velocity.set(this.forward.x * 5, 0, this.forward.z * 5);
      return;
    }
    this.position.lerpVectors(this.vaultStart, this.vaultTarget, this.vaultProgress);
    this.position.y += Math.sin(this.vaultProgress * Math.PI) * 0.5;
  }

  private updateMantle(dt: number) {
    this.mantleProgress += dt * 4;
    if (this.mantleProgress >= 1) {
      this.position.y = this.mantleTarget + 0.05;
      this.moveState = 'ground';
      this.velocity.set(this.forward.x * 2, 0, this.forward.z * 2);
      return;
    }
    this.position.y = THREE.MathUtils.lerp(this.position.y, this.mantleTarget + 0.05, this.mantleProgress);
  }

  private updateCamera(dt: number) {
    // Camera position
    const eyePos = this.position.clone();
    eyePos.y += this.currentHeight;

    // Head bob
    const hSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
    const motionScale = this.state.camMotion;

    if ((this.moveState === 'ground') && hSpeed > 1) {
      this.headBob += dt * (this.sprinting ? 14 : 10);
      const bobAmplitude = 0.03 * motionScale * Math.min(1, hSpeed / 10);
      eyePos.y += Math.sin(this.headBob) * bobAmplitude;
      eyePos.x += Math.cos(this.headBob * 0.5) * bobAmplitude * 0.3;
    }

    // Land impact
    if (this.landImpact > 0) {
      eyePos.y -= this.landImpact * 0.15 * motionScale;
      this.landImpact = Math.max(0, this.landImpact - dt * 5);
    }

    this.camera.position.copy(eyePos);

    // Look rotation
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');

    // Camera roll from wall-run
    if (this.moveState === 'wallrun') {
      euler.z = this.wallRunSide * -0.15 * motionScale;
    } else {
      euler.z = 0;
    }

    this.camera.quaternion.setFromEuler(euler);

    // FOV
    const targetFov = this.baseFov + Math.min(15, hSpeed * 0.8);
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, 5 * dt);
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
  }

  private checkTriggers() {
    // Checkpoints
    for (let i = 0; i < this.level.checkpoints.length; i++) {
      if (this.checkpointReached.has(i)) continue;
      const cp = this.level.checkpoints[i];
      if (this.position.distanceTo(cp.position) < 5) {
        this.checkpointReached.add(i);
        this.state.currentCheckpoint = i;
        this.audio.playCheckpoint();
        this.showCheckpoint(i);
        if (cp.hint) this.showHint(cp.hint);
      }
    }

    // Finish
    if (this.level.isInFinishZone(this.position)) {
      this.state.saveBest(this.state.timer);
      this.state.phase = 'finished';
      this.audio.playFinish();
      document.exitPointerLock();
      this.showFinish();
    }
  }

  private showCheckpoint(index: number) {
    const msg = document.getElementById('checkpoint-msg')!;
    msg.textContent = `CHECKPOINT ${index + 1}`;
    msg.classList.add('show');
    setTimeout(() => msg.classList.remove('show'), 2000);
  }

  private showHint(text: string) {
    const hint = document.getElementById('hint-msg')!;
    hint.textContent = text;
    hint.classList.add('show');
    setTimeout(() => hint.classList.remove('show'), 4000);
  }

  private showFinish() {
    const screen = document.getElementById('finish-screen')!;
    screen.style.display = '';
    document.getElementById('hud')!.style.display = 'none';
    document.getElementById('finish-time')!.textContent = this.state.formatTime(this.state.timer);
    const best = this.state.bestTime;
    document.getElementById('best-time')!.textContent = best ? `BEST: ${this.state.formatTime(best)}` : 'BEST: --:--';
  }
}
