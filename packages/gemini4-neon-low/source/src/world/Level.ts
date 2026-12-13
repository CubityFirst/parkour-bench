import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';
import { GameMaterials } from './Materials';

export class LevelBuilder {
  private group = new THREE.Group();
  private geometries: THREE.BufferGeometry[] = [];
  private unitBox = new THREE.BoxGeometry(1, 1, 1);

  constructor(
    private materials: GameMaterials,
    private collision: CollisionWorld,
    private checkpoints: CheckpointSystem
  ) {
    this.geometries.push(this.unitBox);
  }

  public build(): THREE.Group {
    // Initial spawn checkpoint
    this.checkpoints.addCheckpoint(
      'START',
      new THREE.Vector3(0, 0.05, 0),
      0,
      new THREE.Vector3(4, 3, 4)
    );

    this.buildSection1Tutorial();
    this.buildSection2RooftopJumps();
    this.buildSection3SlidingChallenge();
    this.buildSection4WallRun();
    this.buildSection5Combination();
    this.buildSection6FinalSprint();

    return this.group;
  }

  public dispose(): void {
    this.geometries.forEach((g) => g.dispose());
  }

  // --- Helper builders ---

  private addMesh(
    pos: [number, number, number],
    size: [number, number, number],
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(this.unitBox, mat);
    mesh.position.set(pos[0], pos[1], pos[2]);
    mesh.scale.set(size[0], size[1], size[2]);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    this.group.add(mesh);
    return mesh;
  }

