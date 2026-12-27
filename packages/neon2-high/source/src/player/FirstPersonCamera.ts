import * as THREE from 'three';
import { PlayerController } from './PlayerController';
import { PLAYER_CONSTANTS } from './PlayerPhysics';

export class FirstPersonCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly bodyGroup = new THREE.Group();

  private currentEyeHeight: number = PLAYER_CONSTANTS.STAND_EYE;
  private currentFov = 75;
  private currentRoll = 0;
  private bobPhase = 0;
  private bobWeight = 0;

  // Spring-damped landing / vault / mantle camera offsets
  private impactOffset = 0;
  private impactVelocity = 0;
  private actionPitchOffset = 0;

  // Stylized first-person runner limbs
  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private legsGroup: THREE.Group;
  private leftLeg: THREE.Group;
  private rightLeg: THREE.Group;
  private geometries: THREE.BufferGeometry[] = [];
  private materials: THREE.Material[] = [];

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(75, aspect, 0.08, 1200);
    this.camera.rotation.order = 'YXZ';

    const { leftArm, rightArm, legsGroup, leftLeg, rightLeg } = this.buildRunnerBody();
    this.leftArm = leftArm;
    this.rightArm = rightArm;
    this.legsGroup = legsGroup;
    this.leftLeg = leftLeg;
    this.rightLeg = rightLeg;

    // Attach stylized arms to camera (subtle peripheral presence)
    this.camera.add(this.leftArm);
    this.camera.add(this.rightArm);
    // Attach legs to bodyGroup (tracks player position + yaw so looking down / sliding / ziplining shows legs!)
    this.bodyGroup.add(this.legsGroup);
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.materials.push(m);
    return m;
  }

  private buildRunnerBody() {
    const sleeveMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.72, metalness: 0.02 }),
    );
    const gloveMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1c2229, roughness: 0.58, metalness: 0.12 }),
    );
    const redAccentMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xe31f1f, roughness: 0.42, metalness: 0.08 }),
    );
    const soleMat = this.trackMat(
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 }),
    );

    const makeArm = (side: -1 | 1): THREE.Group => {
      const g = new THREE.Group();
      // Tapered cylindrical forearm + sleek wrist band + sculpted palm
      const forearmGeo = this.trackGeo(new THREE.CylinderGeometry(0.036, 0.048, 0.36, 10));
      forearmGeo.rotateX(Math.PI * 0.5);
      const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
      forearm.position.set(0, 0, -0.16);
      g.add(forearm);

      const bandGeo = this.trackGeo(new THREE.CylinderGeometry(0.038, 0.038, 0.036, 10));
      bandGeo.rotateX(Math.PI * 0.5);
      const band = new THREE.Mesh(bandGeo, redAccentMat);
      band.position.set(0, 0, -0.34);
      g.add(band);

      const handGeo = this.trackGeo(new THREE.BoxGeometry(0.068, 0.042, 0.105));
      const hand = new THREE.Mesh(handGeo, gloveMat);
      hand.position.set(0, -0.004, -0.40);
      g.add(hand);

      g.position.set(side * 0.44, -0.52, -0.02);
      return g;
    };

    const leftArm = makeArm(-1);
    const rightArm = makeArm(1);

    const makeLeg = (side: -1 | 1): THREE.Group => {
      const g = new THREE.Group();
      const thighGeo = this.trackGeo(new THREE.BoxGeometry(0.17, 0.48, 0.19));
      const thigh = new THREE.Mesh(thighGeo, sleeveMat);
      thigh.position.set(0, -0.24, 0);
      g.add(thigh);

      const shinGeo = this.trackGeo(new THREE.BoxGeometry(0.145, 0.44, 0.165));
      const shin = new THREE.Mesh(shinGeo, sleeveMat);
      shin.position.set(0, -0.66, 0.02);
      g.add(shin);

      // Stylized red-and-black running shoe (inspired by ref-1-zipline.png!)
      const shoeUpperGeo = this.trackGeo(new THREE.BoxGeometry(0.14, 0.11, 0.28));
      const shoeUpper = new THREE.Mesh(shoeUpperGeo, gloveMat);
      shoeUpper.position.set(0, -0.90, -0.05);
      g.add(shoeUpper);

      const shoeStripeGeo = this.trackGeo(new THREE.BoxGeometry(0.148, 0.05, 0.16));
      const shoeStripe = new THREE.Mesh(shoeStripeGeo, redAccentMat);
      shoeStripe.position.set(0, -0.88, -0.08);
      g.add(shoeStripe);

      const soleGeo = this.trackGeo(new THREE.BoxGeometry(0.145, 0.035, 0.29));
      const sole = new THREE.Mesh(soleGeo, soleMat);
      sole.position.set(0, -0.96, -0.05);
      g.add(sole);

      g.position.set(side * 0.15, 0.96, 0);
      return g;
    };

    const legsGroup = new THREE.Group();
    const leftLeg = makeLeg(-1);
    const rightLeg = makeLeg(1);
    legsGroup.add(leftLeg, rightLeg);

    return { leftArm, rightArm, legsGroup, leftLeg, rightLeg };
  }

  public setAspect(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public setBodyVisible(visible: boolean): void {
    this.bodyGroup.visible = visible;
    this.leftArm.visible = visible;
    this.rightArm.visible = visible;
  }

  public reset(): void {
    this.currentEyeHeight = PLAYER_CONSTANTS.STAND_EYE;
    this.currentFov = 75;
    this.currentRoll = 0;
    this.bobPhase = 0;
    this.bobWeight = 0;
    this.impactOffset = 0;
    this.impactVelocity = 0;
    this.actionPitchOffset = 0;
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
  }

  public update(
    dt: number,
    player: PlayerController,
    reduceMotion: boolean,
  ): void {
    const motionScale = reduceMotion ? 0.22 : 1.0;
    const speed = player.getSpeed();
    const action = player.getAction();
    const phys = player.physics;

    // 1. Smooth eye height transition (standing <-> sliding)
    const targetEye = player.getEyeHeightTarget();
    this.currentEyeHeight = THREE.MathUtils.lerp(
      this.currentEyeHeight,
      targetEye,
      Math.min(1, dt * 15),
    );

    // 2. Landing impact spring
    if (player.landingCameraImpulse > 0) {
      this.impactVelocity -= player.landingCameraImpulse * 3.4 * motionScale;
    }
    // Critically damped spring back to 0
    const springK = 140;
    const springD = 20;
    this.impactVelocity += (-springK * this.impactOffset - springD * this.impactVelocity) * dt;
    this.impactOffset += this.impactVelocity * dt;
    this.impactOffset = Math.max(-0.28, Math.min(0.14, this.impactOffset));

    // 3. Head bob when running on ground or wall-running
    const wantsBob =
      ((phys.grounded && !phys.isSliding && speed > 1.2) || action === 'wallrun') &&
      action !== 'zipline';
    const targetBobWeight = wantsBob ? Math.min(1, speed / PLAYER_CONSTANTS.SPRINT_SPEED) : 0;
    this.bobWeight = THREE.MathUtils.lerp(this.bobWeight, targetBobWeight, Math.min(1, dt * 10));

    if (this.bobWeight > 0.01) {
      const freq = phys.isSprinting || action === 'wallrun' ? 11.2 : 8.4;
      this.bobPhase += dt * freq;
    }
    const bobY = Math.sin(this.bobPhase) * 0.042 * this.bobWeight * motionScale;
    const bobX = Math.cos(this.bobPhase * 0.5) * 0.028 * this.bobWeight * motionScale;

    // 4. Camera roll (strafe roll + wall-run tilt + subtle slide/vault tilt)
    let targetRoll = -player.lastStrafeInput * 0.032 * motionScale;
    let targetActionPitch = 0;

    if (action === 'wallrun') {
      // Lean subtly into/along the vertical wall
      const wallTilt = reduceMotion ? 0.09 : 0.21;
      targetRoll = player.parkour.wallSide === 'right' ? wallTilt : -wallTilt;
    } else if (phys.isSliding) {
      targetRoll = -0.055 * motionScale;
      targetActionPitch = 0.045 * motionScale;
    } else if (action === 'vault') {
      const p = player.parkour.moveProgress;
      const arch = Math.sin(p * Math.PI);
      targetRoll = 0.095 * arch * motionScale;
      targetActionPitch = -0.08 * arch * motionScale;
    } else if (action === 'mantle') {
      const p = player.parkour.moveProgress;
      targetActionPitch = -0.07 * Math.sin(p * Math.PI) * motionScale;
    } else if (action === 'zipline') {
      targetRoll = Math.sin(performance.now() * 0.005) * 0.035 * motionScale;
    }

    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, Math.min(1, dt * 11));
    this.actionPitchOffset = THREE.MathUtils.lerp(
      this.actionPitchOffset,
      targetActionPitch,
      Math.min(1, dt * 12),
    );

    // 5. Speed-dependent Field of View
    let targetFov = 75;
    if (action === 'zipline') {
      targetFov = reduceMotion ? 80 : 90;
    } else if (action === 'wallrun') {
      targetFov = reduceMotion ? 79 : 86;
    } else if (phys.isSliding) {
      targetFov = reduceMotion ? 78 : 84;
    } else {
      const speedNorm = Math.max(0, (speed - 6.0) / 7.0);
      targetFov = 75 + Math.min(1, speedNorm) * (reduceMotion ? 4.5 : 10.5);
    }
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, targetFov, Math.min(1, dt * 7));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 6. Apply camera world transform
    const sinY = Math.sin(player.yaw);
    const cosY = Math.cos(player.yaw);
    const rightX = cosY;
    const rightZ = -sinY;

    this.camera.position.set(
      phys.position.x + rightX * bobX,
      phys.position.y + this.currentEyeHeight + bobY + this.impactOffset,
      phys.position.z + rightZ * bobX,
    );

    this.camera.rotation.set(
      player.pitch + this.actionPitchOffset + this.impactOffset * 0.25,
      player.yaw,
      this.currentRoll,
      'YXZ',
    );

    // 7. Update first-person stylized arms & legs (non-obstructive, expressive feedback)
    this.updateRunnerBody(dt, player, speed);
  }

  private updateRunnerBody(dt: number, player: PlayerController, speed: number): void {
    const action = player.getAction();
    const phys = player.physics;
    const k = Math.min(1, dt * 14);

    // Arms defaults (tucked cleanly below peripheral frame unless sprinting or performing parkour moves)
    let lx = -0.44, ly = -0.58, lz = 0.02, lrx = -0.15, lry = 0.16;
    let rx = 0.44, ry = -0.58, rz = 0.02, rrx = -0.15, rry = -0.16;

    if (action === 'vault') {
      const p = Math.sin(player.parkour.moveProgress * Math.PI);
      // Left hand plants smoothly forward & down onto the vault obstacle
      lx = -0.24;
      ly = -0.32 - p * 0.06;
      lz = -0.22 - p * 0.16;
      lrx = -0.45 * p;
      lry = -0.18;
      ry = -0.62;
    } else if (action === 'mantle') {
      const p = Math.sin(player.parkour.moveProgress * Math.PI);
      // Both hands reach onto the rooftop ledge lip
      lx = -0.26;
      rx = 0.26;
      ly = -0.28 - p * 0.08;
      ry = -0.28 - p * 0.08;
      lz = -0.28 - p * 0.14;
      rz = -0.28 - p * 0.14;
      lrx = -0.35 * p;
      rrx = -0.35 * p;
    } else if (action === 'zipline') {
      // Arms raised slightly toward overhead zipline trolley (edges of frame)
      lx = -0.28;
      rx = 0.28;
      ly = 0.24;
      ry = 0.24;
      lz = -0.24;
      rz = -0.24;
      lrx = 0.92;
      rrx = 0.92;
    } else if (action === 'wallrun') {
      const wave = Math.sin(this.bobPhase * 0.9) * 0.05;
      if (player.parkour.wallSide === 'right') {
        rx = 0.34;
        ry = -0.26 + wave;
        rz = -0.22;
        rrx = 0.18;
        rry = -0.28;
        ly = -0.60;
      } else {
        lx = -0.34;
        ly = -0.26 + wave;
        lz = -0.22;
        lrx = 0.18;
        lry = 0.28;
        ry = -0.60;
      }
    } else if (phys.grounded && !phys.isSliding && speed > 7.8) {
      // Subtle peripheral sprint pump at bottom corners (never obstructing center view)
      const swing = Math.sin(this.bobPhase * 0.5);
      const amp = Math.min(1, (speed - 7.5) / 4.2);
      lx = -0.40;
      rx = 0.40;
      ly = -0.46 + swing * 0.095 * amp;
      lz = -0.06 - swing * 0.11 * amp;
      lrx = 0.12 + swing * 0.26 * amp;
      lry = 0.24;

      ry = -0.46 - swing * 0.095 * amp;
      rz = -0.06 + swing * 0.11 * amp;
      rrx = 0.12 - swing * 0.26 * amp;
      rry = -0.24;
    } else if (phys.isSliding) {
      // One hand stabilizing subtly near ground
      lx = -0.38;
      ly = -0.38;
      lz = -0.14;
      lrx = -0.32;
      ry = -0.62;
    }

    this.leftArm.position.lerp(new THREE.Vector3(lx, ly, lz), k);
    this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, lrx, k);
    this.leftArm.rotation.y = THREE.MathUtils.lerp(this.leftArm.rotation.y, lry, k);

    this.rightArm.position.lerp(new THREE.Vector3(rx, ry, rz), k);
    this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, rrx, k);
    this.rightArm.rotation.y = THREE.MathUtils.lerp(this.rightArm.rotation.y, rry, k);

    // Legs & running shoes placement (visible looking down, during slide, and during zipline!)
    this.bodyGroup.position.copy(phys.position);
    this.bodyGroup.rotation.y = player.yaw;

    if (action === 'zipline') {
      // Classic forward-extended runner legs & red-black shoes dangling over the skyline (ref-1!)
      this.legsGroup.visible = true;
      this.legsGroup.position.set(0, 0.34, -0.18);
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 1.32, k);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 1.05, k);
    } else if (phys.isSliding) {
      // Extended sliding leg out front!
      this.legsGroup.visible = true;
      this.legsGroup.position.set(0, -0.32, -0.15);
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 1.48, k);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 1.25, k);
    } else {
      // Standard grounded/airborne legs beneath the camera (offset slightly back so never clips near plane)
      this.legsGroup.visible = true;
      this.legsGroup.position.set(0, 0.0, 0.14);
      const stride = phys.grounded && speed > 1.2 ? Math.sin(this.bobPhase * 0.5) * 0.55 : 0;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, stride, k);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -stride, k);
    }
  }

  public dispose(): void {
    for (const g of this.geometries) g.dispose();
    for (const m of this.materials) m.dispose();
  }
}
