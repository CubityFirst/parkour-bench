/**
 * One pose function per movement state. A pose is a flat array of targets (world axes, relative to the
 * feet): where the shoulders, wrists, chest and ankles are and how hands and shoes are turned. Flat
 * arrays make cross-fading between states a plain weighted sum, so nothing ever pops.
 *
 * Targets are written in a yaw-aligned frame as (right, up, forward), either relative to the eye (arms,
 * torso) or relative to the feet (legs, anything resting on the ground).
 */
import { clamp, lerp, smoothstep } from '../../core/math.ts';
import { DIMS } from './parts.ts';

/** Per arm (0 = left, 1 = right). */
export const ARM_SLOT = { shoulder: 0, wrist: 3, fingers: 6, back: 9, pole: 12, curl: 15, thumb: 16, spread: 17, elbow: 18, elbowWeight: 21 } as const;
export const ARM_SIZE = 22;
/** Per leg. */
export const LEG_SLOT = { hip: 0, ankle: 3, toe: 6, up: 9, knee: 12 } as const;
export const LEG_SIZE = 15;
export const LEG_BASE = ARM_SIZE * 2;
export const TORSO_SLOT = { chest: LEG_BASE + LEG_SIZE * 2, up: LEG_BASE + LEG_SIZE * 2 + 3, forward: LEG_BASE + LEG_SIZE * 2 + 6 } as const;
export const POSE_SIZE = TORSO_SLOT.forward + 3;

/** Everything a pose may react to, refreshed once per frame. */
export interface PoseContext {
  yaw: number;
  pitch: number;
  /** Camera relative to the feet, world axes. */
  eyeX: number;
  eyeY: number;
  eyeZ: number;
  speed: number;
  verticalSpeed: number;
  /** 0..1 over two strides: the right foot lands at 0, the left at 0.5. */
  cycle: number;
  time: number;
  /** 1 normally, smaller when the player asked for less motion. */
  motion: number;
  /** Jump / bump spring (metres, up positive) and landing spring (metres of crouch). */
  lift: number;
  dip: number;
  /** Heading of the hips; turns toward the direction of travel. */
  legYaw: number;
  backward: boolean;
  airTime: number;
  /** Which leg leads while airborne. */
  airLead: -1 | 1;
  wallSide: -1 | 1;
  /** Heading of the wall run. */
  wallYaw: number;
  vaultU: number;
  mantleU: number;
  /** Ledge top above the current feet, and how far ahead of them the hands grip it. */
  ledgeHeight: number;
  ledgeAhead: number;
  mantleYaw: number;
  zipYaw: number;
  /** Rise per metre of horizontal travel along the cable (negative going down). */
  zipSlope: number;
}

const TAU = Math.PI * 2;
/** The same angle in -PI..PI. */
export const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));
const mix =(a: number, b: number, t: number): number => a + (b - a) * t;
const ramp = (value: number, from: number, to: number): number => smoothstep(clamp((value - from) / (to - from), 0, 1));

class PoseWriter {
  data: Float32Array = new Float32Array(POSE_SIZE);
  private c!: PoseContext;
  private rx = 1;
  private rz = 0;
  private fx = 0;
  private fz = -1;
  private sin = 0;
  private cos = 1;

  begin(data: Float32Array, c: PoseContext): void {
    data.fill(0);
    this.data = data;
    this.c = c;
    this.heading(c.yaw);
    this.tilt(0);
  }

  /** Choose the frame the following targets are written in. */
  heading(yaw: number): void {
    this.fx = -Math.sin(yaw);
    this.fz = -Math.cos(yaw);
    this.rx = -this.fz;
    this.rz = this.fx;
  }

  /** Swing eye-relative targets and directions around the eye, so they follow part of the view pitch. */
  tilt(angle: number): void {
    this.sin = Math.sin(angle);
    this.cos = Math.cos(angle);
  }

  private put(offset: number, x: number, y: number, z: number): void {
    this.data[offset] = x;
    this.data[offset + 1] = y;
    this.data[offset + 2] = z;
  }

