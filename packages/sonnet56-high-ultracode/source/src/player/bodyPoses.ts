/**
 * Where the hands and feet should be for each kind of movement.
 *
 * Coordinates are metres from the eye: x right, y up, -z forward. A limb with `view` 0 is
 * placed relative to the player's heading (legs stay down when you look up); with `view` 1
 * it is placed relative to the camera, like a classic first-person view model.
 */
import * as THREE from 'three';
import { clamp01, smoothstep } from './motion';
import { ANKLE_HEIGHT } from './bodyParts';
import { TUNING } from './tuning';
import type { MoveMode } from './types';

export interface LimbPose {
  /** Shoulder or hip. */
  root: THREE.Vector3;
  /** Wrist or ankle. */
  end: THREE.Vector3;
  /** Direction the elbow or knee bends toward. */
  pole: THREE.Vector3;
  /** Direction of the fingers or toes. */
  aim: THREE.Vector3;
  /** Direction the palm or sole faces. */
  face: THREE.Vector3;
  view: number;
}

export interface PoseContext {
  mode: MoveMode;
  progress: number;
  wallSide: number;
  /** Horizontal speed. */
  speed: number;
  climbSpeed: number;
  /** Gait angle: advances by PI per footfall. */
  gait: number;
  /** Smoothed eye height above the feet. */
  eye: number;
  /** Seconds since the body was reset, for idle sway. */
  time: number;
  /** 0..1..0 while doing a forward roll. */
  tumble: number;
  /** Knees bending after a landing, in metres. */
  crouchDip: number;
  /** 0 looking ahead, 1 looking well down. */
  lookDown: number;
  /** How far the head is turned from the way the body faces, radians; positive is left. */
  headTurn: number;
  /** Horizontal travel direction, relative to the heading. */
  travel: THREE.Vector3;
  /** Point on the cable just ahead of the eye, relative to the heading. */
  grip: THREE.Vector3;
}

/**
 * 0..1: how far a cable arm has let go. Turning the head toward one side would otherwise drag
 * that arm, shoulder end and all, across the middle of the view.
 */
export function cableRelease(side: 1 | -1, c: PoseContext): number {
  if (c.mode !== 'zipline') return 0;
  return smoothstep(0.25, 0.7, -c.headTurn * side * (1 + 0.4 * c.lookDown));
}

/** A let-go arm, stowed below the picture. Relative to the camera. */
export function poseStowed(out: LimbPose, side: 1 | -1): void {
  out.root.set(side * 0.34, -0.62, 0.12);
  out.end.set(side * 0.46, -0.86, -0.22);
}

export function createPose(): LimbPose {
  return {
    root: new THREE.Vector3(),
    end: new THREE.Vector3(),
    pole: new THREE.Vector3(),
    aim: new THREE.Vector3(),
    face: new THREE.Vector3(),
    view: 0,
  };
}

/** How far in from the true cable distance the cable grip is drawn, and the size of the hands there. */
export const CABLE_REACH = 0.7;
export const CABLE_HAND = 0.78;

const lerp = THREE.MathUtils.lerp;
const scratch = new THREE.Vector3();

