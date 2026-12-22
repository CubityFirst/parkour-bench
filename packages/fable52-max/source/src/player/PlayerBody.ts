/**
 * The runner's own body, as seen in first person: two arms, two legs and a torso, plus
 * the shadow they cast.
 *
 * Nothing here is authored animation. Hands and feet are given target positions from the
 * movement state (running, sliding, wall running, vaulting, climbing, riding the line),
 * the limbs follow with two-bone inverse kinematics, and everything is eased so states
 * blend into each other.
 *
 * The body is drawn in the main pass with its depth squeezed into the front of the depth
 * range: arms and legs never poke through a wall the player is pressed against.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TAU, clamp, clamp01, damp, lerp, smoothstep } from '../core/math.ts';
import type { FirstPersonCamera } from './FirstPersonCamera.ts';
import type { PlayerController, PlayerEvent } from './PlayerController.ts';
import { TUNING as T } from './Tuning.ts';

const COLOR = {
  sleeve: 0x242930,
  glove: 0x343a43,
  finger: 0x2b3038,
  accent: 0xf5c400,
  top: 0x2a2f37,
  trousers: 0x39414c,
  shoe: 0xe9ecee,
  sole: 0x1c2026,
};

const UPPER_ARM = 0.29;
const FOREARM = 0.27;
const THIGH = 0.46;
const SHIN = 0.47;
const HIP_HEIGHT = 0.93;
/** Hip joint to the top of the shoulders in the torso model. */
const TORSO_LENGTH = 0.55;
const DOWN = new THREE.Vector3(0, -1, 0);

// --------------------------------------------------------------------------- geometry

function paint(geo: THREE.BufferGeometry, color: number, matrix?: THREE.Matrix4): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (matrix) g.applyMatrix4(matrix);
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const colors = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

const mTmp = new THREE.Matrix4();
const qTmp = new THREE.Quaternion();
const sOne = new THREE.Vector3(1, 1, 1);

/** Matrix that carries a shape built around the origin along +Y to start `from`, pointing along `dir`. */
function along(from: THREE.Vector3, dir: THREE.Vector3, length: number): THREE.Matrix4 {
  const d = dir.clone().normalize();
  qTmp.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  return new THREE.Matrix4().compose(from.clone().addScaledVector(d, length / 2), qTmp, sOne);
}

/** Tapered limb segment hanging from the origin along -Y, with rounded joints. */
function segment(length: number, r0: number, r1: number, color: number, extra: THREE.BufferGeometry[] = []): THREE.BufferGeometry {
  const parts = [
    paint(new THREE.CylinderGeometry(r0, r1, length, 12, 1), color, mTmp.makeTranslation(0, -length / 2, 0)),
    paint(new THREE.SphereGeometry(r0, 12, 8), color),
    paint(new THREE.SphereGeometry(r1, 12, 8), color, mTmp.makeTranslation(0, -length, 0)),
    ...extra,
  ];
  return mergeGeometries(parts, false)!;
}

