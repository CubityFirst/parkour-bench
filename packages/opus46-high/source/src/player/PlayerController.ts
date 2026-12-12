import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { AudioManager } from '../audio/AudioManager';

const WALK_SPEED = 7;
const SPRINT_SPEED = 12;
const GROUND_ACCEL = 80;
const AIR_ACCEL = 20;
const GROUND_FRICTION = 50;
const GRAVITY = -28;
const JUMP_VEL = 9.5;
const PLAYER_HEIGHT = 1.7;
const SLIDE_HEIGHT = 0.8;
const EYE_OFFSET = 1.55;
const SLIDE_EYE_OFFSET = 0.6;
const PLAYER_RADIUS = 0.3;
const COYOTE_TIME = 0.15;
const JUMP_BUFFER = 0.15;
const WALL_RUN_GRAVITY = -4;
const WALL_RUN_SPEED = 10;
const WALL_RUN_MAX_TIME = 1.5;
const WALL_RUN_MIN_SPEED = 5;
const WALL_RUN_JUMP_UP = 7;
const WALL_RUN_JUMP_AWAY = 5;
const VAULT_DURATION = 0.35;
const MANTLE_DURATION = 0.45;
const SLIDE_MAX_TIME = 2;
const KILL_Y = -5;

export class PlayerController {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  yaw = 0;
  pitch = 0;

  grounded = false;
  sprinting = false;
  sliding = false;
  wallRunning = false;
  wallRunSide: 'left' | 'right' | null = null;
  vaulting = false;
  mantling = false;
  alive = true;

  horizontalSpeed = 0;
  currentHeight = PLAYER_HEIGHT;
  eyeHeight = EYE_OFFSET;
  strafeInput = 0;
  justLanded = false;
  landingSpeed = 0;

  private keys: Record<string, boolean> = {};
  sensitivity = 0.002;

  private lastGroundedTime = -1;
  private jumpBufferTime = -1;
  private wallRunTimer = 0;
  private wallRunDir = new THREE.Vector3();
  private wallRunNormal = new THREE.Vector3();
  private slideTimer = 0;
  private vaultProgress = 0;
  private vaultStart = new THREE.Vector3();
  private vaultEnd = new THREE.Vector3();
  private mantleProgress = 0;
  private mantleStart = new THREE.Vector3();
  private mantleEnd = new THREE.Vector3();
  private footstepTimer = 0;
  private wasGrounded = false;
  private prevVelY = 0;
  private wallRunCooldown = 0;
  private lastWallNormalX = 0;
  private lastWallNormalZ = 0;

  private checkpointPos = new THREE.Vector3();
  private checkpointYaw = 0;

  setStart(x: number, y: number, z: number, yaw: number): void {
    this.position.set(x, y, z);
    this.yaw = yaw;
    this.checkpointPos.set(x, y, z);
    this.checkpointYaw = yaw;
    this.velocity.set(0, 0, 0);
    this.pitch = 0;
    this.alive = true;
    this.grounded = false;
    this.sliding = false;
    this.wallRunning = false;
    this.vaulting = false;
    this.mantling = false;
  }

  setCheckpoint(x: number, y: number, z: number, yaw: number): void {
    this.checkpointPos.set(x, y, z);
    this.checkpointYaw = yaw;
  }

  respawn(): void {
    this.position.copy(this.checkpointPos);
    this.yaw = this.checkpointYaw;
    this.pitch = 0;
    this.velocity.set(0, 0, 0);
    this.alive = true;
    this.grounded = false;
    this.sliding = false;
    this.wallRunning = false;
    this.vaulting = false;
    this.mantling = false;
    this.wallRunCooldown = 0;
    this.currentHeight = PLAYER_HEIGHT;
    this.eyeHeight = EYE_OFFSET;
  }

