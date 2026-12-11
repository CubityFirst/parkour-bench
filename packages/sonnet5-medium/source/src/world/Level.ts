import * as THREE from 'three';
import { CollisionWorld, ColliderTag } from './CollisionWorld';
import { Checkpoints } from './Checkpoints';

const WHITE = new THREE.MeshStandardMaterial({ color: 0xf2f4f6, roughness: 0.85, metalness: 0.02 });
const CONCRETE = new THREE.MeshStandardMaterial({ color: 0xc7ccd1, roughness: 0.95 });
const RED = new THREE.MeshStandardMaterial({ color: 0xe2231a, roughness: 0.5, metalness: 0.1 });
const RED_EMISSIVE = new THREE.MeshStandardMaterial({
  color: 0xe2231a,
  roughness: 0.4,
  emissive: 0x7a0f0a,
  emissiveIntensity: 0.4,
});
const GLASS = new THREE.MeshStandardMaterial({
  color: 0x9cc3e8,
  roughness: 0.1,
  metalness: 0.6,
  transparent: true,
  opacity: 0.6,
});
const DARK_GRATE = new THREE.MeshStandardMaterial({ color: 0x2b2f33, roughness: 0.8 });

const BOX_GEO = new THREE.BoxGeometry(1, 1, 1);

export interface LevelResult {
  spawn: { position: THREE.Vector3; yaw: number };
  group: THREE.Group;
}

export class Level {
  group = new THREE.Group();
  spawnPosition = new THREE.Vector3(0, 1, 8);
  spawnYaw = 0;

  constructor(private world: CollisionWorld, private checkpoints: Checkpoints) {
    this.build();
  }

  private block(
    center: THREE.Vector3,
    size: THREE.Vector3,
    material: THREE.Material,
    tags: ColliderTag[] = ['ground']
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(BOX_GEO, material);
    mesh.position.copy(center);
    mesh.scale.copy(size);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    this.world.add(center, size, tags);
    return mesh;
  }

