import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { FirstPersonCamera } from './FirstPersonCamera';
import { PHYS, horizontalSpeed } from './PlayerPhysics';
import { Input } from '../input/Input';

export type MoveState = 'ground' | 'air' | 'slide' | 'wallrun' | 'mantle' | 'vault';

/** The subset of the player the parkour system reads and mutates. */
export interface ParkourBody {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  grounded: boolean;
  state: MoveState;
  height: number;
  eyeHeight: number;
}

export type GameEvent =
  | 'jump'
  | 'land'
  | 'slide'
  | 'wallrun'
  | 'walljump'
  | 'vault'
  | 'mantle';

/**
 * Parkour state machine: slide, wall-run, vault and ledge-mantle.
 * Each move manages its own entry/exit and timers; the PlayerController
 * calls these in priority order every physics step.
 */
export class ParkourSystem {
  // slide
  slideTime = 0;
  // wall run
  wallSide = 0; // -1 left, +1 right, 0 none
  wallNormal = new THREE.Vector3();
  wallRunTime = 0;
  wallCooldown = 0;
  // mantle / vault (scripted lerps)
  private lerpFrom = new THREE.Vector3();
  private lerpTo = new THREE.Vector3();
  private lerpT = 0;
  private lerpDur = 0;

  constructor(
    private world: CollisionWorld,
    private cam: FirstPersonCamera,
    private emit: (e: GameEvent) => void
  ) {}

  reset() {
    this.slideTime = 0;
    this.wallSide = 0;
    this.wallRunTime = 0;
    this.wallCooldown = 0;
    this.lerpT = 0;
    this.lerpDur = 0;
  }

  // ---------------- SLIDE ----------------
  tryStartSlide(b: ParkourBody): boolean {
    if (b.state !== 'ground' || !b.grounded) return false;
    if (horizontalSpeed(b.vel) < PHYS.walkSpeed * 0.8) return false;
    b.state = 'slide';
    this.slideTime = 0;
    // momentum boost in the current travel direction
    const sp = horizontalSpeed(b.vel);
    if (sp > 0.01) {
      const boost = (sp + PHYS.slideBoost) / sp;
      b.vel.x *= boost;
      b.vel.z *= boost;
    }
    this.emit('slide');
    return true;
  }

  updateSlide(b: ParkourBody, input: Input, dt: number): boolean {
    if (b.state !== 'slide') return false;
    this.slideTime += dt;

    // gentle friction
    const speed = horizontalSpeed(b.vel);
    const drop = PHYS.slideFriction * dt;
    const ns = Math.max(0, speed - drop);
    if (speed > 0.01) {
      const s = ns / speed;
      b.vel.x *= s;
      b.vel.z *= s;
    }

    const wantUp =
      !input.slide ||
      ns < PHYS.slideMinSpeed ||
      this.slideTime > PHYS.slideMaxTime ||
      !b.grounded;

    if (wantUp) {
      // only stand if there's headroom
      const standProbe = b.pos.clone();
      if (!this.world.blocked(standProbe, PHYS.radius, PHYS.standHeight)) {
        b.state = b.grounded ? 'ground' : 'air';
        return false;
      }
    }
    return true;
  }

  // ---------------- WALL RUN ----------------
  tryWallRun(b: ParkourBody, input: Input): boolean {
    if (b.state !== 'air') return false;
    if (this.wallCooldown > 0) return false;
    if (b.grounded) return false;
    if (horizontalSpeed(b.vel) < PHYS.wallRunMinSpeed) return false;
    if (b.vel.y < -9) return false; // falling too fast to catch a wall

    const right = this.cam.getRight(new THREE.Vector3());
    const left = right.clone().multiplyScalar(-1);
    const reach = PHYS.radius + 0.35;

    const rHit = this.world.probeWall(b.pos, right, b.eyeHeight, reach);
    if (rHit) {
      this.enterWallRun(b, 1, rHit.normal);
      return true;
    }
    const lHit = this.world.probeWall(b.pos, left, b.eyeHeight, reach);
    if (lHit) {
      this.enterWallRun(b, -1, lHit.normal);
      return true;
    }
    return false;
  }

  private enterWallRun(b: ParkourBody, side: number, normal: THREE.Vector3) {
    b.state = 'wallrun';
    this.wallSide = side;
    this.wallNormal.copy(normal);
    this.wallRunTime = 0;
    if (b.vel.y < 0) b.vel.y *= 0.3; // soften downward momentum
    this.emit('wallrun');
  }

