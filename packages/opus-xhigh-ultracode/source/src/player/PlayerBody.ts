import * as THREE from 'three';
import type { CameraMotion, PlayerPose } from '../game/types';
import { applyWorldLook } from '../world/Materials';

/**
 * First-person body of the runner: stylised low-poly forearms/hands attached to the camera
 * and a pair of legs standing at the player's feet. Purely presentational - it reads the
 * per-frame PlayerPose and never touches gameplay state.
 *
 * Animation model
 * ---------------
 * Every movement state (ground, air, slide, wall run left/right, vault, mantle) has a pose
 * function that writes a complete arm/leg pose. Each state owns a blend weight that is
 * exponentially damped toward 1 (active state) or 0, and the final pose is the weighted
 * average. Fast cyclic motion (arm pump, run cycle) is evaluated live from the stride phase
 * inside the pose functions, so the damping never lags or flattens the cycle; only state
 * changes and amplitudes are smoothed, so nothing pops.
 *
 * Arms ("viewmodel")
 * ------------------
 * Wrist and elbow targets are screen-anchored: x/y in normalised device units (-1..1 = the
 * edges of the view) and z = depth in front of the eye. They are converted with the
 * camera's live FOV/aspect, so the hands keep their screen placement when the FOV kicks at
 * speed or the window is resized. Each forearm is aimed from an off-screen elbow point to
 * the wrist, so only hands and forearm tips ever enter the view.
 */

// ---------------------------------------------------------------------------
// Tuning
// ---------------------------------------------------------------------------

/**
 * The arms are modelled at real size in a "nominal" space and the whole arm group is then
 * uniformly scaled toward the eye. A uniform scale about the eye does not change where
 * anything lands on screen, it only shrinks depth: the arms keep their look while sitting
 * ~0.1-0.35 m from the eye - mostly inside the player's 0.3 m collision box, so they rarely
 * poke into walls, and always well beyond the 0.05 m near plane.
 */
const VIEWMODEL_SCALE = 0.45;

/** Forearm sleeve length (nominal m); long enough that its far end is always off-screen. */
const SLEEVE_LENGTH = 0.85;
/** Knuckle line distance from the wrist joint (nominal m). */
const KNUCKLE_OFFSET = 0.09;
/** Length of the first finger segment (nominal m). */
const PROXIMAL_LENGTH = 0.046;
/**
 * Lateral distance (real metres) of the wall-run hand's wrist from the eye. The controller
 * keeps the player 0.33 m from the wall plane, so the palm lands on the wall surface.
 */
const WALL_HAND_REACH = 0.31;

const THIGH_LENGTH = 0.44;
const SHIN_LENGTH = 0.44;
/** Height of the ankle joint above the sole when the foot is flat. */
const ANKLE_HEIGHT = 0.075;
const HIP_HALF_WIDTH = 0.095;
const STAND_HIP_HEIGHT = 0.92;
/** The pelvis sits a little behind the eye, so looking straight down shows the legs, not the inside of the body. */
const PELVIS_BACK_OFFSET = 0.13;
/** Height of the hip-volume centre above the hip joints (pelvis mesh space). */
const PELVIS_VOLUME_CENTER = 0.15;
/**
 * Minimum drop from the eye to the hip-volume centre. The hip volume reaches ~0.15 m above its
 * centre, so its top always stays well below the eye and far beyond the near plane.
 */
const PELVIS_EYE_DROP = 0.3;

const SPRINT_SPEED = 10.5;
/** Ground speed above which the arms pump into view, and below which they drop away again. */
const ARMS_SHOW_SPEED = 6.5;
const ARMS_HIDE_SPEED = 5.6;
/** Legs are only posed/drawn when looking down past this pitch (radians) or while sliding. */
const LEGS_PITCH_THRESHOLD = -0.2;
/** Arm sway multiplier for 'reduced' camera motion (~60% less). */
const REDUCED_SWAY = 0.4;
/** Synthetic stride length (m per footstep) used if the stride phase does not advance on walls. */
const WALL_STEP_LENGTH = 1.3;

// Blend states. Wall running gets one state per side so a left-to-right wall chain blends instead of snapping.
const S_GROUND = 0;
const S_AIR = 1;
const S_SLIDE = 2;
const S_WALL_LEFT = 3;
const S_WALL_RIGHT = 4;
const S_VAULT = 5;
const S_MANTLE = 6;
const STATE_COUNT = 7;
/** Rate (1/s) at which weights move when the given state is entered; action moves are short, so they blend fast. */
const STATE_BLEND_RATE: readonly number[] = [9, 8, 12, 11, 11, 22, 22];
/** Weights below this are skipped when blending. */
const MIN_WEIGHT = 1e-3;

/** Side signs, indexed 0 = left, 1 = right. */
const SIDE_SIGNS: readonly [number, number] = [-1, 1];

const COLOR = {
  sleeve: 0xf4f5f7,
  sleeveShade: 0xd3d7de,
  cuff: 0xc6ccd4,
  skin: 0xd9a582,
  skinShade: 0xc08a67,
  glove: 0x25282e,
  trousers: 0xe9ebef,
  trousersShade: 0xc9ced6,
  shirt: 0xf6f7f9,
  belt: 0x3a3e46,
  sock: 0xe1e4e9,
  shoe: 0xd9231b,
  shoeShade: 0xa81711,
  sole: 0xf7f7f4,
  outsole: 0x2a2d33,
  laces: 0x2b2e34,
} as const;

// ---------------------------------------------------------------------------
// Small math helpers
// ---------------------------------------------------------------------------

