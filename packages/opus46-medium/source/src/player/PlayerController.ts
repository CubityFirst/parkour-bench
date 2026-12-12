import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { AudioManager } from '../audio/AudioManager';

export type PlayerState = 'running' | 'airborne' | 'sliding' | 'wallRunning' | 'vaulting' | 'mantling';

const GRAVITY = -25;
const WALK_SPEED = 7;
const SPRINT_SPEED = 12;
const SLIDE_SPEED = 14;
const JUMP_FORCE = 9;
const AIR_CONTROL = 0.3;
const GROUND_ACCEL = 50;
const AIR_ACCEL = 15;
const GROUND_FRICTION = 8;
const SLIDE_FRICTION = 2;
const PLAYER_RADIUS = 0.35;
const STANDING_HEIGHT = 1.8;
const SLIDE_HEIGHT = 0.9;
const COYOTE_TIME = 0.12;
const JUMP_BUFFER_TIME = 0.1;
const WALL_RUN_GRAVITY = -4;
const WALL_RUN_MAX_TIME = 1.2;
const WALL_RUN_SPEED = 10;
const WALL_RUN_COOLDOWN = 0.5;
const VAULT_DURATION = 0.3;
const MANTLE_DURATION = 0.4;

export class PlayerController {
  position = new THREE.Vector3();
  velocity = new THREE.Vector3();
  state: PlayerState = 'airborne';

  private keys = new Set<string>();
  private isGrounded = false;
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private isSprinting = false;
  private slideTimer = 0;
  private wallRunTimer = 0;
  private wallRunCooldown = 0;
  private wallRunSide = 0;
  private wallRunNormal = new THREE.Vector3();
  private vaultTimer = 0;
  private vaultStart = new THREE.Vector3();
  private vaultEnd = new THREE.Vector3();
  private mantleTimer = 0;
  private mantleStart = new THREE.Vector3();
  private mantleEnd = new THREE.Vector3();
  private currentHalfHeight = STANDING_HEIGHT / 2;
  private footstepTimer = 0;
  private prevGrounded = false;
  private fallSpeed = 0;

  constructor(
    private fpCamera: FirstPersonCamera,
    private collisionWorld: CollisionWorld,
    private audio: AudioManager
  ) {
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space') this.jumpBufferTimer = JUMP_BUFFER_TIME;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
  }

