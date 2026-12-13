/**
 * First-person viewmodel (the runner's own body): sleeves + gloves with red accents, white trousers and
 * white shoes with red soles.
 *
 * It renders into its OWN scene with its OWN camera, drawn right after the world with the depth buffer cleared,
 * so it can never clip into walls. The viewmodel scene is "view space": the eye is the origin and -Z is ahead;
 * the viewmodel camera only mirrors the aspect and the roll of the real camera (it has a fixed 62 degree fov so
 * the arms stay small however much the real fov widens at speed).
 *
 * Behaviour (all driven by PlayerState):
 *  - idle: only the finger tips peek into the bottom corners of the screen
 *  - sprint: arms swing with state.stridePhase, amplitude from state.speed
 *  - air: arms come up and out a little; landing dips the whole rig (damped spring)
 *  - slide: arms tuck in
 *  - wall run: the arm on the wall side reaches out, palm to the wall
 *  - vault / mantle: hands reach forward / up, plant, and push (keyframes in viewPoses.ts)
 *  - looking down (pitch below ~-35 degrees): legs and shoes slide + fade in and follow the stride phase
 *  - camera turning: inertial sway (spring) from the yaw / pitch deltas between updates
 *
 * Cost: 20 meshes, 8 shared geometries, 8 shared materials, no per-frame allocations.
 */
import * as THREE from 'three';
import { SUN_DIRECTION } from '../config';
import type { PlayerState } from '../types';
import {
  clamp,
  damp,
  finite,
  smoothstep,
  solveTwoBone,
  Spring,
  wrapPi,
} from './viewMath';
import { buildArm, buildLeg, DIM, ViewAssets } from './viewParts';
import type { ArmRig, LegRig } from './viewParts';
import { computeArmPose, makePose } from './viewPoses';
import type { ArmPose, PoseInputs } from './viewPoses';

/** What the viewmodel needs from the lead's FirstPersonCamera. */
export interface ViewDriver {
  readonly camera: THREE.PerspectiveCamera;
  /** Radians as THREE rotation.z (positive = the camera top tilts left). */
  readonly roll: number;
  /** Camera pitch kick (radians, added to the view pitch); the body lags against it. */
  readonly pitchKick: number;
  /** Head-bob phase in radians. */
  readonly bobPhase: number;
}

/** Tuning knobs (all metres / radians / seconds). */
export const BODY_TUNING = {
  /** Fixed vertical field of view of the viewmodel camera, degrees. */
  FOV: 62,
  /** Pitch (degrees, looking down is positive here) where the legs start to fade in and are fully there. */
  LEGS_FADE_START_DEG: 35,
  LEGS_FADE_END_DEG: 52,
  /** Above this look-down angle the legs stop following the real pitch (see legFrameAngle). */
  LEG_FRAME_LINEAR_DEG: 48,
  /** Asymptote of the leg frame angle (degrees): keeps the shoes in the lower part of the screen at -89. */
  LEG_FRAME_CAP_DEG: 68,
  LEG_FRAME_SOFTNESS_DEG: 24,
  /** The shoes / toes are pushed down until they are below this NDC y (-1 bottom .. 1 top). */
  LEG_MAX_NDC_Y: -0.35,
  /** Same for the knees. */
  KNEE_MAX_NDC_Y: -0.25,
  /** Shoulder positions in view space (x is mirrored for the left arm). */
  SHOULDER: { x: 0.21, y: -0.3, z: 0.1 },
  /** Sway: metres of rig offset per rad/s of camera turn rate, and the clamp. */
  SWAY_PER_RATE: 0.0035,
  SWAY_MAX: 0.045,
  /** Lighting (same exposure budget as the world: punctual lights carry no pi factor). */
  SUN_INTENSITY: 3.0,
  HEMI_INTENSITY: 1.5,
} as const;

const DEG = Math.PI / 180;
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Y = new THREE.Vector3(0, 1, 0);

