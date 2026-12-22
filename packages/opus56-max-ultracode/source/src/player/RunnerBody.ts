import * as THREE from 'three';
import { SUN_DIRECTION } from '../render/atmosphere';
import { TUNING } from './tuning';
import type { MoveMode, PlayerEvent, PlayerState, ScriptedMove } from './PlayerState';
import { SIDES } from './body/anatomy';
import { buildBodyGeometry } from './body/bodyGeometry';
import { Pose } from './body/Pose';
import * as poses from './body/poses';
import { Rig } from './body/Rig';

/** The body does not shade itself: shadows are looked up this many metres closer to the sun, clear of its own. */
const SHADOW_CLEARANCE = 1.3;

/** The pose for each way of moving, and how quickly the body settles into it (per second). */
const MOVES: Record<MoveMode, { pose: (pose: Pose, motion: poses.Motion) => void; pace: number }> = {
  ground: { pose: poses.run, pace: 24 },
  crouch: { pose: poses.crouch, pace: 22 },
  air: { pose: poses.air, pace: 18 },
  slide: { pose: poses.slide, pace: 26 },
  wallrun: { pose: poses.wallRun, pace: 26 },
  vault: { pose: poses.vault, pace: 38 },
  mantle: { pose: poses.climb, pace: 38 },
  zipline: { pose: poses.cable, pace: 20 },
};
const MODES = Object.keys(MOVES) as MoveMode[];
/** Fastest a knee or elbow swings round to the other side of its limb, in radians per second. */
const JOINT_SWING = 13;
/** On the cable, the hand the runner looks towards lets go past the first angle and takes hold again within the second. */
const LET_GO = Math.sin(0.3);
const TAKE_HOLD = Math.sin(0.17);
const UP = new THREE.Vector3(0, 1, 0);
/** Parts of the body nearer to the eye than the second distance are drawn no nearer than the first, in metres. */
const NEAREST = 0.2;
const NEAR = 0.4;

/** How much a pose counts. It chases `lead`, which chases the goal, so that it eases in as well as out. */
interface Weight {
  lead: number;
  value: number;
}

export interface BodyFrame {
  dt: number;
  body: PlayerState;
  camera: THREE.PerspectiveCamera;
  /** Feet position and running cycle, interpolated between simulation steps. */
  x: number;
  y: number;
  z: number;
  stride: number;
  yaw: number;
  pitch: number;
  /** Free height below the feet. */
  clearance: number;
}

/**
 * The runner's own body, as far as they can see it, and the shadow they cast.
 *
 * Every way of moving has a pose that is worked out afresh each frame. The body
 * is a weighted mix of the poses of the current move and the ones it is still
 * coming out of, so nothing ever snaps from one position to the next.
 */
export class RunnerBody {
  readonly object = new THREE.Group();

  private readonly rig = new Rig();
  private readonly head: THREE.Mesh;
  private readonly neck: THREE.Mesh;
  private readonly weights: Record<MoveMode, Weight>;
  private readonly mixed = new Pose();
  private readonly single = new Pose();
  private readonly brace = new Pose();
  /** Seconds since the hands last flew up to catch a fall or a wall, and how much they had to. */
  private braceTime = Infinity;
  private braceStrength = 0;
  private script: ScriptedMove | null = null;
  /** Which hands are on the cable. */
  private readonly holding: [boolean, boolean] = [true, true];
  /** Where the hands take hold, in the world. */
  private readonly grip = new THREE.Vector3();
  private readonly crossbar = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly frame = { x: 0, y: 0, z: 0, sin: 0, cos: 1 };
  private readonly motion: poses.Motion = {
    eye: new THREE.Vector3(0, TUNING.body.eyeStand, 0),
    pitch: 0,
    speed: 0,
    travelX: 0,
    travelZ: -1,
    rise: 0,
    clearance: 0,
    stride: 0,
    time: 0,
    lead: 1,
    support: 1,
    grip: new THREE.Vector3(),
    wall: 1,
    wallX: 0,
    wallZ: -1,
    wallDistance: TUNING.body.radius,
    cableTime: 0,
    cable: new THREE.Vector3(0, 0, -1),
    swing: new THREE.Vector3(),
    free: [0, 0],
    groundAt: () => 0,
  };

