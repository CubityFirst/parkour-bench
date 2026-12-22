import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';

export interface PlayerPhysicsState {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  grounded: boolean;
  sliding: boolean;
  wallRunning: boolean;
  wallRunSide: 'left' | 'right' | null;
  wallRunTimer: number;
  vaulting: boolean;
  vaultProgress: number;
  mantling: boolean;
  mantleProgress: number;
  mantleTarget: number;
  coyoteTime: number;
  jumpBuffered: boolean;
}

export class PlayerPhysics {
  state: PlayerPhysicsState;

  readonly WALK_SPEED = 6;
  readonly SPRINT_SPEED = 12;
  readonly SLIDE_SPEED = 14;
  readonly ACCELERATION = 50;
  readonly AIR_CONTROL = 0.3;
  readonly FRICTION = 10;
  readonly SLIDE_FRICTION = 2;
  readonly GRAVITY = 25;
  readonly JUMP_FORCE = 10;
  readonly WALL_RUN_GRAVITY = 5;
  readonly WALL_RUN_MAX_TIME = 1.5;
  readonly WALL_JUMP_FORCE = 12;
  readonly WALL_JUMP_AWAY = 8;
  readonly PLAYER_HEIGHT = 1.8;
  readonly SLIDE_HEIGHT = 0.9;
  readonly PLAYER_RADIUS = 0.3;
  readonly COYOTE_TIME = 0.15;
  readonly JUMP_BUFFER_TIME = 0.1;
  readonly VAULT_DURATION = 0.3;
  readonly MANTLE_DURATION = 0.4;

  private collisionWorld: CollisionWorld;
  private tempVec = new THREE.Vector3();
  private jumpBufferTimer = 0;

  constructor(collisionWorld: CollisionWorld) {
    this.collisionWorld = collisionWorld;
    this.state = this.createInitialState();
  }

  createInitialState(): PlayerPhysicsState {
    return {
      position: new THREE.Vector3(0, 5, 0),
      velocity: new THREE.Vector3(),
      grounded: false,
      sliding: false,
      wallRunning: false,
      wallRunSide: null,
      wallRunTimer: 0,
      vaulting: false,
      vaultProgress: 0,
      mantling: false,
      mantleProgress: 0,
      mantleTarget: 0,
      coyoteTime: 0,
      jumpBuffered: false,
    };
  }

  reset(position: THREE.Vector3): void {
    this.state = this.createInitialState();
    this.state.position.copy(position);
  }

  getCurrentHeight(): number {
    return this.state.sliding ? this.SLIDE_HEIGHT : this.PLAYER_HEIGHT;
  }

  update(
    dt: number,
    input: { forward: number; right: number; sprint: boolean; jump: boolean; slide: boolean; vault: boolean },
    cameraYaw: number
  ): void {
    const state = this.state;

    if (state.vaulting) {
      this.updateVault(dt);
      return;
    }

    if (state.mantling) {
      this.updateMantle(dt);
      return;
    }

    const forward = new THREE.Vector3(
      Math.sin(cameraYaw),
      0,
      Math.cos(cameraYaw)
    );
    const right = new THREE.Vector3(
      Math.cos(cameraYaw),
      0,
      -Math.sin(cameraYaw)
    );

    const moveDir = this.tempVec.set(0, 0, 0);
    moveDir.addScaledVector(forward, input.forward);
    moveDir.addScaledVector(right, input.right);
    if (moveDir.length() > 0) moveDir.normalize();

    const targetSpeed = input.sprint ? this.SPRINT_SPEED : this.WALK_SPEED;

    if (state.wallRunning) {
      this.updateWallRun(dt, input, moveDir);
    } else if (state.grounded) {
      this.updateGroundMovement(dt, input, moveDir, targetSpeed);
    } else {
      this.updateAirMovement(dt, input, moveDir, targetSpeed);
    }

    state.position.add(this.tempVec.copy(state.velocity).multiplyScalar(dt));

    const height = this.getCurrentHeight();
    const collision = this.collisionWorld.checkCollision(
      state.position,
      this.PLAYER_RADIUS,
      height
    );

    state.position.add(collision.correction);

    if (collision.correction.y > 0) {
      if (state.velocity.y < 0) state.velocity.y = 0;
      state.grounded = true;
      state.coyoteTime = this.COYOTE_TIME;
      state.wallRunning = false;
      state.wallRunTimer = 0;
    } else {
      if (state.grounded && !collision.grounded) {
        state.coyoteTime -= dt;
        if (state.coyoteTime <= 0) {
          state.grounded = false;
        }
      }
    }

    if (collision.ceiling && state.velocity.y > 0) {
      state.velocity.y = 0;
    }

    if (collision.correction.x !== 0) state.velocity.x *= 0.5;
    if (collision.correction.z !== 0) state.velocity.z *= 0.5;

    if (state.jumpBuffered) {
      this.jumpBufferTimer -= dt;
      if (this.jumpBufferTimer <= 0) {
        state.jumpBuffered = false;
      }
    }

    if (input.jump && !state.grounded && !state.wallRunning) {
      state.jumpBuffered = true;
      this.jumpBufferTimer = this.JUMP_BUFFER_TIME;
    }

    if ((input.jump || state.jumpBuffered) && (state.grounded || state.coyoteTime > 0)) {
      this.jump();
    }

    if (state.position.y < -50) {
      state.position.set(0, 10, 0);
      state.velocity.set(0, 0, 0);
    }
  }

  private updateGroundMovement(
    dt: number,
    input: { forward: number; right: number; sprint: boolean; slide: boolean },
    moveDir: THREE.Vector3,
    targetSpeed: number
  ): void {
    const state = this.state;
    const speed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2);

