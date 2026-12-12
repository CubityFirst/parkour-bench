import * as THREE from 'three';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics, PHYSICS, MoveInput } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';
import { AudioManager } from '../audio/AudioManager';

const WHITE_SLEEVE = new THREE.MeshStandardMaterial({ color: 0xf4f5f7, roughness: 0.75 });
const GLOVE = new THREE.MeshStandardMaterial({ color: 0xcf2318, roughness: 0.5 });
const SHOE = new THREE.MeshStandardMaterial({ color: 0x1d1f22, roughness: 0.6 });

/**
 * Glues raw input to physics/parkour/camera, and drives the small first-
 * person body (arms + feet) purely for visual feedback.
 */
export class PlayerController {
  physics: PlayerPhysics;
  parkour: ParkourSystem;
  camera: FirstPersonCamera;

  private keys = new Set<string>();
  private jumpEdge = false;
  private vaultEdge = false;

  private leftArm: THREE.Mesh;
  private rightArm: THREE.Mesh;
  private feetGroup: THREE.Group;
  private sprintPump = 0;

  constructor(
    private world: CollisionWorld,
    private audio: AudioManager,
    aspect: number,
    scene: THREE.Scene,
    spawnPos: THREE.Vector3,
    spawnYaw: number
  ) {
    this.physics = new PlayerPhysics(world, spawnPos);
    this.physics.yaw = spawnYaw;
    this.parkour = new ParkourSystem(world, this.physics);
    this.camera = new FirstPersonCamera(aspect);
    this.camera.yaw = spawnYaw;

    const armGeo = new THREE.BoxGeometry(0.1, 0.1, 0.42);
    const gloveGeo = new THREE.BoxGeometry(0.11, 0.1, 0.12);
    this.leftArm = new THREE.Mesh(armGeo, WHITE_SLEEVE);
    this.rightArm = new THREE.Mesh(armGeo, WHITE_SLEEVE);
    const leftGlove = new THREE.Mesh(gloveGeo, GLOVE);
    const rightGlove = new THREE.Mesh(gloveGeo, GLOVE);
    leftGlove.position.z = -0.27;
    rightGlove.position.z = -0.27;
    this.leftArm.add(leftGlove);
    this.rightArm.add(rightGlove);
    this.leftArm.position.set(-0.22, -0.32, -0.35);
    this.rightArm.position.set(0.22, -0.32, -0.35);
    this.leftArm.rotation.x = -0.15;
    this.rightArm.rotation.x = -0.15;
    this.camera.camera.add(this.leftArm);
    this.camera.camera.add(this.rightArm);

    this.feetGroup = new THREE.Group();
    const shoeGeo = new THREE.BoxGeometry(0.16, 0.12, 0.3);
    const leftShoe = new THREE.Mesh(shoeGeo, SHOE);
    const rightShoe = new THREE.Mesh(shoeGeo, SHOE);
    leftShoe.position.set(-0.15, 0.06, 0.05);
    rightShoe.position.set(0.15, 0.06, 0.05);
    this.feetGroup.add(leftShoe, rightShoe);
    scene.add(this.feetGroup);

    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  dispose() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Space') e.preventDefault();
    if (!this.keys.has(e.code) && e.code === 'Space') this.jumpEdge = true;
    if (!this.keys.has(e.code) && e.code === 'KeyE') this.vaultEdge = true;
    this.keys.add(e.code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  clearInput() {
    this.keys.clear();
    this.jumpEdge = false;
    this.vaultEdge = false;
  }

  handleMouseMove(dx: number, dy: number) {
    this.camera.handleMouseMove(dx, dy);
  }

  onResize(aspect: number) {
    this.camera.onResize(aspect);
  }

  reset(pos: THREE.Vector3, yaw: number) {
    this.physics.teleport(pos, yaw);
    this.camera.yaw = yaw;
    this.camera.pitch = 0;
    this.parkour.reset();
    this.clearInput();
  }

  fixedStep(dt: number) {
    this.physics.yaw = this.camera.yaw;

    const forward = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0);
    const strafe = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const slideHeld = this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
    const jumpHeld = this.keys.has('Space');
    const jumpPressed = this.jumpEdge;
    const vaultPressed = this.vaultEdge;
    this.jumpEdge = false;
    this.vaultEdge = false;

    const input: MoveInput = { forward, strafe, sprint, jumpPressed, jumpHeld, slideHeld, vaultPressed };

    this.parkour.preStep(dt, input);
    const justVaulted = this.parkour.events.vaultPulse >= 0.999;
    this.physics.fixedUpdate(dt, input);
    this.parkour.postStep(dt);

    const moving = this.physics.onGround && this.physics.horizontalSpeed > 1 && !this.physics.isSliding;
    this.audio.updateFootsteps(dt, moving, sprint && this.physics.horizontalSpeed > PHYSICS.WALK_SPEED + 0.5);
    const windT = THREE.MathUtils.clamp(
      (this.physics.horizontalSpeed - PHYSICS.WALK_SPEED) / (PHYSICS.SPRINT_SPEED - PHYSICS.WALK_SPEED),
      0,
      1
    );
    this.audio.setWindIntensity(windT);
    this.audio.setSlideIntensity(this.physics.isSliding ? 1 : 0);
    if (this.physics.takeoffEvent) this.audio.playJump();
    if (this.physics.landingImpact > 0.08) this.audio.playLand(this.physics.landingImpact > 0.55);
    if (justVaulted) this.audio.playVault();
  }

  /** Per-frame (not fixed-step) camera smoothing + body visualization. */
  updateVisuals(dt: number) {
    const strafeInput = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0);
    this.camera.update(dt, {
      feetPos: this.physics.position,
      eyeHeight: this.physics.eyeHeight,
      targetEyeHeight: this.physics.eyeHeight,
      speed: this.physics.horizontalSpeed,
      maxSpeed: PHYSICS.SPRINT_SPEED,
      onGround: this.physics.onGround,
      isSliding: this.physics.isSliding,
      isWallRunning: this.physics.isWallRunning,
      wallRunTiltSign: this.parkour.events.wallRunTiltSign,
      strafeInput,
      events: {
        takeoff: this.physics.takeoffEvent,
        landingImpact: this.physics.landingImpact,
        vaultPulse: this.parkour.events.vaultPulse,
      },
    });

    this.updateBody(dt);
  }

