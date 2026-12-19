import * as THREE from 'three';
import type { PlayerState } from './PlayerPhysics';

function damp(cur: number, target: number, lambda: number, dt: number): number {
  return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
}

/**
 * Stylized low-poly first-person runner body (arms + white pants + red-and-black running shoes).
 * Echoes the iconic Mirror's Edge leg/shoe silhouette during ziplining (ref-1-zipline.png) & sliding,
 * and shows dynamic hand plants during vaults, mantles, and wall runs without ever blocking sightlines.
 */
export class PlayerBody {
  readonly armRig = new THREE.Group(); // Attached to camera so arms react with view
  readonly legRig = new THREE.Group(); // Positioned in world space aligned with player yaw

  private readonly leftArm: THREE.Group;
  private readonly rightArm: THREE.Group;
  private readonly leftLeg: THREE.Group;
  private readonly rightLeg: THREE.Group;
  private readonly zipBar: THREE.Mesh;

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private animTime = 0;

  private lArmPos = new THREE.Vector3(-0.34, -0.44, -0.32);
  private rArmPos = new THREE.Vector3(0.34, -0.44, -0.32);
  private lArmRot = new THREE.Euler(0.35, 0.25, -0.15);
  private rArmRot = new THREE.Euler(0.35, -0.25, 0.15);

