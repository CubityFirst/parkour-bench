/**
 * PlayerBody - the subtle first-person body of the runner: two gloved forearms that ride on
 * the camera and a pair of legs that only show up when the player looks down.
 *
 * Rendering contract: everything lives in its own `scene`, drawn by the game AFTER
 * `renderer.clearDepth()` with the SAME camera as the world, so body meshes can never clip
 * into level geometry. The scene carries its own hemisphere + directional light (the sun
 * direction is pushed in through `setSunDirection`).
 *
 * Animation model
 *  - The movement state (ground / air / slide / wallrun / vault / mantle) drives six
 *    critically-damped blend weights. Each weight owns a procedural pose function; the final
 *    pose of every hand / foot is the normalised weighted sum of all active poses, so state
 *    changes always cross-fade instead of popping.
 *  - Arm and leg joints are solved with a closed-form two-bone IK, so a pose only has to say
 *    where a wrist / ankle is, never how the limb folds.
 *  - Everything is allocation free after construction (scratch vectors are module-level).
 *
 * Conventions: arm poses are expressed in camera space (+X right, +Y up, -Z forward), in
 * "right hand" terms: `x` is the OUTWARD offset of the wrist, the left hand mirrors it.
 * Leg poses are expressed in a yaw-aligned frame at the feet (-Z forward). `stridePhase` is
 * assumed to advance 2*PI per full left+right stride.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CAMERA, PLAYER } from '../config';
import type { PlayerView } from '../types';

const { clamp, lerp, smoothstep, degToRad } = THREE.MathUtils;

/* -------------------------------------------------------------------------- */
/* Tuning                                                                      */
/* -------------------------------------------------------------------------- */

const LEFT = 0;
const RIGHT = 1;

// Movement states used as blend channels.
const S_GROUND = 0;
const S_AIR = 1;
const S_SLIDE = 2;
const S_WALL = 3;
const S_VAULT = 4;
const S_MANTLE = 5;
const STATE_COUNT = 6;

/** Spring stiffness (1/s) of the state blend weights: ~0.15 s to settle. */
const BLEND_OMEGA = 16;
/** Swing amplitude multiplier when "reduce camera motion" is on. */
const REDUCED_SWING = 0.25;
/** Tallest dt we integrate (tab switches etc.). */
const MAX_DT = 0.1;
const TAU = Math.PI * 2;

// Limb dimensions (metres).
const UPPER_ARM = 0.34;
const FORE_ARM = 0.3;
const THIGH = 0.46;
const SHIN = 0.45;
const ANKLE_H = 0.075; // ankle joint height above the sole
const HIP_X = 0.095;

/** Shoulder anchor in camera space (right side; mirrored for the left arm). */
const SHOULDER_X = 0.2;
const SHOULDER_Y = -0.19;
const SHOULDER_Z = -0.02;

// Hand geometry (hand-local frame: fingers along -Z, palm facing -Y).
const PALM_W = 0.088;
const PALM_T = 0.03;
const PALM_L = 0.095;
const PALM_Z = -PALM_L / 2 + 0.02; // palm centre; its rear 2 cm hides inside the cuff
const KNUCKLE_Z = PALM_Z - PALM_L / 2;
const PROX_LEN = 0.046;
const TIP_LEN = 0.036;
const TIP_PIVOT_Z = -0.044;

// Palette.
const COL_JACKET = 0xdde3ec;
const COL_WHITE = 0xf7f8fb;
const COL_GLOVE = 0x2f333b;
const COL_RED = 0xe4231e;

/** Reference projection the camera-space offsets were authored for. */
const REF_TAN_HALF_FOV = Math.tan(degToRad(CAMERA.baseFov / 2));
const REF_ASPECT = 16 / 9;

/* -------------------------------------------------------------------------- */
/* Small maths helpers                                                         */
/* -------------------------------------------------------------------------- */

/** Critically-damped scalar spring (exact solution, stable for any dt). */
class Spring {
  v = 0;
  constructor(public x = 0) {}

  step(target: number, omega: number, dt: number): number {
    const delta = this.x - target;
    const decay = Math.exp(-omega * dt);
    const carry = (this.v + omega * delta) * dt;
    this.v = (this.v - omega * carry) * decay;
    this.x = target + (delta + carry) * decay;
    return this.x;
  }
}

const UP = new THREE.Vector3(0, 1, 0);
const _u = new THREE.Vector3();
const _n = new THREE.Vector3();
const _d = new THREE.Vector3();
const _v = new THREE.Vector3();
const _inner = new THREE.Vector3();

/**
 * Closed-form two-bone IK. Writes the elbow/knee and the (reach-clamped) wrist/ankle.
 * `pole` is the direction the middle joint should bend towards.
 */
function solveTwoBone(
  root: THREE.Vector3,
  target: THREE.Vector3,
  a: number,
  b: number,
  pole: THREE.Vector3,
  mid: THREE.Vector3,
  end: THREE.Vector3,
): void {
  _u.subVectors(target, root);
  let dist = _u.length();
  if (dist < 1e-5) {
    _u.set(0, 0, -1);
    dist = 1e-5;
  } else {
    _u.divideScalar(dist);
  }
  dist = clamp(dist, Math.abs(a - b) + 0.01, (a + b) * 0.998);
  end.copy(root).addScaledVector(_u, dist);

  const along = (a * a - b * b + dist * dist) / (2 * dist);
  const height = Math.sqrt(Math.max(0, a * a - along * along));
  // Bend direction = pole with its component along the limb axis removed.
  _n.copy(pole).addScaledVector(_u, -pole.dot(_u));
  if (_n.lengthSq() < 1e-8) _n.set(0, 1, 0).addScaledVector(_u, -_u.y);
  _n.normalize();
  mid.copy(root).addScaledVector(_u, along).addScaledVector(_n, height);
}

