import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { AudioManager } from '../audio/AudioManager';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourSystem } from './ParkourSystem';
import { PHYSICS, PlayerPhysics } from './PlayerPhysics';

export interface PlayerHudSnapshot {
  speed: number;
  stateLabel: string;
}

export class PlayerController {
  public readonly position = new THREE.Vector3(0, 1, 0);
  public readonly velocity = new THREE.Vector3();
  public readonly camera: FirstPersonCamera;
  public readonly parkour = new ParkourSystem();

  public grounded = false;
  public sprinting = false;

  private readonly keys = new Set<string>();
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private jumpHeld = false;
  private footstepTimer = 0;
  private wasGrounded = false;
  private prevVelY = 0;

  private readonly audio: AudioManager;

  constructor(aspect: number, audio: AudioManager) {
    this.camera = new FirstPersonCamera(aspect);
    this.audio = audio;
  }

  public onKeyDown(code: string): void {
    if (!this.keys.has(code)) {
      if (code === 'Space') {
        this.jumpBufferTimer = PHYSICS.JUMP_BUFFER;
        this.jumpHeld = true;
      }
      if (code === 'ControlLeft' || code === 'ControlRight' || code === 'KeyC') {
        const forward = this.getForwardVector();
        if (this.parkour.tryStartSlide(this.velocity, forward, this.grounded)) {
          this.audio.playSlide();
        }
      }
    }
    this.keys.add(code);
  }

  public onKeyUp(code: string): void {
    this.keys.delete(code);
    if (code === 'Space') {
      this.jumpHeld = false;
    }
  }

  public clearInputs(): void {
    this.keys.clear();
    this.jumpHeld = false;
    this.jumpBufferTimer = 0;
  }

  public respawn(pos: THREE.Vector3, yaw: number): void {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.grounded = false;
    this.wasGrounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.parkour.reset();
    this.camera.setOrientation(yaw, 0);
  }

  public getForwardVector(): THREE.Vector3 {
    return new THREE.Vector3(-Math.sin(this.camera.yaw), 0, -Math.cos(this.camera.yaw)).normalize();
  }

  public getRightVector(): THREE.Vector3 {
    return new THREE.Vector3(Math.cos(this.camera.yaw), 0, -Math.sin(this.camera.yaw)).normalize();
  }

  public fixedUpdate(dt: number, world: CollisionWorld): void {
    this.parkour.tickTimers(dt);

    // Handle active vault / mantle transition
    if (this.parkour.transition.active) {
      this.parkour.updateTransition(this.position, this.velocity, dt);
      return;
    }

    const forward = this.getForwardVector();
    const right = this.getRightVector();

    let moveFwd = 0;
    let moveRight = 0;
    if (this.keys.has('KeyW')) moveFwd += 1;
    if (this.keys.has('KeyS')) moveFwd -= 1;
    if (this.keys.has('KeyD')) moveRight += 1;
    if (this.keys.has('KeyA')) moveRight -= 1;

    const wishDir = new THREE.Vector3();
    wishDir.addScaledVector(forward, moveFwd);
    wishDir.addScaledVector(right, moveRight);
    if (wishDir.lengthSq() > 0) wishDir.normalize();

    const wantSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    this.sprinting = wantSprint && moveFwd > 0 && !this.parkour.sliding;

    // Vault input (E)
    if (this.keys.has('KeyE')) {
      if (this.parkour.tryVault(this.position, this.velocity, forward, world)) {
        this.camera.triggerVaultKick();
        this.audio.playVault();
        return;
      }
    }

    // Timers
    if (this.grounded) {
      this.coyoteTimer = PHYSICS.COYOTE_TIME;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);

    // Wall-run detection & update
    if (!this.grounded && !this.parkour.wallRun.active && moveFwd > 0) {
      if (this.parkour.tryWallRun(this.position, this.velocity, forward, right, this.grounded, world)) {
        this.audio.playFootstep(true);
      }
    }

    if (this.parkour.wallRun.active) {
      if (this.jumpBufferTimer > 0) {
        this.parkour.wallJump(this.velocity);
        this.jumpBufferTimer = 0;
        this.audio.playJump();
      } else {
        this.parkour.updateWallRun(this.position, this.velocity, right, dt, world);
      }
    } else if (this.parkour.sliding) {
      // Sliding physics
      const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
      const nextSpeed = Math.max(0, horizSpeed - PHYSICS.SLIDE_DECEL * dt);
      if (horizSpeed > 0.01) {
        this.velocity.x = (this.velocity.x / horizSpeed) * nextSpeed;
        this.velocity.z = (this.velocity.z / horizSpeed) * nextSpeed;
      }

      const holdSlide =
        this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
      const canStand = PlayerPhysics.hasStandingHeadroom(this.position, world);

      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0 && canStand) {
        this.parkour.sliding = false;
        this.velocity.y = PHYSICS.JUMP_VELOCITY;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.audio.playJump();
      } else if ((!holdSlide || nextSpeed < PHYSICS.SLIDE_MIN_SPEED) && canStand) {
        this.parkour.sliding = false;
      }

      // Gravity while sliding
      this.velocity.y -= PHYSICS.GRAVITY * dt;
    } else {
      // Standard ground / air movement
      const targetSpeed = this.sprinting ? PHYSICS.SPRINT_SPEED : PHYSICS.WALK_SPEED;

      if (this.grounded) {
        if (wishDir.lengthSq() > 0) {
          const targetVx = wishDir.x * targetSpeed;
          const targetVz = wishDir.z * targetSpeed;
          const dvx = targetVx - this.velocity.x;
          const dvz = targetVz - this.velocity.z;
          const dist = Math.hypot(dvx, dvz);
          const maxStep = PHYSICS.GROUND_ACCEL * dt;
          if (dist <= maxStep) {
            this.velocity.x = targetVx;
            this.velocity.z = targetVz;
          } else {
            this.velocity.x += (dvx / dist) * maxStep;
            this.velocity.z += (dvz / dist) * maxStep;
          }
        } else {
          // Ground friction deceleration
          const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
          const drop = PHYSICS.GROUND_DECEL * dt;
          const nextSpeed = Math.max(0, horizSpeed - drop);
          if (horizSpeed > 0.001) {
            this.velocity.x = (this.velocity.x / horizSpeed) * nextSpeed;
            this.velocity.z = (this.velocity.z / horizSpeed) * nextSpeed;
          }
        }
      } else {
        // Air control: preserve momentum, allow subtle steering
        if (wishDir.lengthSq() > 0) {
          const currentHoriz = Math.hypot(this.velocity.x, this.velocity.z);
          const cap = Math.max(currentHoriz, targetSpeed);
          this.velocity.x += wishDir.x * PHYSICS.AIR_ACCEL * dt;
          this.velocity.z += wishDir.z * PHYSICS.AIR_ACCEL * dt;
          const newHoriz = Math.hypot(this.velocity.x, this.velocity.z);
          if (newHoriz > cap) {
            this.velocity.x = (this.velocity.x / newHoriz) * cap;
            this.velocity.z = (this.velocity.z / newHoriz) * cap;
          }
        }
      }

      // Jump with coyote time & jump buffer
      if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
        this.velocity.y = PHYSICS.JUMP_VELOCITY;
        this.grounded = false;
        this.coyoteTimer = 0;
        this.jumpBufferTimer = 0;
        this.audio.playJump();
      }