  onMouseMove(dx: number, dy: number): void {
    this.yaw -= dx * this.sensitivity;
    this.pitch -= dy * this.sensitivity;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI / 2 + 0.05, Math.PI / 2 - 0.05);
  }

  onKeyDown(code: string): void {
    this.keys[code] = true;
  }

  onKeyUp(code: string): void {
    this.keys[code] = false;
  }

  isKeyDown(code: string): boolean {
    return this.keys[code] === true;
  }

  getForward(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
  }

  getRight(): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
  }

  fixedUpdate(dt: number, collisionWorld: CollisionWorld, time: number, audio: AudioManager): void {
    if (!this.alive) return;

    this.justLanded = false;
    this.landingSpeed = 0;
    this.prevVelY = this.velocity.y;

    if (this.vaulting) {
      this.updateVault(dt);
      return;
    }

    if (this.mantling) {
      this.updateMantle(dt);
      return;
    }

    const forward = this.getForward();
    const right = this.getRight();

    let inputX = 0;
    let inputZ = 0;
    if (this.keys['KeyW'] || this.keys['ArrowUp']) inputZ = 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) inputZ = -1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) inputX = 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) inputX = -1;
    this.strafeInput = inputX;

    const moveDir = new THREE.Vector3(
      inputX * right.x + inputZ * forward.x,
      0,
      inputX * right.z + inputZ * forward.z
    );
    if (moveDir.lengthSq() > 0) moveDir.normalize();

    this.sprinting = (this.keys['ShiftLeft'] || this.keys['ShiftRight']) && inputZ > 0;

    if (this.wallRunCooldown > 0) this.wallRunCooldown -= dt;

    if (this.wallRunning) {
      this.updateWallRun(dt, collisionWorld, forward, right, audio);
    } else if (this.sliding) {
      this.updateSlide(dt, moveDir, collisionWorld, audio);
    } else {
      this.updateNormalMovement(dt, moveDir, collisionWorld, audio);
    }

    if (collisionWorld.isPositionInKillZone(this.position, KILL_Y)) {
      this.alive = false;
    }

    this.horizontalSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);

    const targetHeight = this.sliding ? SLIDE_HEIGHT : PLAYER_HEIGHT;
    this.currentHeight = THREE.MathUtils.lerp(this.currentHeight, targetHeight, 1 - Math.pow(0.001, dt));
    const targetEye = this.sliding ? SLIDE_EYE_OFFSET : EYE_OFFSET;
    this.eyeHeight = THREE.MathUtils.lerp(this.eyeHeight, targetEye, 1 - Math.pow(0.001, dt));
  }

  private updateNormalMovement(
    dt: number, moveDir: THREE.Vector3,
    cw: CollisionWorld, audio: AudioManager
  ): void {
    const maxSpeed = this.sprinting ? SPRINT_SPEED : WALK_SPEED;
    const accel = this.grounded ? GROUND_ACCEL : AIR_ACCEL;

    if (moveDir.lengthSq() > 0) {
      this.velocity.x += moveDir.x * accel * dt;
      this.velocity.z += moveDir.z * accel * dt;

      const hSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
      if (hSpeed > maxSpeed) {
        const factor = maxSpeed / hSpeed;
        this.velocity.x *= factor;
        this.velocity.z *= factor;
      }
    } else if (this.grounded) {
      const hSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
      if (hSpeed > 0.01) {
        const drop = GROUND_FRICTION * dt;
        const newSpeed = Math.max(0, hSpeed - drop);
        const factor = newSpeed / hSpeed;
        this.velocity.x *= factor;
        this.velocity.z *= factor;
      } else {
        this.velocity.x = 0;
        this.velocity.z = 0;
      }
    }

    this.velocity.y += GRAVITY * dt;

    if (this.grounded) this.lastGroundedTime = performance.now() / 1000;

    const wantJump = this.keys['Space'];
    if (wantJump) {
      this.jumpBufferTime = performance.now() / 1000;
    }

    const now = performance.now() / 1000;
    const canCoyote = now - this.lastGroundedTime < COYOTE_TIME;
    const hasBuffer = now - this.jumpBufferTime < JUMP_BUFFER;

    if ((wantJump || hasBuffer) && (this.grounded || canCoyote)) {
      this.velocity.y = JUMP_VEL;
      this.grounded = false;
      this.lastGroundedTime = -1;
      this.jumpBufferTime = -1;
      audio.playJump();
    }

    const wasSlideKey = this.keys['ControlLeft'] || this.keys['ControlRight'] || this.keys['KeyC'];
    const hSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    if (wasSlideKey && this.grounded && hSpeed > 3 && !this.sliding) {
      this.startSlide();
      audio.playSlide();
    }

    const wasGroundedBefore = this.wasGrounded;
    const { grounded } = cw.moveAndResolve(this.position, this.velocity, dt, PLAYER_RADIUS, this.currentHeight);
    this.grounded = grounded;
    this.wasGrounded = grounded;

    if (grounded && !wasGroundedBefore && this.prevVelY < -2) {
      this.justLanded = true;
      this.landingSpeed = Math.abs(this.prevVelY);
      audio.playLand(this.landingSpeed);
    }

    if (!this.grounded && this.wallRunCooldown <= 0) {
      const forward = this.getForward();
      const right = this.getRight();
      const wall = cw.findWall(this.position, forward, right, 0.8, this.currentHeight);
      if (wall && hSpeed >= WALL_RUN_MIN_SPEED) {
        this.startWallRun(wall.wallDir, wall.normal, wall.side);
        audio.playWallRun();
      }
    }

    if (!this.grounded && this.velocity.y < -1) {
      const forward = this.getForward();
      const ledge = cw.findLedge(this.position, forward, this.velocity.y, this.currentHeight);
      if (ledge) {
        this.startMantle(ledge.topY, ledge.pushDir);
      }
    }

    if (this.keys['KeyE'] && (this.grounded || this.position.y - (this.grounded ? 0 : 0) < 1)) {
      const forward = this.getForward();
      const vault = cw.findVaultTarget(this.position, forward, PLAYER_RADIUS);
      if (vault) {
        this.startVault(vault.topY, vault.center, vault.depth, forward);
      }
    }

    if (this.grounded && hSpeed > 0.5) {
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        const interval = this.sprinting ? 0.3 : 0.45;
        this.footstepTimer = interval;
        audio.playFootstep(hSpeed);
      }
    } else {
      this.footstepTimer = 0;
    }
  }

  private startSlide(): void {
    this.sliding = true;
    this.slideTimer = 0;
  }

  private updateSlide(
    dt: number, moveDir: THREE.Vector3,
    cw: CollisionWorld, audio: AudioManager
  ): void {
    this.slideTimer += dt;

    const hSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);

    if (hSpeed > 0.01) {
      const friction = 3 * dt;
      const newSpeed = Math.max(0, hSpeed - friction);
      this.velocity.x *= newSpeed / hSpeed;
      this.velocity.z *= newSpeed / hSpeed;
    }

    this.velocity.y += GRAVITY * dt;

    const slideKey = this.keys['ControlLeft'] || this.keys['ControlRight'] || this.keys['KeyC'];

    if (this.keys['Space'] && this.grounded) {
      this.velocity.y = JUMP_VEL;
      this.sliding = false;
      this.grounded = false;
      audio.playJump();
    }

    const { grounded } = cw.moveAndResolve(this.position, this.velocity, dt, PLAYER_RADIUS, SLIDE_HEIGHT);
    this.grounded = grounded;

    const updatedSpeed = Math.sqrt(this.velocity.x * this.velocity.x + this.velocity.z * this.velocity.z);
    const hasHeadroom = cw.hasHeadroom(this.position, PLAYER_RADIUS, PLAYER_HEIGHT);

    if (
      this.slideTimer > SLIDE_MAX_TIME ||
      updatedSpeed < 1.5 ||
      (!slideKey && hasHeadroom)
    ) {
      if (hasHeadroom) {
        this.sliding = false;
      }
    }
  }

  private startWallRun(dir: THREE.Vector3, normal: THREE.Vector3, side: 'left' | 'right'): void {
    this.wallRunning = true;
    this.wallRunSide = side;
    this.wallRunTimer = 0;
    this.wallRunDir.copy(dir);
    this.wallRunNormal.copy(normal);
    if (this.velocity.y < 0) this.velocity.y = 0;
  }

  private updateWallRun(
    dt: number, cw: CollisionWorld,
    forward: THREE.Vector3, right: THREE.Vector3,
    audio: AudioManager
  ): void {
    this.wallRunTimer += dt;

    this.velocity.x = this.wallRunDir.x * WALL_RUN_SPEED;
    this.velocity.z = this.wallRunDir.z * WALL_RUN_SPEED;
    this.velocity.y += WALL_RUN_GRAVITY * dt;

    if (this.keys['Space']) {
      this.velocity.x = this.wallRunNormal.x * WALL_RUN_JUMP_AWAY + this.wallRunDir.x * WALL_RUN_SPEED * 0.7;
      this.velocity.z = this.wallRunNormal.z * WALL_RUN_JUMP_AWAY + this.wallRunDir.z * WALL_RUN_SPEED * 0.7;
      this.velocity.y = WALL_RUN_JUMP_UP;
      this.endWallRun();
      audio.playJump();
      return;
    }

    cw.moveAndResolve(this.position, this.velocity, dt, PLAYER_RADIUS, PLAYER_HEIGHT);

    const wall = cw.findWall(this.position, forward, right, 1.2, PLAYER_HEIGHT);
    if (!wall || this.wallRunTimer > WALL_RUN_MAX_TIME) {
      this.endWallRun();
    }

    this.grounded = false;
  }

  private endWallRun(): void {
    this.wallRunning = false;
    this.wallRunSide = null;
    this.wallRunCooldown = 0.3;
    this.lastWallNormalX = this.wallRunNormal.x;
    this.lastWallNormalZ = this.wallRunNormal.z;
  }

  private startVault(topY: number, center: THREE.Vector3, depth: number, forward: THREE.Vector3): void {
    this.vaulting = true;
    this.vaultProgress = 0;
    this.vaultStart.copy(this.position);
    this.vaultEnd.set(
      this.position.x + forward.x * (depth + 1),
      topY + 0.1,
      this.position.z + forward.z * (depth + 1)
    );
  }

  private updateVault(dt: number): void {
    this.vaultProgress += dt / VAULT_DURATION;
    if (this.vaultProgress >= 1) {
      this.position.copy(this.vaultEnd);
      this.vaulting = false;
      this.velocity.set(0, 0, 0);
      const forward = this.getForward();
      const hSpeed = Math.sqrt(
        this.vaultStart.distanceTo(this.vaultEnd)
      ) / VAULT_DURATION * 0.5;
      this.velocity.x = forward.x * hSpeed;
      this.velocity.z = forward.z * hSpeed;
    } else {
      const t = this.smoothstep(this.vaultProgress);
      this.position.lerpVectors(this.vaultStart, this.vaultEnd, t);
      this.position.y += Math.sin(t * Math.PI) * 0.5;
    }
  }

  private startMantle(topY: number, pushDir: THREE.Vector3): void {
    this.mantling = true;
    this.mantleProgress = 0;
    this.mantleStart.copy(this.position);
    this.mantleEnd.set(
      this.position.x + pushDir.x * 0.8,
      topY + 0.05,
      this.position.z + pushDir.z * 0.8
    );
    this.velocity.set(0, 0, 0);
  }

  private updateMantle(dt: number): void {
    this.mantleProgress += dt / MANTLE_DURATION;
    if (this.mantleProgress >= 1) {
      this.position.copy(this.mantleEnd);
      this.mantling = false;
      this.grounded = true;
      this.velocity.set(0, 0, 0);
    } else {
      const t = this.smoothstep(this.mantleProgress);
      this.position.lerpVectors(this.mantleStart, this.mantleEnd, t);
    }
  }

  private smoothstep(t: number): number {
    return t * t * (3 - 2 * t);
  }
}
