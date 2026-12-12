import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointManager } from './Checkpoints';

/**
 * Builds the complete six-section rooftop course: geometry + colliders +
 * checkpoints + finish trigger. Forward travel is along -Z. The route gently
 * descends and widens after hard jumps so it stays readable and fair.
 */
export class Level {
  spawn = new THREE.Vector3(0, 0.2, -4);
  spawnYaw = 0;
  checkpoints = new CheckpointManager();
  finishTrigger = new THREE.Box3();
  killY = -40;

  // shared materials
  private roofMat = new THREE.MeshStandardMaterial({ color: 0xf2f5f8, roughness: 0.96 });
  private sideMat = new THREE.MeshStandardMaterial({ color: 0xd3dae1, roughness: 0.95 });
  private concreteMat = new THREE.MeshStandardMaterial({ color: 0xc4ccd4, roughness: 0.9 });
  private redMat = new THREE.MeshStandardMaterial({
    color: 0xff2d2d,
    roughness: 0.5,
    emissive: 0x4a0202,
    emissiveIntensity: 0.4,
  });
  private darkMat = new THREE.MeshStandardMaterial({ color: 0x2b2f36, roughness: 0.7 });
  private glassMat = new THREE.MeshStandardMaterial({
    color: 0x8fb8dd,
    roughness: 0.15,
    metalness: 0.2,
    transparent: true,
    opacity: 0.55,
  });

  private boxGeo = new THREE.BoxGeometry(1, 1, 1);

  constructor(private scene: THREE.Scene, private world: CollisionWorld) {}

  build() {
    this.section1();
    this.section2();
    this.section3();
    this.section4();
    this.section5();
    this.section6();
    this.registerStart();
  }

  // ---------- building helpers ----------

  /** A rooftop whose top surface is at `topY`. Adds collider + mesh (+ optional rails). */
  private roof(
    cx: number,
    cz: number,
    w: number,
    d: number,
    topY: number,
    rails = false
  ) {
    const thick = 3;
    this.world.addBox(cx, topY - thick / 2, cz, w, thick, d);
    const mesh = new THREE.Mesh(this.boxGeo, this.roofMat);
    mesh.scale.set(w, thick, d);
    mesh.position.set(cx, topY - thick / 2, cz);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    this.scene.add(mesh);
    // darker fascia band just under the lip for definition
    const band = new THREE.Mesh(this.boxGeo, this.sideMat);
    band.scale.set(w + 0.1, 0.5, d + 0.1);
    band.position.set(cx, topY - 0.35, cz);
    this.scene.add(band);
    if (rails) {
      this.railing(cx - w / 2 + 0.1, cz, 0.12, d, topY);
      this.railing(cx + w / 2 - 0.1, cz, 0.12, d, topY);
    }
  }

  private railing(cx: number, cz: number, w: number, d: number, topY: number) {
    const h = 1.0;
    const post = new THREE.Mesh(this.boxGeo, this.redMat);
    post.scale.set(w, h, d);
    post.position.set(cx, topY + h / 2, cz);
    post.castShadow = true;
    this.scene.add(post);
    // railings are visual guides, not collision (avoid snagging the runner)
  }

