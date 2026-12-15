import * as THREE from 'three';

export interface ViewModelState {
  visible: boolean;
  onGround: boolean;
  sliding: boolean;
  wallRunActive: boolean;
  wallRunSide: 1 | -1;
  sprinting: boolean;
  speed: number;
  vaultProgress: number | null;
  mantleProgress: number | null;
}

interface Arm {
  group: THREE.Group;
  baseQuaternion: THREE.Quaternion;
  rest: THREE.Vector3;
  current: THREE.Vector3;
  target: THREE.Vector3;
  tiltX: number;
  tiltZ: number;
  targetTiltX: number;
  targetTiltZ: number;
  sign: -1 | 1;
}

const UP = new THREE.Vector3(0, 1, 0);
const AXIS_X = new THREE.Vector3(1, 0, 0);
const AXIS_Z = new THREE.Vector3(0, 0, 1);
const _qx = new THREE.Quaternion();
const _qz = new THREE.Quaternion();

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

/**
 * Minimal low-poly first-person body feedback: stylized forearms and hands that
 * rest in the lower corners of the view, pump while sprinting, brace during a
 * vault, reach for a mantle, grab toward a wall during a wall run, and tuck
 * down while sliding. View-model materials ignore depth so they never clip into
 * walls; placement keeps them at the edges of the frame.
 */