  /** A direction (not normalised). */
  dir(offset: number, right: number, up: number, forward: number): void {
    const u = up * this.cos + forward * this.sin;
    const f = forward * this.cos - up * this.sin;
    this.put(offset, this.rx * right + this.fx * f, u, this.rz * right + this.fz * f);
  }

  /** A point relative to the eye. */
  eye(offset: number, right: number, up: number, forward: number): void {
    this.dir(offset, right, up, forward);
    this.data[offset] += this.c.eyeX;
    this.data[offset + 1] += this.c.eyeY;
    this.data[offset + 2] += this.c.eyeZ;
  }

  /** A point relative to the feet (never tilted). */
  feet(offset: number, right: number, up: number, forward: number): void {
    this.put(offset, this.rx * right + this.fx * forward, up, this.rz * right + this.fz * forward);
  }

  shoulder(side: number, right: number, up: number, forward: number): void {
    this.eye(side * ARM_SIZE + ARM_SLOT.shoulder, right, up, forward);
  }

  /**
   * Put the elbow somewhere specific instead of where the joint solver would, stretching the sleeve to
   * fit. Used where the arms must stay clear of the middle of the view.
   */
  elbow(side: number, right: number, up: number, forward: number): void {
    this.eye(side * ARM_SIZE + ARM_SLOT.elbow, right, up, forward);
    this.data[side * ARM_SIZE + ARM_SLOT.elbowWeight] = 1;
  }

  hand(side: number, curl: number, thumb: number, spread: number): void {
    const o = side * ARM_SIZE;
    this.data[o + ARM_SLOT.curl] = curl;
    this.data[o + ARM_SLOT.thumb] = thumb;
    this.data[o + ARM_SLOT.spread] = spread;
  }

  /**
   * Chest position (relative to the eye) and spine direction. The hips follow from it, so legs and
   * jacket always stay joined. The chest faces forward, perpendicular to the spine.
   */
  torso(right: number, up: number, forward: number, spineRight: number, spineUp: number, spineForward: number): void {
    const tiltSin = this.sin;
    const tiltCos = this.cos;
    this.tilt(0);
    const length = Math.hypot(spineRight, spineUp, spineForward);
    const sr = spineRight / length;
    const su = spineUp / length;
    const sf = spineForward / length;
    // Looking far down, the head leans out over the chest: keep the jacket from filling the view.
    const lean = ramp(-this.c.pitch, 0.6, 1.5) * 0.12;
    this.eye(TORSO_SLOT.chest, right, up, forward - lean);
    this.dir(TORSO_SLOT.up, sr, su, sf);
    this.dir(TORSO_SLOT.forward, 0, -sf, su);
    const d = this.data;
    for (let side = 0; side < 2; side++) {
      const o = LEG_BASE + side * LEG_SIZE + LEG_SLOT.hip;
      const across = (side === 0 ? -1 : 1) * DIMS.hipWidth;
      d[o] = d[TORSO_SLOT.chest] - d[TORSO_SLOT.up] * DIMS.torso + this.rx * across;
      d[o + 1] = d[TORSO_SLOT.chest + 1] - d[TORSO_SLOT.up + 1] * DIMS.torso;
      d[o + 2] = d[TORSO_SLOT.chest + 2] - d[TORSO_SLOT.up + 2] * DIMS.torso + this.rz * across;
    }
    this.sin = tiltSin;
    this.cos = tiltCos;
  }

  /** Ankle (relative to the feet), toe direction, shoe up direction and the way the knee points. */
  leg(
    side: number,
    right: number,
    up: number,
    forward: number,
    toePitch: number,
    toeOut: number,
    kneeRight: number,
    kneeUp: number,
    kneeForward: number,
  ): void {
    const o = LEG_BASE + side * LEG_SIZE;
    this.feet(o + LEG_SLOT.ankle, right, up, forward);
    const s = Math.sin(toePitch);
    const c = Math.cos(toePitch);
    this.put(o + LEG_SLOT.toe, this.rx * toeOut + this.fx * c, s, this.rz * toeOut + this.fz * c);
    this.put(o + LEG_SLOT.up, -this.fx * s, c, -this.fz * s);
    this.put(o + LEG_SLOT.knee, this.rx * kneeRight + this.fx * kneeForward, kneeUp, this.rz * kneeRight + this.fz * kneeForward);
  }