  constructor() {
    this.weights = Object.fromEntries(MODES.map((mode) => [mode, { lead: 0, value: 0 }])) as Record<MoveMode, Weight>;
    this.reset();

    const body = new THREE.SkinnedMesh(buildBodyGeometry(), createBodyMaterial());
    // The joints are given in the runner's space, not in the world.
    body.bindMode = THREE.DetachedBindMode;
    body.bind(this.rig.skeleton, new THREE.Matrix4());
    body.frustumCulled = false;
    body.castShadow = true;
    body.receiveShadow = true;

    // The camera sits inside the head, so only the shadows of head and neck may show.
    const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.head = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), unseen);
    this.head.scale.set(0.085, 0.12, 0.105);
    this.head.castShadow = true;
    this.neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1, 10), unseen);
    this.neck.castShadow = true;
    this.object.add(body, this.head, this.neck);
  }

  handle(event: PlayerEvent): void {
    switch (event.type) {
      case 'land':
        this.startBrace(event.hard ? 1 : poses.smooth(11, 24, event.impact) * 0.7);
        break;
      case 'bump':
        this.startBrace(Math.min(1, event.impact / 8));
        break;
      case 'vault':
      case 'mantle':
        this.motion.support = event.side;
        break;
      case 'ziplineStart':
        this.motion.cableTime = 0;
        break;
      default:
        break;
    }
  }

  /** Back to standing, for respawns. */
  reset(): void {
    for (const mode of MODES) {
      const share = mode === 'ground' ? 1 : 0;
      Object.assign(this.weights[mode], { lead: share, value: share });
    }
    this.rig.reset();
    this.braceTime = Infinity;
    this.script = null;
    this.motion.travelX = 0;
    this.motion.travelZ = -1;
  }

  update(frame: BodyFrame): void {
    const { rig, mixed, object } = this;
    this.follow(frame);
    this.blend(frame.body.mode, frame.dt);
    this.addBrace(frame.dt);

    const { eye, pitch, cable } = this.motion;
    rig.apply(mixed, eye, poses.smooth(0.3, 1.3, -pitch), JOINT_SWING * frame.dt);
    const riding = frame.body.mode === 'zipline';
    rig.placeHandle(riding ? poses.handleAt(this.crossbar, this.motion) : null, cable);
    this.placeHead(eye);
    object.position.set(frame.x, frame.y, frame.z);
    object.rotation.y = frame.yaw;
  }

  private placeHead(eye: THREE.Vector3): void {
    const { head, neck, rig, along } = this;
    head.position.set(eye.x, eye.y + 0.03, eye.z + 0.08);
    along.subVectors(head.position, rig.neck);
    neck.position.addVectors(head.position, rig.neck).multiplyScalar(0.5);
    neck.scale.y = along.length();
    neck.quaternion.setFromUnitVectors(UP, along.normalize());
  }

  /** Describes this moment in the runner's own space. */
  private follow({ dt, body, camera, x, y, z, stride, yaw, pitch, clearance }: BodyFrame): void {
    const { motion, frame } = this;
    const sin = Math.sin(yaw);
    const cos = Math.cos(yaw);
    Object.assign(frame, { x, y, z, sin, cos });

    this.toLocal(motion.eye.copy(camera.position));
    motion.pitch = pitch;
    motion.speed = body.speed;
    motion.stride = stride;
    motion.time += dt;
    motion.cableTime += dt;
    if (motion.speed > 0.4) {
      motion.travelX = (body.vx * cos - body.vz * sin) / motion.speed;
      motion.travelZ = (body.vx * sin + body.vz * cos) / motion.speed;
    }

    // What a move needs to know is kept until the body has come out of it again.
    if (body.mode === 'air') {
      motion.rise = body.vy;
      motion.clearance = clearance;
    } else if (body.mode === 'wallrun') {
      motion.wall = body.wallSide === -1 ? -1 : 1;
      motion.wallX = body.wallTx * cos - body.wallTz * sin;
      motion.wallZ = body.wallTx * sin + body.wallTz * cos;
      motion.wallDistance = body.wallDistance;
    } else if (body.mode === 'zipline') {
      const { swing } = body;
      motion.cable.set(body.vx * cos - body.vz * sin, body.vy, body.vx * sin + body.vz * cos).normalize();
      motion.swing.set(swing.x * cos - swing.z * sin, swing.y, swing.x * sin + swing.z * cos);
      this.holdOn(dt);
    }
    if (body.script && body.script !== this.script) {
      this.grip.set(body.script.gripX, body.script.gripY, body.script.gripZ);
    }
    this.script = body.script;
    this.toLocal(motion.grip.copy(this.grip));

    // Whichever foot was down last pushes off, and the other one leads.
    const airborne = this.weights.air.value + this.weights.slide.value > 0.25;
    if (!airborne) motion.lead = Math.floor(stride / Math.PI) % 2 === 0 ? 1 : 0;

    const { ground } = body;
    motion.groundAt = (localX, localZ) => {
      if (ground?.shape !== 'ramp') return 0;
      const height = ground.topAt(x + localX * cos + localZ * sin, z - localX * sin + localZ * cos) - y;
      return Math.min(0.45, Math.max(-0.45, height));
    };
  }

  /** Looking off to one side, the runner hangs from the other hand: the near arm would be right in front of the eyes. */
  private holdOn(dt: number): void {
    const { cable, free } = this.motion;
    const right = cable.x / (Math.hypot(cable.x, cable.z) || 1);
    for (const [index, side] of SIDES.entries()) {
      const away = -side * right;
      if (away > LET_GO) this.holding[index] = false;
      else if (away < TAKE_HOLD) this.holding[index] = true;
      free[index]! += ((this.holding[index] ? 0 : 1) - free[index]!) * (1 - Math.exp(-13 * dt));
    }
  }

  private toLocal(point: THREE.Vector3): void {
    const { x, y, z, sin, cos } = this.frame;
    const dx = point.x - x;
    const dz = point.z - z;
    point.set(dx * cos - dz * sin, point.y - y, dx * sin + dz * cos);
  }

  private blend(current: MoveMode, dt: number): void {
    const { weights, mixed, single, motion } = this;
    const share = 1 - Math.exp(-MOVES[current].pace * dt);
    let total = 0;
    for (const mode of MODES) {
      const weight = weights[mode];
      weight.lead += ((mode === current ? 1 : 0) - weight.lead) * share;
      weight.value += (weight.lead - weight.value) * share;
      if (mode !== current && weight.value < 0.003) weight.value = 0;
      total += weight.value;
    }
    mixed.clear();
    for (const mode of MODES) {
      const weight = weights[mode].value / total;
      if (weight === 0) continue;
      single.clear();
      MOVES[mode].pose(single, motion);
      mixed.add(single, weight);
    }
  }

  private startBrace(strength: number): void {
    if (strength < 0.05) return;
    this.braceTime = 0;
    this.braceStrength = strength;
  }

  /** Throws the hands out for a moment on a heavy landing or when running into something. */
  private addBrace(dt: number): void {
    this.braceTime += dt;
    if (this.braceTime > 0.6) return;
    const weight = this.braceStrength * poses.smooth(0, 0.08, this.braceTime) * (1 - poses.smooth(0.16, 0.55, this.braceTime));
    this.brace.clear();
    poses.brace(this.brace, this.motion);
    for (const [index, hand] of this.mixed.hands.entries()) {
      hand.scale(1 - weight);
      hand.add(this.brace.hands[index]!, weight);
    }
  }
}