  constructor(camera: THREE.Camera, worldScene: THREE.Scene) {
    const sleeveMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.72,
      metalness: 0.04,
    });
    const gloveMat = new THREE.MeshStandardMaterial({
      color: 0xc2120c,
      roughness: 0.42,
      metalness: 0.08,
    });
    const cuffMat = new THREE.MeshStandardMaterial({
      color: 0x181e26,
      roughness: 0.65,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0xebf0f5,
      roughness: 0.78,
      metalness: 0.03,
    });
    const shoeRedMat = new THREE.MeshStandardMaterial({
      color: 0xc9120c,
      roughness: 0.38,
      metalness: 0.08,
    });
    const shoeBlackMat = new THREE.MeshStandardMaterial({
      color: 0x181d22,
      roughness: 0.6,
    });
    const soleWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xfafcff,
      roughness: 0.65,
    });
    const barMat = new THREE.MeshStandardMaterial({
      color: 0x26313c,
      roughness: 0.35,
      metalness: 0.78,
    });

    this.disposables.push(
      sleeveMat,
      gloveMat,
      cuffMat,
      pantsMat,
      shoeRedMat,
      shoeBlackMat,
      soleWhiteMat,
      barMat
    );

    const makeArm = () => {
      const g = new THREE.Group();
      const forearmGeo = new THREE.CylinderGeometry(0.052, 0.068, 0.44, 10);
      forearmGeo.rotateX(Math.PI / 2);
      const forearm = new THREE.Mesh(forearmGeo, sleeveMat);
      forearm.position.set(0, 0, -0.18);
      g.add(forearm);

      const cuffGeo = new THREE.CylinderGeometry(0.051, 0.051, 0.055, 10);
      cuffGeo.rotateX(Math.PI / 2);
      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.position.set(0, 0, -0.4);
      g.add(cuff);

      const handGeo = new THREE.BoxGeometry(0.088, 0.052, 0.13);
      const hand = new THREE.Mesh(handGeo, gloveMat);
      hand.position.set(0, -0.005, -0.48);
      g.add(hand);

      this.disposables.push(forearmGeo, cuffGeo, handGeo);
      return g;
    };

    this.leftArm = makeArm();
    this.rightArm = makeArm();
    this.armRig.add(this.leftArm, this.rightArm);

    // Zipline handle bar visible when zipping
    const zipBarGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.38, 10);
    zipBarGeo.rotateZ(Math.PI / 2);
    this.zipBar = new THREE.Mesh(zipBarGeo, barMat);
    this.zipBar.position.set(0, 0.24, -0.42);
    this.zipBar.visible = false;
    this.armRig.add(this.zipBar);
    this.disposables.push(zipBarGeo);

    // Legs in white runner pants + unmistakable red-and-black running shoes (ref-1-zipline!)
    const makeLeg = () => {
      const g = new THREE.Group();
      const legGeo = new THREE.CylinderGeometry(0.115, 0.088, 0.88, 10);
      legGeo.rotateX(Math.PI / 2);
      const legMesh = new THREE.Mesh(legGeo, pantsMat);
      legMesh.position.set(0, 0, -0.44);
      g.add(legMesh);

      const ankleGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.08, 10);
      ankleGeo.rotateX(Math.PI / 2);
      const ankle = new THREE.Mesh(ankleGeo, cuffMat);
      ankle.position.set(0, 0, -0.88);
      g.add(ankle);

      // Stylized running shoe
      const shoeGroup = new THREE.Group();
      shoeGroup.position.set(0, 0.05, -0.94);

      const upperGeo = new THREE.BoxGeometry(0.155, 0.28, 0.145);
      const upper = new THREE.Mesh(upperGeo, shoeBlackMat);
      upper.position.set(0, 0.06, -0.02);
      shoeGroup.add(upper);

      const toeRedGeo = new THREE.BoxGeometry(0.142, 0.14, 0.11);
      const toeRed = new THREE.Mesh(toeRedGeo, shoeRedMat);
      toeRed.position.set(0, 0.14, -0.05);
      shoeGroup.add(toeRed);

      const soleGeo = new THREE.BoxGeometry(0.165, 0.3, 0.036);
      const sole = new THREE.Mesh(soleGeo, soleWhiteMat);
      sole.position.set(0, 0.06, -0.1);
      shoeGroup.add(sole);

      g.add(shoeGroup);
      this.disposables.push(legGeo, ankleGeo, upperGeo, toeRedGeo, soleGeo);
      return g;
    };

    this.leftLeg = makeLeg();
    this.rightLeg = makeLeg();
    this.legRig.add(this.leftLeg, this.rightLeg);

    camera.add(this.armRig);
    worldScene.add(this.legRig);
  }

  update(state: PlayerState, dt: number, visible: boolean): void {
    this.armRig.visible = visible;
    this.legRig.visible = visible;
    if (!visible) return;

    this.animTime += dt;
    const speed = Math.hypot(state.vel.x, state.vel.z);

    // Default tucked completely below viewport so idle standing views stay crisp & uncluttered
    let lx = -0.44;
    let ly = -0.82;
    let lz = -0.18;
    let lrx = 0.25;
    let lry = 0.22;
    let lrz = -0.12;

    let rx = 0.44;
    let ry = -0.82;
    let rz = -0.18;
    let rrx = 0.25;
    let rry = -0.22;
    let rrz = 0.12;

    let showZipBar = false;
    let showLegs = false;

    if (state.action === 'zipline') {
      // Iconic hands gripping overhead handle bar + swinging legs forward!
      showZipBar = true;
      showLegs = true;
      lx = -0.16; ly = 0.28; lz = -0.02; lrx = 0.2; lry = -0.08; lrz = 0;
      rx = 0.16; ry = 0.28; rz = -0.02; rrx = 0.2; rry = 0.08; rrz = 0;
      this.zipBar.position.set(0, 0.29, -0.42);
      this.zipBar.scale.set(0.85, 0.85, 0.85);

      // Sync legRig cleanly in front of & beneath camera matching ref-1-zipline.png!
      this.legRig.position.set(state.pos.x, state.pos.y + 0.92, state.pos.z);
      this.legRig.rotation.set(0, state.yaw, 0);
      const sway = Math.sin(this.animTime * 2.8) * 0.06;
      this.leftLeg.position.set(-0.2, -0.04 + sway * 0.2, -0.04);
      this.leftLeg.rotation.set(-0.22 + sway, 0.04, 0.03);
      this.rightLeg.position.set(0.2, -0.16 - sway * 0.25, -0.02);
      this.rightLeg.rotation.set(-0.44 - sway, -0.04, -0.03);
    } else if (state.isSliding) {
      // Dramatic forward kicked runner legs during slide!
      showLegs = true;
      lx = -0.34; ly = -0.28; lz = -0.16; lrx = -0.15; lry = 0.35; lrz = -0.22;
      rx = 0.36; ry = -0.44; rz = -0.2; rrx = 0.1; rry = -0.25; rrz = 0.15;

      this.legRig.position.set(state.pos.x, state.pos.y + 0.34, state.pos.z);
      this.legRig.rotation.set(0, state.yaw, 0);
      this.leftLeg.position.set(-0.2, 0.06, -0.18);
      this.leftLeg.rotation.set(0.18, 0.06, 0.05);
      this.rightLeg.position.set(0.22, -0.06, -0.06);
      this.rightLeg.rotation.set(0.05, -0.12, -0.08);
    } else if (state.transition?.active && state.transition.kind === 'vault') {
      // Athletic vault hand plant right down in front!
      const p = state.transition.timer / state.transition.duration;
      const lift = Math.sin(p * Math.PI);
      if (state.transition.handSide === 'left') {
        lx = -0.12; ly = -0.22 + lift * 0.14; lz = -0.24 - lift * 0.16; lrx = -0.45; lry = 0.08; lrz = 0.1;
      } else {
        rx = 0.12; ry = -0.22 + lift * 0.14; rz = -0.24 - lift * 0.16; rrx = -0.45; rry = -0.08; rrz = -0.1;
      }
    } else if (state.transition?.active && state.transition.kind === 'mantle') {
      const p = state.transition.timer / state.transition.duration;
      const pull = Math.sin(p * Math.PI);
      lx = -0.26; ly = -0.1 + pull * 0.18; lz = -0.22 - pull * 0.12; lrx = -0.5; lry = 0.1; lrz = 0;
      rx = 0.26; ry = -0.1 + pull * 0.18; rz = -0.22 - pull * 0.12; rrx = -0.5; rry = -0.1; rrz = 0;
    } else if (state.wallRunSide === 'left') {
      lx = -0.42; ly = -0.14; lz = -0.12; lrx = -0.2; lry = 0.55; lrz = 0.35;
      rx = 0.32; ry = -0.34; rz = -0.16; rrx = 0.1; rry = -0.18; rrz = 0.12;
    } else if (state.wallRunSide === 'right') {
      rx = 0.42; ry = -0.14; rz = -0.12; rrx = -0.2; rry = -0.55; rrz = -0.35;
      lx = -0.32; ly = -0.34; lz = -0.16; lrx = 0.1; lry = 0.18; lrz = -0.12;
    } else if (state.grounded && speed > 6.5) {
      // Crisp athletic runner arm pump kept nicely low & peripheral
      const phase = this.animTime * 10.6;
      const swing = Math.sin(phase) * 0.12;
      lx = -0.36; ly = -0.38 + Math.max(0, swing) * 0.9; lz = -0.14 - swing * 0.95; lrx = 0.1 + swing; lry = 0.22;
      rx = 0.36; ry = -0.38 + Math.max(0, -swing) * 0.9; rz = -0.14 + swing * 0.95; rrx = 0.1 - swing; rry = -0.22;
    } else if (!state.grounded && state.pitch < -0.55) {
      // Show subtle feet below if player looks steeply down mid-jump!
      showLegs = true;
      this.legRig.position.set(state.pos.x, state.pos.y + 0.85, state.pos.z);
      this.legRig.rotation.set(0, state.yaw, 0);
      this.leftLeg.position.set(-0.18, -0.15, -0.04);
      this.leftLeg.rotation.set(-0.95, 0.04, 0.02);
      this.rightLeg.position.set(0.18, -0.25, -0.02);
      this.rightLeg.rotation.set(-0.78, -0.04, -0.02);
    }

    this.zipBar.visible = showZipBar;
    this.legRig.visible = showLegs;

    const blend = state.action === 'zipline' || state.transition?.active ? 18 : 12;
    this.lArmPos.set(
      damp(this.lArmPos.x, lx, blend, dt),
      damp(this.lArmPos.y, ly, blend, dt),
      damp(this.lArmPos.z, lz, blend, dt)
    );
    this.rArmPos.set(
      damp(this.rArmPos.x, rx, blend, dt),
      damp(this.rArmPos.y, ry, blend, dt),
      damp(this.rArmPos.z, rz, blend, dt)
    );
    this.lArmRot.x = damp(this.lArmRot.x, lrx, blend, dt);
    this.lArmRot.y = damp(this.lArmRot.y, lry, blend, dt);
    this.lArmRot.z = damp(this.lArmRot.z, lrz, blend, dt);
    this.rArmRot.x = damp(this.rArmRot.x, rrx, blend, dt);
    this.rArmRot.y = damp(this.rArmRot.y, rry, blend, dt);
    this.rArmRot.z = damp(this.rArmRot.z, rrz, blend, dt);

    this.leftArm.position.copy(this.lArmPos);
    this.leftArm.rotation.copy(this.lArmRot);
    this.rightArm.position.copy(this.rArmPos);
    this.rightArm.rotation.copy(this.rArmRot);
  }

  dispose(): void {
    this.armRig.parent?.remove(this.armRig);
    this.legRig.parent?.remove(this.legRig);
    this.disposables.forEach((d) => d.dispose());
  }
}