  /** Roll the shoe's up direction sideways (positive toward the right), e.g. to plant it on a wall. */
  rollShoe(side: number, amount: number): void {
    const o = LEG_BASE + side * LEG_SIZE + LEG_SLOT.up;
    this.data[o] += this.rx * amount;
    this.data[o + 2] += this.rz * amount;
  }
}

const writer = new PoseWriter();

// -------------------------------------------------------------------------------------------------
// Ground: standing, walking and sprinting
// -------------------------------------------------------------------------------------------------

function ground(w: PoseWriter, c: PoseContext): void {
  const run = ramp(c.speed, 4.6, 9.0);
  const walk = clamp(c.speed / 5.2, 0, 1);
  const turn = TAU * c.cycle;
  const breathe = Math.sin(c.time * 1.7) * 0.004 * (1 - walk) * c.motion;
  // Looking up keeps the pumping hands at the foot of the view; looking down only follows a little.
  const follow = c.pitch * (c.pitch > 0 ? 0.85 : 0.1) * run;
  // Looking at your feet keeps the arms back and wide so the sleeves do not fill the screen.
  const bow = ramp(-c.pitch, 0.35, 1.3);

  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    // Each arm swings forward with the opposite leg.
    const swing = Math.cos(turn + (side === 0 ? 0 : Math.PI));
    // Reduced motion holds the hands nearer the middle of their stroke.
    const calm = c.motion < 1;
    const f = clamp((calm ? 0.58 : 0.5) + 0.5 * swing * (calm ? 0.3 : 1), 0, 1);
    const arc = Math.sin(f * Math.PI) * 0.02;

    w.tilt(follow);
    const idleForward = 0.035 + 0.11 * walk * swing * c.motion - bow * 0.07;
    const wristRight = s * (mix(0.27, mix(0.38, 0.325, f), run) + bow * run * 0.07);
    const wristUp = mix(-0.76 + breathe, mix(-0.47, -0.235, f) + arc, run) - c.dip * 0.7 + c.lift * 0.45 - bow * run * 0.17;
    const wristForward = mix(idleForward, mix(0.22, 0.5, f) - bow * 0.2, run) + c.lift * 0.3;
    const o = side * ARM_SIZE;
    w.eye(o + ARM_SLOT.wrist, wristRight, wristUp, wristForward);
    w.shoulder(side, s * 0.195, -0.265 + breathe - c.dip * 0.4 - bow * 0.06, -0.09 + 0.05 * swing * run * c.motion - bow * 0.1);
    // Arms hang when standing; running, they are loose fists with the thumbs on top.
    w.dir(o + ARM_SLOT.fingers, -s * 0.26 * run, mix(-1, 0.05 + 0.45 * f, run), mix(0.14, 1, run));
    w.dir(o + ARM_SLOT.back, s, mix(0, 0.45, run), mix(0.18, -0.1, run));
    w.dir(o + ARM_SLOT.pole, s * mix(0.45, 0.8, run), mix(0, -0.45, run), -0.75);
    w.hand(side, mix(0.75, 2.55, run), mix(0.3, 0.85, run), mix(0.15, 0, run));
  }

  w.tilt(0);
  const twist = Math.cos(turn) * 0.025 * run * c.motion;
  w.heading(c.yaw + (c.legYaw - c.yaw) * 0.5 + twist);
  w.torso(0, -0.3 - c.dip * 0.5 + breathe, -0.155, 0, 1, 0.04 + 0.07 * run + c.dip * 1.6);

  w.heading(c.legYaw);
  const stride = 0.2 * walk + 0.22 * run;
  const height = 0.07 * walk + 0.21 * run;
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    let phase = turn + (side === 1 ? 0 : Math.PI);
    if (c.backward) phase = -phase;
    const swingLift = clamp(-Math.sin(phase) + Math.max(0, -Math.cos(phase)) * 0.3, 0, 1);
    const lift = height * swingLift;
    // Standing still, one foot rests slightly ahead of the other.
    const stagger = (1 - walk) * (side === 0 ? 0.08 : -0.01);
    const forward = -0.01 + stride * Math.cos(phase) + stagger;
    w.leg(side, s * 0.115, DIMS.ankle + lift, forward, -clamp(lift * 3.4, 0, 0.95), s * 0.1, s * 0.08, 0.1, 1);
  }
}

