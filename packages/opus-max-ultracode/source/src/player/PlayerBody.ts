/**
 * Stylised first-person body: arms/hands view-model, world-space legs/feet and a shadow proxy.
 *
 * ARMS (`viewModel` scene)
 *   The core renders `viewModel` after the world with a cleared depth buffer, using the game camera.
 *   A rig group copies the camera's world transform every update, so arm poses are authored in
 *   camera space (metres, -Z forward, +Y up). The rig is additionally scaled on x/y by
 *   tan(fov / 2) / tan(VIEWMODEL_FOV / 2), which renders the arms exactly as a camera with a fixed
 *   VIEWMODEL_FOV would: the speed FOV kick (82 -> 96 deg) and the user's FOV setting never move or
 *   resize the hands on screen. Horizontal offsets are also rescaled by the aspect ratio so the hands
 *   stay anchored to the lower screen corners at 16:9, 16:10, 4:3 or 21:9.
 *
 *   Every move has a procedural pose per arm (wrist target, hand orientation, elbow pole, finger
 *   curl). Poses are blended with smoothed per-move weights and the elbow is solved with analytic
 *   two-bone IK, so transitions never pop and hands can follow any path.
 *
 *   Lighting: a sun light (setSunDirection) and a hemisphere light (setLighting copies the world
 *   preset), plus the world scene's own environment map, picked up from the scene the legs are
 *   added to. The arms are therefore lit exactly like world geometry of the same material. The
 *   view model has no shadow map, so the core reports how much sun reaches the runner
 *   (setSunVisibility): in a building's shadow the arms' sun, and the direct sun on the legs and
 *   jacket, drop to SHADE_SUN of full strength, leaving them lit by the sky like the shaded roof.
 *
 * LEGS (`legs`, world space)
 *   A small forward-kinematics rig (pelvis; hip, knee, ankle per leg) placed at the feet and yaw:
 *   run cycle from stridePhase with the pelvis height solved so the stance foot rests on the roof,
 *   tucked in the air, extended forward in a slide, pumping during wall-runs. A jacket torso hangs
 *   from just below and behind the eye down to the hips, so looking straight down shows a body
 *   instead of the cut top of a pair of legs. None of it casts or receives shadows.
 *
 * SHADOW PROXY (`shadowProxy`, world space)
 *   Capsules that share the legs' pose plus a torso, head and swinging arms, drawn with colorWrite and
 *   depthWrite off so they only appear in the shadow map: the runner gets a shadow to aim landings by.
 *
 * ZIPLINE HANG
 *   The one pose that is anchored to the world: both fists grip the real cable (ZIP_CABLE_Y above the
 *   feet, one ahead of the other) and stay on it however the player looks around. The arms blend from
 *   view-model framing to world-true rendering (rig scale 1), shoulders shrugged up beside the head,
 *   and the hands are solved from the cable in world space: at pitch 0 they sit just above the top of
 *   the screen, looking up shows both fists on the cable. Legs, torso and shadow proxy face the ride,
 *   turning with the view only up to ZIP_TWIST (the head does the rest); the legs dangle with a
 *   pendulum swing (catch swing after the grab, wind sway, trailing back with speed) and the proxy's
 *   arms reach up to the cable. The cable is not part of BodyFrame, so its heading comes from the
 *   feet's motion and its slope from the reported velocity (riding moves the body exactly along the
 *   cable). Grabbing and letting go, the hang weight springs between the poses (ZIP_GRAB_OMEGA,
 *   ZIP_RELEASE_OMEGA) and the wrists swing out to the sides on the way (ZIP_BLEND_BOW), so the
 *   arms never sweep across the face.
 *   World-sized arms that rise past the head would fill the view, so two fades keep it clear (a
 *   shader patch on the arm materials, see ARM_FADE_FRAGMENT): every part of an arm closer to the
 *   eye than ZIP_NEAR_FADE_TO dissolves (what your own head would hide), leaving the forearms and
 *   fists on the cable; and both arms fade out as the head turns from ZIP_TURN_FADE_FROM to
 *   ZIP_TURN_FADE_TO past the hanging body (looking back over a shoulder, where the fists are
 *   behind the head and only the shoulder would show).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { TUNING } from './PlayerPhysics';

export type BodyMove = 'ground' | 'air' | 'slide' | 'wallrun' | 'vault' | 'mantle' | 'zipline';

export interface BodyFrame {
  /** Render-frame delta (s) and total elapsed time (s). */
  dt: number;
  time: number;
  /** Current movement state of the player. */
  move: BodyMove;
  /** Seconds spent in the current move. */
  moveTime: number;
  /** 0 – 1 progress through a scripted move (vault, mantle); 0 otherwise. */
  moveProgress: number;
  /** Horizontal speed m/s (0 – ~13). Run ≈ 6.2, sprint ≈ 10. */
  speed: number;
  /** Vertical speed m/s (negative = falling). */
  verticalSpeed: number;
  grounded: boolean;
  sprinting: boolean;
  /** Running cycle phase in radians: advances by PI per footstep. */
  stridePhase: number;
  /** Wall-run side: -1 wall on the left, +1 wall on the right, 0 none. */
  wallSide: -1 | 0 | 1;
  /** 0 – 1, spikes on landing then decays to 0. */
  landImpact: number;
  /** Camera pitch in radians (negative = looking down). */
  pitch: number;
  /** 1 = full camera/body motion, ~0.35 = reduced motion setting. */
  motionScale: number;
}

// =================================================================================================
// Tuning knobs
// =================================================================================================

/** The arms look as if rendered with this vertical FOV (deg), whatever the game camera's FOV is. */
const VIEWMODEL_FOV = 78;
/** Aspect ratio the arm poses are authored at; x offsets are rescaled for other aspect ratios. */
const REF_ASPECT = 16 / 9;
/** How far the arm pump shows while running without sprint (0 = hidden, 1 = full sprint pump). */
const JOG_ARM_AMOUNT = 0.5;
/** How strongly a landing brings the hands into view (0 – 1). */
const LAND_ARM_AMOUNT = 1;
/** Arm segment lengths (m). */
const UPPER_ARM_LEN = 0.28;
const FOREARM_LEN = 0.26;
/** Right shoulder joint in camera space (the left one is mirrored): behind and below the eye. */
const SHOULDER_X = 0.2;
const SHOULDER_Y = -0.3;
const SHOULDER_Z = 0.1;
/** How far a shoulder may slide toward a hand target that is out of reach (m). */
const SHOULDER_REACH = 0.14;
/** View-model sway: metres of lag per rad/s of camera rotation, and its clamp. */
const SWAY_PER_RAD_S = 0.009;
const SWAY_MAX = 0.035;
/** Arm that reaches forward for balance in a slide (-1 left, +1 right); LEG_SLIDE extends the left leg. */
const SLIDE_LEAD_ARM = 1;

/**
 * Zipline: centre of the cable above the feet while riding. The controller hangs the feet
 * TUNING.zipHang below the cable line, and Level.ts draws the cable mesh 6 cm below that line.
 */
const ZIP_CABLE_Y = TUNING.zipHang - 0.06;
/** Where each fist holds the cable, ahead of the eye along the ride (m): the right hand leads. */
const ZIP_AHEAD_R = 0.24;
const ZIP_AHEAD_L = 0.1;
/**
 * Hanging shoulders, relative to the eye in the hanging body's frame (m): shrugged up beside and
 * behind the head, so the arms rise past the ears and only come into view as the player looks up
 * (at pitch 0 the fists sit just above the top of the screen).
 */
const ZIP_SHOULDER_SIDE = 0.2;
const ZIP_SHOULDER_UP = -0.1;
const ZIP_SHOULDER_BACK = 0.16;
/** Elbow pole while hanging (body frame): out to the side, a little down and back. */
const ZIP_POLE_OUT = 1;
const ZIP_POLE_DOWN = 0.35;
const ZIP_POLE_BACK = 0.35;
/** The hanging arms are world-sized and pass close to the eye: slim the sleeves (elbow and cuff too). */
const ZIP_SLEEVE_THICKNESS = 0.85;
/**
 * Near fade of the hanging arms: fully dissolved closer to the eye than FROM, solid beyond TO (m).
 * The fists on the cable are 0.4 - 0.5 m from the eye and stay solid with most of the forearms;
 * the elbows (about 0.3 m) fade, the upper arms beside the head are gone. A longer band leaves
 * large stippled sleeves, a shorter one a hard, jagged cut across the facets.
 */
const ZIP_NEAR_FADE_FROM = 0.24;
const ZIP_NEAR_FADE_TO = 0.32;
/**
 * Look-back fade: both hanging arms fade out as the head turns from FROM to TO past the hanging
 * body's facing (rad), and are hidden beyond (see ZIP_TWIST for how far the body turns along).
 */
const ZIP_TURN_FADE_FROM = 0.7;
const ZIP_TURN_FADE_TO = 0.9;
/** Hammer grip: fingers wrap in over the cable and a little forward; finger curl (rad per joint). */
const ZIP_FINGER_IN = 0.3;
const ZIP_FINGER_FWD = 0.25;
const ZIP_CURL = 1.15;
/**
 * Hanging, looking down leans the head out over the dangling legs: the body slides this far back
 * from the view at full look-down (m), so the thighs lead out of the bottom of the screen to the
 * shoes instead of the jacket filling it.
 */
const ZIP_LOOK_DOWN_SHIFT = 0.3;
/**
 * Hanging, the body turns with the view only this far either side of the ride direction (rad); the
 * head does the rest. Keeps the arms beside the head (never across the face) when looking sideways;
 * further round, the look-back fade hides them.
 */
const ZIP_TWIST = 1.4;
/** Where the cable's centre line passes through the gripping hand (hand space: palm side, finger roots). */
const ZIP_GRIP_IN_HAND = new THREE.Vector3(0, -0.036, -0.1);
/** The dangling body pivots about the shoulders, this far above the hip joints (m). */
const ZIP_PIVOT = 0.55;
/** How far the legs trail back at full ride speed (rad) and the speeds that ramp it in (m/s). */
const ZIP_TRAIL = 0.1;
const ZIP_FAST_FROM = 8;
const ZIP_FAST_TO = 16;

/** Leg proportions (m). */
const HIP_HALF_WIDTH = 0.095;
const THIGH_LEN = 0.44;
const SHIN_LEN = 0.43;
const ANKLE_HEIGHT = 0.085;
const TOE_LEN = 0.2;
const HEEL_LEN = 0.065;
const STAND_HIP_Y = THIGH_LEN + SHIN_LEN + ANKLE_HEIGHT;
/** Shifts the run cycle so footfalls land on multiples of PI of the core's stridePhase. */
const STRIDE_OFFSET = Math.PI / 2;
/** The legs slide back by up to this much as the player looks straight down (the head leans out). */
const LOOK_DOWN_SHIFT = 0.14;
/** Jacket torso: the top of the chest hangs this far below / behind the eye (m); capsule size. */
const TORSO_DROP = 0.33;
const TORSO_BACK = 0.22;
const TORSO_LEN = 0.32;
const TORSO_RADIUS = 0.155;
const TORSO_DEPTH = 0.66;

/** View-model lights, defaulting to the world's sun + hemisphere preset (see setLighting()). */
const VM_SUN_INTENSITY = 3.0;
const VM_HEMI_INTENSITY = 0.8;
/**
 * Fraction of the direct sun left on the arms, legs and jacket in a building's shadow (sun
 * visibility 0). Not quite zero: a trace of key light keeps the low-poly arms' shape readable.
 */
