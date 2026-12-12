import * as THREE from 'three';

export interface BodySignals {
  speedRatio: number; // 0..1
  grounded: boolean;
  sliding: boolean;
  wallSide: number;
  vaultProgress: number; // 0..1
  bobPhase: number;
  pitch: number;
  motionScale: number;
}

/**
 * Minimal first-person body: two forearms and two shoes.
 *
 * Everything is parented to the camera and lives inside the near plane budget,
 * so it never clips into world geometry. Arms stay out of the centre of the
 * screen — they swing in from the lower corners only when the player is
 * actually moving fast, vaulting or wall-running.
 */
export class PlayerBody {
  readonly group = new THREE.Group();

  private leftArm: THREE.Group;
  private rightArm: THREE.Group;
  private feet: THREE.Group;
  private sleeve: THREE.MeshStandardMaterial;
  private skin: THREE.MeshStandardMaterial;
  private shoe: THREE.MeshStandardMaterial;
  private shoeAccent: THREE.MeshStandardMaterial;
  private geos: THREE.BufferGeometry[] = [];

  private armBlend = 0;
  private vaultBlend = 0;

  constructor(camera: THREE.PerspectiveCamera) {
    this.sleeve = new THREE.MeshStandardMaterial({ color: 0xf3f5f7, roughness: 0.85 });
    this.skin = new THREE.MeshStandardMaterial({ color: 0xd9ac8c, roughness: 0.75 });
    this.shoe = new THREE.MeshStandardMaterial({ color: 0xf1f3f5, roughness: 0.7 });
    this.shoeAccent = new THREE.MeshStandardMaterial({ color: 0xe8192c, roughness: 0.5 });

    this.leftArm = this.makeArm(-1);
    this.rightArm = this.makeArm(1);
    this.feet = this.makeFeet();

    this.group.add(this.leftArm, this.rightArm, this.feet);
    this.group.renderOrder = 10;
    camera.add(this.group);
  }

  private makeArm(side: number): THREE.Group {
    const g = new THREE.Group();

    const foreGeo = new THREE.CapsuleGeometry(0.042, 0.2, 4, 8);
    const handGeo = new THREE.BoxGeometry(0.07, 0.058, 0.12);
    this.geos.push(foreGeo, handGeo);

    const fore = new THREE.Mesh(foreGeo, this.sleeve);
    fore.rotation.x = Math.PI / 2;
    fore.position.set(0, 0, 0.0);
    g.add(fore);

    const hand = new THREE.Mesh(handGeo, this.skin);
    hand.position.set(0, 0.005, -0.15);
    g.add(hand);

    // Kept well out toward the lower corners of the frame: the hands are
    // peripheral feedback, never something to look past.
    g.position.set(side * 0.3, -0.265, -0.26);
    g.rotation.set(0.25, side * -0.32, side * 0.16);
    g.visible = false;
    for (const c of g.children) {
      (c as THREE.Mesh).castShadow = false;
      (c as THREE.Mesh).receiveShadow = false;
    }
    return g;
  }

  private makeFeet(): THREE.Group {
    const g = new THREE.Group();
    const shoeGeo = new THREE.BoxGeometry(0.17, 0.1, 0.34);
    const stripeGeo = new THREE.BoxGeometry(0.175, 0.035, 0.12);
    const legGeo = new THREE.CapsuleGeometry(0.07, 0.34, 4, 8);
    this.geos.push(shoeGeo, stripeGeo, legGeo);

    for (const side of [-1, 1]) {
      const leg = new THREE.Group();
      const calf = new THREE.Mesh(legGeo, this.sleeve);
      calf.rotation.x = Math.PI / 2.05;
      calf.position.set(0, 0.2, 0.06);
      leg.add(calf);

      const s = new THREE.Mesh(shoeGeo, this.shoe);
      s.position.set(0, 0, -0.06);
      leg.add(s);

      const stripe = new THREE.Mesh(stripeGeo, this.shoeAccent);
      stripe.position.set(0, 0.02, -0.14);
      leg.add(stripe);

      leg.position.set(side * 0.115, 0, 0);
      leg.userData.side = side;
      g.add(leg);
    }
    g.position.set(0, -1.44, -0.08);
    for (const leg of g.children) {
      for (const c of leg.children) {
        (c as THREE.Mesh).castShadow = false;
        (c as THREE.Mesh).receiveShadow = false;
      }
    }
    return g;
  }

  update(s: BodySignals, dt: number): void {
    const lambda = (l: number) => 1 - Math.exp(-l * dt);

    // Arms show when sprinting hard, wall-running or vaulting.
    const wantArms =
      s.vaultProgress > 0 ? 1 : s.wallSide !== 0 ? 1 : s.speedRatio > 0.62 ? 1 : 0;
    this.armBlend += (wantArms - this.armBlend) * lambda(11);
    this.vaultBlend += (s.vaultProgress - this.vaultBlend) * lambda(26);

    const visible = this.armBlend > 0.02 && s.motionScale > 0.01;
    this.leftArm.visible = visible;
    this.rightArm.visible = visible;

    if (visible) {
      const swing = Math.sin(s.bobPhase) * 0.34 * s.speedRatio;
      const vaultLift = Math.sin(this.vaultBlend * Math.PI);
      const m = s.motionScale;

      for (const [arm, side] of [
        [this.leftArm, -1],
        [this.rightArm, 1],
      ] as Array<[THREE.Group, number]>) {
        const phase = side > 0 ? swing : -swing;
        const base = -0.265 - (1 - this.armBlend) * 0.3;

        let px = side * 0.3;
        let py = base + phase * 0.085 * m;
        let pz = -0.26 + phase * 0.12 * m;
        let rx = 0.25 + phase * 0.45 * m;
        let rz = side * 0.16;

        // Vault: both hands come up and forward, as if pushing off.
        px += side * vaultLift * -0.04;
        py += vaultLift * 0.2;
        pz += vaultLift * -0.1;
        rx += vaultLift * -0.75;

        // Wall run: the inside arm reaches toward the wall.
        if (s.wallSide !== 0 && side === s.wallSide) {
          px += s.wallSide * 0.1;
          py += 0.14;
          rz += s.wallSide * 0.55;
        }

        arm.position.set(px, py, pz);
        arm.rotation.set(rx, side * -0.32, rz);
      }
    }

    // Feet are only drawn when actually looking down at them.
    const lookingDown = s.pitch < -0.52;
    this.feet.visible = lookingDown && s.motionScale > 0.01;
    if (this.feet.visible) {
      const stride = Math.sin(s.bobPhase) * (s.grounded ? 0.3 : 0.05) * s.speedRatio;
      const children = this.feet.children;
      for (let i = 0; i < children.length; i++) {
        const leg = children[i] as THREE.Group;
        const side = leg.userData.side as number;
        const p = side > 0 ? stride : -stride;
        leg.position.z = p * 0.55 * s.motionScale;
        leg.position.y = Math.max(0, p * side * 0.0) + Math.abs(p) * 0.08;
        leg.rotation.x = -p * 0.5 * s.motionScale;
      }
      this.feet.position.y = s.sliding ? -0.62 : -1.44;
      this.feet.position.z = s.sliding ? -0.5 : -0.08;
    }
  }

  dispose(): void {
    for (const g of this.geos) g.dispose();
    this.sleeve.dispose();
    this.skin.dispose();
    this.shoe.dispose();
    this.shoeAccent.dispose();
    this.group.removeFromParent();
  }
}