/** Frame-rate independent exponential approach of `current` toward `target`. */
function damp(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** Wraps an angle (difference) to [-PI, PI]. */
function wrapAngle(angle: number): number {
  return angle - Math.round(angle / (Math.PI * 2)) * Math.PI * 2;
}

// ---------------------------------------------------------------------------
// Pose containers (preallocated, blended in place every frame)
// ---------------------------------------------------------------------------

class ArmPose {
  /** Wrist: x/y in normalised screen units (-1..1 = view edges), z = depth in front of the eye (nominal m). */
  readonly wrist = new THREE.Vector3();
  /** Point the forearm is aimed from, same space as `wrist`; kept outside the view. */
  readonly elbow = new THREE.Vector3();
  /** Camera-space direction the back of the hand should face. */
  readonly dorsal = new THREE.Vector3(0, 1, 0);
  /** Wrist bend in radians; + bends the hand toward its back. */
  flex = 0;
  /** Sideways wrist bend in radians; + = toward the thumb. */
  deviation = 0;
  /** 0 = open hand, 1 = fist. */
  curl = 0;

  set(
    wristX: number, wristY: number, wristDepth: number,
    elbowX: number, elbowY: number, elbowDepth: number,
    dorsalX: number, dorsalY: number, dorsalZ: number,
    flex: number, deviation: number, curl: number,
  ): this {
    this.wrist.set(wristX, wristY, wristDepth);
    this.elbow.set(elbowX, elbowY, elbowDepth);
    this.dorsal.set(dorsalX, dorsalY, dorsalZ);
    this.flex = flex;
    this.deviation = deviation;
    this.curl = curl;
    return this;
  }

  clear(): this {
    return this.set(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0);
  }

  addWeighted(other: ArmPose, weight: number): this {
    this.wrist.addScaledVector(other.wrist, weight);
    this.elbow.addScaledVector(other.elbow, weight);
    this.dorsal.addScaledVector(other.dorsal, weight);
    this.flex += other.flex * weight;
    this.deviation += other.deviation * weight;
    this.curl += other.curl * weight;
    return this;
  }

  scale(factor: number): this {
    this.wrist.multiplyScalar(factor);
    this.elbow.multiplyScalar(factor);
    this.dorsal.multiplyScalar(factor);
    this.flex *= factor;
    this.deviation *= factor;
    this.curl *= factor;
    return this;
  }

  /** this = lerp(from, this, t). */
  blendFrom(from: ArmPose, t: number): this {
    this.wrist.lerpVectors(from.wrist, this.wrist, t);
    this.elbow.lerpVectors(from.elbow, this.elbow, t);
    this.dorsal.lerpVectors(from.dorsal, this.dorsal, t);
    this.flex = lerp(from.flex, this.flex, t);
    this.deviation = lerp(from.deviation, this.deviation, t);
    this.curl = lerp(from.curl, this.curl, t);
    return this;
  }
}

class FootPose {
  /** Ankle joint target in leg-group space (feet at the origin, -Z forward, +X right). */
  readonly ankle = new THREE.Vector3();
  /** Direction the knee should bend toward. */
  readonly kneeHint = new THREE.Vector3(0, 0, -1);
  /** Toe up (+) / down (-) in radians. */
  pitch = 0;
  /** Toe yaw in radians (+ = toes turn left). */
  yaw = 0;

  set(x: number, y: number, z: number, kneeX: number, kneeY: number, kneeZ: number, pitch: number, yaw: number): this {
    this.ankle.set(x, y, z);
    this.kneeHint.set(kneeX, kneeY, kneeZ);
    this.pitch = pitch;
    this.yaw = yaw;
    return this;
  }
}

class LegsPose {
  /** Centre between the hip joints, leg-group space. */
  readonly pelvis = new THREE.Vector3();
  /** Pelvis tilt in radians; + leans back, - leans forward. */
  pelvisPitch = 0;
  readonly feet: readonly [FootPose, FootPose] = [new FootPose(), new FootPose()];

  clear(): this {
    this.pelvis.set(0, 0, 0);
    this.pelvisPitch = 0;
    for (const foot of this.feet) foot.set(0, 0, 0, 0, 0, 0, 0, 0);
    return this;
  }

  addWeighted(other: LegsPose, weight: number): this {
    this.pelvis.addScaledVector(other.pelvis, weight);
    this.pelvisPitch += other.pelvisPitch * weight;
    for (let i = 0; i < 2; i++) {
      const a = this.feet[i];
      const b = other.feet[i];
      a.ankle.addScaledVector(b.ankle, weight);
      a.kneeHint.addScaledVector(b.kneeHint, weight);
      a.pitch += b.pitch * weight;
      a.yaw += b.yaw * weight;
    }
    return this;
  }

  scale(factor: number): this {
    this.pelvis.multiplyScalar(factor);
    this.pelvisPitch *= factor;
    for (const foot of this.feet) {
      foot.ankle.multiplyScalar(factor);
      foot.kneeHint.multiplyScalar(factor);
      foot.pitch *= factor;
      foot.yaw *= factor;
    }
    return this;
  }
}

// ---------------------------------------------------------------------------
// Geometry construction (runs once)
// ---------------------------------------------------------------------------

interface Placement {
  position?: readonly [number, number, number];
  rotation?: readonly [number, number, number];
  scale?: readonly [number, number, number];
}

/**
 * Collects primitives painted with vertex colours and merges them into one non-indexed
 * geometry, so a whole hand (skin + glove details) or shoe (upper + sole + laces) is a single
 * draw call with a single material.
 */
class PartBuilder {
  private readonly parts: THREE.BufferGeometry[] = [];

  /**
   * Adds a primitive painted with `color`, fading to `endColor` along the primitive's own +Y
   * axis (cheap baked shading), then moved into place by `placement` (Euler order XYZ).
   */
  add(primitive: THREE.BufferGeometry, color: number, placement: Placement = {}, endColor: number = color): this {
    const geometry = primitive.index ? primitive.toNonIndexed() : primitive;
    if (geometry !== primitive) primitive.dispose();
    geometry.deleteAttribute('uv');

    const position = geometry.getAttribute('position');
    geometry.computeBoundingBox();
    const box = geometry.boundingBox as THREE.Box3;
    const height = box.max.y - box.min.y;
    const start = new THREE.Color(color);
    const end = new THREE.Color(endColor);
    const mixed = new THREE.Color();
    const colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const t = height > 1e-6 ? (position.getY(i) - box.min.y) / height : 0;
      mixed.copy(start).lerp(end, t);
      colors[i * 3] = mixed.r;
      colors[i * 3 + 1] = mixed.g;
      colors[i * 3 + 2] = mixed.b;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const [px, py, pz] = placement.position ?? [0, 0, 0];
    const [rx, ry, rz] = placement.rotation ?? [0, 0, 0];
    const [sx, sy, sz] = placement.scale ?? [1, 1, 1];
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(px, py, pz),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
      new THREE.Vector3(sx, sy, sz),
    );
    geometry.applyMatrix4(matrix);
    this.parts.push(geometry);
    return this;
  }

  build(): THREE.BufferGeometry {
    let vertexCount = 0;
    for (const part of this.parts) vertexCount += part.getAttribute('position').count;
    const positions = new Float32Array(vertexCount * 3);
    const normals = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    let offset = 0;
    for (const part of this.parts) {
      positions.set(part.getAttribute('position').array, offset);
      normals.set(part.getAttribute('normal').array, offset);
      colors.set(part.getAttribute('color').array, offset);
      offset += part.getAttribute('position').count * 3;
      part.dispose();
    }
    this.parts.length = 0;
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    merged.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    merged.computeBoundingSphere();
    return merged;
  }
}

/** Tapered cylinder running along +Y from y = 0 (radius `startRadius`) to y = length (radius `endRadius`). */
function limb(startRadius: number, endRadius: number, length: number, segments: number): THREE.BufferGeometry {
  return new THREE.CylinderGeometry(endRadius, startRadius, length, segments, 1).translate(0, length / 2, 0);
}

/** Box whose back face sits at z = 0 and which extends `length` toward -Z (finger segments). */
function forwardBox(width: number, height: number, length: number): THREE.BufferGeometry {
  return new THREE.BoxGeometry(width, height, length).translate(0, 0, -length / 2);
}

/** Forearm sleeve in arm-root space: starts at the wrist (origin) and runs toward +Z (the elbow). Shared by both arms. */
function buildSleeveGeometry(): THREE.BufferGeometry {
  const alongZ: [number, number, number] = [Math.PI / 2, 0, 0];
  return new PartBuilder()
    .add(limb(0.047, 0.048, 0.045, 8), COLOR.cuff, { position: [0, 0, 0.004], rotation: alongZ })
    .add(limb(0.045, 0.056, SLEEVE_LENGTH, 8), COLOR.sleeve, { position: [0, 0, 0.04], rotation: alongZ }, COLOR.sleeveShade)
    .build();
}

/**
 * Palm, thumb and fingerless-glove details in hand space: wrist joint at the origin, fingers
 * toward -Z, back of the hand toward +Y. The thumb sits on the -X side of the right hand
 * (sign +1) and is mirrored for the left hand (sign -1).
 */