const SHADE_SUN = 0.12;
/**
 * Image-based fill. Normally the view model shares the world scene's environment map (found through
 * the scene the legs were added to, see syncEnvironment()), so the arms get exactly the world's sky
 * and city bounce light. Only when there is none, an ambient light of the sky's average colour
 * stands in: a uniform environment of colour C at intensity I lights a diffuse surface exactly like
 * an AmbientLight of colour C at intensity PI * I.
 */
const VM_ENV_COLOR = 0x9cc8ee;
const VM_ENV_INTENSITY = 0.5;

// Palette: white/light-grey technical jacket, red accents, charcoal gloves and trousers. Albedos are
// tuned for the game's lighting (sky preset: ACES at exposure 2.5, sun 3.3, sky environment), where
// mid tones come out much lighter than their hex value suggests.
const COLOR_SLEEVE = 0xdde2e6;
const COLOR_SLEEVE_DARK = 0xb9c0c7;
const COLOR_GLOVE = 0x24282e;
const COLOR_SKIN = 0xb47a5a;
const COLOR_TROUSERS = 0x383c43;
const COLOR_SHOE_WHITE = 0xeeeeec;
/**
 * Runner-vision red, the same paint as the world's red traversal elements (Materials 'red'): a deep
 * albedo plus a faint red glow keeps lit faces saturated red after ACES and shaded faces red rather
 * than maroon, and a weak specular stops the blue sky reflection washing it out to pink.
 */
const RED_PAINT: THREE.MeshPhysicalMaterialParameters = {
  color: 0x9e1904,
  roughness: 0.6,
  metalness: 0,
  specularIntensity: 0.3,
  emissive: 0xff1a00,
  emissiveIntensity: 0.044,
  flatShading: true,
};

// =================================================================================================
// Moves and pose vectors
// =================================================================================================

const M_GROUND = 0;
const M_AIR = 1;
const M_SLIDE = 2;
const M_WALL = 3;
const M_VAULT = 4;
const M_MANTLE = 5;
/** World-anchored hang: its arm pose is blended on top of the others (see updateArms). */
const M_ZIP = 6;
const MOVE_COUNT = 7;
/** Blend rate (1/s) toward a move once it becomes active; scripted moves snap in quickly. */
const ENTER_RATE = [9, 9, 12, 11, 26, 22, 13];
/**
 * The hang weight follows a critically damped spring toward 1 while hanging (at ZIP_GRAB_OMEGA,
 * 1/s) and toward 0 otherwise (ZIP_RELEASE_OMEGA). It starts gently (no first-frame jump of the
 * hands), moves at most omega / e per second and settles after about 6 / omega seconds. Letting go
 * is a little slower than the grab, so the fists drop away at about the pace of other arm moves.
 */
const ZIP_GRAB_OMEGA = 20;
const ZIP_RELEASE_OMEGA = 16;
/**
 * Halfway through a grab or a release, a straight blend between the cable grip and the view-model
 * pose would carry the forearms and fists in front of the face. Instead the wrists bow out to the
 * side by up to this much (m, rig space; 4w(1 - w) of it at hang weight w), so the arms swing out
 * past the edges of the view, clear of the near fade.
 */
const ZIP_BLEND_BOW = 0.45;

function moveIndex(move: BodyMove): number {
  switch (move) {
    case 'air':
      return M_AIR;
    case 'zipline':
      return M_ZIP;
    case 'slide':
      return M_SLIDE;
    case 'wallrun':
      return M_WALL;
    case 'vault':
      return M_VAULT;
    case 'mantle':
      return M_MANTLE;
    default:
      return M_GROUND;
  }
}

// Arm pose vector, canonical for the RIGHT arm (the left arm mirrors it), in camera space.
const A_X = 0; // wrist position
const A_Y = 1;
const A_Z = 2;
const A_RX = 3; // hand orientation, Euler YXZ relative to "palm down, fingers forward"
const A_RY = 4;
const A_RZ = 5;
const A_PX = 6; // elbow pole hint (direction the elbow bends toward)
const A_PY = 7;
const A_PZ = 8;
const A_CURL = 9; // finger curl (rad per joint)
const A_SHOW = 10; // 0 = fully hidden below the screen, 1 = visible
const ARM_SIZE = 11;

const TAN_VM = Math.tan(THREE.MathUtils.degToRad(VIEWMODEL_FOV) / 2);

/**
 * Builds a canonical right-arm pose. (sx, sy) is where the wrist sits on screen in NDC (-1 … 1 as
 * seen through VIEWMODEL_FOV at REF_ASPECT); depth is its distance in front of the eye (m).
 */
function armPose(
  sx: number,
  sy: number,
  depth: number,
  rx: number,
  ry: number,
  rz: number,
  poleX: number,
  poleY: number,
  poleZ: number,
  curl: number,
  show: number,
): Float32Array {
  return new Float32Array([
    sx * depth * TAN_VM * REF_ASPECT,
    sy * depth * TAN_VM,
    -depth,
    rx,
    ry,
    rz,
    poleX,
    poleY,
    poleZ,
    curl,
    show,
  ]);
}

// Right-arm poses. Hand orientation: +rx tilts the fingers up, +ry turns them inward (toward the
// screen centre), -rz rolls the palm inward ("knife hand" at about -PI/2), +rz rolls it outward.
const ARM_HIDDEN = armPose(0.62, -1.9, 0.26, -0.8, 0.15, -0.9, 0.6, -0.7, 0.4, 0.8, 0);
const ARM_RUN_FWD = armPose(0.53, -0.88, 0.32, 0.25, 0.2, -1.15, 0.9, -0.4, -0.05, 1.0, 1);
const ARM_RUN_BACK = armPose(0.7, -2.4, 0.16, -1.2, 0.0, -1.0, 0.5, -0.5, 0.7, 0.8, 0);
const ARM_AIR_RISE = armPose(0.74, -1.18, 0.34, -0.1, -0.3, 0.25, 0.85, -0.45, 0.1, 0.2, 1);
const ARM_AIR_FALL = armPose(0.8, -0.86, 0.38, -0.05, -0.45, 0.4, 0.9, -0.35, 0.1, 0.1, 1);
const ARM_SLIDE_LEAD = armPose(0.55, -0.8, 0.42, -0.25, 0.35, 0.15, 0.6, -0.7, 0.3, 0.2, 1);
const ARM_SLIDE_TRAIL = armPose(0.9, -2.3, 0.18, -1.0, -0.2, -0.4, 0.6, -0.4, 0.6, 0.5, 0);
// Open hand reaching out toward the wall: palm down and a little outward, fingers out and forward.
const ARM_WALL_REACH = armPose(0.72, -0.8, 0.38, 0.25, -0.9, 0.34, 0.5, -0.8, 0.3, 0.1, 1);
const ARM_LAND = armPose(0.58, -0.82, 0.36, -0.2, 0.25, 0.25, 0.7, -0.6, 0.3, 0.3, 1);

/** Vault: reach, plant on the obstacle while the body passes over it, then sweep back out of view. */
const VAULT_TIMES = [0, 0.2, 0.5, 0.8, 1];
const VAULT_KEYS = [
  armPose(0.55, -1.35, 0.36, -0.3, 0.1, 0.0, 0.7, -0.5, 0.3, 0.2, 1),
  armPose(0.3, -0.55, 0.5, -0.2, 0.12, 0.05, 0.7, -0.4, 0.2, 0.05, 1),
  armPose(0.36, -1.0, 0.34, -0.05, 0.12, 0.05, 0.8, -0.2, 0.4, 0.05, 1),
  armPose(0.7, -1.9, 0.22, -0.8, -0.2, -0.4, 0.6, -0.5, 0.6, 0.4, 0.3),
  armPose(0.8, -2.1, 0.2, -0.9, -0.2, -0.5, 0.6, -0.5, 0.6, 0.5, 0),
];

/** Mantle: hands slap onto the ledge high in the lower half, push down as the body rises, vanish. */
const MANTLE_TIMES = [0, 0.14, 0.3, 0.62, 0.85, 1];
const MANTLE_KEYS = [
  armPose(0.45, -1.4, 0.42, 0.6, 0.1, 0.2, 0.7, -0.6, 0.2, 0.2, 1),
  armPose(0.34, -0.22, 0.48, -0.35, 0.15, 0.05, 0.8, -0.3, 0.3, 0.15, 1),
  armPose(0.36, -0.45, 0.46, -0.35, 0.15, 0.05, 0.85, -0.1, 0.4, 0.15, 1),
  armPose(0.42, -1.25, 0.36, -0.2, 0.12, 0.0, 0.8, 0.1, 0.6, 0.2, 1),
  armPose(0.6, -2.0, 0.25, -0.6, 0.0, -0.3, 0.6, -0.3, 0.6, 0.4, 0),
  armPose(0.6, -2.0, 0.25, -0.6, 0.0, -0.3, 0.6, -0.3, 0.6, 0.4, 0),
];

// Leg pose vector (body space: -Z forward, angles in radians).
const L_PX = 0; // pelvis (hip joint centre) position: sideways,
const L_PY = 1; // height above the feet,
const L_PZ = 2; // forward/back (+ = behind the eye)
const L_PYAW = 3; // whole-leg yaw (+ = turned left) and roll about the forward axis (+ = feet right)
const L_PROLL = 4;
const L_PPITCH = 5; // extra pelvis block tilt on top of the jacket's lean (+ = top tilted back)
const L_LOCK = 6; // 1 = pelvis height follows the stance foot on the ground
const L_RIGHT = 7; // per leg: hipPitch (+ = thigh forward), splay, toeOut, twist, knee, footPitch
const L_LEFT = 13;
const L_ARM_R = 19; // proxy arms: swing (+ = forward), spread (+ = outward)
const L_ARM_L = 21;
const LEG_SIZE = 23;

type Pelvis = readonly [x: number, y: number, z: number, yaw: number, roll: number, pitch: number];
type LegJoints = readonly [hip: number, splay: number, toeOut: number, twist: number, knee: number, foot: number];

function legPose(
  pelvis: Pelvis,
  right: LegJoints,
  left: LegJoints,
  armR: readonly [number, number],
  armL: readonly [number, number],
): Float32Array {
  const p = new Float32Array(LEG_SIZE);
  p.set(pelvis, L_PX);
  p.set(right, L_RIGHT);
  p.set(left, L_LEFT);
  p.set(armR, L_ARM_R);
  p.set(armL, L_ARM_L);
  return p;
}

const LEG_AIR_RISE = legPose([0, STAND_HIP_Y, 0.05, 0, 0, 0.1], [1.05, 0.08, 0.1, 0, 1.75, -0.35], [0.5, 0.05, 0.1, 0, 1.3, -0.5], [0.4, 0.5], [0.2, 0.55]);
const LEG_AIR_FALL = legPose([0, STAND_HIP_Y, 0.05, 0, 0, 0.05], [0.45, 0.06, 0.1, 0, 0.6, -0.25], [0.15, 0.06, 0.1, 0, 0.4, -0.3], [0.35, 0.95], [0.3, 1.0]);
/**
 * Slide: body reclined and turned a little to the right. The left leg is extended with the heel on
 * the roof and the toes up, so it enters the view from the bottom left; the right leg is tucked with
 * the knee out to the side and the foot under the hip; the right arm leads.
 */
