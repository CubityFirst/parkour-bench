import * as THREE from 'three';

/**
 * Lightweight stylized first-person body meshes:
 * - White runner sleeves + gloves during sprinting, sliding, and vaulting
 * - White runner legs + vibrant red shoes visible when sliding or looking down (inspired by ref-1)
 */
export class PlayerBody {
  private readonly armGroup = new THREE.Group();
  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly legGroup = new THREE.Group();
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private stridePhase = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf4f6f9,
      roughness: 0.78,
      metalness: 0.02,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xdcb49a,
      roughness: 0.72,
      metalness: 0.0,
    });
    const gloveRedMat = new THREE.MeshStandardMaterial({
      color: 0xe6241e,
      roughness: 0.52,
      metalness: 0.08,
    });
    const shoeDarkMat = new THREE.MeshStandardMaterial({
      color: 0x1b2028,
      roughness: 0.65,
      metalness: 0.08,
    });

    // Arms attached to camera space (never obstruct center view)
    this.leftArm = this.buildArm(sleeveMat, skinMat, gloveRedMat);
    this.rightArm = this.buildArm(sleeveMat, skinMat, gloveRedMat);
    this.leftArm.position.set(-0.34, -0.34, -0.44);
    this.rightArm.position.set(0.34, -0.34, -0.44);
    this.armGroup.add(this.leftArm, this.rightArm);
    camera.add(this.armGroup);

    // Legs (visible during slide or sharp downward look)
    this.leftLeg = this.buildLeg(sleeveMat, shoeDarkMat, gloveRedMat);
    this.rightLeg = this.buildLeg(sleeveMat, shoeDarkMat, gloveRedMat);
    this.leftLeg.position.set(-0.16, -0.52, -0.35);
    this.rightLeg.position.set(0.16, -0.56, -0.32);
    this.legGroup.add(this.leftLeg, this.rightLeg);
    this.legGroup.visible = false;
    camera.add(this.legGroup);
  }

  private buildArm(
    sleeveMat: THREE.Material,
    skinMat: THREE.Material,
    accentMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    const forearm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.42), sleeveMat);
    forearm.position.set(0, 0, 0.08);
    g.add(forearm);

    const cuff = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.092, 0.045), accentMat);
    cuff.position.set(0, 0, -0.14);
    g.add(cuff);

    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.068, 0.11), skinMat);
    hand.position.set(0, 0, -0.2);
    g.add(hand);

    return g;
  }

  private buildLeg(
    pantsMat: THREE.Material,
    shoeDarkMat: THREE.Material,
    redMat: THREE.Material
  ): THREE.Group {
    const g = new THREE.Group();
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.14, 0.65), pantsMat);
    leg.position.set(0, 0, -0.3);
    g.add(leg);

    const shoeBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.18, 0.24), shoeDarkMat);
    shoeBody.position.set(0, 0.06, -0.68);
    g.add(shoeBody);

    const shoeRed = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.1, 0.16), redMat);
    shoeRed.position.set(0, 0.1, -0.71);
    g.add(shoeRed);

    return g;
  }

  update(
    dt: number,
    speed: number,
    grounded: boolean,
    isSliding: boolean,
    isVaulting: boolean,
    isWallRunning: boolean,
    pitch: number
  ): void {
    const moving = speed > 2.0;
    if (moving && (grounded || isWallRunning)) {
      this.stridePhase += dt * (speed > 9.5 ? 11.5 : 8.0);
    }

    const s = Math.sin(this.stridePhase);
    const armSwing = moving && !isSliding && !isVaulting ? Math.min(1, speed / 12) : 0;

    if (isVaulting) {
      // Both hands reach forward onto the obstacle
      this.leftArm.position.lerp(new THREE.Vector3(-0.22, -0.18, -0.52), 1 - Math.exp(-18 * dt));
      this.rightArm.position.lerp(new THREE.Vector3(0.22, -0.18, -0.52), 1 - Math.exp(-18 * dt));
      this.leftArm.rotation.set(-0.35, -0.12, 0.1);
      this.rightArm.rotation.set(-0.35, 0.12, -0.1);
    } else if (isSliding) {
      // Arms tucked out for balance during slide
      this.leftArm.position.lerp(new THREE.Vector3(-0.36, -0.25, -0.4), 1 - Math.exp(-14 * dt));
      this.rightArm.position.lerp(new THREE.Vector3(0.38, -0.32, -0.36), 1 - Math.exp(-14 * dt));
      this.leftArm.rotation.set(-0.1, -0.25, 0.25);
      this.rightArm.rotation.set(0.2, 0.25, -0.25);
    } else {
      const ly = -0.36 + s * 0.055 * armSwing - (1 - armSwing) * 0.1;
      const ry = -0.36 - s * 0.055 * armSwing - (1 - armSwing) * 0.1;
      this.leftArm.position.lerp(
        new THREE.Vector3(-0.34, ly, -0.42 - s * 0.08 * armSwing),
        1 - Math.exp(-14 * dt)
      );
      this.rightArm.position.lerp(
        new THREE.Vector3(0.34, ry, -0.42 + s * 0.08 * armSwing),
        1 - Math.exp(-14 * dt)
      );
      this.leftArm.rotation.set(s * 0.18 * armSwing, -0.12, 0.06);
      this.rightArm.rotation.set(-s * 0.18 * armSwing, 0.12, -0.06);
    }

    // Show outstretched white runner leg + red shoe while sliding (signature Mirror's Edge look)
    if (isSliding) {
      this.legGroup.visible = true;
      this.legGroup.position.set(0, 0.02, -0.06);
      this.leftLeg.position.set(-0.14, -0.34, -0.26);
      this.leftLeg.rotation.set(0.18, -0.06, 0);
      this.rightLeg.position.set(0.18, -0.46, -0.02);
      this.rightLeg.rotation.set(0.32, 0.12, 0);
    } else if (pitch < -0.78) {
      this.legGroup.visible = true;
      this.legGroup.position.set(0, -0.2, 0.18);
      this.leftLeg.position.set(-0.16, -0.58, -0.18 + s * 0.08 * armSwing);
      this.leftLeg.rotation.set(-1.1, 0, 0);
      this.rightLeg.position.set(0.16, -0.58, -0.18 - s * 0.08 * armSwing);
      this.rightLeg.rotation.set(-1.1, 0, 0);
    } else {
      this.legGroup.visible = false;
    }
  }
}
