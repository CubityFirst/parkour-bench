import * as THREE from 'three';
import { Input } from '../game/Input';
import { CollisionWorld } from '../world/CollisionWorld';
import { ParkourSystem } from './ParkourSystem';
import {
  GRAVITY, JUMP_SPEED, PLAYER_RADIUS, SLIDING_HEIGHT, SPRINT_SPEED,
  STANDING_HEIGHT, WALK_SPEED,
} from './PlayerPhysics';

export class PlayerController {
  readonly position = new THREE.Vector3();
  readonly velocity = new THREE.Vector3();
  readonly parkour = new ParkourSystem();
  readonly radius = PLAYER_RADIUS;
  height = STANDING_HEIGHT;
  yaw = 0;
  grounded = false;
  sliding = false;
  topSpeed = 0;
  private coyote = 0;
  private jumpBuffer = 0;
  private strideDistance = 0;
  private wasGrounded = false;
  private readonly events: string[] = [];

  constructor(private readonly world: CollisionWorld) {}

  reset(spawn: THREE.Vector3, yaw = 0): void {
    this.position.copy(spawn);
    this.velocity.set(0, 0, 0);
    this.height = STANDING_HEIGHT;
    this.yaw = yaw;
    this.grounded = false;
    this.sliding = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.strideDistance = 0;
    this.wasGrounded = false;
    this.topSpeed = 0;
    this.parkour.reset();
    this.events.length = 0;
  }

  get speed(): number {
    return Math.hypot(this.velocity.x, this.velocity.z);
  }

  get action(): 'run' | 'slide' | 'vault' | 'mantle' | 'wallrun' | 'air' {
    if (this.parkour.action) return this.parkour.action.kind;
    if (this.parkour.wallRunning) return 'wallrun';
    if (this.sliding) return 'slide';
    if (!this.grounded) return 'air';
    return 'run';
  }

  drainEvents(): string[] {
    return [...this.events.splice(0), ...this.parkour.drainEvents()];
  }

  fixedUpdate(dt: number, input: Input): void {
    this.parkour.updateTimers(dt);
    this.topSpeed = Math.max(this.topSpeed, this.speed);
    this.wasGrounded = this.grounded;

    if (input.wasPressed('Space')) this.jumpBuffer = 0.145;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    if (this.parkour.action) {
      this.parkour.updateAction(this, dt);
      this.events.push(...this.parkour.drainEvents());
      return;
    }

    if (input.wasPressed('KeyE')) this.parkour.tryVault(this, this.world);
    if (this.parkour.action) return;

    if (this.grounded) this.coyote = 0.12;
    else this.coyote = Math.max(0, this.coyote - dt);

    const slideHeld = input.isDown('ControlLeft', 'ControlRight', 'KeyC');
    this.updateSlide(slideHeld, dt);

    if (this.jumpBuffer > 0) {
      if (this.parkour.wallRunning) {
        this.parkour.wallJump(this);
        this.jumpBuffer = 0;
      } else if (this.grounded || this.coyote > 0) {
        this.jump();
        this.jumpBuffer = 0;
      }
    }

    if (input.wasReleased('Space') && this.velocity.y > 0 && !this.parkour.wallRunning) {
      this.velocity.y *= 0.52;
    }

    if (!this.parkour.wallRunning && !this.grounded) this.parkour.detectWallRun(this, this.world);

    if (this.parkour.wallRunning) {
      this.parkour.updateWallRun(this, dt);
    } else {
      this.updateHorizontalMovement(dt, input);
      this.velocity.y -= GRAVITY * dt;
      if (this.grounded && this.velocity.y < -2) this.velocity.y = -2;
    }

    const impactSpeed = -this.velocity.y;
    const result = this.world.move(this.position, this.velocity, dt, this.radius, this.height);
    this.grounded = result.grounded;
    if (result.hitX && !this.parkour.wallRunning) this.sliding = this.sliding && this.height === SLIDING_HEIGHT;

    if (this.grounded) {
      this.parkour.resetAirWalls();
      if (!this.wasGrounded && impactSpeed > 3.2) {
        this.events.push(`land:${Math.min(1, impactSpeed / 12)}`);
      }
      if (this.parkour.wallRunning) this.parkour.endWallRun();
    }

    if (!this.grounded && !this.parkour.wallRunning) {
      if (this.parkour.detectWallRun(this, this.world)) {
        // Detection at the resolved position prevents tunnelling past a wall at sprint speed.
      } else if (this.velocity.y < 2.2) {
        this.parkour.tryMantle(this, this.world);
      }
    }

    this.updateFootsteps(dt);
    this.events.push(...this.parkour.drainEvents());
  }