/* Scratch objects (module level so the per-frame code never allocates). */
const _shoulder = new THREE.Vector3();
const _target = new THREE.Vector3();
const _pole = new THREE.Vector3();
const _elbow = new THREE.Vector3();
const _wrist = new THREE.Vector3();
const _dirA = new THREE.Vector3();
const _dirB = new THREE.Vector3();
const _hip = new THREE.Vector3();
const _knee = new THREE.Vector3();
const _ankle = new THREE.Vector3();
const _euler = new THREE.Euler();
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const _qFrame = new THREE.Quaternion();
const _sun = new THREE.Vector3();
const _viewQ = new THREE.Quaternion();
const _sunWorld = new THREE.Vector3(SUN_DIRECTION[0], SUN_DIRECTION[1], SUN_DIRECTION[2]).normalize();

export class PlayerBody {
  /** The viewmodel scene and camera (public for tests / debugging; the game only uses the methods below). */
  readonly scene = new THREE.Scene();
  readonly viewCamera: THREE.PerspectiveCamera;

  private readonly assets = new ViewAssets();
  private readonly rig = new THREE.Group();
  private readonly legsGroup = new THREE.Group();
  private readonly arms: readonly [ArmRig, ArmRig];
  private readonly legs: readonly [LegRig, LegRig];
  private readonly hemi: THREE.HemisphereLight;
  private readonly sun: THREE.DirectionalLight;

  // leg joints in the body frame between the two passes of poseLegs
  private readonly jHip = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly jKnee = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly jAnkle = [new THREE.Vector3(), new THREE.Vector3()];
  private readonly jFootPitch = [0, 0];

  private readonly armPose: ArmPose = makePose();
  private readonly poseIn: PoseInputs = {
    aspectScale: 1,
    stridePhase: 0,
    runAmt: 0,
    air: 0,
    vy: 0,
    slide: 0,
    wallL: 0,
    wallR: 0,
    vault: 0,
    vaultProgress: 0,
    mantle: 0,
    mantleProgress: 0,
    lookDown: 0,
  };

  // smoothed state
  private runAmt = 0;
  private legAmp = 0;
  private air = 0;
  private slide = 0;
  private wallL = 0;
  private wallR = 0;
  private vault = 0;
  private mantle = 0;
  private lookDown = 0;
  private legFade = 0;
  private vaultP = 0;
  private mantleP = 0;

  // inertial sway
  private readonly swayX = new Spring(140, 16);
  private readonly swayY = new Spring(140, 16);
  private readonly landY = new Spring(110, 11);
  private yawRate = 0;
  private pitchRate = 0;
  private lastYaw = 0;
  private lastPitch = 0;
  private lastTimeSinceLanding = Infinity;
  private lastPx = 0;
  private lastPy = 0;
  private lastPz = 0;
  private hasLast = false;
  private lastCamAspect = 0;

  private visible = true;
  private disposed = false;

  constructor() {
    this.viewCamera = new THREE.PerspectiveCamera(BODY_TUNING.FOV, 16 / 9, 0.02, 8);

    this.hemi = new THREE.HemisphereLight(0xbfdcff, 0xe9eef5, BODY_TUNING.HEMI_INTENSITY);
    this.sun = new THREE.DirectionalLight(0xfff4e0, BODY_TUNING.SUN_INTENSITY);
    this.scene.add(this.hemi, this.sun, this.rig);
    this.rig.add(this.legsGroup);

    this.arms = [buildArm(this.assets, -1, this.rig), buildArm(this.assets, 1, this.rig)];
    this.legs = [buildLeg(this.assets, -1, this.legsGroup), buildLeg(this.assets, 1, this.legsGroup)];
    this.legsGroup.visible = false;

    // Place everything once so the very first rendered frame is already sensible.
    this.updateLights(0, 0);
  }

  /** Aspect (width / height) of the viewmodel camera. update() also follows cam.camera.aspect when that changes. */
  setAspect(aspect: number): void {
    if (!(aspect > 0.05) || !Number.isFinite(aspect)) return;
    if (this.viewCamera.aspect === aspect) return;
    this.viewCamera.aspect = aspect;
    this.viewCamera.updateProjectionMatrix();
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
  }

