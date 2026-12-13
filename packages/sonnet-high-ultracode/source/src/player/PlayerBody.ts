import * as THREE from 'three';
import { FirstPersonCamera } from './FirstPersonCamera';
import type { PlayerState } from './PlayerState';

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const damp = (cur: number, target: number, rate: number, dt: number): number => cur + (target - cur) * (1 - Math.exp(-rate * dt));

/** One low-poly arm: sleeve, forearm, red wrist band and a blocky hand. */
function makeArm(side: 1 | -1, mats: { sleeve: THREE.Material; skin: THREE.Material; red: THREE.Material }): THREE.Group {
  const g = new THREE.Group();
  const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.4), mats.sleeve);
  forearm.position.set(0, 0, 0.12);
  g.add(forearm);
  const upper = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 0.3), mats.sleeve);
  upper.position.set(side * 0.02, -0.02, 0.4);
  upper.rotation.x = -0.12;
  g.add(upper);
  const band = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.092, 0.035), mats.red);
  band.position.set(0, 0, -0.1);
  g.add(band);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.11), mats.skin);
  hand.position.set(0, -0.003, -0.17);
  g.add(hand);
  const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.035, 0.07), mats.skin);
  fingers.position.set(0, -0.012, -0.245);
  g.add(fingers);
  const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 0.06), mats.skin);
  thumb.position.set(-side * 0.05, 0.0, -0.15);
  g.add(thumb);
  return g;
}

/**
 * The player's visible body: arms swinging while sprinting, reaching while
 * vaulting / mantling, and legs that show up when looking down. It is drawn in
 * a separate pass with its own depth buffer, so it can never poke into level
 * geometry and never blocks the centre of the screen.
 */
