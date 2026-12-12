import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';

const WHITE = new THREE.MeshStandardMaterial({ color: 0xf0f0f0, roughness: 0.8, metalness: 0.0 });
const GRAY = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.9, metalness: 0.0 });
const RED = new THREE.MeshStandardMaterial({ color: 0xe02020, roughness: 0.5, metalness: 0.1 });
const RED_EMISSIVE = new THREE.MeshStandardMaterial({ color: 0xe02020, roughness: 0.4, metalness: 0.1, emissive: 0x440000 });
const CONCRETE = new THREE.MeshStandardMaterial({ color: 0xd0ccc8, roughness: 0.95, metalness: 0.0 });
const GLASS = new THREE.MeshStandardMaterial({ color: 0x8ab4d4, roughness: 0.1, metalness: 0.3, transparent: true, opacity: 0.7 });
const DARK = new THREE.MeshStandardMaterial({ color: 0x444444, roughness: 0.8 });

export interface SpawnInfo {
  position: THREE.Vector3;
  rotation: number;
}

export class Level {
  scene: THREE.Scene;
  collision: CollisionWorld;
  checkpoints: CheckpointSystem;
  spawn: SpawnInfo = { position: new THREE.Vector3(0, 2, 0), rotation: 0 };
  finishPosition = new THREE.Vector3(0, 0, 0);

  constructor(scene: THREE.Scene, collision: CollisionWorld) {
    this.scene = scene;
    this.collision = collision;
    this.checkpoints = new CheckpointSystem(scene);
  }

  build() {
    this.buildSky();
    this.buildFog();
    this.buildLights();
    this.buildSection1();
    this.buildSection2();
    this.buildSection3();
    this.buildSection4();
    this.buildSection5();
    this.buildSection6();
    this.buildBackgroundCity();
  }

  private buildSky() {
    this.scene.background = new THREE.Color(0x87ceeb);
  }

  private buildFog() {
    this.scene.fog = new THREE.FogExp2(0xbcd9ed, 0.005);
  }

  private buildLights() {
    const sun = new THREE.DirectionalLight(0xfff8e7, 2.5);
    sun.position.set(80, 150, 50);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 400;
    sun.shadow.camera.left = -120;
    sun.shadow.camera.right = 120;
    sun.shadow.camera.top = 120;
    sun.shadow.camera.bottom = -120;
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    const ambient = new THREE.HemisphereLight(0x87ceeb, 0xd0c8b8, 0.8);
    this.scene.add(ambient);
  }

  private box(
    x: number, y: number, z: number,
    w: number, h: number, d: number,
    mat: THREE.Material,
    opts: { wallRunnable?: boolean; vaultable?: boolean } = {}
  ): THREE.Mesh {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    const hW = w / 2 + 0.01, hD = d / 2 + 0.01;
    this.collision.add({
      aabb: {
        min: new THREE.Vector3(x - hW, y, z - hD),
        max: new THREE.Vector3(x + hW, y + h, z + hD)
      },
      isWallRunnable: opts.wallRunnable,
      isVaultable: opts.vaultable
    });
    return mesh;
  }

  // ---- SECTION 1: Tutorial rooftop ----
  private buildSection1() {
    // Main starting platform
    this.box(0, 0, 0, 20, 1, 30, WHITE);
    this.spawn = { position: new THREE.Vector3(0, 2, 10), rotation: 0 };

    // Small obstacle to slide/vault
    this.box(0, 1, 2, 4, 0.7, 1, RED, { vaultable: true });

    // AC units
    this.box(-5, 1, -4, 2, 1.2, 2, GRAY);
    this.box(4, 1, -6, 2, 1, 2, GRAY);

    // Red vent duct guiding player
    this.box(0, 1, -8, 3, 0.4, 8, RED_EMISSIVE);

    // Checkpoint 0 near end of section 1
    this.checkpoints.add(0, 1.5, -12);

    // Gap then platform (small jump)
    this.box(0, 0, -20, 10, 1, 8, CONCRETE);
    // Red arrow guide
    this.box(0, 1.01, -20, 1, 0.05, 4, RED_EMISSIVE);
  }

  // ---- SECTION 2: Rooftop jumps ----
  private buildSection2() {
    // Platform sequence with gaps
    // Roof A
    this.box(0, 2, -32, 12, 1, 10, WHITE);
    this.box(2, 3, -34, 1, 0.1, 4, RED_EMISSIVE); // guide

    // Gap
    // Roof B (slightly higher)
    this.box(0, 4, -47, 10, 1, 8, WHITE);
    this.box(2, 5, -50, 1, 0.1, 3, RED_EMISSIVE);
    this.box(-3, 5, -44, 1.5, 1.2, 1.5, GRAY);  // AC unit obstacle

    // Roof C
    this.box(4, 3, -60, 12, 1, 10, CONCRETE);
    this.box(5, 4, -62, 0.6, 1.5, 0.6, RED);  // Red post

    // Checkpoint 1
    this.checkpoints.add(4, 4.5, -65);

    // Narrow bridge
    this.box(4, 3, -72, 2, 0.5, 8, WHITE);
  }

  // ---- SECTION 3: Sliding challenge ----
  private buildSection3() {
    this.box(4, 3, -84, 18, 1, 20, CONCRETE);

    // Low vent obstacles (player must slide under)
    for (let i = 0; i < 3; i++) {
      const z = -88 - i * 5;
      // Low horizontal duct - player slides under
      this.box(4, 4.0, z, 14, 0.5, 1.5, DARK); // ceiling obstacle
      // Support pillars on sides
      this.box(-2.5, 3.0, z, 0.8, 1.5, 0.8, GRAY);
      this.box(10.5, 3.0, z, 0.8, 1.5, 0.8, GRAY);
    }

    // Red direction duct on floor
    this.box(4, 4.01, -86, 2, 0.05, 16, RED_EMISSIVE);

    // Checkpoint 2
    this.checkpoints.add(4, 4.5, -98);
  }