      // Variable jump height gravity
      let grav = PHYSICS.GRAVITY;
      if (!this.jumpHeld && this.velocity.y > 3.2) {
        grav *= 1.65;
      }
      this.velocity.y -= grav * dt;
    }

    // Ledge recovery (mantle) when airborne and pressing forward
    if (!this.grounded && moveFwd > 0) {
      if (this.parkour.tryLedgeMantle(this.position, this.velocity, forward, this.grounded, world)) {
        this.camera.triggerVaultKick();
        this.audio.playVault();
        return;
      }
    }

    // Resolve collisions
    this.wasGrounded = this.grounded;
    this.prevVelY = this.velocity.y;
    const height = this.parkour.sliding ? PHYSICS.SLIDE_HEIGHT : PHYSICS.STAND_HEIGHT;
    const col = PlayerPhysics.moveAndCollide(this.position, this.velocity, height, dt, world);
    this.grounded = col.grounded;

    // Landing feedback
    if (this.grounded && !this.wasGrounded) {
      this.parkour.onLanded();
      const impact = Math.abs(this.prevVelY);
      if (impact > 3.5) {
        this.camera.triggerLandingImpact(impact);
        this.audio.playLand(impact);
      }
    }

    // Footstep audio
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if ((this.grounded && !this.parkour.sliding && horizSpeed > 1.5) || this.parkour.wallRun.active) {
      const interval = this.parkour.wallRun.active ? 0.22 : this.sprinting ? 0.28 : 0.42;
      this.footstepTimer += dt;
      if (this.footstepTimer >= interval) {
        this.footstepTimer = 0;
        this.audio.playFootstep(this.sprinting || this.parkour.wallRun.active);
      }
    } else {
      this.footstepTimer = 0;
    }

    // Sprint wind audio
    this.audio.updateWind(horizSpeed);
  }

  public updateCamera(dt: number, reducedMotion: boolean): void {
    let strafe = 0;
    if (this.keys.has('KeyD')) strafe += 1;
    if (this.keys.has('KeyA')) strafe -= 1;

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.camera.update(
      this.position,
      {
        speed: horizSpeed,
        grounded: this.grounded,
        sprinting: this.sprinting,
        sliding: this.parkour.sliding,
        wallRunning: this.parkour.wallRun.active,
        wallSide: this.parkour.wallRun.side,
        strafeInput: strafe,
        vaulting: this.parkour.transition.active && this.parkour.transition.type === 'vault',
        mantling: this.parkour.transition.active && this.parkour.transition.type === 'mantle',
        reducedMotion,
      },
      dt
    );
  }

  public getHudSnapshot(): PlayerHudSnapshot {
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    let stateLabel = 'STANDING';
    if (this.parkour.transition.active) {
      stateLabel = this.parkour.transition.type === 'vault' ? 'VAULTING' : 'MANTLING';
    } else if (this.parkour.wallRun.active) {
      stateLabel = 'WALL RUN';
    } else if (this.parkour.sliding) {
      stateLabel = 'SLIDING';
    } else if (!this.grounded) {
      stateLabel = 'AIRBORNE';
    } else if (this.sprinting && speed > 8) {
      stateLabel = 'SPRINTING';
    } else if (speed > 0.5) {
      stateLabel = 'RUNNING';
    }
    return { speed, stateLabel };
  }
}