  private updateBody(dt: number) {
    const sprinting = (this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')) && this.physics.onGround;
    const targetPump = this.physics.onGround && this.physics.horizontalSpeed > 1 ? 1 : 0.2;
    this.sprintPump = THREE.MathUtils.damp(this.sprintPump, targetPump, 6, dt);

    const bob = this.camera.bobTime;
    const amt = this.camera.bobAmount * this.sprintPump;
    const swingScale = sprinting ? 1.6 : 1;

    this.leftArm.rotation.x = -0.15 + Math.sin(bob) * 0.12 * amt * swingScale;
    this.rightArm.rotation.x = -0.15 - Math.sin(bob) * 0.12 * amt * swingScale;
    this.leftArm.position.y = -0.32 + Math.cos(bob) * 0.015 * amt;
    this.rightArm.position.y = -0.32 - Math.cos(bob) * 0.015 * amt;

    // Vault: briefly swing both arms forward/up as hands plant on the obstacle.
    const vp = this.parkour.events.vaultPulse;
    if (vp > 0) {
      this.leftArm.rotation.x -= vp * 0.9;
      this.rightArm.rotation.x -= vp * 0.9;
      this.leftArm.position.z = -0.35 - vp * 0.25;
      this.rightArm.position.z = -0.35 - vp * 0.25;
    } else {
      this.leftArm.position.z = -0.35;
      this.rightArm.position.z = -0.35;
    }

    this.feetGroup.position.copy(this.physics.position);
    this.feetGroup.rotation.y = this.physics.yaw;
    this.feetGroup.visible = this.camera.pitch > 0.55;
  }
}