    if (input.slide && speed > this.WALK_SPEED && !state.sliding) {
      state.sliding = true;
      const slideDir = this.tempVec.set(state.velocity.x, 0, state.velocity.z).normalize();
      state.velocity.x = slideDir.x * Math.max(speed, this.SLIDE_SPEED);
      state.velocity.z = slideDir.z * Math.max(speed, this.SLIDE_SPEED);
    }

    if (state.sliding) {
      state.velocity.x -= state.velocity.x * this.SLIDE_FRICTION * dt;
      state.velocity.z -= state.velocity.z * this.SLIDE_FRICTION * dt;

      const slideSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2);
      if (slideSpeed < this.WALK_SPEED * 0.5 || !input.slide) {
        state.sliding = false;
      }
    } else {
      const targetVelX = moveDir.x * targetSpeed;
      const targetVelZ = moveDir.z * targetSpeed;

      state.velocity.x += (targetVelX - state.velocity.x) * Math.min(1, this.ACCELERATION * dt);
      state.velocity.z += (targetVelZ - state.velocity.z) * Math.min(1, this.ACCELERATION * dt);

      if (moveDir.length() < 0.1) {
        state.velocity.x -= state.velocity.x * this.FRICTION * dt;
        state.velocity.z -= state.velocity.z * this.FRICTION * dt;
      }
    }
  }

  private updateAirMovement(
    dt: number,
    _input: { forward: number; right: number; sprint: boolean },
    moveDir: THREE.Vector3,
    targetSpeed: number
  ): void {
    const state = this.state;

    state.velocity.y -= this.GRAVITY * dt;

    state.velocity.x += moveDir.x * this.ACCELERATION * this.AIR_CONTROL * dt;
    state.velocity.z += moveDir.z * this.ACCELERATION * this.AIR_CONTROL * dt;

    const hSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2);
    if (hSpeed > targetSpeed) {
      state.velocity.x *= targetSpeed / hSpeed;
      state.velocity.z *= targetSpeed / hSpeed;
    }

    const wallInfo = this.collisionWorld.findWallRunSurface(
      state.position,
      state.velocity,
      this.PLAYER_HEIGHT
    );

    if (wallInfo && hSpeed > this.WALK_SPEED && state.velocity.y < 5) {
      state.wallRunning = true;
      state.wallRunSide = wallInfo.side;
      state.wallRunTimer = 0;
      state.velocity.y = Math.max(state.velocity.y, 2);
    }

    state.sliding = false;
  }

  private updateWallRun(
    dt: number,
    input: { forward: number; jump: boolean },
    _moveDir: THREE.Vector3
  ): void {
    const state = this.state;

    state.wallRunTimer += dt;

    if (state.wallRunTimer > this.WALL_RUN_MAX_TIME) {
      state.wallRunning = false;
      return;
    }

    state.velocity.y -= this.WALL_RUN_GRAVITY * dt;

    const wallInfo = this.collisionWorld.findWallRunSurface(
      state.position,
      state.velocity,
      this.PLAYER_HEIGHT
    );

    if (!wallInfo) {
      state.wallRunning = false;
      return;
    }

    if (input.jump) {
      state.velocity.y = this.WALL_JUMP_FORCE;
      state.velocity.x += wallInfo.normal.x * this.WALL_JUMP_AWAY;
      state.velocity.z += wallInfo.normal.z * this.WALL_JUMP_AWAY;
      state.wallRunning = false;
      state.grounded = false;
    }
  }

  private jump(): void {
    const state = this.state;

    if (state.sliding) {
      state.sliding = false;
      state.velocity.y = this.JUMP_FORCE * 0.8;
    } else {
      state.velocity.y = this.JUMP_FORCE;
    }

    state.grounded = false;
    state.coyoteTime = 0;
    state.jumpBuffered = false;
  }

  startVault(targetY: number): void {
    this.state.vaulting = true;
    this.state.vaultProgress = 0;
    this.state.mantleTarget = targetY + 0.5;
  }

  private updateVault(dt: number): void {
    const state = this.state;
    state.vaultProgress += dt / this.VAULT_DURATION;

    if (state.vaultProgress >= 1) {
      state.vaulting = false;
      state.vaultProgress = 0;
      state.position.y = state.mantleTarget;
      state.velocity.y = 0;
    } else {
      const t = state.vaultProgress;
      const arc = Math.sin(t * Math.PI);
      state.position.y = THREE.MathUtils.lerp(
        state.position.y,
        state.mantleTarget,
        t
      ) + arc * 0.5;

      const hSpeed = Math.sqrt(state.velocity.x ** 2 + state.velocity.z ** 2);
      state.position.x += (state.velocity.x / hSpeed) * this.SPRINT_SPEED * dt * 0.5;
      state.position.z += (state.velocity.z / hSpeed) * this.SPRINT_SPEED * dt * 0.5;
    }
  }

  startMantle(targetY: number): void {
    this.state.mantling = true;
    this.state.mantleProgress = 0;
    this.state.mantleTarget = targetY;
  }

  private updateMantle(dt: number): void {
    const state = this.state;
    state.mantleProgress += dt / this.MANTLE_DURATION;

    if (state.mantleProgress >= 1) {
      state.mantling = false;
      state.mantleProgress = 0;
      state.position.y = state.mantleTarget;
      state.velocity.set(0, 0, 0);
      state.grounded = true;
    } else {
      state.position.y = THREE.MathUtils.lerp(
        state.position.y,
        state.mantleTarget,
        state.mantleProgress
      );
    }
  }
}
