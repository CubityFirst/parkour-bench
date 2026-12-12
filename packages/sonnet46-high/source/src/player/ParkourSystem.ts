import * as THREE from 'three';
import { PlayerPhysics } from './PlayerPhysics';
import { CollisionWorld } from '../world/CollisionWorld';
import { AudioManager } from '../audio/AudioManager';

export type ParkourState = 'normal' | 'wallrun_left' | 'wallrun_right' | 'sliding' | 'vaulting' | 'mantling';

export class ParkourSystem {
  state: ParkourState = 'normal';

  private wallRunTimer = 0;
  private wallRunMaxTime = 1.8;
  private wallRunCooldown = 0;
  private slideTimer = 0;
  private vaultTimer = 0;
  private vaultStart = new THREE.Vector3();
  private vaultEnd = new THREE.Vector3();
  private mantleTimer = 0;
  private mantleEnd = new THREE.Vector3();

  private physics: PlayerPhysics;
  private world: CollisionWorld;
  private audio: AudioManager;

  constructor(physics: PlayerPhysics, world: CollisionWorld, audio: AudioManager) {
    this.physics = physics;
    this.world = world;
    this.audio = audio;
  }

  get isWallRunning() { return this.state === 'wallrun_left' || this.state === 'wallrun_right'; }
  get isSliding() { return this.state === 'sliding'; }
  get isVaulting() { return this.state === 'vaulting'; }
  get isMantling() { return this.state === 'mantling'; }

  get wallRunSide(): number {
    if (this.state === 'wallrun_left') return -1;
    if (this.state === 'wallrun_right') return 1;
    return 0;
  }

  update(dt: number, onGround: boolean, _keys: Set<string>, forward: THREE.Vector3,
         speed: number, jumpPressed: boolean, slidePressed: boolean, vaultPressed: boolean): void {

    this.wallRunCooldown = Math.max(0, this.wallRunCooldown - dt);

    if (this.state === 'vaulting') {
      this.updateVault(dt);
      return;
    }
    if (this.state === 'mantling') {
      this.updateMantle(dt);
      return;
    }

    // Sliding
    if (onGround && slidePressed && this.state === 'normal' && speed > 3) {
      this.startSlide();
    }
    if (this.state === 'sliding') {
      this.updateSlide(dt, onGround, jumpPressed);
    }

    // Wall running
    if (!onGround && this.state === 'normal' && speed > 4 && this.wallRunCooldown === 0) {
      this.tryWallRun(forward);
    }
    if (this.isWallRunning) {
      this.updateWallRun(dt, onGround, forward, jumpPressed);
    }

    // Vault check
    if (vaultPressed && onGround && this.state === 'normal') {
      this.tryVault(forward);
    }

    // Mantle check: when just below ledge while jumping upward
    if (!onGround && this.physics.vel.y > -1 && this.state === 'normal') {
      this.tryMantle(forward);
    }
  }

  private startSlide() {
    this.state = 'sliding';
    this.physics.isSliding = true;
    this.slideTimer = 0.6;
    // Boost into slide
    const h = new THREE.Vector3(this.physics.vel.x, 0, this.physics.vel.z);
    if (h.length() > 1) {
      h.normalize().multiplyScalar(Math.max(h.length() * 1.2, 7));
      this.physics.vel.x = h.x;
      this.physics.vel.z = h.z;
    }
    this.audio.slide();
  }

  private updateSlide(dt: number, onGround: boolean, jumpPressed: boolean) {
    this.slideTimer -= dt;
    // Friction
    const friction = 0.92;
    this.physics.vel.x *= Math.pow(friction, dt * 60);
    this.physics.vel.z *= Math.pow(friction, dt * 60);

    if (jumpPressed && onGround) {
      this.endSlide();
      this.physics.doJump(9);
      this.audio.jump();
      return;
    }

    const stillMoving = Math.abs(this.physics.vel.x) + Math.abs(this.physics.vel.z) > 1;
    if (this.slideTimer <= 0 || !stillMoving || !onGround) {
      this.endSlide();
    }
  }

  private endSlide() {
    // Check head clearance before standing
    const headCheck = this.physics.pos.clone();
    headCheck.y += 0.9;
    const he = new THREE.Vector3(0.35, 0.5, 0.35);
    for (const box of this.world.boxes) {
      if (box.isTrigger) continue;
      const bMin = box.min;
      const bMax = box.max;
      const pMin = headCheck.clone().sub(he);
      const pMax = headCheck.clone().add(he);
      if (pMax.x > bMin.x && pMin.x < bMax.x && pMax.y > bMin.y && pMin.y < bMax.y && pMax.z > bMin.z && pMin.z < bMax.z) {
        // blocked, stay sliding
        this.slideTimer = 0.1;
        return;
      }
    }
    this.state = 'normal';
    this.physics.isSliding = false;
  }

