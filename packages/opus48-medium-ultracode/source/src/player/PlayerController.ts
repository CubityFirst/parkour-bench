import * as THREE from 'three';
import { FIXED_DT, RESPAWN_Y, TUNING } from '../core/constants';
import type { InputSnapshot, PlayerState } from '../core/types';
import { CollisionWorld } from '../world/CollisionWorld';
import { PlayerPhysics } from './PlayerPhysics';
import { ParkourSystem } from './ParkourSystem';
import { FirstPersonCamera } from './FirstPersonCamera';

/** Callback sink for movement events (audio / HUD hints). */
export interface PlayerEvents {
  onJump?(): void;
  onLand?(impact: number): void;
  onStep?(): void;
  onSlide?(): void;
  onWall?(): void;
  onVault?(): void;
  onWallJump?(): void;
}

export class PlayerController {
  readonly state: PlayerState;
  readonly physics: PlayerPhysics;
  readonly parkour: ParkourSystem;
  readonly fpCamera: FirstPersonCamera;

  /** First-person arms group (added to the camera). */
  readonly body: THREE.Group;
  private armL: THREE.Mesh;
  private armR: THREE.Mesh;
  private armSwing = 0;

  private stepAccum = 0;
  events: PlayerEvents = {};

  constructor(
    private readonly world: CollisionWorld,
    camera: THREE.PerspectiveCamera,
    spawn: THREE.Vector3,
    spawnYaw = 0,
  ) {
    this.state = {
      position: spawn.clone(),
      velocity: new THREE.Vector3(),
      radius: TUNING.radius,
      height: TUNING.standHeight,
      standHeight: TUNING.standHeight,
      crouchHeight: TUNING.crouchHeight,
      grounded: false,
      wasGrounded: false,
      mode: 'air',
      yaw: spawnYaw,
      pitch: 0,
      speed: 0,
      wallRun: null,
      wallCooldown: 0,
      coyote: 0,
      jumpBuffer: 0,
      mantle: null,
      vault: null,
      slideTimer: 0,
      landImpact: 0,
      jumpedThisTick: false,
    };
    this.physics = new PlayerPhysics(world);
    this.parkour = new ParkourSystem(world, this.physics);
    this.fpCamera = new FirstPersonCamera(camera);

    // --- First-person body (simple stylised arms) ---
    this.body = new THREE.Group();
    const armMat = new THREE.MeshStandardMaterial({ color: 0xf2f3f5, roughness: 0.85 });
    const armGeo = new THREE.CapsuleGeometry(0.06, 0.34, 4, 8);
    this.armL = new THREE.Mesh(armGeo, armMat);
    this.armR = new THREE.Mesh(armGeo, armMat);
    this.armL.position.set(-0.26, -0.26, -0.5);
    this.armR.position.set(0.26, -0.26, -0.5);
    this.armL.rotation.set(1.1, 0, 0.2);
    this.armR.rotation.set(1.1, 0, -0.2);
    // Red glove accents to echo the runner aesthetic.
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0xd42b1e, roughness: 0.6 });
    const gloveGeo = new THREE.CapsuleGeometry(0.065, 0.08, 4, 8);
    const gloveL = new THREE.Mesh(gloveGeo, gloveMat);
    const gloveR = new THREE.Mesh(gloveGeo, gloveMat);
    gloveL.position.set(0, -0.2, 0);
    gloveR.position.set(0, -0.2, 0);
    this.armL.add(gloveL);
    this.armR.add(gloveR);
    this.body.add(this.armL, this.armR);
    camera.add(this.body);
  }

  look(dx: number, dy: number): void {
    this.fpCamera.applyLook(dx, dy, this.state);
  }

  /** One fixed physics tick. */
  fixedUpdate(input: InputSnapshot): void {
    const s = this.state;
    s.wasGrounded = s.grounded;
    s.jumpedThisTick = false;

    // Timers.
    if (s.wallCooldown > 0) s.wallCooldown -= FIXED_DT;
    if (s.coyote > 0) s.coyote -= FIXED_DT;
    if (s.jumpBuffer > 0) s.jumpBuffer -= FIXED_DT;
    if (input.jumpPressed) s.jumpBuffer = TUNING.jumpBufferTime;

    const result = this.parkour.update(s, input, FIXED_DT);

    if (!result.skipPhysics) {
      if (s.mode !== 'wallrun') {
        this.physics.applyGravity(s, input.jump, FIXED_DT);
      }
      const move = this.physics.moveAndCollide(s, FIXED_DT);
      if (move.landed && move.impactVel > 2.5) {
        this.fpCamera.addLandImpact(move.impactVel);
        this.events.onLand?.(move.impactVel);
      }
    }

    // Coyote refresh when on the ground.
    if (s.grounded) s.coyote = TUNING.coyoteTime;

    // Event hooks.
    if (result.events.jumped) this.events.onJump?.();
    if (result.events.wallJump) this.events.onWallJump?.();
    if (result.events.slideStart) this.events.onSlide?.();
    if (result.events.wallStart) this.events.onWall?.();
    if (result.events.vaultStart) this.events.onVault?.();

    // Footsteps based on travelled distance.
    s.speed = Math.hypot(s.velocity.x, s.velocity.z);
    if (s.grounded && s.mode !== 'slide') {
      this.stepAccum += s.speed * FIXED_DT;
      const stride = s.speed > TUNING.walkSpeed ? 2.4 : 1.9;
      if (this.stepAccum >= stride) {
        this.stepAccum = 0;
        this.events.onStep?.();
      }
    } else {
      this.stepAccum = 0;
    }
  }

  /** Per-frame camera + body update (not physics). */
  render(dt: number, input: InputSnapshot): void {
    this.fpCamera.update(dt, this.state, input);

    // Arm sway driven by speed; punch forward during vault/mantle.
    const speed = this.state.speed;
    this.armSwing += speed * dt * 1.2;
    const sway = Math.sin(this.armSwing) * Math.min(speed / TUNING.sprintSpeed, 1) * 0.12;
    const action = this.state.mode === 'vault' || this.state.mode === 'mantle';
    const reach = action ? -0.18 : 0;
    this.armL.position.set(-0.26, -0.26 + sway, -0.5 + reach);
    this.armR.position.set(0.26, -0.26 - sway, -0.5 + reach);
  }

  needsRespawn(): boolean {
    return this.state.position.y < RESPAWN_Y;
  }

  respawn(pos: THREE.Vector3, yaw: number): void {
    const s = this.state;
    s.position.copy(pos);
    s.velocity.set(0, 0, 0);
    s.height = s.standHeight;
    s.grounded = false;
    s.mode = 'air';
    s.yaw = yaw;
    s.pitch = 0;
    s.wallRun = null;
    s.wallCooldown = 0;
    s.coyote = 0;
    s.jumpBuffer = 0;
    s.mantle = null;
    s.vault = null;
    s.slideTimer = 0;
    this.stepAccum = 0;
    this.fpCamera.reset(s);
  }
}