/** Orients a mesh whose geometry runs along +Y from its origin so it spans from -> to. */
function aimSegment(mesh: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3): void {
  mesh.position.copy(from);
  _d.subVectors(to, from).normalize();
  mesh.quaternion.setFromUnitVectors(UP, _d);
}

/* -------------------------------------------------------------------------- */
/* Poses                                                                       */
/* -------------------------------------------------------------------------- */

/** Pose of one hand in camera space (right-hand convention, see file header). */
class HandPose {
  /** Outward offset of the wrist from the centre line. */
  x = 0;
  y = 0;
  z = 0;
  /** Radians, positive points the fingers up. */
  pitch = 0;
  /** Radians, positive points the fingers towards the centre line. */
  yawIn = 0;
  /** Radians, 0 = palm down, PI/2 = palm facing the centre line ("thumb up"), negative = palm out. */
  roll = 0;
  /** 0 = flat open hand .. 1 = tight fist. */
  curl = 0;
  /** 0 = thumb relaxed beside the palm .. 1 = folded over the fingers. */
  thumb = 0;

  set(x: number, y: number, z: number, pitch: number, yawIn: number, roll: number, curl: number, thumb: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    this.pitch = pitch;
    this.yawIn = yawIn;
    this.roll = roll;
    this.curl = curl;
    this.thumb = thumb;
    return this;
  }

  clear(): this {
    return this.set(0, 0, 0, 0, 0, 0, 0, 0);
  }

  addScaled(o: HandPose, w: number): this {
    this.x += o.x * w;
    this.y += o.y * w;
    this.z += o.z * w;
    this.pitch += o.pitch * w;
    this.yawIn += o.yawIn * w;
    this.roll += o.roll * w;
    this.curl += o.curl * w;
    this.thumb += o.thumb * w;
    return this;
  }

  scale(s: number): this {
    return this.set(
      this.x * s,
      this.y * s,
      this.z * s,
      this.pitch * s,
      this.yawIn * s,
      this.roll * s,
      this.curl * s,
      this.thumb * s,
    );
  }

  mix(a: HandPose, b: HandPose, t: number): this {
    return this.set(
      lerp(a.x, b.x, t),
      lerp(a.y, b.y, t),
      lerp(a.z, b.z, t),
      lerp(a.pitch, b.pitch, t),
      lerp(a.yawIn, b.yawIn, t),
      lerp(a.roll, b.roll, t),
      lerp(a.curl, b.curl, t),
      lerp(a.thumb, b.thumb, t),
    );
  }
}

/** Pose of one foot (ankle) plus the matching hip, in the yaw-aligned leg frame. */
class FootPose {
  x = 0;
  y = 0;
  z = 0;
  /** Radians, positive lifts the toe. */
  pitch = 0;
  /** Radians about the shoe's long axis (sole turning towards +X when positive). */
  roll = 0;
  hipY = 0;
  hipZ = 0;

  set(x: number, y: number, z: number, pitch: number, roll: number, hipY: number, hipZ: number): this {
    this.x = x;
    this.y = y;
    this.z = z;
    this.pitch = pitch;
    this.roll = roll;
    this.hipY = hipY;
    this.hipZ = hipZ;
    return this;
  }

  clear(): this {
    return this.set(0, 0, 0, 0, 0, 0, 0);
  }

  addScaled(o: FootPose, w: number): this {
    this.x += o.x * w;
    this.y += o.y * w;
    this.z += o.z * w;
    this.pitch += o.pitch * w;
    this.roll += o.roll * w;
    this.hipY += o.hipY * w;
    this.hipZ += o.hipZ * w;
    return this;
  }

  scale(s: number): this {
    return this.set(this.x * s, this.y * s, this.z * s, this.pitch * s, this.roll * s, this.hipY * s, this.hipZ * s);
  }
}

const hand = (x: number, y: number, z: number, pitch: number, yawIn: number, roll: number, curl: number, thumb: number) =>
  new HandPose().set(x, y, z, pitch, yawIn, roll, curl, thumb);

/** Relaxed running hold: loose fists, thumbs up, low in the lower corners. */
const ARM_REST = hand(0.35, -0.29, -0.52, 0.05, 0.3, 1.0, 0.45, 0.35);

// Vault: reach onto the obstacle, plant both palms, push through, swing back to the run pose.
const VAULT_TIMES = [0, 0.18, 0.4, 0.62, 0.82, 1] as const;
const VAULT_KEYS = [
  ARM_REST,
  hand(0.24, -0.26, -0.62, 0.1, 0.12, 0.15, 0.05, 0.0),
  hand(0.21, -0.34, -0.6, -0.05, 0.06, 0.0, 0.0, 0.0),
  hand(0.23, -0.43, -0.45, -0.1, 0.05, 0.0, 0.0, 0.0),
  hand(0.33, -0.41, -0.3, -0.3, 0.0, 0.45, 0.2, 0.1),
  ARM_REST,
] as const;