  updateWallRun(b: ParkourBody, input: Input, dt: number): boolean {
    if (b.state !== 'wallrun') return false;
    this.wallRunTime += dt;

    // Wall jump
    if (input.jumpPressed) {
      b.vel.y = PHYS.wallJumpUp;
      b.vel.x += this.wallNormal.x * PHYS.wallJumpOut;
      b.vel.z += this.wallNormal.z * PHYS.wallJumpOut;
      this.exitWallRun(b);
      this.emit('walljump');
      return false;
    }

    // Reduced gravity
    b.vel.y -= PHYS.wallRunGravity * dt;
    if (b.vel.y < -3) b.vel.y = -3;

    // Keep forward momentum along the wall (tangent) + stick inward
    const tangent = new THREE.Vector3(-this.wallNormal.z, 0, this.wallNormal.x);
    // choose tangent facing current travel
    if (b.vel.x * tangent.x + b.vel.z * tangent.z < 0) tangent.multiplyScalar(-1);
    const target = PHYS.wallRunSpeed;
    b.vel.x = tangent.x * target - this.wallNormal.x * PHYS.wallRunStick;
    b.vel.z = tangent.z * target - this.wallNormal.z * PHYS.wallRunStick;

    // Exit conditions
    const right = this.cam.getRight(new THREE.Vector3());
    const probeDir = right.clone().multiplyScalar(this.wallSide);
    const still = this.world.probeWall(b.pos, probeDir, b.eyeHeight, PHYS.radius + 0.5);
    if (
      !still ||
      this.wallRunTime > PHYS.wallRunMaxTime ||
      b.grounded
    ) {
      this.exitWallRun(b);
      return false;
    }
    return true;
  }

  private exitWallRun(b: ParkourBody) {
    b.state = b.grounded ? 'ground' : 'air';
    this.wallSide = 0;
    this.wallCooldown = 0.25;
  }

  // ---------------- VAULT ----------------
  tryVault(b: ParkourBody, input: Input): boolean {
    if (b.state !== 'ground' && b.state !== 'air') return false;
    if (!input.vaultPressed) return false;
    const fwd = this.cam.getForward(new THREE.Vector3());
    const obstacle = this.world.probeVault(b.pos, fwd, PHYS.radius, PHYS.radius + 0.6);
    if (!obstacle) return false;
    // land just beyond the obstacle, on top
    const landX = obstacle.max.x * 0.5 + obstacle.min.x * 0.5 + fwd.x * 1.2;
    const landZ = obstacle.max.z * 0.5 + obstacle.min.z * 0.5 + fwd.z * 1.2;
    const to = new THREE.Vector3(b.pos.x + fwd.x * 1.6, obstacle.max.y + 0.02, b.pos.z + fwd.z * 1.6);
    // sanity: if blocked at destination, fall back to top-of-obstacle
    if (this.world.blocked(to, PHYS.radius, PHYS.standHeight)) {
      to.set(landX, obstacle.max.y + 0.02, landZ);
    }
    this.startLerp(b, to, PHYS.vaultTime, 'vault');
    this.cam.triggerLand(0.12);
    this.emit('vault');
    return true;
  }

  // ---------------- MANTLE ----------------
  tryMantle(b: ParkourBody, input: Input): boolean {
    if (b.state !== 'air') return false;
    if (b.vel.y > 1) return false; // only when near apex / falling
    const fwd = this.cam.getForward(new THREE.Vector3());
    // must be pressing toward the ledge
    const pushing = b.vel.x * fwd.x + b.vel.z * fwd.z > 0.5 || input.forward;
    if (!pushing) return false;
    const topY = this.world.probeLedge(b.pos, fwd, PHYS.radius, PHYS.standHeight, PHYS.radius + 0.4);
    if (topY === null) return false;
    const to = new THREE.Vector3(b.pos.x + fwd.x * 0.9, topY, b.pos.z + fwd.z * 0.9);
    if (this.world.blocked(to, PHYS.radius, PHYS.standHeight)) return false;
    this.startLerp(b, to, PHYS.mantleTime, 'mantle');
    this.emit('mantle');
    return true;
  }

  // ---------------- scripted lerp (vault/mantle) ----------------
  private startLerp(b: ParkourBody, to: THREE.Vector3, dur: number, kind: 'vault' | 'mantle') {
    this.lerpFrom.copy(b.pos);
    this.lerpTo.copy(to);
    this.lerpT = 0;
    this.lerpDur = dur;
    b.state = kind;
    b.vel.y = 0;
  }

  updateLerp(b: ParkourBody, dt: number): boolean {
    if (b.state !== 'vault' && b.state !== 'mantle') return false;
    this.lerpT += dt / this.lerpDur;
    const t = Math.min(1, this.lerpT);
    const ease = t * t * (3 - 2 * t); // smoothstep
    b.pos.lerpVectors(this.lerpFrom, this.lerpTo, ease);
    // slight arc hop on vault
    if (b.state === 'vault') {
      b.pos.y += Math.sin(t * Math.PI) * 0.25;
    }
    if (t >= 1) {
      // preserve a bit of forward momentum
      const fwd = this.cam.getForward(new THREE.Vector3());
      const sp = Math.max(horizontalSpeed(b.vel), PHYS.walkSpeed);
      b.vel.x = fwd.x * sp * 0.9;
      b.vel.z = fwd.z * sp * 0.9;
      b.vel.y = 0;
      b.state = 'air';
      return false;
    }
    return true;
  }

  tickTimers(dt: number) {
    if (this.wallCooldown > 0) this.wallCooldown -= dt;
  }
}
