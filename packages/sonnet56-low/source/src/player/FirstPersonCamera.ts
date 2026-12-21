/** Camera feel (bob, FOV, tilt, landing dip) and the simple visible body. */
import * as THREE from 'three';
import type { PlayerController } from './PlayerController.ts';

const PITCH_LIMIT = 1.5;

export class FirstPersonCamera {
  camera = new THREE.PerspectiveCamera(78, 1, 0.05, 1500);
  body = new THREE.Group();
  yaw = 0;
  pitch = 0;
  sensitivity = 1;
  motion = true;
  private eye = 1.62;
  private roll = 0;
  private bob = 0;
  private dip = 0;
  private dipVel = 0;
  private arms: THREE.Group[] = [];
  private legs: THREE.Group[] = [];
  private stride = 0;

  constructor() {
    this.camera.rotation.order = 'YXZ';
    const mat = (color: number) => new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    const sleeve = mat(0xe8eaee), skin = mat(0xc08a68), glove = mat(0x2a2d33), red = mat(0xd31a10);
    const part = (group: THREE.Group, m: THREE.Material, w: number, h: number, d: number, y: number, z: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      mesh.position.set(0, y, z);
      group.add(mesh);
    };
    for (const s of [-1, 1]) {
      const arm = new THREE.Group();
      part(arm, sleeve, 0.085, 0.085, 0.34, 0, 0);
      part(arm, skin, 0.072, 0.065, 0.11, 0, -0.22);
      part(arm, s < 0 ? red : glove, 0.078, 0.072, 0.05, 0, -0.19);
      arm.position.set(s * 0.32, -0.55, -0.35);
      this.arms.push(arm);
      this.camera.add(arm);

      const leg = new THREE.Group();
      part(leg, sleeve, 0.17, 0.46, 0.18, -0.23, 0);
      part(leg, sleeve, 0.14, 0.42, 0.14, -0.64, 0.02);
      part(leg, red, 0.15, 0.11, 0.3, -0.89, -0.07);
      part(leg, glove, 0.16, 0.035, 0.31, -0.955, -0.07);
      leg.position.set(s * 0.14, 0.97, 0.22);
      this.legs.push(leg);
      this.body.add(leg);
    }
  }

  look(dx: number, dy: number): void {
    const k = 0.0022 * this.sensitivity;
    this.yaw -= dx * k;
    this.pitch = Math.max(-PITCH_LIMIT, Math.min(PITCH_LIMIT, this.pitch - dy * k));
  }

  face(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.roll = this.dip = this.dipVel = 0;
    this.eye = 1.62;
  }

  onLand(impact: number): void {
    this.dipVel -= Math.min(2.4, impact * 0.14) * (this.motion ? 1 : 0.3);
  }

  update(dt: number, player: PlayerController, strafe: number, time: number): void {
    const p = player.body, park = player.parkour, cam = this.camera;
    const k = (rate: number) => 1 - Math.exp(-rate * dt);
    const amount = this.motion ? 1 : 0;
    const speed = p.speed;

    this.eye += ((p.height < 1.2 ? 0.66 : 1.62) - this.eye) * k(12);
    const running = p.grounded && !player.sliding && speed > 1;
    if (running) this.stride += speed * dt * 1.05;
    this.bob += ((running ? Math.min(1, speed / 9) : 0) - this.bob) * k(8);
    const wave = Math.sin(this.stride * 2);

    // Critically damped spring for the landing dip.
    this.dipVel += (-this.dip * 120 - this.dipVel * 18) * dt;
    this.dip += this.dipVel * dt;

    let roll = -strafe * 0.018 * amount;
    if (park.wall) {
      const side = park.wall.nx * Math.cos(this.yaw) - park.wall.nz * Math.sin(this.yaw);
      roll = Math.sign(side) * -(this.motion ? 0.2 : 0.05);
    }
    if (player.sliding) roll += 0.05 * amount;
    this.roll += (roll - this.roll) * k(9);

    const m = park.traverse;
    const arc = m ? Math.sin(Math.PI * m.t) : 0;
    cam.position.set(p.x, p.y + this.eye + wave * 0.035 * this.bob * amount + this.dip, p.z);
    cam.rotation.set(
      this.pitch - arc * 0.14 * amount,
      this.yaw,
      this.roll + Math.sin(this.stride) * 0.004 * this.bob * amount + (m?.kind === 'vault' ? arc * 0.09 * amount : 0),
    );
    const fov = 78 + (this.motion ? Math.max(0, Math.min(1, (speed - 6) / 8)) * 14 : 0);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov += (fov - cam.fov) * k(6);
      cam.updateProjectionMatrix();
    }

    // Arms: pump when sprinting, reach for moves, hang from the cable.
    this.arms.forEach((arm, i) => {
      const s = i ? 1 : -1;
      let x = s * 0.33, y = -0.6, z = -0.32, rx = 0.2;
      if (running && speed > 6.5) {
        const swing = Math.sin(this.stride + (i ? Math.PI : 0));
        y = -0.4 + swing * 0.09; z = -0.45 - swing * 0.14; rx = 0.5 + swing * 0.35;
      }
      if (m) { x = s * 0.26; y = -0.27 - (m.kind === 'mantle' ? m.t * 0.3 : 0); z = -0.52; rx = -0.15; }
      if (park.wall) {
        const side = park.wall.nx * Math.cos(this.yaw) - park.wall.nz * Math.sin(this.yaw);
        if (Math.sign(side) === -s) { x = s * 0.44; y = -0.14; z = -0.52; rx = 0.7; }
      }
      if (park.zip !== null) { x = s * 0.13; y = 0.24; z = -0.44; rx = 1.1; }
      arm.position.x += (x - arm.position.x) * k(14);
      arm.position.y += (y - arm.position.y) * k(14);
      arm.position.z += (z - arm.position.z) * k(14);
      arm.rotation.x += (rx - arm.rotation.x) * k(14);
    });

    this.body.position.set(p.x, p.y, p.z);
    this.body.rotation.y = this.yaw;
    this.legs.forEach((leg, i) => {
      let rx = running ? Math.sin(this.stride + (i ? 0 : Math.PI)) * 0.6 * this.bob : 0;
      let y = 0.97, z = 0.22;
      if (!p.grounded) rx = i ? 0.45 : -0.2;
      if (player.sliding) { rx = 1.42 + i * 0.1; y = 0.28; z = -0.05; }
      if (park.zip !== null) { rx = 1.05 + i * 0.15 + Math.sin(time * 3 + i) * 0.05; y = 0.8; z = -0.05; }
      leg.rotation.x += (rx - leg.rotation.x) * k(18);
      leg.position.y += (y - leg.position.y) * k(14);
      leg.position.z += (z - leg.position.z) * k(14);
    });
    this.body.visible = !m;
  }
}