// Mantle: hands reach up / forward for the ledge, hook it, press down like a pull-up, release.
const MANTLE_TIMES = [0, 0.22, 0.45, 0.7, 0.88, 1] as const;
const MANTLE_KEYS = [
  ARM_REST,
  hand(0.22, -0.02, -0.62, 0.55, 0.1, 0.4, 0.5, 0.25),
  hand(0.21, -0.2, -0.6, 0.12, 0.06, 0.1, 0.35, 0.15),
  hand(0.23, -0.4, -0.46, -0.1, 0.05, 0.0, 0.0, 0.0),
  hand(0.32, -0.42, -0.33, -0.3, 0.0, 0.45, 0.2, 0.1),
  ARM_REST,
] as const;

/** Samples a keyframed hand animation (ease in/out between neighbouring keys). */
function sampleKeys(keys: readonly HandPose[], times: readonly number[], p: number, out: HandPose): void {
  let i = 0;
  while (i < times.length - 2 && p > times[i + 1]) i++;
  out.mix(keys[i], keys[i + 1], smoothstep(p, times[i], times[i + 1]));
}

/* -------------------------------------------------------------------------- */
/* Geometry builders                                                           */
/* -------------------------------------------------------------------------- */

/**
 * Box with chamfered, smooth-shaded edges built from a 3x3x3-segment BoxGeometry: the inner
 * grid lines are moved onto the flat part of every face and the outer ones are pushed onto a
 * rounded profile. Keeps faces flat and the silhouette softly low-poly for ~100 vertices.
 */
function roundedBox(w: number, h: number, d: number, r: number): THREE.BufferGeometry {
  const geo = new THREE.BoxGeometry(w, h, d, 3, 3, 3);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const nor = geo.getAttribute('normal') as THREE.BufferAttribute;
  const hx = w / 2 - r;
  const hy = h / 2 - r;
  const hz = d / 2 - r;
  for (let i = 0; i < pos.count; i++) {
    _v.fromBufferAttribute(pos, i);
    // Every grid line (|c| = half or half/3) lands on the inner box (|c| = half - r). Only
    // the outermost lines are then pushed out by r along the combined direction of the axes
    // they sit on, which yields the chamfer and the matching smooth normal.
    _inner.set(Math.sign(_v.x) * hx, Math.sign(_v.y) * hy, Math.sign(_v.z) * hz);
    _v.set(
      Math.abs(_v.x) > w / 4 ? Math.sign(_v.x) : 0,
      Math.abs(_v.y) > h / 4 ? Math.sign(_v.y) : 0,
      Math.abs(_v.z) > d / 4 ? Math.sign(_v.z) : 0,
    ).normalize();
    nor.setXYZ(i, _v.x, _v.y, _v.z);
    pos.setXYZ(i, _inner.x + _v.x * r, _inner.y + _v.y * r, _inner.z + _v.z * r);
  }
  geo.deleteAttribute('uv');
  return geo;
}

/** Adds a flat vertex colour so one shared material can show jacket / trousers / shoe tones. */
function paint(geo: THREE.BufferGeometry, hex: number): THREE.BufferGeometry {
  const c = new THREE.Color(hex);
  const count = geo.getAttribute('position').count;
  const colors = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

/** Tapered cylinder spanning y = 0 (wide end) .. length (narrow end). */
function limb(rootRadius: number, endRadius: number, length: number, color: number): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(endRadius, rootRadius, length, 10, 1);
  geo.translate(0, length / 2, 0);
  return paint(geo, color);
}

function ball(radius: number, color: number): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(radius, 10, 7);
  geo.deleteAttribute('uv');
  return paint(geo, color);
}

/* -------------------------------------------------------------------------- */
/* Rig records                                                                 */
/* -------------------------------------------------------------------------- */

interface ArmRig {
  readonly side: 1 | -1;
  readonly upper: THREE.Mesh;
  readonly elbowBall: THREE.Mesh;
  readonly fore: THREE.Mesh;
  readonly hand: THREE.Group;
  readonly fingers: THREE.Group;
  readonly tips: THREE.Group;
  readonly thumb: THREE.Group;
  /** Blended pose, scratch pose for one state, and solver outputs. */
  readonly pose: HandPose;
  readonly scratch: HandPose;
  readonly shoulder: THREE.Vector3;
  readonly pole: THREE.Vector3;
  readonly elbow: THREE.Vector3;
  readonly wrist: THREE.Vector3;
  readonly target: THREE.Vector3;
}

interface LegRig {
  readonly side: 1 | -1;
  readonly thigh: THREE.Mesh;
  readonly shin: THREE.Mesh;
  readonly hipBall: THREE.Mesh;
  readonly kneeBall: THREE.Mesh;
  readonly shoe: THREE.Group;
  readonly pose: FootPose;
  readonly scratch: FootPose;
  readonly pole: THREE.Vector3;
  readonly hip: THREE.Vector3;
  readonly knee: THREE.Vector3;
  readonly ankle: THREE.Vector3;
  readonly target: THREE.Vector3;
}

/* -------------------------------------------------------------------------- */
/* PlayerBody                                                                  */
/* -------------------------------------------------------------------------- */

export class PlayerBody {
  /** Separate scene, rendered by the game AFTER renderer.clearDepth() with the SAME camera, so body meshes can never clip into level geometry. */
  readonly scene = new THREE.Scene();