  private decor(center: THREE.Vector3, size: THREE.Vector3, material: THREE.Material): THREE.Mesh {
    const mesh = new THREE.Mesh(BOX_GEO, material);
    mesh.position.copy(center);
    mesh.scale.copy(size);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  private addCheckpoint(position: THREE.Vector3, yaw: number) {
    const marker = new THREE.Mesh(
      new THREE.TorusGeometry(1, 0.08, 8, 24),
      new THREE.MeshStandardMaterial({ color: 0xe2231a, emissive: 0x7a0f0a, emissiveIntensity: 0.6 })
    );
    marker.rotation.x = Math.PI / 2;
    marker.position.copy(position).setY(position.y + 1.2);
    this.group.add(marker);
    this.checkpoints.register(position, yaw, marker);
  }

  private build() {
    this.buildSection1();
    this.buildSection2();
    this.buildSection3();
    this.buildSection4();
    this.buildSection5();
    this.buildSection6();

    // Start checkpoint is the spawn point itself, already "reached".
    this.checkpoints.markers[0].reached = true;
    this.checkpoints.activeIndex = 1;
  }

  // ---------------------------------------------------------------------
  // Section 1: Movement tutorial — big rooftop, small vault box, short gap.
  // ---------------------------------------------------------------------
  private buildSection1() {
    this.block(new THREE.Vector3(0, -0.5, -6), new THREE.Vector3(16, 1, 28), WHITE);
    this.addCheckpoint(new THREE.Vector3(0, 0, 8), 0);

    // Low railing along the sides for visual framing (also a soft guardrail).
    this.decor(new THREE.Vector3(-7.9, 0.5, -6), new THREE.Vector3(0.2, 1, 28), CONCRETE);
    this.decor(new THREE.Vector3(7.9, 0.5, -6), new THREE.Vector3(0.2, 1, 28), CONCRETE);

    // Small vault obstacle — a red AC unit.
    this.block(new THREE.Vector3(0, 0.4, -4), new THREE.Vector3(1.6, 0.8, 1.2), RED, ['ground', 'vault']);
    this.decor(new THREE.Vector3(0, 0.82, -4), new THREE.Vector3(1.7, 0.08, 1.3), RED_EMISSIVE);

    // Short gap at the end of the tutorial rooftop.
    // Platform ends at z = -20, next starts at z = -24 (short 4m gap).
    this.redStripe(new THREE.Vector3(0, 0.01, -19.4), new THREE.Vector3(6, 0.02, 0.6));
  }

  // ---------------------------------------------------------------------
  // Section 2: Rooftop jumps across several stepped buildings.
  // ---------------------------------------------------------------------
  private buildSection2() {
    const platforms: Array<[number, number, number, number, number]> = [
      // x, z, width, depth, topY
      [0, -28, 10, 8, 0],
      [6, -37, 7, 7, 0.4],
      [-4, -45.5, 7, 7, -0.3],
      [3, -54, 8, 8, 0.2],
    ];
    for (const [x, z, w, d, y] of platforms) {
      this.block(new THREE.Vector3(x, y - 0.5, z), new THREE.Vector3(w, 1, d), WHITE);
      this.redStripe(new THREE.Vector3(x, y + 0.01, z + d / 2 - 0.3), new THREE.Vector3(w * 0.6, 0.02, 0.6));
    }
    this.addCheckpoint(new THREE.Vector3(3, 0.2, -54), 0);
  }

  // ---------------------------------------------------------------------
  // Section 3: Sliding challenge — low ventilation ducts over a long roof.
  // ---------------------------------------------------------------------
  private buildSection3() {
    this.block(new THREE.Vector3(3, -0.3, -68), new THREE.Vector3(9, 1, 22), WHITE);

    const ductZs = [-60, -64.5, -69, -73.5];
    for (const z of ductZs) {
      // Duct body suspended between 0.95 and 2.25 above the roof so the player
      // must slide (0.9 tall) to pass under it instead of walking (1.8 tall).
      this.decor(new THREE.Vector3(1, 0.2 + 1.6 / 2, z), new THREE.Vector3(0.3, 1.6, 0.3), CONCRETE);
      this.decor(new THREE.Vector3(5, 0.2 + 1.6 / 2, z), new THREE.Vector3(0.3, 1.6, 0.3), CONCRETE);
      this.block(new THREE.Vector3(3, 0.2 + 0.95 + 0.65, z), new THREE.Vector3(7.6, 1.3, 0.9), RED);
    }
    this.decor(new THREE.Vector3(-1.4, 0.2, -68), new THREE.Vector3(0.3, 0.4, 20), DARK_GRATE);
  }

  // ---------------------------------------------------------------------
  // Section 4: Wall run across a gap too wide for a normal jump.
  // ---------------------------------------------------------------------
  private buildSection4() {
    const startZ = -79;
    this.block(new THREE.Vector3(3, -0.3, startZ), new THREE.Vector3(9, 1, 6), WHITE);

    // Gap from z=-82 to z=-93 (wide — requires wall run, not a straight jump).
    const wallZCenter = -87.5;
    this.block(new THREE.Vector3(7.2, 2, wallZCenter), new THREE.Vector3(1, 6, 13), CONCRETE, ['wall', 'wallrun']);
    this.decor(new THREE.Vector3(7.75, 2, wallZCenter), new THREE.Vector3(0.1, 6.1, 13), RED_EMISSIVE);

    this.block(new THREE.Vector3(3, -0.3, -96), new THREE.Vector3(9, 1, 6), WHITE);
    this.addCheckpoint(new THREE.Vector3(3, 0.2, -96), Math.PI);
  }

  // ---------------------------------------------------------------------
  // Section 5: Combination — sprint, jump, vault, wall run, slide.
  // ---------------------------------------------------------------------
  private buildSection5() {
    this.block(new THREE.Vector3(3, -0.3, -103), new THREE.Vector3(8, 1, 8), WHITE);

    // Vault obstacle mid-run.
    this.block(new THREE.Vector3(3, 0.4, -105), new THREE.Vector3(1.6, 0.8, 1.2), RED, ['ground', 'vault']);
    this.decor(new THREE.Vector3(3, 0.82, -105), new THREE.Vector3(1.7, 0.08, 1.3), RED_EMISSIVE);

    // Jump gap to a narrow platform.
    this.block(new THREE.Vector3(3, -0.1, -113), new THREE.Vector3(4, 1, 5), WHITE);

    // Short wall-run stretch to cross a second gap.
    const wallZCenter = -120;
    this.block(new THREE.Vector3(5.6, 2.1, wallZCenter), new THREE.Vector3(1, 6, 9), CONCRETE, ['wall', 'wallrun']);
    this.decor(new THREE.Vector3(5.1, 2.1, wallZCenter), new THREE.Vector3(0.1, 6.1, 9), RED_EMISSIVE);

    this.block(new THREE.Vector3(3, 0.4, -126), new THREE.Vector3(7, 1, 6), WHITE);

    // Slide under a final duct into the last section.
    this.decor(new THREE.Vector3(1, 0.9 + 1.4 / 2, -129), new THREE.Vector3(0.3, 1.4, 0.3), CONCRETE);
    this.decor(new THREE.Vector3(5, 0.9 + 1.4 / 2, -129), new THREE.Vector3(0.3, 1.4, 0.3), CONCRETE);
    this.block(new THREE.Vector3(3, 0.9 + 0.95 + 0.6, -129), new THREE.Vector3(6.6, 1.2, 0.9), RED);

    this.addCheckpoint(new THREE.Vector3(3, 0.4, -126), 0);
  }

  // ---------------------------------------------------------------------
  // Section 6: Final sprint — several jumps and the finish marker.
  // ---------------------------------------------------------------------
  private buildSection6() {
    const platforms: Array<[number, number, number, number, number]> = [
      [3, -134, 6, 6, 0.4],
      [0, -142, 6, 6, 0.1],
      [4, -150, 7, 7, 0.4],
    ];
    for (const [x, z, w, d, y] of platforms) {
      this.block(new THREE.Vector3(x, y - 0.5, z), new THREE.Vector3(w, 1, d), WHITE);
      this.redStripe(new THREE.Vector3(x, y + 0.01, z + d / 2 - 0.3), new THREE.Vector3(w * 0.6, 0.02, 0.6));
    }

    // Final rooftop with the finish line.
    const finishZ = -160;
    this.block(new THREE.Vector3(4, -0.1, finishZ), new THREE.Vector3(14, 1, 10), WHITE);

    const archMat = RED;
    const archLeft = this.decor(new THREE.Vector3(-1, 2, finishZ - 2), new THREE.Vector3(0.6, 4, 0.6), archMat);
    const archRight = this.decor(new THREE.Vector3(9, 2, finishZ - 2), new THREE.Vector3(0.6, 4, 0.6), archMat);
    const archTop = this.decor(new THREE.Vector3(4, 4, finishZ - 2), new THREE.Vector3(11, 0.6, 0.6), archMat);
    [archLeft, archRight, archTop].forEach((m) => (m.castShadow = false));

    const finishPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(10, 3.4),
      new THREE.MeshStandardMaterial({ color: 0xe2231a, emissive: 0x7a0f0a, emissiveIntensity: 0.5, side: THREE.DoubleSide })
    );
    finishPlane.position.set(4, 2, finishZ - 1.9);
    this.group.add(finishPlane);

    this.world.add(new THREE.Vector3(4, 1, finishZ - 2), new THREE.Vector3(10, 2.4, 0.5), ['finish']);

    this.spawnPosition.set(0, 1, 8);
    this.spawnYaw = 0;
  }

  private redStripe(center: THREE.Vector3, size: THREE.Vector3) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size.x, size.z), RED_EMISSIVE);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.copy(center);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }
}