// -------------------------------------------------------------------------------------------------
// Air: arms lift and settle, legs tuck
// -------------------------------------------------------------------------------------------------

function air(w: PoseWriter, c: PoseContext): void {
  const settle = ramp(c.airTime, 0.15, 0.75);
  const falling = ramp(-c.verticalSpeed, 9, 20);
  const tuck = 1 - ramp(-c.verticalSpeed, 2, 13) * 0.55;
  const follow = c.pitch * (c.pitch > 0 ? 0.85 : 0.4);

  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const lead = s === c.airLead;
    // The arm opposite the leading leg reaches a little further.
    const reach = lead ? -0.03 : 0.025;
    const flail = Math.sin(c.time * 8.5 + side * 2.4) * 0.03 * falling * c.motion;
    const o = side * ARM_SIZE;
    w.tilt(follow);
    w.eye(
      o + ARM_SLOT.wrist,
      s * (0.37 + falling * 0.11),
      -0.315 - settle * 0.065 + c.lift * 0.6 + falling * 0.1 + flail - c.dip,
      0.42 + reach - falling * 0.07,
    );
    w.shoulder(side, s * 0.21, -0.24, -0.05);
    w.dir(o + ARM_SLOT.fingers, -s * 0.05, 0.2 + falling * 0.4, 1);
    w.dir(o + ARM_SLOT.back, s * 0.5, 1, -0.25);
    w.dir(o + ARM_SLOT.pole, s, -0.45, -0.35);
    w.hand(side, 0.75 - falling * 0.4, 0.25, 0.35 + falling * 0.4);
  }

  w.tilt(0);
  w.torso(0, -0.3, -0.16, 0, 1, 0.1);
  w.heading(c.legYaw);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const lead = s === c.airLead;
    const peddle = Math.sin(c.time * 7 + side * Math.PI) * 0.09 * falling * c.motion;
    w.leg(
      side,
      s * 0.125,
      DIMS.ankle + (lead ? 0.34 : 0.22) * tuck,
      (lead ? 0.2 : -0.24) + peddle,
      lead ? -0.25 : -0.7,
      s * 0.08,
      s * 0.14,
      0.2,
      1,
    );
  }
}

// -------------------------------------------------------------------------------------------------
// Slide: legs out in front, one hand skimming the roof
// -------------------------------------------------------------------------------------------------

function slide(w: PoseWriter, c: PoseContext): void {
  const rattle = Math.sin(c.time * 31) * 0.0035 * c.motion;

  // Left hand trails beside the hip, just above the surface.
  w.tilt(c.pitch * 0.15);
  w.eye(ARM_SLOT.wrist, -0.45, -0.35 + rattle, 0.45);
  w.shoulder(0, -0.22, -0.23, -0.08);
  w.dir(ARM_SLOT.fingers, -0.45, -0.22, 0.85);
  w.dir(ARM_SLOT.back, -0.15, 1, 0.3);
  w.dir(ARM_SLOT.pole, -1, 0.35, -0.3);
  w.hand(0, 0.3, 0.1, 0.55);
  // Right arm tucks in for balance.
  w.tilt(c.pitch * 0.4);
  w.eye(ARM_SIZE + ARM_SLOT.wrist, 0.33, -0.43 - rattle, 0.3);
  w.shoulder(1, 0.22, -0.24, -0.1);
  w.dir(ARM_SIZE + ARM_SLOT.fingers, -0.35, 0.25, 0.9);
  w.dir(ARM_SIZE + ARM_SLOT.back, 0.8, 0.55, -0.2);
  w.dir(ARM_SIZE + ARM_SLOT.pole, 1, -0.3, -0.5);
  w.hand(1, 1.5, 0.45, 0.1);

  // Legs and jacket follow the slide itself, so looking around does not drag them along.
  w.tilt(0);
  w.heading(c.legYaw);
  w.torso(0, -0.25 + rattle, -0.37, 0, 0.62, -0.79);
  w.leg(1, 0.13, 0.27 + rattle, 0.8, 0.95, 0.1, 0.12, 1, 0.1);
  w.leg(0, -0.19, 0.17 - rattle, 0.6, 0.8, -0.35, -0.65, 0.75, 0.1);
}