  reset(pos: THREE.Vector3) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.state = 'airborne';
    this.isGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.isSprinting = false;
    this.slideTimer = 0;
    this.wallRunTimer = 0;
    this.wallRunCooldown = 0;
    this.wallRunSide = 0;
    this.vaultTimer = 0;
    this.mantleTimer = 0;
    this.currentHalfHeight = STANDING_HEIGHT / 2;
  }

  private key(code: string): boolean {
    return this.keys.has(code);
  }

  private is(s: PlayerState): boolean {
    return this.state === s;
  }

  update(dt: number) {
    dt = Math.min(dt, 1 / 30);

    // Handle vault animation
    if (this.is('vaulting')) {
      this.vaultTimer -= dt;
      const t = 1 - this.vaultTimer / VAULT_DURATION;
      this.position.lerpVectors(this.vaultStart, this.vaultEnd, Math.min(t, 1));
      this.position.y += Math.sin(t * Math.PI) * 0.3;
      if (this.vaultTimer <= 0) {
        this.state = 'running';
        this.velocity.set(0, 0, 0);
        const fwd = this.fpCamera.getForward();
        this.velocity.x = fwd.x * 6;
        this.velocity.z = fwd.z * 6;
      }
      return null;
    }

    // Handle mantle animation
    if (this.is('mantling')) {
      this.mantleTimer -= dt;
      const t = 1 - this.mantleTimer / MANTLE_DURATION;
      this.position.lerpVectors(this.mantleStart, this.mantleEnd, Math.min(t, 1));
      if (this.mantleTimer <= 0) {
        this.state = 'running';
        this.velocity.set(0, 0, 0);
      }
      return null;
    }

    const forward = this.fpCamera.getForward();
    const right = this.fpCamera.getRight();

    this.isSprinting = this.key('ShiftLeft') || this.key('ShiftRight');
    const maxSpeed = this.isSprinting ? SPRINT_SPEED : WALK_SPEED;

    let inputX = 0, inputZ = 0;
    if (this.key('KeyW')) { inputX += forward.x; inputZ += forward.z; }
    if (this.key('KeyS')) { inputX -= forward.x; inputZ -= forward.z; }
    if (this.key('KeyA')) { inputX -= right.x; inputZ -= right.z; }
    if (this.key('KeyD')) { inputX += right.x; inputZ += right.z; }
    const inputLen = Math.sqrt(inputX * inputX + inputZ * inputZ);
    if (inputLen > 0) { inputX /= inputLen; inputZ /= inputLen; }

    let strafeDir = 0;
    if (this.key('KeyA')) strafeDir -= 1;
    if (this.key('KeyD')) strafeDir += 1;

    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);

    // Wall running
    if (this.is('wallRunning')) {
      this.wallRunTimer -= dt;
      if (this.wallRunTimer <= 0 || this.isGrounded) {
        this.state = 'airborne';
        this.wallRunSide = 0;
      } else {
        const wallDir = new THREE.Vector3(-this.wallRunNormal.z, 0, this.wallRunNormal.x);
        const dot = forward.dot(wallDir);
        const moveDir = wallDir.multiplyScalar(Math.sign(dot));

        this.velocity.x = moveDir.x * WALL_RUN_SPEED;
        this.velocity.z = moveDir.z * WALL_RUN_SPEED;
        this.velocity.y += WALL_RUN_GRAVITY * dt;
        this.velocity.y = Math.max(this.velocity.y, -2);

        if (this.jumpBufferTimer > 0) {
          this.jumpBufferTimer = 0;
          this.velocity.y = JUMP_FORCE * 0.9;
          this.velocity.x += this.wallRunNormal.x * 6;
          this.velocity.z += this.wallRunNormal.z * 6;
          this.state = 'airborne';
          this.wallRunCooldown = WALL_RUN_COOLDOWN;
          this.wallRunSide = 0;
          this.audio.jump();
        }
      }
    }

    // Sliding
    if (this.is('sliding')) {
      this.slideTimer -= dt;
      this.currentHalfHeight = SLIDE_HEIGHT / 2;

      this.velocity.x *= (1 - SLIDE_FRICTION * dt);
      this.velocity.z *= (1 - SLIDE_FRICTION * dt);

      if (this.jumpBufferTimer > 0 && this.isGrounded) {
        this.jumpBufferTimer = 0;
        this.velocity.y = JUMP_FORCE;
        this.state = 'airborne';
        this.currentHalfHeight = STANDING_HEIGHT / 2;
        this.audio.jump();
      }

      const slideSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
      if (this.slideTimer <= 0 || slideSpeed < 2) {
        this.state = this.isGrounded ? 'running' : 'airborne';
        this.currentHalfHeight = STANDING_HEIGHT / 2;
      }
    }

    // Ground movement
    if (this.is('running') || (!this.is('sliding') && !this.is('wallRunning') && this.isGrounded)) {
      if (!this.is('sliding') && !this.is('wallRunning')) {
        this.state = 'running';
        this.currentHalfHeight = STANDING_HEIGHT / 2;
      }

      if (this.is('running')) {
        const targetVx = inputX * maxSpeed;
        const targetVz = inputZ * maxSpeed;
        this.velocity.x += (targetVx - this.velocity.x) * Math.min(GROUND_ACCEL * dt, 1);
        this.velocity.z += (targetVz - this.velocity.z) * Math.min(GROUND_ACCEL * dt, 1);

        if (inputLen < 0.1) {
          this.velocity.x *= (1 - GROUND_FRICTION * dt);
          this.velocity.z *= (1 - GROUND_FRICTION * dt);
        }

        // Slide initiation
        if ((this.key('ControlLeft') || this.key('ControlRight') || this.key('KeyC')) &&
            Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2) > 4) {
          this.state = 'sliding';
          this.slideTimer = 1.0;
          this.currentHalfHeight = SLIDE_HEIGHT / 2;
          const speed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
          const slideBoost = Math.min(speed * 1.1, SLIDE_SPEED);
          const dir = new THREE.Vector3(this.velocity.x, 0, this.velocity.z).normalize();
          this.velocity.x = dir.x * slideBoost;
          this.velocity.z = dir.z * slideBoost;
          this.audio.slide();
        }

        // Jump
        if (this.jumpBufferTimer > 0) {
          this.jumpBufferTimer = 0;
          this.velocity.y = JUMP_FORCE;
          this.state = 'airborne';
          this.audio.jump();
        }

        // Vault
        if (this.key('KeyE')) {
          const vaultResult = this.collisionWorld.checkVault(this.position, forward, PLAYER_RADIUS);
          if (vaultResult) {
            this.state = 'vaulting';
            this.vaultTimer = VAULT_DURATION;
            this.vaultStart.copy(this.position);
            this.vaultEnd.copy(vaultResult.vaultTarget);
            this.fpCamera.applyVaultBob();
            return null;
          }
        }
      }
    }

    // Airborne
    if (this.is('airborne') || (!this.isGrounded && !this.is('sliding') && !this.is('wallRunning') && !this.is('vaulting') && !this.is('mantling'))) {
      if (!this.is('wallRunning') && !this.is('sliding')) {
        this.state = 'airborne';
      }

      if (this.is('airborne')) {
        this.velocity.x += inputX * AIR_ACCEL * dt * AIR_CONTROL;
        this.velocity.z += inputZ * AIR_ACCEL * dt * AIR_CONTROL;

        const airSpeed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
        if (airSpeed > SPRINT_SPEED * 1.2) {
          const scale = (SPRINT_SPEED * 1.2) / airSpeed;
          this.velocity.x *= scale;
          this.velocity.z *= scale;
        }

        // Coyote time jump
        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
          this.jumpBufferTimer = 0;
          this.coyoteTimer = 0;
          this.velocity.y = JUMP_FORCE;
          this.audio.jump();
        }

        // Wall run check
        if (this.wallRunCooldown <= 0 && this.velocity.y < 2) {
          const wallResult = this.collisionWorld.checkWallRun(
            this.position, this.velocity, PLAYER_RADIUS, this.currentHalfHeight
          );
          if (wallResult) {
            this.state = 'wallRunning';
            this.wallRunTimer = WALL_RUN_MAX_TIME;
            this.wallRunNormal.copy(wallResult.wallNormal);
            const cross = forward.clone().cross(wallResult.wallNormal);
            this.wallRunSide = cross.y > 0 ? 1 : -1;
            this.velocity.y = Math.max(this.velocity.y, 2);
            this.audio.wallRun();
          }
        }

        // Ledge recovery
        if (this.velocity.y < 0) {
          const ledgeResult = this.collisionWorld.checkLedge(
            this.position, this.velocity, PLAYER_RADIUS, this.currentHalfHeight
          );
          if (ledgeResult) {
            this.state = 'mantling';
            this.mantleTimer = MANTLE_DURATION;
            this.mantleStart.copy(this.position);
            this.mantleEnd.set(
              this.position.x - ledgeResult.ledgeNormal.x * 0.3,
              ledgeResult.ledgeY + 0.1,
              this.position.z - ledgeResult.ledgeNormal.z * 0.3
            );
            this.velocity.set(0, 0, 0);
          }
        }
      }
    }

    // Gravity
    if (!this.is('wallRunning') && !this.is('vaulting') && !this.is('mantling')) {
      this.velocity.y += GRAVITY * dt;
    }

    this.fallSpeed = this.velocity.y;

    this.position.x += this.velocity.x * dt;
    this.position.y += this.velocity.y * dt;
    this.position.z += this.velocity.z * dt;

    const result = this.collisionWorld.resolveCollision(
      this.position, this.velocity, PLAYER_RADIUS, this.currentHalfHeight
    );
    this.isGrounded = result.grounded;

    // Coyote time
    if (this.isGrounded) {
      this.coyoteTimer = COYOTE_TIME;
    } else {
      this.coyoteTimer -= dt;
    }

    this.jumpBufferTimer -= dt;

    // Landing detection
    if (this.isGrounded && !this.prevGrounded) {
      if (this.fallSpeed < -3) {
        this.fpCamera.applyLandingImpact(this.fallSpeed);
        this.audio.land();
      }
      if (this.is('airborne')) this.state = 'running';
      if (this.is('wallRunning')) {
        this.state = 'running';
        this.wallRunSide = 0;
      }
    }
    this.prevGrounded = this.isGrounded;

    // Footsteps
    if (this.isGrounded && this.is('running')) {
      const speed = Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
      if (speed > 2) {
        this.footstepTimer -= dt;
        if (this.footstepTimer <= 0) {
          this.footstepTimer = this.isSprinting ? 0.28 : 0.38;
          this.audio.footstep();
        }
      }
    }

    // Wind
    const totalSpeed = this.velocity.length();
    this.audio.wind(totalSpeed);

    // Kill plane
    if (this.position.y < -20) {
      return 'fell';
    }

    // Update camera
    this.fpCamera.update(
      dt,
      this.position,
      totalSpeed,
      this.isGrounded,
      this.isSprinting,
      this.is('sliding'),
      this.wallRunSide,
      strafeDir
    );

    return null;
  }

  getSpeed(): number {
    return Math.sqrt(this.velocity.x ** 2 + this.velocity.z ** 2);
  }
}
