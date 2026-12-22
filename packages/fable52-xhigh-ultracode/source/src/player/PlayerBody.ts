/**
 * Low-poly first-person body: arms that pump while sprinting and reach during vaults,
 * mantles and wall runs; hips, legs and shoes that are visible when looking down; and an
 * invisible figure of the whole runner that casts the shadow on the roof at all times.
 *
 * The arms live in their own small scene that is rendered after the world with the depth
 * buffer cleared, so they can never clip into walls. They are posed in camera space: a pose
 * says where the wrist sits ON SCREEN and how the forearm and hand are turned, which keeps
 * the hands in the corners of the frame at any aspect ratio.
 */
import {
  BoxGeometry,
  BufferAttribute,
  Color,
  CylinderGeometry,
  DirectionalLight,
  Euler,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  PerspectiveCamera,
  Quaternion,
  Scene,
  Vector3,
} from 'three';
import type { BufferGeometry, Material, Object3D, WebGLRenderer } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { CollisionWorld } from '../world/CollisionWorld';
import { PALETTE } from '../world/Palette';
import { DampedSpring, renderedStridePhase, wallSideInView } from './FirstPersonCamera';
import { PLAYER } from './PlayerConfig';
import type { PlayerEvent, PlayerState } from './PlayerTypes';

// --- outfit: flat, warm colours, chosen as mid-tones so the runner reads against sunlit ivory
// roofs without going black on the side facing away from the sun ---
// A long-sleeved slate top and tan leather gloves, three clear steps of brightness against
// the roofs: the sleeve is the darkest thing in the frame and recedes into its corner, the
// glove sits between sleeve and sunlit plaster and shows every facet of the hand. The slate
// leans cool because the low sun turns a neutral grey brown.
const SLEEVE = 0x434a52;
const SLEEVE_CUFF = 0x33383f;
// A plain ivory strap. Nothing the runner wears is teal: that colour belongs to the route.
const WRIST_STRAP = 0xcfc4ae;
const GLOVE = 0x7a6953;
const GLOVE_GRIP = 0x3f3a36; // palm side
const GLOVE_TRIM = 0x4a433c; // knuckle guard
// Stone-coloured trousers: light enough to stay a mid-tone on the side away from the sun,
// which is the side the eye looks at whenever the low sun is behind the runner.
const TROUSERS = 0x978a79;
const TROUSER_CUFF = 0x7d7163;
const BELT = 0x38342f;
// The hem of the slate top. In the world's light, without the fill the arms get, the sleeve
// colour itself would be a black hole at the bottom of the frame.
const TOP_HEM = 0x5a626b;
// Canvas trainers: a dark upper with a pale rubber sole, toe cap and lace panel. The pale
// parts are what make two small shapes 1.6 m below the eye read as shoes.
const SHOE = 0x45413e;
const SHOE_SOLE = 0xefe6d3;
const SHOE_TOE_CAP = 0xd8cfbc;
const SHOE_LACES = 0xcfc4ae;

// --- arm view model ---
const VIEW_FOV = 60; // fixed, so the arms do not stretch when the world camera's speed FOV opens up
const VIEW_NEAR = 0.01;
const VIEW_FAR = 10;
const VIEW_TAN_HALF_FOV = Math.tan(MathUtils.degToRad(VIEW_FOV / 2));
// Poses are laid out for 16:9 and follow the real aspect ratio only within this range, so
// the arms neither cross on a narrow window nor overstretch on an ultra-wide one.
const MIN_LAYOUT_ASPECT = 1.25;
const MAX_LAYOUT_ASPECT = 2.4;
const FOREARM_LENGTH = 0.26;
const PALM_LENGTH = 0.092;
const FINGER_BASE_LENGTH = 0.044;
// Radians of bend per unit of pose curl. A fist folds the inner segments straight down from
// the knuckles and the outer ones back up into the palm, so the hand closes into one block.
const KNUCKLE_CURL = 1.55;
const FINGERTIP_CURL = 1.95;
const THUMB_BASE_LENGTH = 0.05;
/** The thumb hinges at the inner edge of the palm, just in front of the wrist (right hand). */
const THUMB_ROOT = new Vector3(-0.034, -0.006, -0.03);
// Thumb heading (positive = splayed inward) and droop, for an open hand and for a fist,
// where it lies along the side of the curled index finger.
const THUMB_OPEN_YAW = 0.44;
const THUMB_FIST_YAW = 0;
// An open hand keeps the thumb in the plane of the palm, where it catches the same light
// as the back of the hand: hanging below it, it would be a dark lump of its own.
const THUMB_OPEN_PITCH = -0.05;
const THUMB_FIST_PITCH = -0.6;
/** The thumb is turned about its own length, its pad toward the fingers. */
const THUMB_ROLL = 0.15;
/** Where the upper arm disappears to: below the frame and behind the lens (right-arm space). */
const SHOULDER = new Vector3(0.27, -0.44, -0.06);
const FORWARD = new Vector3(0, 0, -1);
const HIDDEN_WEIGHT = 0.004; // an arm whose every pose weight is below this is not drawn

// --- arm secondary motion ---
const SPRINT_ARMS_MIN_SPEED = 6.4; // m/s: just above plain running, where the arms start to show
const SPRINT_ARMS_FULL_SPEED = 8.3;
const FLAIL_MIN_AIR_TIME = 0.85; // seconds
const FLAIL_MIN_FALL_SPEED = 8; // m/s downward
const LOOK_SWAY = 0.01; // metres of arm lag per rad/s of mouse look
const LOOK_SWAY_LIMIT = 0.03;
const LOOK_SWAY_RESPONSE = 13;
const JOLT_RESPONSE = 17;
const JOLT_DAMPING = 0.55;
const LANDING_ARM_DROP = 0.05; // metres, for the hardest landings
const JUMP_ARM_LIFT = 0.018;
const BUMP_ARM_DROP = 0.014;
// Sprint pump: half the distance the wrist travels, in half screen heights.
const REDUCED_PUMP_TRAVEL = 0.2;
const FULL_PUMP_TRAVEL = 0.46;
/**
 * A vault's hands push off this far below where they were planted, in half screen heights:
 * enough to see the body go over them, not so far that they leave the frame before they
 * swing into the stride again.
 */
const VAULT_PUSH_DROP = 0.3;
/** Share of a vault after which the hands let go of the obstacle and swing into the stride. */
const VAULT_RELEASE_START = 0.5;

// --- body in the world ---
const HIP_HEIGHT = 0.94;
const HIP_HALF_WIDTH = 0.095;
const THIGH_LENGTH = 0.44;
const SHIN_LENGTH = 0.44;
const ANKLE_HEIGHT = 0.07; // ankle joint above the sole
const SHOE_COLLAR_HEIGHT = 0.034; // top of the shoe above the ankle joint
const THIGH_RADIUS = 0.1; // at the hip
const KNEE_RADIUS = 0.058;
/** How much darker a limb's flanks are painted than its front and back (see `shadeFlanks`). */
const LIMB_FLANK_SHADE = 0.3;
const PELVIS_HALF_WIDTH = 0.176;
const PELVIS_DEPTH_RATIO = 0.62; // front to back against side to side
const MIN_LEG_REACH = 0.3;
const MAX_LEG_REACH = THIGH_LENGTH + SHIN_LENGTH - 0.004; // never perfectly straight: keeps the knee stable
/** The body stands slightly behind the eye, so looking straight down shows legs, not a chest. */
const BODY_SETBACK = 0.1;
/** A runner leans into the sprint: at full effort the hips trail this much further behind the eye. */
const RUN_LEAN_SETBACK = 0.13;
/** How far the drawn part of the trunk rises above the hip joints. */
const WAIST_HEIGHT = 0.2;
/** Shoulder line of the shadow figure below the eye (its head then tops out at the collision box). */
const CHEST_BELOW_EYE = 0.36;
/** Hips to shoulder line of the shadow figure when standing upright. */
const SHADOW_TORSO_LENGTH = PLAYER.standEyeHeight - CHEST_BELOW_EYE - HIP_HEIGHT;
/**
 * The shadow map resolves about 5 cm on the roof, which would dissolve a real leg into a
 * faint smear. The shadow figure's legs are therefore this much wider than the drawn ones.
 */
const SHADOW_LEG_WIDTH = 1.7;
const SLIDE_HIP_HEIGHT = 0.17;
const SLIDE_HIP_FORWARD = 0.28;
const SLIDE_CHEST_SETBACK = 0.16;
// Sliding, the feet lead the hips: one leg stretched out, the other a little bent. A knee
// drawn up any further is a wall across the view the moment the player glances down.
const SLIDE_NEAR_FOOT_AHEAD = 0.72;
const SLIDE_FAR_FOOT_AHEAD = 0.86;
const SLIDE_NEAR_ANKLE_HEIGHT = 0.07;
const SLIDE_FAR_ANKLE_HEIGHT = 0.09;
const SLIDE_NEAR_FOOT_PITCH = 0.55; // radians the toes are turned up, heels first
const SLIDE_FAR_FOOT_PITCH = 1;
/** Ankle joint to the tip of the sole, along the foot. */
const SHOE_TOE_REACH = 0.24;
// Where the far foot ends in a slide, at the front edge of its turned-up sole: ahead of the
// hips, and above the ground.
const SLIDE_TOE_AHEAD =
  SLIDE_FAR_FOOT_AHEAD + SHOE_TOE_REACH * Math.cos(SLIDE_FAR_FOOT_PITCH) + ANKLE_HEIGHT * Math.sin(SLIDE_FAR_FOOT_PITCH);
const SLIDE_TOE_HEIGHT =
  SLIDE_FAR_ANKLE_HEIGHT + SHOE_TOE_REACH * Math.sin(SLIDE_FAR_FOOT_PITCH) - ANKLE_HEIGHT * Math.cos(SLIDE_FAR_FOOT_PITCH);