// -------------------------------------------------------------------------------------------------
// Crouch: like standing, knees bent
// -------------------------------------------------------------------------------------------------

function crouch(w: PoseWriter, c: PoseContext): void {
  const walk = clamp(c.speed / 3, 0, 1);
  const turn = TAU * c.cycle;
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const swing = Math.cos(turn + (side === 0 ? 0 : Math.PI)) * walk * c.motion;
    const o = side * ARM_SIZE;
    w.tilt(0);
    w.eye(o + ARM_SLOT.wrist, s * 0.27, -0.46 + swing * 0.02, 0.24 + swing * 0.09);
    w.shoulder(side, s * 0.2, -0.24, -0.04);
    w.dir(o + ARM_SLOT.fingers, -s * 0.2, -0.55, 1);
    w.dir(o + ARM_SLOT.back, s * 0.6, 0.8, 0.3);
    w.dir(o + ARM_SLOT.pole, s, 0, -0.6);
    w.hand(side, 1.1, 0.4, 0.15);
  }
  w.torso(0, -0.26, -0.08, 0, 0.66, 0.75);
  w.heading(c.legYaw);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    let phase = turn + (side === 1 ? 0 : Math.PI);
    if (c.backward) phase = -phase;
    const lift = 0.09 * walk * clamp(-Math.sin(phase), 0, 1);
    const stagger = side === 0 ? 0.06 : -0.08;
    w.leg(side, s * 0.16, DIMS.ankle + lift, 0.04 + 0.17 * walk * Math.cos(phase) + stagger * (1 - walk), -lift * 3, s * 0.18, s * 0.35, 0.35, 1);
  }
}

// -------------------------------------------------------------------------------------------------
// Wall run: the near hand reaches out to the wall
// -------------------------------------------------------------------------------------------------

function wallrun(w: PoseWriter, c: PoseContext): void {
  const side = c.wallSide;
  const wallArm = side === 1 ? 1 : 0;
  const freeArm = 1 - wallArm;
  const turn = TAU * c.cycle;
  const patter = Math.sin(turn * 2) * c.motion;

  // Near hand: flat on the surface, which sits one body half-width from the player's centre.
  w.heading(c.wallYaw);
  const near = wallArm * ARM_SIZE;
  w.feet(near + ARM_SLOT.wrist, side * 0.322, c.eyeY - 0.25 + patter * 0.018, 0.4 + Math.cos(turn) * 0.05 * c.motion);
  w.shoulder(wallArm, side * 0.19, -0.25, -0.02);
  w.dir(near + ARM_SLOT.fingers, side * 0.04, 0.62, 0.79);
  w.dir(near + ARM_SLOT.back, -side, 0.12, 0);
  w.dir(near + ARM_SLOT.pole, -side * 0.25, -1, -0.35);
  w.hand(wallArm, 0.14, 0.05, 0.5);

  // Far hand: swings out for balance.
  w.heading(c.yaw);
  w.tilt(c.pitch * (c.pitch > 0 ? 0.8 : 0.4));
  const far = freeArm * ARM_SIZE;
  const swing = Math.cos(turn) * c.motion;
  w.eye(far + ARM_SLOT.wrist, -side * 0.35, -0.34 + swing * 0.05, 0.36 + swing * 0.09);
  w.shoulder(freeArm, -side * 0.21, -0.25, -0.04);
  w.dir(far + ARM_SLOT.fingers, side * 0.15, 0.2, 1);
  w.dir(far + ARM_SLOT.back, -side, 0.7, -0.1);
  w.dir(far + ARM_SLOT.pole, -side, -0.25, -0.5);
  w.hand(freeArm, 1.3, 0.4, 0.2);
  w.tilt(0);

  w.heading(c.wallYaw);
  w.torso(-side * 0.04, -0.3, -0.15, -side * 0.24, 1, 0.08);
  for (let leg = 0; leg < 2; leg++) {
    const inner = leg === wallArm;
    const phase = turn + (leg === 1 ? 0 : Math.PI);
    const lift = 0.22 * clamp(-Math.sin(phase), 0, 1);
    w.leg(leg, side * (inner ? 0.25 : 0.1), (inner ? 0.3 : 0.15) + lift, 0.04 + 0.36 * Math.cos(phase), -lift * 3, 0, -side * 0.1, 0.25, 1);
    w.rollShoe(leg, -side * (inner ? 0.75 : 0.45));
  }
}

