/**
 * The courier's visible arms and legs. They live in their own scene, drawn over the finished
 * world with a fixed field of view, so they can never clip into walls.
 */
import * as THREE from 'three';
import { SUN_DIRECTION } from '../world/Environment';
import * as parts from './bodyParts';
import {
  CABLE_HAND,
  CABLE_REACH,
  cableRelease,
  createPose,
  poseArm,
  poseLeg,
  poseStowed,
  type LimbPose,
  type PoseContext,
} from './bodyPoses';
import { clamp01, damp, smoothstep, Spring, StrideClock } from './motion';
import { TUNING } from './tuning';
import type { MoveMode, PlayerEvent, PlayerState } from './types';

const BODY_FOV = 65;
/** Distance ahead of the eye at which the hands hold the cable trolley. */
const GRIP_DISTANCE = 0.6;
const ROLL_SECONDS = 0.6;
const UP = new THREE.Vector3(0, 1, 0);

/**
 * The body is drawn straight to the screen, after PostFX. This repeats that pass's filmic
 * curve and grade so sleeves and roofs share the same whites and shadows.
 */
const WORLD_TONE = /* glsl */ `
  {
    vec3 x = gl_FragColor.rgb;
    vec3 c = clamp( ( x * ( 2.51 * x + 0.03 ) ) / ( x * ( 2.43 * x + 0.59 ) + 0.14 ), 0.0, 1.0 );
    float luma = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
    c = mix( vec3( luma ), c, 1.07 );
    c += vec3( -0.006, 0.002, 0.022 ) * ( 1.0 - smoothstep( 0.0, 0.5, luma ) );
    gl_FragColor.rgb = clamp( c, 0.0, 1.0 );
  }`;

interface Limb {
  side: 1 | -1;
  isArm: boolean;
  upper: THREE.Mesh;
  lower: THREE.Mesh;
  tip: THREE.Mesh;
  lengths: [number, number];
  /** Current pose, in world axes relative to the eye. */
  pose: LimbPose;
  /** Pose being blended away from after a change of movement. */
  from: LimbPose;
}

const POSE_KEYS = ['root', 'end', 'pole', 'aim', 'face'] as const;