const LEG_SLIDE = legPose([-0.14, 0.24, -0.16, -0.12, 0, 0], [1.65, 0, 0.55, 0, 2.76, 0.05], [1.46, 0, 0.07, 0, 0.1, 0.9], [1.0, 0.35], [-0.6, 0.25]);
/**
 * Zipline hang (in the hanging body's frame): hips a little behind the eye, thighs a little forward,
 * knees relaxed, shins dangling slightly ahead of the knees, feet together (thighs drawn in), toes
 * dropped a touch; the left leg hangs a little more bent. Looking down (ZIP_LOOK_DOWN_SHIFT) shows
 * them and the shoes over the drop. The proxy's arms reach up and in to the cable, so the shadow
 * reads as hanging.
 */
const LEG_ZIP = legPose([0, STAND_HIP_Y, 0.1, 0, 0, 0.06], [0.6, -0.045, 0.06, 0, 0.25, -0.15], [0.68, -0.045, 0.09, 0, 0.35, -0.1], [2.62, -0.2], [2.68, -0.2]);

const LEG_VAULT_TIMES = [0, 0.3, 0.65, 1];
const LEG_VAULT_KEYS = [
  legPose([0, STAND_HIP_Y, 0.06, 0, 0, 0.1], [0.35, 0.05, 0.1, 0, 0.6, -0.3], [-0.1, 0.05, 0.1, 0, 0.4, -0.2], [0.6, 0.2], [0.6, 0.2]),
  legPose([0, STAND_HIP_Y, 0.02, 0, -0.35, 0.1], [1.25, 0.1, 0.2, 0, 1.75, -0.4], [1.0, 0.1, 0.2, 0, 1.55, -0.4], [1.1, 0.3], [1.1, 0.3]),
  legPose([0, STAND_HIP_Y, 0.02, 0, -0.2, 0.1], [0.85, 0.08, 0.15, 0, 1.1, -0.3], [0.55, 0.08, 0.15, 0, 0.9, -0.3], [0.5, 0.3], [0.5, 0.3]),
  legPose([0, STAND_HIP_Y, 0.05, 0, 0, 0.08], [0.4, 0.05, 0.1, 0, 0.5, -0.15], [0.05, 0.05, 0.1, 0, 0.3, -0.1], [-0.2, 0.2], [0.3, 0.2]),
];

const LEG_MANTLE_TIMES = [0, 0.35, 0.65, 1];
const LEG_MANTLE_KEYS = [
  legPose([0, STAND_HIP_Y, 0.04, 0, 0, 0], [0.15, 0.05, 0.1, 0, 0.45, -0.4], [0.05, 0.05, 0.1, 0, 0.3, -0.4], [2.5, 0.25], [2.5, 0.25]),
  legPose([0, STAND_HIP_Y, 0.04, 0, 0, 0.1], [0.55, 0.05, 0.1, 0, 1.0, -0.3], [0.25, 0.05, 0.1, 0, 0.7, -0.3], [1.7, 0.3], [1.7, 0.3]),
  legPose([0, STAND_HIP_Y, 0.06, 0, 0, 0.15], [1.45, 0.08, 0.1, 0, 2.0, -0.2], [0.2, 0.05, 0.1, 0, 0.45, -0.2], [0.7, 0.25], [0.7, 0.25]),
  legPose([0, STAND_HIP_Y, 0.06, 0, 0, 0.1], [0.3, 0.05, 0.1, 0, 0.4, 0], [0.0, 0.05, 0.1, 0, 0.1, 0], [0.1, 0.12], [0.1, 0.12]),
];

// =================================================================================================
// Helpers
// =================================================================================================

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** x if it is a finite number, otherwise the fallback (keeps a bad input from poisoning smoothed state). */
function finite(x: number, fallback = 0): number {
  return Number.isFinite(x) ? x : fallback;
}

/** Frame-rate independent factor for exponential smoothing toward a target. */
function approach(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

function wrapAngle(a: number): number {
  return a - Math.PI * 2 * Math.floor((a + Math.PI) / (Math.PI * 2));
}

/** out = a + (b - a) * t, element-wise (out may alias a or b). */
function lerpArrays(out: Float32Array, a: Float32Array, b: Float32Array, t: number): void {
  for (let i = 0; i < out.length; i++) out[i] = a[i] + (b[i] - a[i]) * t;
}

/** Samples smoothstep-eased keyframes; `times` ascend from 0 to 1 and match `keys`. */
function sampleKeys(out: Float32Array, keys: readonly Float32Array[], times: readonly number[], t: number): void {
  const last = keys.length - 1;
  if (t <= times[0]) {
    out.set(keys[0]);
    return;
  }
  for (let i = 0; i < last; i++) {
    if (t <= times[i + 1]) {
      const u = (t - times[i]) / (times[i + 1] - times[i]);
      lerpArrays(out, keys[i], keys[i + 1], u * u * (3 - 2 * u));
      return;
    }
  }
  out.set(keys[last]);
}

/** Vertical distance from a hip joint down to the lowest point of the shoe for one leg block. */
function legDrop(p: Float32Array, o: number): number {
  const hip = p[o];
  const knee = p[o + 4];
  const foot = p[o + 5];
  const leg = (THIGH_LEN * Math.cos(hip) + SHIN_LEN * Math.cos(hip - knee)) * Math.cos(p[o + 1]);
  const sole =
    ANKLE_HEIGHT * Math.cos(foot) + (foot < 0 ? TOE_LEN * Math.sin(-foot) : HEEL_LEN * Math.sin(foot));
  return leg + sole;
}

const _lookAt = new THREE.Matrix4();

/** Places `obj` at `from` with its local -Z axis pointing at `to` and +Y biased toward `up`. */
function orientSegment(obj: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, up: THREE.Vector3): void {
  obj.position.copy(from);
  _lookAt.lookAt(from, to, up);
  obj.quaternion.setFromRotationMatrix(_lookAt);
}

/** Tapered low-poly tube from z = 0 (radius r0) to z = -length (radius r1). */
function tubeAlongZ(r0: number, r1: number, length: number, segments: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r1, r0, length, segments, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, -length / 2);
  return g;
}

/** Tapered low-poly tube from y = top down to y = top - length (radius r0 at the top). */
function tubeDown(r0: number, r1: number, length: number, segments: number, top = 0): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r0, r1, length, segments, 1);
  g.translate(0, top - length / 2, 0);
  return g;
}

/** Box with its centre at (x, y, z). */
function box(w: number, h: number, d: number, x: number, y: number, z: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  return g;
}

/** Moves every vertex for which `test` holds: x and y are scaled about the origin, then y shifted. */
function squeeze(
  g: THREE.BufferGeometry,
  test: (x: number, y: number, z: number) => boolean,
  sx: number,
  sy: number,
  dy = 0,
): THREE.BufferGeometry {
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (test(x, y, z)) pos.setXYZ(i, x * sx, y * sy + dy, z);
  }
  pos.needsUpdate = true;
  return g;
}

/** Merges geometries into one (all inputs are disposed). */
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false);
  for (const p of parts) p.dispose();
  if (!merged) throw new Error('PlayerBody: geometry merge failed');
  return merged;
}

// =================================================================================================
// Shader patches
// =================================================================================================

/**
 * Arm materials: a dissolve toward the eye. rfArmFade = (distance from the eye where the near fade
 * starts, where it ends (m), near-fade amount 0 - 1, overall opacity 0 - 1). The arms stay opaque
 * and a 4x4 ordered dither drops the faded share of their pixels (screen-door transparency): with
 * no blending nothing needs sorting, and the far side of a fading glove or sleeve never shows
 * through its front as it would with alpha blending.
 */
const ARM_FADE_HEADER = /* glsl */ `
uniform vec4 rfArmFade;
const float rfBayer4[16] = float[16](
  0.03125, 0.53125, 0.15625, 0.65625,
  0.78125, 0.28125, 0.90625, 0.40625,
  0.21875, 0.71875, 0.09375, 0.59375,
  0.96875, 0.46875, 0.84375, 0.34375 );
`;
const ARM_FADE_FRAGMENT = /* glsl */ `
float rfFade = mix( 1.0, smoothstep( rfArmFade.x, rfArmFade.y, length( vViewPosition ) ), rfArmFade.z ) * rfArmFade.w;
if ( rfFade < 1.0 ) {
  ivec2 rfCell = ivec2( mod( gl_FragCoord.xy, 4.0 ) );
  if ( rfFade < rfBayer4[ rfCell.y * 4 + rfCell.x ] ) discard;
}
`;

/**
 * Makes an arm material dissolve with `fade` (see ARM_FADE_FRAGMENT). The material stays opaque and
 * uses the same shader whether or not it is fading, so a fade never swaps (or recompiles) it;
 * outside the zipline hang nothing is discarded and the arms render as plain opaque ones.
 */
function patchArmFade(material: THREE.Material, fade: THREE.IUniform<THREE.Vector4>): void {
  material.transparent = false;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rfArmFade = fade;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${ARM_FADE_HEADER}`)
      .replace('#include <opaque_fragment>', `${ARM_FADE_FRAGMENT}\n#include <opaque_fragment>`);
  };
  material.customProgramCacheKey = () => 'rf-body-arm';
}

/** The line of three's light loop that fetches a directional light (the sun) into directLight. */
const DIRECTIONAL_LIGHT_INFO = 'getDirectionalLightInfo( directionalLight, directLight );';

/**
 * World-space body materials (legs, jacket): the sun's direct light is scaled by `sun`. They don't
 * receive shadows (see the constructor), so this is how they dim in a building's shadow while
 * keeping the sky and environment light, exactly like shaded world surfaces.
 */
function patchSunVisibility(material: THREE.Material, sun: THREE.IUniform<number>): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.rfSunVisibility = sun;
    // Inline the light loop with every directional light scaled, read at compile time so that any
    // global patch of the chunk is kept.
    const sunScaledLights = THREE.ShaderChunk.lights_fragment_begin.replace(
      DIRECTIONAL_LIGHT_INFO,
      `${DIRECTIONAL_LIGHT_INFO}\n\t\tdirectLight.color *= rfSunVisibility;`,
    );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float rfSunVisibility;')
      .replace('#include <lights_fragment_begin>', sunScaledLights);
  };
  material.customProgramCacheKey = () => 'rf-body-sun';
}

interface ArmRig {
  side: 1 | -1;
  /** Everything of one arm; hidden while the arm is fully below the screen. */
  root: THREE.Group;
  /** Segment groups whose -Z axis runs shoulder -> elbow and elbow -> wrist. */
  upper: THREE.Group;
  fore: THREE.Group;
  elbow: THREE.Mesh;
  /** Wrist pivot; the hand is modelled palm down with the fingers along -Z. */
  hand: THREE.Group;
  knuckles: THREE.Group;
  fingers: THREE.Group;
  thumbTip: THREE.Group;
  /** Blended pose for this arm (scratch, reused every frame). */
  pose: Float32Array;
}

/** Hip -> twist -> knee -> ankle pivots of one leg (shared by the visible legs and the proxy). */
class LegChain {
  readonly hip = new THREE.Group();
  readonly twist = new THREE.Group();
  readonly knee = new THREE.Group();
  readonly ankle = new THREE.Group();
  private readonly side: number;

  constructor(parent: THREE.Object3D, side: number) {
    this.side = side;
    // Euler YZX = toe-out (yaw) * splay (roll) * hip pitch, so pitch swings the thigh fore/aft first.
    this.hip.rotation.order = 'YZX';
    this.hip.position.set(side * HIP_HALF_WIDTH, 0, 0);
    this.knee.position.set(0, -THIGH_LEN, 0);
    this.ankle.position.set(0, -SHIN_LEN, 0);
    parent.add(this.hip);
    this.hip.add(this.twist);
    this.twist.add(this.knee);
    this.knee.add(this.ankle);
  }

