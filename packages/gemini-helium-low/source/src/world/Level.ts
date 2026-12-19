import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointManager } from './Checkpoints';
import { CityMaterials } from './CityGenerator';

export interface LevelBuildResult {
  finishPosition: THREE.Vector3;
  finishRadius: number;
  fallLimitY: number;
}

export class LevelBuilder {
  private readonly scene: THREE.Scene;
  private readonly world: CollisionWorld;
  private readonly checkpoints: CheckpointManager;
  private readonly mats: CityMaterials;
  private readonly group = new THREE.Group();

  constructor(
    scene: THREE.Scene,
    world: CollisionWorld,
    checkpoints: CheckpointManager,
    mats: CityMaterials
  ) {
    this.scene = scene;
    this.world = world;
    this.checkpoints = checkpoints;
    this.mats = mats;
  }

  public build(): LevelBuildResult {
    this.scene.add(this.group);

    // Helper functions
    const addBox = (
      x: number,
      y: number,
      z: number,
      sx: number,
      sy: number,
      sz: number,
      mat: THREE.Material,
      collidable = true,
      tag: 'normal' | 'wallrun' | 'vault' | 'slide-ceiling' = 'normal'
    ) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);
      if (collidable) {
        this.world.addBox(x, y, z, sx, sy, sz, tag);
      }
      return mesh;
    };

    const addBuilding = (
      cx: number,
      topY: number,
      cz: number,
      w: number,
      d: number,
      height = 52
    ) => {
      // Main building tower below rooftop
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, height, d),
        this.mats.officeBand
      );
      body.position.set(cx, topY - height * 0.5 - 0.5, cz);
      body.receiveShadow = true;
      this.group.add(body);

      // Crisp white rooftop slab
      addBox(cx, topY - 0.5, cz, w, 1.0, d, this.mats.rooftopDeck, true, 'normal');

      // Subtle dark parapet trim on sides
      addBox(cx - w * 0.5 + 0.18, topY + 0.15, cz, 0.36, 0.3, d, this.mats.darkTrim, false);
      addBox(cx + w * 0.5 - 0.18, topY + 0.15, cz, 0.36, 0.3, d, this.mats.darkTrim, false);
    };

    const addRedEdge = (cx: number, topY: number, cz: number, w: number, d = 0.85) => {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.12, d),
        this.mats.runnerRed
      );
      strip.position.set(cx, topY + 0.06, cz);
      strip.receiveShadow = true;
      this.group.add(strip);
    };

    const addVaultBlock = (cx: number, topY: number, cz: number, w = 3.2, h = 1.05, d = 1.1) => {
      addBox(cx, topY + h * 0.5, cz, w, h, d, this.mats.runnerRed, true, 'vault');
      // Small white base frame
      addBox(cx, topY + 0.08, cz, w + 0.25, 0.16, d + 0.25, this.mats.darkTrim, false);
    };

    const addSlideDuct = (cx: number, floorY: number, cz: number, w = 8.0, d = 2.6) => {
      // Bottom of duct is 1.18m above floor: cannot walk under (1.8m), easy to slide under (0.85m)
      const clearance = 1.18;
      const ductHeight = 1.75;
      addBox(
        cx,
        floorY + clearance + ductHeight * 0.5,
        cz,
        w,
        ductHeight,
        d,
        this.mats.runnerRed,
        true,
        'slide-ceiling'
      );
      // Side support legs
      addBox(cx - w * 0.5 + 0.35, floorY + clearance * 0.5, cz, 0.7, clearance, d * 0.8, this.mats.darkTrim, true);
      addBox(cx + w * 0.5 - 0.35, floorY + clearance * 0.5, cz, 0.7, clearance, d * 0.8, this.mats.darkTrim, true);
    };

    const addCheckpointBeacon = (id: number, name: string, x: number, y: number, z: number) => {
      const mat = this.mats.runnerRedGlow.clone();
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.0, 0.28), mat);
      post.position.set(x - 3.6, y + 1.5, z);
      this.group.add(post);

      const postR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 3.0, 0.28), mat);
      postR.position.set(x + 3.6, y + 1.5, z);
      this.group.add(postR);

      this.checkpoints.add(id, name, x, y + 0.05, z, 0, 5.2, post);
    };

    const addGrate = (x: number, y: number, z: number, w: number, d: number) => {
      const g = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), this.mats.metalGrate);
      g.position.set(x, y + 0.04, z);
      g.receiveShadow = true;
      this.group.add(g);
    };

    const addRedTower = (x: number, y: number, z: number) => {
      const h = 5.5;
      const offsets = [
        [-0.45, -0.45],
        [0.45, -0.45],
        [-0.45, 0.45],
        [0.45, 0.45],
      ];
      for (const [ox, oz] of offsets) {
        addBox(x + ox, y + h * 0.5, z + oz, 0.16, h, 0.16, this.mats.runnerRed, false);
      }
      addBox(x, y + 1.8, z, 1.05, 0.16, 1.05, this.mats.runnerRed, false);
      addBox(x, y + 3.8, z, 1.05, 0.16, 1.05, this.mats.runnerRed, false);
      addBox(x, y + 0.08, z, 1.6, 0.16, 1.6, this.mats.runnerRed, false);
    };

    const addFlag = (x: number, y: number, z: number) => {
      addBox(x, y + 1.6, z, 0.08, 3.2, 0.08, this.mats.darkTrim, false);
      addBox(x + 0.55, y + 2.7, z, 1.1, 0.62, 0.05, this.mats.orangeAccent, false);
    };

    // =========================================================================
    // SECTION 1: Movement Tutorial (z = 2 to -30, y = 0)
    // =========================================================================
    addBuilding(0, 0, -14, 14, 34);
    this.checkpoints.add(0, 'Start', 0, 0.05, 0, 0, 3.0);

    addGrate(0, 0, -6, 3.6, 4.4);
    addVaultBlock(0, 0, -15, 3.6, 1.0, 1.0);
    addRedEdge(0, 0, -30.2, 10.0, 1.2);
    addRedTower(-3.2, 0, -28.5);
    addFlag(5.8, 0, -26);
    addFlag(5.8, 0, -20);

    // =========================================================================
    // SECTION 2: Rooftop Jumps (z = -37 to -86)
    // =========================================================================
    // Gap 1: 6m (-31 to -37)
    addBuilding(0, 0.5, -45, 11, 16);
    addCheckpointBeacon(1, 'Rooftop Jumps', 0, 0.5, -41);
    addRedEdge(0, 0.5, -52.4, 8.0, 1.0);

    // Gap 2: 6.5m (-53 to -59.5)
    addBuilding(-2.5, 1.4, -67.5, 10, 16);
    addRedEdge(-2.5, 1.4, -74.8, 7.5, 1.0);

    // Decorative AC unit on side
    addBox(-5.8, 2.1, -67.5, 2.2, 1.4, 3.6, this.mats.whiteConcrete, true);

    // Gap 3: 6.5m (-75.5 to -82)
    addBuilding(0, 1.0, -92, 12, 20);
    addRedEdge(0, 1.0, -82.6, 8.0, 1.0);

    // =========================================================================
    // SECTION 3: Sliding Challenge (z = -82 to -126)
    // =========================================================================
    addCheckpointBeacon(2, 'Sliding Challenge', 0, 1.0, -86);
    addSlideDuct(0, 1.0, -95, 8.6, 3.0);
    addGrate(0, 1.0, -95, 4.0, 6.0);

    addBuilding(0, 1.0, -114, 12, 26);
    addSlideDuct(0, 1.0, -108, 8.6, 2.8);
    addSlideDuct(0, 1.0, -119, 8.6, 2.8);
    addRedEdge(0, 1.0, -126.4, 9.0, 1.0);

    // =========================================================================
    // SECTION 4: Wall Run (z = -127 to -168)
    // =========================================================================
    addBuilding(0, 1.0, -135, 12, 16);
    addCheckpointBeacon(3, 'Wall Run', 0, 1.0, -131);
    addRedEdge(2.5, 1.0, -142.3, 4.5, 1.0);

    // Wide unjumpable gap (-143 to -159 = 16m) with red wall-run surface on the right
    addBox(5.2, 3.2, -151, 1.0, 6.4, 18.0, this.mats.runnerRed, true, 'wallrun');
    // Support facade behind the wall-run panel
    addBox(7.2, 1.5, -151, 3.0, 26.0, 20.0, this.mats.whiteConcrete, false);

    // Landing rooftop after wall run
    addBuilding(0, 1.0, -168, 13, 18);
    addRedEdge(0, 1.0, -159.6, 8.0, 1.0);

    // =========================================================================
    // SECTION 5: Parkour Combination (z = -177 to -226)
    // =========================================================================
    addCheckpointBeacon(4, 'Parkour Combo', 0, 1.0, -164);
    addVaultBlock(0, 1.0, -171, 3.6, 1.05, 1.1);
    addRedEdge(0, 1.0, -176.4, 8.0, 1.0);

    // Gap (-177 to -183 = 6m)
    addBuilding(0, 1.4, -193, 11, 20);
    // Left wall-run across next 15m gap (-203 to -218)
    addBox(-5.0, 3.6, -210.5, 1.0, 6.4, 17.0, this.mats.runnerRed, true, 'wallrun');
    addBox(-7.0, 1.5, -210.5, 3.0, 26.0, 19.0, this.mats.whiteConcrete, false);
    addRedEdge(-2.2, 1.4, -202.4, 4.5, 1.0);

    addBuilding(0, 1.4, -228, 12, 20);
    addSlideDuct(0, 1.4, -228, 8.4, 2.8);
    addRedEdge(0, 1.4, -237.4, 8.5, 1.0);

    // =========================================================================
    // SECTION 6: Final Sprint (z = -238 to -284)
    // =========================================================================
    addBuilding(0, 1.8, -252, 12, 18);
    addCheckpointBeacon(5, 'Final Sprint', 0, 1.8, -246);
    addRedEdge(0, 1.8, -260.4, 8.0, 1.0);

    // Decorative diagonal red zipline cable overhead (inspired by ref-2-rooftop.png)
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.2, 5.2, -245),
      new THREE.Vector3(0, 4.8, -262),
      new THREE.Vector3(3.2, 5.5, -278),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 12, 0.08, 6, false),
      this.mats.runnerRed
    );
    this.group.add(cable);

    // Final rooftop with finish arch
    addBuilding(0, 2.2, -278, 16, 24);
    addRedEdge(0, 2.2, -266.6, 10.0, 1.0);
    addRedTower(-4.8, 2.2, -274);
    addRedTower(4.8, 2.2, -274);
    addFlag(-6.5, 2.2, -270);
    addFlag(6.5, 2.2, -270);

    // Finish Arch
    const finishZ = -282;
    const finishY = 2.2;
    addBox(-4.2, finishY + 2.6, finishZ, 0.55, 5.2, 0.55, this.mats.runnerRedGlow, false);
    addBox(4.2, finishY + 2.6, finishZ, 0.55, 5.2, 0.55, this.mats.runnerRedGlow, false);
    addBox(0, finishY + 5.1, finishZ, 9.0, 0.65, 0.65, this.mats.runnerRedGlow, false);
    const finishPad = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.14, 2.6),
      this.mats.runnerRedGlow
    );
    finishPad.position.set(0, finishY + 0.07, finishZ);
    this.group.add(finishPad);

    return {
      finishPosition: new THREE.Vector3(0, finishY, finishZ),
      finishRadius: 4.8,
      fallLimitY: -22,
    };
  }
}
