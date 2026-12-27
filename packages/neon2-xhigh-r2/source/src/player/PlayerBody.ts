import * as THREE from 'three';
import { ParkourAction } from '../game/GameState';

export interface BodyUpdateState {
  action: ParkourAction;
  speed: number;
  grounded: boolean;
  pitch: number;
  vaultProgress: number;
  mantleProgress: number;
  reducedMotion: boolean;
}

/**
 * Stylized low-poly first-person body rig (tapered white compression sleeves, dark fingerless
 * runner gloves with Signal Red cuff stripes, white athletic pants and dark/red sneakers
 * visible during slides, ziplines, and looking down). Carefully framed near the lower viewport
 * margins so it communicates kinetic motion without cluttering the center sightline.
 */
export class PlayerBody {
  public readonly root = new THREE.Group();
  private readonly armPivot = new THREE.Group();
  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly legPivot = new THREE.Group();
  private readonly leftLeg = new THREE.Group();
  private readonly rightLeg = new THREE.Group();

  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly materials: THREE.Material[] = [];

  private stridePhase = 0;
  private armSwingBlend = 0;
  private slideLegBlend = 0;
  private ziplineBlend = 0;

  private readonly tmpLeftTarget = new THREE.Vector3();
  private readonly tmpRightTarget = new THREE.Vector3();

  constructor() {
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      this.geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      this.materials.push(m);
      return m;
    };

