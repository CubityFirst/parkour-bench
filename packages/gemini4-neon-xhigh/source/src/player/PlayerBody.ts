import * as THREE from 'three';
import { ParkourAction } from '../game/GameState';

export interface PlayerBodyUpdate {
  position: THREE.Vector3;
  yaw: number;
  pitch: number;
  horizontalSpeed: number;
  action: ParkourAction;
  wallSide: -1 | 0 | 1;
  vaultProgress: number;
  mantleProgress: number;
  dt: number;
}

/**
 * Stylized low-poly first-person runner body feedback (hands, arms, legs, and
 * black-and-red parkour sneakers inspired by ref-1-zipline.png) that enhances
 * speed, vaulting, wall-running, sliding, and ziplining without obstructing view.
 */
export class PlayerBody {
  public readonly cameraRig = new THREE.Group(); // attached to camera for arms/vault/slide/zipline limbs
  public readonly worldLegs = new THREE.Group(); // world-space feet visible when looking down

  private readonly leftArm = new THREE.Group();
  private readonly rightArm = new THREE.Group();
  private readonly slideLegLeft = new THREE.Group();
  private readonly slideLegRight = new THREE.Group();
  private readonly ziplineHandle = new THREE.Group();

  private readonly worldLegLeft = new THREE.Group();
  private readonly worldLegRight = new THREE.Group();

