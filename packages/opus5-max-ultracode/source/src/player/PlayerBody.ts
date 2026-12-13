/**
 * ROOFTOP FLOW - first-person player body.
 *
 * Low-poly white forearms, gloved hands and (when the player looks down) legs
 * with white red-soled shoes, parented to the camera so everything is authored
 * directly in view space.
 *
 * VIEW SAFETY (the hard constraint: never cover the crosshair).
 * The camera's vertical FOV ranges from FOV_BASE (82 deg) to
 * FOV_BASE + FOV_SPRINT_BONUS (92 deg). For a vertex at view-space
 * (x, y, -f), f > 0, the screen height is ndcY = (y / f) / tan(fov/2), and
 * tan(46 deg) = 1.0355 is the widest case - a wider lens pulls geometry
 * *towards* the centre, so 92 deg is the worst case, and because three's `fov`
 * is the vertical one, ndcY does not depend on the aspect ratio at all.
 * Every pose below keeps y / f <= -0.47 for the topmost vertex, i.e.
 * ndcY <= -0.45: the body always lives in the bottom ~27% of the frame, with
 * the crosshair at ndcY = 0. ARM_PITCH_MAX and LEG_PITCH_MAX enforce the bound
 * on the two paths where contributions are additive (sprint swing plus landing
 * pulse; pitch compensation plus stride).
 *
 * Depth: all geometry sits between 0.25 m and ~1.15 m from the camera, well
 * clear of the near plane, so it cannot poke through a wall the player is
 * standing against.
 */

import * as THREE from 'three';
import type { PlayerEvent, PlayerSnapshot } from '../core/Types.ts';
import { clamp, damp, lerp, smoothstep } from '../core/MathUtils.ts';
import { EYE_HEIGHT_STAND, SPRINT_SPEED, WALK_SPEED } from '../core/Constants.ts';

/* ---- palette (SPEC section 1; the body owns its own materials because
 *      MaterialLibrary needs a renderer and belongs to another module) ---- */
const COLOR_WHITE = 0xeef1f3;
const COLOR_GLOVE = 0xe2e6e8;
const COLOR_DARK = 0x4a5258;
const COLOR_RED = 0xd81f24;

/** Drawn after the world so it is never z-fought by a wall behind it. */
const BODY_RENDER_ORDER = 12;

/* ---- arm rig ------------------------------------------------------- */
/** Forearm pivot (right arm; the left is mirrored in X). */
const ARM_X = 0.27;
const ARM_Y = -0.5;
const ARM_Z = -0.06;
/** Hard ceiling on forearm pitch - see VIEW SAFETY above. */
const ARM_PITCH_MAX = 0.35;
/** Resting pitch: forearms hang below the frame. */
const ARM_PITCH_IDLE = -0.95;
/** Peak-to-peak sprint swing, and its forward/back travel. */
const ARM_SWING = 1.2;
const ARM_SWING_PUSH = 0.05;
/** Extra pitch from a hard landing, and how fast the flinch decays. */
const LAND_PULSE_PITCH = 0.5;
const LAND_PULSE_RATE = 5.0;
/** Impact speed that produces a full-strength landing flinch. */
const LAND_PULSE_FULL_SPEED = 14.0;
/** Wall-run reach eases in/out over this long. */
const WALL_REACH_EASE = 0.16;

/* ---- leg rig ------------------------------------------------------- */
/** Hip height below the eye. Legs are foreshortened to stay inside the
 *  0.25-1.2 m depth band; shoes end ~1.15 m below the camera. */
const HIP_Y = -0.42;
const LEG_X = 0.115;
/** Legs appear only once the player is looking this far down (radians). */
const LEG_VISIBLE_PITCH = -0.55;
/** Peak stride rotation of a leg while sprinting. */
const LEG_SWING = 0.45;
/** Hard ceiling on a leg's view-space pitch - see VIEW SAFETY above. */
const LEG_PITCH_MAX = 1.2;
/** The stride fades out as the view tips down, so the clamp rarely bites. */
const LEG_STRIDE_FADE_START = 0.75;
const LEG_STRIDE_FADE_END = 1.2;

/** Largest frame delta allowed into any smoothing here. */
const MAX_UPDATE_DT = 0.1;