    const sleeveMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf2f4f8,
        roughness: 0.68,
        metalness: 0.03,
      })
    );
    const gloveMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b2028,
        roughness: 0.56,
        metalness: 0.12,
      })
    );
    const redAccentMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe51c24,
        roughness: 0.4,
        metalness: 0.14,
      })
    );
    const shoeSoleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf4f6f9,
        roughness: 0.52,
        metalness: 0.04,
      })
    );

    // Tapered cylindrical forearm + sleek wrist cuff + low-profile runner glove
    const forearmGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.048, 0.34, 10));
    const cuffGeo = trackGeo(new THREE.CylinderGeometry(0.038, 0.039, 0.036, 10));
    const palmGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.036, 0.098));
    const fingerGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.024, 0.052));

    const buildArm = (target: THREE.Group) => {
      const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
      forearm.rotation.x = Math.PI * 0.5;
      forearm.position.set(0, 0, -0.17);
      target.add(forearm);

      const cuff = new THREE.Mesh(cuffGeo, redAccentMat);
      cuff.rotation.x = Math.PI * 0.5;
      cuff.position.set(0, 0, -0.34);
      target.add(cuff);

      const palm = new THREE.Mesh(palmGeo, gloveMat);
      palm.position.set(0, -0.004, -0.4);
      target.add(palm);

      const fingers = new THREE.Mesh(fingerGeo, gloveMat);
      fingers.position.set(0, -0.012, -0.465);
      fingers.rotation.x = -0.22;
      target.add(fingers);
    };

    buildArm(this.leftArm);
    buildArm(this.rightArm);
    this.armPivot.add(this.leftArm, this.rightArm);
    this.root.add(this.armPivot);

    // Stylized athletic legs & dark/red sneakers (visible in slides & ziplines)
    const thighGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.072, 0.32, 10));
    const shinGeo = trackGeo(new THREE.CylinderGeometry(0.07, 0.056, 0.34, 10));
    const shoeUpperGeo = trackGeo(new THREE.BoxGeometry(0.105, 0.076, 0.22));
    const shoeToeGeo = trackGeo(new THREE.BoxGeometry(0.096, 0.052, 0.075));
    const shoeAccentGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.044, 0.115));
    const shoeSoleGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.022, 0.26));

    const buildLeg = (target: THREE.Group) => {
      const thigh = new THREE.Mesh(thighGeo, sleeveMat);
      thigh.rotation.x = Math.PI * 0.5;
      thigh.position.set(0, -0.01, -0.14);
      target.add(thigh);

      const shin = new THREE.Mesh(shinGeo, sleeveMat);
      shin.rotation.x = Math.PI * 0.5;
      shin.position.set(0, 0, -0.44);
      target.add(shin);

      const shoe = new THREE.Mesh(shoeUpperGeo, gloveMat);
      shoe.position.set(0, 0.015, -0.66);
      target.add(shoe);

      const toe = new THREE.Mesh(shoeToeGeo, gloveMat);
      toe.position.set(0, 0.002, -0.78);
      target.add(toe);

      const redStripe = new THREE.Mesh(shoeAccentGeo, redAccentMat);
      redStripe.position.set(0, 0.032, -0.68);
      target.add(redStripe);

      const sole = new THREE.Mesh(shoeSoleGeo, shoeSoleMat);
      sole.position.set(0, -0.028, -0.68);
      target.add(sole);
    };

    buildLeg(this.leftLeg);
    buildLeg(this.rightLeg);
    this.legPivot.add(this.leftLeg, this.rightLeg);
    this.root.add(this.legPivot);

    this.root.traverse((obj) => {
      obj.castShadow = false;
      obj.receiveShadow = false;
      obj.frustumCulled = false;
    });
  }

  public update(state: BodyUpdateState, dt: number): void {
    const smooth = 1 - Math.exp(-15 * dt);
    const motionMult = state.reducedMotion ? 0.4 : 1.0;

    const isSprinting = state.action === 'sprint' && state.grounded && state.speed > 7.5;
    const isVaulting = state.action === 'vault';
    const isMantling = state.action === 'mantle';
    const isWallRight = state.action === 'wallrun-right';
    const isWallLeft = state.action === 'wallrun-left';
    const isZipline = state.action === 'zipline';
    const isSliding = state.action === 'slide';

    this.armSwingBlend = THREE.MathUtils.lerp(this.armSwingBlend, isSprinting ? 1 : 0, smooth);
    this.slideLegBlend = THREE.MathUtils.lerp(this.slideLegBlend, isSliding ? 1 : 0, smooth);
    this.ziplineBlend = THREE.MathUtils.lerp(this.ziplineBlend, isZipline ? 1 : 0, smooth);

    if (isSprinting || state.action === 'walk') {
      this.stridePhase += Math.max(6, state.speed * 1.16) * dt;
    }

    // Rest pose tucked discreetly below bottom viewport edges
    let lx = -0.38;
    let ly = -0.62;
    let lz = -0.02;
    let lrx = 0.22;
    let lry = -0.22;
    let lrz = -0.12;

    let rx = 0.38;
    let ry = -0.62;
    let rz = -0.02;
    let rrx = 0.22;
    let rry = 0.22;
    let rrz = 0.12;

    if (this.armSwingBlend > 0.02) {
      const swing = Math.sin(this.stridePhase) * motionMult;
      const b = this.armSwingBlend;
      lx = THREE.MathUtils.lerp(lx, -0.36 + Math.max(0, swing) * 0.04, b);
      ly = THREE.MathUtils.lerp(ly, -0.44 + Math.max(0, swing) * 0.11, b);
      lz = THREE.MathUtils.lerp(lz, -0.08 - swing * 0.15, b);
      lrx = THREE.MathUtils.lerp(lrx, 0.26 + swing * 0.25, b);
      lry = THREE.MathUtils.lerp(lry, -0.28, b);

      rx = THREE.MathUtils.lerp(rx, 0.36 - Math.max(0, -swing) * 0.04, b);
      ry = THREE.MathUtils.lerp(ry, -0.44 + Math.max(0, -swing) * 0.11, b);
      rz = THREE.MathUtils.lerp(rz, -0.08 + swing * 0.15, b);
      rrx = THREE.MathUtils.lerp(rrx, 0.26 - swing * 0.25, b);
      rry = THREE.MathUtils.lerp(rry, 0.28, b);
    }

    if (isVaulting) {
      const arc = Math.sin(state.vaultProgress * Math.PI);
      lx = -0.22;
      ly = -0.24 - arc * 0.04;
      lz = -0.18 - arc * 0.28;
      lrx = -0.24 * arc;
      lry = -0.28;
      lrz = -0.2;

      rx = 0.42;
      ry = -0.5;
      rz = -0.1;
    } else if (isMantling) {
      const arc = Math.sin(state.mantleProgress * Math.PI);
      lx = -0.25;
      rx = 0.25;
      ly = -0.22 - (1 - arc) * 0.16;
      ry = -0.22 - (1 - arc) * 0.16;
      lz = -0.22 - arc * 0.24;
      rz = -0.22 - arc * 0.24;
      lrx = -0.2;
      rrx = -0.2;
    } else if (isWallRight) {
      rx = 0.23;
      ry = -0.34;
      rz = -0.22;
      rrx = 0.14;
      rry = -0.28;
      rrz = -0.28;
      ly = -0.64;
    } else if (isWallLeft) {
      lx = -0.23;
      ly = -0.34;
      lz = -0.22;
      lrx = 0.14;
      lry = 0.28;
      lrz = 0.28;
      ry = -0.64;
    } else if (isZipline) {
      // Hands reaching up cleanly toward overhead pulley grip
      lx = -0.13;
      rx = 0.13;
      ly = 0.3;
      ry = 0.3;
      lz = -0.16;
      rz = -0.16;
      lrx = 0.8;
      rrx = 0.8;
      lry = -0.24;
      rry = 0.24;
    } else if (isSliding) {
      // Arms tucked discreetly clear of kicking legs
      lx = -0.52;
      ly = -0.54;
      lz = -0.06;
      lrx = -0.1;
      lry = 0.18;
      ry = -0.66;
    }

    this.tmpLeftTarget.set(lx, ly, lz);
    this.tmpRightTarget.set(rx, ry, rz);
    this.leftArm.position.lerp(this.tmpLeftTarget, smooth);
    this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, lrx, smooth);
    this.leftArm.rotation.y = THREE.MathUtils.lerp(this.leftArm.rotation.y, lry, smooth);
    this.leftArm.rotation.z = THREE.MathUtils.lerp(this.leftArm.rotation.z, lrz, smooth);

    this.rightArm.position.lerp(this.tmpRightTarget, smooth);
    this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, rrx, smooth);
    this.rightArm.rotation.y = THREE.MathUtils.lerp(this.rightArm.rotation.y, rry, smooth);
    this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, rrz, smooth);

    // Legs & sneakers: visible kicking forward during Zipline & Slide, and when looking down
    const lookDownFactor = THREE.MathUtils.clamp((-state.pitch - 0.55) / 0.6, 0, 1);
    const legVis = Math.max(this.slideLegBlend, this.ziplineBlend, lookDownFactor * 0.85);
    this.legPivot.visible = legVis > 0.04;

    if (this.legPivot.visible) {
      if (this.ziplineBlend > 0.2) {
        const sway = Math.sin(performance.now() * 0.0045) * 0.045;
        this.leftLeg.position.set(-0.15, -0.46, -0.18);
        this.leftLeg.rotation.set(0.2 + sway, 0.04, 0.04);
        this.rightLeg.position.set(0.16, -0.55, -0.05);
        this.rightLeg.rotation.set(0.04 - sway, -0.05, -0.04);
      } else if (this.slideLegBlend > 0.15) {
        // Athletic parkour slide: right leg extended ahead, left knee folded low
        this.rightLeg.position.set(0.14, -0.37, -0.22);
        this.rightLeg.rotation.set(0.16, -0.1, -0.06);
        this.leftLeg.position.set(-0.22, -0.47, -0.06);
        this.leftLeg.rotation.set(-0.2, 0.28, 0.14);
      } else {
        const step = Math.sin(this.stridePhase) * 0.14 * Math.min(1, state.speed / 8);
        this.leftLeg.position.set(-0.14, -0.82, -0.1 + step);
        this.leftLeg.rotation.set(-1.15, 0, 0);
        this.rightLeg.position.set(0.14, -0.82, -0.1 - step);
        this.rightLeg.rotation.set(-1.15, 0, 0);
      }
    }
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
  }
}
