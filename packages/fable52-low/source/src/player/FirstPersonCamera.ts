/**
 * First-person camera rig: eye height, head bob, roll, landing spring, speed FOV,
 * plus the simple low-poly arms and legs that give the body some presence.
 */
import * as THREE from 'three';
import type { PhysEvent, PlayerPhysics } from './PlayerPhysics.ts';
import { TUNING as T } from './Tuning.ts';

const BASE_FOV = 78;

function damp(current: number, target: number, rate: number, dt: number): number {
  return current + (target - current) * (1 - Math.exp(-rate * dt));
}

export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  /** 1 = full camera motion, lower values tone the effects down. */
  motion = 1;

  private eye: number = T.standHeight - 0.15;
  private bobPhase = 0;
  private bobAmount = 0;
  private roll = 0;
  private fov = BASE_FOV;
  private springPos = 0;
  private springVel = 0;
  private dip = 0;

  private arms = new THREE.Group();
  private armL: THREE.Group;
  private armR: THREE.Group;
  private legs = new THREE.Group();
  private legL: THREE.Mesh;
  private legR: THREE.Mesh;
  private armRaise = 0;
  private reach = 0;

  constructor(scene: THREE.Scene, aspect: number) {
    this.camera = new THREE.PerspectiveCamera(BASE_FOV, aspect, 0.06, 5000);
    this.camera.rotation.order = 'YXZ';
    scene.add(this.camera);

    const sleeve = new THREE.MeshStandardMaterial({ color: 0x23272c, roughness: 0.8 });
    const band = new THREE.MeshStandardMaterial({ color: 0xe8281c, roughness: 0.5 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xd9a583, roughness: 0.7 });
    const makeArm = (): THREE.Group => {
      const g = new THREE.Group();
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.46), sleeve);
      fore.position.z = -0.23;
      const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.092, 0.05), band);
      wrist.position.z = -0.47;
      const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.13), skin);
      hand.position.z = -0.55;
      g.add(fore, wrist, hand);
      return g;
    };
    this.armL = makeArm();
    this.armR = makeArm();
    this.arms.add(this.armL, this.armR);
    this.camera.add(this.arms);

    const trouser = new THREE.MeshStandardMaterial({ color: 0x2b3036, roughness: 0.85 });
    const legGeo = new THREE.BoxGeometry(0.15, 0.85, 0.17);
    legGeo.translate(0, -0.425, 0);
    const shoeGeo = new THREE.BoxGeometry(0.16, 0.1, 0.32);
    const makeLeg = (x: number): THREE.Mesh => {
      const leg = new THREE.Mesh(legGeo, trouser);
      leg.position.set(x, 0.9, 0);
      const shoe = new THREE.Mesh(shoeGeo, band);
      shoe.position.set(0, -0.86, -0.08);
      leg.add(shoe);
      return leg;
    };
    this.legL = makeLeg(-0.13);
    this.legR = makeLeg(0.13);
    this.legs.add(this.legL, this.legR);
    scene.add(this.legs);
  }

  /** Hides the body meshes (used while the menu camera is active). */
  hideBody(): void {
    this.arms.visible = false;
    this.legs.visible = false;
  }

  reset(): void {
    this.eye = T.standHeight - 0.15;
    this.springPos = this.springVel = 0;
    this.roll = 0;
    this.dip = 0;
    this.bobAmount = 0;
  }

  onEvent(e: PhysEvent): void {
    if (e.type === 'land') this.springVel -= Math.min(e.value, 20) * 0.085;
    else if (e.type === 'jump' || e.type === 'walljump') this.springVel += 0.55;
  }

  update(
    dt: number, p: PlayerPhysics, pos: THREE.Vector3, yaw: number, pitch: number, strafe: number,
  ): void {
    const m = this.motion;
    const speed = p.horizontalSpeed;
    const man = p.maneuver;

    // Eye height follows the collision height (slide / crouch) smoothly.
    const eyeTarget = man ? 1.25 : p.height - 0.15;
    this.eye = damp(this.eye, eyeTarget, 13, dt);

    // Head bob only while running on the ground.
    const bobbing = p.grounded && !p.sliding && speed > 1;
    this.bobAmount = damp(this.bobAmount, bobbing ? Math.min(speed / 10, 1.1) : 0, 8, dt);
    if (bobbing) this.bobPhase += speed * dt * 1.75;
    const bobY = Math.sin(this.bobPhase * 2) * 0.04 * this.bobAmount * m;
    const bobX = Math.cos(this.bobPhase) * 0.028 * this.bobAmount * m;

    // Landing / take-off spring.
    this.springVel += (-190 * this.springPos - 21 * this.springVel) * dt;
    this.springPos += this.springVel * dt;
    if (this.springPos < -0.5) this.springPos = -0.5;

    // Roll: strafe lean, wall-run tilt toward the wall, slight slide lean.
    let rollTarget = p.grounded ? -strafe * 0.028 : -strafe * 0.012;
    if (p.wallRun) rollTarget = -p.wallRun.side * 0.19;
    else if (p.sliding) rollTarget += 0.045;
    let dipTarget = 0;
    if (man) {
      const u = Math.min(1, man.t / man.dur);
      const arc = Math.sin(Math.PI * u);
      rollTarget = man.kind === 'vault' ? arc * 0.11 : 0;
      dipTarget = man.kind === 'vault' ? -arc * 0.16 : -arc * 0.22;
    }
    this.roll = damp(this.roll, rollTarget * m, 9, dt);
    this.dip = damp(this.dip, dipTarget * m, 12, dt);

    // Speed FOV.
    const fovBoost = Math.min(Math.max((speed - T.walkSpeed) / 5.5, 0), 1) * 13;
    this.fov = damp(this.fov, BASE_FOV + fovBoost * (0.35 + 0.65 * m), 6, dt);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) {
      this.camera.fov = this.fov;
      this.camera.updateProjectionMatrix();
    }

    const cam = this.camera;
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    cam.position.set(
      pos.x + rightX * bobX,
      pos.y + this.eye + bobY + this.springPos * (0.4 + 0.6 * m),
      pos.z + rightZ * bobX,
    );
    cam.rotation.set(pitch + this.dip, yaw, this.roll);

    this.updateBody(dt, p, pos, yaw, pitch, speed);
  }

  private updateBody(dt: number, p: PlayerPhysics, pos: THREE.Vector3, yaw: number, pitch: number, speed: number): void {
    const man = p.maneuver;
    const sprinting = p.grounded && !p.sliding && speed > T.walkSpeed + 1;
    const airborne = !p.grounded && !man;
    // 0 = arms out of view, 1 = pumping at the bottom of the screen.
    const raiseTarget = man || p.wallRun ? 1 : sprinting ? 0.85 : airborne ? 0.7 : p.sliding ? 0.5 : 0;
    this.armRaise = damp(this.armRaise, raiseTarget, 9, dt);
    this.reach = damp(this.reach, man ? 1 : 0, 14, dt);
    this.arms.visible = this.armRaise > 0.03;
    const swing = Math.sin(this.bobPhase) * (sprinting ? 1 : 0.2);
    const r = this.reach;
    const baseY = -0.8 + this.armRaise * 0.2 + r * 0.26;
    const place = (arm: THREE.Group, side: number, phase: number) => {
      let lift = 0;
      if (p.wallRun && p.wallRun.side === side) lift = 0.1;
      arm.position.set(side * (0.3 - r * 0.08), baseY + phase * 0.05 * (1 - r) + lift, -0.12 - phase * 0.1 * (1 - r) - r * 0.22);
      arm.rotation.set(0.25 + phase * 0.35 * (1 - r) + r * 0.45 + lift, -side * (0.12 + r * 0.1), 0);
    };
    place(this.armL, -1, swing);
    place(this.armR, 1, -swing);

    // Legs: only ever seen when looking down.
    this.legs.visible = pitch < -0.55 && !man;
    if (this.legs.visible) {
      const back = 0.12;
      this.legs.position.set(pos.x + Math.sin(yaw) * back, pos.y, pos.z + Math.cos(yaw) * back);
      this.legs.rotation.y = yaw;
      const stride = p.grounded && !p.sliding ? Math.sin(this.bobPhase) * Math.min(speed / 10, 1) * 0.7 : 0;
      const slide = p.sliding ? -1.25 : airborne ? -0.35 : 0;
      this.legL.rotation.x = stride + slide;
      this.legR.rotation.x = -stride + slide * 0.8;
      const hip = p.sliding ? 0.45 : 0.9;
      this.legL.position.y = this.legR.position.y = hip;
    }
  }
}