  /** Applies one leg block of a leg pose vector (hipPitch, splay, toeOut, twist, knee, footPitch). */
  apply(p: Float32Array, o: number): void {
    const s = this.side;
    const hip = p[o];
    const knee = p[o + 4];
    this.hip.rotation.set(hip, -s * p[o + 2], s * p[o + 1]);
    // Twist about the thigh's own axis (+ = knee turns outward) re-aims the knee's bending plane.
    this.twist.rotation.y = -s * p[o + 3];
    this.knee.rotation.x = -knee;
    // footPitch is relative to the body's horizontal, so undo the thigh and shin angles.
    this.ankle.rotation.x = p[o + 5] - (hip - knee);
  }
}

interface ViewModelLighting {
  sunColor?: THREE.ColorRepresentation;
  sunIntensity?: number;
  hemiSky?: THREE.ColorRepresentation;
  hemiGround?: THREE.ColorRepresentation;
  hemiIntensity?: number;
  environmentIntensity?: number;
}

const FORWARD = new THREE.Vector3(0, 0, -1);
const RIGHT = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

// =================================================================================================
// PlayerBody
// =================================================================================================

export class PlayerBody {
  /** Arms/hands scene, rendered after the world with the depth buffer cleared (never clips into walls). */
  readonly viewModel: THREE.Scene;
  /** World-space legs/feet (added to the main scene); visible when looking down / sliding. */
  readonly legs: THREE.Object3D;
  /** Invisible shadow-casting body proxy (added to the main scene) so the runner casts a shadow. */
  readonly shadowProxy: THREE.Object3D;

  private readonly rig = new THREE.Group();
  private readonly hemi: THREE.HemisphereLight;
  private readonly envFill: THREE.AmbientLight;
  private readonly sun: THREE.DirectionalLight;
  private readonly armRigs: ArmRig[];

  private readonly pelvis = new THREE.Group();
  private readonly pelvisMesh: THREE.Mesh;
  private readonly torso = new THREE.Group();
  private readonly legR: LegChain;
  private readonly legL: LegChain;

  private readonly proxyPelvis = new THREE.Group();
  private readonly proxyLegR: LegChain;
  private readonly proxyLegL: LegChain;
  private readonly proxyTorso: THREE.Mesh;
  private readonly proxyHead: THREE.Mesh;
  private readonly proxyArmR = new THREE.Group();
  private readonly proxyArmL = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly onLegsAdded = (): void => this.syncEnvironment();

  /** Shared by every arm material (see ARM_FADE_FRAGMENT); z and w are set each frame. */
  private readonly armFade: THREE.IUniform<THREE.Vector4> = {
    value: new THREE.Vector4(ZIP_NEAR_FADE_FROM, ZIP_NEAR_FADE_TO, 0, 1),
  };
  /** Direct-sun factor of the world-space body materials (see patchSunVisibility). */
  private readonly worldSun: THREE.IUniform<number> = { value: 1 };
  /** The view-model sun's full-sun intensity (setLighting), and the last reported sun visibility. */
  private sunIntensity = VM_SUN_INTENSITY;
  private sunVisibility = 1;

  // Smoothed animation state.
  private readonly weights = new Float32Array(MOVE_COUNT);
  /** Rate of change of the hang weight (1/s; see ZIP_GRAB_OMEGA). */
  private zipVel = 0;
  private runAmount = 0;
  private legAmount = 0;
  private fall = 0;
  private land = 0;
  private motion = 1;
  private wallSide: 1 | -1 = -1;
  private swayX = 0;
  private swayY = 0;
  private lastYaw = 0;
  private lastPitch = 0;
  private hasLast = false;
  private shown = true;
  /** Set when the body is (re)shown: the next update snaps every smoothed value to its target. */
  private snap = true;

  // Zipline hang frame. The cable is not part of BodyFrame: its heading is tracked from the feet's
  // motion (riding moves the body along the cable), its slope from the reported velocity.
  private hangYaw = 0;
  private hangSlope = 0;
  /** Facing of the hanging body: the view's yaw, limited to ZIP_TWIST around the ride (smoothed). */
  private twistYaw = 0;
  /** Seconds since the last grab (drives the catch swing); smoothed lean of the legs with speed. */
  private zipTime = 1e3;
  private zipTrail = 0;
  private wasRiding = false;
  private readonly lastFeet = new THREE.Vector3();
  private hasLastFeet = false;
  private readonly safeFeet = new THREE.Vector3();
  private readonly hangFwd = new THREE.Vector3(0, 0, -1);
  private readonly hangRight = new THREE.Vector3(1, 0, 0);
  private readonly hangCable = new THREE.Vector3(0, 0, -1);
  private readonly twistFwd = new THREE.Vector3(0, 0, -1);
  private readonly twistRight = new THREE.Vector3(1, 0, 0);
  private readonly rigInverse = new THREE.Matrix4();
  private readonly rigTurnInverse = new THREE.Quaternion();

  // Per-frame scratch (no allocations in update()).
  private readonly armScratch = new Float32Array(ARM_SIZE);
  private readonly armTmpA = new Float32Array(ARM_SIZE);
  private readonly armTmpB = new Float32Array(ARM_SIZE);
  private readonly legPoseOut = new Float32Array(LEG_SIZE);
  private readonly legScratch = new Float32Array(LEG_SIZE);
  private readonly camPos = new THREE.Vector3();
  private readonly vShoulder = new THREE.Vector3();
  private readonly vWrist = new THREE.Vector3();
  private readonly vDir = new THREE.Vector3();
  private readonly vPole = new THREE.Vector3();
  private readonly vBend = new THREE.Vector3();
  private readonly vElbow = new THREE.Vector3();
  private readonly vTmp = new THREE.Vector3();
  private readonly vHips = new THREE.Vector3();
  private readonly vNeck = new THREE.Vector3();
  private readonly vGrip = new THREE.Vector3();
  private readonly axisX = new THREE.Vector3();
  private readonly axisY = new THREE.Vector3();
  private readonly axisZ = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private readonly handTurn = new THREE.Quaternion();
  private readonly zipShoulder = new THREE.Vector3();
  private readonly zipWrist = new THREE.Vector3();
  private readonly zipPole = new THREE.Vector3();
  private readonly zipTurn = new THREE.Quaternion();
  private readonly euler = new THREE.Euler(0, 0, 0, 'YXZ');
  /** Sanitised copy of the caller's frame. */
  private readonly frame: BodyFrame = {
    dt: 0,
    time: 0,
    move: 'ground',
    moveTime: 0,
    moveProgress: 0,
    speed: 0,
    verticalSpeed: 0,
    grounded: true,
    sprinting: false,
    stridePhase: 0,
    wallSide: 0,
    landImpact: 0,
    pitch: 0,
    motionScale: 1,
  };

