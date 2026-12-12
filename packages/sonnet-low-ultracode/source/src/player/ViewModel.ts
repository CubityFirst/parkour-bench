/**
 * ViewModel - the runner's body as seen from first person: two low-poly arms and a pair of shoes.
 * It is drawn in a second pass (depth cleared) with its own camera, so it can never poke into the
 * world or block the view. Arms live in camera space (they move with the view); the legs live in
 * "yaw space" so you only see them when you look down.
 */
import * as THREE from 'three';
import { SUN_DIR } from '../world/Sky';

interface ArmPose { px: number; py: number; pz: number; rx: number; ry: number; rz: number }

const SLEEVE = 0xdfe4ea;
const SKIN = 0xe8b59a;

function box(w: number, h: number, d: number, color: number, parent: THREE.Object3D, y = 0, z = 0): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0 }));
  m.position.set(0, y, z);
  parent.add(m);
  return m;
}

class Arm {
  readonly root = new THREE.Group();
  pose: ArmPose = { px: 0, py: 0, pz: 0, rx: 0, ry: 0, rz: 0 };
  constructor(readonly side: number) {
    this.root.scale.setScalar(0.68);
    // forearm extends along -Z from the pivot (elbow) towards the hand
    box(0.1, 0.1, 0.34, SLEEVE, this.root, 0, -0.17);
    box(0.108, 0.108, 0.05, 0xd22a22, this.root, 0, -0.32); // red cuff
    const hand = box(0.085, 0.045, 0.11, SKIN, this.root, 0, -0.4);
    box(0.07, 0.03, 0.06, SKIN, this.root, 0.0, -0.465).rotation.x = 0.0;
    hand.rotation.x = 0;
  }
  apply(k: number): void {
    const p = this.pose, r = this.root;
    r.position.x += (p.px - r.position.x) * k;
    r.position.y += (p.py - r.position.y) * k;
    r.position.z += (p.pz - r.position.z) * k;
    r.rotation.x += (p.rx - r.rotation.x) * k;
    r.rotation.y += (p.ry - r.rotation.y) * k;
    r.rotation.z += (p.rz - r.rotation.z) * k;
  }
}

export interface ViewState {
  dt: number;
  pitch: number;
  yaw: number;
  roll: number;
  fovAspect: number;
  eyeHeight: number;
  speed: number;
  bobPhase: number;
  mode: 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';
  wallSide: number;
  actionProgress: number;
  vy: number;
  motionScale: number;
}