  private updateHorizontalMovement(dt: number, input: Input): void {
    const x = Number(input.isDown('KeyD')) - Number(input.isDown('KeyA'));
    const z = Number(input.isDown('KeyW')) - Number(input.isDown('KeyS'));
    const forward = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const wish = forward.multiplyScalar(z).addScaledVector(right, x);
    if (wish.lengthSq() > 1) wish.normalize();

    if (this.sliding) {
      if (this.speed < 3 && this.grounded && wish.lengthSq() > 0.001) {
        // A stopped player under a low duct can still crawl out; never trap them in slide state.
        const crawlSpeed = Math.min(3, this.speed + 12 * dt);
        this.velocity.x = wish.x * crawlSpeed;
        this.velocity.z = wish.z * crawlSpeed;
        return;
      }
      const speed = Math.max(0, this.speed - (this.grounded ? 1.65 : 0.15) * dt);
      if (this.speed > 0.01) {
        const current = new THREE.Vector3(this.velocity.x, 0, this.velocity.z).normalize();
        current.addScaledVector(right, x * dt * 0.42).normalize();
        this.velocity.x = current.x * speed;
        this.velocity.z = current.z * speed;
      }
      return;
    }

    const sprinting = input.isDown('ShiftLeft', 'ShiftRight') && z > 0;
    const targetSpeed = sprinting ? SPRINT_SPEED : WALK_SPEED;
    const acceleration = this.grounded ? 47 : 12.5;

    if (wish.lengthSq() > 0.001) {
      const currentSpeed = this.velocity.x * wish.x + this.velocity.z * wish.z;
      const addSpeed = targetSpeed - currentSpeed;
      if (addSpeed > 0) {
        const accelerationSpeed = Math.min(addSpeed, acceleration * dt);
        this.velocity.x += wish.x * accelerationSpeed;
        this.velocity.z += wish.z * accelerationSpeed;
      }
      if (this.grounded && this.speed > targetSpeed) {
        const reduced = Math.max(targetSpeed, this.speed - 5.5 * dt);
        const scale = reduced / this.speed;
        this.velocity.x *= scale;
        this.velocity.z *= scale;
      }
    } else if (this.grounded) {
      const drag = Math.exp(-9.5 * dt);
      this.velocity.x *= drag;
      this.velocity.z *= drag;
    }
  }

  private updateSlide(held: boolean, dt: number): void {
    void dt;
    if (!this.sliding && held && this.grounded && this.speed > 5 && !this.parkour.wallRunning) {
      this.sliding = true;
      this.height = SLIDING_HEIGHT;
      const boosted = Math.min(SPRINT_SPEED * 1.1, this.speed + 0.65);
      if (this.speed > 0) {
        this.velocity.x *= boosted / this.speed;
        this.velocity.z *= boosted / this.speed;
      }
      this.events.push('slide');
    }

    if (!this.sliding) return;
    const wantsStand = !held || this.speed < 2.4;
    if (wantsStand && this.world.canOccupy(this.position, this.radius, STANDING_HEIGHT)) {
      this.sliding = false;
      this.height = STANDING_HEIGHT;
      this.events.push('stand');
    }
  }

  private jump(): void {
    if (this.sliding) {
      if (!this.world.canOccupy(this.position, this.radius, STANDING_HEIGHT)) return;
      this.sliding = false;
      this.height = STANDING_HEIGHT;
    }
    this.velocity.y = JUMP_SPEED;
    this.grounded = false;
    this.coyote = 0;
    this.events.push('jump');
  }

  private updateFootsteps(dt: number): void {
    if (!this.grounded || this.sliding || this.speed < 2) {
      this.strideDistance = 0;
      return;
    }
    this.strideDistance += this.speed * dt;
    const stride = this.speed > 9 ? 2.75 : 2.15;
    if (this.strideDistance >= stride) {
      this.strideDistance -= stride;
      this.events.push('step');
    }
  }
}