  constructor() {
    this.viewModel = new THREE.Scene();
    this.legs = new THREE.Group();
    this.shadowProxy = new THREE.Group();
    this.legs.name = 'PlayerLegs';
    this.shadowProxy.name = 'PlayerShadowProxy';
    this.weights[M_GROUND] = 1;

    // ---- View-model lights: sky/ground fill plus a key light from the sun direction. ----
    this.hemi = new THREE.HemisphereLight(0xd6ebff, 0x9a9a94, VM_HEMI_INTENSITY);
    this.envFill = new THREE.AmbientLight(VM_ENV_COLOR, VM_ENV_INTENSITY * Math.PI);
    this.sun = new THREE.DirectionalLight(0xfff3e2, VM_SUN_INTENSITY);
    this.sun.position.set(0.45, 0.72, 0.53).normalize().multiplyScalar(10);
    this.viewModel.add(this.hemi, this.envFill, this.sun, this.sun.target);
    this.viewModel.add(this.rig);
    this.rig.name = 'ViewModelRig';

    // ---- Materials. ----
    // Arms fade near the eye while hanging; the world-space legs and jacket dim with the sun.
    const armMaterial = <T extends THREE.Material>(m: T): T => {
      patchArmFade(m, this.armFade);
      return this.material(m);
    };
    const worldMaterial = <T extends THREE.Material>(m: T): T => {
      patchSunVisibility(m, this.worldSun);
      return this.material(m);
    };
    const vm = (color: number, roughness: number): THREE.MeshStandardMaterial =>
      armMaterial(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, flatShading: true, fog: false }));
    const sleeve = vm(COLOR_SLEEVE, 0.78);
    const sleeveDark = vm(COLOR_SLEEVE_DARK, 0.8);
    const band = armMaterial(new THREE.MeshPhysicalMaterial({ ...RED_PAINT, fog: false }));
    const glove = vm(COLOR_GLOVE, 0.85);
    const skin = vm(COLOR_SKIN, 0.7);
    this.armRigs = [this.buildArm(1, sleeve, sleeveDark, band, glove, skin), this.buildArm(-1, sleeve, sleeveDark, band, glove, skin)];

    const world = (color: number, roughness: number, flatShading = true): THREE.MeshStandardMaterial =>
      worldMaterial(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0, flatShading }));
    const jacket = world(COLOR_SLEEVE, 0.8);
    // Smooth-shaded: seen from above, flat-shaded tapered tubes read as dark spikes rather than legs.
    const trousers = world(COLOR_TROUSERS, 0.92, false);
    const shoeRed = worldMaterial(new THREE.MeshPhysicalMaterial(RED_PAINT));
    const shoeWhite = world(COLOR_SHOE_WHITE, 0.6);

    // ---- Visible legs and jacket torso. ----
    this.legs.add(this.pelvis, this.torso);
    // Slightly narrower and shallower than the jacket, so it stays hidden inside it above the hem.
    this.pelvisMesh = this.addMesh(
      this.pelvis,
      this.geo(new THREE.CylinderGeometry(0.14, 0.125, 0.2, 8).scale(1, 1, 0.6).translate(0, 0.05, 0)),
      trousers,
    );
    // Capsule from the top of the chest (origin) down -Z to the hips; flattened front to back.
    const torsoGeo = new THREE.CapsuleGeometry(TORSO_RADIUS, TORSO_LEN, 3, 10);
    torsoGeo.rotateX(Math.PI / 2).translate(0, 0, -TORSO_LEN / 2).scale(1, TORSO_DEPTH, 1);
    this.addMesh(this.torso, this.geo(torsoGeo), jacket);
    // Red zip line down the front of the jacket (+Y is the body's forward side after orienting).
    this.addMesh(this.torso, this.geo(box(0.02, 0.008, TORSO_LEN, 0, TORSO_RADIUS * TORSO_DEPTH + 0.002, -TORSO_LEN / 2)), shoeRed);

    this.legR = new LegChain(this.pelvis, 1);
    this.legL = new LegChain(this.pelvis, -1);
    const thigh = this.geo(tubeDown(0.09, 0.066, THIGH_LEN + 0.03, 8, 0.03));
    const knee = this.geo(new THREE.SphereGeometry(0.066, 8, 6));
    const shin = this.geo(tubeDown(0.064, 0.05, SHIN_LEN, 8));
    const shoeUpper = this.geo(this.buildShoeUpper());
    const shoeTrim = this.geo(this.buildShoeTrim());
    for (const leg of [this.legR, this.legL]) {
      this.addMesh(leg.twist, thigh, trousers);
      this.addMesh(leg.knee, knee, trousers);
      this.addMesh(leg.knee, shin, trousers);
      this.addMesh(leg.ankle, shoeUpper, shoeRed);
      this.addMesh(leg.ankle, shoeTrim, shoeWhite);
    }
    // The shadow proxy casts the body's shadow. The visible legs don't receive shadows either: the
    // proxy sits inside them, so a typical (coarse, soft) sun shadow map would smudge them with
    // blotchy self-shadowing whenever the player looks down.
    this.legs.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = false;
        o.receiveShadow = false;
      }
    });

    // ---- Shadow proxy: simplified body that only renders into the shadow map. ----
    const proxyMat = this.material(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
    this.shadowProxy.add(this.proxyPelvis);
    this.addMesh(this.proxyPelvis, this.geo(new THREE.BoxGeometry(0.3, 0.22, 0.2).translate(0, 0.06, 0)), proxyMat);
    this.proxyLegR = new LegChain(this.proxyPelvis, 1);
    this.proxyLegL = new LegChain(this.proxyPelvis, -1);
    const pThigh = this.geo(new THREE.CapsuleGeometry(0.066, THIGH_LEN - 0.06, 2, 6).translate(0, -THIGH_LEN / 2, 0));
    const pShin = this.geo(new THREE.CapsuleGeometry(0.05, SHIN_LEN - 0.04, 2, 6).translate(0, -SHIN_LEN / 2, 0));
    const pFoot = this.geo(new THREE.BoxGeometry(0.085, 0.07, 0.25).translate(0, -ANKLE_HEIGHT + 0.035, -0.07));
    for (const leg of [this.proxyLegR, this.proxyLegL]) {
      this.addMesh(leg.twist, pThigh, proxyMat);
      this.addMesh(leg.knee, pShin, proxyMat);
      this.addMesh(leg.ankle, pFoot, proxyMat);
    }
    // Torso: unit-length elliptical tube stretched between hips and neck every frame.
    this.proxyTorso = this.addMesh(this.shadowProxy, this.geo(tubeAlongZ(0.16, 0.175, 1, 8).scale(1, 0.62, 1)), proxyMat);
    this.proxyHead = this.addMesh(this.shadowProxy, this.geo(new THREE.SphereGeometry(0.11, 10, 8)), proxyMat);
    const pArm = this.geo(new THREE.CapsuleGeometry(0.045, 0.5, 2, 6).translate(0, -0.29, 0));
    for (const arm of [this.proxyArmR, this.proxyArmL]) {
      this.shadowProxy.add(arm);
      this.addMesh(arm, pArm, proxyMat);
    }
    this.shadowProxy.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) {
        o.castShadow = true;
        o.receiveShadow = false;
      }
    });

    // Pick up the world's environment map as soon as the legs join the world scene, so the core's
    // up-front renderer.compile(viewModel) already builds the arm shaders with it (no first-frame hitch).
    this.legs.addEventListener('added', this.onLegsAdded);
  }

  /**
   * Called once per rendered frame after the camera has been positioned.
   * feet: interpolated feet position (bottom centre of the collider); yaw: body yaw (rad, 0 = facing -Z);
   * height: current collider height (1.8 standing, 0.95 sliding/crouched).
   */
  update(frame: BodyFrame, camera: THREE.PerspectiveCamera, feet: THREE.Vector3, yaw: number, height: number): void {
    if (!this.shown) return;
    const f = this.sanitize(frame);
    const dt = f.dt;
    const bodyYaw = finite(yaw);
    // A non-finite feet position keeps the last good one (it would poison the hang tracking).
    if (Number.isFinite(feet.x) && Number.isFinite(feet.y) && Number.isFinite(feet.z)) this.safeFeet.copy(feet);
    const at = this.safeFeet;
    this.motion = f.motionScale;
    this.syncEnvironment();
    // First frame after being shown (run start): no blending in from whatever pose the body had
    // when it was hidden (e.g. falling at the end of the previous run).
    const fresh = this.snap;
    this.updateBlend(f, fresh ? 1e3 : dt, fresh);
    this.snap = false;
    this.updateHang(f, at, bodyYaw, dt, fresh);
    this.updateSway(f, bodyYaw, dt);
    this.updateArms(f, camera, at, bodyYaw);
    this.updateLegs(f, at, bodyYaw, finite(height, 1.8));
  }

  /** Normalised direction toward the sun, for the view-model's own key light. */
  setSunDirection(dir: THREE.Vector3): void {
    // Ignore zero / NaN / infinite vectors: they would turn the key light (and the arms) black.
    const lenSq = dir.lengthSq();
    if (!(lenSq > 1e-8) || !Number.isFinite(lenSq)) return;
    this.sun.position.copy(dir).normalize().multiplyScalar(10);
  }

  /**
   * Optional: match the view-model lights to the world's lighting (e.g. pass `sky.lighting`).
   * environmentIntensity only scales the fallback ambient fill: while the legs are in a scene with
   * an environment map, the view model shares that map and its intensity (see syncEnvironment()).
   */
  setLighting(lighting: ViewModelLighting): void {
    const ok = (v: number | undefined): v is number => v !== undefined && Number.isFinite(v) && v >= 0;
    if (lighting.sunColor !== undefined) this.sun.color.set(lighting.sunColor);
    if (ok(lighting.sunIntensity)) this.sunIntensity = lighting.sunIntensity;
    if (lighting.hemiSky !== undefined) this.hemi.color.set(lighting.hemiSky);
    if (lighting.hemiGround !== undefined) this.hemi.groundColor.set(lighting.hemiGround);
    if (ok(lighting.hemiIntensity)) this.hemi.intensity = lighting.hemiIntensity;
    if (ok(lighting.environmentIntensity)) this.envFill.intensity = lighting.environmentIntensity * Math.PI;
    this.applySun();
  }

  /**
   * How much direct sun reaches the runner: 0 in a building's shadow, 1 in full sun (the core casts
   * a ray from the eye toward the sun and smooths the result). The arms' sun light and the direct sun
   * on the legs and jacket scale from SHADE_SUN to full with it; the sky and environment fill stay.
   * Non-finite values are ignored.
   */
  setSunVisibility(visibility: number): void {
    if (!Number.isFinite(visibility)) return;
    this.sunVisibility = clamp(visibility, 0, 1);
    this.applySun();
  }

  /**
   * A camera cut (respawn, teleport): the next update starts directly in the current move's pose
   * (the ground pose for the moment of 'air' a respawn begins with) and settles the sway, instead
   * of blending out of the old pose (an R press mid-ride would otherwise play the zipline release
   * at the checkpoint).
   */
  snapPose(): void {
    this.hasLast = false;
    this.snap = true;
  }

  setVisible(visible: boolean): void {
    // Coming back from a menu: don't turn the camera jump into a sway kick, and start from the
    // current move's pose instead of blending in from the pose the body was hidden in.
    if (visible && !this.shown) this.snapPose();
    this.shown = visible;
    this.rig.visible = visible;
    this.legs.visible = visible;
    this.shadowProxy.visible = visible;
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
    this.geometries.length = 0;
    this.materials.length = 0;
    this.sun.dispose();
    this.hemi.dispose();
    this.envFill.dispose();
    this.legs.removeEventListener('added', this.onLegsAdded);
    this.legs.removeFromParent();
    this.shadowProxy.removeFromParent();
    // The environment map belongs to the world scene: just drop the reference.
    this.viewModel.environment = null;
    this.viewModel.clear();
  }

  /**
   * Shares the image-based lighting of the scene the legs live in with the view model, so the arms
   * get exactly the world's sky and city fill (shaded sides, colour of the ambient). Without one,
   * the ambient light approximates it. Cheap enough to run every frame (a short parent walk).
   */
  private syncEnvironment(): void {
    let root: THREE.Object3D = this.legs;
    while (root.parent) root = root.parent;
    const world = (root as THREE.Scene).isScene ? (root as THREE.Scene) : null;
    const env = world ? world.environment : null;
    const vm = this.viewModel;
    if (vm.environment !== env) {
      vm.environment = env;
      this.envFill.visible = env === null;
    }
    if (world && env) {
      vm.environmentIntensity = world.environmentIntensity;
      vm.environmentRotation.copy(world.environmentRotation);
    }
  }

  /** Applies the sun visibility to the view-model sun and the world-space body materials. */
  private applySun(): void {
    const direct = lerp(SHADE_SUN, 1, this.sunVisibility);
    this.sun.intensity = this.sunIntensity * direct;
    this.worldSun.value = direct;
  }

  // ---------------------------------------------------------------------------------------------
  // Animation
  // ---------------------------------------------------------------------------------------------

  /** Copies the frame into a scratch object with every number finite and in range. */
  private sanitize(src: BodyFrame): BodyFrame {
    const f = this.frame;
    // Every smoother is an exact exponential (or closed form), so long frames (the core caps them
    // at 0.25 s) just land closer to the target; nothing integrates explicitly and can overshoot.
    f.dt = clamp(finite(src.dt), 0, 0.25);
    f.time = finite(src.time);
    f.move = src.move;
    f.moveTime = finite(src.moveTime);
    f.moveProgress = clamp(finite(src.moveProgress), 0, 1);
    f.speed = Math.max(0, finite(src.speed));
    f.verticalSpeed = finite(src.verticalSpeed);
    f.grounded = src.grounded;
    f.sprinting = src.sprinting;
    f.stridePhase = finite(src.stridePhase);
    f.wallSide = src.wallSide > 0 ? 1 : src.wallSide < 0 ? -1 : 0;
    f.landImpact = clamp(finite(src.landImpact), 0, 1);
    f.pitch = finite(src.pitch);
    f.motionScale = clamp(finite(src.motionScale, 1), 0, 1);
    return f;
  }

  private updateBlend(f: BodyFrame, dt: number, cut: boolean): void {
    let active = moveIndex(f.move);
    // A respawn starts a hair above the floor, in 'air' for a moment: after a cut, snap to the
    // ground pose rather than the falling one (which shows both fists at the bottom edge).
    if (cut && active === M_AIR && f.moveTime < 0.15 && f.verticalSpeed > -2) active = M_GROUND;
    const k = approach(ENTER_RATE[active], dt);
    for (let i = 0; i < MOVE_COUNT; i++) {
      if (i !== M_ZIP) this.weights[i] += ((i === active ? 1 : 0) - this.weights[i]) * k;
    }
    // The hang weight springs in and out (see ZIP_GRAB_OMEGA). The spring step is exact for any
    // dt, so a cut (a huge dt) lands on the target.
    const target = active === M_ZIP ? 1 : 0;
    const omega = active === M_ZIP ? ZIP_GRAB_OMEGA : ZIP_RELEASE_OMEGA;
    const x = this.weights[M_ZIP] - target;
    const c = this.zipVel + omega * x;
    const e = Math.exp(-omega * dt);
    this.weights[M_ZIP] = clamp(target + (x + c * dt) * e, 0, 1);
    this.zipVel = (this.zipVel - omega * c * dt) * e;
    if (f.wallSide !== 0) this.wallSide = f.wallSide;

    const speed = f.speed;
    // Arms: hidden when standing/walking, a light peek while running, a full pump when sprinting.
    let run = smoothstep(2.5, 6.0, speed) * JOG_ARM_AMOUNT;
    if (f.sprinting) run = Math.max(run, lerp(0.75, 1, smoothstep(6.5, 9.5, speed)) * smoothstep(1, 3.5, speed));
    this.runAmount += (run - this.runAmount) * approach(6, dt);
    this.legAmount += (Math.pow(clamp(speed / 10, 0, 1), 0.75) - this.legAmount) * approach(8, dt);
    const fall = f.move === 'air' ? smoothstep(0.5, 7, -f.verticalSpeed) : 0;
    this.fall += (fall - this.fall) * approach(5, dt);
    const land = f.landImpact;
    this.land += (land - this.land) * approach(land > this.land ? 30 : 10, dt);
  }

  /**
   * Zipline hang frame. Heading: the feet's horizontal motion (tracked all the time, so a grab
   * starts from the direction of the jump; while riding it is the cable's heading). Slope: the
   * reported velocity, which is exactly the cable direction while riding. Also the swing clock
   * (time since the grab) and the legs' lean with ride speed.
   */
  private updateHang(f: BodyFrame, feet: THREE.Vector3, yaw: number, dt: number, fresh: boolean): void {
    const riding = f.move === 'zipline';
    if (!fresh && this.hasLastFeet && dt > 1e-4) {
      const dx = feet.x - this.lastFeet.x;
      const dz = feet.z - this.lastFeet.z;
      const v = Math.hypot(dx, dz) / dt;
      // Moving, and not a teleport (respawn) or a hitch.
      if (v > 2 && v < 60) {
        const heading = Math.atan2(-dx, -dz);
        this.hangYaw = wrapAngle(this.hangYaw + wrapAngle(heading - this.hangYaw) * approach(riding ? 8 : 12, dt));
      }
    }
    const grab = riding && (!this.wasRiding || fresh);
    if (grab) {
      // Without a recent run-up the motion says nothing yet: assume the cable runs where the player
      // looks (it settles on the real heading within a few frames of riding).
      this.zipTime = 0;
      if (fresh || f.speed < 2) this.hangYaw = wrapAngle(yaw);
      this.hangSlope = 0.1;
    }
    // The hanging body turns with the view up to ZIP_TWIST either side of the ride; crossing to the
    // other limit (looking right behind) swings it round smoothly instead of flipping.
    const twist = wrapAngle(this.hangYaw + clamp(wrapAngle(yaw - this.hangYaw), -ZIP_TWIST, ZIP_TWIST));
    if (grab) this.twistYaw = twist;
    else this.twistYaw = wrapAngle(this.twistYaw + wrapAngle(twist - this.twistYaw) * approach(6, dt));
    if (riding) {
      // The grab step still reports the jump's velocity: wait a moment before trusting it.
      if (this.zipTime > 0.05 && f.speed > 0.5) {
        const slope = clamp(Math.atan2(-f.verticalSpeed, f.speed), -0.5, 0.5);
        this.hangSlope += (slope - this.hangSlope) * approach(10, dt);
      }
      const trail = -ZIP_TRAIL * smoothstep(ZIP_FAST_FROM, ZIP_FAST_TO, f.speed);
      this.zipTrail += (trail - this.zipTrail) * approach(1.5, dt);
    }
    this.zipTime = Math.min(this.zipTime + dt, 1e3);
    this.wasRiding = riding;
    this.lastFeet.copy(feet);
    this.hasLastFeet = true;
  }

  /** Camera rotation speed -> a small lag of the arms behind the view (scaled by motionScale). */
  private updateSway(f: BodyFrame, yaw: number, dt: number): void {
    const dYaw = wrapAngle(yaw - this.lastYaw);
    const dPitch = f.pitch - this.lastPitch;
    this.lastYaw = yaw;
    this.lastPitch = f.pitch;
    // First frame after being shown, or a camera cut (respawn, teleport): settle instead of kicking.
    if (!this.hasLast || Math.abs(dYaw) > 1.2 || Math.abs(dPitch) > 1.2) {
      this.hasLast = true;
      this.swayX = 0;
      this.swayY = 0;
      return;
    }
    if (dt <= 0) return;
    const yawRate = clamp(dYaw / dt, -8, 8);
    const pitchRate = clamp(dPitch / dt, -8, 8);
    // Turning left (yaw up) leaves the arms trailing to the right; looking up drops them.
    const tx = clamp(yawRate * SWAY_PER_RAD_S, -SWAY_MAX, SWAY_MAX) * this.motion;
    const ty = clamp(-pitchRate * SWAY_PER_RAD_S, -SWAY_MAX, SWAY_MAX) * this.motion;
    const k = approach(9, dt);
    this.swayX += (tx - this.swayX) * k;
    this.swayY += (ty - this.swayY) * k;
  }

  private updateArms(f: BodyFrame, camera: THREE.PerspectiveCamera, feet: THREE.Vector3, viewYaw: number): void {
    // Follow the camera, and stretch x/y so the arms keep VIEWMODEL_FOV framing at any game FOV.
    // On a zipline the fists hold the real cable, so the arms blend to world-true rendering instead.
    camera.updateWorldMatrix(true, false);
    camera.matrixWorld.decompose(this.rig.position, this.rig.quaternion, this.vTmp);
    this.camPos.copy(this.rig.position);
    const zipW = this.weights[M_ZIP];
    const hanging = zipW > 1e-4;
    const fovScale = lerp(Math.tan(THREE.MathUtils.degToRad(camera.getEffectiveFOV()) / 2) / TAN_VM, 1, zipW);
    this.rig.scale.set(fovScale, fovScale, 1);
    const spread = lerp(clamp((camera.aspect > 0 ? camera.aspect : REF_ASPECT) / REF_ASPECT, 0.7, 1.45), 1, zipW);
    // Hanging, the world-sized arms dissolve near the eye, and fade out entirely once the head has
    // turned well past the hanging body (looking back); otherwise they are fully opaque.
    let opacity = 1;
    if (hanging) {
      // World -> rig space, for the cable-anchored targets.
      this.rig.updateMatrix();
      this.rigInverse.copy(this.rig.matrix).invert();
      this.rigTurnInverse.copy(this.rig.quaternion).invert();
      this.updateHangFrame();
      const headTurn = Math.abs(wrapAngle(viewYaw - this.twistYaw));
      opacity = 1 - zipW * smoothstep(ZIP_TURN_FADE_FROM, ZIP_TURN_FADE_TO, headTurn);
    }
    this.armFade.value.z = hanging ? zipW : 0;
    this.armFade.value.w = opacity;
    // Landing pose: suppressed while a scripted move owns the hands.
    const landW =
      smoothstep(0, 0.45, this.land) * LAND_ARM_AMOUNT * clamp(1 - this.weights[M_VAULT] - this.weights[M_MANTLE], 0, 1);

    for (let a = 0; a < this.armRigs.length; a++) {
      const arm = this.armRigs[a];
      const pose = arm.pose;
      pose.fill(0);
      let total = 0;
      for (let m = 0; m < MOVE_COUNT; m++) {
        const w = this.weights[m];
        if (m === M_ZIP || w < 1e-4) continue;
        this.armMovePose(m, arm.side, f, this.armScratch);
        for (let i = 0; i < ARM_SIZE; i++) pose[i] += this.armScratch[i] * w;
        total += w;
      }
      if (total > 1e-6) for (let i = 0; i < ARM_SIZE; i++) pose[i] /= total;
      // Only the hang is active: the air pose is what it blends from and back to.
      else this.armMovePose(M_AIR, arm.side, f, pose);
      if (landW > 1e-3) lerpArrays(pose, pose, ARM_LAND, landW);

      if (arm.side < 0) {
        // Mirror the canonical right-arm pose across the YZ plane.
        pose[A_X] = -pose[A_X];
        pose[A_RY] = -pose[A_RY];
        pose[A_RZ] = -pose[A_RZ];
        pose[A_PX] = -pose[A_PX];
      }
      pose[A_X] += this.swayX;
      pose[A_Y] += this.swayY;

      const shoulder = this.vShoulder.set(SHOULDER_X * arm.side * spread, SHOULDER_Y, SHOULDER_Z);
      const wrist = this.vWrist.set(pose[A_X] * spread, pose[A_Y], pose[A_Z]);
      const pole = this.vPole.set(pose[A_PX], pose[A_PY], pose[A_PZ]);
      const turn = this.handTurn.setFromEuler(this.euler.set(pose[A_RX], pose[A_RY], pose[A_RZ], 'YXZ'));
      let curl = pose[A_CURL];
      let show = pose[A_SHOW];
      if (hanging) {
        this.hangArm(arm.side, feet);
        shoulder.lerp(this.zipShoulder, zipW);
        wrist.lerp(this.zipWrist, zipW);
        wrist.x += arm.side * ZIP_BLEND_BOW * 4 * zipW * (1 - zipW);
        pole.lerp(this.zipPole, zipW);
        turn.slerp(this.zipTurn, zipW);
        curl = lerp(curl, ZIP_CURL, zipW);
        show = lerp(show, 1, zipW);
      }

      // Fully below the screen (or faded out): skip the draw calls entirely.
      arm.root.visible = show > 0.003 && opacity > 0.003;
      if (arm.root.visible) this.solveArm(arm, shoulder, wrist, pole, turn, curl, lerp(1, ZIP_SLEEVE_THICKNESS, zipW));
    }
  }

  /**
   * World-space axes: ride direction (horizontal), its right, the cable's direction (with the slope),
   * and the hanging body's own facing / right (twisted toward the view).
   */
  private updateHangFrame(): void {
    const c = Math.cos(this.hangYaw);
    const s = Math.sin(this.hangYaw);
    this.hangFwd.set(-s, 0, -c);
    this.hangRight.set(c, 0, -s);
    const flat = Math.cos(this.hangSlope);
    this.hangCable.set(-s * flat, -Math.sin(this.hangSlope), -c * flat);
    const tc = Math.cos(this.twistYaw);
    const ts = Math.sin(this.twistYaw);
    this.twistFwd.set(-ts, 0, -tc);
    this.twistRight.set(tc, 0, -ts);
  }

  /**
   * Zipline grip of one arm, solved in world space from the cable and converted into rig space:
   * zipShoulder, zipWrist, zipPole and zipTurn (hand orientation).
   */
  private hangArm(side: 1 | -1, feet: THREE.Vector3): void {
    const fwd = this.hangFwd;
    const right = this.hangRight;
    // The fist's spot on the cable, which runs ZIP_CABLE_Y above the feet.
    const grip = this.vGrip
      .copy(feet)
      .addScaledVector(UP, ZIP_CABLE_Y)
      .addScaledVector(this.hangCable, side > 0 ? ZIP_AHEAD_R : ZIP_AHEAD_L);
    // Hammer grip: the hand comes up on its own side of the cable, palm toward it, fingers reaching
    // up, in over the top and a little forward; the thumb ends up pointing back along the cable.
    // Hand space: fingers along -Z, back of the hand +Y.
    const zAxis = this.axisZ
      .copy(UP)
      .addScaledVector(right, -side * ZIP_FINGER_IN)
      .addScaledVector(fwd, ZIP_FINGER_FWD)
      .normalize()
      .negate();
    const yAxis = this.axisY.copy(right).multiplyScalar(side);
    yAxis.addScaledVector(zAxis, -yAxis.dot(zAxis)).normalize();
    this.axisX.crossVectors(yAxis, zAxis);
    this.zipTurn.setFromRotationMatrix(this.basis.makeBasis(this.axisX, yAxis, zAxis));
    // Wrist pivot: the grip point minus where the cable passes through the hand.
    this.zipWrist.copy(ZIP_GRIP_IN_HAND).applyQuaternion(this.zipTurn).negate().add(grip).applyMatrix4(this.rigInverse);
    this.zipTurn.premultiply(this.rigTurnInverse);
    // Shoulders shrugged up beside the head (they turn with the body); elbows bend out to the
    // side, a little back and down.
    const bodyRight = this.twistRight;
    const bodyFwd = this.twistFwd;
    this.zipShoulder
      .copy(this.camPos)
      .addScaledVector(bodyRight, side * ZIP_SHOULDER_SIDE)
      .addScaledVector(UP, ZIP_SHOULDER_UP)
      .addScaledVector(bodyFwd, -ZIP_SHOULDER_BACK)
      .applyMatrix4(this.rigInverse);
    this.zipPole
      .copy(bodyRight)
      .multiplyScalar(side * ZIP_POLE_OUT)
      .addScaledVector(UP, -ZIP_POLE_DOWN)
      .addScaledVector(bodyFwd, -ZIP_POLE_BACK)
      .applyQuaternion(this.rigTurnInverse);
  }

  /** Canonical (right-arm) pose of one arm for one move; `side` picks the role in asymmetric moves. */
  private armMovePose(move: number, side: 1 | -1, f: BodyFrame, out: Float32Array): void {
    switch (move) {
      case M_GROUND:
        this.runArm(out, side, f, this.runAmount);
        break;
      case M_AIR:
      case M_ZIP: // (the hang itself is world-anchored, see hangArm)
        lerpArrays(out, ARM_AIR_RISE, ARM_AIR_FALL, this.fall);
        out[A_Y] += Math.sin(f.time * 5.3 + (side > 0 ? 0 : 2.1)) * 0.006 * this.motion;
        break;
      case M_SLIDE:
        if (side === SLIDE_LEAD_ARM) {
          out.set(ARM_SLIDE_LEAD);
          // Small balancing drift.
          out[A_X] += Math.sin(f.time * 2.1) * 0.01 * this.motion;
          out[A_Y] += Math.sin(f.time * 3.4 + 1) * 0.007 * this.motion;
        } else {
          out.set(ARM_SLIDE_TRAIL);
        }
        break;
      case M_WALL:
        if (side === this.wallSide) {
          out.set(ARM_WALL_REACH);
          // The palm skims the wall in time with the steps.
          out[A_Y] += Math.sin(2 * (f.stridePhase + STRIDE_OFFSET)) * 0.008 * this.motion;
        } else {
          this.runArm(out, side, f, 1);
        }
        break;
      case M_VAULT:
        // The left hand lands a touch earlier than the right, which reads less robotic.
        sampleKeys(out, VAULT_KEYS, VAULT_TIMES, clamp(f.moveProgress + (side < 0 ? 0.035 : 0), 0, 1));
        break;
      default:
        sampleKeys(out, MANTLE_KEYS, MANTLE_TIMES, clamp(f.moveProgress + (side < 0 ? 0.02 : 0), 0, 1));
        break;
    }
  }

  /** Sprint pump: the hand swings between a hidden back position and a forward peek. */
  private runArm(out: Float32Array, side: 1 | -1, f: BodyFrame, amount: number): void {
    // Each arm swings with the opposite leg (the right arm with the left leg).
    const phase = f.stridePhase + STRIDE_OFFSET + (side > 0 ? 0 : Math.PI);
    const swing = Math.sin(phase) * (0.55 + 0.45 * this.motion);
    let u = 0.5 + 0.5 * swing;
    u = u * u * (3 - 2 * u); // linger at the ends of the swing like a real arm
    lerpArrays(this.armTmpA, ARM_HIDDEN, ARM_RUN_BACK, amount);
    lerpArrays(this.armTmpB, ARM_HIDDEN, ARM_RUN_FWD, amount);
    lerpArrays(out, this.armTmpA, this.armTmpB, u);
    // Bow the path outward mid-swing so the hand arcs instead of sliding on a line.
    const arc = Math.sin(Math.PI * u) * amount;
    out[A_X] += 0.03 * arc;
    out[A_Y] -= 0.012 * arc;
    out[A_SHOW] = amount;
  }

  /**
   * Two-bone IK from the shoulder to the wrist target (rig space; both may be moved to keep the
   * target in reach), then places the meshes. `pole` hints the elbow's direction, `turn` is the hand,
   * `thickness` scales the girth of the sleeve (upper arm, elbow, forearm and cuff; not the hand).
   */
  private solveArm(
    arm: ArmRig,
    shoulder: THREE.Vector3,
    wrist: THREE.Vector3,
    pole: THREE.Vector3,
    turn: THREE.Quaternion,
    curl: number,
    thickness = 1,
  ): void {
    const dir = this.vDir.subVectors(wrist, shoulder);
    let dist = dir.length();
    if (dist < 1e-5) dir.set(0, 0, -1);
    else dir.divideScalar(dist);

    const L1 = UPPER_ARM_LEN;
    const L2 = FOREARM_LEN;
    const reach = L1 + L2 - 0.002;
    if (dist > reach) {
      // Let the shoulder come forward a little, then clamp the hand to full reach.
      const slide = Math.min(dist - reach, SHOULDER_REACH);
      shoulder.addScaledVector(dir, slide);
      dist -= slide;
      if (dist > reach) {
        wrist.copy(shoulder).addScaledVector(dir, reach);
        dist = reach;
      }
    }
    const minReach = Math.abs(L1 - L2) + 0.05;
    if (dist < minReach) {
      wrist.copy(shoulder).addScaledVector(dir, minReach);
      dist = minReach;
    }
    arm.upper.scale.set(thickness, thickness, 1);
    arm.fore.scale.set(thickness, thickness, 1);
    arm.elbow.scale.setScalar(thickness);

    // Law of cosines for the shoulder angle; the pole hint picks the bending plane.
    const cosA = clamp((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1);
    const sinA = Math.sqrt(1 - cosA * cosA);
    pole.addScaledVector(dir, -pole.dot(dir));
    if (pole.lengthSq() < 1e-8) pole.set(arm.side, -1, 0).addScaledVector(dir, -dir.dot(pole));
    pole.normalize();
    const elbow = this.vElbow.copy(shoulder).addScaledVector(dir, L1 * cosA).addScaledVector(pole, L1 * sinA);

    // Both segments lie in the bending plane, so its normal is a stable "up" for their twist.
    const bend = this.vBend.crossVectors(dir, pole);
    orientSegment(arm.upper, shoulder, elbow, bend);
    orientSegment(arm.fore, elbow, wrist, bend);
    arm.elbow.position.copy(elbow);

    arm.hand.position.copy(wrist);
    arm.hand.quaternion.copy(turn);
    const c = Math.max(0, curl);
    arm.knuckles.rotation.x = -c;
    arm.fingers.rotation.x = -c * 1.25;
    arm.thumbTip.rotation.x = -c * 0.5;
  }

  private updateLegs(f: BodyFrame, feet: THREE.Vector3, yaw: number, height: number): void {
    const p = this.legPoseOut;
    p.fill(0);
    let total = 0;
    for (let m = 0; m < MOVE_COUNT; m++) {
      const w = this.weights[m];
      if (w < 1e-4) continue;
      this.legMovePose(m, f, this.legScratch);
      for (let i = 0; i < LEG_SIZE; i++) p[i] += this.legScratch[i] * w;
      total += w;
    }
    if (total > 0) for (let i = 0; i < LEG_SIZE; i++) p[i] /= total;

    // Landing: knees and hips flex to absorb the impact (the pelvis then drops via the ground lock).
    const squat = this.land * this.weights[M_GROUND];
    if (squat > 1e-3) {
      p[L_RIGHT] += 0.35 * squat;
      p[L_RIGHT + 4] += 0.7 * squat;
      p[L_LEFT] += 0.35 * squat;
      p[L_LEFT + 4] += 0.7 * squat;
    }

    // Ground lock: the lower foot rests on the roof, so the pelvis bobs naturally with the stride.
    const drop = Math.min(Math.max(legDrop(p, L_RIGHT), legDrop(p, L_LEFT)), STAND_HIP_Y);
    const pelvisY = lerp(p[L_PY], drop, clamp(p[L_LOCK], 0, 1));
    // Looking down leans the head out over the toes: move the legs back so the view stays clear.
    // (Hanging, further: past the jacket, so the dangling legs lead out of the bottom of the screen.)
    const zipW = this.weights[M_ZIP];
    const lookShift = lerp(LOOK_DOWN_SHIFT, ZIP_LOOK_DOWN_SHIFT, zipW) * smoothstep(0.35, 1.3, -f.pitch);
    // The body faces the view, except on a zipline: there it hangs facing the ride, turning with
    // the view only as far as ZIP_TWIST while the head looks around freely.
    const viewYaw = yaw;
    yaw += wrapAngle(this.twistYaw - yaw) * zipW;
    // The look-down shift moves the body away from the view (body space), whatever its facing.
    const turn = viewYaw - yaw;
    const shiftX = Math.sin(turn) * lookShift;
    const shiftZ = Math.cos(turn) * lookShift;

    this.legs.position.copy(feet);
    this.legs.rotation.set(0, yaw, 0);
    this.pelvis.position.set(p[L_PX] + shiftX, pelvisY, p[L_PZ] + shiftZ);
    this.pelvis.rotation.set(0, p[L_PYAW], p[L_PROLL], 'YXZ');
    this.legR.apply(p, L_RIGHT);
    this.legL.apply(p, L_LEFT);

    // Jacket torso: hangs from a point below and behind the eye (so its top never shows, whatever
    // the camera bob or lean) down toward the hips. Camera position in the legs' yaw-only frame;
    // "behind" is relative to the view, which only differs from the legs' facing when hanging.
    const dx = this.camPos.x - feet.x;
    const dz = this.camPos.z - feet.z;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const back = TORSO_BACK + lookShift;
    const chest = this.vNeck.set(
      dx * cosY - dz * sinY + Math.sin(turn) * back,
      this.camPos.y - feet.y - TORSO_DROP,
      dx * sinY + dz * cosY + Math.cos(turn) * back,
    );
    const waist = this.vHips.set(p[L_PX] + shiftX, pelvisY + 0.05, p[L_PZ] + shiftZ);
    // Keep the jacket's front (the zip side, local +Y) facing the body's front: "right x axis"
    // instead of a fixed forward hint, which would roll the jacket when the hips sit off to one
    // side of a reclined torso (slide).
    const front = this.vTmp.subVectors(waist, chest).normalize().crossVectors(RIGHT, this.vTmp);
    orientSegment(this.torso, chest, waist, front);
    // Stretch the jacket so its hem always covers the hips: a slide reclines the body and moves the
    // pelvis forward, which would otherwise leave the pelvis block poking out in front of the jacket.
    this.torso.scale.set(1, 1, clamp(chest.distanceTo(waist) / TORSO_LEN, 0.85, 1.6));
    // The hips lean with the jacket (the chest hangs behind the eye, so it always leans back a
    // little, and a lot in a slide), keeping the pelvis block inside the jacket instead of poking
    // through its front. The rotation is about the hip joints, so the thighs are unaffected.
    const lean = Math.atan2(chest.z - waist.z, chest.y - waist.y);
    this.pelvisMesh.rotation.x = clamp(lean, -0.5, 1.4) + p[L_PPITCH];

    this.shadowProxy.position.copy(feet);
    this.shadowProxy.rotation.set(0, yaw, 0);
    this.proxyPelvis.position.set(p[L_PX], pelvisY, p[L_PZ]);
    this.proxyPelvis.rotation.set(0, p[L_PYAW], p[L_PROLL], 'YXZ');
    this.proxyLegR.apply(p, L_RIGHT);
    this.proxyLegL.apply(p, L_LEFT);
    // Proxy torso from the hips to the neck; the head sits at eye height, so slides stay low and long.
    const headY = Math.max(height - 0.13, pelvisY + 0.38);
    const hips = this.vHips.set(p[L_PX], pelvisY + 0.08, p[L_PZ]);
    const neck = this.vNeck.set(0, headY - 0.18, 0.05);
    orientSegment(this.proxyTorso, hips, neck, FORWARD);
    this.proxyTorso.scale.set(1, 1, Math.max(0.05, hips.distanceTo(neck)));
    this.proxyHead.position.set(0, headY, 0.03);
    this.proxyArmR.position.set(0.19, neck.y - 0.03, neck.z);
    this.proxyArmR.rotation.set(p[L_ARM_R], 0, p[L_ARM_R + 1]);
    this.proxyArmL.position.set(-0.19, neck.y - 0.03, neck.z);
    this.proxyArmL.rotation.set(p[L_ARM_L], 0, -p[L_ARM_L + 1]);
  }

  private legMovePose(move: number, f: BodyFrame, out: Float32Array): void {
    switch (move) {
      case M_GROUND:
        this.runLegs(out, f, this.legAmount, 0);
        out[L_LOCK] = 1;
        break;
      case M_AIR:
        lerpArrays(out, LEG_AIR_RISE, LEG_AIR_FALL, this.fall);
        break;
      case M_SLIDE:
        out.set(LEG_SLIDE);
        break;
      case M_WALL:
        this.runLegs(out, f, 1, this.wallSide);
        break;
      case M_VAULT:
        sampleKeys(out, LEG_VAULT_KEYS, LEG_VAULT_TIMES, f.moveProgress);
        break;
      case M_ZIP:
        this.hangLegs(out, f);
        break;
      default:
        sampleKeys(out, LEG_MANTLE_KEYS, LEG_MANTLE_TIMES, f.moveProgress);
        break;
    }
  }

  /**
   * Zipline: the legs dangle from the shoulders like a pendulum (+ = feet forward). A catch swing
   * after the grab dies away, a gentle sway keeps going (livelier at speed, as the wind buffets the
   * legs) and the legs trail back as the ride picks up speed. Closed-form in time, so no frame
   * length can make it diverge.
   */
  private hangLegs(out: Float32Array, f: BodyFrame): void {
    out.set(LEG_ZIP);
    const m = this.motion;
    const t = this.zipTime;
    const fast = smoothstep(ZIP_FAST_FROM, ZIP_FAST_TO, f.speed);
    const sway = (0.035 + 0.045 * fast) * m;
    const phase = f.time * 2.6 + 0.6 * Math.sin(f.time * 0.77);
    const swing =
      this.zipTrail + m * 0.22 * Math.exp(-1.3 * t) * Math.sin(3.3 * t) + sway * Math.sin(phase);
    const roll = (0.02 + 0.03 * fast) * m * Math.sin(f.time * 1.9 + 1.3);
    out[L_PX] += ZIP_PIVOT * Math.sin(roll);
    out[L_PY] += ZIP_PIVOT * (1 - Math.cos(swing));
    out[L_PZ] -= ZIP_PIVOT * Math.sin(swing);
    out[L_PROLL] += roll;
    // The thighs swing with the body; the shins lag a little behind them, the feet stay relaxed.
    const lag = sway * 1.4 * Math.cos(phase);
    out[L_RIGHT] += swing;
    out[L_LEFT] += swing;
    out[L_RIGHT + 4] += lag;
    out[L_LEFT + 4] += lag * 0.8;
    out[L_RIGHT + 5] += swing * 0.7;
    out[L_LEFT + 5] += swing * 0.7;
  }

  /** Run cycle; `amount` 0 = standing, ~0.7 running, 1 = sprinting. `wall` tilts the feet onto a wall. */
  private runLegs(out: Float32Array, f: BodyFrame, amount: number, wall: number): void {
    const phaseL = f.stridePhase + STRIDE_OFFSET;
    this.legCycle(out, L_LEFT, phaseL, amount);
    this.legCycle(out, L_RIGHT, phaseL + Math.PI, amount);
    out[L_PX] = 0;
    out[L_PY] = STAND_HIP_Y;
    out[L_PZ] = 0.05 + 0.06 * amount; // hips trail the head when leaning into a sprint
    out[L_PYAW] = 0;
    out[L_PROLL] = 0.34 * wall; // wall on the right (+1) swings the feet to the right
    out[L_PPITCH] = 0.12 * amount;
    out[L_LOCK] = 0;
    // Proxy arms swing against the legs; on a wall the wall-side arm reaches out to it.
    const armAmp = 0.12 + 0.9 * amount;
    out[L_ARM_R] = armAmp * Math.sin(phaseL);
    out[L_ARM_R + 1] = 0.12;
    out[L_ARM_L] = armAmp * Math.sin(phaseL + Math.PI);
    out[L_ARM_L + 1] = 0.12;
    if (wall !== 0) {
      const o = wall > 0 ? L_ARM_R : L_ARM_L;
      out[o] = 0.5;
      out[o + 1] = 1.25;
    }
  }

  /**
   * One leg of the run cycle. sin(phase) > 0 = thigh forward of its mid position; the knee folds
   * most mid-swing (just after the thigh passes under the hip) and is still bent when the thigh is
   * fully forward, so a sprint reads as a cycle rather than a lunge.
   */
  private legCycle(out: Float32Array, o: number, phase: number, amount: number): void {
    const s = Math.sin(phase);
    const b = 0.5 + 0.5 * Math.cos(phase - 0.3);
    const fold = b * b;
    const hip = amount * (0.3 + 0.68 * s);
    const knee = 0.07 + amount * (1.9 * fold + 0.22 * Math.max(0, -Math.cos(phase)));
    out[o] = hip;
    out[o + 1] = 0.035;
    out[o + 2] = 0.1;
    out[o + 3] = 0;
    out[o + 4] = knee;
    // Foot flat while it carries weight; during the swing it trails the shin with the toes pointed.
    const swingFoot = Math.pow(0.5 + 0.5 * Math.cos(phase - 0.1), 1.5);
    out[o + 5] = swingFoot * (hip - knee - 0.35 * amount);
  }

  // ---------------------------------------------------------------------------------------------
  // Construction
  // ---------------------------------------------------------------------------------------------

  private geo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private material<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private addMesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  /** Builds one arm (sleeve, elbow, red cuff band, fingerless glove, fingers, thumb). */
  private buildArm(
    side: 1 | -1,
    sleeve: THREE.Material,
    sleeveDark: THREE.Material,
    band: THREE.Material,
    glove: THREE.Material,
    skin: THREE.Material,
  ): ArmRig {
    const root = new THREE.Group();
    root.name = side > 0 ? 'ArmRight' : 'ArmLeft';
    this.rig.add(root);

    const upper = new THREE.Group();
    root.add(upper);
    this.addMesh(upper, this.geo(tubeAlongZ(0.056, 0.047, UPPER_ARM_LEN + 0.02, 7)), sleeve);

    const elbow = this.addMesh(root, this.geo(new THREE.SphereGeometry(0.047, 7, 5)), sleeve);

    const fore = new THREE.Group();
    root.add(fore);
    this.addMesh(fore, this.geo(tubeAlongZ(0.047, 0.038, FOREARM_LEN - 0.024, 7)), sleeve);
    // Slightly darker storm cuff, then the thin red accent band right at the wrist.
    const cuff = this.geo(tubeAlongZ(0.041, 0.041, 0.022, 7).translate(0, 0, -(FOREARM_LEN - 0.046)));
    this.addMesh(fore, cuff, sleeveDark);
    const bandGeo = this.geo(tubeAlongZ(0.0425, 0.0425, 0.011, 7).translate(0, 0, -(FOREARM_LEN - 0.027)));
    this.addMesh(fore, bandGeo, band);

    // Hand, modelled palm down with fingers along -Z; the thumb is on the inner side (-X for right).
    const hand = new THREE.Group();
    root.add(hand);
    const palm = squeeze(box(0.078, 0.03, 0.088, 0, 0, -0.05), (_x, _y, z) => z > -0.02, 0.82, 0.9);
    const gloveCuff = tubeAlongZ(0.035, 0.035, 0.032, 8).translate(0, 0, 0.02);
    this.addMesh(hand, this.geo(merge([palm, gloveCuff])), glove);

    const knuckles = new THREE.Group();
    knuckles.position.set(0, -0.002, -0.093);
    hand.add(knuckles);
    // Fingerless glove: the glove covers the first finger segment, bare fingers continue past it.
    this.addMesh(knuckles, this.geo(box(0.078, 0.025, 0.03, 0, 0, -0.013)), glove);
    const fingers = new THREE.Group();
    fingers.position.set(0, 0, -0.027);
    knuckles.add(fingers);
    const fingerX = [-0.0291, -0.0097, 0.0097, 0.0291]; // index .. little finger for the right hand
    const fingerLen = [0.05, 0.056, 0.052, 0.042];
    const fingerParts: THREE.BufferGeometry[] = [];
    for (let i = 0; i < 4; i++) {
      fingerParts.push(box(0.0184, 0.019, fingerLen[i], side * fingerX[i], 0, -fingerLen[i] / 2));
    }
    this.addMesh(fingers, this.geo(merge(fingerParts)), skin);

    const thumb = new THREE.Group();
    thumb.position.set(side * -0.036, -0.008, -0.024);
    thumb.rotation.set(-0.3, side * 0.62, side * -0.45, 'YXZ');
    hand.add(thumb);
    this.addMesh(thumb, this.geo(box(0.025, 0.022, 0.04, 0, 0, -0.018)), glove);
    const thumbTip = new THREE.Group();
    thumbTip.position.set(0, 0, -0.036);
    thumb.add(thumbTip);
    this.addMesh(thumbTip, this.geo(box(0.02, 0.019, 0.032, 0, 0, -0.015)), skin);

    return { side, root, upper, fore, elbow, hand, knuckles, fingers, thumbTip, pose: new Float32Array(ARM_SIZE) };
  }

  /**
   * Red shoe upper in the ankle frame (ankle joint at the origin; sole bottom at y = -ANKLE_HEIGHT,
   * heel at z = +HEEL_LEN, toe at z = -TOE_LEN). The toe box slopes down to the sole.
   */
  private buildShoeUpper(): THREE.BufferGeometry {
    const upper = box(0.1, 0.082, 0.255, 0, -0.02, -0.068);
    // Lower and narrow the front top edge into a toe box.
    return squeeze(upper, (_x, y, z) => z < -0.13 && y > -0.03, 0.86, 1, -0.04);
  }

  /** White midsole, heel counter and a diagonal side stripe (one geometry). */
  private buildShoeTrim(): THREE.BufferGeometry {
    const sole = box(0.108, 0.032, 0.29, 0, -ANKLE_HEIGHT + 0.016, -0.07);
    const heel = box(0.104, 0.055, 0.048, 0, -0.033, HEEL_LEN - 0.02);
    const stripe = new THREE.BoxGeometry(0.104, 0.018, 0.13).rotateX(-0.42).translate(0, -0.033, -0.052);
    return merge([sole, heel, stripe]);
  }
}