export class ViewModel {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.02, 20);
  private arms: Arm[] = [new Arm(-1), new Arm(1)];
  private legs = new THREE.Group();
  private shoes: THREE.Group[] = [];
  private sun = new THREE.DirectionalLight(0xfff2dc, 2.4);
  private slideLeg = 0;

  constructor() {
    this.camera.rotation.order = 'YXZ';
    this.scene.add(this.camera);
    this.scene.add(new THREE.HemisphereLight(0xcfe6ff, 0xd8d4cc, 1.5));
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    for (const a of this.arms) this.camera.add(a.root);

    // legs: shin + shoe per side, in yaw space with y=0 at the feet
    for (const side of [-1, 1]) {
      const g = new THREE.Group();
      box(0.14, 0.5, 0.15, 0x3b424c, g, 0.33, 0.0); // dark trouser shin
      const shoe = box(0.13, 0.1, 0.3, 0xf2f3f5, g, 0.05, -0.05);
      box(0.132, 0.1, 0.09, 0xd22a22, g, 0.05, -0.17); // red toe cap
      g.position.x = side * 0.14;
      this.legs.add(g);
      this.shoes.push(g);
      void shoe;
    }
    this.scene.add(this.legs);
  }

  setAspect(a: number): void { this.camera.aspect = a; this.camera.updateProjectionMatrix(); }

  update(s: ViewState): void {
    const m = s.motionScale;
    const k = 1 - Math.exp(-s.dt * 14);
    const [L, R] = this.arms;
    const sprint = s.mode === 'ground' ? Math.min(1, s.speed / 10) : 0;
    const swing = Math.sin(s.bobPhase);
    const base = (a: Arm, side: number, phase: number): ArmPose => {
      // resting pose: forearms raised, held low at the edges of the view
      let pose: ArmPose = {
        px: side * 0.24, py: -0.3, pz: -0.34,
        rx: 0.95, ry: -side * 0.12, rz: side * 0.08,
      };
      if (s.mode === 'ground') {
        // procedural sprint pump: arms swing opposite to each other
        const w = swing * phase * sprint * m;
        pose = {
          px: side * (0.24 - 0.02 * sprint), py: -0.3 - 0.02 * sprint + 0.025 * w, pz: -0.34 - 0.07 * w,
          rx: 0.95 - 0.25 * w - 0.1 * sprint, ry: -side * 0.12, rz: side * 0.08,
        };
      } else if (s.mode === 'air') {
        const lift = Math.max(0, Math.min(1, 0.4 + s.vy / 12));
        pose = { px: side * 0.3, py: -0.3 + 0.06 * lift, pz: -0.3, rx: 0.55 + 0.4 * lift, ry: -side * 0.2, rz: side * 0.25 };
      } else if (s.mode === 'slide') {
        pose = { px: side * 0.3, py: -0.42, pz: -0.18, rx: 0.5, ry: -side * 0.3, rz: side * 0.15 };
      } else if (s.mode === 'wallrun') {
        // wall-side hand reaches out and trails along the wall
        const toward = side === s.wallSide ? 1 : 0;
        pose = toward
          ? { px: side * 0.52, py: -0.2, pz: -0.45, rx: 1.45, ry: -side * 0.95, rz: side * 0.35 }
          : { px: side * 0.25, py: -0.38, pz: -0.25, rx: 0.8, ry: -side * 0.1, rz: side * 0.08 };
      } else if (s.mode === 'vault' || s.mode === 'mantle') {
        const e = Math.sin(Math.PI * Math.min(1, s.actionProgress * 1.05));
        pose = {
          px: side * (0.2 - 0.04 * e), py: -0.38 + 0.2 * e, pz: -0.3 - 0.3 * e,
          rx: 0.95 + 0.5 * e, ry: -side * 0.05, rz: side * 0.04,
        };
        if (s.mode === 'mantle') pose.py -= 0.12 * e;
      }
      void a;
      return pose;
    };
    L.pose = base(L, -1, 1);
    R.pose = base(R, 1, -1);
    L.apply(k); R.apply(k);

    // ---- view-model camera: same pitch/roll, yaw removed (the legs live in yaw space)
    const cam = this.camera;
    cam.aspect = s.fovAspect;
    cam.position.set(0, s.eyeHeight, 0);
    cam.rotation.set(s.pitch, 0, -s.roll);
    cam.updateProjectionMatrix();

    // ---- legs: alternate steps when running, extend forward when sliding
    const sliding = s.mode === 'slide';
    this.slideLeg += ((sliding ? 1 : 0) - this.slideLeg) * (1 - Math.exp(-s.dt * 12));
    const run = s.mode === 'ground' ? Math.min(1, s.speed / 8) : 0;
    for (let i = 0; i < 2; i++) {
      const g = this.shoes[i];
      const phase = i === 0 ? 1 : -1;
      const stride = Math.sin(s.bobPhase) * phase * run * 0.34;
      const air = s.mode === 'air' || s.mode === 'wallrun' ? 1 : 0;
      g.position.z = -0.12 - stride - this.slideLeg * 0.55 - air * 0.05 * phase;
      g.position.y = (stride > 0 ? stride * 0.35 : 0) + air * (i === 0 ? 0.22 : 0.05) + this.slideLeg * 0.12;
      g.rotation.x = -this.slideLeg * 1.15 + stride * 0.3;
    }
    // sun in the same orientation as the world, relative to the yaw-free view-model space
    const c = Math.cos(-s.yaw), sn = Math.sin(-s.yaw);
    this.sun.position.set(SUN_DIR.x * c + SUN_DIR.z * sn, SUN_DIR.y, -SUN_DIR.x * sn + SUN_DIR.z * c).multiplyScalar(5);
  }

  render(renderer: THREE.WebGLRenderer): void {
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
  }

  dispose(): void {
    this.scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) { mesh.geometry.dispose(); (mesh.material as THREE.Material).dispose(); }
    });
  }
}
