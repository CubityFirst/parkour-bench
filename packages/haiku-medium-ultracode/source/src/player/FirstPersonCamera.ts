import * as THREE from 'three';
import { STAND_HEIGHT } from './PlayerPhysics';
import type { ClimbKind } from './ParkourSystem';
import type { Settings } from '../game/GameState';

/** Snapshot of the player the camera needs. Built once per frame by Game. */
export interface CameraFeed {
  x: number;
  y: number;
  z: number;
  height: number;
  speed: number;
  grounded: boolean;
  strafe: number;
  sliding: boolean;
  /** +1 wall on the right, -1 on the left, 0 none. */
  wallSide: number;
  climbKind: ClimbKind | null;
  climbProgress: number;
}

const BASE_FOV = 75;
const MAX_PITCH = 1.45;
const LOOK_SCALE = 0.0022;

/**
 * First-person camera: mouse look, eye height that follows crouching, head
 * bob, speed-based FOV, strafe and wall-run roll, landing and takeoff kicks,
 * and low-poly arms. Motion effects scale down when "reduced" camera motion is on.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  readonly arms: THREE.Group;
  yaw = 0;
  pitch = 0;

  private sensitivity = 1;
  private motion = 1;
  private eyeY = STAND_HEIGHT - 0.2;
  private bobPhase = 0;
  private bobAmount = 0;
  private roll = 0;
  private fov = BASE_FOV;
  private kickAmount = 0;
  private armLift = 0;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.05, 1200);
    this.camera.rotation.order = 'YXZ';
    this.arms = this.buildArms();
    this.camera.add(this.arms);
  }

  applySettings(settings: Settings): void {
    this.sensitivity = settings.sensitivity;
    this.motion = settings.reduceMotion ? 0.35 : 1;
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  look(dx: number, dy: number): void {
    const k = LOOK_SCALE * this.sensitivity;
    this.yaw -= dx * k;
    this.pitch = clamp(this.pitch - dy * k, -MAX_PITCH, MAX_PITCH);
  }

  /** Positive = landing dip, negative = takeoff lift. Decays on its own. */
  kick(amount: number): void {
    this.kickAmount = clamp(this.kickAmount + amount, -1, 1);
  }

  /** Places the eye at the feed position immediately (used on respawn). */
  snap(f: CameraFeed): void {
    this.eyeY = f.y + f.height - 0.2;
    this.roll = 0;
    this.kickAmount = 0;
    this.bobAmount = 0;
    this.update(0, f);
  }

  update(dt: number, f: CameraFeed): void {
    const m = this.motion;

    // Eye height follows the body's height, so sliding lowers the view smoothly.
    const eyeTarget = f.y + f.height - 0.2;
    this.eyeY += (eyeTarget - this.eyeY) * (1 - Math.exp(-14 * dt));

    const sprintness = clamp((f.speed - 6.5) / 4, 0, 1);

    // Head bob while walking or running on the ground.
    const moving = f.grounded && !f.sliding && f.speed > 0.8;
    const bobTarget = moving ? clamp(f.speed / 9, 0, 1) : 0;
    this.bobAmount += (bobTarget - this.bobAmount) * (1 - Math.exp(-8 * dt));
    if (moving) this.bobPhase += dt * (5 + f.speed * 0.9);
    const bobY = Math.sin(this.bobPhase * 2) * 0.03 * this.bobAmount * m;
    const bobX = Math.cos(this.bobPhase) * 0.02 * this.bobAmount * m;

    // Landing dip and takeoff lift decay back to zero.
    this.kickAmount *= Math.exp(-7 * dt);
    const kickY = -this.kickAmount * 0.12 * m;

    // Vault / mantle: camera lifts a little through the arc.
    const climbT = f.climbKind ? Math.sin(f.climbProgress * Math.PI) : 0;
    const climbLift = climbT * 0.07 * m;

    // Roll: lean into strafing and toward a wall while wall running.
    const rollTarget = (-f.strafe * 0.03 - f.wallSide * 0.06) * m;
    this.roll += (rollTarget - this.roll) * (1 - Math.exp(-10 * dt));

    // Speed-based FOV.
    const fovTarget = BASE_FOV + sprintness * 12 * m + (f.wallSide !== 0 ? 4 * m : 0);
    this.fov += (fovTarget - this.fov) * (1 - Math.exp(-4 * dt));
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    // Position: bob is applied along the camera's right vector.
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    this.camera.position.set(
      f.x + rightX * bobX,
      this.eyeY + bobY + kickY + climbLift,
      f.z + rightZ * bobX,
    );
    this.camera.rotation.set(this.pitch, this.yaw, this.roll);

    // Arms: rest at the bottom corners, raise forward during vaults, sway while sprinting.
    this.armLift += ((f.climbKind ? climbT : 0) - this.armLift) * (1 - Math.exp(-12 * dt));
    const sway = Math.sin(this.bobPhase * 2) * 0.012 * sprintness * this.bobAmount * m;
    this.arms.position.set(0, sway + this.armLift * 0.12 * m, -this.armLift * 0.1 * m);
    this.arms.rotation.x = -this.armLift * 0.7 * m;
  }

  private buildArms(): THREE.Group {
    const group = new THREE.Group();
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xf6f8fa, roughness: 0.85 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xe2b89a, roughness: 0.7 });
    const sleeveGeo = new THREE.BoxGeometry(0.11, 0.11, 0.42);
    const handGeo = new THREE.BoxGeometry(0.12, 0.1, 0.1);

    for (const side of [-1, 1]) {
      const arm = new THREE.Group();
      const sleeveMesh = new THREE.Mesh(sleeveGeo, sleeve);
      const hand = new THREE.Mesh(handGeo, skin);
      hand.position.set(0, 0, -0.26);
      arm.add(sleeveMesh, hand);
      arm.position.set(side * 0.24, -0.3, -0.42);
      arm.rotation.x = 0.25;
      group.add(arm);
    }
    return group;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, v));
}
