import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { ParkourSystem, MoveState, GameEvent } from './ParkourSystem';
import { Input } from '../input/Input';
import {
  PHYS,
  accelerate,
  applyFriction,
  horizontalSpeed,
} from './PlayerPhysics';

/**
 * Owns the player's physical state and drives the fixed-timestep movement
 * update. Delegates special moves to the ParkourSystem and camera feel to the
 * FirstPersonCamera.
 */
export class PlayerController {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  grounded = false;
  state: MoveState = 'air';
  height = PHYS.standHeight;
  eyeHeight = PHYS.standEye;

  parkour: ParkourSystem;

  private coyote = 0;
  private jumpBuffer = 0;
  private jumpHeld = false;
  private prevVelY = 0;
  private spawnYaw = 0;

  // simple first-person arms
  arms: THREE.Group;
  private armPhase = 0;

  constructor(
    private world: CollisionWorld,
    public cam: FirstPersonCamera,
    private emit: (e: GameEvent) => void
  ) {
    this.parkour = new ParkourSystem(world, cam, emit);
    this.arms = this.buildArms();
    cam.camera.add(this.arms);
  }

  respawn(pos: THREE.Vector3, yaw: number) {
    this.pos.copy(pos);
    this.vel.set(0, 0, 0);
    this.grounded = false;
    this.state = 'air';
    this.height = PHYS.standHeight;
    this.eyeHeight = PHYS.standEye;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.jumpHeld = false;
    this.spawnYaw = yaw;
    this.cam.setYawPitch(yaw, 0);
    this.parkour.reset();
  }

  /** Fixed-timestep physics update. */
  update(dt: number, input: Input) {
    this.parkour.tickTimers(dt);
    this.coyote -= dt;
    this.jumpBuffer -= dt;
    if (input.jumpPressed) this.jumpBuffer = PHYS.jumpBuffer;

    // 1. Scripted moves run exclusively.
    if (this.state === 'vault' || this.state === 'mantle') {
      this.parkour.updateLerp(this, dt);
      this.postUpdate(dt, input);
      return;
    }

    // 2. Attempt to begin a scripted move.
    if (this.parkour.tryVault(this, input)) {
      this.postUpdate(dt, input);
      return;
    }
    if (this.parkour.tryMantle(this, input)) {
      this.postUpdate(dt, input);
      return;
    }

    // 3. Wall run.
    if (this.state === 'air') this.parkour.tryWallRun(this, input);
    if (this.state === 'wallrun') {
      const cont = this.parkour.updateWallRun(this, input, dt);
      this.resolveHeight(dt);
      this.integrate(dt);
      if (!cont && this.state === 'wallrun') this.state = this.grounded ? 'ground' : 'air';
      this.postUpdate(dt, input);
      return;
    }

    // 4. Slide.
    if (input.slidePressed && this.state === 'ground') this.parkour.tryStartSlide(this);
    if (this.state === 'slide') this.parkour.updateSlide(this, input, dt);

    // 5. Normal locomotion (ground / air / slide).
    this.locomotion(dt, input);
    this.resolveHeight(dt);
    this.integrate(dt);
    this.postUpdate(dt, input);
  }

  private locomotion(dt: number, input: Input) {
    const fwd = this.cam.getForward(new THREE.Vector3());
    const right = this.cam.getRight(new THREE.Vector3());
    const wish = new THREE.Vector3();
    if (input.forward) wish.add(fwd);
    if (input.back) wish.sub(fwd);
    if (input.right) wish.add(right);
    if (input.left) wish.sub(right);
    const hasInput = wish.lengthSq() > 0.001;
    if (hasInput) wish.normalize();

    const sliding = this.state === 'slide';
    const onGround = this.grounded && this.state !== 'air';

    if (onGround && !sliding) {
      if (hasInput) {
        const wishSpeed = input.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed;
        applyFriction(this.vel, PHYS.friction * 0.4, dt);
        accelerate(this.vel, wish, wishSpeed, PHYS.groundAccel, dt);
      } else {
        applyFriction(this.vel, PHYS.friction, dt);
      }
    } else if (sliding) {
      // light steering only
      if (hasInput) accelerate(this.vel, wish, PHYS.sprintSpeed, 10, dt);
    } else {
      // airborne: limited air control
      if (hasInput) {
        const airWish = input.sprint ? PHYS.sprintSpeed : PHYS.walkSpeed;
        accelerate(this.vel, wish, airWish, PHYS.airAccel, dt);
      }
    }

    // Jump (including jump-out-of-slide).
    const canJump = this.grounded || this.coyote > 0;
    if (this.jumpBuffer > 0 && canJump) {
      if (sliding) this.state = 'air';
      this.vel.y = PHYS.jumpSpeed;
      this.grounded = false;
      this.coyote = 0;
      this.jumpBuffer = 0;
      this.jumpHeld = true;
      this.state = 'air';
      this.emit('jump');
    }
    // Variable jump height.
    if (this.jumpHeld && !input.jump && this.vel.y > 0) {
      this.vel.y *= PHYS.jumpCut;
      this.jumpHeld = false;
    }
    if (this.vel.y <= 0) this.jumpHeld = false;
  }