export class ViewModel {
  readonly group = new THREE.Group();
  private readonly arms: Arm[] = [];
  private phase = 0;
  private time = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.group.name = 'FirstPersonBody';
    camera.add(this.group);
    this.group.visible = false;

    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf3f5f7,
      roughness: 0.92,
      metalness: 0,
      emissive: 0xffffff,
      emissiveIntensity: 0.06,
      depthTest: false,
      depthWrite: false,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x1a222c,
      roughness: 0.7,
      metalness: 0.1,
      emissive: 0x1a222c,
      emissiveIntensity: 0.12,
      depthTest: false,
      depthWrite: false,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xd9a27f,
      roughness: 0.74,
      metalness: 0,
      emissive: 0xd9a27f,
      emissiveIntensity: 0.1,
      depthTest: false,
      depthWrite: false,
    });

    const sleeveGeo = new THREE.CapsuleGeometry(0.066, 0.33, 5, 12);
    const cuffGeo = new THREE.CylinderGeometry(0.063, 0.069, 0.03, 14);
    const handGeo = new THREE.CapsuleGeometry(0.043, 0.052, 5, 10);
    const thumbGeo = new THREE.CapsuleGeometry(0.018, 0.03, 4, 8);

    for (const sign of [-1, 1] as const) {
      const armGroup = new THREE.Group();
      // Forearms sweep in from the bottom corners, hands angled gently inward.
      const dir = new THREE.Vector3(-sign * 0.6, 0.64, -0.48).normalize();
      const q = new THREE.Quaternion().setFromUnitVectors(UP, dir);

      const addPart = (geo: THREE.BufferGeometry, mat: THREE.Material, along: number): void => {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.quaternion.copy(q);
        mesh.position.copy(dir).multiplyScalar(along);
        mesh.renderOrder = 1000;
        mesh.frustumCulled = false;
        mesh.castShadow = false;
        mesh.receiveShadow = false;
        armGroup.add(mesh);
      };

      addPart(sleeveGeo, sleeveMat, -0.232);
      addPart(cuffGeo, cuffMat, -0.034);
      addPart(handGeo, skinMat, 0.046);
      // Small thumb tucked toward the centre line.
      const thumb = new THREE.Mesh(thumbGeo, skinMat);
      thumb.quaternion.copy(q);
      thumb.position.copy(dir).multiplyScalar(0.054);
      thumb.translateX(-sign * 0.034);
      thumb.rotateZ(sign * 0.55);
      thumb.renderOrder = 1000;
      thumb.frustumCulled = false;
      armGroup.add(thumb);

      const wrist = new THREE.Vector3(sign * 0.32, -0.345, -0.63);
      armGroup.position.copy(wrist);
      armGroup.quaternion.copy(q);
      this.group.add(armGroup);

      this.arms.push({
        group: armGroup,
        baseQuaternion: q.clone(),
        rest: wrist.clone(),
        current: wrist.clone(),
        target: wrist.clone(),
        tiltX: 0,
        tiltZ: 0,
        targetTiltX: 0,
        targetTiltZ: 0,
        sign,
      });
    }
  }

  update(dt: number, state: ViewModelState): void {
    this.group.visible = state.visible;
    if (!state.visible) return;
    this.time += dt;

    const speedT = clamp(state.speed / 9.3, 0, 1.15);
    if (state.onGround && !state.sliding && state.speed > 0.5) {
      this.phase += dt * (state.speed * 1.08 + 1.5);
    } else {
      // Ease the swing phase back toward a neutral pose in the air.
      this.phase += dt * 0.6 * (state.onGround ? 1 : 0.15);
    }

    const vaultW = state.vaultProgress !== null ? Math.pow(Math.sin(Math.PI * clamp(state.vaultProgress, 0, 1)), 0.7) : 0;
    const mantleW = state.mantleProgress !== null ? Math.pow(Math.sin(Math.PI * clamp(state.mantleProgress, 0, 1)), 0.7) : 0;
    const breathe = Math.sin(this.time * 1.7) * 0.004;

    for (const arm of this.arms) {
      const sign = arm.sign;
      // Soft blend weights for every pose.
      const slideW = state.sliding ? 1 : 0;
      const wallW = state.wallRunActive ? 1 : 0;
      const wallInner = state.wallRunActive && state.wallRunSide === sign ? 1 : 0;
      const moving = state.onGround && !state.sliding ? speedT : 0;

      // Base resting hand in the lower corner.
      let tx = sign * 0.32;
      let ty = -0.345 + breathe;
      let tz = -0.63;
      let tiltX = 0;
      let tiltZ = 0;

      // Running swing: arms pump alternately and rise slightly when sprinting.
      const swing = Math.sin(this.phase * 2 + (sign > 0 ? 0 : Math.PI)) * 0.042 * moving;
      ty += swing + (state.sprinting && state.onGround ? 0.012 : 0);
      tz += -Math.abs(swing) * 0.35;
      tiltX += -swing * 2.2;

      if (!state.onGround && !state.wallRunActive && vaultW === 0 && mantleW === 0) {
        ty += 0.022;
        tz -= 0.02;
      }

      if (slideW > 0) {
        tx = sign * 0.36;
        ty = -0.45 + breathe;
        tz = -0.61;
        tiltX = 0.28;
        tiltZ = sign * 0.06;
      }

      if (wallW > 0) {
        if (wallInner > 0) {
          tx = sign * 0.5;
          ty = -0.155 + breathe * 0.5;
          tz = -0.56;
          tiltX = -0.35;
          tiltZ = -sign * 0.28;
        } else {
          tx = sign * 0.28;
          ty = -0.44 + breathe;
          tz = -0.64;
          tiltX = 0.22;
          tiltZ = sign * 0.08;
        }
      }

      if (vaultW > 0) {
        const vx = sign * 0.27;
        const vy = -0.17 + breathe * 0.3;
        const vz = -0.59;
        tx = THREE.MathUtils.lerp(tx, vx, vaultW);
        ty = THREE.MathUtils.lerp(ty, vy, vaultW);
        tz = THREE.MathUtils.lerp(tz, vz, vaultW);
        tiltX = THREE.MathUtils.lerp(tiltX, -0.48, vaultW);
        tiltZ = THREE.MathUtils.lerp(tiltZ, sign * 0.12, vaultW);
      }

      if (mantleW > 0) {
        const mx = sign * 0.27;
        const my = -0.085 + breathe * 0.3;
        const mz = -0.58;
        tx = THREE.MathUtils.lerp(tx, mx, mantleW);
        ty = THREE.MathUtils.lerp(ty, my, mantleW);
        tz = THREE.MathUtils.lerp(tz, mz, mantleW);
        tiltX = THREE.MathUtils.lerp(tiltX, -0.58, mantleW);
        tiltZ = THREE.MathUtils.lerp(tiltZ, sign * 0.16, mantleW);
      }

      arm.target.set(tx, ty, tz);
      arm.targetTiltX = tiltX;
      arm.targetTiltZ = tiltZ;

      const smooth = 1 - Math.exp(-13 * dt);
      arm.current.lerp(arm.target, smooth);
      arm.tiltX += (arm.targetTiltX - arm.tiltX) * smooth;
      arm.tiltZ += (arm.targetTiltZ - arm.tiltZ) * smooth;

      arm.group.position.copy(arm.current);
      arm.group.quaternion.copy(arm.baseQuaternion);
      // Local rotations add bracing/grabbing body language on top of the base pose.
      _qx.setFromAxisAngle(AXIS_X, arm.tiltX);
      _qz.setFromAxisAngle(AXIS_Z, arm.tiltZ);
      arm.group.quaternion.multiply(_qx).multiply(_qz);
    }
  }

  dispose(): void {
    this.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
    });
    this.group.removeFromParent();
  }
}
