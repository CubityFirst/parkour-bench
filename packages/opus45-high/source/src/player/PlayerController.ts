import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { AudioManager } from '../audio/AudioManager';

interface Checkpoint {
  position: THREE.Vector3;
  reached: boolean;
}

interface FinishZone {
  min: THREE.Vector3;
  max: THREE.Vector3;
}

export class PlayerController {
  private camera: THREE.PerspectiveCamera;
  private canvas: HTMLCanvasElement;
  private collisionWorld: CollisionWorld;
  private audioManager: AudioManager;

  private position = new THREE.Vector3();
  private velocity = new THREE.Vector3();
  private rotation = new THREE.Euler(0, 0, 0, 'YXZ');

  private spawnPoint = new THREE.Vector3(0, 2, 0);
  private checkpoints: Checkpoint[] = [];
  private _currentCheckpoint = 0;
  private finishZone: FinishZone | null = null;

  private grounded = false;
  private sliding = false;
  private wallRunning = false;
  private wallRunSide: 'left' | 'right' | null = null;
  private wallRunTime = 0;
  private vaulting = false;
  private vaultProgress = 0;
  private vaultStart = new THREE.Vector3();
  private vaultEnd = new THREE.Vector3();

  private standingHeight = 1.7;
  private slideHeight = 0.6;
  private currentHeight = 1.7;
  private radius = 0.3;

  private walkSpeed = 5;
  private sprintSpeed = 9;
  private slideSpeed = 11;
  private jumpForce = 8;
  private gravity = 25;
  private wallRunGravity = 5;
  private airControl = 0.3;
  private groundFriction = 10;
  private slideFriction = 2;
  private maxWallRunTime = 1.5;

  private coyoteTime = 0.12;
  private coyoteTimer = 0;
  private jumpBuffer = 0.1;
  private jumpBufferTimer = 0;
  private wasGrounded = false;

  private baseFov = 75;
  private currentFov = 75;
  private targetFov = 75;

  private cameraRoll = 0;
  private targetRoll = 0;
  private headBob = 0;
  private landingImpact = 0;
  private vaultCameraPitch = 0;

  private sensitivity = 0.002;
  private reduceMotion = false;

  private keys = {
    forward: false,
    backward: false,
    left: false,
    right: false,
    sprint: false,
    jump: false,
    slide: false,
    vault: false,
    restart: false
  };

  private pointerLocked = false;

  onCheckpoint: () => void = () => {};
  onFinish: () => void = () => {};

  constructor(camera: THREE.PerspectiveCamera, canvas: HTMLCanvasElement, collisionWorld: CollisionWorld, audioManager: AudioManager) {
    this.camera = camera;
    this.canvas = canvas;
    this.collisionWorld = collisionWorld;
    this.audioManager = audioManager;

    this.setupInput();
  }

