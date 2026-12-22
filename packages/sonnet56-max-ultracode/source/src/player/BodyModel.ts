/**
 * Procedural first-person arms and legs, drawn in an overlay pass with the same camera as the world.
 *
 * Each movement state has its own pose (see body/poses.ts). This class keeps a weight per state that
 * eases toward the current one and blends the poses, so changing state never pops. It also remembers
 * what a pose needs after its state has ended (which side the wall was, how far a vault got).
 */
import * as THREE from 'three';
import { clamp, damp, easeOutQuad, lerp, smoothstep, type Vec3 } from '../core/math.ts';
import type { PlayerEvent } from '../game/events.ts';
import { LEG_BASE, POSE_SIZE, wrapAngle, writePose, writeReleaseArms, type PoseContext, type PoseKind } from './body/poses.ts';
import { BodyRig } from './body/rig.ts';
import type { CameraPose } from './FirstPersonCamera.ts';
import type { MoveState } from './PlayerController.ts';
import { TUNING } from './tuning.ts';

export interface BodyView {
  /** Camera pose used for this frame (world space). */
  pose: CameraPose;
  /** Interpolated feet position (world space). */
  feet: Vec3;
  state: MoveState;
  /** Horizontal speed in m/s (top speed is about 10.5). */
  speed: number;
  verticalSpeed: number;
  /** 0..1 through the current stride. */
  stridePhase: number;
  foot: -1 | 1;
  /** -1 wall on the left, 1 on the right. */
  wallSide: -1 | 0 | 1;
  /** 0..1 through a vault or mantle. */
  actionProgress: number;
  dt: number;
  time: number;
  reduceMotion: boolean;
}

const KINDS: readonly PoseKind[] = ['ground', 'air', 'slide', 'crouch', 'wallrun', 'vault', 'mantle', 'zipline'];

/** How quickly each pose takes over (1 / seconds). Actions with a short window arrive fast. */
const BLEND_RATE: Record<PoseKind, number> = {
  ground: 13,
  air: 10,
  slide: 15,
  crouch: 12,
  wallrun: 14,
  vault: 24,
  mantle: 22,
  zipline: 16,
};

const HALF_PI = Math.PI / 2;

/** After leaving a cable: seconds for the arms to drop out of sight, when they start back, and when they arrive. */
const DROP_IN = 0.14;
const DROP_HOLD = 0.18;
const DROP_END = 0.42;

/** A lightly underdamped spring used for jump and landing reactions. */
class Spring {
  value = 0;
  velocity = 0;

  step(dt: number): void {
    const steps = Math.max(1, Math.ceil(dt * 120));
    const h = dt / steps;
    for (let i = 0; i < steps; i++) {
      this.velocity += (-150 * this.value - 17 * this.velocity) * h;
      this.value += this.velocity * h;
    }
  }

  reset(): void {
    this.value = this.velocity = 0;
  }
}

export class BodyModel {
  /** Add this to the overlay scene. Positions inside are in world space. */
  readonly root = new THREE.Group();

  private readonly rig = new BodyRig();
  private readonly weights = new Float32Array(KINDS.length);
  private readonly blended = new Float32Array(POSE_SIZE);
  private readonly scratch = new Float32Array(POSE_SIZE);
  private readonly swung = new Float32Array(POSE_SIZE);
  private readonly hanging = new Float32Array(POSE_SIZE);
  private readonly lastFeet = new THREE.Vector3();
  private readonly mantleStart = new THREE.Vector3();
  private readonly liftSpring = new Spring();
  private readonly dipSpring = new Spring();
  private lastState: MoveState | null = null;
  private needsSnap = true;
  /** Smoothed horizontal direction of travel. */
  private moveX = 0;
  private moveZ = -1;
  private legOffset = 0;
  private mantleTop = 0;
  /** Seconds since the hands left a cable. */
  private sinceZip = Infinity;

  private readonly context: PoseContext = {
    yaw: 0,
    pitch: 0,
    eyeX: 0,
    eyeY: 1.62,
    eyeZ: 0,
    speed: 0,
    verticalSpeed: 0,
    cycle: 0,
    time: 0,
    motion: 1,
    lift: 0,
    dip: 0,
    legYaw: 0,
    backward: false,
    airTime: 0,
    airLead: 1,
    wallSide: 1,
    wallYaw: 0,
    vaultU: 0,
    mantleU: 0,
    ledgeHeight: 0,
    ledgeAhead: 0.5,
    mantleYaw: 0,
    zipYaw: 0,
    zipSlope: -0.19,
  };

  constructor() {
    this.root.name = 'first-person-body';
    this.root.add(this.rig.group);
    // Nothing to draw until the first update has placed the bones.
    this.rig.group.visible = false;
  }

