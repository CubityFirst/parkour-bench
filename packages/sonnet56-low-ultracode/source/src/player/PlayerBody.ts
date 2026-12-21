/**
 * Procedural first-person arms and legs, parented to the camera.
 *
 * They draw last (transparent list, high renderOrder) after the depth buffer is cleared,
 * so limbs never sink into walls but still occlude each other correctly.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MOVE } from '../config.ts';
import { clamp, damp } from '../core/math.ts';
import type { PlayerController } from './PlayerController.ts';
import type { PlayerEvent } from './types.ts';

const ORDER = 1000;
const REF_TAN = Math.tan(THREE.MathUtils.degToRad(74) / 2);
const UP = new THREE.Vector3(0, 1, 0);

type V = readonly [number, number, number];

interface ArmRig {
  side: number;
  upper: THREE.Mesh;
  elbowBall: THREE.Mesh;
  fore: THREE.Mesh;
  cuff: THREE.Mesh;
  hand: THREE.Mesh;
  shoulder: THREE.Vector3;
  elbow: THREE.Vector3;
  wrist: THREE.Vector3;
  dir: THREE.Vector3;
  up: THREE.Vector3;
}

interface LegRig {
  side: number;
  thigh: THREE.Mesh;
  kneeBall: THREE.Mesh;
  shin: THREE.Mesh;
  shoe: THREE.Mesh;
  hip: THREE.Vector3;
  knee: THREE.Vector3;
  foot: THREE.Vector3;
  toe: THREE.Vector3;
}

export class PlayerBody {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly arms = new THREE.Group();
  private readonly legs = new THREE.Group();
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly armRigs: ArmRig[];
  private readonly legRigs: LegRig[];
  private readonly pelvis: THREE.Mesh;
  private readonly depthReset: THREE.Mesh;

  private stride = 0;
  private run = 0;
  private sprint = 0;
  private kick = 0;
  private snap = true;

  // scratch objects, so posing allocates nothing
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly c = new THREE.Vector3();
  private readonly d = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;

    const white = this.material(0xf1f4f8);
    // darker than the roof so the legs read against it
    const trousers = this.material(0x4a5870);
    const red = this.material(0xd3121a, 0x2a0002);
    const painted = this.material(0xffffff);
    painted.vertexColors = true;

    const tube = this.keep(new THREE.CylinderGeometry(0.8, 1, 1, 9, 1, true).translate(0, 0.5, 0));
    const ball = this.keep(new THREE.IcosahedronGeometry(1, 1));
    const rightHand = this.keep(handGeometry(-1, 0xd3121a, 0x16181d));
    const leftHand = this.keep(handGeometry(1, 0xc98f6c, 0x2a2d34));
    const shoe = this.keep(shoeGeometry());

    const part = (g: THREE.BufferGeometry, m: THREE.Material, parent: THREE.Group): THREE.Mesh => {
      const mesh = new THREE.Mesh(g, m);
      mesh.renderOrder = ORDER;
      mesh.frustumCulled = false;
      parent.add(mesh);
      return mesh;
    };

    this.armRigs = [-1, 1].map((side) => ({
      side,
      upper: part(tube, white, this.arms),
      elbowBall: part(ball, white, this.arms),
      fore: part(tube, white, this.arms),
      cuff: part(tube, side > 0 ? red : white, this.arms),
      hand: part(side > 0 ? rightHand : leftHand, painted, this.arms),
      shoulder: new THREE.Vector3(side * 0.24, -0.52, 0.1),
      elbow: new THREE.Vector3(side * 0.42, -0.75, -0.15),
      wrist: new THREE.Vector3(side * 0.34, -0.58, -0.4),
      dir: new THREE.Vector3(0, 0, -1),
      up: new THREE.Vector3(0, 1, 0),
    }));

    this.legRigs = [-1, 1].map((side) => ({
      side,
      thigh: part(tube, trousers, this.legs),
      kneeBall: part(ball, trousers, this.legs),
      shin: part(tube, trousers, this.legs),
      shoe: part(shoe, painted, this.legs),
      hip: new THREE.Vector3(side * 0.12, -0.78, 0.12),
      knee: new THREE.Vector3(side * 0.13, -1.15, 0),
      foot: new THREE.Vector3(side * 0.14, -1.52, -0.1),
      toe: new THREE.Vector3(0, 0, -1),
    }));

    // a squared waist joining the thighs, kept behind the line of sight
    this.pelvis = part(this.keep(merge([
      box(0x2f4064, [0.36, 0.11, 0.17], [0, -0.005, 0]),
      box(0x1c2538, [0.35, 0.025, 0.16], [0, 0.062, 0]),
    ])), painted, this.legs);

    // an empty draw that runs just before the limbs and clears depth for them
    const empty = this.keep(new THREE.BufferGeometry());
    empty.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3));
    this.depthReset = part(empty, white, this.arms);
    this.depthReset.renderOrder = ORDER - 1;
    this.depthReset.onBeforeRender = (renderer) => {
      renderer.state.buffers.depth.setMask(true);
      renderer.clearDepth();
    };

    camera.add(this.arms, this.legs);
  }

  setVisible(v: boolean): void {
    this.arms.visible = v;
    this.legs.visible = v;
    if (!v) this.snap = true;
  }

  update(player: PlayerController, dt: number, events: PlayerEvent[], reducedMotion: boolean): void {
    const state = player.state;
    const speed = player.speed;
    const grounded = player.body.grounded;
    const running = state === 'ground' && grounded;

    for (const e of events) {
      if (e.type === 'land') this.kick = Math.max(this.kick, clamp(e.impact / 20, 0, 1));
      else if (e.type === 'jump' || e.type === 'wallJump') this.kick = Math.max(this.kick, 0.3);
    }
    this.kick = damp(this.kick, 0, 7, dt);
    this.run = damp(this.run, running || state === 'wallrun' ? clamp(speed / MOVE.runSpeed, 0, 1) : 0, 9, dt);
    const sprinting = (running || state === 'wallrun') && speed > MOVE.runSpeed + 0.4;
    this.sprint = damp(this.sprint, sprinting ? 1 : 0, 6, dt);
    this.stride += speed * dt;

    const phase = (this.stride / 2.1) * Math.PI;
    const run = reducedMotion ? 0 : this.run;
    const kick = reducedMotion ? 0 : this.kick;
    const blend = this.snap ? 1 : 1 - Math.exp(-16 * dt);
    this.snap = false;

    // keep the arms at the same place on screen whatever the FOV and aspect are
    const k = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) / REF_TAN;
    this.arms.scale.set(k * clamp(this.camera.aspect / (16 / 9), 0.6, 1.25), k, 1);
    // legs live in a yaw-only frame: undo the camera pitch so they stay under the body
    this.legs.rotation.x = -this.camera.rotation.x;

    for (const arm of this.armRigs) this.poseArm(arm, player, phase, run, kick, blend);
    for (const leg of this.legRigs) this.poseLeg(leg, player, phase, run, blend);
    const [l, r] = this.legRigs as [LegRig, LegRig];
    this.pelvis.position.addVectors(l.hip, r.hip).multiplyScalar(0.5);
    this.pelvis.position.z += 0.005;
  }

  dispose(): void {
    this.camera.remove(this.arms, this.legs);
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }

  private poseArm(arm: ArmRig, player: PlayerController, phase: number, run: number, kick: number, blend: number): void {
    const s = arm.side;
    const t = player.traversalT;
    const swing = Math.sin(phase) * s;
    const pump = run * this.sprint;

    // resting: just out of frame; sprinting lifts the fists into the lower corners
    let shoulder: V = [s * 0.24, -0.52, 0.1];
    let elbow: V = [s * 0.46, -0.7 + pump * 0.2 + swing * 0.04 * run, -0.2 - swing * 0.1 * run];
    let wrist: V = [
      s * (0.37 + pump * 0.08),
      -0.54 + run * 0.06 + pump * (0.18 + swing * 0.12),
      -0.42 - pump * 0.07 - swing * 0.13 * run,
    ];
    let dir: V = [-s * 0.2, 0.25 + pump * 0.3, -1];
    let up: V = [s * 0.8, 0.6, 0];

    switch (player.state) {
      case 'air':
        elbow = [s * 0.52, -0.52, -0.25];
        wrist = [s * 0.54, -0.37, -0.52];
        break;
      case 'vault': {
        const press = Math.sin(Math.PI * t);
        if (s < 0) {
          elbow = [-0.38, -0.42, -0.3];
          wrist = [-0.27, -0.24 - 0.2 * press, -0.56];
          dir = [0.15, -0.1, -1];
          up = [0, 1, 0];
        } else {
          elbow = [0.55, -0.45, -0.25];
          wrist = [0.62, -0.3 + 0.08 * press, -0.5];
        }
        break;
      }
      case 'mantle': {
        // catch high, then push the ledge down past the hips
        const y = 0.02 - 0.5 * clamp(t * 1.3 - 0.15, 0, 1);
        elbow = [s * 0.46, y - 0.28, -0.26];
        wrist = [s * 0.34, y, -0.52];
        dir = [-s * 0.1, 0.15, -1];
        up = [0, 1, 0.3];
        break;
      }
      case 'zip':
        // shoulders and elbows stay out of frame: only forearms and hands reach the cable
        shoulder = [s * 0.55, 0.4, 0.15];
        elbow = [s * 0.34, 0.43, -0.37];
        wrist = [s * 0.1, 0.29, -0.52];
        dir = [-s, 0.35, -0.2];
        up = [0, 0.3, 1];
        break;
      case 'slide':
        elbow = [s * 0.56, -0.5, -0.2];
        wrist = s > 0 ? [0.62, -0.38, -0.46] : [-0.56, -0.5, -0.42];
        dir = [s * 0.3, 0, -1];
        up = [0, 1, 0];
        break;
      case 'wallrun':
        if (s === player.wallSide) {
          elbow = [s * 0.48, -0.34, -0.28];
          wrist = [s * 0.55, -0.12 + Math.sin(phase * 2) * 0.015 * run, -0.56];
          dir = [0, 0.7, -0.7];
          up = [-s, 0, 0.2];
        }
        break;
    }

    const drop = kick * 0.1;
    arm.shoulder.lerp(this.a.set(...shoulder), blend);
    arm.elbow.lerp(this.a.set(elbow[0], elbow[1] - drop, elbow[2]), blend);
    arm.wrist.lerp(this.a.set(wrist[0], wrist[1] - drop, wrist[2]), blend);
    arm.dir.lerp(this.a.set(...dir).normalize(), blend).normalize();
    arm.up.lerp(this.a.set(...up).normalize(), blend).normalize();

    // arms held overhead sit close to the lens, so they are drawn slimmer
    const slim = player.state === 'zip' ? 0.62 : 1;
    segment(arm.upper, arm.shoulder, arm.elbow, 0.082 * slim, this.d);
    arm.elbowBall.position.copy(arm.elbow);
    arm.elbowBall.scale.setScalar(0.068 * slim);
    segment(arm.fore, arm.elbow, arm.wrist, 0.064 * slim, this.d);
    this.b.lerpVectors(arm.elbow, arm.wrist, 0.82);
    segment(arm.cuff, this.b, arm.wrist, 0.056 * slim, this.d);
    arm.hand.position.copy(arm.wrist);
    this.orient(arm.hand, arm.dir, arm.up);
  }

  private poseLeg(leg: LegRig, player: PlayerController, phase: number, run: number, blend: number): void {
    const s = leg.side;
    const swing = Math.sin(phase) * s;
    const lift = Math.max(0, Math.cos(phase) * s);

    let hip: V = [s * 0.11, -0.8, 0.16];
    let knee: V = [s * 0.13, -1.15 + lift * 0.14 * run, -0.13 - (swing * 0.2 + lift * 0.12) * run];
    let foot: V = [s * 0.15, -1.5 + lift * 0.24 * run, -0.33 - swing * 0.34 * run];
    let toe: V = [s * 0.14, 0, -1];

    switch (player.state) {
      case 'air':
        knee = [s * 0.15, -1.07, -0.2 - (s < 0 ? 0.12 : 0)];
        foot = [s * 0.15, s < 0 ? -1.38 : -1.45, s < 0 ? -0.34 : -0.1];
        break;
      case 'vault':
      case 'mantle': {
        const arc = Math.sin(Math.PI * player.traversalT);
        knee = [s * 0.15 - arc * 0.25, -1.1 + arc * 0.3, -0.2];
        foot = [s * 0.15 - arc * 0.55, -1.45 + arc * 0.5, -0.28];
        break;
      }
      case 'slide':
        hip = [s * 0.15, -0.66, 0.08];
        knee = s < 0 ? [-0.17, -0.53, -0.46] : [0.27, -0.45, -0.4];
        foot = s < 0 ? [-0.11, -0.55, -1.1] : [0.22, -0.62, -0.78];
        toe = [s * 0.1, 0.8, -0.6];
        break;
      case 'zip':
        // hanging: legs trail low so only the shoes show under the landing
        hip = [s * 0.17, -0.95, 0.1];
        knee = [s * 0.19, -1.15, -0.38];
        foot = s < 0 ? [-0.14, -0.94, -0.93] : [0.19, -1.02, -0.86];
        toe = [s * 0.05, 0.55, -0.83];
        break;
      case 'wallrun': {
        const w = player.wallSide;
        knee = [s * 0.13 + w * 0.1, knee[1], knee[2]];
        foot = [s * 0.14 + w * 0.22, foot[1] + 0.05, foot[2]];
        break;
      }
    }

    leg.hip.lerp(this.a.set(...hip), blend);
    leg.knee.lerp(this.a.set(...knee), blend);
    leg.foot.lerp(this.a.set(...foot), blend);
    leg.toe.lerp(this.a.set(...toe).normalize(), blend).normalize();

    segment(leg.thigh, leg.hip, leg.knee, 0.09, this.d);
    leg.kneeBall.position.copy(leg.knee);
    leg.kneeBall.scale.setScalar(0.073);
    segment(leg.shin, leg.knee, leg.foot, 0.072, this.d);
    leg.shoe.position.copy(leg.foot);
    leg.shoe.scale.setScalar(1.15);
    this.orient(leg.shoe, leg.toe, UP);
  }

  /** Points a mesh's -Z along `forward`, keeping its +Y as close to `up` as possible. */
  private orient(mesh: THREE.Mesh, forward: THREE.Vector3, up: THREE.Vector3): void {
    const z = this.b.copy(forward).negate();
    const x = this.c.crossVectors(up, z);
    if (x.lengthSq() < 1e-6) x.set(1, 0, 0);
    x.normalize();
    const y = this.d.crossVectors(z, x);
    mesh.quaternion.setFromRotationMatrix(this.basis.makeBasis(x, y, z));
  }

  private material(color: number, emissive = 0x000000): THREE.MeshLambertMaterial {
    // `transparent` only moves the limbs into the last render list; they stay fully opaque
    const m = new THREE.MeshLambertMaterial({ color, emissive, flatShading: true, transparent: true, fog: false });
    this.materials.push(m);
    return m;
  }

  private keep<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }
}