/** Looking down at legs stretched out ahead, their toes are held this far below the middle of the frame (radians; see `sitBack`). */
const LOW_TOES_BELOW_CENTRE = MathUtils.degToRad(8);
/** Looking straight down in a slide takes 1.4 m. */
const MAX_SIT_BACK = 1.5;
const STRIDE_REACH = 0.4; // metres the foot travels ahead of / behind the hips at sprint speed
const STRIDE_LIFT = 0.28; // metres the foot lifts while swinging forward at sprint speed
const AIR_FOOT_HEIGHT = 0.15; // ankles above the lowest point of the body while it is off the ground
const HEADING_RESPONSE = 18;
const LEG_BLEND_RESPONSE = 15;
// Standing still: one foot a little ahead of the other, toes turned out.
const REST_STAGGER = 0.03; // metres either side of level
const REST_TOE_OUT = 0.13; // radians
const REST_MAX_SPEED = 2.5; // m/s: the stance has gone by this speed
// The legs are only drawn while the player looks down. Below the first angle they come in,
// above the second they go again, and either way it is a short fade in time: a dissolve
// tied to the angle itself would leave the legs half stippled for as long as the view rests
// inside its band.
const REVEAL_PITCH = MathUtils.degToRad(34);
const HIDE_PITCH = MathUtils.degToRad(30);
const REVEAL_TIME = 0.12; // seconds

// --- looking down at oneself ---
// Somebody who looks at their own feet bends at the hips, and the hips go back. Here the
// lens stays where it is and the hips step back from it, exactly as far as it takes for the
// frame's bottom edge to cut the body below the top of the drawn trunk: the view is of hips,
// legs and shoes, never of the trunk's lid. (see `hipRetreat`)
const HIP_RETREAT_MARGIN = 0.03; // metres kept between the trunk's top and the frame's edge: covers a rolled view
const MAX_HIP_RETREAT = 1; // looking back over the shoulder and straight down at a sprint takes 0.8
/** The lowest ray of the frame is never taken to point further forward than this (radians behind the vertical). */
const MIN_FRAME_EDGE = -1.3;
/** Share of the hips' retreat the feet go along with when the runner stands on them; the rest is the bend. */
const FEET_FOLLOW = 0.5;
/** Share of it the shoulders of the shadow figure go along with: its head stays under the lens. */
const CHEST_FOLLOW = 0.5;
/** Half-width of the middle of the hips: once this much of them is inside a wall, the legs are not drawn. */
const HIP_CORE = 0.08;
/** In a slide the hips are rolled back onto the seat by this much (radians). */
const SLIDE_PELVIS_TILT = 1;

// The arms are lit by their own copies of the world's sun and sky light. These are only the
// values used until the body has been added to a scene, from where it copies the real ones
// (see `adoptSceneLights`); they repeat world/Sky.ts and world/Lighting.ts.
const DEFAULT_SUN_DIRECTION = new Vector3(0.45, 0.55, 0.7).normalize();
const SUN_INTENSITY = 7.6;
const SKY_INTENSITY = 1.6;
/**
 * Extra fill on the arms only. Held this close to the eye, over a bright roof that bounces
 * light back up, the shaded side of a dark glove would otherwise lose all of its facets.
 */
const ARM_FILL = 1.35;
/**
 * The same bounce for hips and legs, which are lit by the world's own two lights: a little
 * of the ground light's colour on every face, whatever it is turned to. Without it the legs
 * are a dark cut-out whenever the sun is behind the runner.
 */
const ROOF_BOUNCE = 0.09;
// Whether the sun reaches the arms is probed at these depths below the eye (see `updateViewLights`).
const SUN_PROBE_DEPTHS = [0.15, 0.5] as const;
/** Nothing further up-sun than this can shade the runner: it matches the reach of the sun's shadow map. */
const SUN_PROBE_REACH = 220;
const SUN_FADE_RATE = 14; // 1/s: the arms follow a shadow edge within about a fifth of a second

const TWO_PI = Math.PI * 2;

const scratchEuler = new Euler();
const scratchQuaternion = new Quaternion();
const scratchVector = new Vector3();
const scratchWrist = new Vector3();

/**
 * One arm pose, written for the RIGHT arm (the left arm is its mirror image).
 * Angles are in radians and follow the camera conventions.
 */
interface ArmPose {
  /** Wrist position on screen: 0 = centre, 1 = edge of the frame, positive = this arm's own side. */
  sx: number;
  /** Wrist position on screen: -1 = bottom edge, +1 = top edge. */
  sy: number;
  /** Distance of the wrist in front of the lens in metres. */
  depth: number;
  /** Forearm heading: positive turns it inward, toward the middle of the view. */
  yaw: number;
  /** Forearm elevation: positive points it up. */
  pitch: number;
  /** Roll about the forearm: 0 = palm down, negative turns the thumb up, +90 degrees faces the palm outward. */
  twist: number;
  /** Wrist bend: positive tips the hand back, toward the back of the hand. */
  extend: number;
  /** Finger curl: 0 = flat hand, 1 = fist. */
  curl: number;
}

/** Arms parked out of sight below the frame. */
const REST_POSE: Readonly<ArmPose> = {
  sx: 0.8,
  sy: -2,
  depth: 0.6,
  yaw: 0.15,
  pitch: 0.3,
  twist: -1.2,
  extend: 0,
  curl: 0.5,
};

// Pose layers, blended in this order: later layers override earlier ones.
const ARM_SPRINT = 0;
const ARM_AIR = 1;
const ARM_FALL = 2;
const ARM_SLIDE = 3;
const ARM_WALL = 4;
const ARM_MANTLE = 5;
const ARM_VAULT = 6;
const ARM_LAYER_COUNT = 7;
/** Spring frequency (rad/s) with which each layer blends [in, out]: short moves must arrive quickly. */
const ARM_LAYER_RESPONSE: ReadonlyArray<readonly [number, number]> = [
  [10, 13], // sprint
  [12, 12], // air
  [7, 11], // fall
  [17, 12], // slide
  [22, 13], // wall
  [30, 14], // mantle
  [42, 16], // vault: the whole move lasts a third of a second
];

function copyPose(out: ArmPose, from: Readonly<ArmPose>): void {
  out.sx = from.sx;
  out.sy = from.sy;
  out.depth = from.depth;
  out.yaw = from.yaw;
  out.pitch = from.pitch;
  out.twist = from.twist;
  out.extend = from.extend;
  out.curl = from.curl;
}

/** How much of the sprint pump the arms show at a speed: walking and plain running keep the view clear. */
function sprintEffort(speed: number): number {
  return MathUtils.smoothstep(speed, SPRINT_ARMS_MIN_SPEED, SPRINT_ARMS_FULL_SPEED);
}

function blendPose(out: ArmPose, toward: Readonly<ArmPose>, weight: number): void {
  out.sx += (toward.sx - out.sx) * weight;
  out.sy += (toward.sy - out.sy) * weight;
  out.depth += (toward.depth - out.depth) * weight;
  out.yaw += (toward.yaw - out.yaw) * weight;
  out.pitch += (toward.pitch - out.pitch) * weight;
  out.twist += (toward.twist - out.twist) * weight;
  out.extend += (toward.extend - out.extend) * weight;
  out.curl += (toward.curl - out.curl) * weight;
}

/** Shortest signed rotation from `from` to `to`, in -PI..PI. */
function angleDelta(from: number, to: number): number {
  return MathUtils.euclideanModulo(to - from + Math.PI, TWO_PI) - Math.PI;
}

// ---------------------------------------------------------------------------------------
// Geometry: every piece is a painted primitive; pieces that move together are merged, and
// all visible pieces share one vertex-coloured material per scene.
// ---------------------------------------------------------------------------------------

/**
 * Gives a primitive one flat colour and strips what the shared material does not need.
 * With `undersideHex` the faces that point down (as the primitive was built, before it is
 * turned into place) get that colour instead: the grip side of a glove.
 */
function paint(geometry: BufferGeometry, hex: number, undersideHex = hex): BufferGeometry {
  const painted = geometry.index ? geometry.toNonIndexed() : geometry;
  if (painted !== geometry) geometry.dispose();
  painted.deleteAttribute('uv');
  const color = new Color(hex);
  const underside = new Color(undersideHex);
  const normal = painted.getAttribute('normal');
  const vertexCount = painted.getAttribute('position').count;
  const colors = new Float32Array(vertexCount * 3);
  for (let i = 0; i < vertexCount; i++) (normal.getY(i) < -0.5 ? underside : color).toArray(colors, i * 3);
  painted.setAttribute('color', new BufferAttribute(colors, 3));
  return painted;
}

/**
 * Darkens the faces of a painted piece the more they look sideways. On the side away from
 * the sun every face of a leg gets the same light from the sky, and the leg would be a flat
 * cut-out; this leaves it its roundness.
 */
function shadeFlanks(geometry: BufferGeometry, strength: number): BufferGeometry {
  const normal = geometry.getAttribute('normal');
  const color = geometry.getAttribute('color');
  for (let i = 0; i < color.count; i++) {
    const shade = 1 - strength * Math.abs(normal.getX(i));
    color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade);
  }
  return geometry;
}

