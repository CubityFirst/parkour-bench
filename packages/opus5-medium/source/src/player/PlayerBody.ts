import * as THREE from 'three';

export interface BodyPose {
  speed: number;
  grounded: boolean;
  sprinting: boolean;
  sliding: boolean;
  wallSide: number;
  /** 0..1 progress through a vault/mantle, 0 when not in one. */
  scripted: number;
  verticalVelocity: number;
}

/**
 * Low-poly first-person arms. They live on a layer-less group parented to the camera
 * and are driven entirely procedurally: a sprint swing, a reach during vaults and
 * a single extended arm towards the wall while wall running.
 */
export class PlayerBody {
  readonly group = new THREE.Group();
  private left: THREE.Group;
  private right: THREE.Group;
  private phase = 0;
  private vaultBlend = 0;
  private wallBlend = 0;
  private visibility = 0;
  private materials: THREE.Material[] = [];

  constructor() {
    this.group.name = 'player-arms';
    this.left = this.makeArm(-1);
    this.right = this.makeArm(1);
    this.group.add(this.left, this.right);
    this.group.renderOrder = 10;
  }

  private makeArm(side: number): THREE.Group {
    const g = new THREE.Group();

    const sleeve = new THREE.MeshStandardMaterial({ color: '#f3f5f6', roughness: 0.75 });
    const cuff = new THREE.MeshStandardMaterial({ color: '#e2231a', roughness: 0.5 });
    const hand = new THREE.MeshStandardMaterial({ color: '#d9c3ad', roughness: 0.85 });
    this.materials.push(sleeve, cuff, hand);

    // Everything sits well in front of the near plane so perspective does not blow the
    // arm up across the screen; the whole limb is only ~30 cm long on screen.
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.16, 3, 8), sleeve);
    upper.position.set(0, 0, -0.08);
    upper.rotation.x = Math.PI / 2;
    g.add(upper);

    const fore = new THREE.Mesh(new THREE.CapsuleGeometry(0.037, 0.15, 3, 8), sleeve);
    fore.position.set(0, -0.012, -0.21);
    fore.rotation.x = Math.PI / 2;
    g.add(fore);

    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 10), cuff);
    band.position.set(0, -0.016, -0.285);
    band.rotation.x = Math.PI / 2;
    g.add(band);

    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.058, 0.08), hand);
    fist.position.set(0, -0.02, -0.33);
    g.add(fist);

    for (const child of g.children) {
      (child as THREE.Mesh).castShadow = false;
      (child as THREE.Mesh).receiveShadow = false;
      (child as THREE.Mesh).frustumCulled = false;
    }

    g.position.set(side * 0.2, -0.3, -0.26);
    g.rotation.y = -side * 0.14;
    return g;
  }

  setVisible(v: boolean) { this.group.visible = v; }

  update(dt: number, pose: BodyPose, motion: number) {
    // Arms only show when they would plausibly be in frame.
    const wants = pose.scripted > 0 ? 1
      : pose.wallSide !== 0 ? 1
      : pose.sliding ? 0.25
      : !pose.grounded ? 0.55
      : pose.sprinting && pose.speed > 7 ? Math.min(1, (pose.speed - 6.5) / 3)
      : 0;
    this.visibility = THREE.MathUtils.damp(this.visibility, wants, 9, dt);
    this.vaultBlend = THREE.MathUtils.damp(this.vaultBlend, pose.scripted > 0 ? 1 : 0, 16, dt);
    this.wallBlend = THREE.MathUtils.damp(this.wallBlend, pose.wallSide !== 0 ? 1 : 0, 12, dt);

    if (pose.grounded && pose.speed > 1) this.phase += dt * (4.6 + pose.speed * 0.55);

    const hide = 0.55 * (1 - this.visibility);
    const swing = Math.sin(this.phase) * 0.3 * this.visibility * motion;
    const air = THREE.MathUtils.clamp(-pose.verticalVelocity / 18, -0.3, 0.45);

    for (const [arm, side] of [[this.left, -1], [this.right, 1]] as const) {
      const s = side === -1 ? swing : -swing;

      // base pose: tucked low, pointing forwards
      let px = side * 0.2;
      let py = -0.34 - hide + s * 0.08;
      let pz = -0.28 + Math.abs(s) * 0.04;
      let rx = -0.35 + s * 0.55 + air * 0.4;
      let ry = -side * 0.14;
      let rz = side * 0.1;

      // vault: both arms swing out and down to push off the obstacle
      if (this.vaultBlend > 0.01) {
        const t = this.vaultBlend;
        px = THREE.MathUtils.lerp(px, side * 0.26, t);
        py = THREE.MathUtils.lerp(py, -0.36, t);
        pz = THREE.MathUtils.lerp(pz, -0.46, t);
        rx = THREE.MathUtils.lerp(rx, 0.95, t);
        rz = THREE.MathUtils.lerp(rz, side * 0.3, t);
      }

      // wall run: the inside arm reaches for the wall
      if (this.wallBlend > 0.01 && side === pose.wallSide) {
        const t = this.wallBlend;
        px = THREE.MathUtils.lerp(px, side * 0.3, t);
        py = THREE.MathUtils.lerp(py, -0.3, t);
        pz = THREE.MathUtils.lerp(pz, -0.42, t);
        rx = THREE.MathUtils.lerp(rx, 0.15, t);
        ry = THREE.MathUtils.lerp(ry, side * 0.7, t);
      }

      arm.position.set(px, py, pz);
      arm.rotation.set(rx, ry, rz);
    }
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
    });
    for (const m of this.materials) m.dispose();
  }
}
