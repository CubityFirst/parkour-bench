/**
 * Low-poly first-person body: two forearms parented to the camera and a pair of legs
 * that follow the player's feet and yaw. A handful of boxes sharing one geometry and five
 * materials. The arms rest below the view and only come up for moves, so the centre of
 * the screen always stays clear.
 */
import * as THREE from 'three';
import { Palette } from '../core/palette';
import type { PlayerSnapshot } from '../core/types';
import { MovementConfig } from './MovementConfig';

/** What the body needs from the camera rig each frame. */
export interface BodyRig {
  /** Interpolated feet position. */
  readonly feet: { x: number; y: number; z: number };
  /** Stride phase in radians, one footfall every PI. */
  readonly stridePhase: number;
  /** 0..~1.25 strength of the run cycle. */
  readonly strideWeight: number;
}

/** Arm pose in camera space for the RIGHT arm; the left arm mirrors x, yaw and roll. */
interface ArmPose {
  x: number;
  y: number;
  z: number;
  /** Pitch: positive raises the hand. */
  rx: number;
  /** Yaw: positive turns the hand inward. */
  ry: number;
  /** Roll: positive rolls the top of the arm outward. */
  rz: number;
}

const ARM_RATE = 12;
const LEG_RATE = 14;
/** Below this camera-space height the arm is fully under the view and is not drawn. */
const ARM_HIDE_Y = -0.74;
const HIP_STAND = 0.93;
const HIP_SLIDE = 0.28;
const HIP_CROUCH = 0.56;
/**
 * The eyes sit ahead of the spine: the leg rig hangs this far behind the camera axis, so
 * looking straight down shows thighs and shoes instead of the top of the hips.
 */
const BODY_BACK = 0.17;

function damp(rate: number, dt: number): number {
  return 1 - Math.exp(-rate * dt);
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  let t = (x - edge0) / (edge1 - edge0);
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return t * t * (3 - 2 * t);
}

function setPose(p: ArmPose, x: number, y: number, z: number, rx: number, ry: number, rz: number): void {
  p.x = x;
  p.y = y;
  p.z = z;
  p.rx = rx;
  p.ry = ry;
  p.rz = rz;
}

interface Arm {
  group: THREE.Group;
  side: -1 | 1;
  pose: ArmPose;
}

interface Leg {
  group: THREE.Group;
  side: -1 | 1;
  rx: number;
}

export class PlayerBody {
  /** Camera-space arm rig (already parented to the camera passed to the constructor). */
  readonly arms = new THREE.Group();
  /** World-space leg rig: add this to the scene. */
  readonly legs = new THREE.Group();
  reduceMotion = false;

