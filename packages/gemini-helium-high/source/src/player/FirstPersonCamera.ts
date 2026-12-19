import * as THREE from 'three';
import { GameSettings } from '../game/GameState';
import { ParkourSystem } from './ParkourSystem';
import { getHorizontalSpeed, PHYSICS, PlayerMotionState } from './PlayerPhysics';

/**
 * First-person camera rig with speed-reactive FOV, subtle head bob,
 * strafe roll, wall-run tilt, landing impact, vault/mantle animation,
 * and stylized low-poly hands + legs/shoes viewmodel (inspired by ref-1-zipline.png).
 */
export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  private readonly baseFov = 78;
  private currentFov = 78;
  private currentRoll = 0;
  private bobPhase = 0;
  private bobOffsetY = 0;
  private bobOffsetX = 0;
  private landingDip = 0;
  private landingDipVel = 0;
  private actionPitchOffset = 0;

  // First-person stylized body rig attached to camera
  private readonly viewmodel = new THREE.Group();
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly legsGroup: THREE.Group;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private readonly disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(this.baseFov, aspect, 0.08, 1300);
    this.camera.rotation.order = 'YXZ';

    const { leftArm, rightArm, legsGroup, leftLeg, rightLeg } = this.buildViewmodel();
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.legsGroup = legsGroup;
    this.leftLeg = leftLeg;
    this.rightLeg = rightLeg;

    this.viewmodel.add(this.leftArm, this.rightArm, this.legsGroup);
    this.camera.add(this.viewmodel);
  }

  private buildViewmodel() {
    const sleeveMat = new THREE.MeshStandardMaterial({ color: '#f0f4f8', roughness: 0.72 });
    const gloveMat = new THREE.MeshStandardMaterial({ color: '#1b222c', roughness: 0.6 });
    const redAccentMat = new THREE.MeshStandardMaterial({ color: '#e61c1c', roughness: 0.35 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: '#eef2f6', roughness: 0.8 });
    const shoeMat = new THREE.MeshStandardMaterial({ color: '#1d2228', roughness: 0.55 });
    this.disposables.push(sleeveMat, gloveMat, redAccentMat, pantsMat, shoeMat);

    const makeArm = (isRight: boolean): THREE.Group => {
      const g = new THREE.Group();
      const sign = isRight ? 1 : -1;

      const forearmGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.46, 10);
      forearmGeo.rotateX(Math.PI * 0.5);
      const cuffGeo = new THREE.CylinderGeometry(0.058, 0.056, 0.05, 10);
      cuffGeo.rotateX(Math.PI * 0.5);
      const handGeo = new THREE.CapsuleGeometry(0.044, 0.075, 4, 8);
      handGeo.rotateX(Math.PI * 0.5);
      this.disposables.push(forearmGeo, cuffGeo, handGeo);

      const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
      forearm.position.set(0, 0, 0.14);
      g.add(forearm);

      const cuff = new THREE.Mesh(cuffGeo, isRight ? redAccentMat : gloveMat);
      cuff.position.set(0, 0, -0.095);
      g.add(cuff);

      const hand = new THREE.Mesh(handGeo, gloveMat);
      hand.position.set(0, 0, -0.17);
      hand.scale.set(0.95, 0.68, 1.0);
      g.add(hand);

      if (isRight) {
        const stripeGeo = new THREE.BoxGeometry(0.062, 0.016, 0.055);
        this.disposables.push(stripeGeo);
        const stripe = new THREE.Mesh(stripeGeo, redAccentMat);
        stripe.position.set(0, 0.032, -0.165);
        g.add(stripe);
      }

      g.position.set(sign * 0.36, -0.44, -0.44);
      return g;
    };

    const makeLeg = (isLeft: boolean): THREE.Group => {
      const g = new THREE.Group();
      const thighGeo = new THREE.BoxGeometry(0.19, 0.19, 0.62);
      const shinGeo = new THREE.BoxGeometry(0.155, 0.155, 0.52);
      const shoeBodyGeo = new THREE.BoxGeometry(0.16, 0.22, 0.16);
      const shoeSoleGeo = new THREE.BoxGeometry(0.165, 0.06, 0.18);
      this.disposables.push(thighGeo, shinGeo, shoeBodyGeo, shoeSoleGeo);

      const thigh = new THREE.Mesh(thighGeo, pantsMat);
      thigh.position.set(0, 0, -0.26);
      g.add(thigh);

      const shin = new THREE.Mesh(shinGeo, pantsMat);
      shin.position.set(0, -0.02, -0.78);
      g.add(shin);

      // Red-and-black running shoe (evoking ref-1-zipline.png!)
      const shoe = new THREE.Mesh(shoeBodyGeo, redAccentMat);
      shoe.position.set(0, 0.04, -1.07);
      g.add(shoe);

      const sole = new THREE.Mesh(shoeSoleGeo, shoeMat);
      sole.position.set(0, 0.03, -1.16);
      g.add(sole);

      g.position.set(isLeft ? -0.17 : 0.17, -0.48, -0.15);
      return g;
    };

    const leftArm = makeArm(false);
    const rightArm = makeArm(true);

    const legsGroup = new THREE.Group();
    const leftLeg = makeLeg(true);
    const rightLeg = makeLeg(false);
    legsGroup.add(leftLeg, rightLeg);
    legsGroup.visible = false;

    return { leftArm, rightArm, legsGroup, leftLeg, rightLeg };
  }

  public setViewmodelVisible(visible: boolean): void {
    this.viewmodel.visible = visible;
  }

  public triggerLandingImpact(speed: number): void {
    const strength = Math.min(1.0, speed / 15.0);
    this.landingDipVel = -strength * 2.2;
  }

  public update(
    state: PlayerMotionState,
    parkour: ParkourSystem,
    settings: GameSettings,
    strafeInput: number, // -1 left, +1 right
    dt: number,
  ): void {
    const motionScale = settings.reduceMotion ? 0.25 : 1.0;
    const hSpeed = getHorizontalSpeed(state.velocity);

    // Smooth camera eye height transition (standing <-> sliding)
    const targetEye = parkour.mode === 'slide' ? PHYSICS.slideEyeHeight : PHYSICS.standEyeHeight;
    state.currentEyeHeight = THREE.MathUtils.lerp(
      state.currentEyeHeight,
      targetEye,
      Math.min(1, dt * 15),
    );
    const targetHeight = parkour.mode === 'slide' ? PHYSICS.slideHeight : PHYSICS.standHeight;
    state.currentHeight = THREE.MathUtils.lerp(state.currentHeight, targetHeight, Math.min(1, dt * 15));

    // Landing spring damper
    const springK = 140;
    const damping = 18;
    const springForce = -this.landingDip * springK - this.landingDipVel * damping;
    this.landingDipVel += springForce * dt;
    this.landingDip += this.landingDipVel * dt;

    // Subtle walking/sprinting head bob
    if (state.grounded && hSpeed > 1.2 && parkour.mode === 'none') {
      const rate = hSpeed > 8.5 ? 12.2 : 8.6;
      const amp = (hSpeed > 8.5 ? 0.055 : 0.028) * motionScale;
      this.bobPhase += dt * rate;
      this.bobOffsetY = Math.sin(this.bobPhase) * amp;
      this.bobOffsetX = Math.cos(this.bobPhase * 0.5) * amp * 0.65;
    } else if (parkour.mode === 'wallrun') {
      this.bobPhase += dt * 14.0;
      this.bobOffsetY = Math.sin(this.bobPhase) * 0.045 * motionScale;
      this.bobOffsetX = 0;
    } else {
      this.bobOffsetY = THREE.MathUtils.lerp(this.bobOffsetY, 0, Math.min(1, dt * 10));
      this.bobOffsetX = THREE.MathUtils.lerp(this.bobOffsetX, 0, Math.min(1, dt * 10));
    }

    // Dynamic FOV boost at high speed / slide / zipline
    let targetFov = this.baseFov;
    if (parkour.mode === 'zipline') {
      targetFov = this.baseFov + 14 * motionScale;
    } else if (parkour.mode === 'slide') {
      targetFov = this.baseFov + 9 * motionScale;
    } else if (hSpeed > PHYSICS.walkSpeed + 0.5) {
      const frac = Math.min(1, (hSpeed - PHYSICS.walkSpeed) / 6.0);
      targetFov = this.baseFov + frac * 11 * motionScale;
    }
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 7.5));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.05) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // Camera roll: subtle strafe tilt + wall-run lean toward wall
    let targetRoll = -strafeInput * 0.032 * motionScale;
    if (parkour.mode === 'wallrun') {
      // Negative Z rolls right (toward right wall +1); positive Z rolls left (toward left wall -1)
      targetRoll = -parkour.wallSide * 0.175 * motionScale;
    } else if (parkour.mode === 'slide') {
      targetRoll = 0.055 * motionScale;
    } else if (parkour.mode === 'zipline') {
      targetRoll = Math.sin(performance.now() * 0.004) * 0.028 * motionScale;
    }
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, Math.min(1, dt * 10));

    // Brief subtle pitch arc on vault/mantle
    let targetActionPitch = 0;
    if (parkour.mode === 'vault') {
      targetActionPitch = -Math.sin(parkour.animProgress * Math.PI) * 0.11 * motionScale;
    } else if (parkour.mode === 'mantle') {
      targetActionPitch = Math.sin(parkour.animProgress * Math.PI) * 0.08 * motionScale;
    }
    this.actionPitchOffset = THREE.MathUtils.lerp(
      this.actionPitchOffset,
      targetActionPitch,
      Math.min(1, dt * 14),
    );

    // Apply transform to camera
    this.camera.position.set(
      state.position.x + this.bobOffsetX,
      state.position.y + state.currentEyeHeight + this.bobOffsetY + this.landingDip * 0.45 * motionScale,
      state.position.z,
    );
    this.camera.rotation.set(
      state.pitch + this.actionPitchOffset,
      state.yaw,
      this.currentRoll,
      'YXZ',
    );

    // Update stylized first-person hands & legs/shoes
    this.updateViewmodel(state, parkour, hSpeed, dt);
  }

  private updateViewmodel(
    state: PlayerMotionState,
    parkour: ParkourSystem,
    hSpeed: number,
    dt: number,
  ): void {
    const lerp = Math.min(1, dt * 14);
    const showLegs = parkour.mode === 'slide' || parkour.mode === 'zipline';
    this.legsGroup.visible = showLegs;

    if (parkour.mode === 'vault' || parkour.mode === 'mantle') {
      const p = Math.sin(parkour.animProgress * Math.PI);
      this.leftArm.position.x = THREE.MathUtils.lerp(this.leftArm.position.x, -0.22, lerp);
      this.leftArm.position.y = THREE.MathUtils.lerp(this.leftArm.position.y, -0.18 + p * 0.14, lerp);
      this.leftArm.position.z = THREE.MathUtils.lerp(this.leftArm.position.z, -0.58, lerp);
      this.leftArm.rotation.set(-0.35, 0.25, 0.15);

      const rightY = parkour.mode === 'mantle' ? -0.18 + p * 0.14 : -0.34;
      this.rightArm.position.x = THREE.MathUtils.lerp(this.rightArm.position.x, 0.22, lerp);
      this.rightArm.position.y = THREE.MathUtils.lerp(this.rightArm.position.y, rightY, lerp);
      this.rightArm.position.z = THREE.MathUtils.lerp(this.rightArm.position.z, -0.56, lerp);
      this.rightArm.rotation.set(-0.32, -0.22, -0.15);
      return;
    }

    if (parkour.mode === 'zipline') {
      // Both hands reaching up toward the red overhead cable + legs kicking forward!
      this.leftArm.position.x = THREE.MathUtils.lerp(this.leftArm.position.x, -0.14, lerp);
      this.leftArm.position.y = THREE.MathUtils.lerp(this.leftArm.position.y, 0.12, lerp);
      this.leftArm.position.z = THREE.MathUtils.lerp(this.leftArm.position.z, -0.38, lerp);
      this.leftArm.rotation.set(0.85, 0.18, -0.25);

      this.rightArm.position.x = THREE.MathUtils.lerp(this.rightArm.position.x, 0.14, lerp);
      this.rightArm.position.y = THREE.MathUtils.lerp(this.rightArm.position.y, 0.14, lerp);
      this.rightArm.position.z = THREE.MathUtils.lerp(this.rightArm.position.z, -0.44, lerp);
      this.rightArm.rotation.set(0.85, -0.18, 0.25);

      // Extended left leg showing red/black sneaker + bent right knee (echoing ref-1-zipline.png)
      this.leftLeg.position.set(-0.17, -0.38, -0.18);
      this.leftLeg.rotation.set(0.18, 0.04, 0.04);
      this.rightLeg.position.set(0.21, -0.56, -0.12);
      this.rightLeg.rotation.set(0.55, -0.06, -0.06);
      return;
    }

    if (parkour.mode === 'slide') {
      // One leg extended straight forward during slide!
      this.leftArm.position.set(-0.36, -0.36, -0.42);
      this.leftArm.rotation.set(-0.2, 0.25, 0.15);
      this.rightArm.position.set(0.36, -0.28, -0.48);
      this.rightArm.rotation.set(-0.1, -0.15, -0.12);

      this.leftLeg.position.set(-0.16, -0.22, -0.15);
      this.leftLeg.rotation.set(0.06, 0.05, 0.02);
      this.rightLeg.position.set(0.22, -0.45, -0.05);
      this.rightLeg.rotation.set(0.68, -0.15, -0.15);
      return;
    }

    // Normal sprint / run arm pump (sleek, subtle, never obstructs view!)
    const sprinting = hSpeed > 8.5;
    const pumpAmp = state.grounded && hSpeed > 1.5 ? (sprinting ? 0.08 : 0.032) : 0.008;
    const s = Math.sin(this.bobPhase);
    const baseArmY = sprinting ? -0.37 : -0.46;
    const leftY = baseArmY + s * pumpAmp;
    const rightY = baseArmY - s * pumpAmp;
    const leftZ = -0.42 - Math.cos(this.bobPhase) * pumpAmp * 0.9;
    const rightZ = -0.42 + Math.cos(this.bobPhase) * pumpAmp * 0.9;

    this.leftArm.position.x = THREE.MathUtils.lerp(this.leftArm.position.x, -0.35, lerp);
    this.leftArm.position.y = THREE.MathUtils.lerp(this.leftArm.position.y, leftY, lerp);
    this.leftArm.position.z = THREE.MathUtils.lerp(this.leftArm.position.z, leftZ, lerp);
    this.leftArm.rotation.set(s * 0.14 - 0.12, 0.22, 0.08);

    this.rightArm.position.x = THREE.MathUtils.lerp(this.rightArm.position.x, 0.35, lerp);
    this.rightArm.position.y = THREE.MathUtils.lerp(this.rightArm.position.y, rightY, lerp);
    this.rightArm.position.z = THREE.MathUtils.lerp(this.rightArm.position.z, rightZ, lerp);
    this.rightArm.rotation.set(-s * 0.14 - 0.12, -0.22, -0.08);
  }

  public resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