/** One forearm's offset from its rest pivot plus its orientation. */
interface ArmPose {
  px: number;
  py: number;
  pz: number;
  rx: number;
  ry: number;
  rz: number;
}

/** Push off an obstacle: both arms forward and down. */
const POSE_VAULT: ArmPose = { px: -0.04, py: -0.03, pz: -0.17, rx: -0.12, ry: 0.1, rz: -0.08 };
/** Grab the ledge: hands up and out into the lower corners. */
const POSE_MANTLE: ArmPose = { px: 0.02, py: 0.03, pz: -0.04, rx: 0.35, ry: -0.06, rz: 0.12 };
/** Reach sideways for the wall (authored for a wall on the right). */
const POSE_WALL: ArmPose = { px: 0.06, py: 0.05, pz: -0.06, rx: 0.3, ry: -0.55, rz: 0.25 };

/** Blend `dst` towards `src` by `t`. `mirror` flips the pose for the left arm. */
function mixPose(dst: ArmPose, src: ArmPose, t: number, mirror: number): void {
  if (t <= 0) return;
  dst.px = lerp(dst.px, src.px * mirror, t);
  dst.py = lerp(dst.py, src.py, t);
  dst.pz = lerp(dst.pz, src.pz, t);
  dst.rx = lerp(dst.rx, src.rx, t);
  dst.ry = lerp(dst.ry, src.ry * mirror, t);
  dst.rz = lerp(dst.rz, src.rz * mirror, t);
}

export class PlayerBody {
  readonly group: THREE.Group;

  private readonly camera: THREE.PerspectiveCamera;
  private readonly armL: THREE.Group;
  private readonly armR: THREE.Group;
  private readonly legsRoot: THREE.Group;
  private readonly legL: THREE.Group;
  private readonly legR: THREE.Group;
  private readonly poseL: ArmPose;
  private readonly poseR: ArmPose;
  private readonly geometries: THREE.BufferGeometry[];
  private readonly materials: THREE.Material[];

  /** 0..1 eased weight of the wall-run reach, and the latched wall side. */
  private wallReach: number;
  private wallSide: number;
  /** Decaying landing flinch, 0..1. */
  private landPulse: number;

  constructor(camera: THREE.PerspectiveCamera) {
    this.camera = camera;
    this.geometries = [];
    this.materials = [];
    this.wallReach = 0;
    this.wallSide = 0;
    this.landPulse = 0;
    this.poseL = { px: 0, py: 0, pz: 0, rx: ARM_PITCH_IDLE, ry: 0, rz: 0 };
    this.poseR = { px: 0, py: 0, pz: 0, rx: ARM_PITCH_IDLE, ry: 0, rz: 0 };

    this.group = new THREE.Group();
    this.group.name = 'playerBody';
    this.group.renderOrder = BODY_RENDER_ORDER;
    // Parented to the camera, as the contract requires: the integrator only has
    // to make sure the camera itself is in the scene graph.
    camera.add(this.group);

    const white = this.makeMaterial(COLOR_WHITE, 0.72);
    const glove = this.makeMaterial(COLOR_GLOVE, 0.62);
    const dark = this.makeMaterial(COLOR_DARK, 0.5);
    const red = this.makeMaterial(COLOR_RED, 0.45);

    this.armR = this.buildArm(white, glove, dark, 1);
    this.armL = this.buildArm(white, glove, dark, -1);

    this.legsRoot = new THREE.Group();
    this.legsRoot.position.set(0, HIP_Y, 0);
    this.legsRoot.visible = false;
    this.group.add(this.legsRoot);
    this.legR = this.buildLeg(white, dark, red, 1);
    this.legL = this.buildLeg(white, dark, red, -1);
  }

  setVisible(v: boolean): void {
    this.group.visible = v;
  }