/**
 * Plain cloth shading that takes shadows from the world but not from the body itself. A sleeve right beside the eye
 * is moved away from it along the line of sight: it looks just the same there, and the camera cannot cut it open.
 */
function createBodyMaterial(): THREE.MeshStandardMaterial {
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  material.onBeforeCompile = (shader) => {
    const { x, y, z } = SUN_DIRECTION.clone().multiplyScalar(SHADOW_CLEARANCE);
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', /* glsl */ `
      #include <project_vertex>
      float eyeDistance = max( length( mvPosition.xyz ), 0.001 );
      if ( eyeDistance < ${NEAR.toFixed(2)} ) {
        mvPosition.xyz *= mix( ${NEAREST.toFixed(2)}, ${NEAR.toFixed(2)}, eyeDistance / ${NEAR.toFixed(2)} ) / eyeDistance;
        gl_Position = projectionMatrix * mvPosition;
      }
    `).replace('#include <shadowmap_vertex>', /* glsl */ `
      #include <shadowmap_vertex>
      #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
        vDirectionalShadowCoord[ 0 ] = directionalShadowMatrix[ 0 ] * ( worldPosition + vec4( ${x.toFixed(4)}, ${y.toFixed(4)}, ${z.toFixed(4)}, 0.0 ) );
      #endif
    `);
  };
  return material;
}