function merge(parts: BufferGeometry[]): BufferGeometry {
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

/** Tapered eight-sided limb along -Z: `startRadius` at the origin, `endRadius` at z = -length. */
function limb(startRadius: number, endRadius: number, length: number, flatten = 1): BufferGeometry {
  const sides = 8;
  // The half-step twist puts a flat facet, not a ridge, on top.
  const geometry = new CylinderGeometry(endRadius, startRadius, length, sides, 1, false, Math.PI / sides);
  geometry.translate(0, length / 2, 0);
  geometry.scale(1, 1, flatten);
  geometry.rotateX(-Math.PI / 2);
  return geometry;
}

/** Box from the origin to z = -length whose far end can be narrower or wider than its near end. */
function block(width: number, thickness: number, length: number, farScaleX = 1, farScaleY = 1): BufferGeometry {
  const geometry = new BoxGeometry(width, thickness, length);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    if (position.getZ(i) < 0) position.setXY(i, position.getX(i) * farScaleX, position.getY(i) * farScaleY);
  }
  geometry.translate(0, 0, -length / 2);
  return geometry;
}

type ArmGeometry = {
  upperArm: BufferGeometry;
  forearm: BufferGeometry;
  hand: BufferGeometry;
  thumb: BufferGeometry;
  fingers: BufferGeometry;
  fingertips: BufferGeometry;
};

/**
 * The four fingers of the right hand, from the index (next to the thumb) to the little
 * finger: how wide each is, how long its outer segment is, and how far it hangs below its
 * neighbour at rest (radians at the knuckle). They touch along their whole length, so the
 * hand reads as one glove; the step from one finger to the next is what tells them apart.
 */
const FINGERS: ReadonlyArray<{ width: number; outerLength: number; restCurl: number }> = [
  { width: 0.0205, outerLength: 0.041, restCurl: 0 },
  { width: 0.0215, outerLength: 0.047, restCurl: 0.05 },
  { width: 0.0205, outerLength: 0.042, restCurl: 0.11 },
  { width: 0.018, outerLength: 0.031, restCurl: 0.19 },
];
/** The outer segments are bent a little further than the inner ones: a hand at rest is cupped. */
const FINGER_OUTER_REST_CURL = 0.12;

/**
 * Right arm in a long sleeve and a glove, modelled pointing into the screen (-Z) with the
 * palm down, so the thumb is on the -X side. Upper arm: unit length, stretched at runtime
 * between shoulder and elbow.
 */
function createArmGeometry(): ArmGeometry {
  const upperArm = paint(limb(0.06, 0.05, 1), SLEEVE);

  // The sleeve ends in a ribbed cuff just short of the wrist; the glove's strap fills it.
  const sleeveLength = FOREARM_LENGTH - 0.012;
  const cuffLength = 0.03;
  const forearm = merge([
    paint(limb(0.047, 0.033, sleeveLength, 0.8), SLEEVE),
    // A faceted ball hides the notch where forearm and upper arm meet at an angle.
    paint(new IcosahedronGeometry(0.049, 1), SLEEVE),
    paint(limb(0.0365, 0.036, cuffLength, 0.8).translate(0, 0, -(sleeveLength - cuffLength)), SLEEVE_CUFF),
  ]);

  const hand = merge([
    // The strap sits on the wrist joint itself, so it closes the gap however the hand is bent.
    paint(limb(0.033, 0.032, 0.036, 0.7).translate(0, 0, 0.016), WRIST_STRAP),
    paint(block(0.064, 0.035, PALM_LENGTH, 1.33, 0.83), GLOVE, GLOVE_GRIP),
    // A padded band over the knuckles: the one detail that says "glove" from any distance.
    paint(block(0.08, 0.006, 0.026, 1.02, 0.7).translate(0.001, 0.0125, -(PALM_LENGTH - 0.024)), GLOVE_TRIM),
  ]);

  // Thumb: two segments on a hinge of their own (see THUMB_ROOT), the outer one turned
  // back toward the fingers so the thumb curves around whatever the hand holds.
  const thumb = merge([
    paint(block(0.026, 0.024, THUMB_BASE_LENGTH, 0.84, 0.84), GLOVE),
    paint(
      block(0.0215, 0.02, 0.034, 0.8, 0.72)
        .rotateX(-0.1)
        .rotateY(-0.4)
        .translate(0, 0, -THUMB_BASE_LENGTH * 0.92),
      GLOVE,
    ),
  ]);

  const innerSegments: BufferGeometry[] = [];
  const outerSegments: BufferGeometry[] = [];
  const handWidth = FINGERS.reduce((sum, finger) => sum + finger.width, 0);
  let edge = 0.001 - handWidth / 2;
  for (const finger of FINGERS) {
    const x = edge + finger.width / 2;
    edge += finger.width;
    // Inner segments hinge on the knuckle line, which is the origin of their mesh.
    innerSegments.push(
      paint(block(finger.width - 0.0006, 0.0195, FINGER_BASE_LENGTH + 0.004, 0.96, 0.93), GLOVE)
        .rotateX(-finger.restCurl)
        .translate(x, 0, 0.002),
    );
    // The fingertip mesh hinges where a straight inner segment would end; each outer
    // segment starts where its own, slightly drooping, inner segment really does.
    const droop = Math.sin(finger.restCurl) * FINGER_BASE_LENGTH;
    const shortfall = (1 - Math.cos(finger.restCurl)) * FINGER_BASE_LENGTH;
    outerSegments.push(
      paint(block(finger.width - 0.0014, 0.0182, finger.outerLength, 0.8, 0.7), GLOVE)
        .rotateX(-(finger.restCurl + FINGER_OUTER_REST_CURL))
        .translate(x, -droop, shortfall),
    );
  }

  return { upperArm, forearm, hand, thumb, fingers: merge(innerSegments), fingertips: merge(outerSegments) };
}

type BodyGeometry = {
  /** Hips and the hem of the shirt: the highest part of the body that is ever drawn. */
  waist: BufferGeometry;
  thigh: BufferGeometry;
  shin: BufferGeometry;
  shoe: BufferGeometry;
  // The shadow figure: never seen, it only casts the runner's shadow.
  shadowTrunk: BufferGeometry;
  shadowArm: BufferGeometry;
  shadowThigh: BufferGeometry;
  shadowShin: BufferGeometry;
};

/** Eight-sided section of the trunk between two heights, `depthRatio` times as deep as it is wide. */
function trunk(bottomRadius: number, topRadius: number, bottom: number, top: number, depthRatio: number): BufferGeometry {
  const sides = 8;
  const geometry = new CylinderGeometry(topRadius, bottomRadius, top - bottom, sides, 1, false, Math.PI / sides);
  geometry.scale(1, 1, depthRatio);
  geometry.translate(0, (bottom + top) / 2, 0);
  return geometry;
}

/**
 * Box on a flat bottom that runs from z = nearZ to z = farZ (toward -Z) and changes its width
 * and the height of its top along the way: the pieces of a shoe.
 */
function wedge(
  nearZ: number,
  farZ: number,
  nearWidth: number,
  farWidth: number,
  bottom: number,
  nearTop: number,
  farTop: number,
): BufferGeometry {
  const geometry = new BoxGeometry(1, 1, 1);
  const position = geometry.getAttribute('position');
  for (let i = 0; i < position.count; i++) {
    const far = position.getZ(i) < 0;
    position.setXYZ(
      i,
      position.getX(i) * (far ? farWidth : nearWidth),
      position.getY(i) > 0 ? (far ? farTop : nearTop) : bottom,
      far ? farZ : nearZ,
    );
  }
  return geometry;
}

