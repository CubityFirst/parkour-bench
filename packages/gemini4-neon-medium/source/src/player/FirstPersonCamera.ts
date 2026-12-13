import * as THREE from 'three';
import { MovementState } from '../game/GameState';
import { PLAYER_CONSTANTS, PhysicsState, getHorizontalSpeed } from './PlayerPhysics';

/**
 * First-person camera controller with Mirror's Edge-inspired physical feedback:
 * - Speed-dependent FOV
 * - Subtle head bob while running/sprinting
 * - Strafe roll and wall-run camera tilt
 * - Smooth slide height transition
 * - Landing impact dip and vault/mantle animation
 * - Stylized low-poly first-person arms & legs/red-black running shoes (never obstructing view)
 */
export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly bodyGroup: THREE.Group;

  private currentEyeHeight: number = PLAYER_CONSTANTS.standingEyeHeight;
  private currentRoll = 0;
  private currentFov = 78;
  private bobTime = 0;
  private landingDip = 0;
  private landingDipVel = 0;
  private actionPitchOffset = 0;

  // Stylized first-person body meshes
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private legsGroup: THREE.Group;
  private leftLeg: THREE.Group;
  private rightLeg: THREE.Group;
  private bodyMaterials: THREE.Material[] = [];
  private bodyGeometries: THREE.BufferGeometry[] = [];

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(78, aspect, 0.08, 1200);
    this.camera.rotation.order = 'YXZ';

    this.bodyGroup = new THREE.Group();
    const { leftArm, rightArm, legsGroup, leftLeg, rightLeg } = this.buildBodyMeshes();
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.legsGroup = legsGroup;
    this.leftLeg = leftLeg;
    this.rightLeg = rightLeg;

    // Attach arms to camera so they animate cleanly at bottom edges of view
    this.camera.add(this.leftArm);
    this.camera.add(this.rightArm);
    // Legs live in world-aligned bodyGroup beneath the player so you see them when looking down or sliding!
    this.bodyGroup.add(this.legsGroup);
  }

  public triggerLandingImpact(strength: number): void {
    this.landingDipVel -= (0.28 + strength * 0.42);
  }

  public reset(phys: PhysicsState): void {
    this.currentEyeHeight = PLAYER_CONSTANTS.standingEyeHeight;
    this.currentRoll = 0;
    this.currentFov = 78;
    this.bobTime = 0;
    this.landingDip = 0;
    this.landingDipVel = 0;
    this.actionPitchOffset = 0;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(phys.position.x, phys.position.y + this.currentEyeHeight, phys.position.z);
    this.camera.rotation.set(phys.pitch, phys.yaw, 0, 'YXZ');
  }

  public update(
    phys: PhysicsState,
    state: MovementState,
    strafeInput: number,
    actionInfo: { type: 'none' | 'vault' | 'mantle'; t: number },
    reducedMotion: boolean,
    dt: number
  ): void {
    const motionScale = reducedMotion ? 0.25 : 1.0;
    const horizSpeed = getHorizontalSpeed(phys.velocity);

    // 1. Eye height transition (standing vs sliding)
    const targetEye = state === 'slide' ? PLAYER_CONSTANTS.slideEyeHeight : PLAYER_CONSTANTS.standingEyeHeight;
    this.currentEyeHeight = THREE.MathUtils.lerp(this.currentEyeHeight, targetEye, Math.min(1, dt * 14));

    // 2. Landing dip spring-damper
    const springK = 140;
    const damping = 18;
    this.landingDipVel += (-springK * this.landingDip - damping * this.landingDipVel) * dt;
    this.landingDip += this.landingDipVel * dt;
    this.landingDip = THREE.MathUtils.clamp(this.landingDip, -0.22, 0.08);

    // 3. Head bob while running/sprinting/wall-running
    let bobY = 0;
    let bobX = 0;
    if ((state === 'walk' || state === 'sprint' || state === 'wallrun_left' || state === 'wallrun_right') && horizSpeed > 1.0) {
      const freq = state === 'sprint' || state === 'wallrun_left' || state === 'wallrun_right' ? 12.5 : 8.5;
      this.bobTime += dt * freq;
      const amp = (state === 'sprint' ? 0.055 : 0.032) * motionScale;
      bobY = Math.sin(this.bobTime) * amp;
      bobX = Math.cos(this.bobTime * 0.5) * amp * 0.55;
    } else {
      this.bobTime = 0;
    }

    // 4. Camera roll (strafe + wall-run tilt + subtle slide tilt)
    let targetRoll = -strafeInput * 0.032 * motionScale;
    if (state === 'wallrun_left') {
      targetRoll = -0.21 * (reducedMotion ? 0.45 : 1.0);
    } else if (state === 'wallrun_right') {
      targetRoll = 0.21 * (reducedMotion ? 0.45 : 1.0);
    } else if (state === 'slide') {
      targetRoll = -0.06 * motionScale;
    }
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, Math.min(1, dt * 10));

    // 5. Vault / Mantle camera pitch nod
    let targetActionPitch = 0;
    if (actionInfo.type === 'vault') {
      targetActionPitch = -Math.sin(actionInfo.t * Math.PI) * 0.14 * motionScale;
    } else if (actionInfo.type === 'mantle') {
      targetActionPitch = Math.sin(actionInfo.t * Math.PI) * 0.12 * motionScale;
    }
    this.actionPitchOffset = THREE.MathUtils.lerp(this.actionPitchOffset, targetActionPitch, Math.min(1, dt * 16));

    // 6. Speed-dependent FOV
    const speedRatio = THREE.MathUtils.clamp((horizSpeed - 4.0) / 10.0, 0, 1);
    const targetFov = 78 + speedRatio * (reducedMotion ? 4.5 : 11.5);
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 8));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Apply camera transform
    const rightVec = new THREE.Vector3(Math.cos(phys.yaw), 0, -Math.sin(phys.yaw));
    this.camera.position.set(
      phys.position.x + rightVec.x * bobX,
      phys.position.y + this.currentEyeHeight + bobY + this.landingDip * motionScale,
      phys.position.z + rightVec.z * bobX
    );
    this.camera.rotation.set(
      THREE.MathUtils.clamp(phys.pitch + this.actionPitchOffset, -1.48, 1.48),
      phys.yaw,
      this.currentRoll,
      'YXZ'
    );

    // 7. Animate first-person arms & legs
    this.updateBodyVisuals(phys, state, horizSpeed, actionInfo);
  }

  private updateBodyVisuals(
    phys: PhysicsState,
    state: MovementState,
    horizSpeed: number,
    actionInfo: { type: 'none' | 'vault' | 'mantle'; t: number }
  ): void {
    // Arms: tucked out of the way when idle, pumping gently when sprinting, reaching forward during vault/mantle
    if (actionInfo.type === 'vault' || actionInfo.type === 'mantle') {
      const reach = Math.sin(actionInfo.t * Math.PI);
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      this.leftArm.position.set(-0.34, -0.26 + reach * 0.14, -0.45 - reach * 0.16);
      this.rightArm.position.set(0.34, -0.26 + reach * 0.14, -0.45 - reach * 0.16);
      this.leftArm.rotation.set(-0.55 - reach * 0.35, 0.25, 0.15);
      this.rightArm.rotation.set(-0.55 - reach * 0.35, -0.25, -0.15);
    } else if (state === 'sprint' || state === 'wallrun_left' || state === 'wallrun_right') {
      const swing = Math.sin(this.bobTime * 0.5);
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      this.leftArm.position.set(-0.42, -0.36 + swing * 0.06, -0.36 - swing * 0.12);
      this.rightArm.position.set(0.42, -0.36 - swing * 0.06, -0.36 + swing * 0.12);
      this.leftArm.rotation.set(-0.7 + swing * 0.3, 0.22, 0.1);
      this.rightArm.rotation.set(-0.7 - swing * 0.3, -0.22, -0.1);
    } else {
      this.leftArm.visible = false;
      this.rightArm.visible = false;
    }

    // Legs: positioned at feet in world space, visible when looking down or extending forward during a slide
    this.bodyGroup.position.copy(phys.position);
    this.bodyGroup.rotation.set(0, phys.yaw, 0);

    if (state === 'slide') {
      // Legs stretched forward in a classic Mirror's Edge slide!
      this.legsGroup.position.set(0, 0.22, -0.35);
      this.legsGroup.rotation.set(1.28, 0, 0);
      this.leftLeg.rotation.set(0.12, 0.06, 0);
      this.rightLeg.rotation.set(-0.08, -0.05, 0);
    } else {
      this.legsGroup.position.set(0, 0.78, 0.12);
      this.legsGroup.rotation.set(0, 0, 0);
      const stride = horizSpeed > 0.5 ? Math.sin(this.bobTime * 0.5) * 0.45 : 0;
      this.leftLeg.rotation.set(stride, 0, 0);
      this.rightLeg.rotation.set(-stride, 0, 0);
    }
  }

  private buildBodyMeshes(): {
    leftArm: THREE.Group;
    rightArm: THREE.Group;
    legsGroup: THREE.Group;
    leftLeg: THREE.Group;
    rightLeg: THREE.Group;
  } {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0xf0f3f7, roughness: 0.7 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: 0x1a1f28, roughness: 0.5 });
    const redAccentMat = new THREE.MeshStandardMaterial({ color: 0xe61c1c, roughness: 0.4 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0xe3e7ed, roughness: 0.8 });

    this.bodyMaterials.push(sleeveMat, gloveMat, redAccentMat, pantsMat);

    const forearmGeo = new THREE.BoxGeometry(0.085, 0.085, 0.36);
    const gloveGeo = new THREE.BoxGeometry(0.09, 0.075, 0.12);
    const bandGeo = new THREE.BoxGeometry(0.092, 0.092, 0.05);
    const legGeo = new THREE.BoxGeometry(0.14, 0.68, 0.16);
    const shoeGeo = new THREE.BoxGeometry(0.145, 0.11, 0.28);
    const shoeStripeGeo = new THREE.BoxGeometry(0.15, 0.045, 0.18);

    this.bodyGeometries.push(forearmGeo, gloveGeo, bandGeo, legGeo, shoeGeo, shoeStripeGeo);

    const makeArm = (isRight: boolean): THREE.Group => {
      const g = new THREE.Group();
      const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
      g.add(forearm);
      const glove = new THREE.Mesh(gloveGeo, isRight ? redAccentMat : gloveMat);
      glove.position.set(0, 0, -0.22);
      g.add(glove);
      const band = new THREE.Mesh(bandGeo, redAccentMat);
      band.position.set(0, 0, -0.14);
      g.add(band);
      g.visible = false;
      return g;
    };

    const makeLeg = (): THREE.Group => {
      const g = new THREE.Group();
      const leg = new THREE.Mesh(legGeo, pantsMat);
      leg.position.set(0, -0.34, 0);
      g.add(leg);
      const shoe = new THREE.Mesh(shoeGeo, gloveMat);
      shoe.position.set(0, -0.71, -0.05);
      g.add(shoe);
      const stripe = new THREE.Mesh(shoeStripeGeo, redAccentMat);
      stripe.position.set(0, -0.68, -0.06);
      g.add(stripe);
      return g;
    };

    const leftArm = makeArm(false);
    const rightArm = makeArm(true);

    const legsGroup = new THREE.Group();
    const leftLeg = makeLeg();
    leftLeg.position.set(-0.14, 0, 0);
    const rightLeg = makeLeg();
    rightLeg.position.set(0.14, 0, 0);
    legsGroup.add(leftLeg, rightLeg);

    return { leftArm, rightArm, legsGroup, leftLeg, rightLeg };
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public dispose(): void {
    for (const g of this.bodyGeometries) g.dispose();
    for (const m of this.bodyMaterials) m.dispose();
  }
}
