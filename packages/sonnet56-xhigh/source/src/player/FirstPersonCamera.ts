/**
 * The head. It follows the physics body and layers small, readable reactions
 * on top: bob, lean, landing dip, speed field of view.
 */
import * as THREE from 'three';
import { BODY, MOVE } from '../config.ts';
import type { PlayerController, PlayerEvent } from './PlayerController.ts';

/** Vertical degrees; about 100 across on a 16:9 screen. */
const BASE_FOV = 68;

/** A damped spring, used for impacts. */
class Spring {
  value = 0;
  private velocity = 0;
  private readonly stiffness: number;
  private readonly damping: number;

  constructor(stiffness = 190, damping = 19) {
    this.stiffness = stiffness;
    this.damping = damping;
  }

  kick(amount: number): void {
    this.velocity += amount;
  }

  update(dt: number): number {
    // Sub-step so a slow frame cannot make the spring explode.
    const steps = Math.max(1, Math.ceil(dt / 0.008));
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      this.velocity += (-this.stiffness * this.value - this.damping * this.velocity) * h;
      this.value += this.velocity * h;
    }
    return this.value;
  }

  reset(): void {
    this.value = 0;
    this.velocity = 0;
  }
}

const damp = (from: number, to: number, rate: number, dt: number): number =>
  from + (to - from) * (1 - Math.exp(-rate * dt));

export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(BASE_FOV, 1, 0.08, 4000);
  reducedMotion = false;
  /** Strength of the edge blur the post pass should apply, 0..1. */
  speedBlur = 0;
  eyeHeight: number = BODY.eyeStand;
  private roll = 0;
  private bob = 0;
  private bobPhase = 0;
  private stepOffset = 0;
  private rollTime = 0;
  private readonly dip = new Spring();
  private readonly nod = new Spring(150, 17);
  private readonly sway = new Spring(120, 15);

  constructor() {
    this.camera.rotation.order = 'YXZ';
  }

  reset(): void {
    this.eyeHeight = BODY.eyeStand;
    this.roll = 0;
    this.bob = 0;
    this.stepOffset = 0;
    this.rollTime = 0;
    this.speedBlur = 0;
    this.camera.fov = BASE_FOV;
    this.dip.reset();
    this.nod.reset();
    this.sway.reset();
  }

  react(event: PlayerEvent): void {
    const soft = this.reducedMotion ? 0.35 : 1;
    switch (event.type) {
      case 'land': {
        const force = Math.min(1, event.strength / MOVE.hardLandingSpeed);
        this.dip.kick(-2.6 * force * soft);
        this.nod.kick(-0.5 * force * soft);
        break;
      }
      case 'hardLand':
        this.dip.kick(-4.4 * soft);
        this.nod.kick(-1.4 * soft);
        break;
      case 'roll':
        this.rollTime = 0.42;
        this.dip.kick(-3 * soft);
        break;
      case 'jump':
      case 'wallJump':
        this.dip.kick(0.7 * soft);
        break;
      case 'ramp':
        this.dip.kick(1.3 * soft);
        this.nod.kick(0.45 * soft);
        break;
      case 'vault':
        this.sway.kick(1.3 * soft);
        this.nod.kick(-0.8 * soft);
        break;
      case 'mantle':
        this.nod.kick(-1.1 * soft);
        this.sway.kick(-0.6 * soft);
        break;
      case 'zipStart':
        this.dip.kick(-1.5 * soft);
        break;
      default:
        break;
    }
  }

  /** `stepped` is the height the body jumped over a lip this frame. */
  update(player: PlayerController, dt: number, alpha: number): void {
    const motion = this.reducedMotion ? 0 : 1;
    const speed = player.state === 'zip' ? (player.zip?.speed ?? 0) : player.horizontalSpeed;
    const x = THREE.MathUtils.lerp(player.prevPos.x, player.pos.x, alpha);
    const y = THREE.MathUtils.lerp(player.prevPos.y, player.pos.y, alpha);
    const z = THREE.MathUtils.lerp(player.prevPos.z, player.pos.z, alpha);

    // Ease over kerbs and steps instead of popping.
    const rise = player.pos.y - player.prevPos.y;
    if (player.state === 'ground' && Math.abs(rise) > 0.05 && Math.abs(rise) < 0.6) this.stepOffset -= rise;
    this.stepOffset = damp(this.stepOffset, 0, 14, dt);

    let eyeTarget: number = BODY.eyeStand;
    if (player.state === 'slide' || (player.height < BODY.standHeight && player.state === 'ground')) {
      eyeTarget = BODY.eyeSlide;
    } else if (player.state === 'vault') eyeTarget = 1.35;
    else if (player.state === 'mantle') eyeTarget = 1.2;
    this.eyeHeight = damp(this.eyeHeight, eyeTarget, 15, dt);

    const walking = player.state === 'ground' && speed > 0.6;
    const onWall = player.state === 'wallrun';
    this.bob = damp(this.bob, walking || onWall ? Math.min(1, speed / MOVE.sprintSpeed) : 0, 9, dt);
    this.bobPhase = (player.stride / 2.1) * Math.PI;
    const bobY = (Math.abs(Math.sin(this.bobPhase)) - 0.6) * 0.075 * this.bob * motion;
    const bobX = Math.cos(this.bobPhase) * 0.028 * this.bob * motion;

    // Lean: into strafes, toward the wall, and a touch while sliding.
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);
    const strafe = (player.vel.x * rightX + player.vel.z * rightZ) / MOVE.sprintSpeed;
    let rollTarget = -THREE.MathUtils.clamp(strafe, -1, 1) * 0.022;
    if (player.wall) rollTarget = -player.wall.side * 0.17;
    else if (player.state === 'slide') rollTarget += 0.045;
    this.roll = damp(this.roll, rollTarget * (this.reducedMotion ? 0.3 : 1), 9, dt);

    const dip = this.dip.update(dt);
    const nod = this.nod.update(dt);
    const sway = this.sway.update(dt);

    let tumble = 0;
    if (this.rollTime > 0) {
      this.rollTime = Math.max(0, this.rollTime - dt);
      const t = 1 - this.rollTime / 0.42;
      tumble = -Math.sin(t * Math.PI) * (this.reducedMotion ? 0.12 : 0.65);
    }

    this.camera.position.set(
      x + rightX * bobX,
      y + this.eyeHeight + bobY + dip * 0.12 + this.stepOffset,
      z + rightZ * bobX,
    );
    this.camera.rotation.set(
      THREE.MathUtils.clamp(player.pitch + nod * 0.09 + tumble, -1.55, 1.55),
      player.yaw,
      this.roll + sway * 0.05,
    );

    const rush = THREE.MathUtils.smoothstep(speed, MOVE.walkSpeed, 14);
    const fovTarget = BASE_FOV + rush * (this.reducedMotion ? 3 : 13);
    this.camera.fov = damp(this.camera.fov, fovTarget, 5, dt);
    this.camera.updateProjectionMatrix();
    this.speedBlur = damp(this.speedBlur, motion * THREE.MathUtils.smoothstep(speed, 7.5, 15), 4, dt);
  }
}