/** `side` is +1 for the right arm, -1 for the left. */
export function poseArm(out: LimbPose, side: 1 | -1, c: PoseContext): void {
  const { mode, progress: p, speed, gait } = c;

  // Hanging at the sides; used standing still, visible when looking down.
  out.root.set(side * 0.21, -0.34, 0.24);
  out.end.set(side * 0.31, -0.87 + Math.sin(c.time * 1.6 + side) * 0.006, 0.02);
  out.pole.set(side * 0.4, -0.1, 1);
  out.aim.set(0, -1, -0.18);
  out.face.set(-side, 0, 0);
  out.view = 0;

  if (mode === 'ground' && speed > 1.5) {
    // Pumping: each hand rises into view on its forward swing.
    const drive = smoothstep(2, TUNING.sprintSpeed, speed);
    const swing = Math.sin(gait) * side;
    out.root.set(side * 0.23, -0.29, 0.06);
    out.end.set(
      side * (0.39 - 0.04 * swing),
      lerp(-0.6, -0.41, drive) + 0.14 * drive * swing,
      lerp(-0.22, -0.38, drive) - (0.07 + 0.1 * drive) * swing,
    );
    out.pole.set(side * 0.8, -0.5, 0.6);
    out.aim.set(-side * 0.22, 0.25 + 0.2 * swing, -1);
    out.face.set(-side, -0.15, 0);
    out.view = 1;
  } else if (mode === 'air') {
    const falling = smoothstep(8, 22, -c.climbSpeed);
    const rising = smoothstep(-2, 7, c.climbSpeed);
    out.root.set(side * 0.23, -0.28, 0.02);
    out.end.set(side * (0.45 - 0.02 * falling), -0.32 + 0.06 * rising + 0.14 * falling, -0.44);
    out.pole.set(side, -0.7, 0.4);
    out.aim.set(side * 0.1, 0.25, -1);
    out.face.set(-side * 0.5, -1, 0);
    out.view = 1;
  } else if (mode === 'slide') {
    if (side > 0) {
      // Right hand trails behind, skimming the roof.
      out.root.set(0.22, -0.26, 0.18);
      out.end.set(0.46, -c.eye + 0.16, 0.22);
      out.pole.set(0.6, 0.3, 1);
      out.aim.set(0.2, -0.4, -1);
      out.face.set(0, -1, 0);
    } else {
      out.root.set(-0.24, -0.28, 0.04);
      out.end.set(-0.47, -0.31, -0.44);
      out.pole.set(-1, -0.6, 0.3);
      out.aim.set(0.05, 0.15, -1);
      out.face.set(0.3, -1, 0);
      out.view = 1;
    }
  } else if (mode === 'vault') {
    const reach = smoothstep(0, 0.22, p);
    const push = smoothstep(0.55, 1, p);
    out.root.set(side * 0.22, -0.26, 0.02);
    out.end.set(side * 0.29, lerp(-0.42, -0.27, reach) - 0.3 * push, lerp(-0.4, -0.55, reach) + 0.33 * push);
    out.pole.set(side, -0.35, 0.35);
    out.aim.set(-side * 0.2, -0.1, -1);
    out.face.set(0, -1, 0.1);
    out.view = 1;
  } else if (mode === 'mantle') {
    // Catch the ledge high, then press down past it.
    const pull = smoothstep(0.2, 0.85, p);
    out.root.set(side * 0.22, -0.24, 0.02);
    out.end.set(side * (0.27 + 0.05 * pull), lerp(-0.06, -0.3, pull), lerp(-0.52, -0.45, pull));
    out.pole.set(side, -0.4, 0.3);
    out.aim.set(-side * 0.12, lerp(0.45, -0.15, pull), -1);
    out.face.set(0, -1, lerp(-0.4, 0.2, pull));
    out.view = 1;
  } else if (mode === 'wallrun') {
    if (side === c.wallSide) {
      // Fingertips brush along the real wall, wherever the player is looking.
      const toward = scratch.set(-c.travel.z, 0, c.travel.x).multiplyScalar(c.wallSide);
      out.root.set(side * (0.22 + 0.04 * c.lookDown), -0.34 - 0.08 * c.lookDown, 0.07 + 0.07 * c.lookDown);
      out.end.copy(c.travel).multiplyScalar(0.47 + 0.02 * Math.sin(gait * 2)).addScaledVector(toward, 0.38);
      out.end.y = -0.21 + 0.012 * Math.sin(gait * 2);
      out.pole.set(side * 0.3, -1, 0.3);
      out.aim.copy(c.travel).multiplyScalar(0.55);
      out.aim.y = 0.85;
      out.face.copy(toward);
    } else {
      const swing = Math.sin(gait) * side;
      out.root.set(side * 0.23, -0.29, 0.04);
      out.end.set(side * 0.44, -0.33 + 0.06 * swing, -0.42 - 0.08 * swing);
      out.pole.set(side, -0.6, 0.4);
      out.aim.set(-side * 0.1, 0.3, -1);
      out.face.set(-side, -0.4, 0);
      out.view = 1;
    }
  } else if (mode === 'zipline') {
    // Shoulders below the eye and elbows down and out: the arms rise from the lower corners.
    // Looking down, the shoulders part so the upper arms leave the city and the legs clear.
    out.root.set(side * (0.25 + 0.21 * c.lookDown), -0.25, 0.06 + 0.1 * c.lookDown);
    out.end.copy(c.grip);
    out.end.x += side * 0.09 * CABLE_HAND;
    out.end.y -= 0.135 * CABLE_HAND;
    out.end.z += 0.025 * CABLE_HAND;
    out.pole.set(side * 0.8, -1, 0.2);
    out.aim.set(-side * 0.12, 1, -0.25);
    out.face.set(0, 0.1, -1);
  }

  if (c.tumble > 0) {
    out.end.lerp(scratch.set(side * 0.27, -0.25, -0.46), c.tumble);
    out.pole.lerp(scratch.set(side, -0.6, 0.2), c.tumble);
    out.view = Math.max(out.view, c.tumble);
  }
}