  private resolveHeight(dt: number) {
    const targetH = this.state === 'slide' ? PHYS.slideHeight : PHYS.standHeight;
    const targetEye = this.state === 'slide' ? PHYS.slideEye : PHYS.standEye;
    this.height = targetH; // collision uses the target immediately (robust)
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 14);
  }

  private integrate(dt: number) {
    this.prevVelY = this.vel.y;
    if (this.state !== 'wallrun') {
      this.vel.y -= PHYS.gravity * dt;
    }

    const wasGrounded = this.grounded;
    const res = this.world.moveAndCollide(
      this.pos,
      this.vel,
      PHYS.radius,
      this.height,
      dt
    );

    this.grounded = res.grounded;
    if (this.grounded) {
      this.coyote = PHYS.coyoteTime;
      if (this.state === 'air') this.state = 'ground';
      if (!wasGrounded) {
        const impact = Math.max(0, -this.prevVelY);
        if (impact > 2) {
          this.cam.triggerLand(Math.min(0.32, impact * 0.022));
          this.emit('land');
        }
      }
    } else if (this.state === 'ground') {
      // walked off an edge
      this.state = 'air';
    }
  }

  private postUpdate(dt: number, input: Input) {
    // Smooth eye follows even during scripted moves.
    const targetEye = this.state === 'slide' ? PHYS.slideEye : PHYS.standEye;
    this.eyeHeight += (targetEye - this.eyeHeight) * Math.min(1, dt * 14);

    const speed = horizontalSpeed(this.vel);
    const strafe =
      (input.right ? 1 : 0) - (input.left ? 1 : 0);
    const eye = new THREE.Vector3(this.pos.x, this.pos.y + this.eyeHeight, this.pos.z);
    this.cam.update({
      eye,
      speed,
      maxSpeed: PHYS.sprintSpeed,
      grounded: this.grounded,
      moving: speed > 1.2 && (input.forward || input.back || input.left || input.right),
      strafe,
      wallSide: this.state === 'wallrun' ? this.parkour.wallSide : 0,
      reducedMotion: this.reducedMotion,
      dt,
      landImpulse: 0,
    });
    this.animateArms(dt, speed);
  }

  reducedMotion = false;

  get speed(): number {
    return horizontalSpeed(this.vel);
  }
  get moveState(): MoveState {
    return this.state;
  }

  // ---------------- first-person arms ----------------
  private buildArms(): THREE.Group {
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0xf2f4f7, roughness: 0.8 });
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 });
    const mkArm = (side: number) => {
      const arm = new THREE.Group();
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.4), sleeve);
      upper.position.set(0, 0, -0.2);
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.14), mat);
      hand.position.set(0, 0, -0.45);
      arm.add(upper, hand);
      arm.position.set(side * 0.22, -0.26, -0.3);
      arm.rotation.x = -0.25;
      return arm;
    };
    this.armL = mkArm(-1);
    this.armR = mkArm(1);
    g.add(this.armL, this.armR);
    g.visible = true;
    return g;
  }
  private armL!: THREE.Group;
  private armR!: THREE.Group;

  private animateArms(dt: number, speed: number) {
    if (this.reducedMotion) {
      this.armL.position.z = -0.3;
      this.armR.position.z = -0.3;
      return;
    }
    const frac = Math.min(1, speed / PHYS.sprintSpeed);
    this.armPhase += dt * (8 + frac * 6);
    const swing = Math.sin(this.armPhase) * 0.12 * frac;
    this.armL.position.z = -0.3 + swing;
    this.armR.position.z = -0.3 - swing;
    this.armL.position.y = -0.26 - Math.abs(swing) * 0.4;
    this.armR.position.y = -0.26 - Math.abs(swing) * 0.4;
    // pump arms forward in a wall run
    const wr = this.state === 'wallrun' ? 0.12 : 0;
    this.armL.position.x = -0.22 - wr;
    this.armR.position.x = 0.22 + wr;
  }
}