  private setupInput() {
    document.addEventListener('keydown', (e) => this.onKeyDown(e));
    document.addEventListener('keyup', (e) => this.onKeyUp(e));
    document.addEventListener('mousemove', (e) => this.onMouseMove(e));
    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
    });
  }

  private onKeyDown(e: KeyboardEvent) {
    switch (e.code) {
      case 'KeyW': this.keys.forward = true; break;
      case 'KeyS': this.keys.backward = true; break;
      case 'KeyA': this.keys.left = true; break;
      case 'KeyD': this.keys.right = true; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = true; break;
      case 'Space': this.keys.jump = true; this.jumpBufferTimer = this.jumpBuffer; break;
      case 'ControlLeft': case 'KeyC': this.keys.slide = true; break;
      case 'KeyE': this.keys.vault = true; break;
      case 'KeyR': this.keys.restart = true; break;
      case 'Escape':
        if (this.pointerLocked) {
          document.exitPointerLock();
        }
        break;
    }
  }

  private onKeyUp(e: KeyboardEvent) {
    switch (e.code) {
      case 'KeyW': this.keys.forward = false; break;
      case 'KeyS': this.keys.backward = false; break;
      case 'KeyA': this.keys.left = false; break;
      case 'KeyD': this.keys.right = false; break;
      case 'ShiftLeft': case 'ShiftRight': this.keys.sprint = false; break;
      case 'Space': this.keys.jump = false; break;
      case 'ControlLeft': case 'KeyC': this.keys.slide = false; break;
      case 'KeyE': this.keys.vault = false; break;
      case 'KeyR': this.keys.restart = false; break;
    }
  }

  private onMouseMove(e: MouseEvent) {
    if (!this.pointerLocked) return;

    this.rotation.y -= e.movementX * this.sensitivity;
    this.rotation.x -= e.movementY * this.sensitivity;
    this.rotation.x = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.rotation.x));
  }

  lockPointer() {
    this.canvas.requestPointerLock();
  }

  unlockPointer() {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  setSpawnPoint(point: THREE.Vector3) {
    this.spawnPoint.copy(point);
  }

  setCheckpoints(checkpoints: THREE.Vector3[]) {
    this.checkpoints = checkpoints.map(pos => ({ position: pos.clone(), reached: false }));
  }

  setFinishZone(zone: { min: THREE.Vector3; max: THREE.Vector3 }) {
    this.finishZone = { min: zone.min.clone(), max: zone.max.clone() };
  }

  spawn() {
    let spawnPos = this.spawnPoint.clone();

    for (let i = this.checkpoints.length - 1; i >= 0; i--) {
      if (this.checkpoints[i].reached) {
        spawnPos = this.checkpoints[i].position.clone();
        break;
      }
    }

    this.position.copy(spawnPos);
    this.velocity.set(0, 0, 0);
    this.grounded = false;
    this.sliding = false;
    this.wallRunning = false;
    this.vaulting = false;
    this.currentHeight = this.standingHeight;
  }

  setSensitivity(value: number) {
    this.sensitivity = 0.002 * value;
  }

  setReduceMotion(value: boolean) {
    this.reduceMotion = value;
  }

  fixedUpdate(dt: number) {
    if (this.vaulting) {
      this.updateVault(dt);
      return;
    }

    if (this.keys.restart) {
      this.keys.restart = false;
      this.spawn();
      return;
    }

    this.updateTimers(dt);
    this.updateGround();
    this.updateMovement(dt);
    this.updateSliding(dt);
    this.updateWallRun(dt);
    this.updateJump();
    this.updateVaultCheck();
    this.updateLedgeGrab();
    this.applyGravity(dt);
    this.applyFriction(dt);
    this.updatePosition(dt);
    this.checkBounds();
    this.checkCheckpoints();
    this.checkFinish();
  }

  private updateTimers(_dt: number) {
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= _dt;
    if (this.wasGrounded && !this.grounded) {
      this.coyoteTimer = this.coyoteTime;
    }
    if (this.coyoteTimer > 0) this.coyoteTimer -= _dt;
    this.wasGrounded = this.grounded;
  }

  private updateGround() {
    const result = this.collisionWorld.checkGroundBelow(this.position, this.radius);
    const wasGrounded = this.grounded;

    if (result.grounded && this.velocity.y <= 0.1) {
      this.grounded = true;
      this.position.y = result.groundY;

      if (!wasGrounded && this.velocity.y < -5) {
        this.landingImpact = Math.min(Math.abs(this.velocity.y) / 20, 0.3);
        this.audioManager.playLand();
      }

      if (this.velocity.y < 0) {
        this.velocity.y = 0;
      }
      this.wallRunning = false;
    } else {
      this.grounded = false;
    }
  }

  private updateMovement(dt: number) {
    const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.rotation.y, 0));
    const right = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, this.rotation.y, 0));

    const inputDir = new THREE.Vector3();
    if (this.keys.forward) inputDir.add(forward);
    if (this.keys.backward) inputDir.sub(forward);
    if (this.keys.left) inputDir.sub(right);
    if (this.keys.right) inputDir.add(right);

    if (inputDir.length() > 0) {
      inputDir.normalize();
    }

    const speed = this.sliding ? this.slideSpeed : (this.keys.sprint ? this.sprintSpeed : this.walkSpeed);
    const control = this.grounded ? 1 : this.airControl;

    if (this.grounded && !this.sliding) {
      this.velocity.x += inputDir.x * speed * control * dt * 10;
      this.velocity.z += inputDir.z * speed * control * dt * 10;
    } else if (!this.grounded && !this.wallRunning) {
      this.velocity.x += inputDir.x * speed * control * dt * 5;
      this.velocity.z += inputDir.z * speed * control * dt * 5;
    }

    const horizontalVel = new THREE.Vector2(this.velocity.x, this.velocity.z);
    const maxSpeed = this.sliding ? this.slideSpeed * 1.2 : (this.keys.sprint ? this.sprintSpeed : this.walkSpeed);
    if (horizontalVel.length() > maxSpeed && this.grounded && !this.sliding) {
      horizontalVel.normalize().multiplyScalar(maxSpeed);
      this.velocity.x = horizontalVel.x;
      this.velocity.z = horizontalVel.y;
    }
  }

  private updateSliding(dt: number) {
    const horizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);

    if (this.keys.slide && this.grounded && horizontalSpeed > 3 && !this.sliding) {
      this.sliding = true;
      this.currentHeight = this.slideHeight;
      this.audioManager.playSlide();
    }

    if (this.sliding) {
      const ceiling = this.collisionWorld.checkCeilingAbove(this.position, this.standingHeight, this.radius);

      if ((!this.keys.slide || horizontalSpeed < 2) && !ceiling) {
        this.sliding = false;
        this.currentHeight = this.standingHeight;
      }

      if (this.keys.jump && !ceiling) {
        this.sliding = false;
        this.currentHeight = this.standingHeight;
      }
    }
  }

  private updateWallRun(_dt: number) {
    if (this.grounded || this.wallRunning) {
      if (this.wallRunning) {
        this.wallRunTime += _dt;

        if (this.wallRunTime > this.maxWallRunTime || this.grounded) {
          this.wallRunning = false;
          this.wallRunSide = null;
        }
      }
      return;
    }

    const horizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    if (horizontalSpeed < 4) return;

    const wallResult = this.collisionWorld.findWallRun(this.position, this.velocity, this.radius, this.currentHeight);

    if (wallResult) {
      this.wallRunning = true;
      this.wallRunSide = wallResult.side;
      this.wallRunTime = 0;

      if (this.velocity.y < 0) {
        this.velocity.y = 0;
      }
    }
  }

  private updateJump() {
    const canJump = this.grounded || this.coyoteTimer > 0 || this.wallRunning;

    if (this.jumpBufferTimer > 0 && canJump) {
      this.jumpBufferTimer = 0;
      this.coyoteTimer = 0;

      if (this.wallRunning) {
        const jumpDir = this.wallRunSide === 'left' ? 1 : -1;
        const right = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, this.rotation.y, 0));

        this.velocity.x += right.x * jumpDir * 6;
        this.velocity.z += right.z * jumpDir * 6;
        this.velocity.y = this.jumpForce * 0.9;

        this.wallRunning = false;
        this.wallRunSide = null;
      } else {
        this.velocity.y = this.jumpForce;

        if (this.sliding) {
          this.sliding = false;
          this.currentHeight = this.standingHeight;
          const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.rotation.y, 0));
          this.velocity.x += forward.x * 2;
          this.velocity.z += forward.z * 2;
        }
      }

      this.grounded = false;
      this.audioManager.playJump();
    }
  }

  private updateVaultCheck() {
    if (!this.keys.vault || this.vaulting || !this.grounded) return;

    const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.rotation.y, 0));
    const vaultTarget = this.collisionWorld.findVaultable(this.position, forward, this.radius);

    if (vaultTarget) {
      this.vaulting = true;
      this.vaultProgress = 0;
      this.vaultStart.copy(this.position);

      const vaultDist = (vaultTarget.max.z - vaultTarget.min.z) / 2 + this.radius + 0.5;
      this.vaultEnd.copy(this.position).add(forward.multiplyScalar(vaultDist));
      this.vaultEnd.y = vaultTarget.max.y + 0.1;

      this.audioManager.playVault();
    }
  }

  private updateVault(dt: number) {
    this.vaultProgress += dt * 3;

    if (this.vaultProgress >= 1) {
      this.vaulting = false;
      this.position.copy(this.vaultEnd);
      this.velocity.set(0, 0, 0);

      const forward = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, this.rotation.y, 0));
      this.velocity.x = forward.x * this.walkSpeed;
      this.velocity.z = forward.z * this.walkSpeed;
      return;
    }

    const t = this.vaultProgress;
    const smoothT = t * t * (3 - 2 * t);

    this.position.lerpVectors(this.vaultStart, this.vaultEnd, smoothT);
    this.position.y += Math.sin(smoothT * Math.PI) * 0.5;

    this.vaultCameraPitch = Math.sin(smoothT * Math.PI) * 0.2;
  }

  private updateLedgeGrab() {
    if (this.grounded || this.velocity.y > 0 || this.wallRunning || this.vaulting) return;

    const ledge = this.collisionWorld.findLedge(this.position, this.velocity, this.radius);

    if (ledge && this.position.y < ledge.ledgeY && this.position.y > ledge.ledgeY - 2) {
      this.position.y = ledge.ledgeY;
      this.velocity.y = 0;
      this.grounded = true;
    }
  }

  private applyGravity(dt: number) {
    if (!this.grounded) {
      const grav = this.wallRunning ? this.wallRunGravity : this.gravity;
      this.velocity.y -= grav * dt;
    }
  }

  private applyFriction(dt: number) {
    if (!this.grounded) return;

    const friction = this.sliding ? this.slideFriction : this.groundFriction;
    const frictionFactor = Math.max(0, 1 - friction * dt);

    if (!this.keys.forward && !this.keys.backward && !this.keys.left && !this.keys.right) {
      this.velocity.x *= frictionFactor;
      this.velocity.z *= frictionFactor;
    }

    if (this.sliding) {
      this.velocity.x *= Math.max(0, 1 - this.slideFriction * dt);
      this.velocity.z *= Math.max(0, 1 - this.slideFriction * dt);
    }
  }

  private updatePosition(dt: number) {
    const newPos = this.position.clone().add(this.velocity.clone().multiplyScalar(dt));
    const resolved = this.collisionWorld.resolveCollision(newPos, this.velocity, this.radius, this.currentHeight);
    this.position.copy(resolved);
  }

  private checkBounds() {
    if (this.position.y < this.collisionWorld.getGroundY() - 10) {
      this.spawn();
    }
  }

  private checkCheckpoints() {
    const checkRadius = 2;

    for (let i = 0; i < this.checkpoints.length; i++) {
      if (this.checkpoints[i].reached) continue;

      const dist = this.position.distanceTo(this.checkpoints[i].position);
      if (dist < checkRadius) {
        this.checkpoints[i].reached = true;
        this._currentCheckpoint = i;
        this.onCheckpoint();
        this.audioManager.playCheckpoint();
      }
    }
  }

  private checkFinish() {
    if (!this.finishZone) return;

    if (this.position.x > this.finishZone.min.x && this.position.x < this.finishZone.max.x &&
        this.position.y > this.finishZone.min.y && this.position.y < this.finishZone.max.y &&
        this.position.z > this.finishZone.min.z && this.position.z < this.finishZone.max.z) {
      this.audioManager.playFinish();
      this.onFinish();
    }
  }

  update(dt: number) {
    this.updateCamera(dt);
    this.updateCameraEffects(dt);
  }

  private updateCamera(_dt: number) {
    const eyeHeight = this.sliding ? this.slideHeight - 0.1 : this.standingHeight - 0.1;
    this.camera.position.copy(this.position);
    this.camera.position.y += eyeHeight;

    const finalRotation = this.rotation.clone();
    finalRotation.x += this.vaultCameraPitch;
    finalRotation.z = this.cameraRoll;

    this.camera.rotation.copy(finalRotation);
  }

  private updateCameraEffects(dt: number) {
    const horizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);

    this.targetFov = this.baseFov + (horizontalSpeed / this.sprintSpeed) * 10;
    this.currentFov += (this.targetFov - this.currentFov) * dt * 5;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();

    if (this.wallRunning && !this.reduceMotion) {
      this.targetRoll = (this.wallRunSide === 'left' ? 0.1 : -0.1);
    } else {
      this.targetRoll = 0;
    }
    this.cameraRoll += (this.targetRoll - this.cameraRoll) * dt * 8;

    if (this.grounded && horizontalSpeed > 1 && !this.sliding && !this.reduceMotion) {
      this.headBob += dt * horizontalSpeed * 2;
      const bobAmount = 0.02 * Math.min(horizontalSpeed / this.sprintSpeed, 1);
      this.camera.position.y += Math.sin(this.headBob) * bobAmount;
    }

    if (this.landingImpact > 0 && !this.reduceMotion) {
      this.camera.position.y -= this.landingImpact;
      this.landingImpact *= 0.85;
      if (this.landingImpact < 0.01) this.landingImpact = 0;
    }

    if (!this.vaulting) {
      this.vaultCameraPitch *= 0.9;
    }
  }
}
