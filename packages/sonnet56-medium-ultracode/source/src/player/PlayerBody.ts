/**
 * Procedural first-person arms and legs.
 *
 * Arms hang off the camera. Their poses are authored in normalised screen
 * coordinates plus a depth, so framing is independent of FOV and aspect.
 * Legs live in the world in a yaw-only frame whose origin is level with the eye.
 *
 * Everything is drawn as a depth-cleared overlay: a marker mesh wipes the depth
 * buffer after the world (including its transparent objects) has been drawn, so
 * limbs never clip into walls.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GameEvent, PlayerState } from '../types';

const OVERLAY_ORDER = 1000;
const Y_AXIS = new THREE.Vector3(0, 1, 0);

// Arm pose layout. Wrist and elbow are (screen x, screen y, depth); SY is shoulder height.
const WX = 0, WY = 1, WD = 2, EX = 3, EY = 4, ED = 5, PX = 6, PY = 7, PZ = 8, CURL = 9, SY = 10;
// Leg pose layout: hip, foot, knee pole (all body space), shoe pitch.
const HX = 0, HY = 1, HZ = 2, FX = 3, FY = 4, FZ = 5, KX = 6, KY = 7, KZ = 8, TOE = 9;
const POSE_SIZE = 11;

const THIGH = 0.44;
const SHIN = 0.44;

interface Arm {
  side: -1 | 1;
  upper: THREE.Mesh;
  fore: THREE.Mesh;
  elbow: THREE.Mesh;
  hand: THREE.Object3D;
  knuckles: THREE.Object3D;
  tips: THREE.Object3D;
  thumb: THREE.Object3D;
  target: Float64Array;
  pose: Float64Array;
}

interface Leg {
  side: -1 | 1;
  hip: THREE.Mesh;
  thigh: THREE.Mesh;
  knee: THREE.Mesh;
  shin: THREE.Mesh;
  shoe: THREE.Object3D;
  target: Float64Array;
  pose: Float64Array;
}

/** Tapered tube from y=0 to y=length following a radius profile of [t, r] pairs. */
function tube(length: number, profile: ReadonlyArray<readonly [number, number]>): THREE.BufferGeometry {
  const points = profile.map(([t, r]) => new THREE.Vector2(r, t * length));
  return new THREE.LatheGeometry(points, 14);
}

function box(w: number, h: number, d: number, r: number, x = 0, y = 0, z = 0): THREE.BufferGeometry {
  return new RoundedBoxGeometry(w, h, d, 2, r).translate(x, y, z);
}

/** Capsule lying along Z, centred on (x, y, z). */
function digit(radius: number, length: number, x: number, y: number, z: number): THREE.BufferGeometry {
  return new THREE.CapsuleGeometry(radius, length, 3, 8).rotateX(Math.PI / 2).translate(x, y, z);
}