  private tryWallRun(forward: THREE.Vector3) {
    const leftWall = this.world.checkWall(this.physics.pos, this.physics.standingHalf, 'left', forward);
    const rightWall = this.world.checkWall(this.physics.pos, this.physics.standingHalf, 'right', forward);
    if (leftWall) {
      this.state = 'wallrun_left';
      this.wallRunTimer = this.wallRunMaxTime;
      this.physics.vel.y = Math.max(this.physics.vel.y, 2);
    } else if (rightWall) {
      this.state = 'wallrun_right';
      this.wallRunTimer = this.wallRunMaxTime;
      this.physics.vel.y = Math.max(this.physics.vel.y, 2);
    }
  }

  private updateWallRun(dt: number, onGround: boolean, forward: THREE.Vector3, jumpPressed: boolean) {
    this.wallRunTimer -= dt;

    // Check wall still present
    const side = this.state === 'wallrun_left' ? 'left' : 'right';
    const wall = this.world.checkWall(this.physics.pos, this.physics.standingHalf, side, forward);

    if (!wall || this.wallRunTimer <= 0 || onGround) {
      this.endWallRun();
      return;
    }

    // Reduced gravity during wall run
    this.physics.vel.y -= 4 * dt;
    this.physics.vel.y = Math.max(this.physics.vel.y, -2);

    // Push along forward on the wall
    const spd = Math.max(new THREE.Vector3(this.physics.vel.x, 0, this.physics.vel.z).length(), 5);
    this.physics.vel.x = forward.x * spd;
    this.physics.vel.z = forward.z * spd;

    if (jumpPressed) {
      this.endWallRun();
      // Jump away from wall
      const wallNormal = this.state === 'wallrun_left'
        ? new THREE.Vector3(-forward.z, 0, forward.x).normalize()
        : new THREE.Vector3(forward.z, 0, -forward.x).normalize();
      this.physics.vel.x += wallNormal.x * 5;
      this.physics.vel.z += wallNormal.z * 5;
      this.physics.vel.y = 10;
      this.wallRunCooldown = 0.5;
      this.audio.jump();
    }
  }

  private endWallRun() {
    this.state = 'normal';
  }

  private tryVault(forward: THREE.Vector3) {
    const box = this.world.checkVault(this.physics.pos, forward, this.physics.standingHalf);
    if (!box) return;
    this.state = 'vaulting';
    this.vaultTimer = 0.4;
    this.vaultStart.copy(this.physics.pos);
    this.vaultEnd.set(
      this.physics.pos.x + forward.x * 1.8,
      box.max.y + this.physics.standingHalf.y + 0.05,
      this.physics.pos.z + forward.z * 1.8
    );
    this.physics.vel.set(0, 0, 0);
    this.audio.jump();
  }

  private updateVault(dt: number) {
    this.vaultTimer -= dt;
    const t = 1 - Math.max(0, this.vaultTimer) / 0.4;
    const smooth = t * t * (3 - 2 * t);
    this.physics.pos.lerpVectors(this.vaultStart, this.vaultEnd, smooth);
    if (this.vaultTimer <= 0) {
      this.state = 'normal';
      this.physics.vel.set(
        (this.vaultEnd.x - this.vaultStart.x) / 0.4 * 0.5,
        0.5,
        (this.vaultEnd.z - this.vaultStart.z) / 0.4 * 0.5
      );
    }
  }

  private tryMantle(forward: THREE.Vector3) {
    const ledgeY = this.world.checkLedge(this.physics.pos, forward, this.physics.standingHalf);
    if (ledgeY === null) return;
    // Only mantle if we can reach with hands
    if (ledgeY > this.physics.pos.y + 1.2) return;
    this.state = 'mantling';
    this.mantleTimer = 0.5;
    this.mantleEnd.set(
      this.physics.pos.x + forward.x * 0.6,
      ledgeY,
      this.physics.pos.z + forward.z * 0.6
    );
    this.physics.vel.set(0, 0, 0);
  }

  private updateMantle(dt: number) {
    this.mantleTimer -= dt;
    this.physics.pos.lerp(this.mantleEnd, dt * 10);
    if (this.mantleTimer <= 0) {
      this.state = 'normal';
      this.physics.pos.copy(this.mantleEnd);
    }
  }

  reset() {
    this.state = 'normal';
    this.physics.isSliding = false;
    this.wallRunTimer = 0;
    this.wallRunCooldown = 0;
    this.slideTimer = 0;
    this.vaultTimer = 0;
    this.mantleTimer = 0;
  }
}