/** Stretches a unit tube (base at origin, +Y) from one joint to the next. */
function segment(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, radius: number, scratch: THREE.Vector3): void {
  scratch.subVectors(to, from);
  const length = scratch.length();
  mesh.position.copy(from);
  mesh.scale.set(radius, length, radius);
  if (length > 1e-5) mesh.quaternion.setFromUnitVectors(UP, scratch.divideScalar(length));
}

function box(color: number, size: V, at: V, rx = 0, ry = 0): THREE.BufferGeometry {
  return paintGeometry(new THREE.BoxGeometry(...size).rotateX(rx).rotateY(ry).translate(...at), color);
}

function paintGeometry(g: THREE.BufferGeometry, color: number): THREE.BufferGeometry {
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  const data = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(data, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return g;
}

function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const p of parts) p.dispose();
  return merged;
}

/** Wrist at the origin, fingers toward -Z, back of the hand +Y. `thumb` is the thumb's x direction. */
function handGeometry(thumb: number, skin: number, wrap: number): THREE.BufferGeometry {
  const parts = [
    box(skin, [0.09, 0.045, 0.085], [0, 0, -0.045]),
    box(wrap, [0.096, 0.052, 0.028], [0, 0, -0.012]),
    box(skin, [0.028, 0.03, 0.075], [thumb * 0.056, -0.01, -0.052], 0, -thumb * 0.5),
  ];
  for (let i = 0; i < 4; i++) {
    const x = -0.033 + i * 0.022;
    parts.push(box(skin, [0.019, 0.026, 0.05], [x, -0.004, -0.11], -0.25));
    parts.push(box(skin, [0.018, 0.023, 0.035], [x, -0.022, -0.143], -0.8));
  }
  return merge(parts);
}

/** Ankle at the origin, toe toward -Z. Red upper, black heel and toe cap, white sole. */
function shoeGeometry(): THREE.BufferGeometry {
  return merge([
    box(0xf4f6f8, [0.138, 0.036, 0.31], [0, -0.078, -0.075]),
    box(0x101217, [0.142, 0.016, 0.315], [0, -0.102, -0.075]),
    box(0xd3121a, [0.128, 0.07, 0.19], [0, -0.028, -0.05]),
    box(0xd3121a, [0.122, 0.048, 0.085], [0, -0.038, -0.178], -0.12),
    box(0x121419, [0.126, 0.04, 0.035], [0, -0.042, -0.215]),
    box(0x121419, [0.134, 0.105, 0.065], [0, -0.01, 0.055]),
    box(0x121419, [0.108, 0.045, 0.11], [0, 0.028, 0.004]),
    box(0xf4f6f8, [0.062, 0.012, 0.018], [0, 0.011, -0.075]),
    box(0xf4f6f8, [0.062, 0.012, 0.018], [0, 0.011, -0.112]),
  ]);
}