// -------------------------------------------------------------------------------------------------
// Vault: hands plant low in front, legs swing through
// -------------------------------------------------------------------------------------------------

/** Piecewise smooth interpolation through (time, value) keys. */
function track(u: number, times: readonly number[], values: readonly number[]): number {
  let i = 0;
  while (i < times.length - 2 && u > times[i + 1]) i++;
  return lerp(values[i], values[i + 1], smoothstep(clamp((u - times[i]) / (times[i + 1] - times[i]), 0, 1)));
}

const VAULT_HANDS = {
  t: [0, 0.3, 0.66, 1],
  right: [0.29, 0.235, 0.28, 0.34],
  up: [-0.45, -0.36, -0.43, -0.68],
  forward: [0.34, 0.54, 0.42, 0.08],
} as const;
/** Both legs whip through under the body, out to the right of the planted hands. */
const VAULT_LEGS = {
  t: [0, 0.3, 0.55, 0.8, 1],
  shift: [0, 0.12, 0.23, 0.14, 0],
  up: [0.12, 0.52, 0.84, 0.5, DIMS.ankle],
  forward: [-0.14, 0.3, 0.68, 0.62, 0.14],
} as const;

function vault(w: PoseWriter, c: PoseContext): void {
  const u = c.vaultU;
  w.tilt(c.pitch * 0.6);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const o = side * ARM_SIZE;
    // The leading hand lands a beat before the other.
    const t = clamp(u + (side === 0 ? 0.03 : -0.03), 0, 1);
    w.eye(
      o + ARM_SLOT.wrist,
      s * track(t, VAULT_HANDS.t, VAULT_HANDS.right),
      track(t, VAULT_HANDS.t, VAULT_HANDS.up),
      track(t, VAULT_HANDS.t, VAULT_HANDS.forward),
    );
    w.shoulder(side, s * 0.21, -0.24, -0.05);
    w.dir(o + ARM_SLOT.fingers, -s * 0.2, -0.22, 1);
    w.dir(o + ARM_SLOT.back, s * 0.1, 1, 0.3);
    w.dir(o + ARM_SLOT.pole, s, 0.35, -0.45);
    w.hand(side, 0.3, 0.1, 0.45);
  }
  w.tilt(0);
  // Lean in to plant, then rock back so the hips and legs can pass underneath.
  const rock = Math.sin(clamp(u * 1.15, 0, 1) * Math.PI);
  w.torso(0, -0.33, -0.2 + rock * 0.06, 0, 0.85, 0.55 - rock * 0.95);
  w.heading(c.legYaw);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const t = clamp(u + (side === 0 ? -0.04 : 0.04), 0, 1);
    w.leg(
      side,
      track(t, VAULT_LEGS.t, VAULT_LEGS.shift) + s * 0.11,
      track(t, VAULT_LEGS.t, VAULT_LEGS.up),
      track(t, VAULT_LEGS.t, VAULT_LEGS.forward),
      Math.sin(t * Math.PI) * 0.35,
      0.1,
      0.25,
      1,
      0.45,
    );
  }
}

