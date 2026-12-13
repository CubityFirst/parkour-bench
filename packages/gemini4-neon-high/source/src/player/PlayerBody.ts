import * as THREE from 'three';
import { PlayerPhysicsState } from './PlayerPhysics';

/**
 * Subtle stylized low-poly first-person runner body:
 * - Gloved forearms visible during sprinting, vaulting, wall-running, and mantling
 * - White runner pants + crimson-and-black sneakers visible when looking down or sliding
 * Carefully positioned outside the central sightline so it never obstructs gameplay.
 */
export class PlayerBody {
  public readonly cameraRig = new THREE.Group();
  public readonly worldLegs = new THREE.Group();

  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly leftLeg = new THREE.Group();
  private readonly rightLeg = new THREE.Group();

  private sprintPhase = 0;
  private slideLegBlend = 0;
  private readonly disposables: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  constructor() {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.72 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xe3b89b, roughness: 0.65 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.55 });
    const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xe51924, roughness: 0.4 });
    const pantMat = new THREE.MeshStandardMaterial({ color: 0xf1f4f8, roughness: 0.8 });
    this.materials.push(sleeveMat, skinMat, gloveMat, redAccentMat, pantMat);

    // Build stylized left & right arms
    const buildArm = (isLeft: boolean): THREE.Group => {
      const arm = new THREE.Group();
      const forearmGeo = new THREE.BoxGeometry(0.085, 0.085, 0.36);
      const cuffGeo = new THREE.BoxGeometry(0.095, 0.095, 0.1);
      const handGeo = new THREE.BoxGeometry(0.08, 0.055, 0.13);
      const stripeGeo = new THREE.BoxGeometry(0.084, 0.018, 0.07);
      this.disposables.push(forearmGeo, cuffGeo, handGeo, stripeGeo);

      const forearm = new THREE.Mesh(forearmGeo, skinMat);
      forearm.position.set(0, 0, -0.18);
      arm.add(forearm);

      const cuff = new THREE.Mesh(cuffGeo, sleeveMat);
      cuff.position.set(0, 0, -0.02);
      arm.add(cuff);

      const glove = new THREE.Mesh(handGeo, gloveMat);
      glove.position.set(0, -0.005, -0.4);
      arm.add(glove);

      const stripe = new THREE.Mesh(stripeGeo, redAccentMat);
      stripe.position.set(0, 0.025, -0.39);
      arm.add(stripe);

      arm.position.set(isLeft ? -0.36 : 0.36, -0.42, -0.1);
      return arm;
    };

    this.leftArm = buildArm(true);
    this.rightArm = buildArm(false);
    this.cameraRig.add(this.leftArm, this.rightArm);

    // Build stylized lower body (white pants + red-and-black running shoes matching ref-1-zipline.png!)
    const buildLeg = (isLeft: boolean): THREE.Group => {
      const leg = new THREE.Group();
      const shinGeo = new THREE.BoxGeometry(0.16, 0.72, 0.17);
      const shoeGeo = new THREE.BoxGeometry(0.15, 0.11, 0.32);
      const shoeRedGeo = new THREE.BoxGeometry(0.154, 0.055, 0.16);
      this.disposables.push(shinGeo, shoeGeo, shoeRedGeo);

      const pant = new THREE.Mesh(shinGeo, pantMat);
      pant.position.set(0, -0.38, 0);
      leg.add(pant);

      const shoe = new THREE.Mesh(shoeGeo, gloveMat);
      shoe.position.set(0, -0.74, -0.07);
      leg.add(shoe);

      const shoeAccent = new THREE.Mesh(shoeRedGeo, redAccentMat);
      shoeAccent.position.set(0, -0.71, -0.13);
      leg.add(shoeAccent);

      leg.position.set(isLeft ? -0.13 : 0.13, 0.82, 0.06);
      return leg;
    };

    this.leftLeg = buildLeg(true);
    this.rightLeg = buildLeg(false);
    this.worldLegs.add(this.leftLeg, this.rightLeg);
  }

  public update(state: PlayerPhysicsState, dt: number, reducedMotion: boolean): void {
    const m = reducedMotion ? 0.35 : 1.0;

    // Default tucked-down arm positions (out of sight during calm idle/walk)
    let lX = -0.37;
    let lY = -0.56;
    let lZ = -0.12;
    let lRotX = -0.2;

    let rX = 0.37;
    let rY = -0.56;
    let rZ = -0.12;
    let rRotX = -0.2;

    if (state.isVaulting) {
      // Left hand reaches forward to plant on the obstacle during vault
      const t = Math.sin((state.transitionTimer / state.transitionDuration) * Math.PI);
      lX = THREE.MathUtils.lerp(-0.34, -0.14, t);
      lY = THREE.MathUtils.lerp(-0.5, -0.22, t);
      lZ = THREE.MathUtils.lerp(-0.15, -0.45, t);
      lRotX = -0.45 * t;
    } else if (state.isMantling) {
      // Both hands pull up onto the rooftop edge
      const t = Math.sin((state.transitionTimer / state.transitionDuration) * Math.PI);
      lX = -0.24;
      rX = 0.24;
      lY = THREE.MathUtils.lerp(-0.52, -0.18, t);
      rY = THREE.MathUtils.lerp(-0.52, -0.18, t);
      lZ = THREE.MathUtils.lerp(-0.14, -0.42, t);
      rZ = THREE.MathUtils.lerp(-0.14, -0.42, t);
      lRotX = 0.25 * t;
      rRotX = 0.25 * t;
    } else if (state.isWallRunning) {
      // Wall-side arm extends subtly alongside the wall
      if (state.wallRunSide === 'left') {
        lX = -0.32;
        lY = -0.28;
        lZ = -0.34;
        lRotX = 0.1;
      } else {
        rX = 0.32;
        rY = -0.28;
        rZ = -0.34;
        rRotX = 0.1;
      }
    } else if (state.actionState === 'sprint' && state.grounded) {
      // Energetic runner arm pump at lower peripheral corners
      this.sprintPhase += dt * 11.4;
      const swing = Math.sin(this.sprintPhase) * m;
      lY = -0.39 + swing * 0.085;
      lZ = -0.16 - swing * 0.16;
      lRotX = 0.18 + swing * 0.22;

      rY = -0.39 - swing * 0.085;
      rZ = -0.16 + swing * 0.16;
      rRotX = 0.18 - swing * 0.22;
    }

    const lerpRate = Math.min(1, dt * 16);
    this.leftArm.position.x = THREE.MathUtils.lerp(this.leftArm.position.x, lX, lerpRate);
    this.leftArm.position.y = THREE.MathUtils.lerp(this.leftArm.position.y, lY, lerpRate);
    this.leftArm.position.z = THREE.MathUtils.lerp(this.leftArm.position.z, lZ, lerpRate);
    this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, lRotX, lerpRate);

    this.rightArm.position.x = THREE.MathUtils.lerp(this.rightArm.position.x, rX, lerpRate);
    this.rightArm.position.y = THREE.MathUtils.lerp(this.rightArm.position.y, rY, lerpRate);
    this.rightArm.position.z = THREE.MathUtils.lerp(this.rightArm.position.z, rZ, lerpRate);
    this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, rRotX, lerpRate);

    // World legs follow player position & yaw (offset slightly back so never clipping camera)
    this.worldLegs.position.set(state.position.x, state.position.y, state.position.z);
    this.worldLegs.rotation.y = state.yaw;

    // Kick legs forward stylishly during a slide (iconic Mirror's Edge view of white pants + red shoe!)
    const targetSlide = state.isSliding ? 1 : 0;
    this.slideLegBlend = THREE.MathUtils.lerp(this.slideLegBlend, targetSlide, Math.min(1, dt * 14));

    if (this.slideLegBlend > 0.05) {
      this.leftLeg.position.set(-0.15, 0.34, -0.18);
      this.rightLeg.position.set(0.16, 0.26, -0.04);
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(0, 1.38, this.slideLegBlend);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(0, 1.15, this.slideLegBlend);
      this.leftLeg.rotation.z = -0.08 * this.slideLegBlend;
      this.rightLeg.rotation.z = 0.12 * this.slideLegBlend;
    } else {
      const stride = state.grounded && state.horizontalSpeed > 1.0 ? Math.sin(this.sprintPhase) * 0.45 * m : 0;
      this.leftLeg.position.set(-0.13, 0.8, 0.14);
      this.rightLeg.position.set(0.13, 0.8, 0.14);
      this.leftLeg.rotation.set(stride, 0, 0);
      this.rightLeg.rotation.set(-stride, 0, 0);
    }
  }

  public dispose(): void {
    for (const g of this.disposables) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}