  /** Advance the viewmodel by `dt` seconds (call once per rendered frame, after the camera has updated). */
  update(dt: number, state: PlayerState, cam: ViewDriver): void {
    if (this.disposed) return;
    const h = clamp(finite(dt, 1 / 60), 0.0001, 0.1);

    // Mirror the real camera's aspect when IT changes (an explicit setAspect() wins otherwise).
    const camAspect = cam.camera.aspect;
    if (camAspect !== this.lastCamAspect && camAspect > 0.05 && Number.isFinite(camAspect)) {
      this.lastCamAspect = camAspect;
      this.setAspect(camAspect);
    }

    const yaw = finite(state.yaw);
    const pitch = clamp(finite(state.pitch), -Math.PI / 2, Math.PI / 2);
    this.trackCameraMotion(h, state, yaw, pitch);
    if (!this.visible) return;

    const mode = state.mode;
    const speed = clamp(finite(state.speed), 0, 40);
    const grounded = state.grounded || mode === 'ground' || mode === 'wallrun';

    /* ---- smoothed mode weights (fast in, slightly slower out) ---- */
    const runTarget = mode === 'ground' || mode === 'wallrun' ? smoothstep(1.5, 9, speed) : 0;
    this.runAmt = damp(this.runAmt, runTarget, 9, h);
    this.legAmp = damp(this.legAmp, grounded && mode !== 'slide' ? smoothstep(0.8, 8, speed) : 0, 9, h);
    this.air = damp(this.air, mode === 'air' ? 1 : 0, mode === 'air' ? 10 : 7, h);
    this.slide = damp(this.slide, mode === 'slide' ? 1 : 0, mode === 'slide' ? 14 : 8, h);
    const wallSide = mode === 'wallrun' ? state.wallSide : 0;
    this.wallL = damp(this.wallL, wallSide < 0 ? 1 : 0, wallSide < 0 ? 12 : 8, h);
    this.wallR = damp(this.wallR, wallSide > 0 ? 1 : 0, wallSide > 0 ? 12 : 8, h);
    this.vault = damp(this.vault, mode === 'vault' ? 1 : 0, mode === 'vault' ? 20 : 9, h);
    this.mantle = damp(this.mantle, mode === 'mantle' ? 1 : 0, mode === 'mantle' ? 20 : 9, h);
    if (mode === 'vault') this.vaultP = clamp(finite(state.vaultProgress), 0, 1);
    if (mode === 'mantle') this.mantleP = clamp(finite(state.mantleProgress), 0, 1);

    const lookDeg = -pitch / DEG; // positive when looking down
    this.lookDown = damp(this.lookDown, smoothstep(15, 50, lookDeg), 10, h);
    // While sliding the thighs are right under the camera, so the legs stay out of the picture then.
    const fadeTarget =
      smoothstep(BODY_TUNING.LEGS_FADE_START_DEG, BODY_TUNING.LEGS_FADE_END_DEG, lookDeg) * (1 - this.slide);
    // Fade in smoothly (~0.15 s) but disappear a little faster when the player looks up again.
    this.legFade = damp(this.legFade, fadeTarget, fadeTarget > this.legFade ? 12 : 16, h);
    if (this.legFade < 0.004) this.legFade = 0;

    /* ---- landing dip ---- */
    const tsl = finite(state.timeSinceLanding, Infinity);
    if (tsl < this.lastTimeSinceLanding - 1e-6 && tsl < 0.25) {
      // A fresh touchdown: push the rig down proportionally to the impact speed.
      this.landY.kick(-clamp(finite(state.lastLandImpact), 0, 22) * 0.035);
    }
    this.lastTimeSinceLanding = tsl;

    /* ---- sway springs ---- */
    const swayTx = clamp(this.yawRate * BODY_TUNING.SWAY_PER_RATE, -BODY_TUNING.SWAY_MAX, BODY_TUNING.SWAY_MAX);
    const swayTy = clamp(-this.pitchRate * BODY_TUNING.SWAY_PER_RATE, -BODY_TUNING.SWAY_MAX, BODY_TUNING.SWAY_MAX);
    this.swayX.step(swayTx, h);
    this.swayY.step(swayTy, h);
    this.landY.step(0, h);

    const bobY = Math.sin(finite(cam.bobPhase) * 2) * 0.006 * this.runAmt;
    const kickY = clamp(-finite(cam.pitchKick) * 0.3, -0.05, 0.05);
    this.rig.position.set(
      clamp(this.swayX.x, -0.08, 0.08),
      clamp(this.swayY.x + this.landY.x, -0.12, 0.08) + bobY + kickY,
      0,
    );
    this.rig.rotation.z = clamp(-this.swayX.x * 0.8, -0.05, 0.05);

    /* ---- arms ---- */
    const aspectScale = clamp(this.viewCamera.aspect / (16 / 9), 0.7, 1.2);
    const p = this.poseIn;
    p.aspectScale = aspectScale;
    p.stridePhase = finite(state.stridePhase);
    p.runAmt = this.runAmt;
    p.air = this.air;
    p.vy = finite(state.velocity.y);
    p.slide = this.slide;
    p.wallL = this.wallL;
    p.wallR = this.wallR;
    p.vault = this.vault;
    p.vaultProgress = this.vaultP;
    p.mantle = this.mantle;
    p.mantleProgress = this.mantleP;
    p.lookDown = this.lookDown;
    for (let i = 0; i < 2; i++) this.poseArm(this.arms[i] as ArmRig, p, aspectScale);

    /* ---- legs ---- */
    const legsOn = this.legFade > 0;
    this.legsGroup.visible = legsOn;
    if (legsOn) this.poseLegs(state, lookDeg, p.stridePhase);

    this.updateLights(yaw, pitch);
    this.viewCamera.rotation.z = finite(cam.roll);
  }