export function poseLeg(out: LimbPose, side: 1 | -1, c: PoseContext): void {
  const { mode, speed, gait, eye } = c;
  const floor = -eye + ANKLE_HEIGHT;

  // Standing, with the hips just behind the eye so the feet read when looking down.
  out.root.set(side * 0.11, floor + 0.85, 0.17);
  out.end.set(side * 0.15, floor, side > 0 ? -0.24 : -0.15);
  out.pole.set(side * 0.1, 0, -1);
  out.aim.set(side * 0.1, 0, -1);
  out.face.set(0, -1, 0);
  out.view = 0;

  if (mode === 'ground' || mode === 'wallrun') {
    const stride = smoothstep(0.5, TUNING.sprintSpeed, speed);
    const reach = -Math.sin(gait) * side; // legs swing opposite to the arms
    const lift = Math.max(0, -Math.cos(gait) * side);
    out.end.z += -0.05 * stride - 0.4 * stride * reach;
    out.end.y += stride * (0.3 * lift + 0.03 * Math.abs(reach));
    out.face.set(0, -1, 0.35 * reach * stride);
    out.aim.set(side * 0.08, -0.35 * reach * stride, -1);
    if (mode === 'wallrun') {
      // Feet step along the side of the wall.
      const toward = scratch.set(-c.travel.z, 0, c.travel.x).multiplyScalar(c.wallSide);
      out.end.addScaledVector(toward, side === c.wallSide ? 0.16 : 0.24);
      out.end.y += 0.1;
      out.root.addScaledVector(toward, -0.04);
    }
  } else if (mode === 'air') {
    const rising = smoothstep(-6, 6, c.climbSpeed);
    out.root.set(side * 0.11, -0.7, 0.16);
    out.end.set(side * 0.18, lerp(-1.42, -1.25, rising) + (side > 0 ? 0.08 : 0), side > 0 ? -0.6 : -0.22);
    out.pole.set(side * 0.3, 0.12, -1);
    out.aim.set(side * 0.08, -0.25, -1);
    out.face.set(0, -1, 0.25);
  } else if (mode === 'slide') {
    // Sliding fast: lead leg out in front, the other knee out to the side. Slowing into a
    // crouch brings the feet in but keeps the knees wide and low, well clear of the eye.
    const laid = smoothstep(TUNING.crawlSpeed, TUNING.slideMinSpeed + 1, speed);
    out.root.set(side * 0.12, -eye + lerp(0.13, 0.1, laid), lerp(0.34, 0.1, laid));
    if (side > 0) {
      out.end.set(lerp(0.22, 0.14, laid), lerp(floor, -0.52, laid), lerp(-0.2, -0.8, laid));
      out.pole.set(lerp(1, 0.3, laid), lerp(0.05, 1, laid), lerp(-0.45, -0.3, laid));
      out.aim.set(0.12, lerp(0, 0.75, laid), lerp(-1, -0.65, laid));
      out.face.set(0, -lerp(1, 0.65, laid), -0.75 * laid);
    } else {
      out.end.set(lerp(-0.25, -0.34, laid), lerp(floor, -0.64, laid), lerp(0.04, -0.54, laid));
      out.pole.set(lerp(-1, -0.9, laid), lerp(0.05, 0.4, laid), -0.45);
      out.aim.set(-0.2, 0.15 * laid, -1);
      out.face.set(0, -1, 0);
    }
  } else if (mode === 'vault') {
    // Legs swing through to the left, under the hands.
    const swing = Math.sin(Math.PI * clamp01(c.progress));
    out.root.set(side * 0.11 - 0.06 * swing, -0.66, 0.13);
    out.end.set(side * 0.12 - 0.34 * swing, -1.3 + 0.55 * swing, -0.12 - 0.45 * swing);
    out.pole.set(-0.3 * swing, 0.6 * swing, -1);
    out.aim.set(-0.3 * swing, 0, -1);
    out.face.set(0, -1, 0);
  } else if (mode === 'mantle') {
    const up = smoothstep(0.35, 0.9, c.progress);
    out.root.set(side * 0.11, -0.66, 0.13);
    out.end.set(side * (0.17 + 0.09 * up), -1.42 + (side > 0 ? 0.55 : 0.16) * up, -0.16 - (side > 0 ? 0.36 : 0) * up);
    out.pole.set(side * 0.75, 0.15, -0.8);
  } else if (mode === 'zipline') {
    // Legs dangle out ahead over the city, swinging a little.
    const sway = Math.sin(c.time * 2.3 + (side > 0 ? 0 : 1.1));
    out.root.set(side * 0.12, -0.74, 0.04);
    out.end.set(
      side > 0 ? 0.15 : -0.21,
      (side > 0 ? -0.74 : -1.02) + 0.025 * sway,
      (side > 0 ? -0.82 : -0.6) - 0.04 * sway,
    );
    out.pole.set(side * 0.35, 1, -0.5);
    out.aim.set(side * 0.12, side > 0 ? 0.55 : 0.1, -1);
    out.face.set(0, -1, side > 0 ? -0.55 : -0.2);
  }

  if (c.crouchDip > 0 && mode !== 'zipline') out.end.y += c.crouchDip;

  if (c.tumble > 0) {
    out.root.lerp(scratch.set(side * 0.13, -0.8, 0.02), c.tumble);
    out.end.lerp(scratch.set(side * 0.24, -0.86, -0.78), c.tumble);
    out.pole.lerp(scratch.set(side * 0.7, 0.35, -0.7), c.tumble);
  }
}