function buildHandGeometry(sign: number): THREE.BufferGeometry {
  const thumbAngle: [number, number, number] = [-0.25, sign * 0.38, 0];
  return new PartBuilder()
    // Glove wrist band, back-of-hand panel and palm pad.
    .add(new THREE.BoxGeometry(0.09, 0.044, 0.036), COLOR.glove, { position: [0, 0, -0.006] })
    .add(new THREE.BoxGeometry(0.076, 0.008, 0.066), COLOR.glove, { position: [0, 0.0165, -0.048] })
    .add(new THREE.BoxGeometry(0.07, 0.006, 0.05), COLOR.glove, { position: [0, -0.0155, -0.042] })
    // Palm.
    .add(new THREE.BoxGeometry(0.082, 0.03, 0.088), COLOR.skin, { position: [0, 0, -0.05] }, COLOR.skinShade)
    // Thumb: glove-covered base, then bare skin, angled forward and slightly out/under the palm.
    .add(forwardBox(0.03, 0.028, 0.026), COLOR.glove, { position: [-sign * 0.036, -0.006, -0.016], rotation: thumbAngle })
    .add(forwardBox(0.023, 0.021, 0.07), COLOR.skin, { position: [-sign * 0.038, -0.008, -0.02], rotation: thumbAngle })
    .build();
}

/** Finger x positions, index (thumb side) to little finger. */
function fingerX(sign: number, index: number): number {
  return -sign * (0.0285 - index * 0.019);
}

/** First finger segments in knuckle space (pivot at the knuckle line, extending toward -Z). */
function buildProximalFingersGeometry(sign: number): THREE.BufferGeometry {
  const builder = new PartBuilder();
  for (let i = 0; i < 4; i++) {
    const x = fingerX(sign, i);
    // The fingerless glove ends just past the knuckles.
    builder.add(forwardBox(0.0185, 0.022, 0.016), COLOR.glove, { position: [x, 0, 0] });
    builder.add(forwardBox(0.0172, 0.0195, PROXIMAL_LENGTH - 0.012), COLOR.skin, { position: [x, 0, -0.012] });
  }
  return builder.build();
}

/** Outer finger segments in finger-joint space. */
function buildDistalFingersGeometry(sign: number): THREE.BufferGeometry {
  const lengths = [0.042, 0.048, 0.045, 0.035];
  const builder = new PartBuilder();
  for (let i = 0; i < 4; i++) {
    builder.add(forwardBox(0.0162, 0.0178, lengths[i]), COLOR.skin, { position: [fingerX(sign, i), -0.0008, 0.002] }, COLOR.skinShade);
  }
  return builder.build();
}

/**
 * Thigh along +Y from the hip joint (y = 0) to the knee (y = THIGH_LENGTH). Its knee end stays
 * inside the faceted knee sphere (whose flat faces sit at ~0.89 x its radius); a thigh end as wide
 * as the sphere pokes through the facets and shows a jagged crown on the knee when looking down.
 * Shaded darker toward the crotch and light at the knee, so the knee seam has no colour step.
 */
function buildThighGeometry(): THREE.BufferGeometry {
  return new PartBuilder()
    .add(limb(0.088, 0.058, THIGH_LENGTH, 8), COLOR.trousersShade, {}, COLOR.trousers)
    .build();
}

/** Knee cap + shin along +Y from the knee (y = 0) to the ankle (y = SHIN_LENGTH), with a trouser hem. */
function buildShinGeometry(): THREE.BufferGeometry {
  return new PartBuilder()
    .add(new THREE.SphereGeometry(0.07, 8, 6), COLOR.trousers)
    .add(limb(0.065, 0.054, SHIN_LENGTH - 0.05, 8), COLOR.trousers, {}, COLOR.trousersShade)
    .add(limb(0.06, 0.062, 0.06, 8), COLOR.trousersShade, { position: [0, SHIN_LENGTH - 0.07, 0] })
    .build();
}

/** Red running shoe in ankle space: ankle joint at the origin, toes toward -Z, sole bottom at y = -ANKLE_HEIGHT. */
function buildShoeGeometry(): THREE.BufferGeometry {
  return new PartBuilder()
    // Sock between the trouser hem and the shoe.
    .add(limb(0.045, 0.047, 0.07, 7), COLOR.sock, { position: [0, -0.02, 0.012] })
    // Heel counter and forefoot upper.
    .add(new THREE.BoxGeometry(0.094, 0.07, 0.125), COLOR.shoeShade, { position: [0, -0.032, 0.012] }, COLOR.shoe)
    .add(new THREE.BoxGeometry(0.1, 0.05, 0.135), COLOR.shoe, { position: [0, -0.042, -0.105] })
    .add(new THREE.BoxGeometry(0.096, 0.036, 0.055), COLOR.shoe, { position: [0, -0.05, -0.182], rotation: [0.22, 0, 0] })
    // Laces / tongue and ankle collar.
    .add(new THREE.BoxGeometry(0.048, 0.012, 0.095), COLOR.laces, { position: [0, -0.012, -0.075], rotation: [-0.42, 0, 0] })
    .add(new THREE.BoxGeometry(0.098, 0.016, 0.085), COLOR.laces, { position: [0, 0.006, 0.02] })
    // Diagonal white side stripe (shows on both sides).
    .add(new THREE.BoxGeometry(0.103, 0.012, 0.11), COLOR.sole, { position: [0, -0.036, -0.045], rotation: [0.3, 0, 0] })
    // Midsole and outsole.
    .add(new THREE.BoxGeometry(0.106, 0.024, 0.278), COLOR.sole, { position: [0, -0.055, -0.064] })
    .add(new THREE.BoxGeometry(0.104, 0.009, 0.274), COLOR.outsole, { position: [0, -0.0705, -0.064] })
    .build();
}

/** Hips, belt and the rounded bottom of the shirt in pelvis space (hip-joint centre at the origin). */
function buildPelvisGeometry(): THREE.BufferGeometry {
  const oval: [number, number, number] = [1, 1, 0.68];
  return new PartBuilder()
    .add(limb(0.172, 0.168, 0.2, 9), COLOR.trousersShade, { position: [0, -0.06, 0], scale: oval }, COLOR.trousers)
    .add(limb(0.17, 0.17, 0.035, 9), COLOR.belt, { position: [0, 0.135, 0], scale: oval })
    // Upper hemisphere: what you see of your stomach when looking straight down.
    .add(new THREE.SphereGeometry(0.168, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), COLOR.shirt, {
      position: [0, 0.165, 0.004],
      scale: [1, 0.85, 0.66],
    })
    .build();
}

// ---------------------------------------------------------------------------
// Rigs
// ---------------------------------------------------------------------------

interface ArmRig {
  /** Positioned at the wrist; -Z points along the forearm toward the fingers, +Y = back of the hand. */
  root: THREE.Group;
  /** Wrist joint (flex / deviation). */
  hand: THREE.Group;
  /** Knuckle joint (first finger segments). */
  knuckles: THREE.Group;
  /** Middle finger joint (outer finger segments). */
  fingerJoints: THREE.Group;
  sign: number;
}

interface LegRig {
  thigh: THREE.Mesh;
  shin: THREE.Mesh;
  shoe: THREE.Mesh;
  sign: number;
}

// ---------------------------------------------------------------------------
// PlayerBody
// ---------------------------------------------------------------------------