  private sprintPhase = 0;
  private armBlend = 0;
  private slideLegBlend = 0;
  private zipBlend = 0;

  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      roughness: 0.72,
      metalness: 0.04,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0x1b2028,
      roughness: 0.65,
      metalness: 0.08,
    });
    const accentRedMat = new THREE.MeshStandardMaterial({
      color: 0xe61919,
      emissive: 0x240202,
      roughness: 0.4,
      metalness: 0.08,
    });
    const trouserMat = new THREE.MeshStandardMaterial({
      color: 0xd5dce6,
      roughness: 0.78,
      metalness: 0.04,
    });
    const shoeDarkMat = new THREE.MeshStandardMaterial({
      color: 0x191d24,
      roughness: 0.58,
      metalness: 0.1,
    });

    this.disposables.push(sleeveMat, gloveMat, accentRedMat, trouserMat, shoeDarkMat);

    // Build stylized low-poly runner forearm + glove + red wrist stripe
    const buildArm = (isRight: boolean): THREE.Group => {
      const g = new THREE.Group();
      const forearmGeo = new THREE.BoxGeometry(0.085, 0.085, 0.34);
      const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
      forearm.position.set(0, 0, -0.17);
      g.add(forearm);

      const bandGeo = new THREE.BoxGeometry(0.092, 0.092, 0.055);
      const band = new THREE.Mesh(bandGeo, accentRedMat);
      band.position.set(0, 0, -0.34);
      g.add(band);

      const handGeo = new THREE.BoxGeometry(0.088, 0.055, 0.12);
      const hand = new THREE.Mesh(handGeo, gloveMat);
      hand.position.set(0, -0.006, -0.42);
      g.add(hand);

      // Subtle thumb contour
      const thumbGeo = new THREE.BoxGeometry(0.035, 0.035, 0.065);
      const thumb = new THREE.Mesh(thumbGeo, gloveMat);
      thumb.position.set(isRight ? -0.045 : 0.045, 0.01, -0.39);
      g.add(thumb);

      this.disposables.push(forearmGeo, bandGeo, handGeo, thumbGeo);
      return g;
    };

    // Build stylized low-poly white-gray trouser leg + upright black & crimson runner sneaker (ref-1-zipline.png!)
    const buildLeg = (): THREE.Group => {
      const g = new THREE.Group();
      const pantGeo = new THREE.BoxGeometry(0.17, 0.17, 0.58);
      const pant = new THREE.Mesh(pantGeo, trouserMat);
      pant.position.set(0, 0, -0.29);
      g.add(pant);

      // Upright sneaker silhouette (toes angled upward as runner kicks forward on slide/zipline)
      const shoeGeo = new THREE.BoxGeometry(0.135, 0.24, 0.13);
      const shoe = new THREE.Mesh(shoeGeo, shoeDarkMat);
      shoe.position.set(0, 0.065, -0.63);
      shoe.rotation.x = -0.18;
      g.add(shoe);

      // Iconic crimson parkour shoe upper panel matching ref-1-zipline.png
      const redStripeGeo = new THREE.BoxGeometry(0.142, 0.13, 0.09);
      const redStripe = new THREE.Mesh(redStripeGeo, accentRedMat);
      redStripe.position.set(0, 0.11, -0.61);
      redStripe.rotation.x = -0.18;
      g.add(redStripe);

      const soleGeo = new THREE.BoxGeometry(0.14, 0.25, 0.032);
      const sole = new THREE.Mesh(soleGeo, sleeveMat);
      sole.position.set(0, 0.065, -0.695);
      sole.rotation.x = -0.18;
      g.add(sole);

      this.disposables.push(pantGeo, shoeGeo, redStripeGeo, soleGeo);
      return g;
    };

    this.leftArm.add(buildArm(false));
    this.rightArm.add(buildArm(true));
    this.cameraRig.add(this.leftArm, this.rightArm);

    this.slideLegLeft.add(buildLeg());
    this.slideLegRight.add(buildLeg());
    this.cameraRig.add(this.slideLegLeft, this.slideLegRight);

    // Overhead zipline pulley handle visible when riding zipline
    const barGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.36, 8);
    barGeo.rotateZ(Math.PI * 0.5);
    const bar = new THREE.Mesh(barGeo, gloveMat);
    const hookGeo = new THREE.BoxGeometry(0.05, 0.26, 0.05);
    const hook = new THREE.Mesh(hookGeo, accentRedMat);
    hook.position.set(0, 0.14, 0);
    this.ziplineHandle.add(bar, hook);
    this.ziplineHandle.position.set(0, 0.34, -0.38);
    this.ziplineHandle.visible = false;
    this.cameraRig.add(this.ziplineHandle);
    this.disposables.push(barGeo, hookGeo);

    // World-space legs visible when looking straight down
    const buildStandingLeg = (): THREE.Group => {
      const g = new THREE.Group();
      const shinGeo = new THREE.BoxGeometry(0.14, 0.72, 0.14);
      const shin = new THREE.Mesh(shinGeo, trouserMat);
      shin.position.set(0, 0.42, 0);
      g.add(shin);

      const shoeGeo = new THREE.BoxGeometry(0.13, 0.1, 0.27);
      const shoe = new THREE.Mesh(shoeGeo, shoeDarkMat);
      shoe.position.set(0, 0.05, -0.06);
      g.add(shoe);

      const redAccGeo = new THREE.BoxGeometry(0.136, 0.04, 0.15);
      const redAcc = new THREE.Mesh(redAccGeo, accentRedMat);
      redAcc.position.set(0, 0.075, -0.09);
      g.add(redAcc);

      this.disposables.push(shinGeo, shoeGeo, redAccGeo);
      return g;
    };

    this.worldLegLeft.add(buildStandingLeg());
    this.worldLegRight.add(buildStandingLeg());
    this.worldLegLeft.position.set(-0.14, 0, 0);
    this.worldLegRight.position.set(0.14, 0, 0);
    this.worldLegs.add(this.worldLegLeft, this.worldLegRight);

    // Initially tucked cleanly out of center sight
    this.leftArm.visible = false;
    this.rightArm.visible = false;
    this.slideLegLeft.visible = false;
    this.slideLegRight.visible = false;
    this.worldLegs.visible = false;
  }

  public update(state: PlayerBodyUpdate): void {
    const { action, horizontalSpeed, wallSide, vaultProgress, mantleProgress, dt } = state;
    const smooth = 1 - Math.exp(-14 * dt);

    // Advance sprint stride cycle
    if (action === 'sprint' || action === 'run' || action === 'wallrun') {
      this.sprintPhase += dt * (7.5 + Math.min(8, horizontalSpeed * 0.7));
    }

    const wantSprintArms = action === 'sprint' && horizontalSpeed > 7.5;
    this.armBlend += ((wantSprintArms ? 1 : 0) - this.armBlend) * smooth;

    const wantSlideLegs = action === 'slide';
    this.slideLegBlend += ((wantSlideLegs ? 1 : 0) - this.slideLegBlend) * smooth;

    const wantZip = action === 'zipline';
    this.zipBlend += ((wantZip ? 1 : 0) - this.zipBlend) * smooth;

    // Reset default visibility
    this.ziplineHandle.visible = wantZip;

    // 1. ARMS ANIMATION (never intrude into center crosshair!)
    if (action === 'vault') {
      this.leftArm.visible = true;
      this.rightArm.visible = false;
      const arc = Math.sin(vaultProgress * Math.PI);
      this.leftArm.position.set(-0.26 + arc * 0.12, -0.44 + arc * 0.16, -0.14 - arc * 0.24);
      this.leftArm.rotation.set(-0.35 - arc * 0.45, -0.25, 0.25);
    } else if (action === 'mantle') {
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      const arc = Math.sin(mantleProgress * Math.PI);
      const yLift = -0.52 + arc * 0.28;
      this.leftArm.position.set(-0.28, yLift, -0.22 - arc * 0.15);
      this.rightArm.position.set(0.28, yLift, -0.22 - arc * 0.15);
      this.leftArm.rotation.set(0.25 - arc * 0.65, -0.15, 0.12);
      this.rightArm.rotation.set(0.25 - arc * 0.65, 0.15, -0.12);
    } else if (action === 'wallrun' && wallSide !== 0) {
      // Extend wall-side hand slightly along the wall surface
      this.leftArm.visible = wallSide === -1;
      this.rightArm.visible = wallSide === 1;
      const pump = Math.sin(this.sprintPhase) * 0.04;
      if (wallSide === -1) {
        this.leftArm.position.set(-0.38, -0.28 + pump, -0.18);
        this.leftArm.rotation.set(0.08, 0.22, -0.45);
      } else {
        this.rightArm.position.set(0.38, -0.28 + pump, -0.18);
        this.rightArm.rotation.set(0.08, -0.22, 0.45);
      }
    } else if (action === 'zipline') {
      // Gloved hands reaching cleanly up to the overhead trolley grip
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      this.leftArm.position.set(-0.22, 0.34, -0.24);
      this.rightArm.position.set(0.22, 0.34, -0.24);
      this.leftArm.rotation.set(0.24, -0.22, 0.12);
      this.rightArm.rotation.set(0.24, 0.22, -0.12);
    } else if (this.armBlend > 0.04) {
      // Subtle peripheral runner arm swing while sprinting
      this.leftArm.visible = true;
      this.rightArm.visible = true;
      const sL = Math.sin(this.sprintPhase);
      const sR = Math.sin(this.sprintPhase + Math.PI);
      const baseDrop = -0.64 + this.armBlend * 0.22;

      this.leftArm.position.set(-0.34, baseDrop + sL * 0.08 * this.armBlend, -0.06 - sL * 0.12 * this.armBlend);
      this.rightArm.position.set(0.34, baseDrop + sR * 0.08 * this.armBlend, -0.06 - sR * 0.12 * this.armBlend);
      this.leftArm.rotation.set(0.2 + sL * 0.22, -0.18, 0.08);
      this.rightArm.rotation.set(0.2 + sR * 0.22, 0.18, -0.08);
    } else {
      this.leftArm.visible = false;
      this.rightArm.visible = false;
    }

    // 2. SLIDE / ZIPLINE LEGS (white-gray trousers + red/black sneakers kicked ahead, ref-1-zipline.png!)
    if (this.zipBlend > 0.04) {
      this.slideLegLeft.visible = true;
      this.slideLegRight.visible = true;
      const sway = Math.sin(performance.now() * 0.0045) * 0.03;
      // Left leg stretched slightly forward & visible in lower-left frame (ref-1-zipline.png!)
      this.slideLegLeft.position.set(-0.18 + sway * 0.3, -0.44, -0.12);
      this.slideLegLeft.rotation.set(0.26 + sway, 0.06, -0.04);
      // Right knee bent slightly lower in lower-right frame
      this.slideLegRight.position.set(0.20 + sway * 0.3, -0.58, 0.02);
      this.slideLegRight.rotation.set(-0.08 - sway * 0.4, -0.06, 0.05);
    } else if (this.slideLegBlend > 0.04) {
      this.slideLegLeft.visible = true;
      this.slideLegRight.visible = true;
      const slideY = -0.82 + this.slideLegBlend * 0.42;
      this.slideLegLeft.position.set(-0.16, slideY, -0.14);
      this.slideLegLeft.rotation.set(0.08, 0.12, -0.1);
      this.slideLegRight.position.set(0.21, slideY - 0.12, -0.04);
      this.slideLegRight.rotation.set(-0.14, -0.16, 0.14);
    } else {
      this.slideLegLeft.visible = false;
      this.slideLegRight.visible = false;
    }

    // 3. WORLD-SPACE LEGS WHEN LOOKING DOWN (pitched below -48 degrees while standing/running)
    const lookingDown = state.pitch < -0.82 && action !== 'slide' && action !== 'zipline';
    this.worldLegs.visible = lookingDown;
    if (lookingDown) {
      // Slightly offset backward so camera never clips into knees
      const backX = Math.sin(state.yaw) * 0.14;
      const backZ = Math.cos(state.yaw) * 0.14;
      this.worldLegs.position.set(state.position.x + backX, state.position.y, state.position.z + backZ);
      this.worldLegs.rotation.y = state.yaw;

      const stride = horizontalSpeed > 1.0 ? Math.sin(this.sprintPhase) * 0.24 : 0;
      this.worldLegLeft.position.z = stride * 0.35;
      this.worldLegRight.position.z = -stride * 0.35;
    }
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
    this.disposables.length = 0;
  }
}
