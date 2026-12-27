import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { CheckpointManager } from './Checkpoints';
import { MaterialPalette } from './Materials';

export class LevelBuilder {
  private readonly scene: THREE.Scene;
  private readonly world: CollisionWorld;
  private readonly checkpoints: CheckpointManager;
  private readonly mat: MaterialPalette;
  private readonly group = new THREE.Group();

  constructor(
    scene: THREE.Scene,
    world: CollisionWorld,
    checkpoints: CheckpointManager,
    materials: MaterialPalette
  ) {
    this.scene = scene;
    this.world = world;
    this.checkpoints = checkpoints;
    this.mat = materials;
  }

  public build(): THREE.Group {
    this.buildSection1Tutorial();
    this.buildSection2RooftopJumps();
    this.buildSection3SlidingChallenge();
    this.buildSection4WallRun();
    this.buildSection5Combination();
    this.buildSection6FinalSprint();

    this.scene.add(this.group);
    return this.group;
  }

  // --- Helper builders ---

  private addBuilding(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    topY: number,
    depth = 60,
    withParapet = true
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    // Main building body
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, depth, d), this.mat.concreteLight);
    body.position.set(cx, topY - depth * 0.5 - 0.15, cz);
    body.receiveShadow = true;
    this.group.add(body);

    // Crisp white rooftop deck slab
    const deck = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.3, d + 0.1), this.mat.rooftopWhite);
    deck.position.set(cx, topY - 0.15, cz);
    deck.receiveShadow = true;
    this.group.add(deck);

    // Solid collider
    this.world.addBox(minX, topY - depth, minZ, maxX, topY, maxZ, { climbable: true });

    // Side parapet trim along X edges (visual architectural framing, low enough to look clean)
    if (withParapet) {
      const trimGeo = new THREE.BoxGeometry(0.35, 0.45, d);
      const leftTrim = new THREE.Mesh(trimGeo, this.mat.concreteTrim);
      leftTrim.position.set(minX + 0.18, topY + 0.22, cz);
      leftTrim.castShadow = true;
      leftTrim.receiveShadow = true;
      const rightTrim = new THREE.Mesh(trimGeo, this.mat.concreteTrim);
      rightTrim.position.set(maxX - 0.18, topY + 0.22, cz);
      rightTrim.castShadow = true;
      rightTrim.receiveShadow = true;
      this.group.add(leftTrim, rightTrim);
    }
  }

  private addRedEdgeStrip(cx: number, topY: number, z: number, width: number): void {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(width, 0.06, 0.9),
      this.mat.signalRed
    );
    strip.position.set(cx, topY + 0.03, z);
    strip.receiveShadow = true;
    this.group.add(strip);
  }

  private addRedRamp(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    yLow: number,
    yHigh: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const h = yHigh - yLow;
    const cx = (minX + maxX) * 0.5;

    // Visual wedge ramp climbing toward -Z
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(d, 0);
    shape.lineTo(d, h);
    shape.closePath();

    const extrudeGeo = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
    // Rotate so extrusion is along X and slope climbs toward -Z
    extrudeGeo.rotateY(-Math.PI / 2);
    extrudeGeo.translate(cx + w * 0.5, yLow, maxZ);

    const mesh = new THREE.Mesh(extrudeGeo, this.mat.signalRed);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    this.world.addRamp(minX, maxX, minZ, maxZ, yLow, yHigh, '-z');
  }

  private addVaultBarrier(cx: number, floorY: number, cz: number, width = 5.0): void {
    const h = 1.05;
    const d = 0.75;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, h, d), this.mat.signalRed);
    mesh.position.set(cx, floorY + h * 0.5, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    // Subtle white stripe on top
    const topCap = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 0.08, 0.2), this.mat.rooftopWhite);
    topCap.position.set(cx, floorY + h + 0.02, cz);
    this.group.add(topCap);

    this.world.addBoxFromCenter(cx, floorY + h * 0.5, cz, width, h, d, {
      vaultable: true,
      climbable: true,
    });
  }

  private addSlideVent(cx: number, floorY: number, cz: number, width = 9.0, depth = 2.8): void {
    const clearance = 1.24; // Player standing is 1.8m, sliding is 0.9m
    const ductH = 1.4;
    const ductY = floorY + clearance + ductH * 0.5;

    // Main metallic duct overhead
    const duct = new THREE.Mesh(new THREE.BoxGeometry(width, ductH, depth), this.mat.ventMetal);
    duct.position.set(cx, ductY, cz);
    duct.castShadow = true;
    duct.receiveShadow = true;
    this.group.add(duct);

    // Signal red lower lip so players immediately read "slide under"
    const redLip = new THREE.Mesh(new THREE.BoxGeometry(width, 0.16, depth + 0.08), this.mat.signalRed);
    redLip.position.set(cx, floorY + clearance + 0.08, cz);
    this.group.add(redLip);

    // Support pillars on left and right edges
    const pillarW = 0.6;
    const pillarH = clearance + ductH;
    const leftPillar = new THREE.Mesh(
      new THREE.BoxGeometry(pillarW, pillarH, depth),
      this.mat.darkMetal
    );
    leftPillar.position.set(cx - width * 0.5 + pillarW * 0.5, floorY + pillarH * 0.5, cz);
    leftPillar.castShadow = true;
    const rightPillar = new THREE.Mesh(
      new THREE.BoxGeometry(pillarW, pillarH, depth),
      this.mat.darkMetal
    );
    rightPillar.position.set(cx + width * 0.5 - pillarW * 0.5, floorY + pillarH * 0.5, cz);
    rightPillar.castShadow = true;
    this.group.add(leftPillar, rightPillar);

    // Overhead collider (player must slide to pass underneath)
    this.world.addBoxFromCenter(cx, ductY, cz, width, ductH, depth, { climbable: false });
    // Side pillar colliders
    this.world.addBoxFromCenter(
      cx - width * 0.5 + pillarW * 0.5,
      floorY + pillarH * 0.5,
      cz,
      pillarW,
      pillarH,
      depth,
      { climbable: false }
    );
    this.world.addBoxFromCenter(
      cx + width * 0.5 - pillarW * 0.5,
      floorY + pillarH * 0.5,
      cz,
      pillarW,
      pillarH,
      depth,
      { climbable: false }
    );
  }

  private addWallRunPanel(
    cx: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    thickness = 1.0
  ): void {
    const h = maxY - minY;
    const d = maxZ - minZ;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    const panel = new THREE.Mesh(new THREE.BoxGeometry(thickness, h, d), this.mat.wallRunPanel);
    panel.position.set(cx, cy, cz);
    panel.castShadow = true;
    panel.receiveShadow = true;
    this.group.add(panel);

    // Top red trim rail
    const rail = new THREE.Mesh(new THREE.BoxGeometry(thickness + 0.14, 0.22, d), this.mat.signalRed);
    rail.position.set(cx, maxY + 0.11, cz);
    this.group.add(rail);

    this.world.addBoxFromCenter(cx, cy, cz, thickness, h, d, {
      wallRunnable: true,
      climbable: false,
    });
  }

  private addRooftopProps(cx: number, topY: number, cz: number): void {
    // Decorative skylight grate on the rooftop
    const grate = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 3.2), this.mat.skylightGrate);
    grate.position.set(cx, topY + 0.08, cz);
    grate.receiveShadow = true;
    this.group.add(grate);
  }

  private addACUnit(cx: number, topY: number, cz: number): void {
    const unit = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 1.4), this.mat.ventMetal);
    unit.position.set(cx, topY + 0.55, cz);
    unit.castShadow = true;
    unit.receiveShadow = true;
    this.group.add(unit);
    this.world.addBoxFromCenter(cx, topY + 0.55, cz, 1.8, 1.1, 1.4, {
      vaultable: true,
      climbable: true,
    });
  }

  private addCheckpointPad(
    index: number,
    x: number,
    y: number,
    z: number,
    sectionName: string
  ): void {
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.1, 2.2),
      index === 0 ? this.mat.checkpointActive : this.mat.checkpointIdle
    );
    pad.position.set(x, y + 0.05, z);
    pad.receiveShadow = true;
    this.group.add(pad);

    this.checkpoints.register({
      id: `cp-${index}`,
      index,
      position: new THREE.Vector3(x, y + 0.1, z),
      yaw: 0,
      sectionName,
      mesh: pad,
    });

    if (index > 0) {
      this.world.addTrigger({
        id: `cp-${index}`,
        type: 'checkpoint',
        min: new THREE.Vector3(x - 6.5, y - 0.5, z - 2.5),
        max: new THREE.Vector3(x + 6.5, y + 4.5, z + 2.5),
        data: { index, sectionName },
      });
    }
  }

  private addHintZone(id: string, x: number, y: number, zMin: number, zMax: number, text: string): void {
    this.world.addTrigger({
      id,
      type: 'hint',
      min: new THREE.Vector3(x - 10, y - 1, zMin),
      max: new THREE.Vector3(x + 10, y + 6, zMax),
      data: { text },
    });
  }

  // --- The 6 Course Sections ---

  private buildSection1Tutorial(): void {
    // Starting Rooftop A
    this.addBuilding(-8, 8, -40, 6, 0);
    this.addCheckpointPad(0, 0, 0, 0, 'SECTION 1 — ROOFTOP START');
    this.addRooftopProps(-4.2, 0, -6);
    this.addACUnit(5.6, 0, -10);

    this.addHintZone('h1', 0, 0, -10, 4, 'WASD to move  •  SHIFT to sprint  •  SPACE to jump');

    // Vault tutorial obstacle
    this.addVaultBarrier(0, 0, -15, 5.2);
    this.addHintZone('h2', 0, 0, -19, -11, 'Press E near red barriers to VAULT while keeping speed');

    // Slide tutorial vent
    this.addSlideVent(0, 0, -27, 10.5, 2.8);
    this.addHintZone('h3', 0, 0, -32, -21, 'Hold CTRL or C while sprinting to SLIDE underneath');

    // Edge indicator before first short gap (4.5 m)
    this.addRedEdgeStrip(0, 0, -39.4, 5.0);
    this.addHintZone('h4', 0, 0, -41, -34, 'Sprint and press SPACE at the red edge to leap the gap');

    // Landing Rooftop B
    this.addBuilding(-8, 8, -60, -44.5, 0);
    this.addCheckpointPad(1, 0, 0, -52, 'SECTION 2 — ROOFTOP JUMPS');
  }

  private buildSection2RooftopJumps(): void {
    // Launch ramp on Rooftop B
    this.addRedRamp(-2.6, 2.6, -60, -56.5, 0, 0.7);

    // Gap 1: 6.5 m (-60 to -66.5)
    this.addBuilding(-7, 9, -86, -66.5, 0.4);
    this.addRooftopProps(4.5, 0.4, -75);
    this.addACUnit(-4.8, 0.4, -78);
    this.addRedEdgeStrip(1.0, 0.4, -85.4, 5.2);

    // Gap 2: 6.8 m (-86 to -92.8)
    this.addBuilding(-6, 10, -112, -92.8, -0.2);
    this.addRooftopProps(-3.2, -0.2, -101);
    this.addRedRamp(-1.8, 3.8, -112, -108.5, -0.2, 0.65);

    // Gap 3: 7.2 m (-112 to -119.2)
    this.addBuilding(-8, 8, -138, -119.2, 0);
    this.addCheckpointPad(2, 0, 0, -126, 'SECTION 3 — SLIDING CORRIDOR');
  }

  private buildSection3SlidingChallenge(): void {
    // Long corridor rooftop
    this.addBuilding(-7, 7, -194, -138, 0);

    // Flanking glass office penthouses for visual framing
    const penthouseGeo = new THREE.BoxGeometry(2.6, 5.5, 48);
    const leftPent = new THREE.Mesh(penthouseGeo, this.mat.glassFacade);
    leftPent.position.set(-8.3, 2.75, -166);
    const rightPent = new THREE.Mesh(penthouseGeo, this.mat.glassFacade);
    rightPent.position.set(8.3, 2.75, -166);
    this.group.add(leftPent, rightPent);

    // Three rhythmic slide vents
    this.addSlideVent(0, 0, -147, 11.0, 3.0);
    this.addSlideVent(0, 0, -162, 11.0, 3.2);
    this.addSlideVent(0, 0, -177, 11.0, 3.2);

    this.addHintZone('h5', 0, 0, -155, -138, 'Chain your slides! Stand up between vents to rebuild sprint speed');

    this.addCheckpointPad(3, 0, 0, -189, 'SECTION 4 — WALL RUN');
  }

  private buildSection4WallRun(): void {
    // Takeoff platform
    this.addBuilding(-7, 7, -204, -194, 0);
    this.addRedEdgeStrip(2.5, 0, -203.4, 3.5);
    this.addHintZone(
      'h6',
      0,
      0,
      -205,
      -193,
      'Jump toward the RED WALL on your right to WALL-RUN  •  SPACE to wall-jump'
    );

    // Unjumpable 14.5 m gap (-204 to -218.5) with right-side wall-run panel
    this.addWallRunPanel(5.8, -1.0, 5.2, -219.5, -202.5, 1.1);

    // Mid landing rooftop
    this.addBuilding(-7, 7, -236, -218.5, 0);
    this.addRedEdgeStrip(-2.5, 0, -235.4, 3.5);

    // Second 13.5 m gap (-236 to -249.5) with left-side wall-run panel
    this.addWallRunPanel(-5.8, -1.0, 5.2, -250.5, -234.5, 1.1);

    // Landing Rooftop G
    this.addBuilding(-8, 8, -268, -249.5, 0);
    this.addCheckpointPad(4, 0, 0, -258, 'SECTION 5 — PARKOUR COMBINATION');
  }

  private buildSection5Combination(): void {
    // Vault barrier right before gap
    this.addVaultBarrier(0, 0, -265.2, 5.4);
    this.addHintZone('h7', 0, 0, -267, -259, 'Vault (E) and carry your momentum across the gap!');

    // Gap 6.0 m (-268 to -274)
    this.addBuilding(-7, 7, -298, -274, 0);

    // Slide under vent
    this.addSlideVent(0, 0, -284, 11.0, 3.0);

    // Red launch ramp into wall-run
    this.addRedRamp(-1.0, 4.2, -298, -294.5, 0, 0.85);

    // 13.0 m gap (-298 to -311) with right-side wall-run panel
    this.addWallRunPanel(5.8, -0.5, 6.2, -312, -296.5, 1.1);

    // Elevated Rooftop I (y = 1.2)
    this.addBuilding(-7, 7, -336, -311, 1.2);
    this.addVaultBarrier(0, 1.2, -321, 5.2);
    this.addCheckpointPad(5, 0, 1.2, -330, 'SECTION 6 — FINAL SPRINT');
  }

  private buildSection6FinalSprint(): void {
    // Narrow elevated skybridge (-336 to -354)
    this.addBuilding(-2.5, 2.5, -354, -336, 1.2, 2.5, false);
    this.addRedEdgeStrip(0, 1.2, -353.4, 4.6);
    this.addHintZone('h8', 0, 1.2, -348, -333, 'FINAL SPRINT — Hit the red ramp and cross the finish arch!');

    // Gap 6.5 m (-354 to -360.5)
    this.addBuilding(-7, 7, -376, -360.5, 1.2);
    this.addRooftopProps(-4.0, 1.2, -367);
    this.addRedRamp(-2.8, 2.8, -376, -372, 1.2, 2.3);

    // Final 7.5 m leap (-376 to -383.5) onto Finish Rooftop K
    this.addBuilding(-10, 10, -418, -383.5, 1.6);

    // Dramatic red finish arch at z = -404
    const archZ = -404;
    const floorY = 1.6;
    const pillarGeo = new THREE.BoxGeometry(0.9, 6.5, 0.9);
    const leftP = new THREE.Mesh(pillarGeo, this.mat.signalRedEmissive);
    leftP.position.set(-4.5, floorY + 3.25, archZ);
    leftP.castShadow = true;
    const rightP = new THREE.Mesh(pillarGeo, this.mat.signalRedEmissive);
    rightP.position.set(4.5, floorY + 3.25, archZ);
    rightP.castShadow = true;
    const topBar = new THREE.Mesh(new THREE.BoxGeometry(10.0, 1.0, 1.0), this.mat.signalRedEmissive);
    topBar.position.set(0, floorY + 6.5, archZ);
    topBar.castShadow = true;
    this.group.add(leftP, rightP, topBar);

    // Red finish pad
    const finishPad = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.12, 3.6),
      this.mat.signalRedEmissive
    );
    finishPad.position.set(0, floorY + 0.06, archZ);
    this.group.add(finishPad);

    // Red rooftop antenna tower behind finish arch (nod to reference aesthetic)
    const towerBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 2.2), this.mat.signalRed);
    towerBase.position.set(0, floorY + 0.2, -412);
    const towerMast = new THREE.Mesh(new THREE.BoxGeometry(0.45, 16, 0.45), this.mat.signalRed);
    towerMast.position.set(0, floorY + 8.0, -412);
    this.group.add(towerBase, towerMast);

    // Finish trigger volume
    this.world.addTrigger({
      id: 'finish-line',
      type: 'finish',
      min: new THREE.Vector3(-6.5, floorY - 0.5, archZ - 2.5),
      max: new THREE.Vector3(6.5, floorY + 6.5, archZ + 2.5),
    });
  }
}
