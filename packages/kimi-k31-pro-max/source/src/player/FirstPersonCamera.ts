import * as THREE from 'three';
import { PlayerController } from './PlayerController';
import { SPRINT_SPEED } from './PlayerPhysics';

export class FirstPersonCamera {
  readonly camera = new THREE.PerspectiveCamera(76, 1, 0.05, 1000);
  yaw = 0;
  pitch = -0.03;
  sensitivity = 1;
  reducedMotion = false;
  private roll = 0;
  private eyeHeight = 1.62;
  private bobPhase = 0;
  private landingImpulse = 0;
  private readonly body = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();

  constructor() {
    this.camera.rotation.order = 'YXZ';
    this.camera.add(this.body);
    this.buildArm(this.leftArm, -1);
    this.buildArm(this.rightArm, 1);
    this.body.add(this.leftArm, this.rightArm);
    this.body.visible = false;
  }

  handleMouse(x: number, y: number): void {
    const scale = 0.00185 * this.sensitivity;
    this.yaw -= x * scale;
    this.pitch -= y * scale;
    this.pitch = THREE.MathUtils.clamp(this.pitch, -Math.PI * 0.48, Math.PI * 0.48);
  }

  resetView(yaw = 0): void {
    this.yaw = yaw;
    this.pitch = -0.035;
    this.roll = 0;
    this.eyeHeight = 1.62;
    this.landingImpulse = 0;
  }

  setPlaying(playing: boolean): void {
    this.body.visible = playing;
  }

  land(intensity: number): void {
    this.landingImpulse = Math.max(this.landingImpulse, intensity * 0.12);
  }

  update(player: PlayerController, dt: number): void {
    const motion = this.reducedMotion ? 0.18 : 1;
    const speedRatio = THREE.MathUtils.clamp(player.speed / SPRINT_SPEED, 0, 1.2);
    const targetEye = player.sliding ? 0.64 : 1.62;
    this.eyeHeight = THREE.MathUtils.damp(this.eyeHeight, targetEye, 15, dt);
    this.landingImpulse = THREE.MathUtils.damp(this.landingImpulse, 0, 11, dt);

    if (player.grounded && player.speed > 1 && !player.sliding) this.bobPhase += dt * (6.8 + speedRatio * 5.5);
    const bob = player.grounded && !player.sliding ? Math.sin(this.bobPhase * 2) * 0.022 * speedRatio * motion : 0;
    const sway = player.grounded && !player.sliding ? Math.cos(this.bobPhase) * 0.014 * speedRatio * motion : 0;

    this.camera.position.copy(player.position);
    this.camera.position.y += this.eyeHeight + bob - this.landingImpulse * motion;
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    this.camera.position.addScaledVector(right, sway);

    const strafe = THREE.MathUtils.clamp(player.velocity.dot(right) / SPRINT_SPEED, -1, 1);
    let targetRoll = -strafe * 0.025 * motion;
    if (player.parkour.wallRunning) targetRoll = (player.parkour.wallSide === 'right' ? -0.15 : 0.15) * motion;
    this.roll = THREE.MathUtils.damp(this.roll, targetRoll, 8, dt);

    let actionPitch = 0;
    if (player.action === 'vault' || player.action === 'mantle') actionPitch = -0.055 * motion;
    this.camera.rotation.set(this.pitch + actionPitch, this.yaw, this.roll, 'YXZ');

    const targetFov = 76 + Math.max(0, speedRatio - 0.45) * 11 * (this.reducedMotion ? 0.35 : 1);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
    this.camera.updateProjectionMatrix();
    this.updateBody(player, dt, speedRatio, motion);
  }

  updateMenu(time: number): void {
    this.camera.position.set(10.5 + Math.sin(time * 0.09) * 1.3, 5.2, 15.5 + Math.cos(time * 0.08));
    this.camera.lookAt(0, 1.25, -25);
    this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 68, 4, 1 / 60);
    this.camera.updateProjectionMatrix();
  }

  resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  private buildArm(group: THREE.Group, side: number): void {
    const sleeveMaterial = new THREE.MeshStandardMaterial({ color: 0xe7edeb, roughness: 0.85, depthTest: false });
    const gloveMaterial = new THREE.MeshStandardMaterial({ color: 0x202a2f, roughness: 0.72, depthTest: false });
    const accentMaterial = new THREE.MeshBasicMaterial({ color: 0xdf332a, depthTest: false });
    const start = new THREE.Vector3(0, 0, 0);
    const end = new THREE.Vector3(-side * 0.045, 0.17, -0.36);
    const sleeve = this.limb(start, end, 0.085, sleeveMaterial);
    sleeve.renderOrder = 20;
    group.add(sleeve);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.068, 0.065, 10), gloveMaterial);
    cuff.position.copy(end).add(new THREE.Vector3(0, -0.02, 0.035));
    cuff.rotation.x = -0.95;
    cuff.renderOrder = 21;
    group.add(cuff);
    const accent = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.1, 0.018), accentMaterial);
    accent.position.copy(end).add(new THREE.Vector3(side * 0.068, -0.005, 0.02));
    accent.renderOrder = 22;
    group.add(accent);
    const hand = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), gloveMaterial);
    hand.scale.set(0.78, 0.75, 1.25);
    hand.position.copy(end).add(new THREE.Vector3(0, 0.035, -0.11));
    hand.rotation.x = -0.25;
    hand.renderOrder = 22;
    group.add(hand);
    group.position.set(side * 0.36, -0.6, -0.35);
    group.rotation.z = side * -0.15;
  }

  private limb(start: THREE.Vector3, end: THREE.Vector3, radius: number, material: THREE.Material): THREE.Mesh {
    const direction = end.clone().sub(start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.85, radius, direction.length(), 8), material);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    return mesh;
  }

  private updateBody(player: PlayerController, dt: number, speedRatio: number, motion: number): void {
    const swing = Math.sin(this.bobPhase) * 0.16 * speedRatio * motion;
    const leftTarget = new THREE.Vector3(-0.36, -0.6 + swing * 0.22, -0.35 + swing);
    const rightTarget = new THREE.Vector3(0.36, -0.6 - swing * 0.22, -0.35 - swing);
    if (player.action === 'vault' || player.action === 'mantle') {
      leftTarget.set(-0.29, -0.22, -0.6);
      rightTarget.set(0.29, -0.22, -0.6);
    } else if (player.action === 'wallrun') {
      if (player.parkour.wallSide === 'right') rightTarget.set(0.5, -0.25, -0.6);
      else leftTarget.set(-0.5, -0.25, -0.6);
    } else if (player.action === 'slide') {
      leftTarget.set(-0.42, -0.32, -0.18);
      rightTarget.set(0.32, -0.45, -0.55);
    }
    const blend = 1 - Math.exp(-12 * dt);
    this.leftArm.position.lerp(leftTarget, blend);
    this.rightArm.position.lerp(rightTarget, blend);
    this.leftArm.rotation.x = swing * 0.7;
    this.rightArm.rotation.x = -swing * 0.7;
  }
}
