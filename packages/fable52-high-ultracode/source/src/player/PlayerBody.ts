import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PALETTE } from '../core/constants';
import type { MoveState, PlayerEvent, PlayerSnapshot, Vec3Like } from '../core/types';
import { DampedSpring, StrideTracker, getCameraRigState } from './FirstPersonCamera';
import { TUNING } from './Tuning';

/**
 * Stylized low-poly first-person body: two arms with gloved hands, legs with
 * running shoes, a torso and an invisible head that only casts a shadow.
 *
 * Two rigs, both rebuilt procedurally every rendered frame:
 *  - the ARM RIG sits at the eye and follows the view (yaw fully, pitch within a
 *    comfortable range), so the hands always show up in the same place at the
 *    bottom of the screen when the move calls for them;
 *  - the BODY RIG sits at the feet and only follows yaw, so the legs are where
 *    a body would be: invisible when looking ahead, under the camera when
 *    looking down.
 *
 * Every limb is a two-bone chain solved with a tiny analytic IK. A pose is just
 * a hand / foot target plus a bend direction; the poses of the movement states
 * are blended with smoothed weights, so every transition is continuous.
 *
 * Rig spaces use the camera convention: +X right, +Y up, -Z forward.
 */

const UPPER_ARM_LENGTH = 0.29;
const FOREARM_LENGTH = 0.27;
const THIGH_LENGTH = 0.46;
const SHIN_LENGTH = 0.46;
/** Height of the ankle joint above the sole of the shoe. */
const ANKLE_HEIGHT = 0.085;
const HIP_HALF_WIDTH = 0.095;
const STAND_HIP_HEIGHT = 0.92;
/** The top of the torso stays this far below the eye so it can never reach the near plane. */
const NECK_BELOW_EYE = 0.25;
/**
 * How far a shoulder can travel towards a hand target that is out of reach (the collarbone
 * and the upper body giving way), e.g. when grabbing a ledge above the head.
 */
const SHOULDER_GIVE = 0.3;
/** Shoulder joints in arm-rig space (x is mirrored per side). */
const SHOULDER_X = 0.19;
const SHOULDER_Y = -0.32;
const SHOULDER_Z = 0.03;

const BODY_COLORS = {
  skin: 0xc98f6b,
  glove: 0x262b31,
  shirt: 0x8f99a4,
  pants: 0x5a636e,
  /** Lighter pad on the back of the glove. */
  glovePad: 0x4b545f,
  shoe: 0x1c1f24,
  sole: 0xf0f2f4,
  accent: PALETTE.red,
} as const;

const UP = new THREE.Vector3(0, 1, 0);