function createBodyGeometry(): BodyGeometry {
  // Origin at the hip joints. The trunk is modelled up to the hem of the top and no further:
  // a chest would lie across the bottom of the frame as a featureless slab. Its flat top is
  // never seen, because the hips keep it below the frame's edge (see `hipRetreat`).
  const beltBottom = 0.07;
  const beltTop = 0.1;
  const waist = shadeFlanks(
    merge([
      paint(trunk(0.15, PELVIS_HALF_WIDTH - 0.006, -0.1, beltBottom, PELVIS_DEPTH_RATIO), TROUSERS),
      paint(trunk(PELVIS_HALF_WIDTH - 0.003, PELVIS_HALF_WIDTH - 0.003, beltBottom, beltTop, PELVIS_DEPTH_RATIO), BELT),
      paint(trunk(PELVIS_HALF_WIDTH, PELVIS_HALF_WIDTH - 0.004, beltTop, WAIST_HEIGHT, PELVIS_DEPTH_RATIO), TOP_HEM),
    ]),
    LIMB_FLANK_SHADE,
  );

  // Legs hang along -Y from their joint. The thighs all but meet at the top. The shin carries
  // the knee, a faceted ball that hides the notch where the two bones meet at an angle, and
  // the cuff of the trouser leg.
  const thigh = shadeFlanks(
    paint(limb(THIGH_RADIUS, KNEE_RADIUS, THIGH_LENGTH).rotateX(-Math.PI / 2), TROUSERS),
    LIMB_FLANK_SHADE,
  );
  const cuffLength = 0.05;
  const shin = shadeFlanks(
    merge([
      paint(limb(KNEE_RADIUS - 0.002, 0.04, SHIN_LENGTH).rotateX(-Math.PI / 2), TROUSERS),
      paint(new IcosahedronGeometry(KNEE_RADIUS + 0.001, 1), TROUSERS),
      paint(
        limb(0.046, 0.045, cuffLength)
          .rotateX(-Math.PI / 2)
          .translate(0, -(SHIN_LENGTH - SHOE_COLLAR_HEIGHT - cuffLength), 0),
        TROUSER_CUFF,
      ),
    ]),
    LIMB_FLANK_SHADE,
  );

  // Shoe: origin at the ankle, toe toward -Z, sole resting ANKLE_HEIGHT below the joint. From
  // above a shoe is all outline, so the outline is drawn in short straight runs: a rounded
  // heel, the foot widening to its ball, and a toe that closes to a blunt tip. Two boxes end
  // to end would read as exactly that.
  const soleBottom = -ANKLE_HEIGHT;
  const soleTop = soleBottom + 0.03;
  const upperBottom = soleTop - 0.004;
  const shoe = merge([
    // The sole: its rim shows all round the upper from above.
    paint(wedge(0.095, 0.066, 0.062, 0.098, soleBottom, soleTop, soleTop), SHOE_SOLE),
    paint(wedge(0.066, -0.11, 0.098, 0.136, soleBottom, soleTop, soleTop), SHOE_SOLE),
    paint(wedge(-0.11, -0.19, 0.136, 0.124, soleBottom, soleTop, soleTop), SHOE_SOLE),
    paint(wedge(-0.19, -0.226, 0.124, 0.094, soleBottom, soleTop, soleTop - 0.003), SHOE_SOLE),
    paint(wedge(-0.226, -0.24, 0.094, 0.05, soleBottom, soleTop - 0.003, soleTop - 0.006), SHOE_SOLE),
    // The upper: a heel cup with the collar the shin stands in, the instep sloping down
    // from it into the toe box, and a short rubber cap over the toes.
    paint(wedge(0.084, 0.056, 0.048, 0.082, upperBottom, SHOE_COLLAR_HEIGHT + 0.008, SHOE_COLLAR_HEIGHT), SHOE),
    paint(wedge(0.056, -0.03, 0.082, 0.106, upperBottom, SHOE_COLLAR_HEIGHT, 0.03), SHOE),
    paint(wedge(-0.03, -0.14, 0.106, 0.112, upperBottom, 0.03, -0.004), SHOE),
    paint(wedge(-0.14, -0.186, 0.112, 0.106, upperBottom, -0.004, -0.014), SHOE),
    paint(wedge(-0.186, -0.216, 0.106, 0.08, upperBottom, -0.014, -0.022), SHOE_TOE_CAP),
    paint(wedge(-0.216, -0.229, 0.08, 0.042, upperBottom, -0.022, -0.028), SHOE_TOE_CAP),
    // The lace panel lies on the instep; its tongue stands up in front of the shin.
    paint(wedge(-0.05, -0.136, 0.048, 0.04, soleTop, 0.03, 0.001), SHOE_LACES),
    paint(wedge(-0.036, -0.062, 0.054, 0.05, soleTop, 0.05, 0.03), SHOE_LACES),
  ]);

  // --- the shadow figure: coarse on purpose, a shadow-map texel is about 5 cm on the roof ---

  // Torso from the hips (origin) up to the chest, with shoulders, neck and head on top.
  const torso = new BoxGeometry(1, SHADOW_TORSO_LENGTH, 1);
  const torsoPosition = torso.getAttribute('position');
  for (let i = 0; i < torsoPosition.count; i++) {
    const top = torsoPosition.getY(i) > 0;
    torsoPosition.setX(i, torsoPosition.getX(i) * (top ? 0.4 : 0.3));
    torsoPosition.setZ(i, torsoPosition.getZ(i) * (top ? 0.21 : 0.18));
  }
  const shadowTrunk = merge([
    torso.translate(0, SHADOW_TORSO_LENGTH / 2, 0),
    new BoxGeometry(0.44, 0.2, 0.2).translate(0, SHADOW_TORSO_LENGTH + 0.1, 0),
    new BoxGeometry(0.11, 0.1, 0.11).translate(0, SHADOW_TORSO_LENGTH + 0.23, -0.02),
    new BoxGeometry(0.19, 0.23, 0.21).translate(0, SHADOW_TORSO_LENGTH + 0.37, -0.04),
  ]);
  // A runner's bent arm, pivoting at the shoulder.
  const shadowArm = merge([
    new BoxGeometry(0.085, 0.3, 0.09).translate(0, -0.15, 0),
    new BoxGeometry(0.075, 0.075, 0.28).translate(0, -0.3, -0.125),
  ]);
  // Legs: the same limbs as the drawn ones but wider (see SHADOW_LEG_WIDTH); the shin carries the foot.
  const shadowThigh = limb(0.082 * SHADOW_LEG_WIDTH, KNEE_RADIUS * SHADOW_LEG_WIDTH, THIGH_LENGTH).rotateX(
    -Math.PI / 2,
  );
  const shadowShin = merge([
    limb(KNEE_RADIUS * SHADOW_LEG_WIDTH, 0.04 * SHADOW_LEG_WIDTH, SHIN_LENGTH).rotateX(-Math.PI / 2),
    new BoxGeometry(0.15, 0.11, 0.3).translate(0, -SHIN_LENGTH - 0.015, -0.07),
  ]);

  return { waist, thigh, shin, shoe, shadowTrunk, shadowArm, shadowThigh, shadowShin };
}

// ---------------------------------------------------------------------------------------
// Rigs
// ---------------------------------------------------------------------------------------

/** One first-person arm in camera space. The left arm is the same rig mirrored in X. */
class ArmRig {
  readonly root = new Group();
  readonly pose: ArmPose = { ...REST_POSE };
  readonly layerWeights: DampedSpring[] = [];

  private readonly upperArm: Mesh;
  private readonly forearm: Mesh;
  private readonly hand: Mesh;
  private readonly thumb: Mesh;
  private readonly fingers: Mesh;
  private readonly fingertips: Mesh;

  constructor(geometry: ArmGeometry, material: Material, mirrored: boolean) {
    this.upperArm = new Mesh(geometry.upperArm, material);
    this.forearm = new Mesh(geometry.forearm, material);
    this.hand = new Mesh(geometry.hand, material);
    this.thumb = new Mesh(geometry.thumb, material);
    this.fingers = new Mesh(geometry.fingers, material);
    this.fingertips = new Mesh(geometry.fingertips, material);

    this.upperArm.position.copy(SHOULDER);
    this.hand.position.z = -FOREARM_LENGTH;
    this.thumb.position.copy(THUMB_ROOT);
    this.thumb.rotation.order = 'YXZ';
    this.thumb.rotation.z = THUMB_ROLL;
    this.fingers.position.z = -PALM_LENGTH;
    this.fingertips.position.z = -FINGER_BASE_LENGTH;
    this.fingers.add(this.fingertips);
    this.hand.add(this.thumb, this.fingers);
    this.forearm.add(this.hand);
    this.root.add(this.upperArm, this.forearm);
    // The renderer flips the triangle winding for mirrored objects, so one set of
    // right-arm geometry serves both arms.
    if (mirrored) this.root.scale.x = -1;
    this.root.visible = false;

    for (let layer = 0; layer < ARM_LAYER_COUNT; layer++) {
      this.layerWeights.push(new DampedSpring(ARM_LAYER_RESPONSE[layer][0]));
    }
  }

  /** Places the meshes for the current `pose`. */
  apply(layoutAspect: number): void {
    const pose = this.pose;
    const halfHeight = VIEW_TAN_HALF_FOV * pose.depth;
    scratchWrist.set(pose.sx * halfHeight * layoutAspect, pose.sy * halfHeight, -pose.depth);

    this.forearm.quaternion.setFromEuler(scratchEuler.set(pose.pitch, pose.yaw, pose.twist, 'YXZ'));
    scratchVector.copy(FORWARD).applyQuaternion(this.forearm.quaternion);
    this.forearm.position.copy(scratchWrist).addScaledVector(scratchVector, -FOREARM_LENGTH);

    this.hand.rotation.x = pose.extend;
    this.fingers.rotation.x = -pose.curl * KNUCKLE_CURL;
    this.fingertips.rotation.x = -pose.curl * FINGERTIP_CURL;
    this.thumb.rotation.x = MathUtils.lerp(THUMB_OPEN_PITCH, THUMB_FIST_PITCH, pose.curl);
    this.thumb.rotation.y = MathUtils.lerp(THUMB_OPEN_YAW, THUMB_FIST_YAW, pose.curl);

    // The upper arm is a sleeve stretched from the fixed shoulder to wherever the elbow is,
    // so the forearm never ends in mid-air when the elbow comes into view.
    scratchVector.copy(this.forearm.position).sub(SHOULDER);
    const length = Math.max(scratchVector.length(), 1e-3);
    this.upperArm.scale.z = length;
    this.upperArm.quaternion.setFromUnitVectors(FORWARD, scratchVector.divideScalar(length));
  }

  reset(): void {
    for (const weight of this.layerWeights) weight.reset();
    copyPose(this.pose, REST_POSE);
    this.root.visible = false;
  }
}

/**
 * One leg in the body's own frame (feet at the origin, facing -Z), solved in the plane it
 * swings in. It exists twice: the meshes the player sees when looking down, and the wider
 * invisible limbs of the shadow figure, which follow the same joints.
 */
class LegRig {
  private readonly thigh: Mesh;
  private readonly shin: Mesh;
  private readonly foot: Mesh;
  private readonly shadowThigh: Mesh;
  private readonly shadowShin: Mesh;

  constructor(
    drawn: Group,
    shadowFigure: Group,
    geometry: BodyGeometry,
    material: Material,
    casterMaterial: Material,
    private readonly hipX: number,
  ) {
    this.thigh = new Mesh(geometry.thigh, material);
    this.shin = new Mesh(geometry.shin, material);
    this.foot = new Mesh(geometry.shoe, material);
    this.foot.name = 'shoe';
    // Turned about the vertical first, then tipped about the foot's own width.
    this.foot.rotation.order = 'YXZ';
    for (const mesh of [this.thigh, this.shin, this.foot]) {
      mesh.receiveShadow = true;
      drawn.add(mesh);
    }
    this.shadowThigh = new Mesh(geometry.shadowThigh, casterMaterial);
    this.shadowShin = new Mesh(geometry.shadowShin, casterMaterial);
    for (const mesh of [this.shadowThigh, this.shadowShin]) {
      mesh.castShadow = true;
      shadowFigure.add(mesh);
    }
  }