  private readonly geometry = new THREE.BoxGeometry(1, 1, 1);
  private readonly materials: THREE.Material[] = [];
  private readonly armList: Arm[] = [];
  private readonly legList: Leg[] = [];
  private readonly hips: THREE.Mesh;
  /** Shadow-only upper body, moved with the hips. */
  private readonly torso = new THREE.Group();
  private readonly target: ArmPose = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 };
  private hipY = HIP_STAND;
  private shown = true;

  constructor(camera: THREE.Camera) {
    this.arms.name = 'PlayerArms';
    this.legs.name = 'PlayerLegs';

    // Arms are drawn after the world and always pass the depth test (while still writing
    // depth), so they can never clip into a wall the player is hugging.
    const overlay = (color: number): THREE.MeshLambertMaterial => {
      const m = new THREE.MeshLambertMaterial({ color });
      m.depthFunc = THREE.AlwaysDepth;
      this.materials.push(m);
      return m;
    };
    const solid = (color: number): THREE.MeshLambertMaterial => {
      const m = new THREE.MeshLambertMaterial({ color });
      this.materials.push(m);
      return m;
    };
    const sleeve = overlay(Palette.wall);
    const band = overlay(Palette.accent);
    const glove = overlay(Palette.dark);
    const trouser = solid(new THREE.Color(Palette.dark).lerp(new THREE.Color(Palette.metal), 0.45).getHex());
    // Draws nothing on screen but still renders into the shadow map: the runner's torso and
    // head exist only as a shadow on the roof.
    const shadowOnly = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    this.materials.push(shadowOnly);
    const shoe = solid(Palette.roof);
    const sole = solid(Palette.accent);

    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      // Convex boxes with an always-pass depth test must be drawn far-to-near along the arm.
      this.box(group, glove, 0.088, 0.056, 0.14, 0, 0, -0.425, 1000);
      this.box(group, sleeve, 0.078, 0.078, 0.6, 0, 0, -0.06, 1001);
      // A slim cuff, not a block: the guide colour belongs to the route first.
      this.box(group, band, 0.084, 0.084, 0.028, 0, 0, -0.345, 1002);
      const pose: ArmPose = { x: 0.42, y: -0.8, z: -0.26, rx: 0.1, ry: 0, rz: 0 };
      this.armList.push({ group, side, pose });
      this.arms.add(group);
    }
    camera.add(this.arms);

    // The hips only cast a shadow: seen from the eyes they would be a slab across the view.
    this.hips = this.box(this.legs, shadowOnly, 0.3, 0.14, 0.15, 0, HIP_STAND + 0.03, BODY_BACK + 0.02, 0);
    this.hips.castShadow = true;
    for (const side of [-1, 1] as const) {
      const group = new THREE.Group();
      group.position.set(side * 0.1, HIP_STAND, BODY_BACK);
      this.box(group, trouser, 0.13, 0.84, 0.15, 0, -0.42, 0, 0).castShadow = true;
      this.box(group, shoe, 0.115, 0.09, 0.29, 0, -0.855, -0.06, 0).castShadow = true;
      this.box(group, sole, 0.122, 0.03, 0.3, 0, -0.915, -0.06, 0);
      this.legList.push({ group, side, rx: 0 });
      this.legs.add(group);
    }
    this.torso.position.set(0, HIP_STAND, BODY_BACK);
    this.box(this.torso, shadowOnly, 0.42, 0.56, 0.22, 0, 0.36, 0, 0).castShadow = true;
    this.box(this.torso, shadowOnly, 0.2, 0.22, 0.2, 0, 0.76, 0, 0).castShadow = true;
    this.box(this.torso, shadowOnly, 0.1, 0.5, 0.11, -0.27, 0.36, 0, 0).castShadow = true;
    this.box(this.torso, shadowOnly, 0.1, 0.5, 0.11, 0.27, 0.36, 0, 0).castShadow = true;
    this.legs.add(this.torso);

    this.applyArms();
  }

  /** Hides the whole body (menu fly-over) or shows it again. */
  setVisible(visible: boolean): void {
    this.shown = visible;
    this.arms.visible = visible;
    this.legs.visible = visible;
  }

  /** Jumps every limb straight to its rest pose (after a respawn / restart). */
  reset(): void {
    for (const arm of this.armList) setPose(arm.pose, 0.42, -0.8, -0.26, 0.1, 0, 0);
    for (const leg of this.legList) leg.rx = 0;
    this.hipY = HIP_STAND;
    this.applyArms();
  }

  /** Once per rendered frame, after the camera rig has been updated. */
  update(dt: number, s: PlayerSnapshot, rig: BodyRig): void {
    if (!this.shown) return;
    const motion = this.reduceMotion ? 0.35 : 1;
    const swingBase = Math.sin(rig.stridePhase);
    const progress = s.actionProgress < 0 ? 0 : s.actionProgress > 1 ? 1 : s.actionProgress;
    const arc = Math.sin(Math.PI * progress);
    const crouched = s.height < MovementConfig.standHeight - 0.01;
    const run = smoothstep(4.5, 9, s.speed);
    const armK = damp(ARM_RATE, dt);

    // --- Arms -----------------------------------------------------------------
    const t = this.target;
    for (const arm of this.armList) {
      // Arms swing opposite to each other (and opposite to the leg on the same side).
      const swing = -arm.side * swingBase * motion;
      switch (s.state) {
        case 'vault':
          // Both hands plant on the obstacle ahead, then push down past it.
          setPose(t, 0.24, -0.6 + 0.24 * arc, -0.34, 0.35 - 0.5 * progress, 0.12, 0);
          break;
        case 'mantle':
          // Hands start high on the ledge and press down as the body comes up.
          setPose(t, 0.26, -0.34 - 0.34 * progress, -0.36, 0.75 - 1.0 * progress, 0.1, 0);
          break;
        case 'wallrun':
          if (arm.side === s.wallSide) setPose(t, 0.44, -0.4, -0.38, 0.55, -0.45, 0.3);
          else setPose(t, 0.47, -0.58 + 0.03 * swing, -0.3, 0.34 + 0.2 * swing, 0.08, 0);
          break;
        case 'slide':
          setPose(t, 0.52, -0.42, -0.22, 0.02, -0.35, 0.15);
          break;
        case 'air':
          setPose(t, 0.5, -0.56, -0.3, 0.32, -0.1, 0);
          break;
        default: {
          // Rest pose out of view, blended into a pumping run pose as speed builds.
          const w = crouched ? 0 : run;
          setPose(
            t,
            0.42 + 0.03 * w,
            -0.8 + (0.24 + 0.03 * swing) * w,
            -0.26 - (0.04 + 0.05 * swing) * w,
            0.1 + (0.28 + 0.24 * swing) * w,
            0.08 * w,
            0,
          );
        }
      }
      const p = arm.pose;
      p.x += (t.x - p.x) * armK;
      p.y += (t.y - p.y) * armK;
      p.z += (t.z - p.z) * armK;
      p.rx += (t.rx - p.rx) * armK;
      p.ry += (t.ry - p.ry) * armK;
      p.rz += (t.rz - p.rz) * armK;
    }
    this.applyArms();

    // --- Legs -----------------------------------------------------------------
    this.legs.position.set(rig.feet.x, rig.feet.y, rig.feet.z);
    this.legs.rotation.y = s.yaw;

    let hipTarget = HIP_STAND;
    const legK = damp(LEG_RATE, dt);
    const stride = Math.min(rig.strideWeight, 1) * (this.reduceMotion ? 0.6 : 1);
    for (const leg of this.legList) {
      const swing = leg.side * swingBase;
      let rx: number;
      switch (s.state) {
        case 'slide':
          // Feet first, one leg slightly more tucked than the other.
          hipTarget = HIP_SLIDE;
          rx = leg.side < 0 ? 1.38 : 1.2;
          break;
        case 'vault':
          rx = 0.9 * arc;
          break;
        case 'mantle':
          rx = 0.35 * arc * (leg.side < 0 ? 1 : 0.4);
          break;
        case 'air':
          rx = leg.side < 0 ? 0.35 : -0.25;
          break;
        case 'wallrun':
          rx = swing * 0.5;
          break;
        default:
          if (crouched) {
            hipTarget = HIP_CROUCH;
            rx = 0.95 + swing * 0.2 * stride;
          } else {
            rx = swing * 0.55 * stride;
          }
      }
      leg.rx += (rx - leg.rx) * legK;
      leg.group.rotation.x = leg.rx;
    }
    this.hipY += (hipTarget - this.hipY) * legK;
    for (const leg of this.legList) leg.group.position.y = this.hipY;
    this.hips.position.y = this.hipY + 0.03;
    this.torso.position.y = this.hipY;
    // Sliding lays the upper body back; otherwise it stays upright.
    const lean = s.state === 'slide' ? 1.05 : 0;
    this.torso.rotation.x += (lean - this.torso.rotation.x) * legK;
  }

  dispose(): void {
    this.arms.removeFromParent();
    this.legs.removeFromParent();
    this.geometry.dispose();
    for (const material of this.materials) material.dispose();
    this.materials.length = 0;
  }

  private applyArms(): void {
    for (const arm of this.armList) {
      const p = arm.pose;
      arm.group.visible = p.y > ARM_HIDE_Y;
      arm.group.position.set(arm.side * p.x, p.y, p.z);
      // Positive yaw turns -Z toward -X, which is inward for the right arm.
      arm.group.rotation.set(p.rx, arm.side * p.ry, -arm.side * p.rz, 'YXZ');
    }
  }

  private box(
    parent: THREE.Object3D,
    material: THREE.Material,
    sx: number,
    sy: number,
    sz: number,
    x: number,
    y: number,
    z: number,
    renderOrder: number,
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.geometry, material);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(x, y, z);
    mesh.renderOrder = renderOrder;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    parent.add(mesh);
    return mesh;
  }
}