export class PlayerBody {
  private readonly armRoot = new THREE.Object3D();
  private readonly legRoot = new THREE.Object3D();
  private readonly marker: THREE.Mesh;
  private readonly pelvis = new THREE.Object3D();
  private readonly arms: Arm[];
  private readonly legs: Leg[];
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];
  private readonly camera: THREE.PerspectiveCamera;

  private phase = 0;
  private time = 0;
  private jumpTime = 0;
  private landTime = 0;
  private landStrength = 0;
  private vaultSide: -1 | 1 = 1;
  private lastMode: PlayerState['mode'] = 'ground';
  private snap = true;
  private visible = true;

  // Scratch objects so update() never allocates.
  private readonly a = new THREE.Vector3();
  private readonly b = new THREE.Vector3();
  private readonly c = new THREE.Vector3();
  private readonly dir = new THREE.Vector3();
  private readonly pole = new THREE.Vector3();
  private readonly bx = new THREE.Vector3();
  private readonly by = new THREE.Vector3();
  private readonly bz = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();

  constructor(camera: THREE.PerspectiveCamera, scene: THREE.Scene) {
    this.camera = camera;

    const jacket = this.material(0xe4e7ec, 0.72);
    const jacketSeam = this.material(0x8d97a6, 0.7);
    // a clear step darker than the roofs, so legs read when looking down
    const trousers = this.material(0xaeb0b4, 0.85);
    const glove = this.material(0x2b2f36, 0.55);
    const gloveDark = this.material(0x1a1d22, 0.7);
    const vermilion = this.material(0xe8391d, 0.45);
    const shoeUpper = this.material(0x262b33, 0.5);

    // Overlay marker: invisible itself, clears depth just before the body draws.
    const markerMat = new THREE.MeshBasicMaterial({ transparent: true, colorWrite: false, depthWrite: false, depthTest: false });
    this.materials.push(markerMat);
    this.marker = this.mesh(new THREE.PlaneGeometry(0.001, 0.001), markerMat, scene);
    this.marker.renderOrder = OVERLAY_ORDER - 1;
    this.marker.receiveShadow = false;
    this.marker.onBeforeRender = (renderer) => {
      renderer.state.buffers.depth.setMask(true);
      renderer.clearDepth();
    };

    // ---- arms -----------------------------------------------------------
    const upperGeo = tube(0.3, [[0, 0], [0.02, 0.05], [0.4, 0.049], [0.7, 0.043], [1, 0.043], [1.02, 0]]);
    // Forearm: slight fabric folds and a snug ribbed cuff.
    const foreGeo = tube(0.28, [
      [0, 0], [0.01, 0.043], [0.18, 0.047], [0.28, 0.041], [0.36, 0.045], [0.6, 0.038],
      [0.84, 0.033], [0.86, 0.039], [0.99, 0.037], [1, 0],
    ]);
    const seamGeo = new THREE.TorusGeometry(0.042, 0.004, 4, 18).rotateX(Math.PI / 2);
    const elbowGeo = new THREE.SphereGeometry(0.044, 12, 8);
    const cuffGeo = tube(0.05, [[0, 0.033], [0.5, 0.036], [1, 0.031]]).rotateX(-Math.PI / 2).translate(0, 0, 0.02);
    const bandGeo = new THREE.TorusGeometry(0.0355, 0.0055, 6, 20).translate(0, 0, 0.002);
    const palmGeo = box(0.084, 0.034, 0.085, 0.015, 0, 0, -0.062);
    const plateGeo = box(0.062, 0.01, 0.038, 0.005, 0, 0.019, -0.072);

    const fingerX = [-0.03, -0.01, 0.01, 0.03];
    const rowA = mergeGeometries(fingerX.map((x) => digit(0.0105, 0.028, x, 0, -0.019)));
    const rowB = mergeGeometries(fingerX.map((x) => digit(0.0098, 0.022, x, 0, -0.015)));
    const thumbGeo = digit(0.0125, 0.042, 0, 0, -0.026);

    this.arms = ([-1, 1] as const).map((side): Arm => {
      const upper = this.mesh(upperGeo, jacket, this.armRoot);
      const fore = this.mesh(foreGeo, jacket, this.armRoot);
      this.mesh(seamGeo, jacketSeam, fore).position.y = 0.232;
      const elbow = this.mesh(elbowGeo, jacket, this.armRoot);

      const hand = new THREE.Object3D();
      this.armRoot.add(hand);
      this.mesh(cuffGeo, glove, hand);
      this.mesh(bandGeo, vermilion, hand);
      this.mesh(palmGeo, glove, hand);
      this.mesh(plateGeo, gloveDark, hand);
      const knuckles = this.mesh(rowA, glove, hand);
      knuckles.position.z = -0.103;
      const tips = this.mesh(rowB, gloveDark, knuckles);
      tips.position.z = -0.04;
      const thumb = this.mesh(thumbGeo, glove, hand);
      thumb.position.set(-side * 0.04, -0.008, -0.038);

      return { side, upper, fore, elbow, hand, knuckles, tips, thumb, target: new Float64Array(POSE_SIZE), pose: new Float64Array(POSE_SIZE) };
    });

    // ---- legs -----------------------------------------------------------
    const thighGeo = tube(THIGH, [[0, 0], [0.01, 0.08], [0.3, 0.082], [0.5, 0.067], [0.56, 0.074], [0.62, 0.065], [0.82, 0.062], [0.9, 0.068], [1, 0.059], [1.01, 0]]);
    const shinGeo = tube(SHIN, [[0, 0], [0.01, 0.06], [0.1, 0.066], [0.16, 0.058], [0.28, 0.063], [0.6, 0.049], [0.74, 0.046], [0.78, 0.056], [0.82, 0.047], [0.88, 0.058], [0.93, 0.048], [0.98, 0.045], [1, 0]]);
    const hipGeo = new THREE.SphereGeometry(0.084, 14, 10);
    const kneeGeo = new THREE.SphereGeometry(0.066, 14, 10);
    const pocketGeo = new THREE.TorusGeometry(0.075, 0.004, 4, 20).rotateX(Math.PI / 2);

    // Shoe origin is the ankle, toe towards -Z.
    const upperShoeGeo = mergeGeometries([
      box(0.112, 0.064, 0.235, 0.03, 0, -0.022, -0.05),
      box(0.098, 0.06, 0.11, 0.028, 0, 0.012, -0.002),
    ]);
    const soleGeo = mergeGeometries([
      box(0.124, 0.034, 0.268, 0.015, 0, -0.064, -0.051),
      box(0.114, 0.026, 0.06, 0.012, 0, -0.04, -0.162),
      box(0.104, 0.05, 0.028, 0.012, 0, -0.03, 0.068),
    ]);
    const trimGeo = mergeGeometries([
      box(0.05, 0.014, 0.09, 0.006, 0, 0.012, -0.095),
      box(0.104, 0.02, 0.092, 0.009, 0, 0.042, 0.002),
      box(0.118, 0.02, 0.1, 0.009, 0, -0.035, -0.12),
    ]);

    this.legs = ([-1, 1] as const).map((side): Leg => {
      const hip = this.mesh(hipGeo, trousers, this.legRoot);
      const thigh = this.mesh(thighGeo, trousers, this.legRoot);
      this.mesh(pocketGeo, jacketSeam, thigh).position.y = THIGH * 0.66;
      const knee = this.mesh(kneeGeo, trousers, this.legRoot);
      const shin = this.mesh(shinGeo, trousers, this.legRoot);
      const shoe = new THREE.Object3D();
      this.legRoot.add(shoe);
      this.mesh(upperShoeGeo, shoeUpper, shoe);
      this.mesh(soleGeo, vermilion, shoe);
      this.mesh(trimGeo, vermilion, shoe);
      shoe.scale.setScalar(1.08);
      return { side, hip, thigh, knee, shin, shoe, target: new Float64Array(POSE_SIZE), pose: new Float64Array(POSE_SIZE) };
    });

    this.mesh(box(0.27, 0.13, 0.16, 0.06), trousers, this.pelvis);
    this.mesh(box(0.285, 0.07, 0.175, 0.03, 0, 0.08, 0.005), jacket, this.pelvis);
    this.mesh(box(0.29, 0.022, 0.18, 0.008, 0, 0.042, 0.005), gloveDark, this.pelvis);
    this.legRoot.add(this.pelvis);

    camera.add(this.armRoot);
    scene.add(this.legRoot);
  }

  onEvent(e: GameEvent): void {
    switch (e.type) {
      case 'jump':
      case 'wallJump':
      case 'spring':
        this.jumpTime = e.type === 'spring' ? 0.7 : 0.45;
        break;
      case 'land':
        this.landTime = 0.3;
        this.landStrength = THREE.MathUtils.clamp(e.impact / 12, 0.15, 1);
        this.jumpTime = 0;
        break;
      case 'respawn':
        this.reset();
        break;
    }
  }

  reset(): void {
    this.phase = 0;
    this.jumpTime = 0;
    this.landTime = 0;
    this.landStrength = 0;
    this.vaultSide = 1;
    this.lastMode = 'ground';
    this.snap = true;
  }

  setVisible(v: boolean): void {
    this.visible = v;
    this.armRoot.visible = v;
    this.legRoot.visible = v;
    this.marker.visible = v;
  }

  dispose(): void {
    this.armRoot.removeFromParent();
    this.legRoot.removeFromParent();
    this.marker.removeFromParent();
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }

  update(dt: number, state: PlayerState, eye: THREE.Vector3, reduceMotion: boolean): void {
    if (!this.visible) return;
    this.time += dt;
    this.jumpTime = Math.max(0, this.jumpTime - dt);
    this.landTime = Math.max(0, this.landTime - dt);

    if (state.mode === 'vault' && this.lastMode !== 'vault') {
      // Plant on the side being steered towards, otherwise alternate.
      this.vaultSide = state.strafe > 0.1 ? 1 : state.strafe < -0.1 ? -1 : this.vaultSide === 1 ? -1 : 1;
    }
    this.lastMode = state.mode;

    if (state.mode === 'ground' || state.mode === 'wall') {
      const cadence = Math.min(1.75, 0.5 + state.speed * 0.14);
      if (state.speed > 0.4) this.phase = (this.phase + dt * cadence * Math.PI * 2) % (Math.PI * 2);
    }

    const motion = reduceMotion ? 0.45 : 1;
    const armBlend = this.snap ? 1 : 1 - Math.exp(-dt * 16);
    const legBlend = this.snap ? 1 : 1 - Math.exp(-dt * 22);
    this.snap = false;

    for (const arm of this.arms) {
      this.poseArm(arm, state, motion);
      for (let i = 0; i < POSE_SIZE; i++) arm.pose[i] += (arm.target[i] - arm.pose[i]) * armBlend;
      this.applyArm(arm);
    }

    // Crouched, the knees would sit right under the eye as two large blobs.
    this.legRoot.visible = !(state.mode === 'ground' && state.height < 1.4 && state.pitch > -0.7);
    this.legRoot.position.set(state.pos.x, eye.y, state.pos.z);
    this.legRoot.rotation.y = state.yaw;
    const eyeHeight = Math.max(0.45, eye.y - state.pos.y);
    for (const leg of this.legs) {
      this.poseLeg(leg, state, eyeHeight, motion);
      for (let i = 0; i < POSE_SIZE; i++) leg.pose[i] += (leg.target[i] - leg.pose[i]) * legBlend;
      this.applyLeg(leg);
    }

    // The pelvis would sit across the view in the legs-forward poses.
    this.pelvis.visible = state.mode !== 'slide' && state.mode !== 'zip';
    const [left, right] = this.legs;
    this.pelvis.position.set(0, (left.pose[HY] + right.pose[HY]) / 2 + 0.02, (left.pose[HZ] + right.pose[HZ]) / 2 + 0.13);
  }

  // ---------------------------------------------------------------- posing

  private poseArm(arm: Arm, state: PlayerState, motion: number): void {
    const s = arm.side;
    const t = arm.target;
    const run = THREE.MathUtils.clamp((state.speed - 2) / 6, 0, 1);
    const swing = Math.sin(this.phase + (s > 0 ? Math.PI : 0));

    // Default: relaxed, just below the frame. x values are mirrored by `s` below.
    let wx = 0.62, wy = -1.45, wd = 0.5, ex = 0.85, ey = -1.9, ed = 0.4;
    let px = -0.9, py = -0.3, pz = 0; // palm faces inwards
    let curl = 0.9, sy = -0.42;

    switch (state.mode) {
      case 'ground': {
        const pump = swing * motion;
        if (state.sprinting && state.speed > 4) {
          // Bent elbows: fists rise out of the lower corners and drop away again.
          wx = 0.6 - 0.1 * pump;
          wy = -1.12 + 0.42 * pump * run;
          wd = 0.5 + 0.04 * pump;
          ex = 0.86;
          ey = -1.8 + 0.12 * pump;
          ed = 0.44;
          curl = 1.35;
        } else {
          wy = -1.38 + 0.14 * pump * run;
        }
        if (this.landTime > 0) {
          const k = Math.sin((this.landTime / 0.3) * Math.PI) * this.landStrength * motion;
          wy += 0.4 * k;
          wx += 0.1 * k;
          py = -1;
          px = -0.2;
          curl = 0.2;
        }
        break;
      }
      case 'air': {
        // Balance pose, with a throw upwards right after take-off.
        const up = Math.sin(Math.min(1, this.jumpTime / 0.45) * Math.PI * 0.75);
        wx = 0.82 - 0.06 * up;
        wy = -1.14 + 0.5 * up * motion + 0.04 * Math.sin(this.time * 7 + s);
        wd = 0.52;
        ex = 1.2;
        ey = -1.65 + 0.35 * up * motion;
        ed = 0.42;
        px = -0.5;
        py = -0.75;
        curl = 1.0;
        break;
      }
      case 'vault': {
        const m = state.moveT;
        if (s === this.vaultSide) {
          // Reach, plant, then push past and behind.
          const reach = THREE.MathUtils.smoothstep(m, 0, 0.22);
          const push = THREE.MathUtils.smoothstep(m, 0.55, 1);
          wx = 0.55 - 0.18 * reach + 0.3 * push;
          wy = -1.0 + 0.3 * reach - 0.75 * push;
          wd = 0.55 - 0.1 * push;
          ex = 0.72 + 0.2 * push;
          ey = -1.5 - 0.4 * push;
          px = 0;
          py = -1;
          curl = 0.1;
        } else {
          const lift = Math.sin(m * Math.PI);
          wx = 0.85;
          wy = -1.35 + 0.5 * lift;
          ex = 1.15;
          curl = 0.3;
        }
        break;
      }
      case 'mantle': {
        const m = state.moveT;
        const press = THREE.MathUtils.smoothstep(m, 0.35, 0.95);
        wx = 0.46 + 0.14 * press;
        wy = -0.42 - 1.0 * press;
        wd = 0.55 - 0.12 * press;
        ex = 0.78 + 0.2 * press;
        ey = -1.35 - 0.6 * press;
        px = 0;
        py = -1;
        curl = 0.45 - 0.35 * press;
        break;
      }
      case 'wall': {
        if (s === state.wallSide) {
          // Flat on the wall, elbow dropped, with a light tapping motion.
          wx = 0.8 + 0.02 * swing * motion;
          wy = -0.5 + 0.07 * Math.sin(this.phase * 2) * motion;
          wd = 0.56;
          ex = 1.0;
          ey = -1.4;
          ed = 0.46;
          px = 1;
          py = 0;
          curl = 0.08;
        } else {
          wx = 0.72;
          wy = -1.2 + 0.24 * swing * motion;
          ex = 1.05;
          curl = 1.2;
        }
        break;
      }
      case 'zip': {
        // Arms hang from above: only fists and forearms show along the top edge.
        const sway = Math.sin(this.time * 9 + s * 1.3) * 0.01 * motion;
        wx = 0.055;
        wy = 0.6 + sway - (s > 0 ? 0 : 0.06); // hands staggered on the cable
        wd = 0.62;
        ex = 0.46;
        ey = 1.2;
        ed = 0.46;
        sy = 0.34;
        px = -1;
        py = 0.15;
        curl = 1.35;
        break;
      }
      case 'slide': {
        // One hand trails low for balance, the other stays out of frame.
        if (s < 0) {
          wx = 0.74;
          wy = -0.74;
          ex = 1.12;
          ey = -1.2;
          ed = 0.46;
          px = 0;
          py = -1;
          curl = 0.15;
        } else {
          wy = -1.5;
        }
        break;
      }
    }

    t[WX] = wx * s;
    t[WY] = wy;
    t[WD] = wd;
    t[EX] = ex * s;
    t[EY] = ey;
    t[ED] = ed;
    t[PX] = px * s;
    t[PY] = py;
    t[PZ] = pz;
    t[CURL] = curl;
    t[SY] = sy;
  }

  private poseLeg(leg: Leg, state: PlayerState, eyeHeight: number, motion: number): void {
    const s = leg.side;
    const t = leg.target;
    const floor = -eyeHeight + 0.082;
    const cycle = this.phase + (s > 0 ? 0 : Math.PI);
    const run = Math.min(1, state.speed / 7);

    // Standing: hips held behind the eye so the view ahead stays clear.
    let hx = 0.115 * s, hy = Math.max(-0.74, floor + 0.3), hz = 0.24;
    let fx = 0.14 * s, fy = floor, fz = -0.12;
    let kx = 0, ky = 0, kz = -1;
    let toe = 0;

    switch (state.mode) {
      case 'ground':
        fz += -Math.sin(cycle) * 0.4 * run;
        fy += Math.max(0, Math.cos(cycle)) * 0.24 * run * (0.5 + 0.5 * motion);
        toe = Math.sin(cycle) * 0.35 * run;
        break;
      case 'air':
        fy += s > 0 ? 0.34 : 0.2;
        fz = s > 0 ? -0.22 : 0.16;
        toe = -0.25;
        break;
      case 'wall':
        fz += -Math.sin(cycle) * 0.36;
        fy += 0.12 + Math.max(0, Math.cos(cycle)) * 0.2;
        fx += 0.14 * state.wallSide;
        break;
      case 'vault': {
        const lift = Math.sin(state.moveT * Math.PI);
        // Swing both legs to the side opposite the planted hand.
        fx += -this.vaultSide * 0.32 * lift;
        fy += (s === this.vaultSide ? 0.24 : 0.34) * lift;
        fz -= 0.3 * lift;
        break;
      }
      case 'mantle': {
        const lift = Math.sin(state.moveT * Math.PI);
        fy += (s > 0 ? 0.5 : 0.15) * lift;
        fz += s > 0 ? -0.2 * lift : 0.1;
        break;
      }
      case 'slide':
        // Lead leg almost straight; the trailing knee folds outwards, not up into the eye.
        hy = -0.64;
        hz = -0.06;
        fx = s > 0 ? 0.13 : -0.3;
        fy = Math.max(floor, s > 0 ? -0.5 : -0.62);
        fz = s > 0 ? -0.93 : -0.82;
        kx = s > 0 ? 0.3 : -1;
        ky = s > 0 ? 1 : 0.25;
        kz = -0.2;
        toe = 0.55;
        break;
      case 'zip': {
        const sway = Math.sin(this.time * 3.2 + s) * 0.025 * motion;
        hy = -0.64;
        hz = -0.06;
        fx = 0.14 * s + sway;
        fy = s > 0 ? -0.42 : -0.56;
        fz = s > 0 ? -0.86 : -0.76;
        ky = 1;
        kz = -0.2;
        kx = 0.3 * s;
        toe = 0.65;
        break;
      }
    }

    t[HX] = hx;
    t[HY] = hy;
    t[HZ] = hz;
    t[FX] = fx;
    t[FY] = fy;
    t[FZ] = fz;
    t[KX] = kx;
    t[KY] = ky;
    t[KZ] = kz;
    t[TOE] = toe;
  }

  // --------------------------------------------------------------- applying

  /** Screen-space pose point to camera space. */
  private unproject(x: number, y: number, depth: number, out: THREE.Vector3): THREE.Vector3 {
    const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2) * depth;
    const aspect = THREE.MathUtils.clamp(this.camera.aspect, 1, 2.1);
    return out.set(x * half * aspect, y * half, -depth);
  }

  private applyArm(arm: Arm): void {
    const p = arm.pose;
    const shoulder = this.a.set(0.23 * arm.side, p[SY], 0.06);
    const elbow = this.unproject(p[EX], p[EY], p[ED], this.b);
    const wrist = this.unproject(p[WX], p[WY], p[WD], this.c);

    // The forearm keeps a plausible length: slide the elbow along its own line.
    this.dir.subVectors(elbow, wrist).setLength(0.29);
    elbow.addVectors(wrist, this.dir);

    this.segment(arm.upper, shoulder, elbow, 0.3);
    this.segment(arm.fore, elbow, wrist, 0.28);
    arm.elbow.position.copy(elbow);
    arm.hand.position.copy(wrist);

    // Hand basis: -Z along the forearm, -Y towards the palm direction.
    this.bz.subVectors(elbow, wrist).normalize();
    this.by.set(-p[PX], -p[PY], -p[PZ]);
    this.by.addScaledVector(this.bz, -this.by.dot(this.bz));
    if (this.by.lengthSq() < 1e-6) this.by.set(0, 1, 0).addScaledVector(this.bz, -this.bz.y);
    this.by.normalize();
    this.bx.crossVectors(this.by, this.bz);
    arm.hand.quaternion.setFromRotationMatrix(this.basis.makeBasis(this.bx, this.by, this.bz));

    const curl = p[CURL];
    arm.knuckles.rotation.x = -curl * 0.8;
    arm.tips.rotation.x = -curl;
    arm.thumb.rotation.set(-curl * 0.45, arm.side * (0.65 - curl * 0.25), 0);
  }

  /** Two-bone IK from hip to foot, knee bending towards the pole vector. */
  private applyLeg(leg: Leg): void {
    const p = leg.pose;
    const hip = this.a.set(p[HX], p[HY], p[HZ]);
    this.dir.set(p[FX], p[FY], p[FZ]).sub(hip);
    const reach = THREE.MathUtils.clamp(this.dir.length(), 0.12, THIGH + SHIN - 0.002);
    this.dir.normalize();
    const foot = this.c.copy(hip).addScaledVector(this.dir, reach);

    const along = (THIGH * THIGH - SHIN * SHIN + reach * reach) / (2 * reach);
    const off = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
    this.pole.set(p[KX], p[KY], p[KZ]);
    this.pole.addScaledVector(this.dir, -this.pole.dot(this.dir)).normalize();
    const knee = this.b.copy(hip).addScaledVector(this.dir, along).addScaledVector(this.pole, off);

    leg.hip.position.copy(hip);
    leg.knee.position.copy(knee);
    this.segment(leg.thigh, hip, knee, THIGH);
    this.segment(leg.shin, knee, foot, SHIN);
    leg.shoe.position.copy(foot);
    leg.shoe.rotation.set(p[TOE], -leg.side * 0.06, 0);
  }

  /** Stretch a tube mesh (built along +Y with the given length) between two points. */
  private segment(mesh: THREE.Mesh, from: THREE.Vector3, to: THREE.Vector3, length: number): void {
    this.bx.subVectors(to, from);
    const d = this.bx.length();
    mesh.position.copy(from);
    mesh.scale.y = d / length;
    if (d > 1e-5) mesh.quaternion.setFromUnitVectors(Y_AXIS, this.bx.divideScalar(d));
  }

  // --------------------------------------------------------------- building

  private material(color: number, roughness: number): THREE.MeshStandardMaterial {
    // `transparent` at full opacity puts the body in the last render list, after
    // every world object, which the depth-clearing overlay depends on.
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, transparent: true });
    this.materials.push(m);
    return m;
  }

  private mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D): THREE.Mesh {
    if (!this.geometries.includes(geometry)) this.geometries.push(geometry);
    const m = new THREE.Mesh(geometry, material);
    m.renderOrder = OVERLAY_ORDER;
    m.frustumCulled = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
}