  /**
   * Two-bone IK: bends the knee forward so the ankle reaches (ankleY, ankleZ) from the hip.
   * Targets out of reach are pulled in along the hip-to-ankle line.
   */
  solve(hipY: number, hipZ: number, ankleY: number, ankleZ: number, footPitch: number, footYaw: number): void {
    let directionY = ankleY - hipY;
    let directionZ = ankleZ - hipZ;
    const wantedReach = Math.hypot(directionY, directionZ);
    if (wantedReach > 1e-5) {
      directionY /= wantedReach;
      directionZ /= wantedReach;
    } else {
      directionY = -1;
      directionZ = 0;
    }
    const reach = MathUtils.clamp(wantedReach, MIN_LEG_REACH, MAX_LEG_REACH);

    // Law of cosines: angle at the hip between the hip-to-ankle line and the thigh.
    const cosHip =
      (THIGH_LENGTH * THIGH_LENGTH + reach * reach - SHIN_LENGTH * SHIN_LENGTH) / (2 * THIGH_LENGTH * reach);
    const hipAngle = Math.acos(MathUtils.clamp(cosHip, -1, 1));
    // Rotating the line about +X by a positive angle swings it toward -Z: the knee goes forward.
    const cos = Math.cos(hipAngle);
    const sin = Math.sin(hipAngle);
    const thighY = directionY * cos - directionZ * sin;
    const thighZ = directionY * sin + directionZ * cos;

    const kneeY = hipY + thighY * THIGH_LENGTH;
    const kneeZ = hipZ + thighZ * THIGH_LENGTH;
    const footY = hipY + directionY * reach;
    const footZ = hipZ + directionZ * reach;

    // The limb meshes hang along -Y, so a rotation of `a` about X points them at (-cos a, -sin a) in (Y, Z).
    this.thigh.position.set(this.hipX, hipY, hipZ);
    this.thigh.rotation.x = Math.atan2(-thighZ, -thighY);
    this.shin.position.set(this.hipX, kneeY, kneeZ);
    this.shin.rotation.x = Math.atan2(kneeZ - footZ, kneeY - footY);
    this.foot.position.set(this.hipX, footY, footZ);
    this.foot.rotation.set(footPitch, footYaw, 0);

    this.shadowThigh.position.copy(this.thigh.position);
    this.shadowThigh.rotation.x = this.thigh.rotation.x;
    this.shadowShin.position.copy(this.shin.position);
    this.shadowShin.rotation.x = this.shin.rotation.x;
  }
}

// ---------------------------------------------------------------------------------------

export class PlayerBody {
  /** Arms. Render with `viewCamera` after the world, with the depth buffer cleared. */
  readonly viewScene = new Scene();
  readonly viewCamera: PerspectiveCamera;
  /** Legs, feet and the shadow caster. Add to the world scene. */
  readonly worldGroup = new Group();