/** A gloved hand hanging from the wrist along -Y; +Z is the palm side, the thumb is on -X. */
function handGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  parts.push(paint(new RoundedBoxGeometry(0.086, 0.1, 0.036, 3, 0.014), COLOR.glove, mTmp.makeTranslation(0, -0.052, 0)));
  // Knuckle pad in the runner's colour.
  parts.push(paint(new RoundedBoxGeometry(0.07, 0.03, 0.012, 2, 0.005), COLOR.accent, mTmp.makeTranslation(0, -0.082, -0.02)));
  const finger = (x: number, len: number): void => {
    const base = new THREE.Vector3(x, -0.098, 0.002);
    const d1 = new THREE.Vector3(0, -Math.cos(0.55), Math.sin(0.55));
    const d2 = new THREE.Vector3(0, -Math.cos(1.35), Math.sin(1.35));
    const l1 = len * 0.55;
    const l2 = len * 0.45;
    parts.push(paint(new THREE.CapsuleGeometry(0.0098, l1, 3, 8), COLOR.finger, along(base, d1, l1)));
    const mid = base.clone().addScaledVector(d1, l1);
    parts.push(paint(new THREE.CapsuleGeometry(0.0092, l2, 3, 8), COLOR.finger, along(mid, d2, l2)));
  };
  finger(-0.031, 0.07);
  finger(-0.0105, 0.078);
  finger(0.0105, 0.074);
  finger(0.031, 0.06);
  // Thumb.
  const tb = new THREE.Vector3(-0.044, -0.03, 0.006);
  const t1 = new THREE.Vector3(-0.45, -0.75, 0.48).normalize();
  const t2 = new THREE.Vector3(0.05, -0.7, 0.71).normalize();
  parts.push(paint(new THREE.CapsuleGeometry(0.0115, 0.04, 3, 8), COLOR.finger, along(tb, t1, 0.04)));
  parts.push(paint(new THREE.CapsuleGeometry(0.0105, 0.03, 3, 8), COLOR.finger, along(tb.clone().addScaledVector(t1, 0.04), t2, 0.03)));
  return mergeGeometries(parts, false)!;
}

/** A running shoe; the ankle is at the origin, the toe points along -Z. */
function shoeGeometry(): THREE.BufferGeometry {
  return mergeGeometries(
    [
      paint(new RoundedBoxGeometry(0.1, 0.075, 0.26, 3, 0.03), COLOR.shoe, mTmp.makeTranslation(0, -0.045, -0.065)),
      paint(new RoundedBoxGeometry(0.104, 0.028, 0.268, 2, 0.012), COLOR.sole, mTmp.makeTranslation(0, -0.085, -0.065)),
      paint(new RoundedBoxGeometry(0.106, 0.016, 0.16, 2, 0.006), COLOR.accent, mTmp.makeTranslation(0, -0.062, -0.03)),
    ],
    false,
  )!;
}

// ------------------------------------------------------------------------------- rig

interface Limb {
  upper: THREE.Mesh;
  lower: THREE.Mesh;
  end: THREE.Mesh;
  /** Current end position (hand / ankle) in the limb's frame. */
  pos: THREE.Vector3;
  /** Current facing hint for the end (palm normal / toe direction). */
  aim: THREE.Vector3;
}

const vA = new THREE.Vector3();
const vB = new THREE.Vector3();
const vC = new THREE.Vector3();
const vD = new THREE.Vector3();
const basis = new THREE.Matrix4();

/**
 * Two-bone IK. Places `upper` at the root pointing at the joint, `lower` from the joint
 * to the target. `pole` says which way the joint (elbow / knee) bends.
 */
function solve(limb: Limb, root: THREE.Vector3, target: THREE.Vector3, pole: THREE.Vector3, a: number, b: number): void {
  const toTarget = vA.copy(target).sub(root);
  const raw = toTarget.length();
  const d = clamp(raw, Math.abs(a - b) + 0.01, a + b - 0.004);
  if (raw > 1e-5) toTarget.multiplyScalar(1 / raw);
  else toTarget.set(0, -1, 0);
  const cos = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const sin = Math.sqrt(1 - cos * cos);
  // Bend direction: the pole with its component along the limb removed.
  const bend = vB.copy(pole).addScaledVector(toTarget, -pole.dot(toTarget));
  if (bend.lengthSq() < 1e-6) bend.set(0, 0, 1);
  bend.normalize();
  const joint = vC.copy(root).addScaledVector(toTarget, a * cos).addScaledVector(bend, a * sin);
  const end = vD.copy(root).addScaledVector(toTarget, d);

  limb.upper.position.copy(root);
  limb.upper.quaternion.setFromUnitVectors(DOWN, vA.copy(joint).sub(root).normalize());
  limb.lower.position.copy(joint);
  const lowerDir = vA.copy(end).sub(joint).normalize();
  limb.lower.quaternion.setFromUnitVectors(DOWN, lowerDir);
  limb.end.position.copy(end);
}