export class PlayerBody {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 16 / 9, 0.02, 6);

  private readonly arms: [THREE.Group, THREE.Group];
  private readonly legs: [THREE.Group, THREE.Group];
  private readonly legRoot = new THREE.Group();
  private readonly disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  private show = 0;
  private reach = 0;
  private lowered = 0;
  private slideBlend = 0;

  constructor() {
    const sleeve = new THREE.MeshLambertMaterial({ color: 0xeef2f6 });
    const skin = new THREE.MeshLambertMaterial({ color: 0xe8b894 });
    const red = new THREE.MeshLambertMaterial({ color: 0xd8261c });
    const dark = new THREE.MeshLambertMaterial({ color: 0x40464e });
    const pants = new THREE.MeshLambertMaterial({ color: 0xdfe4ea });
    this.disposables.push(sleeve, skin, red, dark, pants);

    this.scene.add(new THREE.HemisphereLight(0xcfe4ff, 0xe8e8ee, 1.9));
    const sun = new THREE.DirectionalLight(0xfff0d8, 2.2);
    sun.position.set(-0.4, 0.8, 0.3);
    this.scene.add(sun);
    this.scene.add(this.camera);

    const armR = makeArm(1, { sleeve, skin, red });
    const armL = makeArm(-1, { sleeve, skin, red });
    this.camera.add(armR, armL);
    this.arms = [armL, armR];

    // Legs: shin + shoe, standing in a yaw-aligned frame below the eye.
    const makeLeg = (): THREE.Group => {
      const g = new THREE.Group();
      // Knee-high so the thigh stays well below the eye and never fills the view.
      const shin = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.13), pants);
      shin.position.set(0, 0.3, 0);
      const thigh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.42, 0.15), pants);
      thigh.position.set(0, 0.74, 0.02);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.27), dark);
      shoe.position.set(0, 0.045, -0.06);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.025, 0.1), red);
      stripe.position.set(0, 0.09, -0.1);
      g.add(shin, thigh, shoe, stripe);
      return g;
    };
    const legL = makeLeg();
    const legR = makeLeg();
    legL.position.x = -0.11;
    legR.position.x = 0.11;
    this.legRoot.add(legL, legR);
    this.legs = [legL, legR];
    this.scene.add(this.legRoot);

    for (const root of [this.camera, this.legRoot]) {
      root.traverse((o) => {
        if (o instanceof THREE.Mesh) this.disposables.push(o.geometry);
      });
    }
  }

  setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /** Update the pose from the player and the (already updated) main camera. */
  update(dt: number, s: PlayerState, view: FirstPersonCamera, motion: number): void {
    const cam = view.camera;
    // Follow the main camera's orientation and bob; the body scene's origin is the eye.
    this.camera.position.set(0, 0, 0);
    this.camera.quaternion.copy(cam.quaternion);

    const speed = s.speed;
    const onFoot = s.mode === 'ground' && s.grounded;
    const sprinting = onFoot && speed > 7.5;

    // How visible the arms are: hidden at rest, pump when sprinting.
    const showTarget = s.mode === 'vault' || s.mode === 'mantle' ? 1 : sprinting ? smooth(7, 10.2, speed) * 0.9 : s.mode === 'wallrun' ? 0.8 : s.mode === 'slide' ? 0.55 : onFoot ? smooth(2.5, 7, speed) * 0.35 : 0.0;
    this.show = damp(this.show, showTarget, 9, dt);
    const reachTarget = s.climb ? Math.sin(Math.PI * Math.min(1, s.climb.t / s.climb.duration)) : 0;
    this.reach = damp(this.reach, reachTarget, 16, dt);
    this.slideBlend = damp(this.slideBlend, s.mode === 'slide' ? 1 : 0, 12, dt);
    this.lowered = damp(this.lowered, s.mode === 'wallrun' ? 1 : 0, 10, dt);

    const phase = view.bobPhase * 1.0;
    const swingAmp = sprinting ? 0.11 * (0.4 + 0.6 * motion) : 0.04 * motion;
    const idleY = -0.62; // out of sight
    const shownY = -0.3;
    const baseY = idleY + (shownY - idleY) * this.show;

    for (let i = 0; i < 2; i++) {
      const arm = this.arms[i];
      const side = i === 0 ? -1 : 1;
      const p = phase + (i === 0 ? 0 : Math.PI);
      const swing = Math.sin(p);
      let x = side * (0.27 - 0.03 * this.slideBlend);
      let y = baseY + Math.cos(p * 2) * 0.012 * this.show;
      let z = -0.5 + swing * swingAmp * 1.4;
      let rx = -0.1 - swing * 0.22 * (sprinting ? 1 : 0.3);
      let ry = -side * 0.08;
      let rz = 0;

      // Vault / mantle: both hands plant forward on the obstacle.
      if (this.reach > 0.001) {
        const r = this.reach;
        const kind = s.climb?.kind ?? 'vault';
        x = x * (1 - r) + side * 0.17 * r;
        y = y * (1 - r) + (kind === 'vault' ? -0.34 : -0.26) * r;
        z = z * (1 - r) + (kind === 'vault' ? -0.62 : -0.66) * r;
        rx = rx * (1 - r) + (kind === 'vault' ? -0.35 : 0.1) * r;
        ry = ry * (1 - r);
      }
      // Wall-run: the arm toward the wall reaches out to touch it.
      if (s.mode === 'wallrun' && s.wall && s.wall.side === side) {
        x += side * 0.22 * this.lowered;
        y += 0.1 * this.lowered;
        rz = -side * 0.35 * this.lowered;
      }
      arm.position.set(x, y, z);
      arm.rotation.set(rx, ry, rz);
      arm.visible = this.show > 0.02;
    }

    // ---- legs --------------------------------------------------------
    // Legs hang from the eye in a yaw-aligned frame so they appear when you look down.
    this.legRoot.position.set(0, -view.eyeHeight, 0);
    this.legRoot.rotation.set(0, s.yaw, 0);
    // Running: alternate legs swing fore/aft; in the air they tuck.
    const stride = onFoot && speed > 1 ? Math.sin(view.bobPhase) * Math.min(1, speed / 8) : 0;
    const airborne = !s.grounded && s.mode !== 'wallrun';
    for (let i = 0; i < 2; i++) {
      const sgn = i === 0 ? 1 : -1;
      const target = airborne ? (i === 0 ? -0.5 : 0.3) : stride * sgn * 0.55;
      this.legs[i].rotation.x = damp(this.legs[i].rotation.x, target, 14, dt);
    }
    // Only visible when actually looking down, and never while sliding or
    // climbing (the legs would sit right in the line of sight there).
    const lookingDown = s.pitch < -0.5;
    const hidden = s.mode === 'slide' || s.mode === 'vault' || s.mode === 'mantle';
    this.legRoot.visible = lookingDown && !hidden;
    this.legRoot.position.z = -0.08;
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
  }
}