  private readonly hemi = new THREE.HemisphereLight(0xdcebff, 0xb4c0d6, 1.5);
  private readonly sun = new THREE.DirectionalLight(0xfff1dc, 2.3);
  private readonly fabric: THREE.MeshStandardMaterial;
  private readonly glove: THREE.MeshStandardMaterial;
  private readonly accent: THREE.MeshStandardMaterial;
  private readonly geometries: THREE.BufferGeometry[] = [];

  private readonly armRig = new THREE.Group();
  private readonly arms: [ArmRig, ArmRig];
  private readonly legRoot = new THREE.Group();
  private readonly legs: [LegRig, LegRig];

  // ----- animation state -----
  private readonly weights: Spring[] = [];
  private readonly gait = new Spring(0);
  private readonly fall = new Spring(0);
  private readonly rise = new Spring(0);
  private readonly motion = new Spring(1);
  private readonly lookDown = new Spring(0);
  private readonly legVis = new Spring(0);
  private readonly trail = new Spring(1);
  private readonly lagX = new Spring(0);
  private readonly lagY = new Spring(0);
  private time = 0;
  private wallPhase = 0;
  private phase = 0;
  private swing = 0;
  private crouch = 0;
  private progress = 0;
  private wallDir: -1 | 1 = 1;
  private steerDir: -1 | 1 = 1;
  private prevYaw = 0;
  private prevPitch = 0;
  private hasPrev = false;
  private disposed = false;