  update(snap: PlayerSnapshot, dt: number): void {
    const step = clamp(dt, 0, MAX_UPDATE_DT);

    // Same gait phase as the head bob, advanced PI per footstep, so the arms
    // swing in step with the footfalls instead of free-running on a timer.
    const phase = snap.stridePhase;
    const swingAmount =
      snap.grounded && snap.state === 'ground' ? smoothstep(WALK_SPEED, SPRINT_SPEED, snap.speed) : 0;
    const swing = Math.sin(phase);

    this.landPulse = damp(this.landPulse, 0, LAND_PULSE_RATE, step);

    // Wall reach eases in and out; the side is latched while the wall is held
    // so the ease-out keeps reaching the way it came in.
    if (snap.state === 'wallrun' && snap.wallSide !== 0) {
      this.wallSide = snap.wallSide;
      this.wallReach = Math.min(1, this.wallReach + step / WALL_REACH_EASE);
    } else {
      this.wallReach = Math.max(0, this.wallReach - step / WALL_REACH_EASE);
    }

    const p = clamp(snap.actionProgress, 0, 1);
    // Front-loaded single lobe: the push-off happens early in the vault.
    const vaultW = snap.state === 'vault' ? Math.sin(Math.PI * Math.pow(p, 0.75)) : 0;
    // Reach up quickly, hold through the pull, release over the last fifth.
    const mantleW =
      snap.state === 'mantle' ? smoothstep(0, 0.3, p) * (1 - smoothstep(0.8, 1, p)) : 0;

    this.poseArm(this.poseR, 1, swing, swingAmount, vaultW, mantleW);
    this.poseArm(this.poseL, -1, -swing, swingAmount, vaultW, mantleW);
    this.applyArm(this.armR, this.poseR, 1);
    this.applyArm(this.armL, this.poseL, -1);

    /* ---- legs ---- */
    const legsVisible = snap.pitch < LEG_VISIBLE_PITCH;
    this.legsRoot.visible = legsVisible;
    if (legsVisible) {
      // Shrink with the eye height so a crouch pulls the legs up with the view.
      this.legsRoot.scale.setScalar(clamp(snap.eyeHeight / EYE_HEIGHT_STAND, 0.35, 1));
      // Each leg carries the camera-pitch compensation itself (which is what
      // makes it hang vertically in world space) plus its own stride, so the
      // *total* can be clamped: looking almost straight down would otherwise
      // swing a forward foot up past the eye line and into the middle of the
      // frame. Legs counter-swing against the arm on the same side.
      const down = -snap.pitch;
      const fade = 1 - smoothstep(LEG_STRIDE_FADE_START, LEG_STRIDE_FADE_END, down);
      const stride = swing * LEG_SWING * swingAmount * fade;
      this.legR.rotation.x = Math.min(down - stride, LEG_PITCH_MAX);
      this.legL.rotation.x = Math.min(down + stride, LEG_PITCH_MAX);
    }

    /* ---- keep working even if the integrator re-parents the group ---- */
    if (this.group.parent !== this.camera) {
      this.camera.updateWorldMatrix(true, false);
      this.group.position.setFromMatrixPosition(this.camera.matrixWorld);
      this.group.quaternion.setFromRotationMatrix(this.camera.matrixWorld);
    }
  }

  onEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'land':
        // Hands come up briefly to absorb the impact.
        this.landPulse = Math.max(
          this.landPulse,
          clamp(Math.abs(event.impactSpeed) / LAND_PULSE_FULL_SPEED, 0, 1),
        );
        break;
      case 'wallrunStart':
        this.wallSide = event.side;
        break;
      case 'vault':
      case 'mantle':
        // The scripted poses own the arms from here; drop any leftover flinch
        // so it cannot add on top of them.
        this.landPulse = 0;
        break;
      case 'respawn':
        this.landPulse = 0;
        this.wallReach = 0;
        this.wallSide = 0;
        this.legsRoot.visible = false;
        break;
      default:
        break;
    }
  }

  dispose(): void {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.group.clear();
    for (let i = 0; i < this.geometries.length; i++) this.geometries[i].dispose();
    for (let i = 0; i < this.materials.length; i++) this.materials[i].dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
  }

  /* ------------------------------------------------------------------ */
  /* Posing                                                              */
  /* ------------------------------------------------------------------ */

  /** Build one arm's pose: rest + sprint swing, then blend in the actions. */
  private poseArm(
    pose: ArmPose,
    mirror: number,
    swing: number,
    swingAmount: number,
    vaultW: number,
    mantleW: number,
  ): void {
    // Rest pose is fully out of frame; the swing lifts the hand into the lower
    // corner on the forward half of the stride and drops it out again.
    pose.px = 0;
    pose.py = 0;
    pose.pz = -swingAmount * (0.5 + 0.5 * swing) * ARM_SWING_PUSH;
    pose.rx = ARM_PITCH_IDLE + swingAmount * ARM_SWING * (0.5 + 0.5 * swing) + this.landPulse * LAND_PULSE_PITCH;
    pose.ry = 0;
    pose.rz = 0;
    // Only the arm on the wall side reaches for the wall.
    const wallW = mirror === this.wallSide ? this.wallReach : 0;
    mixPose(pose, POSE_WALL, wallW, mirror);
    mixPose(pose, POSE_VAULT, vaultW, mirror);
    mixPose(pose, POSE_MANTLE, mantleW, mirror);
  }

  private applyArm(arm: THREE.Group, pose: ArmPose, mirror: number): void {
    arm.position.set(ARM_X * mirror + pose.px, ARM_Y + pose.py, ARM_Z + pose.pz);
    arm.rotation.set(Math.min(pose.rx, ARM_PITCH_MAX), pose.ry, pose.rz);
  }

  /* ------------------------------------------------------------------ */
  /* Construction                                                        */
  /* ------------------------------------------------------------------ */

  private makeMaterial(color: number, roughness: number): THREE.MeshStandardMaterial {
    const mat = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0 });
    this.materials.push(mat);
    return mat;
  }

  private track<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.push(geo);
    return geo;
  }

  private addMesh(
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
  ): void {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    // Never contribute to or receive shadows: a hand at 0.4 m would otherwise
    // smear a huge blob across the roof in front of the player.
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    // Always inside the frustum by construction, and the local transform never
    // changes once built.
    mesh.frustumCulled = false;
    mesh.renderOrder = BODY_RENDER_ORDER;
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    parent.add(mesh);
  }

  /**
   * One forearm: capsule forearm, dark wrist strap, blocky hand and fingers.
   * Authored pointing along -Z from the pivot so the pose is a single pitch.
   */
  private buildArm(
    white: THREE.Material,
    glove: THREE.Material,
    dark: THREE.Material,
    mirror: number,
  ): THREE.Group {
    const arm = new THREE.Group();
    arm.position.set(ARM_X * mirror, ARM_Y, ARM_Z);
    arm.rotation.set(ARM_PITCH_IDLE, 0, 0);
    this.group.add(arm);

    // Capsule's axis is +Y, so bake a -90 deg X rotation to aim it down -Z.
    const forearm = this.track(new THREE.CapsuleGeometry(0.046, 0.25, 2, 6));
    forearm.rotateX(-Math.PI / 2);
    this.addMesh(arm, forearm, white, 0, 0, -0.2);

    this.addMesh(arm, this.track(new THREE.BoxGeometry(0.105, 0.105, 0.05)), dark, 0, 0, -0.055);
    this.addMesh(arm, this.track(new THREE.BoxGeometry(0.085, 0.07, 0.12)), glove, 0, 0, -0.4);
    // Two finger blocks read as a fist without a knuckle's worth of polygons.
    this.addMesh(arm, this.track(new THREE.BoxGeometry(0.08, 0.05, 0.05)), glove, 0, 0.008, -0.47);
    this.addMesh(
      arm,
      this.track(new THREE.BoxGeometry(0.03, 0.045, 0.07)),
      glove,
      -0.05 * mirror,
      -0.01,
      -0.37,
    );
    return arm;
  }

  /** One leg: foreshortened shin plus a white shoe on a red and grey sole. */
  private buildLeg(
    white: THREE.Material,
    dark: THREE.Material,
    red: THREE.Material,
    mirror: number,
  ): THREE.Group {
    const leg = new THREE.Group();
    leg.position.set(LEG_X * mirror, 0, 0);
    this.legsRoot.add(leg);

    this.addMesh(leg, this.track(new THREE.BoxGeometry(0.125, 0.5, 0.125)), white, 0, -0.33, -0.04);
    this.addMesh(leg, this.track(new THREE.BoxGeometry(0.115, 0.075, 0.24)), white, 0, -0.645, -0.13);
    this.addMesh(leg, this.track(new THREE.BoxGeometry(0.12, 0.022, 0.245)), red, 0, -0.693, -0.13);
    this.addMesh(leg, this.track(new THREE.BoxGeometry(0.122, 0.022, 0.25)), dark, 0, -0.714, -0.13);
    return leg;
  }
}