  handleEvent(event: PlayerEvent): void {
    switch (event.type) {
      case 'jump':
        this.liftSpring.velocity += event.kind === 'ground' || event.kind === 'coyote' || event.kind === 'slide' ? 1.5 : 2.2;
        break;
      case 'land': {
        const strength = clamp(event.impact / 16, 0.15, 1.3);
        this.dipSpring.velocity += strength * (event.kind === 'hard' ? 2.6 : event.kind === 'roll' ? 2.2 : 1.5);
        break;
      }
      case 'bonk':
        this.liftSpring.velocity += 2.4;
        break;
      case 'wallRunStart':
        this.context.wallSide = event.side;
        break;
      case 'respawn':
        this.needsSnap = true;
        break;
    }
  }

  update(view: BodyView): void {
    const dt = clamp(view.dt, 0, 0.1);
    const { feet, pose } = view;
    const context = this.context;

    const dx = feet.x - this.lastFeet.x;
    const dy = feet.y - this.lastFeet.y;
    const dz = feet.z - this.lastFeet.z;
    // A jump this large in one frame is a teleport: start over without blending or measuring velocity.
    const snap = this.needsSnap || Math.hypot(dx, dy, dz) > 4;
    if (snap) this.reset(view);
    const entered = view.state !== this.lastState;

    context.yaw = pose.yaw;
    context.pitch = pose.pitch;
    context.eyeX = pose.x - feet.x;
    context.eyeY = pose.y - feet.y;
    context.eyeZ = pose.z - feet.z;
    context.speed = view.speed;
    context.verticalSpeed = view.verticalSpeed;
    context.time = view.time;
    context.motion = view.reduceMotion ? 0.35 : 1;

    if (!snap && dt > 1e-4) this.trackDirection(dx / dt, dz / dt, dt);
    this.trackStride(view);
    this.trackAir(view, entered, dt);
    this.trackActions(view, entered, snap);
    this.trackHips(view, dt, snap);

    this.liftSpring.step(dt);
    this.dipSpring.step(dt);
    context.lift = this.liftSpring.value * (view.reduceMotion ? 0.35 : 1);
    context.dip = this.dipSpring.value * (view.reduceMotion ? 0.4 : 1);

    this.blend(view.state, dt, snap);
    this.trackRelease(view.state, dt);
    this.rig.apply(this.blended, feet);
    this.rig.group.visible = true;

    this.lastState = view.state;
    this.lastFeet.set(feet.x, feet.y, feet.z);
  }

  dispose(): void {
    this.rig.dispose();
    this.root.clear();
    this.root.removeFromParent();
  }

  private reset(view: BodyView): void {
    this.needsSnap = false;
    this.liftSpring.reset();
    this.dipSpring.reset();
    this.lastState = null;
    this.lastFeet.set(view.feet.x, view.feet.y, view.feet.z);
    this.moveX = -Math.sin(view.pose.yaw);
    this.moveZ = -Math.cos(view.pose.yaw);
    this.legOffset = 0;
    this.sinceZip = Infinity;
    const context = this.context;
    context.airTime = view.state === 'air' ? 1 : 0;
    context.cycle = 0;
  }

  private trackDirection(vx: number, vz: number, dt: number): void {
    const speed = Math.hypot(vx, vz);
    if (speed < 0.8) return;
    const k = 1 - Math.exp(-18 * dt);
    this.moveX += (vx / speed - this.moveX) * k;
    this.moveZ += (vz / speed - this.moveZ) * k;
  }

  private trackStride(view: BodyView): void {
    const running = view.state === 'ground' || view.state === 'wallrun' || view.state === 'crouch';
    // Keep the last cycle while airborne, so the fading run pose does not snap its legs together.
    if (running && view.speed > 0.8) this.context.cycle = ((view.foot === 1 ? 0 : 1) + view.stridePhase) / 2;
  }

  private trackAir(view: BodyView, entered: boolean, dt: number): void {
    const context = this.context;
    if (view.state !== 'air') return;
    if (entered) {
      context.airTime = 0;
      context.airLead = Math.cos(context.cycle * Math.PI * 2) >= 0 ? 1 : -1;
    }
    context.airTime += dt;
  }