  /** Solid prop box (collider + mesh). */
  private prop(
    cx: number,
    topY: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    opts: { vault?: boolean; wallRun?: boolean } = {}
  ) {
    const cy = topY + h / 2;
    this.world.addBox(cx, cy, cz, w, h, d, opts);
    const mesh = new THREE.Mesh(this.boxGeo, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
  }

  /** A low overhead beam to slide under: solid, floating above the roof. */
  private overheadDuct(cx: number, baseY: number, cz: number, w: number) {
    const bottom = baseY + 1.18;
    const h = 0.7;
    this.world.addBox(cx, bottom + h / 2, cz, w, h, 1.1);
    const mesh = new THREE.Mesh(this.boxGeo, this.redMat);
    mesh.scale.set(w, h, 1.1);
    mesh.position.set(cx, bottom + h / 2, cz);
    mesh.castShadow = true;
    this.scene.add(mesh);
    // support legs (visual)
    for (const sx of [-w / 2 + 0.3, w / 2 - 0.3]) {
      const leg = new THREE.Mesh(this.boxGeo, this.redMat);
      leg.scale.set(0.12, bottom - baseY, 0.12);
      leg.position.set(cx + sx, baseY + (bottom - baseY) / 2, cz);
      this.scene.add(leg);
    }
  }

  private acUnit(cx: number, topY: number, cz: number) {
    this.prop(cx, topY, cz, 1.6, 0.8, 1.2, this.concreteMat);
    const vent = new THREE.Mesh(this.boxGeo, this.darkMat);
    vent.scale.set(1.0, 0.1, 0.9);
    vent.position.set(cx, topY + 0.85, cz);
    this.scene.add(vent);
  }

  /** Non-collidable grating decal on the roof (matches the reference look). */
  private grate(cx: number, topY: number, cz: number, w: number, d: number) {
    const m = new THREE.Mesh(this.boxGeo, this.darkMat);
    m.scale.set(w, 0.06, d);
    m.position.set(cx, topY + 0.03, cz);
    m.receiveShadow = true;
    this.scene.add(m);
  }

  private glassTower(cx: number, cz: number, w: number, d: number, h: number) {
    const m = new THREE.Mesh(this.boxGeo, this.glassMat);
    m.scale.set(w, h, d);
    m.position.set(cx, h / 2 - 20, cz);
    this.scene.add(m);
  }

  private redMarker(cx: number, topY: number, cz: number) {
    // a slim red post flag marking a jump — pure guidance
    const post = new THREE.Mesh(this.boxGeo, this.redMat);
    post.scale.set(0.1, 1.6, 0.1);
    post.position.set(cx, topY + 0.8, cz);
    this.scene.add(post);
    const flag = new THREE.Mesh(this.boxGeo, this.redMat);
    flag.scale.set(0.05, 0.5, 0.7);
    flag.position.set(cx, topY + 1.4, cz + 0.35);
    this.scene.add(flag);
  }

  private addCheckpoint(
    index: number,
    name: string,
    spawn: THREE.Vector3,
    cx: number,
    cz: number,
    w: number,
    d: number
  ) {
    const trigger = new THREE.Box3(
      new THREE.Vector3(cx - w / 2, spawn.y - 2, cz - d / 2),
      new THREE.Vector3(cx + w / 2, spawn.y + 5, cz + d / 2)
    );
    this.checkpoints.add({ index, name, spawn, yaw: 0, trigger });
  }

  private registerStart() {
    // checkpoint 0 is the start; always "current" initially
    this.checkpoints.checkpoints.unshift({
      index: 0,
      name: 'Movement Tutorial',
      spawn: this.spawn.clone(),
      yaw: this.spawnYaw,
      trigger: new THREE.Box3(
        new THREE.Vector3(-999, -999, -999),
        new THREE.Vector3(999, 999, 999)
      ),
    });
    // re-index
    this.checkpoints.checkpoints.forEach((c, i) => (c.index = i));
  }

  // ---------- SECTIONS ----------

  private section1() {
    // Large tutorial rooftop, z from +2 to -38.
    this.roof(0, -18, 22, 44, 0, true);
    this.grate(-4, 0, -10, 3, 3);
    this.acUnit(7, 0, -24);
    this.acUnit(-7, 0, -30);
    // a small vaultable crate + a short practice gap pad
    this.prop(0, 0, -16, 2.6, 0.95, 1.0, this.redMat, { vault: true });
    this.redMarker(5, 0, -34);
    // decorative glass office beside the start
    this.glassTower(-30, -16, 20, 28, 70);
    this.glassTower(26, -8, 22, 24, 90);
  }

  private section2() {
    // Spaced rooftops with running jumps. (gap ~4-5m each)
    this.roof(0, -50, 16, 16, 0.3, true); // z -42..-58
    this.redMarker(0, 0.3, -44);
    this.acUnit(5, 0.3, -52);

    this.roof(0, -70, 14, 14, 0.9, true); // z -63..-77
    this.redMarker(0, 0.9, -65);

    this.roof(0, -90, 16, 18, 0.2); // z -81..-99 (continuous into sec3)
    this.redMarker(0, 0.2, -83);

    this.addCheckpoint(1, 'Rooftop Jumps', new THREE.Vector3(0, 0.6, -48), 0, -50, 16, 16);
  }

  private section3() {
    // Long sliding corridor with overhead red ducts.
    this.roof(0, -120, 16, 44, 0.2, true); // z -98..-142
    this.grate(0, 0.2, -104, 6, 6);
    this.overheadDuct(0, 0.2, -110, 16);
    this.overheadDuct(0, 0.2, -122, 16);
    this.overheadDuct(0, 0.2, -134, 16);
    this.acUnit(6.5, 0.2, -116);
    this.acUnit(-6.5, 0.2, -128);
    this.redMarker(5, 0.2, -100);

    this.addCheckpoint(2, 'Sliding Challenge', new THREE.Vector3(0, 0.6, -102), 0, -104, 16, 10);
  }

  private section4() {
    // Wall-run gap. Approach pad funnels the runner to the +X wall.
    this.roof(4, -148, 10, 14, 0.2, false); // z -141..-155, offset +X
    this.redMarker(6, 0.2, -144);

    // The long runnable wall on the right (red), spanning the gap.
    this.prop(7.2, 0, -162, 0.6, 6, 18, this.redMat, { wallRun: true }); // z -171..-153
    // white backing panel for contrast
    const panel = new THREE.Mesh(this.boxGeo, this.roofMat);
    panel.scale.set(0.3, 6, 18);
    panel.position.set(7.55, 3, -162);
    this.scene.add(panel);

    // Landing rooftop after the wall run.
    this.roof(4, -176, 12, 12, 0.2, true); // z -170..-182

    this.addCheckpoint(3, 'Wall Run', new THREE.Vector3(4, 0.6, -145), 4, -148, 10, 14);
  }

  private section5() {
    // Combination: vault, jump, slide, short wall-run.
    this.roof(4, -196, 16, 20, 0.2, true); // z -186..-206
    this.prop(4, 0.2, -190, 2.4, 0.95, 1.0, this.redMat, { vault: true }); // vault crate
    this.overheadDuct(4, 0.2, -200, 16); // slide under
    this.acUnit(9, 0.2, -196);
    this.redMarker(4, 0.2, -188);

    // gap to a raised pad with an optional wall
    this.roof(0, -218, 12, 12, 0.6); // z -212..-224
    this.prop(-5.2, 0.6, -218, 0.6, 5, 12, this.redMat, { wallRun: true });
    this.redMarker(2, 0.6, -214);

    this.addCheckpoint(4, 'Parkour Combination', new THREE.Vector3(4, 0.6, -190), 4, -196, 16, 10);
  }

  private section6() {
    // Final sprint: quick descending hops to the finish gate.
    this.roof(0, -238, 12, 12, 0.2); // z -232..-244
    this.redMarker(0, 0.2, -234);
    this.roof(0, -254, 12, 12, -0.4); // z -248..-260
    this.redMarker(0, -0.4, -250);

    // Finish platform + red gate.
    this.roof(0, -274, 20, 18, -0.8, true); // z -265..-283

    // Red finish gate (two posts + top beam) at z ~ -268.
    const gateY = -0.8;
    for (const sx of [-5, 5]) {
      const post = new THREE.Mesh(this.boxGeo, this.redMat);
      post.scale.set(0.6, 5, 0.6);
      post.position.set(sx, gateY + 2.5, -268);
      post.castShadow = true;
      this.scene.add(post);
    }
    const beam = new THREE.Mesh(this.boxGeo, this.redMat);
    beam.scale.set(11, 0.8, 0.6);
    beam.position.set(0, gateY + 5, -268);
    this.scene.add(beam);
    // bright finish strip on the floor
    const strip = new THREE.Mesh(this.boxGeo, this.redMat);
    strip.scale.set(10, 0.08, 1.2);
    strip.position.set(0, gateY + 0.05, -268);
    this.scene.add(strip);

    this.addCheckpoint(5, 'Final Sprint', new THREE.Vector3(0, 0.6, -236), 0, -238, 12, 12);

    this.finishTrigger.set(
      new THREE.Vector3(-6, gateY - 1, -270),
      new THREE.Vector3(6, gateY + 4, -266)
    );
  }
}