  // ---- SECTION 4: Wall run ----
  private buildSection4() {
    // Platform before wall-run gap
    this.box(4, 3, -106, 10, 1, 8, WHITE);

    // Gap that's too wide to jump (8 units wide)
    // Wall-run surface on right side
    this.box(12, 5, -118, 1, 8, 20, WHITE, { wallRunnable: true });
    // Red stripe on wall-run surface
    this.box(12.6, 7, -118, 0.1, 1, 16, RED_EMISSIVE);

    // Landing platform after wall run
    this.box(4, 5, -126, 12, 1, 8, WHITE);

    // Checkpoint 3
    this.checkpoints.add(4, 6.5, -130);
  }

  // ---- SECTION 5: Combination ----
  private buildSection5() {
    // Series of platforms at varying heights requiring different moves
    // Sprint platform
    this.box(4, 5, -140, 10, 1, 10, WHITE);
    this.box(4, 6, -145, 1, 0.5, 2, RED_EMISSIVE); // vault marker

    // Vaultable crate
    this.box(4, 6, -145, 2.5, 0.8, 1.5, RED, { vaultable: true });

    // Jump gap
    this.box(0, 7, -155, 8, 1, 6, CONCRETE);

    // Wall run gap again (left side)
    this.box(-8, 7, -166, 1, 8, 16, WHITE, { wallRunnable: true });
    this.box(-7.6, 9, -166, 0.1, 1, 12, RED_EMISSIVE);

    // Landing platform
    this.box(0, 7, -176, 10, 1, 8, WHITE);

    // Slide section
    this.box(0, 7, -186, 12, 1, 8, CONCRETE);
    this.box(0, 8.0, -188, 10, 0.5, 2, DARK); // low duct
    this.box(0, 8.0, -192, 10, 0.5, 2, DARK);

    // Checkpoint 4
    this.checkpoints.add(0, 8.5, -196);
  }

  // ---- SECTION 6: Final sprint ----
  private buildSection6() {
    this.box(0, 7, -206, 14, 1, 10, WHITE);

    // Jump series
    this.box(-2, 8, -220, 10, 1, 8, WHITE);
    this.box(-2, 9, -232, 10, 1, 8, CONCRETE);
    this.box(-2, 10, -244, 10, 1, 8, WHITE);

    // Red guides
    this.box(-2, 11, -246, 2, 0.1, 4, RED_EMISSIVE);

    // Final platform with FINISH marker
    this.box(-2, 10, -258, 16, 1, 16, WHITE);

    // Finish arch / gate
    this.buildFinishGate(-2, 11, -264);

    this.finishPosition.set(-2, 11, -264);
  }

  private buildFinishGate(x: number, y: number, z: number) {
    // Two pillars + crossbar
    this.box(x - 3, y, z, 0.6, 4, 0.6, RED_EMISSIVE);
    this.box(x + 3, y, z, 0.6, 4, 0.6, RED_EMISSIVE);
    this.box(x, y + 3.7, z, 6.6, 0.6, 0.6, RED_EMISSIVE);

    // Glowing floor panel
    const panelGeo = new THREE.PlaneGeometry(5, 2);
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0xe02020,
      emissive: 0xcc1010,
      emissiveIntensity: 1.0,
      transparent: true,
      opacity: 0.6
    });
    const panel = new THREE.Mesh(panelGeo, panelMat);
    panel.rotation.x = -Math.PI / 2;
    panel.position.set(x, y + 0.06, z);
    this.scene.add(panel);
  }

  private buildBackgroundCity() {
    // Ring of background skyscrapers
    const positions = [
      [60, 0, 0], [-60, 0, 0], [0, 0, 60], [0, 0, -260],
      [80, 0, -130], [-80, 0, -130], [60, 0, -260], [-60, 0, -260],
      [100, 0, -60], [-100, 0, -60], [100, 0, -200], [-100, 0, -200],
      [40, 0, 50], [-40, 0, 50], [120, 0, -130], [-120, 0, -130]
    ];

    const heights = [60, 80, 50, 70, 90, 55, 65, 75, 45, 85];
    const widths = [12, 15, 10, 18, 14, 11, 16, 13, 9, 17];

    positions.forEach(([px, py, pz], i) => {
      const h = heights[i % heights.length];
      const w = widths[i % widths.length];
      const d = widths[(i + 3) % widths.length];

      // Main building body
      const geo = new THREE.BoxGeometry(w, h, d);
      const mat = i % 3 === 0 ? GLASS : (i % 3 === 1 ? WHITE : CONCRETE);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(px!, (py! + h / 2) - 10, pz!);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      this.scene.add(mesh);

      // Occasional red accent
      if (i % 4 === 0) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 1.5, d + 0.2), RED);
        stripe.position.set(px!, py! + h * 0.6 - 10, pz!);
        this.scene.add(stripe);
      }
    });

    // Ground plane (far below, just visual)
    const groundGeo = new THREE.PlaneGeometry(600, 600);
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x444450, roughness: 1 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -40;
    ground.receiveShadow = true;
    this.scene.add(ground);
  }

  update(t: number) {
    this.checkpoints.update(t);
  }
}
