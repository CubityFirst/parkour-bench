/**
 * PlayerBody – subtle first-person body visualization.
 *
 * Low-poly arms/hands (and legs/feet) live in their own overlay scene with their
 * own camera. The overlay is drawn on top of the finished frame after a depth
 * clear, so the body can never clip into world geometry. Poses keep the limbs in
 * the lower periphery of the screen; most of the time they sit below the bottom
 * edge and are frustum-culled entirely (no draw calls).
 *
 * Coordinate conventions
 * ----------------------
 * - Arms are authored in *camera space* (x right, y up, -z forward) for an 80°
 *   vertical FOV at 16:9. At runtime their x/y are rescaled so their on-screen
 *   placement stays the same for any FOV (including the speed FOV kick) / aspect.
 * - Legs are authored in *level body space* (yaw-aligned, eye at the origin) and
 *   counter-rotated by the camera pitch, so they stay physically where the body
 *   is. They are shown only during slides (swept in from below the view);
 *   standing feet when looking straight down were deliberately skipped, since
 *   torso-less feet read poorly.
 *
 * Animation model
 * ---------------
 * Every frame each limb gets a target pose from the gameplay state. Targets are
 * followed with critically damped springs (no popping, velocity-continuous).
 * Periodic motion (arm pump) is driven directly by the stride phase
 * and added *after* smoothing, scaled by a smoothed weight, so it never lags.
 *
 * Draw calls: 12 meshes total (per arm: upper arm, forearm, hand; per leg: thigh,
 * shin, shoe), one shared vertex-coloured material.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type BodyState = 'idle' | 'walk' | 'sprint' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle';

export interface BodyPose {
  state: BodyState;
  /** Horizontal speed / sprint top speed (0..~1.2). */
  speed01: number;
  /** Stride phase in radians; one full cycle = two steps. */
  phase: number;
  /** During wallrun: -1 = wall on the player's left, 1 = right. */
  wallSide: -1 | 0 | 1;
  /** 0..1 progress through the current vault/mantle (0 otherwise). */
  actionT: number;
  /** Camera pitch in radians (negative = looking down). */
  pitch: number;
  /** Player vertical velocity in m/s. */
  verticalVel: number;
}

// ---------------------------------------------------------------------------
// Tunables
// ---------------------------------------------------------------------------

const UPPER_ARM_LEN = 0.3;
const FOREARM_LEN = 0.29;
const THIGH_LEN = 0.45;
const SHIN_LEN = 0.44;

/** Arm poses are authored for this vertical FOV / aspect. */
const REF_TAN = Math.tan(THREE.MathUtils.degToRad(80 / 2));
const REF_ASPECT = 16 / 9;

/** Spring stiffness (rad/s) for normal pose changes and for fast vault/mantle actions. */
const OMEGA_SLOW = 9;
const OMEGA_NORMAL = 11;
const OMEGA_ACTION = 24;
const OMEGA_LEGS = 10;
/** Where the legs park (relative to the slide pose) when not sliding: below/behind the view. */
const LEG_PARK_OFFSET = new THREE.Vector3(0, -0.75, 0.35);

const COLOR = {
  sleeve: 0xeceef1,
  sleeveCuff: 0xc8cdd3,
  glove: 0x24262b,
  skin: 0xd2a084,
  red: 0xd8251b,
  trousers: 0xe9ebee,
  trouserCuff: 0xcfd3d8,
  shoeRed: 0xd02219,
  shoeBlack: 0x1b1c20,
  sole: 0x2a2b2f,
} as const;

// ---------------------------------------------------------------------------
// Small math helpers (module-level scratch objects, no per-frame allocation)
// ---------------------------------------------------------------------------

const clamp = THREE.MathUtils.clamp;
const smoothstep = THREE.MathUtils.smoothstep;

const _v0 = new THREE.Vector3();
const _v1 = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _m4 = new THREE.Matrix4();