export class BodyModel {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(BODY_FOV, 1, 0.02, 20);
  private readonly material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.82,
    metalness: 0,
  });
  private readonly limbs: Limb[];
  private readonly hips: THREE.Mesh;
  private readonly trolley: THREE.Mesh;

  /** Soft light from the viewer's side: without it the fronts of the legs read as flat shadow. */
  private readonly fill = new THREE.DirectionalLight(0xfff6ec, 0.9);
  private readonly stride = new StrideClock();
  private readonly landing = new Spring(12);
  private eye: number = TUNING.eyeStand;
  private time = 0;
  private cableWeight = 0;
  private slideWeight = 0;
  private wallWeight = 0;
  private rollTime = Infinity;
  private blend = 1;
  private blendSeconds = 0.18;
  private poseKey = '';
  private snap = true;

  private readonly context: PoseContext = {
    mode: 'ground',
    progress: 0,
    wallSide: 0,
    speed: 0,
    climbSpeed: 0,
    gait: 0,
    eye: TUNING.eyeStand,
    time: 0,
    tumble: 0,
    crouchDip: 0,
    lookDown: 0,
    headTurn: 0,
    travel: new THREE.Vector3(0, 0, -1),
    grip: new THREE.Vector3(0, 0.3, -GRIP_DISTANCE),
  };

  private readonly target = createPose();
  private readonly stowed = createPose();
  private readonly frame = new THREE.Quaternion();
  private readonly inverse = new THREE.Quaternion();
  private readonly basis = new THREE.Matrix4();
  private readonly v1 = new THREE.Vector3();
  private readonly v2 = new THREE.Vector3();
  private readonly v3 = new THREE.Vector3();
  private readonly joint = new THREE.Vector3();
  private readonly tipAt = new THREE.Vector3();

  constructor() {
    // The same sun and sky fill as the world, so the blue-tinted shadows match.
    const sun = new THREE.DirectionalLight(0xfff0da, 3.1);
    sun.position.copy(SUN_DIRECTION);
    const sky = new THREE.HemisphereLight(0x8dbbff, 0x8a9cc0, 1.85);
    this.scene.add(sun, sky, this.fill);
    this.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <tonemapping_fragment>', WORLD_TONE);
    };

    const mesh = (geometry: THREE.BufferGeometry): THREE.Mesh => {
      const result = new THREE.Mesh(geometry, this.material);
      result.frustumCulled = false;
      this.scene.add(result);
      return result;
    };
    const limb = (side: 1 | -1, isArm: boolean): Limb => ({
      side,
      isArm,
      upper: mesh(isArm ? parts.upperArm() : parts.thigh(side)),
      lower: mesh(isArm ? parts.forearm(side) : parts.shin(side)),
      tip: mesh(isArm ? parts.hand(side) : parts.shoe(side)),
      lengths: isArm ? [parts.UPPER_ARM, parts.FOREARM] : [parts.THIGH, parts.SHIN],
      pose: createPose(),
      from: createPose(),
    });
    this.limbs = [limb(1, true), limb(-1, true), limb(1, false), limb(-1, false)];
    this.hips = mesh(parts.hips());
    this.trolley = mesh(parts.trolley());
    this.trolley.scale.setScalar(CABLE_REACH);
  }

  reset(): void {
    this.stride.reset();
    this.landing.reset();
    this.time = 0;
    this.rollTime = Infinity;
    this.blend = 1;
    this.poseKey = '';
    this.snap = true;
  }

  handle(event: PlayerEvent): void {
    if (event.type === 'footstep') this.stride.footfall();
    else if (event.type === 'land') this.landing.kick(Math.min(0.22, event.impact * 0.012));
    else if (event.type === 'roll') this.rollTime = 0;
  }

  update(dt: number, state: PlayerState, camera: THREE.PerspectiveCamera): void {
    if (this.camera.aspect !== camera.aspect) {
      this.camera.aspect = camera.aspect;
      this.camera.updateProjectionMatrix();
    }
    this.camera.quaternion.copy(camera.quaternion);
    this.fill.position.set(0, 0.5, 1).applyQuaternion(camera.quaternion);

    const c = this.context;
    const speed = Math.hypot(state.vel.x, state.vel.z);
    const eyeTarget = eyeHeight(state.mode, state.height);
    if (this.snap) this.eye = eyeTarget;
    this.eye = damp(this.eye, eyeTarget, eyeTarget < this.eye ? 17 : 11, dt);
    this.time += dt;
    this.rollTime += dt;
    this.landing.step(dt);
    const onCable = state.mode === 'zipline' ? 1 : 0;
    this.cableWeight = this.snap ? onCable : damp(this.cableWeight, onCable, 12, dt);
    const sliding = state.mode === 'slide' ? 1 : 0;
    this.slideWeight = this.snap ? sliding : damp(this.slideWeight, sliding, 12, dt);
    const onWall = state.mode === 'wallrun' ? 1 : 0;
    this.wallWeight = this.snap ? onWall : damp(this.wallWeight, onWall, 12, dt);
    if ((state.mode === 'ground' && speed > 1) || state.mode === 'wallrun') this.stride.advance(speed, dt);

    // Cable rides face down the cable; everything else faces where the player looks.
    const travelYaw = speed > 0.5 ? Math.atan2(-state.vel.x, -state.vel.z) : state.yaw;
    const frameYaw = state.mode === 'zipline' ? travelYaw : state.yaw;
    this.frame.setFromAxisAngle(UP, frameYaw);

    c.mode = state.mode;
    c.progress = state.moveProgress;
    c.wallSide = state.wallSide;
    c.speed = speed;
    c.climbSpeed = state.vel.y;
    c.gait = (this.stride.phase + 0.5) * Math.PI;
    c.eye = this.eye;
    c.time = this.time;
    c.crouchDip = Math.max(0, this.landing.value);
    const u = this.rollTime / ROLL_SECONDS;
    c.tumble = u < 1 ? Math.sin(Math.PI * Math.pow(u, 0.8)) ** 2 : 0;
    const forwardY = this.v1.set(0, 0, -1).applyQuaternion(camera.quaternion).y;
    c.lookDown = smoothstep(0.3, 0.8, -forwardY);
    c.headTurn = Math.atan2(Math.sin(state.yaw - frameYaw), Math.cos(state.yaw - frameYaw));
    c.travel.set(0, 0, -1).applyAxisAngle(UP, travelYaw - frameYaw);

    this.trolley.visible = state.mode === 'zipline';
    if (this.trolley.visible) this.placeTrolley(state, camera);

    const key = `${state.mode}:${state.mode === 'ground' && speed > 1.5}`;
    if (key !== this.poseKey) {
      const first = this.poseKey === '';
      this.poseKey = key;
      this.blend = first ? 1 : 0;
      // Hands have to arrive quickly when they are catching something.
      this.blendSeconds = state.mode === 'ground' || state.mode === 'air' || state.mode === 'slide' ? 0.18 : 0.1;
      for (const limb of this.limbs) copyPose(limb.from, limb.pose);
    }
    this.blend = clamp01(this.blend + dt / this.blendSeconds);
    const weight = smoothstep(0, 1, this.blend);

    for (const limb of this.limbs) {
      (limb.isArm ? poseArm : poseLeg)(this.target, limb.side, c);
      this.toWorld(this.target, camera.quaternion);
      for (const part of POSE_KEYS) limb.pose[part].lerpVectors(limb.from[part], this.target[part], weight);
      const release = limb.isArm ? cableRelease(limb.side, c) * weight : 0;
      if (release > 0) {
        poseStowed(this.stowed, limb.side);
        limb.pose.root.lerp(this.stowed.root.applyQuaternion(camera.quaternion), release);
        limb.pose.end.lerp(this.stowed.end.applyQuaternion(camera.quaternion), release);
      }
      this.solve(limb);
      // Limbs close to the eye are drawn slimmer: arms on a cable or wall, legs in a slide.
      const slim = 1 - (limb.isArm ? 0.36 * this.cableWeight + 0.14 * this.wallWeight : 0.14 * this.slideWeight);
      // The upper arm passes closest to the eye on a cable.
      const upperSlim = limb.isArm ? slim - 0.1 * this.cableWeight : slim;
      limb.upper.scale.set(upperSlim, 1, upperSlim);
      limb.lower.scale.set(slim, 1, slim);
      if (limb.isArm) limb.tip.scale.setScalar(1 - (1 - CABLE_HAND) * this.cableWeight);
    }

    const [, , right, left] = this.limbs;
    this.hips.position.addVectors(right.pose.root, left.pose.root).multiplyScalar(0.5);
    this.hips.quaternion.copy(this.frame);
    this.snap = false;
  }

  render(renderer: THREE.WebGLRenderer): void {
    const { autoClear, toneMapping } = renderer;
    renderer.autoClear = false;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.setRenderTarget(null);
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.toneMapping = toneMapping;
    renderer.autoClear = autoClear;
  }

  dispose(): void {
    for (const limb of this.limbs) {
      limb.upper.geometry.dispose();
      limb.lower.geometry.dispose();
      limb.tip.geometry.dispose();
    }
    this.hips.geometry.dispose();
    this.trolley.geometry.dispose();
    this.material.dispose();
  }

  /**
   * Finds the point of the real cable just ahead and puts the trolley and hands on it. The
   * point is adjusted for the difference in field of view so it lines up on screen.
   */
  private placeTrolley(state: PlayerState, camera: THREE.PerspectiveCamera): void {
    const along = this.v1.set(state.vel.x, state.vel.y, state.vel.z);
    if (along.lengthSq() < 1e-4) along.set(0, 0, -1).applyQuaternion(this.frame);
    along.normalize();

    // Offset from the eye to the cable, at right angles to it.
    const offset = this.v2.set(
      state.pos.x - camera.position.x,
      state.pos.y + TUNING.zipHang - camera.position.y,
      state.pos.z - camera.position.z,
    );
    offset.addScaledVector(along, -offset.dot(along));
    // Just after grabbing on, the body is still swinging in: keep the grip within arm's reach.
    offset.clampLength(0, 0.42);

    const point = this.trolley.position.copy(offset).addScaledVector(along, GRIP_DISTANCE);
    const match = tanHalf(this.camera.fov) / tanHalf(camera.fov);
    point.applyQuaternion(this.inverse.copy(camera.quaternion).invert());
    point.x *= match;
    point.y *= match;
    // Drawn nearer along the same sight line, so it stays on the cable and within arm's reach.
    point.applyQuaternion(camera.quaternion).multiplyScalar(CABLE_REACH);

    this.basis.lookAt(this.v3.set(0, 0, 0), along, UP);
    this.trolley.quaternion.setFromRotationMatrix(this.basis);
    this.context.grip.copy(point).applyQuaternion(this.inverse.copy(this.frame).invert());
  }

  /** Converts a pose from body or view coordinates to world axes. */
  private toWorld(pose: LimbPose, view: THREE.Quaternion): void {
    for (const part of POSE_KEYS) {
      const vector = pose[part];
      if (pose.view >= 1) vector.applyQuaternion(view);
      else if (pose.view <= 0) vector.applyQuaternion(this.frame);
      else {
        this.v1.copy(vector).applyQuaternion(view);
        vector.applyQuaternion(this.frame).lerp(this.v1, pose.view);
      }
    }
  }

  /** Two-bone inverse kinematics: places the three meshes of a limb. */
  private solve(limb: Limb): void {
    const { root, end, pole, aim, face } = limb.pose;
    const [a, b] = limb.lengths;
    const reach = this.v1.subVectors(end, root);
    const distance = THREE.MathUtils.clamp(reach.length(), Math.abs(a - b) + 0.02, a + b - 0.001);
    reach.normalize();
    const bend = this.v2.copy(pole).addScaledVector(reach, -pole.dot(reach)).normalize();
    const cos = THREE.MathUtils.clamp((a * a + distance * distance - b * b) / (2 * a * distance), -1, 1);
    this.joint.copy(root).addScaledVector(reach, a * cos).addScaledVector(bend, a * Math.sqrt(1 - cos * cos));
    this.tipAt.copy(root).addScaledVector(reach, distance);

    // Segments run along -Y with the outside of the joint toward the pole.
    limb.upper.position.copy(root);
    this.orient(limb.upper, this.v1.subVectors(root, this.joint), this.v2.copy(pole).negate());
    limb.lower.position.copy(this.joint);
    this.orient(limb.lower, this.v1.subVectors(this.joint, this.tipAt), this.v2.copy(pole).negate());

    limb.tip.position.copy(this.tipAt);
    if (limb.isArm) {
      this.orient(limb.tip, this.v1.copy(aim).negate(), this.v2.copy(face));
    } else {
      // Shoes: toe along -Z, sole facing -Y.
      const back = this.v2.copy(aim).negate().normalize();
      const up = this.v1.copy(face).negate();
      up.addScaledVector(back, -up.dot(back)).normalize();
      this.basis.makeBasis(this.v3.crossVectors(up, back), up, back);
      limb.tip.quaternion.setFromRotationMatrix(this.basis);
    }
  }

  /** Points a mesh's +Y along `up` and turns its +Z as close to `front` as that allows. */
  private orient(mesh: THREE.Mesh, up: THREE.Vector3, front: THREE.Vector3): void {
    up.normalize();
    front.addScaledVector(up, -front.dot(up));
    if (front.lengthSq() < 1e-6) front.set(up.y, -up.x, 0);
    front.normalize();
    this.basis.makeBasis(this.v3.crossVectors(up, front), up, front);
    mesh.quaternion.setFromRotationMatrix(this.basis);
  }
}

function eyeHeight(mode: MoveMode, height: number): number {
  if (mode === 'vault' || mode === 'mantle') return 1.05;
  return height < TUNING.standHeight ? TUNING.eyeCrouch : TUNING.eyeStand;
}

function tanHalf(fovDegrees: number): number {
  return Math.tan(THREE.MathUtils.degToRad(fovDegrees) / 2);
}

function copyPose(out: LimbPose, from: LimbPose): void {
  for (const part of POSE_KEYS) out[part].copy(from[part]);
}