export class PlayerBody {
  private readonly camera: THREE.PerspectiveCamera;
  /** Camera child holding both arms (uniformly scaled toward the eye, see VIEWMODEL_SCALE). */
  private readonly armsRoot = new THREE.Group();
  /** Scene child placed at the feet and rotated by yaw. */
  private readonly legsRoot = new THREE.Group();
  private readonly armRigs: readonly [ArmRig, ArmRig];
  private readonly legRigs: readonly [LegRig, LegRig];
  private readonly pelvis: THREE.Mesh;
  private readonly geometries = new Set<THREE.BufferGeometry>();
  private readonly clothMaterial: THREE.MeshStandardMaterial;
  private readonly skinMaterial: THREE.MeshStandardMaterial;
  private readonly shoeMaterial: THREE.MeshStandardMaterial;

  private visible = true;
  /** True until the first update: drivers snap to their targets instead of easing in from defaults. */
  private snap = true;
  private lastMode: PlayerPose['mode'] = 'ground';

  /** Blend weight per state (S_*). */
  private readonly weights = new Float32Array(STATE_COUNT);

  // Smoothed animation drivers.
  /** Stride phase used for arms/legs = pose.stridePhase + phaseOffset. */
  private phase = 0;
  private phaseOffset = 0;
  private lastStridePhase = 0;
  /** 0 = arms lowered out of view, 1 = pumping (ground only). */
  private runBlend = 0;
  private runTarget = 0;
  /** 0 = standing still, 1 = stepping. */
  private moveFactor = 0;
  /** Speed-based stride amplitude, 0..1. */
  private strideAmount = 0;
  private crouchAmount = 0;
  /** 0 = rising/hanging, 1 = falling fast. */
  private fallAmount = 0;
  /** 1 = full arm sway, REDUCED_SWAY for reduced camera motion. */
  private swayAmount = 1;
  /** Arms trail quick camera turns (screen units). */
  private lookSwayX = 0;
  private lookSwayY = 0;
  private lastYaw = 0;
  private lastPitch = 0;
  /** Action progress latched per action, so blending out of a vault/mantle never replays its start. */
  private vaultProgress = 1;
  private mantleProgress = 1;
  /** Hand that goes to the floor (and leg that tucks) in a slide. */
  private slideSign = -1;
  /** Leg that leads (knee forward) in the air. */
  private airLeadSign = -1;
  /** Side the legs swing toward during a vault. */
  private vaultSign = -1;
  private verticalSpeed = 0;
  /** Half-extent of the view per metre of depth, refreshed every frame from the camera. */
  private tanHalfH = 1;
  private tanHalfV = 1;

  // Blended output poses and scratch poses.
  private readonly armPoses: readonly [ArmPose, ArmPose] = [new ArmPose(), new ArmPose()];
  private readonly scratchArm = new ArmPose();
  private readonly scratchArmHidden = new ArmPose();
  private readonly legsPose = new LegsPose();
  private readonly scratchLegs = new LegsPose();

  // Scratch math objects (no per-frame allocations).
  private readonly tmpWrist = new THREE.Vector3();
  private readonly tmpElbow = new THREE.Vector3();
  private readonly tmpX = new THREE.Vector3();
  private readonly tmpY = new THREE.Vector3();
  private readonly tmpZ = new THREE.Vector3();
  private readonly tmpHip = new THREE.Vector3();
  private readonly tmpKnee = new THREE.Vector3();
  private readonly tmpAnkle = new THREE.Vector3();
  private readonly tmpDir = new THREE.Vector3();
  private readonly tmpBend = new THREE.Vector3();
  private readonly tmpEye = new THREE.Vector3();
  private readonly tmpMatrix = new THREE.Matrix4();

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
    this.camera = camera;