// -------------------------------------------------------------------------------------------------
// Mantle: hands on the ledge, then push down
// -------------------------------------------------------------------------------------------------

function mantle(w: PoseWriter, c: PoseContext): void {
  const u = c.mantleU;
  const reach = ramp(u, 0, 0.14);
  const push = ramp(u, 0.56, 0.95);
  // Where the ledge edge sits, seen from the eye.
  const ledgeUp = clamp(c.ledgeHeight + 0.015 - c.eyeY, -0.4, 0.03);
  const ledgeForward = clamp(c.ledgeAhead, 0.4, 0.6);
  // Looking away from the ledge, the arms sink out of view rather than lie across it.
  const aside = ramp(Math.abs(wrapAngle(c.yaw - c.mantleYaw)), 0.6, 1.3);

  w.heading(c.mantleYaw);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const o = side * ARM_SIZE;
    w.eye(
      o + ARM_SLOT.wrist,
      s * mix(mix(0.3, 0.24, reach), 0.3, push),
      mix(mix(-0.42, ledgeUp, reach), -0.64, push) - aside * 0.45,
      mix(mix(0.3, ledgeForward, reach), 0.2, push),
    );
    w.shoulder(side, s * 0.21, -0.23 - push * 0.04 - aside * 0.3, -0.05);
    w.dir(o + ARM_SLOT.fingers, -s * 0.12, 0.05, 1);
    w.dir(o + ARM_SLOT.back, s * 0.08, 1, 0.12);
    w.dir(o + ARM_SLOT.pole, s, mix(-0.55, 0.7, push), mix(-0.35, -0.8, push));
    w.hand(side, 0.75 - push * 0.45, 0.25, 0.3);
  }
  w.torso(0, -0.31, -0.19, 0, 0.86, 0.51);
  const over = ramp(u, 0.5, 0.82);
  const stand = ramp(u, 0.84, 1);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const kick = Math.sin(u * 16 + side * Math.PI) * 0.07 * (1 - over) * c.motion;
    // Legs hang while pulling up, then the right knee swings up onto the roof.
    const right = side === 1;
    const up = mix(mix(-0.06 + kick, right ? 0.3 : 0.08, over), DIMS.ankle, stand);
    const forward = mix(mix(-0.04, right ? 0.04 : -0.22, over), 0.02, stand);
    w.leg(side, s * mix(0.13, right ? 0.2 : 0.12, over), up, forward, mix(-0.5, 0, stand), s * 0.1, s * (right ? 0.5 : 0.1), 0.2, 1);
  }
}

// -------------------------------------------------------------------------------------------------
// Zipline: both hands gripping the cable overhead, legs raised in front
// -------------------------------------------------------------------------------------------------

/** Feet-to-cable height, as used by the movement code. */
const CABLE_HEIGHT = 2.05;