function clamp(value: number, min: number, max: number): number {
  return value < min ? min : value > max ? max : value;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function damp(current: number, target: number, rate: number, dt: number): number {
  return target + (current - target) * Math.exp(-rate * dt);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

/** Gives every vertex of a geometry the same colour (the body uses one vertex-coloured material). */
function paint<T extends THREE.BufferGeometry>(geometry: T, hex: number): T {
  const color = new THREE.Color(hex);
  const count = geometry.getAttribute('position').count;
  const data = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    data[i * 3] = color.r;
    data[i * 3 + 1] = color.g;
    data[i * 3 + 2] = color.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(data, 3));
  return geometry;
}

/** Merges painted parts into one geometry (one draw call) and frees the parts. */
function mergeParts(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  if (!merged) throw new Error('PlayerBody: body parts could not be merged');
  for (const part of parts) part.dispose();
  return merged;
}

type PoseKey = 'ground' | 'air' | 'slide' | 'crouch' | 'wall' | 'vault' | 'mantle';
const POSE_KEYS: readonly PoseKey[] = ['ground', 'air', 'slide', 'crouch', 'wall', 'vault', 'mantle'];

function poseForState(state: MoveState): PoseKey {
  return state === 'wallrun' ? 'wall' : state;
}

/** Weighted accumulator for one arm pose. */
class ArmBlend {
  /** Wrist target in arm-rig space. */
  readonly hand = new THREE.Vector3();
  /** Direction the elbow bends towards. */
  readonly pole = new THREE.Vector3();
  /** Direction the back of the hand faces. */
  readonly back = new THREE.Vector3();
  /** Direction the fingers point (only from poses that set it explicitly). */
  readonly fingers = new THREE.Vector3();
  /** Summed weight of the poses whose fingers simply continue the forearm. */
  followForearm = 0;
  /** 0 = flat open hand, 1 = loose fist. */
  curl = 0;

  clear(): void {
    this.hand.set(0, 0, 0);
    this.pole.set(0, 0, 0);
    this.back.set(0, 0, 0);
    this.fingers.set(0, 0, 0);
    this.followForearm = 0;
    this.curl = 0;
  }

  add(weight: number, hand: THREE.Vector3, pole: THREE.Vector3, back: THREE.Vector3, curl: number, fingers: THREE.Vector3 | null): void {
    if (weight <= 0) return;
    this.hand.addScaledVector(hand, weight);
    this.pole.addScaledVector(pole, weight);
    this.back.addScaledVector(back, weight);
    this.curl += curl * weight;
    if (fingers) this.fingers.addScaledVector(fingers, weight);
    else this.followForearm += weight;
  }
}

/** Weighted accumulator for one leg pose (body-rig space). */
class LegBlend {
  /** Ankle target. */
  readonly ankle = new THREE.Vector3();
  /** Direction the knee bends towards. */
  readonly pole = new THREE.Vector3();
  /** Toe-up angle of the shoe in radians. */
  pitch = 0;

  clear(): void {
    this.ankle.set(0, 0, 0);
    this.pole.set(0, 0, 0);
    this.pitch = 0;
  }

  add(weight: number, ankle: THREE.Vector3, pole: THREE.Vector3, pitch: number): void {
    if (weight <= 0) return;
    this.ankle.addScaledVector(ankle, weight);
    this.pole.addScaledVector(pole, weight);
    this.pitch += pitch * weight;
  }
}

interface Arm {
  /** -1 = left, +1 = right. */
  readonly side: -1 | 1;
  readonly shoulder: THREE.Vector3;
  readonly upper: THREE.Mesh;
  /** Forearm with the red wrist band. */
  readonly fore: THREE.Mesh;
  /** Palm + thumb; the wrist is its origin. */
  readonly hand: THREE.Mesh;
  /** First finger joints (pivot on the knuckle line) and, parented to them, the finger tips. */
  readonly fingers: THREE.Mesh;
  readonly fingerTips: THREE.Mesh;
  readonly blend: ArmBlend;
}

interface Leg {
  readonly side: -1 | 1;
  readonly thigh: THREE.Mesh;
  readonly shin: THREE.Mesh;
  /** Running shoe; the ankle joint is its origin. */
  readonly foot: THREE.Mesh;
  readonly blend: LegBlend;
}

/**
 * Analytic two-bone IK. Finds the middle joint (elbow / knee) of a chain that
 * starts at `root`, has segment lengths `l1` and `l2`, should end at `target`
 * and bends towards `pole` (a direction). If the target is out of reach the
 * end is pulled in along the same line. Writes `outMid` and `outEnd`.
 */
function solveTwoBone(
  root: THREE.Vector3,
  target: THREE.Vector3,
  pole: THREE.Vector3,
  l1: number,
  l2: number,
  outMid: THREE.Vector3,
  outEnd: THREE.Vector3,
): void {
  const dir = ikDir.subVectors(target, root);
  let distance = dir.length();
  if (distance < 1e-5) {
    dir.set(0, -1, 0);
    distance = 1e-5;
  } else {
    dir.divideScalar(distance);
  }
  distance = clamp(distance, Math.abs(l1 - l2) + 0.02, l1 + l2 - 0.004);

  // Distance along the root->end line to the foot of the middle joint, and its height above the line.
  const along = (l1 * l1 - l2 * l2 + distance * distance) / (2 * distance);
  const height = Math.sqrt(Math.max(0, l1 * l1 - along * along));

  // Bend direction: the pole with its component along the limb removed.
  const bend = ikBend.copy(pole).addScaledVector(dir, -pole.dot(dir));
  if (bend.lengthSq() < 1e-8) {
    bend.set(dir.y, -dir.x, 0);
    if (bend.lengthSq() < 1e-8) bend.set(1, 0, 0);
  }
  bend.normalize();

  outEnd.copy(root).addScaledVector(dir, distance);
  outMid.copy(root).addScaledVector(dir, along).addScaledVector(bend, height);
}
const ikDir = new THREE.Vector3();
const ikBend = new THREE.Vector3();

export class PlayerBody {
  /** Add this to the scene. It stays at the world origin; the rigs inside it are moved every frame. */
  readonly root = new THREE.Object3D();

  private readonly armRig = new THREE.Group();
  private readonly bodyRig = new THREE.Group();
  private readonly arms: readonly [Arm, Arm];
  private readonly legs: readonly [Leg, Leg];
  private readonly torso: THREE.Mesh;
  private readonly pelvis: THREE.Mesh;
  /** Invisible head + neck that only exist in the shadow map. */
  private readonly shadowHead: THREE.Mesh;

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private reduceMotion = false;
  private initialized = false;

  /** Smoothed blend weight of every pose (always sums to 1). */
  private readonly weights: Record<PoseKey, number> = { ground: 1, air: 0, slide: 0, crouch: 0, wall: 0, vault: 0, mantle: 0 };
  /** 0 = standing still, 1 = moving on foot (drives the leg cycle amplitude). */
  private moveAmount = 0;
  /** 0 = walking pace, 1 = full sprint (drives the arm pump and the stride length). */
  private runAmount = 0;
  /** Smoothed movement direction in body space (x = right, y = forward). */
  private readonly moveDir = new THREE.Vector2(0, 1);
  /** Arms lag a little behind hard vertical accelerations (landing, jumping). */
  private readonly armDrop = new DampedSpring(13, 0.6);
  /** Smoothed vertical speed, shapes the airborne pose. */
  private verticalSpeed = 0;
  private previousState: MoveState = 'ground';
  /** World height of the ledge being mantled (captured when the mantle starts). */
  private ledgeY = 0;
  private ledgeFromEvent = false;
  /**
   * Progress of the latest vault / mantle. Latched when the move ends (the snapshot's
   * actionProgress drops back to 0 there), so the pose does not rewind while it blends out.
   */
  private actionProgress = 0;
  private wallSide: -1 | 1 = 1;
  private readonly wallNormal = new THREE.Vector3();
  /** World point on top of the obstacle that the left hand holds during a vault (see setVaultPlant). */
  private readonly vaultPlant = new THREE.Vector3();
  /** Horizontal unit direction of the vault (x, z). */
  private readonly vaultDir = new THREE.Vector2(0, -1);
  private hasVaultPlant = false;
  /** Fallback footstep phase when the camera does not publish one. */
  private readonly ownStride = new StrideTracker();

  // Scratch objects (no per-frame allocations).
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly rigQuatInverse = new THREE.Quaternion();
  private readonly feet = new THREE.Vector3();
  private readonly v1 = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();
  private readonly v3 = new THREE.Vector3();
  private readonly v4 = new THREE.Vector3();
  private readonly v5 = new THREE.Vector3();
  private readonly mid = new THREE.Vector3();
  private readonly end = new THREE.Vector3();
  private readonly hipCenter = new THREE.Vector3();
  private readonly neck = new THREE.Vector3();
  private readonly hip = new THREE.Vector3();
  /** Eye position relative to the feet in body-rig space. */
  private readonly head = new THREE.Vector3();
  private readonly shoulder = new THREE.Vector3();
  private readonly basisX = new THREE.Vector3();
  private readonly basisY = new THREE.Vector3();
  private readonly basisZ = new THREE.Vector3();
  private readonly matrix = new THREE.Matrix4();

  constructor() {
    this.root.name = 'PlayerBody';
    this.armRig.name = 'PlayerArms';
    this.bodyRig.name = 'PlayerLegs';
    this.root.add(this.bodyRig, this.armRig);

    // One vertex-coloured material for the whole body: parts are merged per bone, so the
    // body costs a handful of draw calls.
    const bodyMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0, flatShading: true });
    this.materials.push(bodyMaterial);
    const C = BODY_COLORS;

    // ---- Arms ----------------------------------------------------------------
    // Limb segments are tapered 6-sided prisms along +Y: thick joint at -Y, thin joint at +Y.
    const upperArmGeo = this.geometry(paint(new THREE.CylinderGeometry(0.039, 0.05, UPPER_ARM_LENGTH, 6), C.shirt));
    // Bare forearm with a red wrist band just above the glove.
    const forearmGeo = this.geometry(
      mergeParts([
        paint(new THREE.CylinderGeometry(0.03, 0.042, FOREARM_LENGTH, 6), C.skin),
        paint(new THREE.CylinderGeometry(0.0335, 0.0355, 0.042, 6).translate(0, FOREARM_LENGTH / 2 - 0.04, 0), C.accent),
      ]),
    );
    // Hand space: the wrist is the origin, fingers point along -Z, the back of the hand faces +Y.
    const palmGeo = (side: -1 | 1): THREE.BufferGeometry =>
      this.geometry(
        mergeParts([
          paint(new THREE.BoxGeometry(0.086, 0.038, 0.092).translate(0, 0, -0.046), C.glove),
          // Lighter pad on the back of the glove: makes the hand orientation readable at a glance.
          paint(new THREE.BoxGeometry(0.056, 0.008, 0.05).translate(0, 0.021, -0.05), C.glovePad),
          // Thumb on the inner edge, angled forward and inward.
          paint(
            new THREE.BoxGeometry(0.027, 0.027, 0.062)
              .translate(0, 0, -0.031)
              .rotateY(side * 0.5)
              .translate(-side * 0.047, -0.006, -0.022),
            C.glove,
          ),
        ]),
      );
    // Mitten-style fingers in two joints so the hand can close into a loose fist.
    // The first joint is short so the closed fist is a compact block instead of a hook.
    const fingersGeo = this.geometry(paint(new THREE.BoxGeometry(0.084, 0.03, 0.036).translate(0, 0, -0.018), C.glove));
    const fingerTipsGeo = this.geometry(paint(new THREE.BoxGeometry(0.082, 0.027, 0.052).translate(0, 0, -0.026), C.glove));

    const makeArm = (side: -1 | 1): Arm => {
      const upper = this.limb(upperArmGeo, bodyMaterial, this.armRig);
      const fore = this.limb(forearmGeo, bodyMaterial, this.armRig);
      const hand = this.limb(palmGeo(side), bodyMaterial, this.armRig);
      const fingers = this.limb(fingersGeo, bodyMaterial, hand);
      fingers.position.set(0, 0, -0.092);
      const fingerTips = this.limb(fingerTipsGeo, bodyMaterial, fingers);
      fingerTips.position.set(0, 0, -0.036);
      return {
        side,
        shoulder: new THREE.Vector3(side * SHOULDER_X, SHOULDER_Y, SHOULDER_Z),
        upper,
        fore,
        hand,
        fingers,
        fingerTips,
        blend: new ArmBlend(),
      };
    };
    this.arms = [makeArm(-1), makeArm(1)];

    // ---- Legs ----------------------------------------------------------------
    const thighGeo = this.geometry(paint(new THREE.CylinderGeometry(0.058, 0.08, THIGH_LENGTH, 6), C.pants));
    const shinGeo = this.geometry(paint(new THREE.CylinderGeometry(0.04, 0.058, SHIN_LENGTH, 6), C.pants));
    // Running shoe modelled around the ankle joint: toes towards -Z, sole at y = -ANKLE_HEIGHT.
    const shoeGeo = this.geometry(
      mergeParts([
        paint(new THREE.BoxGeometry(0.098, 0.075, 0.15).translate(0, -0.0325, 0.005), C.shoe),
        paint(new THREE.BoxGeometry(0.094, 0.05, 0.12).translate(0, -0.045, -0.125), C.shoe),
        // White sole, a little wider and longer than the upper so its rim shows from above.
        paint(new THREE.BoxGeometry(0.114, 0.026, 0.3).translate(0, -0.072, -0.058), C.sole),
        paint(new THREE.BoxGeometry(0.1, 0.012, 0.045).translate(0, -0.016, -0.1), C.accent),
        paint(new THREE.BoxGeometry(0.07, 0.05, 0.012).translate(0, -0.03, 0.083), C.accent),
      ]),
    );

    const makeLeg = (side: -1 | 1): Leg => {
      const thigh = this.limb(thighGeo, bodyMaterial, this.bodyRig);
      const shin = this.limb(shinGeo, bodyMaterial, this.bodyRig);
      const foot = this.limb(shoeGeo, bodyMaterial, this.bodyRig);
      foot.rotation.order = 'YXZ';
      return { side, thigh, shin, foot, blend: new LegBlend() };
    };
    this.legs = [makeLeg(-1), makeLeg(1)];

    // ---- Torso ---------------------------------------------------------------
    // Unit-height shape from the hips (y = -0.5) to the base of the neck (y = +0.5):
    // a tapered trunk with sloping shoulders, flattened front to back.
    const torsoGeo = this.geometry(
      mergeParts([
        paint(new THREE.CylinderGeometry(0.2, 0.15, 0.78, 8).translate(0, -0.11, 0), C.shirt),
        paint(new THREE.CylinderGeometry(0.075, 0.2, 0.22, 8).translate(0, 0.39, 0), C.shirt),
      ])
        .rotateY(Math.PI / 8)
        .scale(1, 1, 0.56),
    );
    this.torso = this.limb(torsoGeo, bodyMaterial, this.bodyRig);
    const pelvisGeo = this.geometry(paint(new THREE.BoxGeometry(0.3, 0.2, 0.18), C.pants));
    this.pelvis = this.limb(pelvisGeo, bodyMaterial, this.bodyRig);

    // ---- Shadow-only head ----------------------------------------------------
    // Writes neither colour nor depth, so it can never show up in (or block) the view,
    // but the shadow pass - which uses its own depth material - still draws it, so the
    // runner's shadow on the roof has a head.
    const shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.materials.push(shadowOnly);
    const shadowHeadGeo = this.geometry(
      mergeParts([
        new THREE.IcosahedronGeometry(0.115, 1), // polyhedron geometries are already non-indexed
        new THREE.CylinderGeometry(0.055, 0.07, 0.22, 6).translate(0, -0.17, 0.02).toNonIndexed(),
      ]),
    );
    this.shadowHead = this.limb(shadowHeadGeo, shadowOnly, this.bodyRig);
    this.shadowHead.name = 'PlayerShadowHead';
  }

  /** Reduce-motion option: smaller arm pump and no arm lag on landings. */
  setReduceMotion(reduce: boolean): void {
    this.reduceMotion = reduce;
  }

  /**
   * Tells the body where the obstacle of the vault that just started is: `point` is a world
   * position on its top surface where the supporting (left) hand can be put down, and
   * (dirX, dirZ) the horizontal unit direction of the vault. Call it right after forwarding
   * the 'vaultStart' event. Without it the hand follows a fixed motion in front of the view.
   */
  setVaultPlant(point: Vec3Like, dirX: number, dirZ: number): void {
    this.vaultPlant.set(point.x, point.y, point.z);
    this.vaultDir.set(dirX, dirZ);
    this.hasVaultPlant = true;
  }

  handleEvent(event: PlayerEvent, snap: PlayerSnapshot): void {
    switch (event.type) {
      case 'vaultStart':
        // The plant point of the previous vault is not valid for this one.
        this.hasVaultPlant = false;
        break;
      case 'land':
        // The arms keep falling for a moment when the feet stop.
        this.armDrop.impulse(-clamp(Math.abs(event.impactSpeed) / 18, 0, 1) * 1.6);
        this.ownStride.onTouchDown(false);
        break;
      case 'jump':
        this.armDrop.impulse(0.7);
        break;
      case 'footstep':
        this.ownStride.onFootstep(event.foot, snap.stride);
        break;
      case 'mantleStart':
        this.ledgeY = snap.position.y + event.height;
        this.ledgeFromEvent = true;
        break;
      case 'mantleEnd':
        this.ledgeFromEvent = false;
        break;
      case 'respawn':
        this.reset(snap);
        break;
      default:
        break;
    }
  }

  /** Snap every blend to the pose of the given snapshot (respawn, start). */
  reset(snap: PlayerSnapshot): void {
    const active = poseForState(snap.state);
    for (const key of POSE_KEYS) this.weights[key] = key === active ? 1 : 0;
    this.moveAmount = 0;
    this.runAmount = 0;
    this.moveDir.set(0, 1);
    this.armDrop.reset();
    this.verticalSpeed = 0;
    this.previousState = snap.state;
    this.ledgeFromEvent = false;
    this.hasVaultPlant = false;
    this.actionProgress = 0;
    this.ownStride.reset(snap.stride);
    this.initialized = false;
  }

  /** Call once per rendered frame, after FirstPersonCamera.update. */
  update(dt: number, snap: PlayerSnapshot, camera: THREE.PerspectiveCamera): void {
    dt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
    let enteredState = snap.state !== this.previousState;
    if (!this.initialized) {
      // First frame after construction / reset: jump straight to the pose instead of blending in.
      this.initialized = true;
      const active = poseForState(snap.state);
      for (const key of POSE_KEYS) this.weights[key] = key === active ? 1 : 0;
      enteredState = true;
      dt = 0;
    }
    this.previousState = snap.state;

    // ---- Shared inputs ---------------------------------------------------------
    // Prefer the interpolated values published by FirstPersonCamera; fall back to the raw snapshot.
    const rig = getCameraRigState(camera);
    let eyeHeight: number;
    let phase: number;
    if (rig) {
      this.feet.copy(rig.feet);
      eyeHeight = rig.eyeHeight;
      phase = rig.stepPhase;
    } else {
      this.feet.set(snap.position.x, snap.position.y, snap.position.z);
      eyeHeight = snap.eyeHeight;
      this.ownStride.advance(dt, snap.stride, snap.speed);
      phase = this.ownStride.phase;
    }

    const state = snap.state;
    const yaw = snap.yaw;
    const sinYaw = Math.sin(yaw);
    const cosYaw = Math.cos(yaw);
    this.euler.setFromQuaternion(camera.quaternion, 'YXZ');
    const viewPitch = this.euler.x;
    const viewRoll = this.euler.z;
    /** 0 looking ahead .. 1 looking straight down. */
    const lookDown = smoothstep(0.25, 1.45, -viewPitch);

    // ---- State bookkeeping -----------------------------------------------------
    if (state === 'vault' || state === 'mantle') this.actionProgress = clamp(snap.actionProgress, 0, 1);
    if (enteredState && state === 'mantle' && !this.ledgeFromEvent) {
      // Fallback so the hands still find the ledge if the 'mantleStart' event was not forwarded:
      // on the first frame of a mantle the feet have barely left the starting height.
      this.ledgeY = this.feet.y + snap.actionHeight;
    }
    if (state === 'wallrun' && snap.wallSide !== 0) {
      this.wallSide = snap.wallSide;
      const n = snap.wallNormal;
      if (n.x * n.x + n.z * n.z > 0.25) this.wallNormal.set(n.x, 0, n.z).normalize();
      else this.wallNormal.set(-this.wallSide * cosYaw, 0, this.wallSide * sinYaw); // -side * right
    }

    // ---- Pose weights ----------------------------------------------------------
    const activePose = poseForState(state);
    let weightSum = 0;
    // Vaults and mantles only last a few tenths of a second, so everything blends faster into them.
    const blendRate = activePose === 'vault' || activePose === 'mantle' ? 32 : 12;
    for (const key of POSE_KEYS) {
      this.weights[key] = damp(this.weights[key], key === activePose ? 1 : 0, blendRate, dt);
      weightSum += this.weights[key];
    }
    for (const key of POSE_KEYS) this.weights[key] /= weightSum;

    const onFeet = state === 'ground' || state === 'crouch' || state === 'wallrun';
    this.moveAmount = damp(this.moveAmount, onFeet ? smoothstep(0.3, 2.6, snap.speed) : 0, 10, dt);
    this.runAmount = damp(this.runAmount, smoothstep(TUNING.walkSpeed * 0.9, TUNING.sprintSpeed * 0.92, snap.speed), 7, dt);
    this.verticalSpeed = damp(this.verticalSpeed, snap.velocity.y, 10, dt);
    const armDrop = this.reduceMotion ? 0 : clamp(this.armDrop.step(dt, 0), -0.09, 0.06);
    if (this.reduceMotion) this.armDrop.reset();

    // Movement direction in body space, smoothed so the legs never flip.
    if (snap.speed > 0.5) {
      const forwardSpeed = -snap.velocity.x * sinYaw - snap.velocity.z * cosYaw;
      const rightSpeed = snap.velocity.x * cosYaw - snap.velocity.z * sinYaw;
      const k = 1 - Math.exp(-10 * dt);
      this.moveDir.x += (rightSpeed / snap.speed - this.moveDir.x) * k;
      this.moveDir.y += (forwardSpeed / snap.speed - this.moveDir.y) * k;
      if (this.moveDir.lengthSq() > 1e-4) this.moveDir.normalize();
      else this.moveDir.set(0, 1);
    }

    // ---- Rig transforms --------------------------------------------------------
    this.bodyRig.position.copy(this.feet);
    this.bodyRig.rotation.set(0, yaw, 0);

    // The arm rig follows the view pitch only inside a comfortable range: beyond
    // it the arms stay with the chest, so looking straight down shows them in
    // front of the body instead of glued to the screen.
    let rigPitch = viewPitch;
    if (rigPitch < -0.35) rigPitch = -0.35 + (rigPitch + 0.35) * 0.35;
    else if (rigPitch > 0.5) rigPitch = 0.5 + (rigPitch - 0.5) * 0.4;
    this.armRig.position.copy(camera.position);
    this.euler.set(rigPitch, yaw, viewRoll * 0.6, 'YXZ');
    this.armRig.quaternion.setFromEuler(this.euler);
    this.rigQuatInverse.copy(this.armRig.quaternion).invert();

    // Where the eye really is relative to the feet, in body-rig space (includes head bob, landing
    // dip and the wall-run pull), so the torso always hangs under the head the arms are attached to.
    const headX = camera.position.x - this.feet.x;
    const headZ = camera.position.z - this.feet.z;
    this.head.set(headX * cosYaw - headZ * sinYaw, camera.position.y - this.feet.y, headX * sinYaw + headZ * cosYaw);
    if (this.head.y < 0.3) this.head.y = eyeHeight;

    this.poseLegsAndTorso(phase, lookDown);
    this.poseArms(phase, armDrop, lookDown, sinYaw, cosYaw);
  }

  dispose(): void {
    this.root.removeFromParent();
    for (const geometry of this.geometries) geometry.dispose();
    for (const material of this.materials) material.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }

  // ---------------------------------------------------------------------------
  // Legs + torso (body-rig space: origin at the feet, yaw only)
  // ---------------------------------------------------------------------------

  private poseLegsAndTorso(phase: number, lookDown: number): void {
    const w = this.weights;
    const p = this.actionProgress;
    const wCycle = w.ground + w.wall;
    const ankle = this.v1;
    const pole = this.v2;

    // The eye sits in front of the spine, and the head tips forward when looking
    // down, so the body is placed a little behind the camera (more when looking down).
    const bodyBack = 0.1 + 0.15 * lookDown;

    // Base of the neck: always safely below the eye.
    const head = this.head;
    const neckY = head.y - NECK_BELOW_EYE;

    // --- Hips -------------------------------------------------------------------
    const run = this.runAmount * this.moveAmount;
    // Runners sink a little at each foot strike.
    const hipBounce = -0.025 * run * (0.5 + 0.5 * Math.cos(2 * Math.PI * (phase - 0.1)));
    const hip = this.hipCenter.set(0, 0, 0);
    hip.addScaledVector(this.v3.set(0, STAND_HIP_HEIGHT - 0.03 * run + hipBounce, bodyBack), wCycle);
    hip.addScaledVector(this.v3.set(0, STAND_HIP_HEIGHT, bodyBack), w.air + w.mantle);
    hip.addScaledVector(this.v3.set(0.04, STAND_HIP_HEIGHT + 0.02, bodyBack), w.vault);
    hip.addScaledVector(this.v3.set(0, 0.34, bodyBack + 0.12), w.crouch);
    // Slide: lying back, hips low and well in front of the head.
    hip.addScaledVector(this.v3.set(0, 0.17, -0.42), w.slide);
    hip.y = Math.min(hip.y, neckY - 0.26);
    // The upper body follows the head sideways; the hips follow a little.
    hip.x += head.x * 0.4;
    hip.z += head.z * 0.4;
    this.neck.set(head.x, neckY, head.z + lerp(bodyBack - 0.05 * run, 0.1, w.slide));

    // --- Feet -------------------------------------------------------------------
    // Stride half-length and foot lift grow with speed.
    const strideHalf = lerp(0.26, 0.5, this.runAmount) * this.moveAmount;
    const strideLift = lerp(0.1, 0.3, this.runAmount) * this.moveAmount;
    const tuck = clamp(0.55 + this.verticalSpeed / 14, 0.2, 1);

    for (const leg of this.legs) {
      const s = leg.side;
      const blend = leg.blend;
      blend.clear();

      // Run / walk cycle. u = 0 is this foot's strike; first half stance, second half swing.
      if (wCycle > 0) {
        const u = fract(phase / 2 + (s > 0 ? 0.5 : 0));
        let reach: number; // +1 = fully ahead of the body, -1 = fully behind
        let lift = 0;
        let pitch: number;
        if (u < 0.5) {
          const t = u / 0.5;
          reach = lerp(1, -0.9, t);
          pitch = lerp(0.22, -0.55, t * t);
        } else {
          const t = (u - 0.5) / 0.5;
          const eased = t * t * (3 - 2 * t);
          reach = lerp(-0.9, 1, eased);
          // The heel kicks up early in the swing, then the foot reaches forward.
          lift = Math.sin(Math.PI * Math.pow(t, 0.8));
          pitch = lerp(-0.7, 0.22, eased);
        }
        const forward = reach * strideHalf;
        ankle.set(
          s * 0.105 + this.moveDir.x * forward,
          ANKLE_HEIGHT + lift * strideLift,
          bodyBack - 0.02 - this.moveDir.y * forward,
        );
        pole.set(s * 0.12 + this.moveDir.x * 0.4, 0.15, -1);
        blend.add(wCycle, ankle, pole, pitch * this.moveAmount);
      }

      // Airborne: knees up while rising, legs reaching down for the landing while falling.
      if (w.air > 0) {
        const lead = s > 0 ? 1 : 0.55;
        ankle.set(s * 0.115, ANKLE_HEIGHT + 0.34 * tuck * lead, bodyBack + (s > 0 ? -0.2 : 0.14) * (0.5 + 0.5 * tuck));
        pole.set(s * 0.15, 0.1, -1);
        blend.add(w.air, ankle, pole, -0.35);
      }

      // Slide (figure-four, like a baseball slide): the lead (left) leg is stretched out ahead with
      // the toes up; the right leg is folded with its knee dropped out to the side, so both
      // knees stay low and only the feet reach into the lower part of the view.
      if (w.slide > 0) {
        if (s < 0) {
          ankle.set(-0.08, 0.15, -1.3);
          pole.set(-0.25, 1, 0);
          blend.add(w.slide, ankle, pole, 0.75);
        } else {
          ankle.set(0.06, 0.12, -0.93);
          pole.set(1, 0.42, -0.1);
          blend.add(w.slide, ankle, pole, 0.6);
        }
      }

      // Forced crouch: knees bent, small shuffling steps.
      if (w.crouch > 0) {
        const shuffle = Math.sin(Math.PI * phase + (s > 0 ? Math.PI : 0)) * 0.1 * this.moveAmount;
        ankle.set(s * 0.14, ANKLE_HEIGHT, bodyBack - 0.12 - shuffle);
        pole.set(s * 0.45, 0.2, -1);
        blend.add(w.crouch, ankle, pole, 0);
      }

      // Vault: knees tucked under the body and swung out to the right, away from the supporting
      // left hand, with the feet trailing behind. The pose hangs from the HIP (which follows the
      // eye): the thighs point steeply down and forward, so the knees sit far below the bottom
      // edge of the view when looking ahead - never on it - and come into view, steadily, when
      // the player looks down at the obstacle.
      if (w.vault > 0) {
        const swing = Math.sin(Math.PI * p);
        const thigh = this.v3.set(0.14 + 0.3 * swing + s * 0.04, -0.5, -0.8).normalize();
        ankle.copy(hip);
        ankle.x += s * HIP_HALF_WIDTH;
        ankle.addScaledVector(thigh, THIGH_LENGTH); // the knee
        ankle.x += 0.03 * swing;
        ankle.y -= SHIN_LENGTH * 0.42;
        ankle.z += SHIN_LENGTH * 0.9;
        // The feet pass just above the obstacle (the rig's origin is the sole height of the move).
        ankle.y = Math.max(ankle.y, ANKLE_HEIGHT + 0.03);
        blend.add(w.vault, ankle, thigh, -0.55);
      }

      // Mantle: legs hang below the ledge, then the right knee comes up over it.
      if (w.mantle > 0) {
        const kneeUp = s > 0 ? smoothstep(0.35, 0.95, p) : 0;
        ankle.set(s * 0.11, ANKLE_HEIGHT + 0.02 + 0.42 * kneeUp, bodyBack + 0.06 - 0.26 * kneeUp);
        pole.set(s * 0.2, 0.2, -1);
        blend.add(w.mantle, ankle, pole, -0.45 * (1 - kneeUp));
      }

      // Solve hip -> knee -> ankle and place the meshes.
      this.hip.copy(hip);
      this.hip.x += s * HIP_HALF_WIDTH;
      solveTwoBone(this.hip, blend.ankle, blend.pole, THIGH_LENGTH, SHIN_LENGTH, this.mid, this.end);
      // The tapered prisms are widest at -Y, so each one runs from its thick joint to its thin joint.
      this.placeSegment(leg.thigh, this.hip, this.mid, THIGH_LENGTH);
      this.placeSegment(leg.shin, this.mid, this.end, SHIN_LENGTH);
      leg.foot.position.copy(this.end);
      // Slight toe-out; blend.pitch > 0 lifts the toes.
      leg.foot.rotation.set(blend.pitch, -s * 0.09, 0);
    }

    // --- Torso + pelvis -----------------------------------------------------------
    const torsoBase = this.v1.copy(hip);
    torsoBase.y -= 0.02;
    this.placeSegment(this.torso, torsoBase, this.neck, 1);
    this.pelvis.position.copy(hip);
    this.pelvis.position.y -= 0.03;
    this.pelvis.quaternion.copy(this.torso.quaternion);

    // --- Shadow-only head ---------------------------------------------------------
    this.shadowHead.position.set(head.x, head.y + 0.01, this.neck.z - 0.05);
  }

  // ---------------------------------------------------------------------------
  // Arms (arm-rig space: origin at the eye, follows the view)
  // ---------------------------------------------------------------------------

  private poseArms(phase: number, armDrop: number, lookDown: number, sinYaw: number, cosYaw: number): void {
    const w = this.weights;
    const p = this.actionProgress;
    const hand = this.v1;
    const pole = this.v2;
    const back = this.v3;
    const fingers = this.v4;

    const pumpScale = this.reduceMotion ? 0.6 : 1;
    const wRun = w.ground * this.runAmount * this.moveAmount;
    const wRest = w.ground - wRun + w.crouch;
    // Rising: arms lift; falling: arms spread and drop for balance.
    const rise = clamp(this.verticalSpeed / 8, -1, 1);

    const eyeX = this.armRig.position.x;
    const eyeY = this.armRig.position.y;
    const eyeZ = this.armRig.position.z;

    for (const arm of this.arms) {
      const s = arm.side;
      const blend = arm.blend;
      blend.clear();

      // Arms swing opposite to the legs: the right arm is forward when the left foot (even phase) strikes.
      const swing = (s > 0 ? 1 : -1) * Math.cos(Math.PI * phase);

      // Rest: hanging almost straight beside the hips, out of view, with a small swing while walking.
      if (wRest > 0) {
        hand.set(s * 0.26, -0.83 + armDrop, 0.03 - 0.13 * swing * this.moveAmount);
        pole.set(s * 0.25, 0, 1);
        back.set(s, 0, -0.2);
        blend.add(wRest, hand, pole, back, 0.45, null);
      }

      // Sprint pump: the fist drives up into the bottom corner of the view and back down past the hip.
      if (wRun > 0) {
        const t = 0.5 + 0.5 * swing * pumpScale;
        const eased = t * t * (3 - 2 * t);
        // Looking down, the forward reach is shortened so the fist never crosses the centre of the view.
        const frontZ = lerp(-0.4, -0.3, lookDown);
        hand.set(s * lerp(0.26, 0.215, eased), lerp(-0.66, -0.315, eased) + armDrop, lerp(0.13, frontZ, eased));
        pole.set(s * 0.4, -1, 0.8);
        back.set(s, 0.3, 0);
        blend.add(wRun, hand, pole, back, 1, null);
      }

      // Airborne: arms come up and out a little, hands open.
      if (w.air > 0) {
        hand.set(s * (0.35 - 0.04 * rise), -0.37 + 0.07 * rise + armDrop, -0.3 - 0.05 * rise);
        pole.set(s * 0.8, -0.8, 0.5);
        back.set(s * 0.5, 1, 0);
        fingers.set(-s * 0.22, 0.12, -1).normalize();
        blend.add(w.air, hand, pole, back, 0.18, fingers);
      }

      // Slide: both arms trail back, low beside the body.
      if (w.slide > 0) {
        hand.set(s * 0.36, -0.43, 0.08);
        pole.set(s * 0.6, 0.1, 1);
        back.set(s * 0.3, 1, 0);
        blend.add(w.slide, hand, pole, back, 0.25, null);
      }

      // Wall run: the wall-side hand reaches out and rests on the wall; the other arm balances low.
      if (w.wall > 0) {
        if (s === this.wallSide) {
          const n = this.wallNormal;
          // Direction of travel along the wall.
          const alongX = -n.z * this.wallSide;
          const alongZ = n.x * this.wallSide;
          // Point on the wall plane beside the player (the collision box hugs the wall), a bit ahead.
          hand.set(
            this.feet.x - n.x * (TUNING.radius - 0.035) + alongX * 0.4 - eyeX,
            -0.32,
            this.feet.z - n.z * (TUNING.radius - 0.035) + alongZ * 0.4 - eyeZ,
          ).applyQuaternion(this.rigQuatInverse);
          fingers.set(alongX, 0.75, alongZ).normalize().applyQuaternion(this.rigQuatInverse);
          back.copy(n).applyQuaternion(this.rigQuatInverse);
          pole.set(s * 0.3, -1, 0.6);
          blend.add(w.wall, hand, pole, back, 0.05, fingers);
        } else {
          hand.set(s * 0.42, -0.6, -0.06);
          pole.set(s * 0.5, -0.4, 1);
          back.set(s * 0.6, 1, 0);
          blend.add(w.wall, hand, pole, back, 0.35, null);
        }
      }

      // Vault: the left hand reaches out, comes down on the obstacle and stays on that spot
      // while the body passes over - so it travels down and out of the view exactly like the
      // obstacle does - then pushes off and comes up in front for the landing, mirroring the
      // right arm, which is held out to the side for balance all along.
      if (w.vault > 0) {
        if (s < 0) {
          if (this.hasVaultPlant) {
            const dirX = this.vaultDir.x;
            const dirZ = this.vaultDir.y;
            const toPlantX = this.vaultPlant.x - eyeX;
            const toPlantZ = this.vaultPlant.z - eyeZ;
            // How far the spot is ahead of the eye along the vault; negative once it is behind.
            const ahead = toPlantX * dirX + toPlantZ * dirZ;
            const release = Math.max(smoothstep(0.1, 0.55, -ahead), smoothstep(0.8, 1, p));
            // The wrist rests a little above the surface (half the thickness of the palm).
            hand.set(toPlantX, this.vaultPlant.y + 0.03 - eyeY, toPlantZ).applyQuaternion(this.rigQuatInverse);
            // While the spot is still out of reach the arm stretches towards it, but not much
            // further than an arm goes: the shoulder is not dragged far away from the body.
            const reach = hand.sub(arm.shoulder).length();
            const maxReach = UPPER_ARM_LENGTH + FOREARM_LENGTH + 0.18;
            if (reach > maxReach) hand.multiplyScalar(maxReach / reach);
            hand.add(arm.shoulder);
            // Until the spot comes within reach the hand is held out low in front, ready to come down on it.
            hand.lerpVectors(this.v5.set(-0.17, -0.27, -0.46), hand, smoothstep(1.3, 0.7, ahead));
            hand.lerp(this.v5.set(-0.37, -0.34, -0.3), release);
            fingers.set(dirX, 0, dirZ).applyQuaternion(this.rigQuatInverse).lerp(this.v5.set(0.2, 0.15, -1), release).normalize();
            back.set(0, 1, 0).applyQuaternion(this.rigQuatInverse).lerp(this.v5.set(-0.5, 1, 0), release);
            pole.set(-0.6, 0.15, 1).lerp(this.v5.set(-0.8, -0.7, 0.5), release);
            blend.add(w.vault, hand, pole, back, lerp(0.05, 0.2, release), fingers);
          } else {
            // No obstacle position was given: a fixed plant-and-push motion in front of the view.
            const push = smoothstep(0.4, 0.95, p);
            hand.set(lerp(-0.17, -0.26, push), lerp(-0.24, -0.54, push), lerp(-0.48, 0, push));
            pole.set(-0.6, 0.15, 1);
            back.set(0, 1, 0);
            fingers.set(0.12, 0, -1).normalize();
            blend.add(w.vault, hand, pole, back, 0.05, fingers);
          }
        } else {
          hand.set(0.37, -0.33, -0.3);
          pole.set(0.8, -0.7, 0.5);
          back.set(0.5, 1, 0);
          fingers.set(-0.2, 0.15, -1).normalize();
          blend.add(w.vault, hand, pole, back, 0.2, fingers);
        }
      }

      // Mantle: both hands stay planted on the ledge (a fixed world height) while the view
      // rises past them, so they travel from the top of the view to below it. When the ledge
      // is already far below the eye (a ledge caught at waist height) the hands start at the
      // bottom edge of the view instead and press down out of it, so the move is always seen.
      if (w.mantle > 0) {
        const planted = this.ledgeY + 0.035 - eyeY;
        const pressDown = lerp(-0.26, -0.85, smoothstep(0.1, 0.6, p));
        hand.set(
          -sinYaw * 0.42 + cosYaw * s * 0.2,
          Math.max(planted, pressDown),
          -cosYaw * 0.42 - sinYaw * s * 0.2,
        ).applyQuaternion(this.rigQuatInverse);
        fingers.set(-sinYaw - cosYaw * s * 0.15, 0, -cosYaw + sinYaw * s * 0.15).normalize().applyQuaternion(this.rigQuatInverse);
        back.set(0, 1, 0).applyQuaternion(this.rigQuatInverse);
        pole.set(s * 0.9, -0.5, 0.5);
        blend.add(w.mantle, hand, pole, back, 0.1, fingers);
      }

      this.placeArm(arm);
    }
  }

  /** Solve shoulder -> elbow -> wrist for the blended pose and place the arm meshes. */
  private placeArm(arm: Arm): void {
    const blend = arm.blend;
    // A target beyond the arm's reach pulls the shoulder towards it (up to SHOULDER_GIVE).
    const shoulder = this.shoulder.copy(arm.shoulder);
    const toHand = this.basisX.subVectors(blend.hand, shoulder);
    const distance = toHand.length();
    const overreach = distance - (UPPER_ARM_LENGTH + FOREARM_LENGTH - 0.02);
    if (overreach > 0) shoulder.addScaledVector(toHand, Math.min(overreach, SHOULDER_GIVE) / distance);

    solveTwoBone(shoulder, blend.hand, blend.pole, UPPER_ARM_LENGTH, FOREARM_LENGTH, this.mid, this.end);
    const elbow = this.mid;
    const wrist = this.end;

    this.placeSegment(arm.upper, shoulder, elbow, UPPER_ARM_LENGTH);
    this.placeSegment(arm.fore, elbow, wrist, FOREARM_LENGTH);

    // Unit vector along the forearm, elbow -> wrist.
    const forearmDir = this.basisZ.subVectors(wrist, elbow).normalize();

    // Hand basis: local -Z = fingers, local +Y = back of the hand.
    const fingerDir = this.v4.copy(blend.fingers).addScaledVector(forearmDir, blend.followForearm);
    if (fingerDir.lengthSq() < 1e-6) fingerDir.copy(forearmDir);
    fingerDir.normalize();
    this.basisZ.copy(fingerDir).negate();
    this.basisY.copy(blend.back).addScaledVector(fingerDir, -blend.back.dot(fingerDir));
    if (this.basisY.lengthSq() < 1e-6) this.basisY.set(0, 1, 0).addScaledVector(fingerDir, -fingerDir.y);
    if (this.basisY.lengthSq() < 1e-6) this.basisY.set(1, 0, 0);
    this.basisY.normalize();
    this.basisX.crossVectors(this.basisY, this.basisZ);
    this.matrix.makeBasis(this.basisX, this.basisY, this.basisZ);
    arm.hand.quaternion.setFromRotationMatrix(this.matrix);
    arm.hand.position.copy(wrist);

    // Curl both finger joints towards the palm (rotation about the knuckle line).
    // At curl = 1 both joints fold 90 degrees, which lays the finger tips flat against the palm.
    arm.fingers.rotation.x = -blend.curl * (Math.PI / 2);
    arm.fingerTips.rotation.x = -blend.curl * (Math.PI / 2);
  }

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------

  /** Places a +Y aligned segment mesh so its -Y end is at `from` and its +Y end at `to`. */
  private placeSegment(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, baseLength: number): void {
    const dir = this.basisX.subVectors(to, from);
    const length = dir.length();
    if (length < 1e-6) return;
    dir.divideScalar(length);
    mesh.position.addVectors(from, to).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(UP, dir);
    mesh.scale.set(1, length / baseLength, 1);
  }

  private geometry<T extends THREE.BufferGeometry>(geometry: T): T {
    this.geometries.push(geometry);
    return geometry;
  }

  /** Creates a body mesh. Body meshes live right next to the camera, so they are never frustum culled. */
  private limb(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }
}