    this.clothMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, metalness: 0 });
    this.skinMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 });
    this.shoeMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.02 });
    // Same environment-light scaling and atmosphere as the world materials, so the white sleeves do
    // not glow brighter than the white rooftops (most visibly in shade).
    for (const material of [this.clothMaterial, this.skinMaterial, this.shoeMaterial]) applyWorldLook(material);

    this.armsRoot.name = 'PlayerBodyArms';
    this.armsRoot.scale.setScalar(VIEWMODEL_SCALE);
    const sleeveGeometry = buildSleeveGeometry();
    this.armRigs = [this.createArm(-1, sleeveGeometry), this.createArm(1, sleeveGeometry)];
    camera.add(this.armsRoot);

    this.legsRoot.name = 'PlayerBodyLegs';
    this.pelvis = this.addMesh(this.legsRoot, buildPelvisGeometry(), this.clothMaterial);
    const thigh = buildThighGeometry();
    const shin = buildShinGeometry();
    const shoe = buildShoeGeometry();
    this.legRigs = [this.createLeg(-1, thigh, shin, shoe), this.createLeg(1, thigh, shin, shoe)];
    scene.add(this.legsRoot);

    // Start in a valid pose (arms lowered, standing legs) in case a frame renders before update().
    this.weights[S_GROUND] = 1;
    this.refreshViewExtents();
    this.blendArms();
    this.applyArms();
    this.blendLegs();
    this.applyLegs(new THREE.Vector3(), 0, false);
    this.legsRoot.visible = false;
  }

  /**
   * Animates the body. Call once per render frame, after the camera has been positioned for the frame.
   * @param dt     frame time in seconds
   * @param pose   current player pose snapshot
   * @param feet   interpolated feet position (world space)
   * @param yaw    view yaw (camera.rotation.y in YXZ order)
   * @param motion camera-motion setting; 'reduced' damps arm sway
   */
  update(dt: number, pose: PlayerPose, feet: THREE.Vector3, yaw: number, motion: CameraMotion): void {
    const step = clamp(dt, 0, 0.1);
    this.updateDrivers(step, pose, yaw, motion);
    this.updateWeights(step, pose);
    this.snap = false;
    if (!this.visible) return;

    this.refreshViewExtents();
    this.blendArms();
    this.applyArms();

    const showLegs = pose.pitch < LEGS_PITCH_THRESHOLD || this.weights[S_SLIDE] > 0.02;
    this.legsRoot.visible = showLegs;
    if (showLegs) {
      this.blendLegs();
      this.applyLegs(feet, yaw, true);
    }
  }

  /** Shows or hides the whole body (used for menus). */
  setVisible(visible: boolean): void {
    this.visible = visible;
    this.armsRoot.visible = visible;
    // update() decides per frame whether the legs are in view; hiding always wins.
    if (!visible) this.legsRoot.visible = false;
  }

  /** Removes the body from the camera/scene and frees its GPU resources. */
  dispose(): void {
    this.armsRoot.removeFromParent();
    this.legsRoot.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    this.geometries.clear();
    this.clothMaterial.dispose();
    this.skinMaterial.dispose();
    this.shoeMaterial.dispose();
  }

  // -------------------------------------------------------------------------
  // Construction
  // -------------------------------------------------------------------------

  private addMesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    this.geometries.add(geometry);
    return mesh;
  }

  private createArm(sign: number, sleeveGeometry: THREE.BufferGeometry): ArmRig {
    const root = new THREE.Group();
    const hand = new THREE.Group();
    const knuckles = new THREE.Group();
    const fingerJoints = new THREE.Group();
    knuckles.position.set(0, 0, -KNUCKLE_OFFSET);
    fingerJoints.position.set(0, 0, -PROXIMAL_LENGTH);
    root.add(hand);
    hand.add(knuckles);
    knuckles.add(fingerJoints);

    this.addMesh(root, sleeveGeometry, this.clothMaterial);
    this.addMesh(hand, buildHandGeometry(sign), this.skinMaterial);
    this.addMesh(knuckles, buildProximalFingersGeometry(sign), this.skinMaterial);
    this.addMesh(fingerJoints, buildDistalFingersGeometry(sign), this.skinMaterial);
    this.armsRoot.add(root);
    return { root, hand, knuckles, fingerJoints, sign };
  }

  private createLeg(sign: number, thigh: THREE.BufferGeometry, shin: THREE.BufferGeometry, shoe: THREE.BufferGeometry): LegRig {
    return {
      thigh: this.addMesh(this.legsRoot, thigh, this.clothMaterial),
      shin: this.addMesh(this.legsRoot, shin, this.clothMaterial),
      shoe: this.addMesh(this.legsRoot, shoe, this.shoeMaterial),
      sign,
    };
  }

  // -------------------------------------------------------------------------
  // Drivers and blend weights
  // -------------------------------------------------------------------------

  /** damp() that jumps straight to the target on the very first update. */
  private ease(current: number, target: number, rate: number, dt: number): number {
    return this.snap ? target : damp(current, target, rate, dt);
  }

  private updateDrivers(dt: number, pose: PlayerPose, yaw: number, motion: CameraMotion): void {
    // Stride phase. Discontinuities (respawn resets, long hitches) are absorbed into the offset so the cycle never pops.
    let delta = pose.stridePhase - this.lastStridePhase;
    if (this.snap || Math.abs(delta) > Math.PI) {
      if (!this.snap) this.phaseOffset -= delta;
      delta = 0;
    }
    this.lastStridePhase = pose.stridePhase;
    if (pose.mode === 'wallrun') {
      // Keep the legs running on the wall even if the stride phase stalls there.
      if (Math.abs(delta) < 1e-6) this.phaseOffset += (dt * Math.max(pose.speed, 4) * Math.PI) / WALL_STEP_LENGTH;
    } else {
      // Ease back to a whole number of steps so footfalls line up with stridePhase (footstep sounds, head bob) again.
      this.phaseOffset = damp(this.phaseOffset, Math.round(this.phaseOffset / Math.PI) * Math.PI, 2.5, dt);
    }
    // Whole cycles do not change the pose; keep the offset bounded.
    this.phaseOffset = wrapAngle(this.phaseOffset);
    this.phase = pose.stridePhase + this.phaseOffset;

    // Mode entry: latch the side of asymmetric poses - only while that pose is (nearly) faded
    // out, so quickly re-entering a mode never flips a pose that is still visible.
    if (this.snap || pose.mode !== this.lastMode) {
      if (pose.mode === 'air' && this.isFaded(S_AIR)) this.airLeadSign = Math.cos(this.phase) >= 0 ? -1 : 1;
      if (pose.mode === 'slide' && this.isFaded(S_SLIDE)) this.slideSign = pose.strafeSpeed > 1.5 ? 1 : -1;
      if (pose.mode === 'vault' && this.isFaded(S_VAULT)) this.vaultSign = pose.strafeSpeed > 0.5 ? 1 : -1;
      this.lastMode = pose.mode;
    }

    // Arms pump into view only when running fast on the ground (hysteresis avoids flicker around the
    // threshold). Other modes keep the target, so landing from a sprint jump resumes pumping at once.
    if (pose.mode === 'ground') {
      if (pose.crouched || pose.speed < ARMS_HIDE_SPEED) this.runTarget = 0;
      else if (pose.speed > ARMS_SHOW_SPEED) this.runTarget = 1;
    }
    this.runBlend = this.ease(this.runBlend, this.runTarget, 6, dt);

    const stepping = pose.mode === 'ground' || pose.mode === 'wallrun';
    this.moveFactor = this.ease(this.moveFactor, stepping ? smoothstep(0.3, 2.2, pose.speed) : 0, 7, dt);
    this.strideAmount = this.ease(this.strideAmount, clamp01(pose.speed / SPRINT_SPEED), 6, dt);
    this.crouchAmount = this.ease(this.crouchAmount, pose.mode === 'ground' && pose.crouched ? 1 : 0, 8, dt);
    this.fallAmount = this.ease(this.fallAmount, clamp01((-pose.verticalSpeed - 1) / 8), 5, dt);
    this.swayAmount = this.ease(this.swayAmount, motion === 'reduced' ? REDUCED_SWAY : 1, 4, dt);
    this.verticalSpeed = pose.verticalSpeed;

    this.vaultProgress = this.trackActionProgress(this.vaultProgress, pose, 'vault', S_VAULT, dt);
    this.mantleProgress = this.trackActionProgress(this.mantleProgress, pose, 'mantle', S_MANTLE, dt);

    // Look sway: when the view turns quickly the arms trail slightly behind.
    if (this.snap) {
      this.lookSwayX = 0;
      this.lookSwayY = 0;
    } else if (dt > 0) {
      const yawRate = wrapAngle(yaw - this.lastYaw) / dt;
      const pitchRate = (pose.pitch - this.lastPitch) / dt;
      const limit = 0.1 * this.swayAmount;
      this.lookSwayX = damp(this.lookSwayX, clamp(yawRate * 0.012, -limit, limit), 10, dt);
      this.lookSwayY = damp(this.lookSwayY, clamp(-pitchRate * 0.012, -limit, limit), 10, dt);
    }
    this.lastYaw = yaw;
    this.lastPitch = pose.pitch;
  }

  /** True while a state's pose is (nearly) invisible, so its side can be re-chosen without a pop. */
  private isFaded(state: number): boolean {
    return this.snap || this.weights[state] < 0.1;
  }

  /**
   * Progress driving a vault/mantle pose. Follows pose.actionProgress during the action and
   * settles at 1 (the "finished" end of the pose) afterwards. If a new action starts while the
   * previous one is still blended in (two vaults in a row), the progress rewinds quickly
   * instead of jumping back to 0, so the visible hands never teleport.
   */
  private trackActionProgress(current: number, pose: PlayerPose, mode: 'vault' | 'mantle', state: number, dt: number): number {
    if (pose.mode !== mode) return this.ease(current, 1, 12, dt);
    const target = clamp01(pose.actionProgress);
    if (target >= current || this.snap || this.weights[state] < 0.02) return target;
    return damp(current, target, 10, dt);
  }

  private updateWeights(dt: number, pose: PlayerPose): void {
    const target = this.stateFor(pose);
    if (this.snap) {
      for (let i = 0; i < STATE_COUNT; i++) this.weights[i] = i === target ? 1 : 0;
      return;
    }
    // Damping every weight with the same factor keeps the weights summing to 1.
    const rate = STATE_BLEND_RATE[target];
    for (let i = 0; i < STATE_COUNT; i++) {
      this.weights[i] = damp(this.weights[i], i === target ? 1 : 0, rate, dt);
    }
  }

  private stateFor(pose: PlayerPose): number {
    switch (pose.mode) {
      case 'ground': return S_GROUND;
      case 'air': return S_AIR;
      case 'slide': return S_SLIDE;
      case 'vault': return S_VAULT;
      case 'mantle': return S_MANTLE;
      case 'wallrun':
        if (pose.wallSide < 0) return S_WALL_LEFT;
        if (pose.wallSide > 0) return S_WALL_RIGHT;
        return S_AIR;
    }
  }

  private refreshViewExtents(): void {
    const camera = this.camera;
    this.tanHalfV = Math.tan(THREE.MathUtils.degToRad(camera.fov) * 0.5) / Math.max(camera.zoom, 1e-3);
    this.tanHalfH = this.tanHalfV * camera.aspect;
  }

  // -------------------------------------------------------------------------
  // Arms
  // -------------------------------------------------------------------------

  private blendArms(): void {
    // Look sway fades out during vault/mantle so the hands stay planted.
    let total = 0;
    for (let i = 0; i < STATE_COUNT; i++) total += this.weights[i];
    const actionShare = (this.weights[S_VAULT] + this.weights[S_MANTLE]) / Math.max(total, 1e-6);
    const sway = 1 - actionShare;

    for (let side = 0; side < 2; side++) {
      const sign = SIDE_SIGNS[side];
      const out = this.armPoses[side].clear();
      let sum = 0;
      for (let state = 0; state < STATE_COUNT; state++) {
        const weight = this.weights[state];
        if (weight < MIN_WEIGHT) continue;
        out.addWeighted(this.armPoseFor(state, sign, this.scratchArm), weight);
        sum += weight;
      }
      out.scale(1 / Math.max(sum, 1e-6));
      out.wrist.x += this.lookSwayX * sway;
      out.wrist.y += this.lookSwayY * sway;
    }
  }

  private armPoseFor(state: number, sign: number, out: ArmPose): ArmPose {
    switch (state) {
      case S_GROUND: return this.groundArm(sign, out);
      case S_AIR: return this.airArm(sign, out);
      case S_SLIDE: return this.slideArm(sign, out);
      case S_WALL_LEFT: return this.wallArm(sign, -1, out);
      case S_WALL_RIGHT: return this.wallArm(sign, 1, out);
      case S_VAULT: return this.vaultArm(sign, out);
      default: return this.mantleArm(sign, out);
    }
  }

  /** Arms lowered well below the bottom edge of the view. */
  private hiddenArm(sign: number, out: ArmPose): ArmPose {
    return out.set(
      sign * 0.95, -3.6, 0.42,
      sign * 1.7, -6.5, 0.26,
      sign, 0.3, 0,
      0.1, 0, 0.6,
    );
  }

  /**
   * Sprint arm pump: each loose fist swings up into its bottom corner on the forward swing
   * (contralateral to the legs) and drops back out of view on the back swing.
   */
  private pumpArm(sign: number, out: ArmPose): ArmPose {
    const amplitude = this.swayAmount;
    // +1 when this arm is fully forward. The right arm leads while the left foot is planted in front (cos(phase) > 0).
    const swing = sign * Math.cos(this.phase) * amplitude;
    const forward = Math.max(0, swing);
    return out.set(
      sign * (0.93 - 0.06 * forward), -1.5 + 0.25 * (1 - amplitude) + 0.66 * swing, 0.42 + 0.07 * swing,
      sign * 1.75, -2.9 + 0.5 * swing, 0.22,
      sign, 0.45, 0.25,
      0.2 + 0.15 * forward, 0.15, 0.92,
    );
  }

  private groundArm(sign: number, out: ArmPose): ArmPose {
    if (this.runBlend < MIN_WEIGHT) return this.hiddenArm(sign, out);
    const hidden = this.hiddenArm(sign, this.scratchArmHidden);
    return this.pumpArm(sign, out).blendFrom(hidden, this.runBlend);
  }

  /** Airborne: both open hands rise slightly into the bottom edge, a little higher when falling. */
  private airArm(sign: number, out: ArmPose): ArmPose {
    const fall = this.fallAmount;
    // A gentle counter-motion to vertical speed makes jumps read without large sway.
    const bob = clamp(this.verticalSpeed * 0.008, -0.05, 0.05) * this.swayAmount;
    return out.set(
      sign * 0.87, -1.1 + 0.06 * fall - bob + (sign > 0 ? 0.03 : 0), 0.46,
      sign * 1.8, -2.4, 0.22,
      sign * 0.7, 1, 0.1,
      0.55, 0.2, 0.35,
    );
  }

  /** Slide: one hand reaches down beside the body toward the floor, the other floats low for balance. */
  private slideArm(sign: number, out: ArmPose): ArmPose {
    if (sign === this.slideSign) {
      // Forearm angled down and out from the bottom corner; open fingers trail toward the floor.
      return out.set(
        sign * 0.86, -0.94, 0.52,
        sign * 1.75, -0.95, 0.27,
        sign * 0.7, 0.7, 0.2,
        -0.4, 0, 0.1,
      );
    }
    return out.set(
      sign * 0.88, -1.25, 0.42,
      sign * 1.75, -2.6, 0.2,
      sign, 0.5, 0.2,
      0.3, 0.15, 0.6,
    );
  }

  /** Wall run: the wall-side hand reaches out flat against the wall, the other arm keeps pumping. */
  private wallArm(sign: number, wallSign: number, out: ArmPose): ArmPose {
    if (sign !== wallSign) return this.pumpArm(sign, out);
    // The wrist is placed at a fixed metric distance to the side (not a screen position), so the palm
    // meets the wall whatever the FOV is.
    const depth = 0.85;
    const wristX = (sign * WALL_HAND_REACH) / VIEWMODEL_SCALE / (depth * this.tanHalfH);
    return out.set(
      wristX, -0.5, depth,
      sign * 1.7, -2.2, 0.35,
      -sign, 0.3, 0.3,
      0.6, 0.25, 0.12,
    );
  }

  /** Vault: hands come forward and plant on the obstacle (progress 0-0.5), then sweep out of view. */
  private vaultArm(sign: number, out: ArmPose): ArmPose {
    const p = this.vaultProgress;
    const plant = smoothstep(0, 0.5, p);
    const sweep = smoothstep(0.5, 1, p);
    return out.set(
      sign * lerp(lerp(0.42, 0.5, plant), 1.35, sweep),
      lerp(lerp(-0.62, -1.0, plant), -3.2, sweep),
      lerp(lerp(0.62, 0.48, plant), 0.32, sweep),
      sign * lerp(lerp(1.45, 1.3, plant), 1.6, sweep),
      lerp(lerp(-1.1, -0.55, plant), -3.4, sweep),
      lerp(lerp(0.3, 0.28, plant), 0.25, sweep),
      0, 1, 0.15,
      lerp(lerp(0.35, 0.75, plant), 0.4, sweep), -0.2, lerp(0.15, 0.5, sweep),
    );
  }

  /** Mantle: hands grab the ledge at the top of the view, then push down and out as the body rises. */
  private mantleArm(sign: number, out: ArmPose): ArmPose {
    const p = this.mantleProgress;
    // Hold the grab briefly so the hands visibly reach the ledge before pushing down.
    const push = smoothstep(0.12, 0.65, p);
    const leave = smoothstep(0.62, 1, p);
    return out.set(
      sign * lerp(lerp(0.42, 0.55, push), 1.2, leave),
      lerp(lerp(0.55, -1.0, push), -3.2, leave),
      lerp(lerp(0.64, 0.5, push), 0.32, leave),
      // Elbows below the hands while hanging, out to the sides while pressing up.
      sign * lerp(1.45, 1.55, push),
      lerp(-1.5, -0.85, push) - 2 * leave,
      lerp(0.3, 0.24, push),
      0, lerp(0.25, 1, push), lerp(1, 0.2, push),
      lerp(-0.45, 0.55, push), 0, lerp(0.5, 0.15, push),
    );
  }

  private applyArms(): void {
    for (let side = 0; side < 2; side++) this.applyArm(this.armRigs[side], this.armPoses[side]);
  }

  private applyArm(rig: ArmRig, pose: ArmPose): void {
    const wrist = this.screenToView(pose.wrist, this.tmpWrist);
    const elbow = this.screenToView(pose.elbow, this.tmpElbow);

    // Forearm frame: -Z along elbow -> wrist, +Y toward the requested back-of-hand direction.
    const forward = this.tmpDir.subVectors(wrist, elbow);
    if (forward.lengthSq() < 1e-8) forward.set(0, 0, -1);
    forward.normalize();
    const zAxis = this.tmpZ.copy(forward).negate();
    const yAxis = this.tmpY.copy(pose.dorsal).addScaledVector(forward, -pose.dorsal.dot(forward));
    if (yAxis.lengthSq() < 1e-6) {
      // Back-of-hand hint parallel to the forearm: fall back to camera up (or right if that is parallel too).
      yAxis.set(0, 1, 0).addScaledVector(forward, -forward.y);
      if (yAxis.lengthSq() < 1e-6) yAxis.set(1, 0, 0).addScaledVector(forward, -forward.x);
    }
    yAxis.normalize();
    const xAxis = this.tmpX.crossVectors(yAxis, zAxis);
    this.tmpMatrix.makeBasis(xAxis, yAxis, zAxis);

    rig.root.position.copy(wrist);
    rig.root.quaternion.setFromRotationMatrix(this.tmpMatrix);
    // Deviation is mirrored so + always bends toward the thumb.
    rig.hand.rotation.set(pose.flex, pose.deviation * rig.sign, 0);
    const curl = clamp01(pose.curl);
    rig.knuckles.rotation.x = -curl * 1.45;
    rig.fingerJoints.rotation.x = -curl * 1.7;
  }

  /** Converts a screen-anchored point (x/y in NDC, z = depth) into nominal camera-space coordinates. */
  private screenToView(point: THREE.Vector3, out: THREE.Vector3): THREE.Vector3 {
    return out.set(point.x * point.z * this.tanHalfH, point.y * point.z * this.tanHalfV, -point.z);
  }

  // -------------------------------------------------------------------------
  // Legs
  // -------------------------------------------------------------------------

  private blendLegs(): void {
    const out = this.legsPose.clear();
    let sum = 0;
    for (let state = 0; state < STATE_COUNT; state++) {
      const weight = this.weights[state];
      if (weight < MIN_WEIGHT) continue;
      out.addWeighted(this.legsPoseFor(state, this.scratchLegs), weight);
      sum += weight;
    }
    out.scale(1 / Math.max(sum, 1e-6));
  }

  private legsPoseFor(state: number, out: LegsPose): LegsPose {
    switch (state) {
      case S_GROUND: return this.runLegs(0, out);
      case S_AIR: return this.airLegs(out);
      case S_SLIDE: return this.slideLegs(out);
      case S_WALL_LEFT: return this.runLegs(-1, out);
      case S_WALL_RIGHT: return this.runLegs(1, out);
      case S_VAULT: return this.vaultLegs(out);
      default: return this.mantleLegs(out);
    }
  }

  /**
   * Standing / running / crouching legs. Each foot follows an ellipse driven by the stride
   * phase: stance (phi 0..PI) slides the planted foot from front to back, swing (PI..2PI)
   * lifts it and brings it forward again. The left foot lands at phi = 0 and the right one at
   * PI, i.e. one footfall per PI of stride phase, in sync with footstep sounds.
   * @param wallSign -1/1 shifts the feet toward a wall being run on, 0 on the ground.
   */
  private runLegs(wallSign: number, out: LegsPose): LegsPose {
    const amount = this.strideAmount;
    const move = this.moveFactor;
    const crouch = this.crouchAmount;
    const halfStride = move * (0.07 + 0.33 * amount);
    const lift = move * (0.05 + 0.26 * amount);
    // Runners land slightly in front of their centre of mass.
    const forwardBias = -0.1 - 0.04 * amount * move + 0.06 * crouch;
    const lateral = wallSign * 0.12;

    // Crouched: hips low and well behind the eye, torso leaning forward over the knees.
    out.pelvis.set(
      lateral * 0.4,
      lerp(STAND_HIP_HEIGHT - 0.05 * amount * move, 0.45, crouch),
      lerp(PELVIS_BACK_OFFSET, 0.3, crouch),
    );
    out.pelvisPitch = -0.14 * amount * move - 0.5 * crouch;

    for (let side = 0; side < 2; side++) {
      const sign = SIDE_SIGNS[side];
      const phi = this.phase + (side === 0 ? 0 : Math.PI);
      const cos = Math.cos(phi);
      const swingLift = Math.max(0, -Math.sin(phi));
      // Toe up at heel strike, toe down at push-off and through the swing.
      const footPitch = move * amount * (0.35 * cos - 0.6 * Math.max(0, -Math.sin(phi + 0.6)));
      out.feet[side].set(
        sign * lerp(0.1, 0.16, crouch) + lateral,
        ANKLE_HEIGHT + lift * swingLift,
        -halfStride * cos + forwardBias,
        sign * (0.12 + 0.3 * crouch), 0, -1,
        footPitch,
        -sign * (0.08 + 0.12 * crouch),
      );
    }
    return out;
  }

  /** Airborne: knees tucked (lead knee forward, trailing heel kicked back), extending for the landing when falling. */
  private airLegs(out: LegsPose): LegsPose {
    const fall = this.fallAmount;
    const lead = this.airLeadSign;
    out.pelvis.set(0, STAND_HIP_HEIGHT + 0.02, PELVIS_BACK_OFFSET);
    out.pelvisPitch = -0.1 * (1 - fall);
    const leadIndex = lead < 0 ? 0 : 1;
    out.feet[leadIndex].set(
      lead * 0.1, lerp(0.42, 0.15, fall), lerp(-0.28, -0.16, fall),
      lead * 0.1, 0, -1,
      lerp(0.05, 0.25, fall), -lead * 0.08,
    );
    out.feet[1 - leadIndex].set(
      -lead * 0.1, lerp(0.36, 0.1, fall), lerp(0.22, 0.04, fall),
      -lead * 0.1, 0, -1,
      lerp(-0.65, -0.1, fall), lead * 0.08,
    );
    return out;
  }

  /**
   * Slide: with the eye only ~0.8 m above the floor the torso leans far back, which puts the
   * hips well in front of the eye. One leg is extended forward heel-first, the other tucked
   * with the knee out, so the shoes show at the bottom of the view.
   */
  private slideLegs(out: LegsPose): LegsPose {
    const tuck = this.slideSign;
    const extended = -tuck;
    out.pelvis.set(0, 0.28, -0.42);
    out.pelvisPitch = 0.6;
    out.feet[extended < 0 ? 0 : 1].set(
      extended * 0.12, 0.1, -1.26,
      0, 1, -0.2,
      0.55, -extended * 0.12,
    );
    out.feet[tuck < 0 ? 0 : 1].set(
      tuck * 0.26, 0.09, -0.76,
      tuck, 0.8, -0.2,
      -0.1, tuck * 0.55,
    );
    return out;
  }

  /** Vault: the legs tuck up and swing to one side over the obstacle, then come down for the landing. */
  private vaultLegs(out: LegsPose): LegsPose {
    const p = this.vaultProgress;
    const tuck = smoothstep(0, 0.35, p) * (1 - smoothstep(0.6, 0.95, p));
    const side = this.vaultSign;
    out.pelvis.set(side * 0.05 * tuck, STAND_HIP_HEIGHT, PELVIS_BACK_OFFSET);
    out.pelvisPitch = -0.15 * tuck;
    for (let i = 0; i < 2; i++) {
      const sign = SIDE_SIGNS[i];
      // The leg on the swing side rides a little higher, like legs passing over a rail.
      const outer = sign === side ? 0.06 : 0;
      out.feet[i].set(
        sign * 0.1 + side * 0.22 * tuck, ANKLE_HEIGHT + (0.4 + outer) * tuck, -0.06 - 0.18 * tuck,
        side * 0.6 * tuck + sign * 0.1, 0, -1,
        0.2 * tuck, -sign * 0.08,
      );
    }
    return out;
  }

  /** Mantle: the legs hang below the ledge, then one knee comes up onto it and the body stands up. */
  private mantleLegs(out: LegsPose): LegsPose {
    const p = this.mantleProgress;
    const hang = 1 - smoothstep(0.45, 0.7, p);
    const stepUp = smoothstep(0.45, 0.72, p) * (1 - smoothstep(0.85, 1, p));
    out.pelvis.set(0, STAND_HIP_HEIGHT, PELVIS_BACK_OFFSET + 0.06 * hang);
    out.pelvisPitch = -0.1 * hang;
    out.feet[0].set(
      -0.1, ANKLE_HEIGHT - 0.04 * hang + 0.4 * stepUp, -0.06 + 0.2 * hang - 0.2 * stepUp,
      -0.1, 0, -1,
      -0.35 * hang, 0.08,
    );
    out.feet[1].set(
      0.1, ANKLE_HEIGHT - 0.06 * hang, -0.06 + 0.25 * hang,
      0.1, 0, -1,
      -0.45 * hang, -0.08,
    );
    return out;
  }

  /**
   * Places the leg group at the feet, keeps the pelvis below the eye and solves both legs.
   * @param keepBelowEye lower the pelvis if the current eye height brings the hips too close to the camera
   */
  private applyLegs(feet: THREE.Vector3, yaw: number, keepBelowEye: boolean): void {
    this.legsRoot.position.copy(feet);
    this.legsRoot.rotation.set(0, yaw, 0);
    const pose = this.legsPose;
    if (keepBelowEye) this.keepPelvisBelowEye(feet);
    this.pelvis.position.copy(pose.pelvis);
    this.pelvis.rotation.set(pose.pelvisPitch, 0, 0);

    for (let side = 0; side < 2; side++) {
      const rig = this.legRigs[side];
      const foot = pose.feet[side];
      // Hip joints lie on the pelvis pitch axis, so the tilt does not move them.
      const hip = this.tmpHip.set(pose.pelvis.x + rig.sign * HIP_HALF_WIDTH, pose.pelvis.y, pose.pelvis.z);
      this.solveLeg(hip, foot.ankle, foot.kneeHint, this.tmpKnee, this.tmpAnkle);
      this.orientLimb(rig.thigh, hip, this.tmpKnee);
      this.orientLimb(rig.shin, this.tmpKnee, this.tmpAnkle);
      rig.shoe.position.copy(this.tmpAnkle);
      rig.shoe.rotation.set(foot.pitch, foot.yaw, 0, 'YXZ');
    }
  }

  /**
   * Safety net for eye heights a pose did not expect (the camera dipping on landing, or the eye
   * lowering into a slide/crouch before the legs have blended over): keeps the hip volume at
   * least PELVIS_EYE_DROP below the eye. It only ever moves the pelvis straight down - never
   * forward into the view - and the IK simply bends the legs more for a moment.
   */
  private keepPelvisBelowEye(feet: THREE.Vector3): void {
    this.camera.updateWorldMatrix(true, false);
    const eyeHeight = this.tmpEye.setFromMatrixPosition(this.camera.matrixWorld).y - feet.y;
    const pose = this.legsPose;
    const volumeCenterY = pose.pelvis.y + PELVIS_VOLUME_CENTER * Math.cos(pose.pelvisPitch);
    const excess = volumeCenterY - (eyeHeight - PELVIS_EYE_DROP);
    if (excess > 0) pose.pelvis.y = Math.max(0.12, pose.pelvis.y - excess);
  }

  /**
   * Analytic two-bone IK. The ankle target is clamped to the reachable range; the knee lies
   * in the plane spanned by hip->ankle and the knee hint, at the angle given by the law of
   * cosines: cos(a) = (thigh^2 + d^2 - shin^2) / (2 * thigh * d).
   */
  private solveLeg(hip: THREE.Vector3, ankleTarget: THREE.Vector3, kneeHint: THREE.Vector3, kneeOut: THREE.Vector3, ankleOut: THREE.Vector3): void {
    const toAnkle = this.tmpDir.subVectors(ankleTarget, hip);
    let distance = toAnkle.length();
    if (distance < 1e-5) toAnkle.set(0, -1, 0);
    else toAnkle.divideScalar(distance);
    distance = clamp(distance, 0.12, THIGH_LENGTH + SHIN_LENGTH - 1e-3);
    ankleOut.copy(hip).addScaledVector(toAnkle, distance);

    const cosA = clamp(
      (THIGH_LENGTH * THIGH_LENGTH + distance * distance - SHIN_LENGTH * SHIN_LENGTH) / (2 * THIGH_LENGTH * distance),
      -1,
      1,
    );
    const sinA = Math.sqrt(1 - cosA * cosA);
    const bend = this.tmpBend.copy(kneeHint).addScaledVector(toAnkle, -kneeHint.dot(toAnkle));
    if (bend.lengthSq() < 1e-8) bend.set(0, 0, -1).addScaledVector(toAnkle, toAnkle.z);
    if (bend.lengthSq() < 1e-8) bend.set(0, 1, 0);
    bend.normalize();
    kneeOut.copy(hip).addScaledVector(toAnkle, THIGH_LENGTH * cosA).addScaledVector(bend, THIGH_LENGTH * sinA);
  }

  /** Places a +Y-aligned limb mesh from `from` to `to`, keeping its X axis close to the body's lateral axis. */
  private orientLimb(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3): void {
    const yAxis = this.tmpY.subVectors(to, from);
    if (yAxis.lengthSq() < 1e-10) yAxis.set(0, 1, 0);
    yAxis.normalize();
    const xAxis = this.tmpX.set(1, 0, 0).addScaledVector(yAxis, -yAxis.x);
    if (xAxis.lengthSq() < 1e-6) xAxis.set(0, 0, 1).addScaledVector(yAxis, -yAxis.z);
    xAxis.normalize();
    const zAxis = this.tmpZ.crossVectors(xAxis, yAxis);
    this.tmpMatrix.makeBasis(xAxis, yAxis, zAxis);
    mesh.position.copy(from);
    mesh.quaternion.setFromRotationMatrix(this.tmpMatrix);
  }
}