function zipline(w: PoseWriter, c: PoseContext): void {
  const sway = Math.sin(c.time * 2.7) * c.motion;
  // The hands stay on the cable, but the arms follow the head: they frame the view instead of crossing
  // it, and drop out of sight when the player looks well away from the ride.
  const turned = wrapAngle(c.yaw - c.zipYaw);
  const aside = ramp(Math.abs(turned), 0.6, 1.5);
  // The shoulders twist a little with the head, then come round with it.
  const chestYaw = c.zipYaw + mix(clamp(turned, -0.45, 0.45), turned, aside);
  const length = Math.hypot(1, c.zipSlope);
  const raised = ramp(c.pitch, 0.05, 0.5);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const o = side * ARM_SIZE;
    w.heading(c.zipYaw);
    // One hand ahead of the other along the cable. At a level view the grip stays close, which keeps the
    // arms out of the picture; they reach out to the top of the frame as the player looks up.
    const along = mix(side === 1 ? 0.3 : 0.2, side === 1 ? 0.62 : 0.52, raised);
    const gripUp = CABLE_HEIGHT + (along * c.zipSlope) / length;
    const gripForward = along / length;
    // The wrist hangs under and outside the cable so the fingers wrap over the top of it.
    const fr = -s * 0.34;
    const fu = 0.92;
    const ff = 0.2;
    const br = s * 0.92;
    const bu = 0.38;
    w.feet(o + ARM_SLOT.wrist, br * 0.025 - fr * 0.074, gripUp + bu * 0.025 - fu * 0.074, gripForward - ff * 0.074);
    w.dir(o + ARM_SLOT.fingers, fr, fu, ff);
    w.dir(o + ARM_SLOT.back, br, bu, 0);
    w.dir(o + ARM_SLOT.pole, s, 0.3, -0.15);
    w.hand(side, 2.85, 0.95, 0);
    w.heading(chestYaw);
    w.shoulder(side, s * 0.3, -0.24, -0.1);
    // Elbows wide and barely forward, outside the frame: only the forearms reach in toward the cable,
    // and looking down the line leaves the view to the legs and the roofs. The arm that would have to
    // reach across the view goes over the top of it instead.
    const across = ramp(-s * turned, 0.15, 0.7);
    // Looking up, the arms are on show, so they bend at the elbow instead of reaching in from off screen.
    const up = raised * (1 - across) * (1 - aside);
    w.heading(c.yaw);
    w.elbow(
      side,
      s * mix(mix(mix(0.47, 0.34, across), 0.6, aside), 0.27, up),
      mix(mix(mix(0.2 + sway * 0.008 * s, 0.5, across), -0.12, aside), 0.06, up),
      mix(mix(mix(0.14, 0.16, across), -0.2, aside), 0.3, up),
    );
  }
  w.heading(chestYaw);
  w.torso(0, -0.29, -0.15, 0, 1, -0.2);
  // Legs stay pointed down the cable.
  w.heading(c.zipYaw);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const right = side === 1;
    w.leg(
      side,
      s * (right ? 0.12 : 0.15) + sway * 0.012,
      c.eyeY - (right ? 0.43 : 0.49) + Math.sin(c.time * 2.1 + side) * 0.012 * c.motion,
      (right ? 0.74 : 0.66) + sway * 0.028,
      right ? 0.8 : 0.65,
      s * 0.12,
      s * 0.18,
      1,
      0.15,
    );
  }
}

/**
 * Where the arms pass just off a cable: flung out wide, then hanging by the hips (`low`). Both are out
 * of sight, with the elbows placed like the ride's so they stay outside the view on the way down. Only
 * the arm slots are meant to be used.
 */
export function writeReleaseArms(out: Float32Array, context: PoseContext, low: boolean): void {
  writer.begin(out, context);
  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? -1 : 1;
    const o = side * ARM_SIZE;
    writer.eye(o + ARM_SLOT.wrist, s * (low ? 0.52 : 0.66), low ? -0.6 : 0.22, low ? 0.04 : -0.06);
    writer.shoulder(side, s * 0.22, low ? -0.27 : -0.24, -0.08);
    writer.elbow(side, s * (low ? 0.5 : 0.54), low ? -0.39 : -0.08, low ? -0.12 : -0.14);
    writer.dir(o + ARM_SLOT.fingers, s * (low ? 0.1 : 0.7), low ? -0.8 : 0.6, low ? 0.6 : 0.3);
    writer.dir(o + ARM_SLOT.back, s, 0.2, 0);
    writer.dir(o + ARM_SLOT.pole, s, -0.2, -0.8);
    writer.hand(side, 0.9, 0.3, 0.25);
  }
}

export type PoseKind = 'ground' | 'air' | 'slide' | 'crouch' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

const POSES: Record<PoseKind, (w: PoseWriter, c: PoseContext) => void> = {
  ground,
  air,
  slide,
  crouch,
  wallrun,
  vault,
  mantle,
  zipline,
};

export function writePose(kind: PoseKind, out: Float32Array, context: PoseContext): void {
  writer.begin(out, context);
  POSES[kind](writer, context);
}