  private addSolidBlock(
    pos: [number, number, number],
    size: [number, number, number],
    mat: THREE.Material,
    flags: { vaultable?: boolean; wallRunnable?: boolean; ledgeable?: boolean } = {},
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh {
    const mesh = this.addMesh(pos, size, mat, castShadow, receiveShadow);
    this.collision.addBox(
      new THREE.Vector3(pos[0], pos[1], pos[2]),
      new THREE.Vector3(size[0], size[1], size[2]),
      flags
    );
    return mesh;
  }

  /**
   * Builds a complete rooftop building extending deep downward so it looks like a skyscraper.
   */
  private addRooftop(
    x: number,
    topY: number,
    zCenter: number,
    width: number,
    length: number,
    opts: { parapets?: ('left' | 'right' | 'back')[]; grate?: boolean } = {}
  ): void {
    const buildingHeight = 70;
    // Main building body (slightly inset below roof slab)
    this.addMesh(
      [x, topY - buildingHeight / 2 - 0.4, zCenter],
      [width - 0.3, buildingHeight, length - 0.3],
      this.materials.buildingOfficeWhite,
      false,
      true
    );

    // Crisp white rooftop slab
    const slabThickness = 0.8;
    this.addSolidBlock(
      [x, topY - slabThickness / 2, zCenter],
      [width, slabThickness, length],
      this.materials.rooftopWhite,
      { ledgeable: true },
      true,
      true
    );

    // Optional architectural parapets on non-exit edges
    const parapets = opts.parapets ?? ['left', 'right'];
    const pH = 0.55;
    const pT = 0.35;
    if (parapets.includes('left')) {
      this.addSolidBlock(
        [x - width / 2 + pT / 2, topY + pH / 2, zCenter],
        [pT, pH, length],
        this.materials.parapetWhite,
        { ledgeable: false }
      );
    }
    if (parapets.includes('right')) {
      this.addSolidBlock(
        [x + width / 2 - pT / 2, topY + pH / 2, zCenter],
        [pT, pH, length],
        this.materials.parapetWhite,
        { ledgeable: false }
      );
    }
    if (parapets.includes('back')) {
      this.addSolidBlock(
        [x, topY + pH / 2, zCenter + length / 2 - pT / 2],
        [width, pH, pT],
        this.materials.parapetWhite,
        { ledgeable: false }
      );
    }

    // Optional decorative dark rooftop grate (like reference image 2)
    if (opts.grate) {
      this.addMesh(
        [x, topY + 0.03, zCenter + length * 0.15],
        [3.2, 0.06, 2.4],
        this.materials.grateDark,
        false,
        true
      );
    }
  }

  /**
   * Runner Vision red launch strip / subtle ramp visual at jump edges.
   */
  private addLaunchStrip(x: number, y: number, z: number, width = 3.6): void {
    this.addMesh([x, y + 0.04, z], [width, 0.08, 2.2], this.materials.runnerRed, false, true);
  }

  /**
   * Red vaultable barrier / AC obstacle.
   */
  private addVaultObstacle(x: number, y: number, z: number, width = 4.2, height = 1.05): void {
    this.addSolidBlock(
      [x, y + height / 2, z],
      [width, height, 0.85],
      this.materials.runnerRed,
      { vaultable: true, ledgeable: false }
    );
    // Crisp white top trim
    this.addMesh([x, y + height + 0.02, z], [width, 0.04, 0.87], this.materials.parapetWhite, false, true);
  }

  /**
   * Low overhead ventilation duct that the player must slide underneath.
   * Clearance = 1.15m (standing is 1.8m, sliding is 0.85m).
   */
  private addSlideDuct(x: number, y: number, z: number, width = 10.5): void {
    const clearance = 1.15;
    const ductH = 1.35;
    const ductDepth = 2.0;

    // Overhead solid duct
    this.addSolidBlock(
      [x, y + clearance + ductH / 2, z],
      [width, ductH, ductDepth],
      this.materials.metalGray,
      { ledgeable: false }
    );
    // Bold Runner Vision red bottom stripe
    this.addMesh(
      [x, y + clearance + 0.1, z + ductDepth / 2 + 0.04],
      [width, 0.22, 0.08],
      this.materials.runnerRed,
      false,
      false
    );
    // Side support pillars
    const pillarW = 0.7;
    this.addSolidBlock(
      [x - width / 2 + pillarW / 2, y + clearance / 2, z],
      [pillarW, clearance, ductDepth * 0.8],
      this.materials.concreteDark,
      { ledgeable: false }
    );
    this.addSolidBlock(
      [x + width / 2 - pillarW / 2, y + clearance / 2, z],
      [pillarW, clearance, ductDepth * 0.8],
      this.materials.concreteDark,
      { ledgeable: false }
    );
  }

  /**
   * Wall-runnable vertical wall with a prominent Runner Vision red stripe.
   */
  private addWallRunPanel(
    x: number,
    yBase: number,
    zCenter: number,
    length: number,
    height = 5.0
  ): void {
    this.addSolidBlock(
      [x, yBase + height / 2 - 0.5, zCenter],
      [0.7, height, length],
      this.materials.parapetWhite,
      { wallRunnable: true, ledgeable: false }
    );
    // Bold red horizontal guide stripe on both sides
    this.addMesh(
      [x, yBase + 1.65, zCenter],
      [0.78, 0.45, length - 0.4],
      this.materials.runnerRed,
      false,
      false
    );
  }

  /**
   * Decorative AC unit on rooftop edges.
   */
  private addACUnit(x: number, y: number, z: number): void {
    this.addSolidBlock(
      [x, y + 0.65, z],
      [1.8, 1.3, 1.4],
      this.materials.concreteLight,
      { ledgeable: false }
    );
    this.addMesh([x, y + 1.32, z], [1.4, 0.05, 1.0], this.materials.grateDark, false, true);
  }

  /**
   * Visual checkpoint arch / floor strip + trigger.
   */
  private addCheckpointMarker(name: string, x: number, y: number, z: number): void {
    // Subtle glowing red floor bar
    this.addMesh([x, y + 0.03, z], [4.5, 0.06, 0.45], this.materials.runnerRedGlow, false, false);
    // Minimal side beacons
    this.addMesh([x - 2.4, y + 0.6, z], [0.16, 1.2, 0.16], this.materials.runnerRed, false, false);
    this.addMesh([x + 2.4, y + 0.6, z], [0.16, 1.2, 0.16], this.materials.runnerRed, false, false);

    this.checkpoints.addCheckpoint(
      name,
      new THREE.Vector3(x, y + 0.05, z),
      0,
      new THREE.Vector3(6.5, 4.0, 2.5)
    );
  }

  // =========================================================================
  // 6 LEVEL SECTIONS
  // =========================================================================

  private buildSection1Tutorial(): void {
    // Rooftop 1A: z from +6 to -24 (length 30, center -9)
    this.addRooftop(0, 0, -9, 16, 30, { parapets: ['left', 'right', 'back'], grate: true });
    this.addACUnit(-5.8, 0, -2);
    this.addACUnit(5.8, 0, -16);

    // Tutorial hint 1
    this.checkpoints.addHintZone(
      'WASD to Move · SHIFT to Sprint · E to Vault',
      new THREE.Vector3(0, 1.5, -4),
      new THREE.Vector3(8, 3, 9)
    );

    // Red vault obstacle at z = -12
    this.addVaultObstacle(0, 0, -12, 5.2, 1.0);

    // Launch strip before short 5m gap (z: -24 to -29)
    this.addLaunchStrip(0, 0, -22.6);
    this.checkpoints.addHintZone(
      'Sprint (SHIFT) and Jump (SPACE) across the gap',
      new THREE.Vector3(0, 1.5, -20),
      new THREE.Vector3(8, 3, 5)
    );

    // Rooftop 1B: z from -29 to -55 (length 26, center -42)
    this.addRooftop(0, 0, -42, 14, 26, { parapets: ['left', 'right'] });

    // Slide duct at z = -40
    this.addSlideDuct(0, 0, -40, 12.5);
    this.checkpoints.addHintZone(
      'Press CTRL or C while sprinting to Slide underneath',
      new THREE.Vector3(0, 1.5, -35),
      new THREE.Vector3(7, 3, 6)
    );

    // Checkpoint 1
    this.addCheckpointMarker('ROOFTOP JUMPS', 0, 0, -51.5);
  }

  private buildSection2RooftopJumps(): void {
    // Launch strip at end of 1B
    this.addLaunchStrip(0, 0, -53.8);

    // Gap 1: 5.5m (z: -55 to -60.5)
    // Rooftop 2A: z from -60.5 to -76.5 (length 16, center -68.5, y = 0.4)
    this.addRooftop(0, 0.4, -68.5, 13, 16, { parapets: ['left', 'right'], grate: true });
    this.addACUnit(-4.8, 0.4, -67);
    this.addLaunchStrip(0.5, 0.4, -75.2);

    // Gap 2: 6.0m (z: -76.5 to -82.5), slight drop to y = -0.3, shifted x = +1.5
    // Rooftop 2B: z from -82.5 to -98.5 (length 16, center -90.5)
    this.addRooftop(1.5, -0.3, -90.5, 13, 16, { parapets: ['left', 'right'] });
    this.addACUnit(6.2, -0.3, -89);

    // Narrow skybridge (width 3.6m, z: -98.5 to -109.5, length 11, center -104)
    this.addSolidBlock(
      [1.5, -0.55, -104],
      [3.6, 0.5, 11],
      this.materials.concreteLight,
      { ledgeable: true }
    );
    // Red bridge railings
    this.addMesh([1.5 - 1.75, 0.25, -104], [0.1, 1.0, 11], this.materials.runnerRed, true, false);
    this.addMesh([1.5 + 1.75, 0.25, -104], [0.1, 1.0, 11], this.materials.runnerRed, true, false);
    this.addLaunchStrip(1.5, -0.3, -108.3, 3.0);

    // Gap 3: 6.0m (z: -109.5 to -115.5)
    // Rooftop 2C: z from -115.5 to -130.5 (length 15, center -123, y = 0)
    this.addRooftop(0, 0, -123, 14, 15, { parapets: ['left', 'right'] });

    // Checkpoint 2
    this.addCheckpointMarker('SLIDING GAUNTLET', 0, 0, -126.5);
  }

  private buildSection3SlidingChallenge(): void {
    // Long rooftop: z from -130.5 to -184.5 (length 54, center -157.5, y = 0)
    this.addRooftop(0, 0, -157.5, 13, 54, { parapets: ['left', 'right'] });

    this.checkpoints.addHintZone(
      'Chain Sprints and Slides (CTRL / C) to keep your momentum',
      new THREE.Vector3(0, 1.5, -135),
      new THREE.Vector3(7, 3, 6)
    );

    // 3 low ducts spaced 14m apart
    this.addSlideDuct(0, 0, -142, 11.8);
    this.addSlideDuct(0, 0, -156, 11.8);
    this.addSlideDuct(0, 0, -170, 11.8);

    // Checkpoint 3
    this.addCheckpointMarker('WALL RUN', 0, 0, -180.5);
  }

  private buildSection4WallRun(): void {
    // Launch strip at z = -183.3
    this.addLaunchStrip(2.2, 0, -183.3, 3.0);

    this.checkpoints.addHintZone(
      'Jump toward the RED-STRIPED WALL and hold W to Wall Run · SPACE to Wall Jump',
      new THREE.Vector3(0, 1.5, -181),
      new THREE.Vector3(7, 3, 5)
    );

    // Gap 1: 12.5m (z: -184.5 to -197) — requires right-side wall run!
    this.addWallRunPanel(4.4, 0, -190.75, 15.5, 5.2);

    // Landing Rooftop 4A: z from -197 to -213 (length 16, center -205, y = 0)
    this.addRooftop(0, 0, -205, 13, 16, { parapets: ['left', 'right'], grate: true });
    this.addLaunchStrip(-2.2, 0, -211.8, 3.0);

    // Gap 2: 12.5m (z: -213 to -225.5) — requires left-side wall run!
    this.addWallRunPanel(-4.4, 0, -219.25, 15.5, 5.2);

    // Landing Rooftop 4B: z from -225.5 to -241.5 (length 16, center -233.5, y = 0)
    this.addRooftop(0, 0, -233.5, 14, 16, { parapets: ['left', 'right'] });

    // Checkpoint 4
    this.addCheckpointMarker('PARKOUR COMBINATION', 0, 0, -237.5);
  }

  private buildSection5Combination(): void {
    // Rooftop 5A: z from -241.5 to -272.5 (length 31, center -257, y = 0)
    this.addRooftop(0, 0, -257, 13, 31, { parapets: ['left', 'right'] });

    this.checkpoints.addHintZone(
      'Combine Vault (E) → Slide (CTRL) → Jump → Wall Run',
      new THREE.Vector3(0, 1.5, -245),
      new THREE.Vector3(7, 3, 5)
    );

    // Vault obstacle at z = -251
    this.addVaultObstacle(0, 0, -251, 5.0, 1.05);
    // Slide duct at z = -262
    this.addSlideDuct(0, 0, -262, 11.8);
    // Launch strip at z = -271.2
    this.addLaunchStrip(0, 0, -271.2);

    // Gap: 6.0m (z: -272.5 to -278.5)
    // Rooftop 5B: z from -278.5 to -293.5 (length 15, center -286, y = 0.4)
    this.addRooftop(0, 0.4, -286, 13, 15, { parapets: ['left', 'right'] });
    this.addLaunchStrip(2.2, 0.4, -292.3, 3.0);

    // Wall-run gap: 12.0m (z: -293.5 to -305.5) with right-side wall
    this.addWallRunPanel(4.4, 0.4, -299.5, 15.0, 5.2);

    // Rooftop 5C: z from -305.5 to -323.5 (length 18, center -314.5, y = 0.4)
    this.addRooftop(0, 0.4, -314.5, 14, 18, { parapets: ['left', 'right'], grate: true });
    this.addVaultObstacle(0, 0.4, -313, 5.2, 1.0);

    // Checkpoint 5
    this.addCheckpointMarker('FINAL SPRINT', 0, 0.4, -319.5);
  }

  private buildSection6FinalSprint(): void {
    this.addLaunchStrip(0, 0.4, -322.3);

    this.checkpoints.addHintZone(
      'FINAL SPRINT — Push to the Red Finish Arch!',
      new THREE.Vector3(0, 1.8, -320),
      new THREE.Vector3(7, 3, 5)
    );

    // Gap 1: 6.0m (z: -323.5 to -329.5)
    // Rooftop 6A: z from -329.5 to -345.5 (length 16, center -337.5, y = 0)
    this.addRooftop(0, 0, -337.5, 13, 16, { parapets: ['left', 'right'] });
    this.addLaunchStrip(0, 0, -344.2);

    // Gap 2: 6.5m (z: -345.5 to -352)
    // Rooftop 6B: z from -352 to -368 (length 16, center -360, y = -0.4)
    this.addRooftop(0, -0.4, -360, 13, 16, { parapets: ['left', 'right'], grate: true });
    this.addVaultObstacle(0, -0.4, -359, 4.6, 0.95);
    this.addLaunchStrip(0, -0.4, -366.8);

    // Gap 3: 6.5m (z: -368 to -374.5)
    // Final Finish Rooftop 6C: z from -374.5 to -404.5 (length 30, center -389.5, y = -0.4)
    this.addRooftop(0, -0.4, -389.5, 18, 30, { parapets: ['left', 'right'] });
    // Front parapet at far end
    this.addSolidBlock(
      [0, -0.4 + 0.3, -404.3],
      [18, 0.6, 0.4],
      this.materials.parapetWhite,
      { ledgeable: false }
    );

    // Grand Red Finish Arch at z = -393
    const fz = -393;
    const fy = -0.4;
    this.addMesh([-4.2, fy + 2.6, fz], [0.55, 5.2, 0.55], this.materials.runnerRedGlow, true, false);
    this.addMesh([4.2, fy + 2.6, fz], [0.55, 5.2, 0.55], this.materials.runnerRedGlow, true, false);
    this.addMesh([0, fy + 5.2, fz], [9.0, 0.65, 0.7], this.materials.runnerRedGlow, true, false);
    // Red finish pad on ground
    this.addMesh([0, fy + 0.04, fz], [8.0, 0.08, 3.0], this.materials.runnerRed, false, true);

    this.checkpoints.setFinishZone(
      new THREE.Vector3(0, fy + 2.5, fz),
      new THREE.Vector3(5.5, 3.5, 2.5)
    );
  }
}