export class PlayerBody {
  /** Arms: at the eye, turning with the view. */
  private readonly chest = new THREE.Group();
  /** Legs and torso: at the feet, turning with the heading only. */
  private readonly lower = new THREE.Group();
  private readonly head: THREE.Mesh;
  private readonly torso: THREE.Mesh;
  private readonly arms: [Limb, Limb];
  private readonly legs: [Limb, Limb];
  private readonly projection = { value: new THREE.Matrix4() };
  private readonly bodyCamera = new THREE.PerspectiveCamera(60, 1, 0.03, 30);
  private readonly camera: THREE.PerspectiveCamera;

  private hipY = HIP_HEIGHT;
  private hipZ = 0.12;
  private lean = 0;
  private chestPitch = 0;
  private visible = false;
  private landKick = 0;
  private time = 0;

  private readonly tHand: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly tPalm: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly tPole: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly pole: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-0.3, -1, 0.25), new THREE.Vector3(0.3, -1, 0.25)];
  /** Where the hands hold the zip-line trolley, in the chest frame. */
  private readonly gripL = new THREE.Vector3();
  private readonly gripR = new THREE.Vector3();
  private gripSet = false;
  private gripWorld = false;
  private readonly gripWorldL = new THREE.Vector3();
  private readonly gripWorldR = new THREE.Vector3();
  private readonly tFoot: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly tToe: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  /** Which way the knees bend (target and smoothed value). */
  private readonly tKnee: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly knee: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(-0.1, 0.6, -1), new THREE.Vector3(0.1, 0.6, -1)];

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 });
    const projection = this.projection;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uBodyProjection = projection;
      shader.vertexShader = `uniform mat4 uBodyProjection;\n${shader.vertexShader}`.replace(
        '#include <project_vertex>',
        (THREE.ShaderChunk as Record<string, string>).project_vertex.replace(
          'gl_Position = projectionMatrix * mvPosition;',
          // Own near plane, and depth squeezed into the front tenth of the range.
          'gl_Position = uBodyProjection * mvPosition;\n\tgl_Position.z = gl_Position.z * 0.1 - 0.9 * gl_Position.w;',
        ),
      );
    };
    material.customProgramCacheKey = () => 'parapet-body';

    const mesh = (geo: THREE.BufferGeometry, parent: THREE.Object3D): THREE.Mesh => {
      const m = new THREE.Mesh(geo, material);
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      parent.add(m);
      return m;
    };

    // --- arms
    const band = paint(new THREE.CylinderGeometry(0.0375, 0.036, 0.03, 12, 1), COLOR.accent, mTmp.makeTranslation(0, -FOREARM + 0.035, 0));
    const upperArm = segment(UPPER_ARM, 0.052, 0.044, COLOR.sleeve);
    const foreArm = segment(FOREARM, 0.044, 0.034, COLOR.sleeve, [band]);
    const hand = handGeometry();
    const makeArm = (side: number): Limb => {
      const end = mesh(hand, this.chest);
      end.scale.x = side; // mirrored for the left hand
      return { upper: mesh(upperArm, this.chest), lower: mesh(foreArm, this.chest), end, pos: new THREE.Vector3(side * 0.24, -0.52, -0.16), aim: new THREE.Vector3(-side, 0, 0) };
    };
    this.arms = [makeArm(-1), makeArm(1)];

    // --- legs and torso
    const thigh = segment(THIGH, 0.078, 0.058, COLOR.trousers);
    const shin = segment(SHIN, 0.058, 0.043, COLOR.trousers);
    const shoe = shoeGeometry();
    const makeLeg = (side: number): Limb => ({
      upper: mesh(thigh, this.lower),
      lower: mesh(shin, this.lower),
      end: mesh(shoe, this.lower),
      pos: new THREE.Vector3(side * 0.1, 0.09, 0),
      aim: new THREE.Vector3(0, 0, -1),
    });
    this.legs = [makeLeg(-1), makeLeg(1)];
    const torsoGeo = mergeGeometries(
      [
        paint(new RoundedBoxGeometry(0.4, 0.5, 0.22, 3, 0.09), COLOR.top, mTmp.makeTranslation(0, 0.3, 0)),
        paint(new RoundedBoxGeometry(0.34, 0.2, 0.2, 3, 0.08), COLOR.trousers, mTmp.makeTranslation(0, 0.02, 0)),
      ],
      false,
    )!;
    this.torso = mesh(torsoGeo, this.lower);

    // The head is never seen, but it has to be in the shadow.
    const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 8), ghost);
    this.head.castShadow = true;
    this.head.frustumCulled = false;
    this.lower.add(this.head);

    scene.add(this.chest, this.lower);
    this.setVisible(false);
  }

  setAspect(aspect: number): void {
    this.bodyCamera.aspect = aspect;
  }

  setVisible(visible: boolean): void {
    if (visible === this.visible) return;
    this.visible = visible;
    this.chest.visible = visible;
    this.lower.visible = visible;
  }

  reset(): void {
    this.hipY = HIP_HEIGHT;
    this.hipZ = 0.12;
    this.lean = 0;
    this.landKick = 0;
    for (const side of [0, 1] as const) {
      const s = side === 0 ? -1 : 1;
      this.arms[side].pos.set(s * 0.24, -0.52, -0.16);
      this.arms[side].aim.set(-s, 0, 0);
      this.legs[side].pos.set(s * 0.1, 0.09, 0);
      this.legs[side].aim.set(0, 0, -1);
      this.knee[side].set(s * 0.1, 0.6, -1);
    }
  }

  /** World positions of the two grips on the zip-line trolley (null when not riding). */
  setGrips(left: THREE.Vector3 | null, right: THREE.Vector3 | null): void {
    this.gripWorld = !!left && !!right;
    if (left && right) {
      this.gripWorldL.copy(left);
      this.gripWorldR.copy(right);
    }
  }

  handleEvent(e: PlayerEvent): void {
    if (e.type === 'land') this.landKick = Math.min(1, e.speed / 16);
  }

  // ---------------------------------------------------------------------------- pose

  /** Fills the target positions for the current movement state. */
  private pose(player: PlayerController, dt: number): { rate: number; hipY: number; hipZ: number; lean: number; pitch: number } {
    const b = player.body;
    const [lh, rh] = this.tHand;
    const [lp, rp] = this.tPalm;
    const [lf, rf] = this.tFoot;
    const [lt, rt] = this.tToe;
    const speed = player.speed;
    const cycle = player.stride * 0.5;
    const pl = cycle - Math.floor(cycle);
    const pr = (pl + 0.5) % 1;
    let rate = 16;
    let hipY = HIP_HEIGHT;
    let hipZ = 0.12;
    let lean = 0;
    let pitch = 0.55;

    lp.set(1, 0, 0);
    rp.set(-1, 0, 0);
    // Elbows hang below the hands unless a pose says otherwise.
    this.tPole[0].set(-0.3, -1, 0.25);
    this.tPole[1].set(0.3, -1, 0.25);
    lt.set(0, 0, -1);
    rt.set(0, 0, -1);
    // Knees point ahead, and upwards when the leg is stretched out in front.
    this.tKnee[0].set(-0.1, 0.6, -1);
    this.tKnee[1].set(0.1, 0.6, -1);

    // Foot path of a running stride, used on the ground and (shortened) on a wall.
    const stride = (p: number, out: THREE.Vector3, side: number, amount: number): void => {
      const reach = 0.16 + 0.2 * amount;
      if (p < 0.5) {
        const k = p / 0.5;
        out.set(side * 0.1, 0.09, lerp(-reach, reach * 0.9, k));
      } else {
        const k = (p - 0.5) / 0.5;
        out.set(side * 0.1, 0.09 + Math.sin(k * Math.PI) * (0.1 + 0.2 * amount), lerp(reach * 0.9, -reach, k));
      }
    };

    if (player.zip) {
      // Hanging from the trolley bar (the grips are given in world space), legs trailing.
      const sway = Math.sin(this.time * 2.1) * 0.05;
      if (this.gripSet) {
        lh.copy(this.gripL);
        rh.copy(this.gripR);
      } else {
        lh.set(-0.2, T.zipHang - T.eyeStand - 0.2, -0.34);
        rh.set(0.2, T.zipHang - T.eyeStand - 0.2, -0.34);
      }
      lp.set(0, -0.3, -1);
      rp.set(0, -0.3, -1);
      this.tPole[0].set(-1, -0.4, 0.2);
      this.tPole[1].set(1, -0.4, 0.2);
      lf.set(-0.11, 0.4 + sway, -0.5);
      rf.set(0.11, 0.3 - sway, -0.32);
      lt.set(0, -0.5, -0.86);
      rt.set(0, -0.5, -0.86);
      hipZ = 0.16;
      pitch = 0;
      rate = 30;
    } else if (player.move) {
      const k = clamp01(player.move.elapsed / player.move.total);
      rate = 24;
      if (player.move.kind === 'vault') {
        // One hand plants on the obstacle, the legs swing past on the other side.
        const pass = smoothstep(0.1, 0.95, k);
        const tuck = Math.sin(k * Math.PI);
        lh.set(-0.3, -0.58, lerp(-0.34, 0.24, pass));
        lp.set(0, -1, 0);
        rh.set(0.27, -0.3 + 0.06 * tuck, -0.4);
        lf.set(0.16 + 0.1 * tuck, 0.16 + 0.42 * tuck, -0.1 - 0.42 * tuck);
        rf.set(0.3 + 0.12 * tuck, 0.12 + 0.34 * tuck, 0.12 - 0.5 * tuck);
        lt.set(0.3, 0.2, -0.93);
        rt.set(0.3, 0.2, -0.93);
        hipY = HIP_HEIGHT - 0.3 * tuck;
        lean = -0.2 * tuck;
      } else {
        // Climb: reach for the edge, pull, then press down as the body comes over.
        const press = smoothstep(0.3, 0.9, k);
        lh.set(-0.21, lerp(0.02, -0.5, press), lerp(-0.4, -0.2, press));
        rh.set(0.21, lerp(0.02, -0.5, press), lerp(-0.4, -0.2, press));
        lp.set(0, -1, 0);
        rp.set(0, -1, 0);
        const step = smoothstep(0.45, 1, k);
        lf.set(-0.1, 0.12 + 0.3 * step, -0.02 - 0.2 * step);
        rf.set(0.1, 0.09, 0.1);
        pitch = 0.3;
      }
    } else if (player.wallRunning) {
      // The wall-side hand reaches for the wall, the other arm balances.
      const w = player.wallSide > 0 ? 1 : 0;
      const o = 1 - w;
      const s = player.wallSide;
      const swing = Math.cos(pl * TAU) * 0.08;
      this.tHand[w].set(s * 0.44, -0.16 + swing * 0.4, -0.34);
      this.tPalm[w].set(s, 0, 0);
      this.tHand[o].set(-s * 0.3, -0.34 - swing, -0.3);
      this.tPalm[o].set(s, 0, 0);
      stride(pl, lf, -1, 0.75);
      stride(pr, rf, 1, 0.75);
      // Feet drift towards the wall they are running on.
      lf.x += s * 0.1;
      rf.x += s * 0.1;
      lean = s * 0.2;
    } else if (player.sliding) {
      // Feet first, hips ahead of the head; one hand trails on the ground. The leading
      // leg is stretched out, the other one is tucked with its knee out to the side.
      lh.set(-0.28, -0.32, -0.36);
      rh.set(0.44, -0.54, 0.12);
      rp.set(0, -1, 0);
      lf.set(-0.1, 0.2, -1.12);
      rf.set(0.17, 0.15, -0.8);
      lt.set(0, 0.5, -0.86);
      rt.set(0.12, 0.3, -0.95);
      this.tKnee[0].set(-0.25, 1, -0.2);
      this.tKnee[1].set(0.82, 0.78, -0.1);
      hipY = 0.17;
      hipZ = -0.22;
      pitch = 0.25;
      rate = 14;
    } else if (!b.onGround) {
      // Airborne: arms out for balance, legs tucked a little; they open as the fall speeds up.
      const fall = clamp(-b.vy * 0.02, -0.1, 0.24);
      lh.set(-0.3, -0.36 + fall, -0.32);
      rh.set(0.3, -0.36 + fall, -0.32);
      lf.set(-0.1, 0.3 - fall * 0.5, -0.2);
      rf.set(0.1, 0.16 - fall * 0.3, 0.14);
      lt.set(0, -0.35, -0.94);
      rt.set(0, -0.35, -0.94);
      rate = 11;
    } else {
      // Standing, walking, running, crouching.
      const run = smoothstep(1.2, T.sprintSpeed, speed);
      const sprint = smoothstep(T.walkSpeed, T.sprintSpeed + 1, speed);
      const swingL = -Math.cos(pl * TAU);
      const swingR = Math.cos(pl * TAU);
      const hand = (out: THREE.Vector3, side: number, swing: number): void => {
        const k = 0.5 + 0.5 * swing;
        // Back of the swing ... front of the swing (which rises into view when sprinting).
        const fx = side * lerp(0.26, 0.17, k);
        const fy = lerp(-0.5, lerp(-0.34, -0.24, sprint), k);
        const fz = lerp(0.0, lerp(-0.36, -0.46, sprint), k);
        out.set(lerp(side * 0.24, fx, run), lerp(-0.52, fy, run), lerp(-0.16, fz, run));
      };
      hand(lh, -1, swingL);
      hand(rh, 1, swingR);
      if (speed > 0.6) {
        stride(pl, lf, -1, run);
        stride(pr, rf, 1, run);
      } else {
        lf.set(-0.1, 0.09, 0.02);
        rf.set(0.1, 0.09, -0.04);
      }
      if (player.crouching) {
        // Low squat: hips back, back bent forward, knees ahead of the feet and a little
        // apart - all of it below a level view, and in sight when looking down.
        hipY = 0.48;
        hipZ = 0.38;
        lf.z += 0.12;
        rf.z += 0.12;
        this.tKnee[0].set(-0.5, 0.6, -1);
        this.tKnee[1].set(0.5, 0.6, -1);
      }
      hipY -= this.landKick * 0.16;
      rate = 20;
    }
    this.landKick = Math.max(0, this.landKick - dt * 4);
    return { rate, hipY, hipZ, lean, pitch };
  }

  // ---------------------------------------------------------------------------- frame

  update(player: PlayerController, fp: FirstPersonCamera, alpha: number, dt: number): void {
    this.setVisible(true);
    this.time += dt;
    const cam = this.camera;

    // Projection for the body: the view's own field of view, but a much closer near plane.
    const bc = this.bodyCamera;
    if (bc.fov !== cam.fov || bc.aspect !== cam.aspect) {
      bc.fov = cam.fov;
      bc.aspect = cam.aspect;
      bc.updateProjectionMatrix();
    }
    this.projection.value.copy(bc.projectionMatrix);

    // Frames first: the zip-line grips are converted into the chest frame below.
    this.chest.position.copy(cam.position);
    this.chest.rotation.set(fp.pitch * this.chestPitch, fp.yaw, fp.roll * 0.6 + this.lean * 0.4, 'YXZ');
    this.chest.updateMatrixWorld();
    this.gripSet = false;
    if (player.zip && this.gripWorld) {
      this.chest.worldToLocal(this.gripL.copy(this.gripWorldL));
      this.chest.worldToLocal(this.gripR.copy(this.gripWorldR));
      this.gripSet = true;
    }

    const target = this.pose(player, dt);
    const k = 1 - Math.exp(-target.rate * dt);
    for (const side of [0, 1] as const) {
      this.arms[side].pos.lerp(this.tHand[side], k);
      this.arms[side].aim.lerp(this.tPalm[side], k).normalize();
      this.pole[side].lerp(this.tPole[side], k);
      this.legs[side].pos.lerp(this.tFoot[side], k);
      this.legs[side].aim.lerp(this.tToe[side], k).normalize();
      this.knee[side].lerp(this.tKnee[side], k);
    }
    this.hipY = damp(this.hipY, target.hipY, 14, dt);
    this.hipZ = damp(this.hipZ, target.hipZ, 14, dt);
    this.lean = damp(this.lean, target.lean, 10, dt);
    this.chestPitch = damp(this.chestPitch, target.pitch, 10, dt);

    // --- frames
    const feetY = fp.eye.y - lerp(player.prevEyeHeight, player.eyeHeight, alpha);
    this.lower.position.set(fp.eye.x, feetY, fp.eye.z);
    this.lower.rotation.set(0, fp.yaw, this.lean * 0.5, 'YXZ');

    // --- arms (chest frame: +X right, +Y up, -Z forward)
    for (const side of [0, 1] as const) {
      const s = side === 0 ? -1 : 1;
      const arm = this.arms[side];
      const shoulder = vD.set(s * 0.2, -0.2, 0.06).clone();
      solve(arm, shoulder, arm.pos, this.pole[side], UPPER_ARM, FOREARM);
      // Hand: fingers continue the forearm, palm turned towards its hint.
      const fingers = vA.set(0, -1, 0).applyQuaternion(arm.lower.quaternion);
      const palm = vB.copy(arm.aim).addScaledVector(fingers, -arm.aim.dot(fingers));
      if (palm.lengthSq() < 1e-5) palm.set(0, 0, -1);
      palm.normalize();
      const xAxis = vC.copy(fingers).negate().cross(palm).normalize();
      basis.makeBasis(xAxis, fingers.clone().negate(), palm);
      arm.end.quaternion.setFromRotationMatrix(basis);
    }

    // --- legs and torso (body frame at the feet)
    const eyeLocal = lerp(player.prevEyeHeight, player.eyeHeight, alpha);
    const hipY = Math.min(this.hipY, eyeLocal - 0.16);
    this.torso.position.set(0, hipY, this.hipZ);
    // The trunk runs from the hips to the shoulders, and the shoulders stay below and
    // behind the eyes in every pose - so the chest shows when looking down, but can never
    // cut into a level view (in a slide the trunk leans back and shortens a little).
    const spineY = Math.max(0.12, eyeLocal - 0.16 - hipY);
    const spineZ = 0.1 - this.hipZ;
    this.torso.rotation.set(Math.atan2(spineZ, spineY), 0, 0);
    this.torso.scale.set(1, clamp(Math.hypot(spineY, spineZ) / TORSO_LENGTH, 0.5, 1.05), 1);
    this.head.position.set(0, eyeLocal + 0.04, 0.06);
    for (const side of [0, 1] as const) {
      const s = side === 0 ? -1 : 1;
      const leg = this.legs[side];
      const hip = vD.set(s * 0.1, hipY, this.hipZ).clone();
      solve(leg, hip, leg.pos, this.knee[side], THIGH, SHIN);
      // Shoe: sole follows the shin a little, toe along the hint.
      const toe = vA.copy(leg.aim);
      const up = vB.set(0, 1, 0).addScaledVector(toe, -toe.y).normalize();
      const xAxis = vC.copy(up).cross(toe.clone().negate()).normalize();
      basis.makeBasis(xAxis, up, toe.clone().negate());
      leg.end.quaternion.setFromRotationMatrix(basis);
    }
  }
}