  private readonly armGeometry = createArmGeometry();
  private readonly bodyGeometry = createBodyGeometry();
  private readonly armMaterial = new MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false });
  /**
   * Hips, legs and shoes. They are not drawn at all while the player looks ahead; looking
   * down fades them in (no sorting, no popping). The fade is alpha-to-coverage: of the samples
   * the antialiased frame keeps per pixel, the legs take as many as their opacity asks for,
   * which shows as an even ghost of them. Hashed alpha, the usual way, dissolves them in a
   * pepper of single pixels instead, and a frame caught in the middle of it reads as noise
   * on the trousers. It remains the fallback for a frame without samples (see `chooseDissolve`).
   */
  private readonly bodyMaterial = new MeshLambertMaterial({
    vertexColors: true,
    flatShading: true,
    alphaToCoverage: true,
    emissive: PALETTE.groundLight,
    emissiveIntensity: ROOF_BOUNCE,
  });
  /** Whether the way the legs fade has been matched to the frame they are drawn into. */
  private dissolveChosen = false;
  /**
   * The shadow figure. It writes neither colour nor depth, so it never shows up in the view
   * (the eye sits inside its head), but it is rendered into the sun's shadow map like any
   * other caster: the runner's shadow moves across the roof with every stride.
   */
  private readonly casterMaterial = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });

  private readonly sunLight = new DirectionalLight(PALETTE.sunLight, SUN_INTENSITY);
  private readonly skyLight = new HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, SKY_INTENSITY * ARM_FILL);
  private readonly sunDirection = DEFAULT_SUN_DIRECTION.clone();
  /** The sun's intensity in the open, and how much of it reaches the arms right now (0 = in shade, 1 = in the sun). */
  private sunIntensity = SUN_INTENSITY;
  private sunShare = 1;
  /** The scene whose lights the arm lights were last copied from. */
  private litLike: Object3D | null = null;

  private readonly armsRoot = new Group();
  /** [left, right] */
  private readonly arms: readonly [ArmRig, ArmRig];
  private readonly armTargets = new Float32Array(ARM_LAYER_COUNT);
  private readonly layerPose: ArmPose = { ...REST_POSE };
  /** The stride a vault's hands swing into as they let go (see ARM_VAULT in `evaluateArmLayer`). */
  private readonly stridePose: ArmPose = { ...REST_POSE };
  private readonly swayX = new DampedSpring(LOOK_SWAY_RESPONSE);
  private readonly swayY = new DampedSpring(LOOK_SWAY_RESPONSE);
  private readonly armJolt = new DampedSpring(JOLT_RESPONSE, JOLT_DAMPING);

  private readonly bodyRoot = new Group();
  /** The runner below the neck, drawn and shadow-casting alike: steps aside when the view looks down past it. */
  private readonly figure = new Group();
  /** Everything of the body the player can see: hidden as a whole unless looking down. */
  private readonly drawnBody = new Group();
  private readonly waist: Mesh;
  private readonly shadowTrunk: Mesh;
  /** Shoulder line of the shadow figure: carries its arms. */
  private readonly chest = new Group();
  /** [left, right] */
  private readonly legs: readonly [LegRig, LegRig];
  private readonly shadowArms: readonly [Mesh, Mesh];
  private readonly strideBlend = new DampedSpring(LEG_BLEND_RESPONSE);
  private readonly tuckBlend = new DampedSpring(LEG_BLEND_RESPONSE);
  private readonly hangBlend = new DampedSpring(LEG_BLEND_RESPONSE);

  private reduceMotion = false;
  private layoutAspect = 16 / 9;
  private clock = 0;
  /** Progress of the latest vault / mantle, held after the move ends so the arms do not snap back while fading. */
  private vaultProgress = 0;
  private mantleProgress = 0;
  /** The simulation's stride phase at the moment the current frame shows (arm pump and legs follow it). */
  private stridePhase = 0;
  private legPhase = 0;
  private heading = 0;
  /** Whether the view is turned down far enough for the legs to be drawn, and how far they have faded in (0..1). */
  private lookingDown = false;
  private reveal = 0;
  private lastYaw = 0;
  private lastPitch = 0;
  /** False until the first update after a reset: there is no previous frame to measure against. */
  private tracking = false;

  /**
   * @param world the level's collision world: tells the arms whether they are in the sun
   */
  constructor(
    aspect: number,
    private readonly world: CollisionWorld,
  ) {
    this.viewCamera = new PerspectiveCamera(VIEW_FOV, aspect, VIEW_NEAR, VIEW_FAR);
    this.layoutAspect = MathUtils.clamp(aspect, MIN_LAYOUT_ASPECT, MAX_LAYOUT_ASPECT);

    // --- arms ---
    this.arms = [
      new ArmRig(this.armGeometry, this.armMaterial, true),
      new ArmRig(this.armGeometry, this.armMaterial, false),
    ];
    this.armsRoot.add(this.arms[0].root, this.arms[1].root);
    this.viewScene.add(this.armsRoot, this.sunLight, this.skyLight);

    // --- body ---
    this.bodyMaterial.onBeforeRender = (renderer) => this.chooseDissolve(renderer);
    this.waist = new Mesh(this.bodyGeometry.waist, this.bodyMaterial);
    this.waist.name = 'waist';
    this.waist.receiveShadow = true;
    this.drawnBody.add(this.waist);
    this.drawnBody.visible = false;

    const shadowFigure = new Group();
    this.shadowTrunk = new Mesh(this.bodyGeometry.shadowTrunk, this.casterMaterial);
    this.shadowTrunk.castShadow = true;
    this.shadowArms = [
      new Mesh(this.bodyGeometry.shadowArm, this.casterMaterial),
      new Mesh(this.bodyGeometry.shadowArm, this.casterMaterial),
    ];
    this.shadowArms.forEach((arm, index) => {
      arm.castShadow = true;
      arm.position.set(index === 0 ? -0.255 : 0.255, 0.16, 0);
    });
    this.chest.add(this.shadowArms[0], this.shadowArms[1]);
    shadowFigure.add(this.shadowTrunk, this.chest);

    this.legs = [-HIP_HALF_WIDTH, HIP_HALF_WIDTH].map(
      (hipX) =>
        new LegRig(this.drawnBody, shadowFigure, this.bodyGeometry, this.bodyMaterial, this.casterMaterial, hipX),
    ) as [LegRig, LegRig];
    this.figure.add(this.drawnBody, shadowFigure);
    this.bodyRoot.add(this.figure);
    this.worldGroup.add(this.bodyRoot);
  }

  /** Calmer arms: a smaller sprint pump, no look sway, no jolts, no flailing. */
  setReduceMotion(reduce: boolean): void {
    this.reduceMotion = reduce;
  }

  setAspect(aspect: number): void {
    if (!(aspect > 0)) return;
    this.viewCamera.aspect = aspect;
    this.viewCamera.updateProjectionMatrix();
    this.layoutAspect = MathUtils.clamp(aspect, MIN_LAYOUT_ASPECT, MAX_LAYOUT_ASPECT);
  }

  /** Hidden while in menus / cinematic cameras (the shadow goes with it). */
  setVisible(visible: boolean): void {
    this.armsRoot.visible = visible;
    this.bodyRoot.visible = visible;
  }

  /**
   * Lights the arms like the world: copies colour and intensity of the world's sun and sky
   * lights, and the sun's direction. Calling it is optional: the body does it by itself with
   * the lights it finds next to `worldGroup` in the scene (see `adoptSceneLights`).
   */
  matchLighting(sun: DirectionalLight, sky: HemisphereLight): void {
    this.sunLight.color.copy(sun.color);
    this.sunIntensity = sun.intensity;
    this.skyLight.color.copy(sky.color);
    this.skyLight.groundColor.copy(sky.groundColor);
    this.skyLight.intensity = sky.intensity * ARM_FILL;
    scratchVector.copy(sun.position).sub(sun.target.position);
    if (scratchVector.lengthSq() > 1e-8) this.sunDirection.copy(scratchVector).normalize();
  }

  /**
   * The arms have lights of their own, which must agree with the world's or the hands would
   * sit in a different exposure than the roofs around them. Once per scene the body is put
   * in, it looks for the sun and the sky light among its siblings and copies them, so the
   * two stay in step when the world lighting is retuned.
   */
  private adoptSceneLights(): void {
    const scene = this.worldGroup.parent;
    if (scene === this.litLike) return;
    this.litLike = scene;
    if (!scene) return;
    let sun: DirectionalLight | null = null;
    let sky: HemisphereLight | null = null;
    for (const child of scene.children) {
      if (child instanceof DirectionalLight) sun ??= child;
      else if (child instanceof HemisphereLight) sky ??= child;
    }
    if (sun && sky) this.matchLighting(sun, sky);
  }

  handlePlayerEvent(event: PlayerEvent): void {
    if (this.reduceMotion) return;
    switch (event.type) {
      case 'land':
        this.armJolt.kick(-LANDING_ARM_DROP * MathUtils.clamp(event.impact / PLAYER.hardLandingSpeed, 0.15, 1));
        break;
      case 'jump':
        this.armJolt.kick(JUMP_ARM_LIFT);
        break;
      case 'bump':
        this.armJolt.kick(-BUMP_ARM_DROP);
        break;
      default:
        break;
    }
  }

  /**
   * Called once per rendered frame, after the first-person camera was updated.
   * @param worldCamera the first-person camera (read-only here)
   */
  update(
    dt: number,
    state: PlayerState,
    worldCamera: PerspectiveCamera,
    yaw: number,
    pitch: number,
    alpha: number,
  ): void {
    this.clock += dt;
    this.stridePhase = renderedStridePhase(state, alpha);
    // A vault that is over holds its last pose, the stride, whichever tick the last frame of it showed.
    if (state.mode === 'vault') this.vaultProgress = state.actionProgress;
    else if (this.vaultProgress > 0) this.vaultProgress = 1;
    if (state.mode === 'mantle') this.mantleProgress = state.actionProgress;
    // The first frame in a new place (start, respawn) shows it as it is: nothing eases in.
    const arriving = !this.tracking;
    if (arriving) {
      this.heading = yaw;
      this.lastYaw = yaw;
      this.lastPitch = pitch;
      this.tracking = true;
    }

    this.adoptSceneLights();
    this.updateViewLights(dt, worldCamera, arriving);
    this.updateArms(dt, state, yaw, pitch);
    this.updateBody(dt, state, worldCamera, yaw, pitch, alpha);

    this.lastYaw = yaw;
    this.lastPitch = pitch;
  }

  reset(): void {
    for (const arm of this.arms) arm.reset();
    this.swayX.reset();
    this.swayY.reset();
    this.armJolt.reset();
    this.armsRoot.position.set(0, 0, 0);
    this.strideBlend.reset();
    this.tuckBlend.reset();
    this.hangBlend.reset();
    this.vaultProgress = 0;
    this.mantleProgress = 0;
    this.legPhase = 0;
    this.lookingDown = false;
    this.reveal = 0;
    this.drawnBody.visible = false;
    this.tracking = false;
  }

  dispose(): void {
    for (const geometry of Object.values(this.armGeometry)) geometry.dispose();
    for (const geometry of Object.values(this.bodyGeometry)) geometry.dispose();
    this.armMaterial.dispose();
    this.bodyMaterial.dispose();
    this.casterMaterial.dispose();
    this.sunLight.dispose();
    this.skyLight.dispose();
    this.viewScene.clear();
    this.worldGroup.clear();
  }

  // --- arms ---

  /**
   * The arm scene is expressed in camera space, so the world's sun and sky directions have
   * to be turned into that space every frame: the light on the hands then swings correctly
   * as the player looks around.
   */
  private updateViewLights(dt: number, worldCamera: PerspectiveCamera, arriving: boolean): void {
    scratchQuaternion.copy(worldCamera.quaternion).invert();
    this.sunLight.position.copy(this.sunDirection).applyQuaternion(scratchQuaternion);
    this.skyLight.position.set(0, 1, 0).applyQuaternion(scratchQuaternion);

    // The arms take no shadows (their scene has nothing in it to cast one), so under a duct
    // or behind a wall they would stay as bright as in the open, two lit shapes in a shaded
    // picture. The level is asked instead whether the sun reaches the runner's arms: a ray
    // toward it from the height of the hands, and one from the height of the elbows.
    const eye = worldCamera.position;
    const sun = this.sunDirection;
    let reached = 0;
    for (const below of SUN_PROBE_DEPTHS) {
      if (!this.world.raycast(eye.x, eye.y - below, eye.z, sun.x, sun.y, sun.z, SUN_PROBE_REACH)) reached++;
    }
    const share = reached / SUN_PROBE_DEPTHS.length;
    this.sunShare = arriving ? share : MathUtils.damp(this.sunShare, share, SUN_FADE_RATE, dt);
    this.sunLight.intensity = this.sunIntensity * this.sunShare;
  }

  private updateArms(dt: number, state: PlayerState, yaw: number, pitch: number): void {
    // Secondary motion: the arms trail slightly behind quick mouse looks and jolt on impacts.
    let swayTargetX = 0;
    let swayTargetY = 0;
    if (!this.reduceMotion && dt > 1e-5) {
      // Turning left (positive yaw rate) leaves the arms behind on the right, looking up leaves them low.
      const yawRate = angleDelta(this.lastYaw, yaw) / dt;
      const pitchRate = (pitch - this.lastPitch) / dt;
      swayTargetX = MathUtils.clamp(yawRate * LOOK_SWAY, -LOOK_SWAY_LIMIT, LOOK_SWAY_LIMIT);
      swayTargetY = MathUtils.clamp(-pitchRate * LOOK_SWAY, -LOOK_SWAY_LIMIT, LOOK_SWAY_LIMIT);
    }
    this.armsRoot.position.set(
      this.swayX.step(dt, swayTargetX),
      this.swayY.step(dt, swayTargetY) + this.armJolt.step(dt),
      0,
    );

    // During a wall run only the arm on the wall's side of the VIEW reaches out.
    let wallArm = 0;
    if (state.mode === 'wallrun') {
      const viewSide = wallSideInView(state, yaw);
      wallArm = Math.abs(viewSide) > 0.2 ? Math.sign(viewSide) : state.wallSide;
    }

    for (let index = 0; index < 2; index++) {
      const arm = this.arms[index];
      const side = index === 0 ? -1 : 1;
      this.chooseArmLayers(state, side, wallArm);

      copyPose(arm.pose, REST_POSE);
      let strongest = 0;
      for (let layer = 0; layer < ARM_LAYER_COUNT; layer++) {
        const spring = arm.layerWeights[layer];
        const target = this.armTargets[layer];
        const response = ARM_LAYER_RESPONSE[layer][target > spring.value ? 0 : 1];
        const weight = MathUtils.clamp(spring.step(dt, target, response), 0, 1);
        if (weight < 1e-4) continue;
        this.evaluateArmLayer(layer, side, state, this.layerPose);
        blendPose(arm.pose, this.layerPose, weight);
        strongest = Math.max(strongest, weight);
      }

      arm.root.visible = strongest > HIDDEN_WEIGHT;
      if (arm.root.visible) arm.apply(this.layoutAspect);
    }
  }

  /** Fills `armTargets` with how much each pose layer wants to be shown for one arm (`side`: -1 left, +1 right). */
  private chooseArmLayers(state: PlayerState, side: number, wallArm: number): void {
    const targets = this.armTargets;
    targets.fill(0);
    const effort = sprintEffort(state.speed);
    switch (state.mode) {
      case 'ground':
        if (state.grounded) targets[ARM_SPRINT] = effort;
        break;
      case 'air':
        if (state.airTime > FLAIL_MIN_AIR_TIME && state.velocity.y < -FLAIL_MIN_FALL_SPEED) targets[ARM_FALL] = 1;
        else targets[ARM_AIR] = effort;
        break;
      case 'slide':
        targets[ARM_SLIDE] = 1;
        break;
      case 'wallrun':
        if (side === wallArm) targets[ARM_WALL] = 1;
        else targets[ARM_AIR] = 0.85; // the free arm hangs low for balance
        break;
      case 'mantle':
        targets[ARM_MANTLE] = 1;
        break;
      case 'vault':
        targets[ARM_VAULT] = 1;
        // The stride the runner lands in stays ready underneath: the vault ends in that pose,
        // and as its own layer fades there is nothing to wait for.
        targets[ARM_SPRINT] = effort;
        break;
    }
  }

  /** Writes the (animated) pose of one layer for one arm into `out`. */
  private evaluateArmLayer(layer: number, side: number, state: PlayerState, out: ArmPose): void {
    const motion = this.reduceMotion ? 0 : 1;
    switch (layer) {
      case ARM_SPRINT: {
        // Opposite arm and leg move together: +1 = this hand is at the top of its pump.
        // The left leg swings forward at stride phase 0 (see updateBody), so the right hand peaks there.
        const swing = side * Math.cos(this.stridePhase);
        const travel = this.reduceMotion ? REDUCED_PUMP_TRAVEL : FULL_PUMP_TRAVEL;
        // A shallow forearm angle keeps the elbow in the corner of the frame, so the whole
        // forearm is seen driving forward rather than just a fist bobbing at the edge.
        out.sx = 0.8 - 0.02 * swing;
        out.sy = (this.reduceMotion ? -0.72 : -0.6) - travel * (1 - swing);
        out.depth = 0.56 + 0.07 * swing;
        out.yaw = 0.16;
        out.pitch = 0.32 + 0.16 * swing * motion;
        // A closed fist, knuckles up. The hand is far out to the side of the lens: rolled
        // thumb-up, as a runner carries it, the eye would meet it edge-on and see a lump.
        out.twist = -0.1;
        out.extend = 0.08;
        out.curl = 0.96;
        break;
      }
      case ARM_AIR: {
        // Open hands held out low for balance: they float up while the body rises and sink as it falls.
        const lift = MathUtils.clamp(state.velocity.y / 9, -1, 1) * motion;
        out.sx = 0.84;
        out.sy = -0.8 + 0.08 * lift;
        out.depth = 0.54;
        out.yaw = -0.12;
        out.pitch = 0.16 + 0.12 * lift;
        // Palms down and turned a little outward: the backs of the hands face the eye.
        out.twist = 0.35;
        out.extend = 0.05;
        out.curl = 0.1;
        break;
      }
      case ARM_FALL: {
        // Slow, out-of-phase circles at the sides of the frame.
        const angle = this.clock * 8.5 + (side > 0 ? 0 : 2.1);
        out.sx = 0.86 + 0.03 * Math.cos(angle) * motion;
        out.sy = -0.42 + 0.14 * Math.sin(angle) * motion;
        out.depth = 0.56;
        out.yaw = -0.1;
        out.pitch = 0.95 + 0.2 * Math.sin(angle + 1) * motion;
        out.twist = 0.25;
        out.extend = 0.15;
        out.curl = 0.12;
        break;
      }
      case ARM_SLIDE: {
        // Low, wide and open-handed, hovering for balance.
        const wobble = Math.sin(this.clock * 5.3 + side) * 0.02 * motion;
        out.sx = 0.84;
        out.sy = -0.8 + wobble;
        out.depth = 0.5;
        out.yaw = -0.42;
        out.pitch = 0.08;
        out.twist = 0.35;
        out.extend = 0.1;
        out.curl = 0.1;
        break;
      }
      case ARM_WALL: {
        // The open hand lies flat on a plane parallel to the line of sight (the wall), fingers
        // pointing 50 degrees up from straight ahead, the back of the glove toward the eye.
        // The forearm reaches it from the body, 35 degrees out of that plane: these four
        // angles are that one configuration (the wrist bends back by exactly the 35 degrees).
        out.sx = 0.86;
        out.sy = -0.46;
        out.depth = 0.58;
        out.yaw = -0.83;
        out.pitch = 0.68;
        out.twist = 0.97;
        out.extend = 0.61;
        out.curl = 0.06;
        break;
      }
      case ARM_MANTLE: {
        // Hands hook over the ledge above, then travel down the sides of the frame as the
        // body rises past them, ending pressed down below the view.
        const pull = MathUtils.smoothstep(this.mantleProgress, 0.12, 0.92);
        out.sx = 0.8;
        out.sy = 0.3 - 1.95 * pull;
        out.depth = 0.58 - 0.05 * pull;
        out.yaw = 0.08;
        out.pitch = 1.3 - 1.75 * pull;
        out.twist = 0;
        out.extend = -0.45 + 1.05 * pull;
        out.curl = 0.4 - 0.25 * pull;
        break;
      }
      case ARM_VAULT: {
        // Both arms reach forward and the palms plant flat on the obstacle at the bottom of
        // the frame; then the body passes over them and they push off, down and back. The
        // forearms stay level, which keeps the elbows below the frame throughout.
        const push = MathUtils.smoothstep(this.vaultProgress, 0.4, 1);
        out.sx = 0.58 + 0.1 * push;
        out.sy = -0.9 - VAULT_PUSH_DROP * push;
        out.depth = 0.56 - 0.14 * push;
        out.yaw = 0.2;
        out.pitch = -0.2 - 0.25 * push;
        out.twist = 0.2;
        out.extend = 0.5 + 0.3 * push;
        out.curl = 0.05;
        // The hands let go while they can still be seen and swing straight into the stride
        // the runner lands in. Pushed out of the frame instead, the arms would be missing
        // for a third of a second after every vault.
        const release = sprintEffort(state.speed) * MathUtils.smoothstep(this.vaultProgress, VAULT_RELEASE_START, 1);
        if (release > 0) {
          this.evaluateArmLayer(ARM_SPRINT, side, state, this.stridePose);
          blendPose(out, this.stridePose, release);
        }
        break;
      }
    }
  }

  // --- body in the world ---

  /**
   * Alpha-to-coverage needs a multisampled frame. Where the browser gave the canvas none it
   * does nothing at all and the legs would pop in at full strength, so there they dissolve
   * through hashed alpha. Asked once, the first time the legs are about to be drawn.
   */
  private chooseDissolve(renderer: WebGLRenderer): void {
    if (this.dissolveChosen) return;
    this.dissolveChosen = true;
    if (renderer.getContextAttributes().antialias) return;
    this.bodyMaterial.alphaToCoverage = false;
    this.bodyMaterial.alphaHash = true;
    this.bodyMaterial.needsUpdate = true;
  }

  private updateBody(
    dt: number,
    state: PlayerState,
    worldCamera: PerspectiveCamera,
    yaw: number,
    pitch: number,
    alpha: number,
  ): void {
    const { mode } = state;
    this.bodyRoot.position.lerpVectors(state.prevPosition, state.position, alpha);
    // The height the view really has above the feet, not the simulated eye height: the view
    // eases into and out of a slide on its own time, and the trunk must stay below the lens.
    const eyeHeight = worldCamera.position.y - this.bodyRoot.position.y;

    // The body faces where the player looks, except in a slide or on a wall, where it is
    // committed to its direction of travel while the head is free to look around.
    const committed = (mode === 'slide' || mode === 'wallrun') && state.speed > 1.5;
    const headingTarget = committed ? Math.atan2(-state.velocity.x, -state.velocity.z) : yaw;
    this.heading += angleDelta(this.heading, headingTarget) * (1 - Math.exp(-HEADING_RESPONSE * dt));
    this.bodyRoot.rotation.y = this.heading;

    // How far the simulation has lowered the eye toward slide height. Driving the low pose
    // from the eye itself keeps the torso under the camera through every transition.
    const lowered = MathUtils.smoothstep(
      (PLAYER.standEyeHeight - eyeHeight) / (PLAYER.standEyeHeight - PLAYER.slideEyeHeight),
      0,
      1,
    );
    const upright = 1 - lowered;
    const stride = MathUtils.clamp(
      this.strideBlend.step(dt, mode === 'ground' || mode === 'wallrun' ? 1 : 0),
      0,
      1,
    );
    const tuck = MathUtils.clamp(this.tuckBlend.step(dt, mode === 'air' || mode === 'vault' ? 1 : 0), 0, 1);
    const hang = MathUtils.clamp(this.hangBlend.step(dt, mode === 'mantle' ? 1 : 0), 0, 1);

    // Leg cycle: locked to the simulation's stride phase, which keeps advancing on the ground
    // and on a wall (so feet and footstep sounds agree) and holds its value everywhere else.
    if (mode === 'ground' || mode === 'wallrun') this.legPhase = this.stridePhase;
    const effort = Math.min(state.speed / PLAYER.sprintSpeed, 1.15) * stride * upright;
    const standing = stride * upright * (1 - MathUtils.smoothstep(state.speed, 0, REST_MAX_SPEED));

    // --- hips and torso ---
    const restHipY = MathUtils.lerp(HIP_HEIGHT, SLIDE_HIP_HEIGHT, lowered);
    const restHipZ = MathUtils.lerp(BODY_SETBACK + RUN_LEAN_SETBACK * effort, -SLIDE_HIP_FORWARD, lowered);
    const pelvisTilt = SLIDE_PELVIS_TILT * lowered;
    // The view is free to turn away from the way the body faces (slide, wall run).
    const turned = angleDelta(this.heading, yaw);
    const facing = Math.cos(turned);
    // On their feet the runner bends at the hips: the feet stay this far in front of them,
    // and the hips come down as far as the legs then need to reach the ground.
    const bend =
      (1 - FEET_FOLLOW) *
      stride *
      upright *
      Math.max(facing, 0) *
      this.hipRetreat(worldCamera, eyeHeight, restHipY, restHipZ, pelvisTilt, turned);
    const legSpan = Math.sqrt(MAX_LEG_REACH * MAX_LEG_REACH - (bend + REST_STAGGER) ** 2);
    const hipY = Math.min(restHipY, ANKLE_HEIGHT + legSpan);
    // The hips step back for the trunk, and further for legs that are stretched out ahead
    // (a slide, the crossing of a vault) when the view looks down at them.
    const retreat = Math.max(
      this.hipRetreat(worldCamera, eyeHeight, hipY, restHipZ, pelvisTilt, turned),
      lowered * this.sitBack(worldCamera, eyeHeight, (SLIDE_TOE_AHEAD - restHipZ) * facing),
    );
    const hipZ = restHipZ + retreat * facing;
    // What the retreat has of sideways, the whole figure takes: its legs only swing fore and aft.
    this.figure.position.x = retreat * Math.sin(turned);

    const chestY = Math.max(eyeHeight - CHEST_BELOW_EYE, hipY + 0.1);
    const chestZ = MathUtils.lerp(BODY_SETBACK, SLIDE_CHEST_SETBACK, lowered) + CHEST_FOLLOW * retreat * facing;
    // The trunk meshes point up (+Y); leaning them by `a` about X points them at (cos a, sin a) in (Y, Z).
    const lean = Math.atan2(chestZ - hipZ, chestY - hipY);
    this.waist.position.set(0, hipY, hipZ);
    this.waist.rotation.x = pelvisTilt;
    // The shadow figure's trunk is stretched so its shoulders stay under the eye at any height.
    this.shadowTrunk.position.set(0, hipY, hipZ);
    this.shadowTrunk.rotation.x = lean;
    this.shadowTrunk.scale.y = Math.hypot(chestY - hipY, chestZ - hipZ) / SHADOW_TORSO_LENGTH;
    this.chest.position.set(0, chestY, chestZ);
    this.chest.rotation.x = lean;

    // --- legs ---
    // In the air the knees come up while rising and the legs reach down again before landing.
    const tuckDepth = mode === 'vault' ? 1 : MathUtils.clamp(0.55 + state.velocity.y * 0.05, 0.2, 1);
    // Late in a mantle the leading knee comes up onto the ledge.
    const kneeUp = hang * MathUtils.smoothstep(this.mantleProgress, 0.55, 1);
    for (let index = 0; index < 2; index++) {
      const leading = index === 0;
      const phase = this.legPhase + (leading ? 0 : Math.PI);
      const cos = Math.cos(phase);
      const sin = Math.sin(phase);

      // Ground stride: the foot lands ahead at phase 0, travels back on the ground until PI,
      // then lifts and swings forward again. At a standstill the feet rest a little apart.
      let ankleY = ANKLE_HEIGHT + STRIDE_LIFT * effort * Math.max(0, -sin);
      let ankleZ =
        hipZ - bend - STRIDE_REACH * effort * (cos + 0.1) + standing * (leading ? -REST_STAGGER : REST_STAGGER);
      let footPitch = effort * (-0.2 + 0.4 * cos + 0.2 * sin);

      // Hanging from a ledge: legs straight, toes dropped.
      ankleY = MathUtils.lerp(ankleY, ANKLE_HEIGHT, hang);
      ankleZ = MathUtils.lerp(ankleZ, hipZ + (leading ? -0.03 : 0.04), hang);
      footPitch = MathUtils.lerp(footPitch, -0.5, hang);

      // In the air the legs are braced for the ground: feet a little ahead of the hips, knees
      // soft. Seen from above that shows shins and shoes, where legs hanging straight down
      // would hide everything below the thighs.
      ankleY = MathUtils.lerp(ankleY, AIR_FOOT_HEIGHT, tuck);
      ankleZ = MathUtils.lerp(ankleZ, hipZ - (leading ? 0.24 : 0.13), tuck);
      footPitch = MathUtils.lerp(footPitch, -0.15, tuck);

      // The stride of the take-off, held while the body still rises: one leg reaches ahead,
      // the other trails bent behind.
      const tucked = Math.max(tuck * tuckDepth, leading ? kneeUp : 0);
      ankleY = MathUtils.lerp(ankleY, leading ? 0.3 : 0.46, tucked);
      ankleZ = MathUtils.lerp(ankleZ, hipZ + (leading ? -0.52 : 0.3), tucked);
      footPitch = MathUtils.lerp(footPitch, leading ? -0.3 : -0.8, tucked);

      // Sliding: both legs out ahead, heels first, the leading knee a little bent.
      ankleY = MathUtils.lerp(ankleY, leading ? SLIDE_NEAR_ANKLE_HEIGHT : SLIDE_FAR_ANKLE_HEIGHT, lowered);
      ankleZ = MathUtils.lerp(ankleZ, hipZ - (leading ? SLIDE_NEAR_FOOT_AHEAD : SLIDE_FAR_FOOT_AHEAD), lowered);
      footPitch = MathUtils.lerp(footPitch, leading ? SLIDE_NEAR_FOOT_PITCH : SLIDE_FAR_FOOT_PITCH, lowered);

      // The left foot (index 0) turns out to the left, the right one to the right.
      const toeOut = standing * (leading ? REST_TOE_OUT : -REST_TOE_OUT);
      this.legs[index].solve(hipY, hipZ, ankleY, ankleZ, footPitch, toeOut);
    }

    // --- shadow-only arms: swing against the legs, reach in a vault or mantle, trail in a slide ---
    const armSwing = 0.75 * effort * Math.cos(this.legPhase);
    const reach = 1.5 * Math.max(hang, mode === 'vault' ? tuck : 0) - 0.9 * lowered + 0.2 * tuck;
    this.shadowArms[0].rotation.x = reach - armSwing;
    this.shadowArms[1].rotation.x = reach + armSwing;

    // --- visibility: only when looking down, and only while the hips have room to step back ---
    // With a wall right behind the runner (or beside them, on a wall run) the retreat would
    // put the hips inside it and the picture would show legs cut off by the wall.
    let walledIn = false;
    if (retreat > 0) {
      // The hips in the world: the body's frame is turned by `heading` about the vertical.
      const root = this.bodyRoot.position;
      const sin = Math.sin(this.heading);
      const cos = Math.cos(this.heading);
      const hipsX = root.x + this.figure.position.x * cos + hipZ * sin;
      const hipsZ = root.z - this.figure.position.x * sin + hipZ * cos;
      walledIn = this.world.overlapsBounds(
        hipsX - HIP_CORE,
        root.y + hipY,
        hipsZ - HIP_CORE,
        hipsX + HIP_CORE,
        root.y + hipY + WAIST_HEIGHT,
        hipsZ + HIP_CORE,
      );
    }
    if (-pitch < HIDE_PITCH || walledIn) this.lookingDown = false;
    else if (-pitch > REVEAL_PITCH) this.lookingDown = true;
    const fade = dt / REVEAL_TIME;
    this.reveal = MathUtils.clamp(this.reveal + (this.lookingDown ? fade : -fade), 0, 1);
    this.drawnBody.visible = this.reveal > 0;
    this.bodyMaterial.opacity = this.reveal;
  }

  /**
   * How far the hips have to step back from the lens, along the line of sight on the ground,
   * for the top of the drawn trunk to stay below the frame's bottom edge.
   *
   * @param hipY        height of the hip joints above the feet, before any retreat
   * @param hipZ        how far behind the body's origin they are, before any retreat
   * @param pelvisTilt  how far the trunk is tipped back (radians)
   * @param turned      how far the view is turned away from the way the body faces (radians)
   */
  private hipRetreat(
    worldCamera: PerspectiveCamera,
    eyeHeight: number,
    hipY: number,
    hipZ: number,
    pelvisTilt: number,
    turned: number,
  ): number {
    // The lowest ray of the frame points this far behind the vertical. The camera's own
    // pitch is used, not the player's: a landing dip or a vault tips the frame as well.
    const frameEdge = Math.max(
      -worldCamera.rotation.x + MathUtils.degToRad(worldCamera.fov / 2) - Math.PI / 2,
      MIN_FRAME_EDGE,
    );
    const slope = Math.tan(frameEdge);
    const topBelowLens = eyeHeight - (hipY + WAIST_HEIGHT * Math.cos(pelvisTilt));
    const topBehindOrigin = hipZ + WAIST_HEIGHT * Math.sin(pelvisTilt);
    // The rim of the trunk's top: how far it reaches toward the middle of the view (seen
    // from the side the trunk is wider than from the front), and, tipped back, how far its
    // edge is from the height of its centre.
    const halfDepth = PELVIS_HALF_WIDTH * PELVIS_DEPTH_RATIO;
    const rimReach = Math.hypot(PELVIS_HALF_WIDTH * Math.sin(turned), halfDepth * Math.cos(turned));
    const rimDrop = halfDepth * Math.sin(pelvisTilt);
    const needed = topBelowLens * slope + rimDrop * Math.abs(slope) + rimReach + HIP_RETREAT_MARGIN;
    return MathUtils.clamp(needed - topBehindOrigin * Math.cos(turned), 0, MAX_HIP_RETREAT);
  }

  /**
   * How far the hips have to step back from the lens, along the line of sight on the ground,
   * when the view looks down at legs that are stretched out ahead (a slide, the crossing of
   * a vault). Left where they are, such legs lead the lens by a metre and run up the middle
   * of the frame as two long tubes. Somebody who looks at their own legs there sits up over
   * them: the hips go back until the toes that reach furthest are `LOW_TOES_BELOW_CENTRE`
   * below the middle of the frame, and the picture is of shins and shoes in its lower half.
   *
   * @param toesAhead how far ahead of the lens those toes are before any retreat
   */
  private sitBack(worldCamera: PerspectiveCamera, eyeHeight: number, toesAhead: number): number {
    // The ray the toes are held on, as an angle below the horizon. The camera's own pitch
    // is used, as for the trunk (see `hipRetreat`).
    const ray = -worldCamera.rotation.x + LOW_TOES_BELOW_CENTRE;
    // A view at or above the horizon never comes down to the feet.
    if (ray <= 0) return 0;
    // Where that ray passes the height of the toes: far beyond any foot while the view is
    // nearly level, under the lens (and then behind it) as it turns straight down.
    const rayReach = (eyeHeight - SLIDE_TOE_HEIGHT) / Math.tan(ray);
    return MathUtils.clamp(toesAhead - rayReach, 0, MAX_SIT_BACK);
  }
}