/** Exponential smoothing of a scalar towards a target, frame-rate independent. */
function damp(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

/** Pump curve: a sine with slightly snappier extremes. */
function pumpShape(s: number): number {
  return Math.sign(s) * Math.pow(Math.abs(s), 0.8);
}

const AXES = ['x', 'y', 'z'] as const;

/**
 * Critically damped spring on a Vector3 (closed-form approximation, stable for
 * any dt). `omega` is the natural frequency: higher = snappier.
 */
class Spring3 {
  readonly value = new THREE.Vector3();
  private readonly vel = new THREE.Vector3();

  constructor(x: number, y: number, z: number) {
    this.value.set(x, y, z);
  }

  step(target: THREE.Vector3, omega: number, dt: number): THREE.Vector3 {
    const k = omega * dt;
    const e = 1 / (1 + k + 0.48 * k * k + 0.235 * k * k * k);
    for (const a of AXES) {
      const change = this.value[a] - target[a];
      const temp = (this.vel[a] + omega * change) * dt;
      this.vel[a] = (this.vel[a] - omega * temp) * e;
      this.value[a] = target[a] + (change + temp) * e;
    }
    return this.value;
  }

  /** Jumps to `target` with zero velocity. */
  snap(target: THREE.Vector3): void {
    this.value.copy(target);
    this.vel.set(0, 0, 0);
  }
}

/**
 * Places `obj` at `origin` with its local +Y along `yDir` and local +Z as close
 * as possible to `zHint` (orthonormalized).
 */
function orient(obj: THREE.Object3D, origin: THREE.Vector3, yDir: THREE.Vector3, zHint: THREE.Vector3): void {
  _y.copy(yDir).normalize();
  _z.copy(zHint).addScaledVector(_y, -zHint.dot(_y));
  if (_z.lengthSq() < 1e-8) {
    // Hint parallel to the axis: pick any perpendicular.
    _z.set(Math.abs(_y.x) < 0.9 ? 1 : 0, Math.abs(_y.x) < 0.9 ? 0 : 1, 0);
    _z.addScaledVector(_y, -_z.dot(_y));
  }
  _z.normalize();
  _x.crossVectors(_y, _z);
  _m4.makeBasis(_x, _y, _z);
  obj.quaternion.setFromRotationMatrix(_m4);
  obj.position.copy(origin);
}

/**
 * Two-bone IK. Writes the joint (elbow/knee) position into `outJoint` and the
 * (possibly reach-clamped) end effector into `end`.
 */
function solveTwoBone(
  root: THREE.Vector3,
  end: THREE.Vector3,
  l1: number,
  l2: number,
  pole: THREE.Vector3,
  outJoint: THREE.Vector3,
): void {
  _v0.subVectors(end, root);
  let d = _v0.length();
  if (d < 1e-5) {
    _v0.set(0, -1, 0);
    d = 1e-5;
  } else {
    _v0.divideScalar(d);
  }
  const maxReach = l1 + l2 - 1e-4;
  const minReach = Math.abs(l1 - l2) + 0.02;
  const dc = clamp(d, minReach, maxReach);
  if (dc !== d) end.copy(root).addScaledVector(_v0, dc);
  const a = (l1 * l1 - l2 * l2 + dc * dc) / (2 * dc);
  const h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  // Pole direction projected onto the plane perpendicular to root->end.
  _v1.copy(pole).addScaledVector(_v0, -pole.dot(_v0));
  if (_v1.lengthSq() < 1e-8) _v1.set(0, -1, 0);
  _v1.normalize();
  outJoint.copy(root).addScaledVector(_v0, a).addScaledVector(_v1, h);
}

// ---------------------------------------------------------------------------
// Geometry construction (merged, vertex-coloured, flat-shaded low-poly parts)
// ---------------------------------------------------------------------------

/** Converts to non-indexed, drops UVs and paints a uniform vertex colour. */
function paint(geo: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (g.getAttribute('uv')) g.deleteAttribute('uv');
  const c = new THREE.Color(hex); // sRGB hex -> linear working space
  const n = g.getAttribute('position').count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = c.r;
    arr[i * 3 + 1] = c.g;
    arr[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** Tapered prism along +Y from 0 (radius rBase) to len (radius rTip). */
function limb(len: number, rBase: number, rTip: number, sides: number): THREE.CylinderGeometry {
  const g = new THREE.CylinderGeometry(rTip, rBase, len, sides, 1);
  g.translate(0, len / 2, 0);
  return g;
}

/** Upper arm: shoulder at origin, elbow at +Y = UPPER_ARM_LEN. */
function buildUpperArmGeometry(): THREE.BufferGeometry {
  const elbow = new THREE.IcosahedronGeometry(0.05, 0);
  elbow.translate(0, UPPER_ARM_LEN, 0);
  return mergeParts([paint(limb(UPPER_ARM_LEN, 0.058, 0.05, 6), COLOR.sleeve), paint(elbow, COLOR.sleeve)]);
}

/** Forearm sleeve: elbow at origin, wrist at +Y = FOREARM_LEN, slightly gray cuff. */
function buildForearmGeometry(): THREE.BufferGeometry {
  const cuff = limb(0.035, 0.046, 0.044, 6);
  cuff.translate(0, FOREARM_LEN - 0.035, 0);
  return mergeParts([paint(limb(FOREARM_LEN, 0.05, 0.04, 6), COLOR.sleeve), paint(cuff, COLOR.sleeveCuff)]);
}

/**
 * Right hand in a dark fingerless glove with a red stripe across the back.
 * Wrist at origin, fingers along +Y, back of hand +Z, thumb on -X.
 * (The left hand is the same geometry mirrored with scale.x = -1.)
 */
function buildHandGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Glove cuff wrapping the wrist.
  const cuff = limb(0.05, 0.04, 0.037, 8);
  cuff.translate(0, -0.025, 0);
  parts.push(paint(cuff, COLOR.glove));
  // Palm block.
  const palm = new THREE.BoxGeometry(0.082, 0.095, 0.032);
  palm.translate(0, 0.07, 0);
  parts.push(paint(palm, COLOR.glove));
  // Red diagonal stripe on the back of the hand.
  const stripe = new THREE.BoxGeometry(0.09, 0.016, 0.006);
  stripe.rotateZ(0.32);
  stripe.translate(0, 0.072, 0.017);
  parts.push(paint(stripe, COLOR.red));
  // Knuckle band where the glove ends.
  const knuckles = new THREE.BoxGeometry(0.084, 0.022, 0.034);
  knuckles.translate(0, 0.126, 0);
  parts.push(paint(knuckles, COLOR.glove));
  // Bare fingers, slightly curled towards the palm (-Z).
  const fingerLens = [0.064, 0.07, 0.066, 0.054];
  const fingerX = [-0.03, -0.01, 0.01, 0.03];
  for (let i = 0; i < 4; i++) {
    const f = new THREE.BoxGeometry(0.018, fingerLens[i], 0.02);
    f.translate(0, fingerLens[i] / 2, 0);
    f.rotateX(-0.38);
    f.translate(fingerX[i], 0.135, -0.002);
    parts.push(paint(f, COLOR.skin));
  }
  // Thumb: gloved base + bare tip, angled out to -X and towards the palm.
  const thumbBase = new THREE.BoxGeometry(0.024, 0.05, 0.024);
  thumbBase.translate(0, 0.025, 0);
  const thumbTip = new THREE.BoxGeometry(0.02, 0.034, 0.021);
  thumbTip.translate(0, 0.067, 0);
  for (const t of [thumbBase, thumbTip]) {
    t.rotateZ(0.5);
    t.rotateX(-0.6);
    t.translate(-0.034, 0.03, -0.012);
  }
  parts.push(paint(thumbBase, COLOR.glove), paint(thumbTip, COLOR.skin));
  return mergeParts(parts);
}

/** Thigh: hip at origin, knee at +Y = THIGH_LEN. */
function buildThighGeometry(): THREE.BufferGeometry {
  return mergeParts([paint(limb(THIGH_LEN, 0.085, 0.066, 6), COLOR.trousers)]);
}

/** Shin: knee at origin (rounded knee cap), ankle at +Y = SHIN_LEN, gray trouser cuff. */
function buildShinGeometry(): THREE.BufferGeometry {
  const knee = new THREE.IcosahedronGeometry(0.064, 0);
  const cuff = limb(0.05, 0.06, 0.062, 6);
  cuff.translate(0, SHIN_LEN - 0.06, 0);
  return mergeParts([
    paint(limb(SHIN_LEN, 0.062, 0.052, 6), COLOR.trousers),
    paint(knee, COLOR.trousers),
    paint(cuff, COLOR.trouserCuff),
  ]);
}

/** Red-and-black running shoe: ankle at origin, toe along +Y, top of foot +Z. */
function buildShoeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const sole = new THREE.BoxGeometry(0.1, 0.27, 0.028);
  sole.translate(0, 0.06, -0.086);
  parts.push(paint(sole, COLOR.sole));
  const upper = new THREE.BoxGeometry(0.09, 0.24, 0.058);
  upper.translate(0, 0.055, -0.045);
  parts.push(paint(upper, COLOR.shoeRed));
  const toe = new THREE.BoxGeometry(0.086, 0.05, 0.04);
  toe.rotateX(-0.5);
  toe.translate(0, 0.17, -0.05);
  parts.push(paint(toe, COLOR.shoeRed));
  const collar = new THREE.BoxGeometry(0.088, 0.09, 0.05);
  collar.translate(0, -0.02, -0.01);
  parts.push(paint(collar, COLOR.shoeBlack));
  const laces = new THREE.BoxGeometry(0.042, 0.11, 0.008);
  laces.translate(0, 0.085, -0.014);
  parts.push(paint(laces, COLOR.shoeBlack));
  const sideBand = new THREE.BoxGeometry(0.094, 0.026, 0.05);
  sideBand.rotateX(0.7);
  sideBand.translate(0, 0.05, -0.05);
  parts.push(paint(sideBand, COLOR.shoeBlack));
  return mergeParts(parts);
}

// ---------------------------------------------------------------------------
// Limb rigs
// ---------------------------------------------------------------------------

interface ArmTarget {
  pos: THREE.Vector3; // wrist, camera space (reference FOV)
  finger: THREE.Vector3; // finger direction
  palm: THREE.Vector3; // direction the palm faces
  pump: number; // weight of the stride-driven pump oscillation
  omega: number; // spring stiffness for this pose
}

class ArmRig {
  readonly wrist: Spring3;
  readonly finger = new Spring3(0, 0.3, -1);
  readonly palm: Spring3;
  pump = 0;
  // Per-frame solved joints (camera space).
  readonly shoulderPos = new THREE.Vector3();
  readonly wristPos = new THREE.Vector3();
  readonly elbowPos = new THREE.Vector3();

  constructor(
    readonly side: 1 | -1,
    readonly upper: THREE.Mesh,
    readonly fore: THREE.Mesh,
    readonly hand: THREE.Mesh,
  ) {
    this.wrist = new Spring3(0.24 * side, -0.66, -0.2);
    this.palm = new Spring3(-side, -0.3, 0);
  }
}

interface LegTarget {
  hip: THREE.Vector3;
  ankle: THREE.Vector3;
  fwd: THREE.Vector3; // toe direction
  up: THREE.Vector3; // top-of-foot direction
  pole: THREE.Vector3; // knee direction
}

class LegRig {
  readonly hip: Spring3;
  readonly ankle: Spring3;
  readonly fwd = new Spring3(0, 0, -1);
  readonly up = new Spring3(0, 1, 0);
  readonly pole = new Spring3(0, 0.1, -1);
  readonly anklePos = new THREE.Vector3();
  readonly kneePos = new THREE.Vector3();

  constructor(
    readonly side: 1 | -1,
    readonly thigh: THREE.Mesh,
    readonly shin: THREE.Mesh,
    readonly shoe: THREE.Mesh,
  ) {
    this.hip = new Spring3(0, 0, 0);
    this.ankle = new Spring3(0, 0, 0);
  }
}

function makeArmTarget(): ArmTarget {
  return { pos: new THREE.Vector3(), finger: new THREE.Vector3(), palm: new THREE.Vector3(), pump: 0, omega: OMEGA_NORMAL };
}

function makeLegTarget(): LegTarget {
  return {
    hip: new THREE.Vector3(),
    ankle: new THREE.Vector3(),
    fwd: new THREE.Vector3(),
    up: new THREE.Vector3(),
    pole: new THREE.Vector3(),
  };
}

// ---------------------------------------------------------------------------
// PlayerBody
// ---------------------------------------------------------------------------

export class PlayerBody {
  /** Overlay scene with its own lights. */
  readonly scene: THREE.Scene;
  /** Overlay camera (stays at the origin; the body is posed relative to it). */
  readonly camera: THREE.PerspectiveCamera;

  private readonly material: THREE.MeshStandardMaterial;
  private readonly geometries: THREE.BufferGeometry[];
  private readonly meshes: THREE.Mesh[] = [];
  private readonly arms: ArmRig[];
  private readonly legs: LegRig[];
  /** Camera-space parent of the arms. */
  private readonly armsRoot = new THREE.Group();
  /** Body-space parent of the legs, counter-rotated by pitch. */
  private readonly legsRoot = new THREE.Group();
  /** Lights, counter-rotated by pitch so the sun stays above in world terms. */
  private readonly lightRig = new THREE.Group();
  private readonly hemi: THREE.HemisphereLight;
  private readonly sun: THREE.DirectionalLight;

  private visible = true;
  /** Smoothed 0..1 presence of the slide legs (kept visible while retracting). */
  private legsWeight = 0;
  /** Accumulated animation time in seconds. */
  private time = 0;
  private motionScale = 1;
  private onScreen = false;
  private prevPitch = 0;
  private hasPrevPitch = false;
  private readonly sway = new Spring3(0, 0, 0);

  // Scratch
  private readonly armTarget = makeArmTarget();
  private readonly legTarget = makeLegTarget();
  private readonly tmpA = new THREE.Vector3();
  private readonly tmpB = new THREE.Vector3();
  private readonly swayTarget = new THREE.Vector3();
  private readonly frustum = new THREE.Frustum();
  private readonly projView = new THREE.Matrix4();

  constructor() {
    this.scene = new THREE.Scene();
    this.scene.name = 'PlayerBodyOverlay';
    this.camera = new THREE.PerspectiveCamera(80, REF_ASPECT, 0.01, 10);

    // Bright sunny-day lighting: cool sky fill, warm bounce from white roofs,
    // strong warm sun from high above (slightly right and behind).
    this.hemi = new THREE.HemisphereLight(0xd6e6ff, 0xb9b3aa, 1.7);
    this.hemi.position.set(0, 1, 0);
    this.sun = new THREE.DirectionalLight(0xfff3e4, 2.8);
    this.sun.position.set(0.45, 1, 0.3);
    this.lightRig.add(this.hemi, this.sun, this.sun.target);
    this.scene.add(this.lightRig, this.armsRoot, this.legsRoot);

    this.material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      flatShading: true,
      roughness: 0.78,
      metalness: 0,
    });

    const upperGeo = buildUpperArmGeometry();
    const foreGeo = buildForearmGeometry();
    const handGeo = buildHandGeometry();
    const thighGeo = buildThighGeometry();
    const shinGeo = buildShinGeometry();
    const shoeGeo = buildShoeGeometry();
    this.geometries = [upperGeo, foreGeo, handGeo, thighGeo, shinGeo, shoeGeo];

    const mk = (geo: THREE.BufferGeometry, parent: THREE.Object3D, mirror: boolean): THREE.Mesh => {
      const m = new THREE.Mesh(geo, this.material);
      if (mirror) m.scale.x = -1;
      m.castShadow = false;
      m.receiveShadow = false;
      parent.add(m);
      this.meshes.push(m);
      return m;
    };

    this.arms = ([1, -1] as const).map(
      (s) => new ArmRig(s, mk(upperGeo, this.armsRoot, s < 0), mk(foreGeo, this.armsRoot, s < 0), mk(handGeo, this.armsRoot, s < 0)),
    );
    this.legs = ([1, -1] as const).map(
      (s) => new LegRig(s, mk(thighGeo, this.legsRoot, s < 0), mk(shinGeo, this.legsRoot, s < 0), mk(shoeGeo, this.legsRoot, s < 0)),
    );
    // Legs start parked out of view; they only appear during slides.
    this.parkLegs();
    this.legsRoot.visible = false;
  }

  /** Advances the body animation. Call once per rendered frame before render(). */
  update(dt: number, pose: BodyPose, fovDeg: number, aspect: number): void {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    const pitch = Number.isFinite(pose.pitch) ? pose.pitch : 0;
    this.time = (this.time + dt) % 1000;

    // --- Overlay camera follows the main camera's projection -----------------
    const fov = clamp(fovDeg, 30, 140);
    const asp = aspect > 0 ? aspect : REF_ASPECT;
    if (this.camera.fov !== fov || this.camera.aspect !== asp) {
      this.camera.fov = fov;
      this.camera.aspect = asp;
      this.camera.updateProjectionMatrix();
    }
    // Rescale camera-space arm poses so their screen placement is FOV/aspect independent.
    const ky = Math.tan(THREE.MathUtils.degToRad(fov / 2)) / REF_TAN;
    const kx = ky * clamp(asp / REF_ASPECT, 0.75, 1.15);

    // Legs and lights are body/world-anchored: undo the camera pitch.
    this.legsRoot.rotation.x = -pitch;
    this.lightRig.rotation.x = -pitch;

    // --- Global sway (look lag + sprint bob), scaled by motion setting ------
    const pitchRate = this.hasPrevPitch && dt > 0 ? (pitch - this.prevPitch) / dt : 0;
    this.prevPitch = pitch;
    this.hasPrevPitch = true;
    const pumpMean = (this.arms[0].pump + this.arms[1].pump) * 0.5;
    this.swayTarget.set(0, clamp(-pitchRate * 0.01, -0.025, 0.025) * this.motionScale, 0);
    const sway = this.sway.step(this.swayTarget, 12, dt);
    const bobY = 0.006 * Math.sin(2 * pose.phase) * pumpMean * this.motionScale;
    const bobX = 0.004 * Math.sin(pose.phase) * pumpMean * this.motionScale;

    // --- Arms ---------------------------------------------------------------
    const pumpScale = 0.6 + 0.4 * this.motionScale;
    for (const arm of this.arms) {
      const s = arm.side;
      const t = this.armTarget;
      this.computeArmTarget(s, pose, t);
      arm.wrist.step(t.pos, t.omega, dt);
      arm.finger.step(t.finger, t.omega, dt);
      arm.palm.step(t.palm, t.omega, dt);
      arm.pump = damp(arm.pump, t.pump, 8, dt);

      // Stride-driven pump: forward+up on the swing-forward half, back+down otherwise.
      // Right arm swings forward with the left leg (opposite of sin(phase)).
      const swing = pumpShape(-s * Math.sin(pose.phase)) * arm.pump * pumpScale;
      const wrist = arm.wristPos.copy(arm.wrist.value);
      wrist.x += -0.02 * s * swing + bobX + sway.x;
      wrist.y += 0.13 * swing + bobY + sway.y;
      wrist.z += -0.13 * swing;
      wrist.x *= kx;
      wrist.y *= ky;

      const shoulder = arm.shoulderPos.set(0.19 * s * kx, -0.29 * ky + sway.y, 0.06);
      this.tmpA.set(0.9 * s, -1, 0.3); // elbows point down and out
      solveTwoBone(shoulder, wrist, UPPER_ARM_LEN, FOREARM_LEN, this.tmpA, arm.elbowPos);

      // Upper arm and forearm.
      this.tmpB.subVectors(arm.elbowPos, shoulder);
      orient(arm.upper, shoulder, this.tmpB, this.tmpA);
      this.tmpB.subVectors(wrist, arm.elbowPos).normalize(); // forearm direction
      const backOfHand = this.tmpA.copy(arm.palm.value).negate();
      orient(arm.fore, arm.elbowPos, this.tmpB, backOfHand);

      // Hand: bias finger direction towards the forearm to keep the wrist natural,
      // and tilt it with the pump so the hand "leads" on the forward swing.
      const finger = _v0.copy(arm.finger.value).normalize();
      finger.y += 0.25 * swing;
      finger.z -= 0.15 * swing;
      finger.normalize().multiplyScalar(0.75).addScaledVector(this.tmpB, 0.25);
      orient(arm.hand, wrist, finger, backOfHand);
    }

    // --- Legs ---------------------------------------------------------------
    // Legs are only shown around slides. Outside a slide they retract to a
    // tucked pose under the body (below the screen) and are then hidden, so a
    // floating torso-less body is never visible when looking straight down.
    const sliding = pose.state === 'slide';
    this.legsWeight = damp(this.legsWeight, sliding ? 1 : 0, sliding ? 14 : 5, dt);
    // While retracting, hide early if looking steeply down (the park pose is in view there).
    this.legsRoot.visible = this.visible && (sliding || (this.legsWeight > 0.03 && pitch > -0.6));
    if (this.legsRoot.visible) {
      for (const leg of this.legs) {
        const t = this.legTarget;
        this.computeLegTarget(leg.side, sliding, t);
        leg.hip.step(t.hip, OMEGA_LEGS, dt);
        leg.ankle.step(t.ankle, OMEGA_LEGS, dt);
        leg.fwd.step(t.fwd, OMEGA_LEGS, dt);
        leg.up.step(t.up, OMEGA_LEGS, dt);
        leg.pole.step(t.pole, OMEGA_LEGS, dt);

        // Tiny ground-contact vibration on the lead foot while sliding fast.
        const ankle = leg.anklePos.copy(leg.ankle.value);
        if (sliding && leg.side > 0) {
          ankle.y += 0.004 * Math.sin(this.time * 47) * clamp(pose.speed01, 0, 1) * this.motionScale;
        }

        solveTwoBone(leg.hip.value, ankle, THIGH_LEN, SHIN_LEN, leg.pole.value, leg.kneePos);
        this.tmpB.subVectors(leg.kneePos, leg.hip.value);
        orient(leg.thigh, leg.hip.value, this.tmpB, leg.pole.value);
        this.tmpB.subVectors(ankle, leg.kneePos);
        orient(leg.shin, leg.kneePos, this.tmpB, leg.fwd.value);
        orient(leg.shoe, ankle, leg.fwd.value, leg.up.value);
      }
    } else {
      // Keep the springs parked so the next slide sweeps in from out of view.
      this.parkLegs();
    }

    // --- Visibility (skip the whole overlay pass when nothing is on screen) --
    this.scene.updateMatrixWorld();
    this.camera.updateMatrixWorld();
    this.projView.multiplyMatrices(this.camera.projectionMatrix, this.camera.matrixWorldInverse);
    this.frustum.setFromProjectionMatrix(this.projView);
    this.onScreen = false;
    for (const m of this.meshes) {
      if (m.visible && this.frustum.intersectsObject(m)) {
        this.onScreen = true;
        break;
      }
    }
  }

  /**
   * Draws the overlay on top of the current screen contents. Call AFTER the main
   * scene / composer has rendered to the screen.
   */
  render(renderer: THREE.WebGLRenderer): void {
    if (!this.visible || !this.onScreen) return;
    const prevAutoClear = renderer.autoClear;
    const prevTarget = renderer.getRenderTarget();
    renderer.setRenderTarget(null);
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.autoClear = prevAutoClear;
    renderer.setRenderTarget(prevTarget);
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.armsRoot.visible = v;
    if (!v) this.legsRoot.visible = false; // re-evaluated by update()
  }

  /** 1 = full motion, ~0.35 = reduced camera motion (scales sway/bob). */
  setMotionScale(s: number): void {
    this.motionScale = clamp(Number.isFinite(s) ? s : 1, 0, 1);
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    this.material.dispose();
    this.hemi.dispose();
    this.sun.dispose();
    this.scene.clear();
    this.meshes.length = 0;
  }

  // -------------------------------------------------------------------------
  // Pose targets
  // -------------------------------------------------------------------------

  /** Arm target for side `s` (1 = right, -1 = left) in reference camera space. */
  private computeArmTarget(s: 1 | -1, pose: BodyPose, out: ArmTarget): void {
    const speed = clamp(pose.speed01, 0, 1.2);
    const t = clamp(pose.actionT, 0, 1);
    out.pump = 0;
    out.omega = OMEGA_NORMAL;

    switch (pose.state) {
      case 'sprint': {
        this.sprintArm(s, speed, out);
        break;
      }
      case 'air': {
        // Ready pose: hands rise towards the lower corners, more when falling.
        const fall = clamp(-pose.verticalVel / 9, 0, 1);
        const rise = clamp(pose.verticalVel / 6, 0, 1);
        out.pos.set(0.33 * s, -0.39 + 0.07 * fall - 0.03 * rise, -0.38 - 0.04 * fall);
        out.finger.set(0.2 * s, 0.45, -0.87);
        out.palm.set(-0.35 * s, -0.9, 0.1);
        out.omega = OMEGA_SLOW;
        break;
      }
      case 'slide': {
        if (s < 0) {
          // Left hand forward and low for balance, palm down.
          out.pos.set(-0.3, -0.38, -0.45);
          out.finger.set(-0.3, -0.15, -1);
          out.palm.set(0.1, -1, 0.1);
        } else {
          // Right arm trails back/down out of view.
          out.pos.set(0.3, -0.75, 0.05);
          out.finger.set(0, -1, 0.2);
          out.palm.set(-1, 0, 0);
        }
        break;
      }
      case 'wallrun': {
        if (pose.wallSide !== 0 && s === pose.wallSide) {
          // Reach out sideways, palm towards the wall, fingers up/forward.
          out.pos.set(0.5 * s, -0.26 + 0.012 * Math.sin(pose.phase * 2), -0.4);
          out.finger.set(0.3 * s, 0.7, -0.65);
          out.palm.set(s, 0, -0.1);
        } else {
          this.sprintArm(s, Math.max(speed, 0.95), out);
        }
        break;
      }
      case 'vault': {
        // Reach forward-down (0-0.2), planted while the body passes over (0.2-0.5),
        // then sweep away down/back/out (0.5-0.85).
        const reach = smoothstep(t, 0, 0.2);
        const ride = smoothstep(t, 0.2, 0.5);
        const away = smoothstep(t, 0.5, 0.85);
        out.pos.set(0.2 * s, -0.55, -0.3);
        out.pos.lerp(this.tmpA.set(0.17 * s, -0.33, -0.5), reach);
        out.pos.lerp(this.tmpA.set(0.21 * s, -0.41, -0.29), ride);
        out.pos.lerp(this.tmpA.set(0.38 * s, -0.72, -0.02), away);
        out.finger.set(0.12 * s, -0.25, -1).lerp(this.tmpA.set(0.25 * s, -0.8, 0.3), away);
        out.palm.set(0, -1, 0.15);
        out.omega = OMEGA_ACTION;
        break;
      }
      case 'mantle': {
        // Plant up-forward on the ledge, push down as the body rises, then drop away.
        const push = smoothstep(t, 0.05, 0.5);
        const done = smoothstep(t, 0.5, 0.95);
        out.pos.set(0.22 * s, -0.2, -0.45);
        out.pos.lerp(this.tmpA.set(0.24 * s, -0.38, -0.38), push);
        out.pos.lerp(this.tmpA.set(0.3 * s, -0.7, -0.1), done);
        out.finger.set(0.08 * s, -0.15, -1).lerp(this.tmpA.set(0.15 * s, -0.5, -0.85), push);
        out.palm.set(0, -1, 0.1);
        out.omega = OMEGA_ACTION;
        break;
      }
      case 'idle':
      case 'walk':
      default: {
        this.hiddenArm(s, out);
        out.omega = OMEGA_SLOW;
        break;
      }
    }
  }

  /** Arms hanging below the screen. */
  private hiddenArm(s: 1 | -1, out: ArmTarget): void {
    out.pos.set(0.24 * s, -0.66, -0.2);
    out.finger.set(-0.1 * s, 0.3, -1);
    out.palm.set(-s, -0.3, 0);
  }

  /** Sprint pump base; amplitude and presence grow with speed. */
  private sprintArm(s: 1 | -1, speed: number, out: ArmTarget): void {
    const a = smoothstep(speed, 0.5, 0.95);
    this.hiddenArm(s, out);
    out.pos.lerp(this.tmpA.set(0.29 * s, -0.52, -0.31), a);
    out.finger.set(-0.15 * s, 0.55, -0.8);
    out.palm.set(-s, -0.25, 0);
    out.pump = a * clamp(0.75 + 0.35 * speed, 0, 1.15);
  }

  /** Snaps both legs to their parked (out of view) pose with zero velocity. */
  private parkLegs(): void {
    for (const leg of this.legs) {
      this.computeLegTarget(leg.side, false, this.legTarget);
      leg.hip.snap(this.legTarget.hip);
      leg.ankle.snap(this.legTarget.ankle);
      leg.fwd.snap(this.legTarget.fwd);
      leg.up.snap(this.legTarget.up);
      leg.pole.snap(this.legTarget.pole);
    }
  }

  /**
   * Leg target for side `s` in level body space (eye at origin). Outside a
   * slide the same pose is parked below/behind the view, so slide entry and
   * exit read as the legs sweeping in from (and back out of) the bottom edge.
   */
  private computeLegTarget(s: 1 | -1, sliding: boolean, out: LegTarget): void {
    out.hip.set(0.1 * s, -0.5, 0.2);
    if (s > 0) {
      // Lead leg: extended forward, toe up, peeking in at the bottom centre.
      out.ankle.set(0.1, -0.62, -0.78);
      out.fwd.set(0.05, 0.35, -0.94);
      out.up.set(0, 0.94, 0.35);
      out.pole.set(0.2, 1, -0.3);
    } else {
      // Trailing leg: bent and tucked to the side.
      out.ankle.set(-0.18, -0.72, -0.22);
      out.fwd.set(-0.35, 0.05, -0.94);
      out.up.set(0, 1, 0.05);
      out.pole.set(-1, 0.7, -0.4);
    }
    if (!sliding) {
      out.hip.add(LEG_PARK_OFFSET);
      out.ankle.add(LEG_PARK_OFFSET);
    }
  }
}