  /** Draw the viewmodel on top of what was just rendered (depth cleared, other renderer state restored). */
  render(renderer: THREE.WebGLRenderer): void {
    if (this.disposed || !this.visible) return;
    const prevAutoClear = renderer.autoClear;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(this.scene, this.viewCamera);
    renderer.autoClear = prevAutoClear;
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.scene.clear();
    this.assets.dispose();
    this.hemi.dispose();
    this.sun.dispose();
  }

  /* ------------------------------------------------------------------------ */

  /** Camera angular velocity from the yaw / pitch deltas between updates (low-passed, spike safe). */
  private trackCameraMotion(h: number, state: PlayerState, yaw: number, pitch: number): void {
    const px = finite(state.position.x);
    const py = finite(state.position.y);
    const pz = finite(state.position.z);
    if (!this.hasLast) {
      this.hasLast = true;
      this.lastYaw = yaw;
      this.lastPitch = pitch;
      this.lastPx = px;
      this.lastPy = py;
      this.lastPz = pz;
      this.lastTimeSinceLanding = finite(state.timeSinceLanding, Infinity);
      return;
    }
    const dYaw = wrapPi(yaw - this.lastYaw);
    const dPitch = pitch - this.lastPitch;
    const jump = Math.abs(px - this.lastPx) + Math.abs(py - this.lastPy) + Math.abs(pz - this.lastPz);
    this.lastYaw = yaw;
    this.lastPitch = pitch;
    this.lastPx = px;
    this.lastPy = py;
    this.lastPz = pz;

    if (jump > 6 || Math.abs(dYaw) > 1.4 || Math.abs(dPitch) > 1.2) {
      // Respawn / teleport: no sway, and any dip in flight is forgotten.
      this.yawRate = 0;
      this.pitchRate = 0;
      this.swayX.reset();
      this.swayY.reset();
      this.landY.reset();
      return;
    }
    // Dividing by a tiny dt would turn rounding noise into huge rates, hence the 1/240 floor.
    const dtRate = Math.max(h, 1 / 240);
    const ry = clamp(dYaw / dtRate, -14, 14);
    const rp = clamp(dPitch / dtRate, -14, 14);
    const k = 1 - Math.exp(-28 * h);
    this.yawRate += (ry - this.yawRate) * k;
    this.pitchRate += (rp - this.pitchRate) * k;
  }