  private trackActions(view: BodyView, entered: boolean, snap: boolean): void {
    const context = this.context;
    const moveYaw = Math.atan2(-this.moveX, -this.moveZ);

    if (view.state === 'wallrun') {
      if (view.wallSide !== 0) context.wallSide = view.wallSide;
      // Runnable walls are axis aligned, so the run heading is a multiple of a quarter turn.
      context.wallYaw = Math.round(moveYaw / HALF_PI) * HALF_PI;
    }

    if (view.state === 'vault') context.vaultU = view.actionProgress;
    else if (this.lastState === 'vault') context.vaultU = 1;

    if (view.state === 'mantle') {
      const u = view.actionProgress;
      if (entered) {
        // Feet and heading from just before the climb began.
        this.mantleStart.copy(snap ? view.feet : this.lastFeet);
        this.mantleTop = this.mantleStart.y + 1.4;
        const square = Math.round(view.pose.yaw / HALF_PI) * HALF_PI;
        context.mantleYaw =
          this.lastState === 'wallrun' ? context.wallYaw : Math.abs(wrapAngle(view.pose.yaw - square)) < 0.6 ? square : view.pose.yaw;
      }
      // The pull-up eases out to the ledge height, which tells us where the edge is.
      if (u > 0.08 && u < 0.56) {
        const apex = this.mantleStart.y + (view.feet.y - this.mantleStart.y) / easeOutQuad(u / 0.6);
        // The highest climb is a full reach plus a low lip on the edge.
        this.mantleTop = clamp(apex - 0.05, this.mantleStart.y + 0.4, this.mantleStart.y + TUNING.mantleMaxHeight + TUNING.stepHeight);
      }
      context.mantleU = u;
    } else if (this.lastState === 'mantle') {
      context.mantleU = 1;
    }
    if (view.state === 'mantle' || context.mantleU > 0) {
      context.ledgeHeight = this.mantleTop - view.feet.y;
      const travelled =
        (view.feet.x - this.mantleStart.x) * -Math.sin(context.mantleYaw) +
        (view.feet.z - this.mantleStart.z) * -Math.cos(context.mantleYaw);
      context.ledgeAhead = 0.62 - travelled;
    }

    if (view.state === 'zipline') {
      const slope = clamp(view.verticalSpeed / Math.max(view.speed, 1), -0.6, 0.3);
      if (entered) {
        context.zipYaw = view.pose.yaw;
        context.zipSlope = slope;
      } else {
        // The first moments include the correction that eases the body onto the cable.
        context.zipYaw = wrapAngle(context.zipYaw + wrapAngle(moveYaw - context.zipYaw) * (1 - Math.exp(-9 * view.dt)));
        context.zipSlope = damp(context.zipSlope, slope, 9, view.dt);
      }
    }
  }

  /** Turn the hips toward the direction of travel (fully when sliding, a little when strafing). */
  private trackHips(view: BodyView, dt: number, snap: boolean): void {
    const context = this.context;
    let offset = 0;
    context.backward = false;
    if (view.speed > 1 && (view.state === 'ground' || view.state === 'crouch' || view.state === 'slide' || view.state === 'air')) {
      offset = wrapAngle(Math.atan2(-this.moveX, -this.moveZ) - view.pose.yaw);
      if (view.state !== 'slide' && Math.abs(offset) > 1.95) {
        context.backward = true;
        offset = wrapAngle(offset - Math.PI);
      }
      const limit = view.state === 'slide' ? 1.5 : 0.6;
      offset = clamp(offset, -limit, limit);
    }
    this.legOffset = snap ? offset : damp(this.legOffset, offset, 10, dt);
    context.legYaw = view.pose.yaw + this.legOffset;
  }

  /**
   * Just off a cable the arms follow their own path: from the grip out to the sides and down, out of
   * sight, and only then into the next pose. Cross-fading would drag them across the middle of the view.
   */
  private trackRelease(state: MoveState, dt: number): void {
    if (state === 'zipline') this.sinceZip = Infinity;
    else if (this.lastState === 'zipline') this.sinceZip = 0;
    this.sinceZip += dt;
    if (this.sinceZip >= DROP_END) return;
    const drop = smoothstep(clamp(this.sinceZip / DROP_IN, 0, 1));
    const rise = smoothstep(clamp((this.sinceZip - DROP_HOLD) / (DROP_END - DROP_HOLD), 0, 1));
    writePose('zipline', this.scratch, this.context);
    writeReleaseArms(this.swung, this.context, false);
    writeReleaseArms(this.hanging, this.context, true);
    // Arm slots come first in a pose. The path is a curve from the grip to the hips, pulled out wide.
    for (let k = 0; k < LEG_BASE; k++) {
      const path = lerp(lerp(this.scratch[k], this.swung[k], drop), lerp(this.swung[k], this.hanging[k], drop), drop);
      this.blended[k] = lerp(path, this.blended[k], rise);
    }
  }

  private blend(state: MoveState, dt: number, snap: boolean): void {
    let total = 0;
    this.blended.fill(0);
    for (let i = 0; i < KINDS.length; i++) {
      const kind = KINDS[i];
      const goal = kind === state ? 1 : 0;
      // A pose leaves at the pace the incoming one arrives.
      this.weights[i] = snap ? goal : damp(this.weights[i], goal, BLEND_RATE[state], dt);
      const weight = this.weights[i];
      if (weight < 0.002) continue;
      writePose(kind, this.scratch, this.context);
      for (let k = 0; k < POSE_SIZE; k++) this.blended[k] += this.scratch[k] * weight;
      total += weight;
    }
    const scale = total > 0 ? 1 / total : 0;
    for (let k = 0; k < POSE_SIZE; k++) this.blended[k] *= scale;
  }
}