  constructor() {
    this.fabric = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.85, metalness: 0 });
    this.glove = new THREE.MeshStandardMaterial({ color: COL_GLOVE, roughness: 0.55, metalness: 0.05 });
    this.accent = new THREE.MeshStandardMaterial({ color: COL_RED, roughness: 0.5, metalness: 0 });

    for (let i = 0; i < STATE_COUNT; i++) this.weights.push(new Spring(i === S_GROUND ? 1 : 0));

    this.sun.position.set(0.4, 0.8, 0.3).multiplyScalar(10);
    this.scene.add(this.hemi, this.sun, this.sun.target);

    this.armRig.matrixAutoUpdate = false;
    this.armRig.frustumCulled = false;
    this.arms = [this.buildArm(-1), this.buildArm(1)];
    this.legs = [this.buildLeg(-1), this.buildLeg(1)];
    this.legRoot.visible = false;
    this.scene.add(this.armRig, this.legRoot);
  }

  /** Light direction for shading: unit vector toward the sun (from Environment.sunDirection). */
  setSunDirection(dir: THREE.Vector3): void {
    this.sun.position.copy(dir).multiplyScalar(10);
  }

  /** Call once per rendered frame AFTER the camera has been positioned/oriented for this frame (camera.matrixWorld must be current: call camera.updateMatrixWorld()). */
  update(dt: number, view: PlayerView, camera: THREE.PerspectiveCamera, reduceMotion: boolean): void {
    if (this.disposed) return;
    dt = clamp(dt, 0, MAX_DT);
    this.advance(dt, view, reduceMotion);
    this.updateArms(view, camera);
    this.updateLegs(view);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.scene.clear();
    this.hemi.dispose();
    this.sun.dispose();
    for (const g of this.geometries) g.dispose();
    this.geometries.length = 0;
    this.fabric.dispose();
    this.glove.dispose();
    this.accent.dispose();
  }

  /* ------------------------------------------------------------------------ */
  /* Construction                                                              */
  /* ------------------------------------------------------------------------ */

  private track(geo: THREE.BufferGeometry): THREE.BufferGeometry {
    this.geometries.push(geo);
    return geo;
  }

  private mesh(geo: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D): THREE.Mesh {
    const m = new THREE.Mesh(geo, mat);
    // Body parts sit right at the camera; culling them buys nothing and risks edge pops.
    m.frustumCulled = false;
    parent.add(m);
    return m;
  }

  /** Sleeve + red cuff band + gloved hand (palm, curling fingers, thumb). side: +1 right, -1 left. */
  private buildArm(side: 1 | -1): ArmRig {
    const thumbSide = -side; // palm down: the thumb is on the side facing the centre line

    const upper = this.mesh(this.track(limb(0.066, 0.056, UPPER_ARM, COL_JACKET)), this.fabric, this.armRig);
    const elbowBall = this.mesh(this.track(ball(0.056, COL_JACKET)), this.fabric, this.armRig);
    const fore = this.mesh(this.track(limb(0.056, 0.043, FORE_ARM, COL_JACKET)), this.fabric, this.armRig);

    const cuffGeo = this.track(new THREE.CylinderGeometry(0.0485, 0.0485, 0.032, 12, 1));
    const cuff = this.mesh(cuffGeo, this.accent, fore);
    cuff.position.y = FORE_ARM - 0.012;

    const handGroup = new THREE.Group();
    this.armRig.add(handGroup);

    // Palm.
    const palmGeo = this.track(roundedBox(PALM_W, PALM_T, PALM_L, 0.013).translate(0, 0, PALM_Z));
    this.mesh(palmGeo, this.glove, handGroup);

    // Fingers: index (next to the thumb) .. pinky; proximal and distal phalanges are two
    // merged meshes on nested pivots so a single "curl" value closes the whole hand.
    const lengths = [0.92, 1.0, 0.92, 0.74];
    const proximal: THREE.BufferGeometry[] = [];
    const distal: THREE.BufferGeometry[] = [];
    for (let f = 0; f < 4; f++) {
      const x = thumbSide * (0.0323 - f * 0.0215);
      const s = lengths[f];
      proximal.push(roundedBox(0.0185, 0.022, PROX_LEN * s, 0.0085).translate(x, 0, -PROX_LEN * s * 0.5));
      distal.push(
        roundedBox(0.0185, 0.021, TIP_LEN * s, 0.0085).translate(
          x,
          0,
          -PROX_LEN * s - TIP_LEN * s * 0.5 - TIP_PIVOT_Z,
        ),
      );
    }
    const fingers = new THREE.Group();
    fingers.position.set(0, 0, KNUCKLE_Z);
    handGroup.add(fingers);
    const tips = new THREE.Group();
    tips.position.set(0, 0, TIP_PIVOT_Z);
    fingers.add(tips);
    this.mesh(this.track(mergeAndFree(proximal)), this.glove, fingers);
    this.mesh(this.track(mergeAndFree(distal)), this.glove, tips);

    // Thumb.
    const thumb = new THREE.Group();
    thumb.position.set(thumbSide * 0.043, -0.002, -0.012);
    handGroup.add(thumb);
    this.mesh(this.track(roundedBox(0.024, 0.024, 0.056, 0.011).translate(0, 0, -0.026)), this.glove, thumb);

    return {
      side,
      upper,
      elbowBall,
      fore,
      hand: handGroup,
      fingers,
      tips,
      thumb,
      pose: new HandPose(),
      scratch: new HandPose(),
      shoulder: new THREE.Vector3(),
      // Elbows hang down, a little outward and back.
      pole: new THREE.Vector3(side * 0.35, -1, 0.45),
      elbow: new THREE.Vector3(),
      wrist: new THREE.Vector3(),
      target: new THREE.Vector3(),
    };
  }

  /** Trouser leg (thigh + shin with joint balls) and a white shoe with a red sole. */
  private buildLeg(side: 1 | -1): LegRig {
    const thigh = this.mesh(this.track(limb(0.088, 0.066, THIGH, COL_WHITE)), this.fabric, this.legRoot);
    const shin = this.mesh(this.track(limb(0.066, 0.052, SHIN, COL_WHITE)), this.fabric, this.legRoot);
    const hipBall = this.mesh(this.track(ball(0.088, COL_WHITE)), this.fabric, this.legRoot);
    const kneeBall = this.mesh(this.track(ball(0.068, COL_WHITE)), this.fabric, this.legRoot);

    // Shoe origin = ankle joint; sole bottom sits ANKLE_H below it, toe points along -Z.
    const shoe = new THREE.Group();
    this.legRoot.add(shoe);
    const upperGeo = paint(roundedBox(0.1, 0.082, 0.268, 0.032).translate(0, -0.004, -0.07), COL_WHITE);
    this.mesh(this.track(upperGeo), this.fabric, shoe);
    const soleGeo = roundedBox(0.106, 0.03, 0.286, 0.013).translate(0, -ANKLE_H + 0.015, -0.0735);
    this.mesh(this.track(soleGeo), this.accent, shoe);

    return {
      side,
      thigh,
      shin,
      hipBall,
      kneeBall,
      shoe,
      pose: new FootPose(),
      scratch: new FootPose(),
      // Knees point forward (and a touch up so a stretched-out leg bends upward).
      pole: new THREE.Vector3(side * 0.12, 0.25, -1),
      hip: new THREE.Vector3(),
      knee: new THREE.Vector3(),
      ankle: new THREE.Vector3(),
      target: new THREE.Vector3(),
    };
  }

  /* ------------------------------------------------------------------------ */
  /* State                                                                     */
  /* ------------------------------------------------------------------------ */

  /** Advances all springs / blend weights from the render-time view. */
  private advance(dt: number, view: PlayerView, reduceMotion: boolean): void {
    this.time += dt;

    // Movement state -> one-hot blend targets.
    let state = S_GROUND;
    if (view.actionKind === 'vault') state = S_VAULT;
    else if (view.actionKind === 'mantle') state = S_MANTLE;
    else if (view.mode === 'air') state = S_AIR;
    else if (view.mode === 'slide') state = S_SLIDE;
    else if (view.mode === 'wallrun') state = S_WALL;
    else if (view.mode === 'vault') state = S_VAULT;
    else if (view.mode === 'mantle') state = S_MANTLE;
    else if (!view.grounded) state = S_AIR;
    for (let k = 0; k < STATE_COUNT; k++) this.weights[k].step(k === state ? 1 : 0, BLEND_OMEGA, dt);

    // Hold the last action progress while the action's weight fades out, so the pose it
    // blends towards is the end pose rather than a snap back to the start.
    if (view.actionKind !== null) this.progress = clamp(view.actionProgress, 0, 1);
    if (view.wallSide !== 0) this.wallDir = view.wallSide;
    // Last clear steering direction: picks the trailing hand in a slide and the side the legs swing to in a vault.
    if (Math.abs(view.moveInput.x) > 0.3) this.steerDir = view.moveInput.x > 0 ? 1 : -1;

    this.phase = view.stridePhase;
    this.crouch = clamp(view.crouchAmount, 0, 1);
    this.motion.step(reduceMotion ? REDUCED_SWING : 1, 6, dt);
    this.gait.step(view.horizontalSpeed / PLAYER.sprintSpeed, 8, dt);
    const g = clamp(this.gait.x, 0, 1.2);
    // Nearly still below walking pace: the swing fades to zero instead of jittering.
    this.swing = g * smoothstep(g, 0.03, 0.15);
    this.fall.step(smoothstep(-view.velocity.y, 3, 14), 6, dt);
    this.rise.step(smoothstep(view.velocity.y, 1, 8), 8, dt);
    this.trail.step(this.steerDir, 10, dt);
    this.wallPhase += dt * (5 + view.horizontalSpeed * 0.8);

    this.lookDown.step(smoothstep(-view.pitch, degToRad(25), degToRad(60)), 8, dt);
    this.legVis.step(smoothstep(-view.pitch, degToRad(28), degToRad(44)), 12, dt);

    // Hands trail a little behind quick camera turns (reads as the arms having weight).
    let lagXTarget = 0;
    let lagYTarget = 0;
    if (this.hasPrev && dt > 1e-4) {
      let dyaw = view.yaw - this.prevYaw;
      dyaw -= TAU * Math.round(dyaw / TAU);
      lagXTarget = clamp((dyaw / dt) * 0.01, -0.05, 0.05);
      lagYTarget = clamp(-((view.pitch - this.prevPitch) / dt) * 0.01, -0.04, 0.04);
    }
    this.lagX.step(lagXTarget * this.motion.x, 9, dt);
    this.lagY.step(lagYTarget * this.motion.x, 9, dt);
    this.prevYaw = view.yaw;
    this.prevPitch = view.pitch;
    this.hasPrev = true;
  }

  /* ------------------------------------------------------------------------ */
  /* Arms                                                                      */
  /* ------------------------------------------------------------------------ */

  private updateArms(view: PlayerView, camera: THREE.PerspectiveCamera): void {
    // The rig simply follows the camera.
    this.armRig.matrix.copy(camera.matrixWorld);
    this.armRig.matrixWorldNeedsUpdate = true;

    // Keep the hands at the same place on screen when the FOV kicks in / the window is wide:
    // offsets authored for the reference projection are rescaled instead of the geometry.
    const ky = Math.tan(degToRad(camera.fov * 0.5)) / REF_TAN_HALF_FOV;
    const kx = ky * clamp(camera.aspect / REF_ASPECT, 0.75, 1.3);

    const pitchSin = Math.sin(view.pitch);
    // Looking up drops the hands out of the way; looking down moves them aside for the legs.
    const dropY = -0.2 * Math.max(0, pitchSin) - 0.07 * this.lookDown.x;
    const spreadX = 0.07 * Math.max(0, pitchSin) + 0.05 * this.lookDown.x;

    for (let i = 0; i < 2; i++) {
      const arm = this.arms[i];
      this.blendArm(arm, i);
      const p = arm.pose;
      const s = arm.side;

      arm.shoulder.set(s * SHOULDER_X * kx, SHOULDER_Y * ky, SHOULDER_Z);
      arm.target.set(
        s * (p.x + spreadX) * kx + this.lagX.x,
        (p.y + dropY) * ky + this.lagY.x,
        p.z,
      );
      solveTwoBone(arm.shoulder, arm.target, UPPER_ARM, FORE_ARM, arm.pole, arm.elbow, arm.wrist);

      aimSegment(arm.upper, arm.shoulder, arm.elbow);
      aimSegment(arm.fore, arm.elbow, arm.wrist);
      arm.elbowBall.position.copy(arm.elbow);

      arm.hand.position.copy(arm.wrist);
      arm.hand.rotation.set(p.pitch, s * p.yawIn, -s * p.roll, 'YXZ');
      arm.fingers.rotation.x = -p.curl * 1.3;
      arm.tips.rotation.x = -p.curl * 1.15;
      // Thumb: splayed away from the palm when 0, folded across the fingers when 1.
      arm.thumb.rotation.set(lerp(0.05, -0.55, p.thumb), lerp(s * 0.38, s * -0.5, p.thumb), 0, 'YXZ');
    }
  }

  /** Normalised weighted sum of every active state's hand pose. */
  private blendArm(arm: ArmRig, index: number): void {
    const out = arm.pose.clear();
    const tmp = arm.scratch;
    let total = 0;
    for (let k = 0; k < STATE_COUNT; k++) {
      const w = Math.max(0, this.weights[k].x);
      if (w < 0.002) continue;
      switch (k) {
        case S_GROUND:
          this.pumpArm(index, tmp, this.phase, this.swing * this.motion.x, clamp(this.gait.x, 0, 1));
          break;
        case S_AIR:
          this.airArm(index, tmp);
          break;
        case S_SLIDE:
          this.slideArm(index, tmp);
          break;
        case S_WALL:
          this.wallArm(index, tmp);
          break;
        case S_VAULT:
          this.keyedArm(index, tmp, VAULT_KEYS, VAULT_TIMES);
          break;
        default:
          this.keyedArm(index, tmp, MANTLE_KEYS, MANTLE_TIMES);
          break;
      }
      out.addScaled(tmp, w);
      total += w;
    }
    out.scale(total > 1e-4 ? 1 / total : 1);
  }

  /** Running / walking / idle: alternating pump driven by the stride phase. `fist` closes the hands. */
  private pumpArm(i: number, o: HandPose, phase: number, amp: number, fist: number): void {
    const dir = i === RIGHT ? 1 : -1;
    // The right arm swings forward while the left foot does (sin > 0).
    const sw = dir * Math.sin(phase) * amp;
    const bob = Math.cos(phase * 2) * amp;
    // Slow breathing sway that only exists while (almost) standing still.
    const breath = Math.sin(this.time * 1.7 + i * 0.9) * (1 - clamp(amp * 1.5, 0, 1)) * this.motion.x;
    o.x = ARM_REST.x - 0.045 * sw;
    o.y = ARM_REST.y + 0.085 * sw + 0.01 * bob + 0.006 * breath;
    o.z = ARM_REST.z - 0.15 * sw + 0.004 * breath;
    o.pitch = ARM_REST.pitch + 0.22 * sw;
    o.yawIn = ARM_REST.yawIn + 0.2 * sw;
    o.roll = ARM_REST.roll;
    o.curl = lerp(ARM_REST.curl, 0.9, fist);
    o.thumb = lerp(ARM_REST.thumb, 0.8, fist);
  }

  /** Airborne: arms lifted and slightly spread, flung wider while falling fast. */
  private airArm(i: number, o: HandPose): void {
    const fall = this.fall.x;
    const rise = this.rise.x;
    const flutter = Math.sin(this.time * 9 + i * 2.1) * 0.008 * fall * this.motion.x;
    o.x = 0.42 + 0.14 * fall;
    o.y = -0.21 + 0.07 * fall + 0.04 * rise + flutter;
    o.z = -0.5 - 0.04 * fall - 0.04 * rise;
    o.pitch = 0.1 + 0.28 * fall;
    o.yawIn = -0.1;
    o.roll = 0.55 - 0.4 * fall;
    o.curl = 0.3 - 0.2 * fall;
    o.thumb = 0.15;
  }

  /** Slide: the hand on the inside trails low beside the body, the other braces forward/down. */
  private slideArm(i: number, o: HandPose): void {
    const dir = i === RIGHT ? 1 : -1;
    const t = clamp(0.5 + 0.5 * this.trail.x * dir, 0, 1); // 1 = trailing hand
    const drag = Math.sin(this.time * 31 + i * 1.7) * 0.004 * t * this.motion.x;
    o.x = lerp(0.2, 0.46, t);
    o.y = lerp(-0.23, -0.37, t) + drag;
    o.z = lerp(-0.6, -0.4, t);
    o.pitch = lerp(0.1, -0.3, t);
    o.yawIn = lerp(0.3, -0.05, t);
    o.roll = lerp(0.9, 0.15, t);
    o.curl = lerp(0.55, 0.12, t);
    o.thumb = lerp(0.45, 0.05, t);
  }

  /** Wall run: the wall-side hand reaches out and drags along the wall, the other arm pumps. */
  private wallArm(i: number, o: HandPose): void {
    const dir = i === RIGHT ? 1 : -1;
    if (dir !== this.wallDir) {
      this.pumpArm(i, o, this.wallPhase, 0.7 * this.motion.x, 0.8);
      return;
    }
    const scrape = this.motion.x;
    o.x = 0.5;
    o.y = -0.12 + Math.sin(this.time * 23) * 0.006 * scrape;
    o.z = -0.5 + Math.sin(this.time * 18) * 0.012 * scrape;
    o.pitch = 0.15;
    o.yawIn = -0.45;
    o.roll = -1.35; // palm turned to the wall
    o.curl = 0.15;
    o.thumb = 0;
  }

  /** Vault / mantle: both hands follow a keyframed reach-plant-push animation. */
  private keyedArm(i: number, o: HandPose, keys: readonly HandPose[], times: readonly number[]): void {
    // The leading hand is a touch ahead of the trailing one.
    const lead = i === RIGHT ? 0.03 : -0.03;
    sampleKeys(keys, times, clamp(this.progress + lead, 0, 1), o);
  }

  /* ------------------------------------------------------------------------ */
  /* Legs                                                                      */
  /* ------------------------------------------------------------------------ */

  private updateLegs(view: PlayerView): void {
    const vis = this.legVis.x;
    this.legRoot.visible = vis > 0.01;
    if (!this.legRoot.visible) return;

    // Legs grow out of the floor as the player starts looking down.
    this.legRoot.position.copy(view.position);
    this.legRoot.position.y -= (1 - vis) * 0.12;
    this.legRoot.rotation.y = view.yaw;
    this.legRoot.scale.setScalar(0.65 + 0.35 * vis);

    for (let i = 0; i < 2; i++) {
      const leg = this.legs[i];
      this.blendLeg(leg, i);
      const p = leg.pose;
      const s = leg.side;

      leg.hip.set(s * HIP_X, p.hipY, p.hipZ);
      leg.target.set(p.x, p.y, p.z);
      solveTwoBone(leg.hip, leg.target, THIGH, SHIN, leg.pole, leg.knee, leg.ankle);

      aimSegment(leg.thigh, leg.hip, leg.knee);
      aimSegment(leg.shin, leg.knee, leg.ankle);
      leg.hipBall.position.copy(leg.hip);
      leg.kneeBall.position.copy(leg.knee);
      leg.shoe.position.copy(leg.ankle);
      // Toes point slightly outward.
      leg.shoe.rotation.set(p.pitch, -s * 0.1, p.roll, 'YXZ');
    }
  }

  private blendLeg(leg: LegRig, index: number): void {
    const out = leg.pose.clear();
    const tmp = leg.scratch;
    let total = 0;
    for (let k = 0; k < STATE_COUNT; k++) {
      const w = Math.max(0, this.weights[k].x);
      if (w < 0.002) continue;
      switch (k) {
        case S_GROUND:
          this.groundLeg(index, tmp);
          break;
        case S_AIR:
          this.airLeg(index, tmp);
          break;
        case S_SLIDE:
          this.slideLeg(index, tmp);
          break;
        case S_WALL:
          this.wallLeg(index, tmp);
          break;
        case S_VAULT:
          this.vaultLeg(index, tmp);
          break;
        default:
          this.mantleLeg(index, tmp);
          break;
      }
      out.addScaled(tmp, w);
      total += w;
    }
    out.scale(total > 1e-4 ? 1 / total : 1);
  }

  /** Walk / run: alternating stride with heel strike, push-off and swing-phase foot lift. */
  private groundLeg(i: number, o: FootPose): void {
    const dir = i === RIGHT ? 1 : -1;
    const amp = this.swing * this.motion.x;
    const ph = this.phase + (i === LEFT ? 0 : Math.PI); // left foot forward while sin(ph) > 0
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const swingLift = Math.max(0, c); // moving forward = in the air
    const toeDown = Math.max(0, -s); // rear extreme = pushing off with the toes
    const crouch = this.crouch;
    o.x = dir * lerp(0.105, 0.15, crouch);
    o.z = -0.02 - 0.4 * amp * s - 0.12 * crouch;
    // Swing-phase lift plus the heel rising as the foot rolls onto its toes (0.2 m ankle-to-toe).
    o.y = ANKLE_H + 0.22 * amp * swingLift + 0.2 * Math.sin(0.75 * toeDown * amp);
    o.pitch = s > 0 ? 0.3 * s * amp : -0.75 * toeDown * amp;
    o.roll = 0;
    o.hipY = lerp(0.96, 0.52, crouch);
    o.hipZ = 0.04 + 0.07 * clamp(this.gait.x, 0, 1);
  }

  /** Airborne: knees tucked in a running-jump pose, legs reaching down and apart when falling. */
  private airLeg(i: number, o: FootPose): void {
    const dir = i === RIGHT ? 1 : -1;
    const fall = this.fall.x;
    const tuck = 1 - fall;
    const lead = Math.sin(this.phase) > 0 ? LEFT : RIGHT; // the leg that was forward at take-off
    if (i === lead) {
      o.set(dir * (0.11 + 0.06 * fall), ANKLE_H + 0.02 + 0.3 * tuck + 0.05 * fall, -0.28 + 0.14 * fall, -0.1 + 0.2 * fall, 0, 0.96, 0.04);
    } else {
      o.set(dir * (0.12 + 0.07 * fall), ANKLE_H + 0.22 * tuck + 0.02 * fall, 0.2 - 0.14 * fall, -0.6 + 0.4 * fall, 0, 0.96, 0.04);
    }
  }

  /** Slide: both legs stretched out in front, hips near the floor, toes up. */
  private slideLeg(i: number, o: FootPose): void {
    const dir = i === RIGHT ? 1 : -1;
    const lead = this.trail.x * dir > 0 ? 0 : 1; // the leg on the inside trails a little
    o.set(dir * 0.13, ANKLE_H + 0.03 + 0.04 * lead, -0.82 + 0.1 * (1 - lead), 0.35, 0, 0.32, 0.1);
  }

  /** Wall run: the wall-side foot presses against the wall, the other leg trails bent. */
  private wallLeg(i: number, o: FootPose): void {
    const dir = i === RIGHT ? 1 : -1;
    const onWall = dir === this.wallDir;
    const ph = this.wallPhase + (onWall ? 0 : Math.PI);
    const s = Math.sin(ph) * this.motion.x;
    const c = Math.cos(ph) * this.motion.x;
    if (onWall) {
      o.set(dir * 0.36, 0.34 + 0.07 * c, -0.12 - 0.14 * s, 0, this.wallDir * 1.15, 0.94, 0.05);
    } else {
      o.set(dir * 0.1, ANKLE_H + 0.22 + 0.06 * s, 0.14 + 0.14 * s, -0.5, 0, 0.94, 0.05);
    }
  }

  /** Vault: legs tuck up and swing to the side while the body passes over the obstacle. */
  private vaultLeg(i: number, o: FootPose): void {
    const dir = i === RIGHT ? 1 : -1;
    const arc = Math.sin(Math.PI * this.progress);
    const lead = i === (this.steerDir > 0 ? RIGHT : LEFT) ? 1 : 0.4;
    o.set(dir * 0.12 + this.steerDir * 0.26 * arc, ANKLE_H + 0.12 + 0.28 * arc, -0.12 - 0.12 * arc * lead, -0.3, 0, 0.96 - 0.1 * arc, 0.05);
  }

  /** Mantle: feet scrabble against the wall, then one knee comes up onto the ledge. */
  private mantleLeg(i: number, o: FootPose): void {
    const p = this.progress;
    const knee = smoothstep(p, 0.35, 0.75);
    const kick = Math.sin(this.time * 14) * 0.05 * (1 - smoothstep(p, 0.35, 0.55)) * this.motion.x;
    if (i === RIGHT) {
      o.set(0.11, lerp(ANKLE_H + 0.05 + kick, 0.5, knee), lerp(-0.18, -0.34, knee), lerp(0.3, 0.1, knee), 0, 0.96 - 0.2 * knee, 0.05);
    } else {
      o.set(-0.11, ANKLE_H + 0.04 - kick, -0.14 + 0.06 * knee, 0.2, 0, 0.96 - 0.2 * knee, 0.05);
    }
  }
}

/** Merges the geometries into one and releases the sources. */
function mergeAndFree(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const g of parts) g.dispose();
  return merged;
}