  /** IK for one arm (shoulder -> elbow -> wrist) and placement of its meshes. */
  private poseArm(arm: ArmRig, p: PoseInputs, aspectScale: number): void {
    const sx = arm.side;
    const pose = this.armPose;
    computeArmPose(pose, sx, p);

    const S = BODY_TUNING.SHOULDER;
    _shoulder.set(sx * S.x * aspectScale, S.y, S.z);
    _target.set(pose.x, pose.y, pose.z);
    _pole.set(pose.px, pose.py, pose.pz);
    solveTwoBone(_shoulder, _target, _pole, DIM.UPPER_ARM, DIM.FOREARM, _elbow, _wrist);

    _dirA.subVectors(_elbow, _shoulder).normalize();
    arm.upper.position.copy(_shoulder);
    arm.upper.quaternion.setFromUnitVectors(AXIS_Y, _dirA);

    _dirB.subVectors(_wrist, _elbow).normalize();
    arm.fore.position.copy(_elbow);
    arm.fore.quaternion.setFromUnitVectors(AXIS_Y, _dirB);

    // The red cuff sits on the last 4 cm of the forearm.
    arm.cuff.position.copy(_wrist).addScaledVector(_dirB, -0.038);
    arm.cuff.quaternion.copy(arm.fore.quaternion);

    // Hand: finger pitch / yaw (Euler YXZ) then roll about the finger axis. Identity would point the fingers
    // up, so the base pitch is -90 degrees (fingers forward, palm down).
    arm.hand.position.copy(_wrist);
    _euler.set(pose.hp - Math.PI / 2, pose.hy, 0, 'YXZ');
    arm.hand.quaternion.setFromEuler(_euler);
    _qb.setFromAxisAngle(AXIS_Y, pose.hr);
    arm.hand.quaternion.multiply(_qb);
  }

  /**
   * Legs: hips under the eye, feet follow the stride phase (grounded), tuck while airborne / vaulting,
   * stretch forward while sliding. Computed in the yaw-only body frame, then rotated into view space by the
   * (softly clamped) look-down angle - see legFrameAngle().
   */
  private poseLegs(state: PlayerState, lookDeg: number, stride: number): void {
    const eye = clamp(finite(state.eyeHeight, 1.62), 0.4, 2);
    const hipH = clamp(eye * 0.568, 0.2, 0.9);
    const hipY = hipH - eye;
    const hipZ = 0.1;
    const groundY = -eye + DIM.ANKLE;
    const amp = this.legAmp;
    const A = 0.05 + 0.27 * amp;
    const H = 0.03 + 0.22 * amp;
    const tuck = clamp(this.air * 0.8 + this.vault + this.mantle * 0.7, 0, 1);

    // Slide in from below while fading (so a leg never "pops" at the bottom edge).
    const e = this.legFade * this.legFade * (3 - 2 * this.legFade);
    this.legsGroup.position.set(0, -(1 - e) * 0.3, 0);
    for (const m of this.assets.legMaterials) m.opacity = e;

    // Pass 1: joints in the yaw-only body frame (+x right, +y up, -z forward).
    for (let i = 0; i < 2; i++) {
      const leg = this.legs[i] as LegRig;
      const side = leg.side;
      const phi = stride + (side < 0 ? 0 : Math.PI);
      const sinP = Math.sin(phi);
      const cosP = Math.cos(phi);

      // Foot target (body frame; +z is backward). Landing is at phi = PI (sin = 0, cos = -1: foot forward).
      let fx = side * 0.115;
      let fy = groundY + H * Math.max(0, sinP);
      let fz = hipZ + A * cosP;
      let footPitch = (-0.45 * Math.max(0, cosP) + 0.25 * Math.max(0, -cosP)) * (0.3 + 0.7 * amp);

      if (tuck > 0.001) {
        // Knees up and forward, one slightly more than the other.
        const lift = side < 0 ? 0.36 : 0.26;
        fy = fy + (groundY + lift - fy) * tuck;
        fz = fz + (hipZ + (side < 0 ? -0.26 : 0.06) - fz) * tuck;
        footPitch += (-0.35 - footPitch) * tuck;
      }
      if (this.slide > 0.001) {
        // Slide: lead leg stretched out ahead, trail leg bent.
        const w = this.slide;
        fy += (groundY + (side < 0 ? 0 : 0.1) - fy) * w;
        fz += (hipZ + (side < 0 ? -0.62 : -0.3) - fz) * w;
        fx += (side * 0.13 - fx) * w;
        footPitch += (0.3 - footPitch) * w;
      }

      _hip.set(side * 0.105, hipY, hipZ);
      _target.set(fx, fy, fz);
      _pole.set(side * 0.15, 0.1, -1); // knees point forward
      solveTwoBone(_hip, _target, _pole, DIM.THIGH, DIM.SHIN, _knee, _ankle);
      this.jHip[i]?.copy(_hip);
      this.jKnee[i]?.copy(_knee);
      this.jAnkle[i]?.copy(_ankle);
      this.jFootPitch[i] = footPitch;
    }

    // Frame angle: soft-capped look-down angle, then pushed further down (never up) if the shoes / toes
    // would still end up above BODY_TUNING.LEG_MAX_NDC_Y on screen (e.g. a stretched slide leg).
    let theta = legFrameAngle(lookDeg);
    const cT = Math.cos(theta);
    const sT = Math.sin(theta);
    const limitAngle = Math.atan(BODY_TUNING.LEG_MAX_NDC_Y * Math.tan(0.5 * BODY_TUNING.FOV * DEG));
    const kneeLimitAngle = Math.atan(BODY_TUNING.KNEE_MAX_NDC_Y * Math.tan(0.5 * BODY_TUNING.FOV * DEG));
    let over = 0;
    for (let i = 0; i < 2; i++) {
      const a = this.jAnkle[i] as THREE.Vector3;
      const kn = this.jKnee[i] as THREE.Vector3;
      for (let k = 0; k < 3; k++) {
        // ankle, toe tip (0.2 m ahead of the ankle), knee
        const src = k === 2 ? kn : a;
        const tz = src.z - (k === 1 ? 0.2 : 0);
        const vy = src.y * cT - tz * sT;
        const vz = src.y * sT + tz * cT;
        if (-vz > 0.05) over = Math.max(over, Math.atan2(vy, -vz) - (k === 2 ? kneeLimitAngle : limitAngle));
      }
    }
    theta -= over;
    _qFrame.setFromAxisAngle(AXIS_X, theta);

    // Pass 2: body frame -> view space and mesh placement.
    for (let i = 0; i < 2; i++) {
      const leg = this.legs[i] as LegRig;
      const side = leg.side;
      const footPitch = this.jFootPitch[i] as number;
      _hip.copy(this.jHip[i] as THREE.Vector3).applyQuaternion(_qFrame);
      _knee.copy(this.jKnee[i] as THREE.Vector3).applyQuaternion(_qFrame);
      _ankle.copy(this.jAnkle[i] as THREE.Vector3).applyQuaternion(_qFrame);

      _dirA.subVectors(_knee, _hip).normalize();
      leg.thigh.position.copy(_hip);
      leg.thigh.quaternion.setFromUnitVectors(AXIS_Y, _dirA);
      _dirB.subVectors(_ankle, _knee).normalize();
      leg.shin.position.copy(_knee);
      leg.shin.quaternion.setFromUnitVectors(AXIS_Y, _dirB);

      leg.foot.position.copy(_ankle);
      // Toe pitch about the frame's X axis, toes slightly out.
      _qa.setFromAxisAngle(AXIS_X, footPitch);
      _qb.setFromAxisAngle(AXIS_Y, -side * 0.1);
      leg.foot.quaternion.copy(_qFrame).multiply(_qa).multiply(_qb);
    }
  }

