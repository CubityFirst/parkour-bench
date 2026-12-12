import * as THREE from 'three';
import { PlayerController, MOVE } from './PlayerController';
import { Settings } from '../game/GameState';

/**
 * Procedural first-person camera: look, head-bob, speed FOV, strafe roll,
 * wall-run tilt, landing dip and vault/mantle motion. Runs per render frame
 * using interpolated player position.
 */
export class FirstPersonCamera {
  readonly camera: THREE.PerspectiveCamera;
  private bobPhase = 0;
  private roll = 0;
  private fov = 78;
  private landDip = 0;
  private landVel = 0;
  private jumpKick = 0;
  private pitchOffset = 0;
  /** Arms/hands rig parented to the camera. */
  readonly arms = new THREE.Group();
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private armsVisible = 0;

  constructor(aspect: number, private settings: Settings) {
    this.camera = new THREE.PerspectiveCamera(this.fov, aspect, 0.05, 2500);
    this.camera.rotation.order = 'YXZ';
    this.leftArm = this.makeArm(-1);
    this.rightArm = this.makeArm(1);
    this.arms.add(this.leftArm, this.rightArm);
    this.camera.add(this.arms);
  }

  private makeArm(side: number): THREE.Group {
    const g = new THREE.Group();
    const sleeve = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.8 });
    const skin = new THREE.MeshStandardMaterial({ color: 0xd9a487, roughness: 0.7 });
    const glove = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.6 });
    const fore = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.42), sleeve);
    fore.position.z = 0.21;
    const wrist = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.05), new THREE.MeshStandardMaterial({ color: 0xd31f1f, roughness: 0.5 }));
    wrist.position.z = -0.01;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.03, 0.11), skin);
    hand.position.z = -0.08;
    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.028, 0.05), glove);
    fingers.position.set(0, -0.005, -0.15);
    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.06), skin);
    thumb.position.set(-side * 0.05, 0.005, -0.08);
    g.add(fore, wrist, hand, fingers, thumb);
    for (const c of g.children) { (c as THREE.Mesh).renderOrder = 10; (c as THREE.Mesh).castShadow = false; }
    g.userData.side = side;
    g.visible = false;
    return g;
  }

  resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  onLand(impact: number): void {
    const k = this.settings.reducedMotion ? 0.35 : 1;
    this.landVel -= Math.min(impact, 22) * 0.05 * k;
  }
  onJump(): void { this.jumpKick = this.settings.reducedMotion ? 0.3 : 1; }

  update(dt: number, player: PlayerController, eyePos: THREE.Vector3, strafe: number): void {
    const s = this.settings;
    const motion = s.reducedMotion ? 0.3 : 1;
    const speed = player.horizontalSpeed;
    const state = player.state;

    // Head bob (ground only), amplitude scaled by speed.
    let bobY = 0, bobX = 0;
    if (state === 'ground' && speed > 0.5) {
      this.bobPhase += dt * (6 + speed * 0.75);
      const amp = Math.min(speed / MOVE.sprintSpeed, 1) * 0.045 * motion;
      bobY = Math.abs(Math.sin(this.bobPhase)) * amp - amp * 0.5;
      bobX = Math.cos(this.bobPhase) * amp * 0.5;
    } else {
      this.bobPhase += dt * 2;
    }

    // Landing dip: critically-damped spring.
    this.landVel += (-this.landDip * 160 - this.landVel * 22) * dt;
    this.landDip += this.landVel * dt;
    this.jumpKick = Math.max(0, this.jumpKick - dt * 4);

    // Roll: strafe lean + wall-run tilt toward the wall.
    let targetRoll = -strafe * 0.018 * motion;
    if (state === 'wallrun' && player.wall) targetRoll = -player.wall.side * 0.17 * motion;
    if (state === 'slide') targetRoll = 0.04 * motion;
    this.roll += (targetRoll - this.roll) * Math.min(1, dt * 8);

    // Pitch offset during vault/mantle/slide.
    let targetPitch = 0;
    if (state === 'climb') targetPitch = -Math.sin(Math.PI * player.climbProgress) * (player.climbAction === 'mantle' ? 0.22 : 0.12) * motion;
    targetPitch += this.jumpKick * 0.03 * motion;
    this.pitchOffset += (targetPitch - this.pitchOffset) * Math.min(1, dt * 12);

    // Speed FOV.
    const baseFov = 78;
    const extra = Math.max(0, speed - MOVE.walkSpeed) / (MOVE.sprintSpeed + 2 - MOVE.walkSpeed);
    const targetFov = baseFov + Math.min(1.2, extra) * (s.reducedMotion ? 5 : 11) + (state === 'slide' ? 3 : 0);
    this.fov += (targetFov - this.fov) * Math.min(1, dt * 5);
    if (Math.abs(this.camera.fov - this.fov) > 0.01) { this.camera.fov = this.fov; this.camera.updateProjectionMatrix(); }

    const right = player.rightVec(new THREE.Vector3());
    this.camera.position.set(
      eyePos.x + right.x * bobX,
      eyePos.y + bobY + this.landDip,
      eyePos.z + right.z * bobX,
    );
    this.camera.rotation.set(player.pitch + this.pitchOffset, player.yaw, this.roll);

    this.updateArms(dt, player, speed);
  }

  private updateArms(dt: number, player: PlayerController, speed: number): void {
    const st = player.state;
    const sprintArms = st === 'ground' && speed > MOVE.walkSpeed + 1.5;
    const show = st === 'climb' || st === 'wallrun' || sprintArms || st === 'slide';
    this.armsVisible += ((show ? 1 : 0) - this.armsVisible) * Math.min(1, dt * 10);
    const vis = this.armsVisible > 0.02;
    this.leftArm.visible = this.rightArm.visible = vis;
    if (!vis) return;
    const hide = (1 - this.armsVisible) * 0.5; // slide down out of view
    const t = this.bobPhase;
    for (const arm of [this.leftArm, this.rightArm]) {
      const side = arm.userData.side as number;
      let x = side * 0.25, y = -0.32 - hide, z = -0.38, rx = 0.15, ry = 0, rz = 0;
      if (st === 'climb') {
        // Hands plant forward/down on the obstacle.
        const k = Math.sin(Math.PI * player.climbProgress);
        x = side * 0.22; y = -0.25 - 0.08 * k - hide; z = -0.48 + 0.1 * k; rx = -0.5 * k;
      } else if (st === 'wallrun' && player.wall) {
        // Wall-side hand reaches to the wall; other swings.
        if (side === player.wall.side) { x = side * 0.38; y = -0.12; z = -0.45; rz = -side * 0.6; ry = -side * 0.3; }
        else { y = -0.32 + Math.sin(t * 1.6) * 0.04; }
      } else if (st === 'slide') {
        y = -0.26 - hide; z = -0.5; x = side * 0.3; ry = side * 0.25; rx = 0.25;
      } else {
        // Sprint pump: arms alternate forward/back.
        const sw = Math.sin(t + (side > 0 ? 0 : Math.PI));
        y += sw * 0.05; z += sw * 0.08; rx += sw * 0.3;
      }
      arm.position.set(x, y, z);
      arm.rotation.set(rx, ry, rz);
    }
  }
}