  /** Lights follow the real sun / sky direction expressed in view space (so shading matches the world). */
  private updateLights(yaw: number, pitch: number): void {
    _euler.set(pitch, yaw, 0, 'YXZ');
    _viewQ.setFromEuler(_euler).invert();
    _sun.copy(_sunWorld).applyQuaternion(_viewQ);
    this.sun.position.copy(_sun);
    _sun.set(0, 1, 0).applyQuaternion(_viewQ);
    this.hemi.position.copy(_sun);
  }

  /* ---- read-only debug accessors (tests) ---- */
  get legsVisible(): boolean {
    return this.legsGroup.visible;
  }
  get legOpacity(): number {
    return this.assets.thighMat.opacity;
  }
}

/**
 * Angle (radians, positive = looking down) by which the leg frame is tilted into view space.
 * Linear up to LEG_FRAME_LINEAR_DEG (physically right), then it eases toward LEG_FRAME_CAP_DEG. Physically, the
 * shoes would sit in the middle (or even the top) of the screen at -89 degrees; capping keeps them in the lower
 * part of the view, like the legs of the runner in the reference.
 */
export function legFrameAngle(lookDeg: number): number {
  const d = Math.max(0, lookDeg);
  const t0 = BODY_TUNING.LEG_FRAME_LINEAR_DEG;
  if (d <= t0) return d * DEG;
  const cap = BODY_TUNING.LEG_FRAME_CAP_DEG;
  return (t0 + (cap - t0) * (1 - Math.exp(-(d - t0) / BODY_TUNING.LEG_FRAME_SOFTNESS_DEG))) * DEG;
}
