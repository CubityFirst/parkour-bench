import * as THREE from 'three';
import { CheckpointManager } from './Checkpoints';
import type { CityClearanceBox } from './CityGenerator';
import { CollisionWorld } from './CollisionWorld';
import type { MaterialPalette } from './Materials';

export interface BuiltLevel {
  group: THREE.Group;
  collision: CollisionWorld;
  checkpoints: CheckpointManager;
  clearanceZones: CityClearanceBox[];
  animatedFlags: THREE.Mesh[];
  totalSections: number;
}

export function buildCourseLevel(palette: MaterialPalette): BuiltLevel {
  const group = new THREE.Group();
  group.name = 'CourseLevel';

  const collision = new CollisionWorld();
  const checkpoints = new CheckpointManager(palette);
  const animatedFlags: THREE.Mesh[] = [];

  // Shared helper: creates a full rooftop building extending deep below the playable deck
  const addBuilding = (
    cx: number,
    topY: number,
    cz: number,
    w: number,
    d: number,
    facadeMat: THREE.Material = palette.facadeLight,
    withParapet = true
  ): void => {
    const bodyHeight = 85;
    const deckThickness = 0.8;

    // White rooftop deck
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(w, deckThickness, d),
      palette.rooftopWhite
    );
    deck.position.set(cx, topY - deckThickness * 0.5, cz);
    deck.receiveShadow = true;
    deck.castShadow = true;
    group.add(deck);

    // Building shaft below deck
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(w - 0.3, bodyHeight, d - 0.3),
      facadeMat
    );
    shaft.position.set(cx, topY - deckThickness - bodyHeight * 0.5, cz);
    shaft.receiveShadow = true;
    group.add(shaft);

    // Solid collision box for the entire building top + shaft
    collision.addBox(
      cx,
      topY - (bodyHeight + deckThickness) * 0.5,
      cz,
      w,
      bodyHeight + deckThickness,
      d,
      'solid',
      'concrete'
    );

    // Crisp gray parapet coping along left & right edges (leaving front/back clear for jumps)
    if (withParapet) {
      const copingH = 0.28;
      const copingW = 0.36;
      const leftCoping = new THREE.Mesh(
        new THREE.BoxGeometry(copingW, copingH, d),
        palette.concreteTrim
      );
      leftCoping.position.set(cx - w * 0.5 + copingW * 0.5, topY + copingH * 0.5, cz);
      leftCoping.castShadow = true;
      leftCoping.receiveShadow = true;

      const rightCoping = new THREE.Mesh(
        new THREE.BoxGeometry(copingW, copingH, d),
        palette.concreteTrim
      );
      rightCoping.position.set(cx + w * 0.5 - copingW * 0.5, topY + copingH * 0.5, cz);
      rightCoping.castShadow = true;
      rightCoping.receiveShadow = true;

      group.add(leftCoping, rightCoping);
    }
  };

  // Visual + collider red launch ramp ascending toward -Z
  const addLaunchRamp = (
    cx: number,
    baseY: number,
    cz: number,
    w: number,
    h: number,
    d: number
  ): void => {
    // Build triangular prism wedge ascending toward -Z
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(d, 0);
    shape.lineTo(d, h);
    shape.closePath();

    const extrude = new THREE.ExtrudeGeometry(shape, {
      depth: w,
      bevelEnabled: false,
    });
    // Rotate so extrusion spans X and incline rises toward -Z
    extrude.translate(-d * 0.5, 0, -w * 0.5);
    extrude.rotateY(Math.PI / 2);

    const mesh = new THREE.Mesh(extrude, palette.redRamp);
    mesh.position.set(cx, baseY, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    collision.addRamp(cx, baseY, cz, w, h, d, '-z', 'red');
  };

  // Floor grate detail (purely visual surface accent, matching reference rooftop feel)
  const addFloorGrate = (cx: number, y: number, cz: number, w: number, d: number): void => {
    const grate = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), palette.floorGrate);
    grate.position.set(cx, y + 0.02, cz);
    grate.receiveShadow = true;
    group.add(grate);
  };

  // Crimson vaultable barrier (h = 1.05m, d = 0.85m)
  const addVaultBarrier = (cx: number, baseY: number, cz: number, w = 5.4): void => {
    const h = 1.05;
    const d = 0.85;
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), palette.redAccent);
    body.position.set(cx, baseY + h * 0.5, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // White top edge highlight
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.08, 0.1, d + 0.08),
      palette.rooftopWhite
    );
    cap.position.set(cx, baseY + h + 0.03, cz);
    cap.castShadow = true;
    group.add(cap);

    collision.addBox(cx, baseY + h * 0.5, cz, w, h, d, 'vaultable', 'red');
  };

  // Low-clearance overhead HVAC duct requiring a slide (clearance = 1.28m)
  const addSlideDuct = (
    cx: number,
    baseY: number,
    cz: number,
    spanW: number,
    depth: number,
    clearance = 1.28
  ): void => {
    const ductH = 1.55;
    const pillarW = 0.7;

    // Overhead metallic duct beam
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(spanW, ductH, depth),
      palette.ductMetal
    );
    beam.position.set(cx, baseY + clearance + ductH * 0.5, cz);
    beam.castShadow = true;
    beam.receiveShadow = true;
    group.add(beam);

    // Bold crimson warning bar along the leading underside edge
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(spanW + 0.06, 0.22, 0.28),
      palette.redAccent
    );
    stripe.position.set(cx, baseY + clearance + 0.12, cz + depth * 0.5 + 0.02);
    stripe.castShadow = true;
    group.add(stripe);

    // Left and right support legs
    const legH = clearance + ductH;
    const leftLeg = new THREE.Mesh(
      new THREE.BoxGeometry(pillarW, legH, depth * 0.85),
      palette.concreteTrim
    );
    leftLeg.position.set(cx - spanW * 0.5 + pillarW * 0.5, baseY + legH * 0.5, cz);
    leftLeg.castShadow = true;
    leftLeg.receiveShadow = true;

    const rightLeg = new THREE.Mesh(
      new THREE.BoxGeometry(pillarW, legH, depth * 0.85),
      palette.concreteTrim
    );
    rightLeg.position.set(cx + spanW * 0.5 - pillarW * 0.5, baseY + legH * 0.5, cz);
    rightLeg.castShadow = true;
    rightLeg.receiveShadow = true;

    group.add(leftLeg, rightLeg);

    // Colliders: overhead beam + side legs (middle underneath is open for sliding!)
    collision.addBox(
      cx,
      baseY + clearance + ductH * 0.5,
      cz,
      spanW,
      ductH,
      depth,
      'duct',
      'metal'
    );
    collision.addBox(
      cx - spanW * 0.5 + pillarW * 0.5,
      baseY + legH * 0.5,
      cz,
      pillarW,
      legH,
      depth * 0.85,
      'solid',
      'concrete'
    );
    collision.addBox(
      cx + spanW * 0.5 - pillarW * 0.5,
      baseY + legH * 0.5,
      cz,
      pillarW,
      legH,
      depth * 0.85,
      'solid',
      'concrete'
    );
  };

  // Wall-run billboard panel
  const addWallRunPanel = (
    cx: number,
    baseY: number,
    cz: number,
    thickness: number,
    height: number,
    length: number
  ): void => {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(thickness, height, length),
      palette.redWallRun
    );
    wall.position.set(cx, baseY + height * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    group.add(wall);

    // Structural steel backing struts
    const strutGeo = new THREE.BoxGeometry(thickness + 0.25, 0.35, length + 0.2);
    const topStrut = new THREE.Mesh(strutGeo, palette.darkSteel);
    topStrut.position.set(cx, baseY + height + 0.16, cz);
    const botStrut = new THREE.Mesh(strutGeo, palette.darkSteel);
    botStrut.position.set(cx, baseY - 0.16, cz);
    group.add(topStrut, botStrut);

    collision.addBox(cx, baseY + height * 0.5, cz, thickness, height, length, 'wallrun', 'red');
  };

  // Decorative rooftop HVAC unit (solid obstacle on sidelines)
  const addHvacUnit = (cx: number, baseY: number, cz: number, w = 2.4, h = 1.6, d = 2.4): void => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), palette.ductMetal);
    box.position.set(cx, baseY + h * 0.5, cz);
    box.castShadow = true;
    box.receiveShadow = true;
    group.add(box);

    const grill = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.72, 0.08, d * 0.72),
      palette.floorGrate
    );
    grill.position.set(cx, baseY + h + 0.04, cz);
    group.add(grill);

    collision.addBox(cx, baseY + h * 0.5, cz, w, h, d, 'solid', 'metal');
  };

  // Decorative orange rooftop wind flag (echoing reference rooftops)
  const addWindFlag = (x: number, baseY: number, z: number): void => {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.05, 3.2, 8),
      palette.darkSteel
    );
    pole.position.set(x, baseY + 1.6, z);
    pole.castShadow = true;
    group.add(pole);

    const cloth = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 0.65, 4, 2),
      palette.flagOrange
    );
    cloth.position.set(x + 0.58, baseY + 2.85, z);
    group.add(cloth);
    animatedFlags.push(cloth);
  };

  // Decorative red lattice tower for zipline launch (inspired by ref-2-rooftop.png)
  const addLatticeTower = (x: number, baseY: number, z: number, height = 6.5): void => {
    const towerGroup = new THREE.Group();
    towerGroup.position.set(x, baseY, z);

    const basePlate = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.16, 1.7),
      palette.redAccent
    );
    basePlate.position.y = 0.08;
    basePlate.castShadow = true;
    towerGroup.add(basePlate);

    const colGeo = new THREE.CylinderGeometry(0.08, 0.08, height, 8);
    const offsets = [
      [-0.55, -0.55],
      [0.55, -0.55],
      [-0.55, 0.55],
      [0.55, 0.55],
    ];
    for (const [ox, oz] of offsets) {
      const col = new THREE.Mesh(colGeo, palette.redPipe);
      col.position.set(ox, height * 0.5, oz);
      col.castShadow = true;
      towerGroup.add(col);
    }

    // Horizontal braces
    for (let y = 1.4; y < height; y += 1.4) {
      const braceX = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 0.09, 0.09),
        palette.redAccent
      );
      braceX.position.set(0, y, 0.55);
      const braceX2 = braceX.clone();
      braceX2.position.z = -0.55;
      const braceZ = new THREE.Mesh(
        new THREE.BoxGeometry(0.09, 0.09, 1.2),
        palette.redAccent
      );
      braceZ.position.set(0.55, y, 0);
      const braceZ2 = braceZ.clone();
      braceZ2.position.x = -0.55;
      towerGroup.add(braceX, braceX2, braceZ, braceZ2);
    }

    // Junction box mounted on tower
    const jbox = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.95, 0.42),
      palette.redAccent
    );
    jbox.position.set(0, 1.5, 0.65);
    jbox.castShadow = true;
    towerGroup.add(jbox);

    group.add(towerGroup);
    collision.addBox(x, baseY + height * 0.5, z, 1.35, height, 1.35, 'solid', 'red');
  };

  // Sleek glass & steel rooftop railing along a Z span
  const addRailingZ = (x: number, baseY: number, zStart: number, zEnd: number): void => {
    const len = Math.abs(zEnd - zStart);
    const cz = (zStart + zEnd) * 0.5;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, len), palette.glassBlue);
    glass.position.set(x, baseY + 0.58, cz);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, len), palette.darkSteel);
    rail.position.set(x, baseY + 1.12, cz);
    group.add(glass, rail);
    collision.addBox(x, baseY + 0.58, cz, 0.2, 1.15, len, 'solid', 'metal');
  };

  // ============================================================================
  // SECTION 1: ROOFTOP WARMUP (z = +4 to -57, y = 0)
  // ============================================================================
  addBuilding(0, 0, -13, 16, 34, palette.facadeLight);
  addFloorGrate(0, 0, -7, 3.6, 2.4);
  addHvacUnit(-5.8, 0, -4, 2.4, 1.8, 3.0);
  addHvacUnit(5.8, 0, -11, 2.4, 1.6, 2.6);
  addWindFlag(-7.2, 0, -28);
  addWindFlag(7.2, 0, -28);

  // Red vault obstacle
  addVaultBarrier(0, 0, -15.5, 6.2);
  // Low slide duct
  addSlideDuct(0, 0, -23.5, 8.6, 3.4, 1.28);
  // Launch strip + 5.0m gap (z = -30 to -35)
  addLaunchRamp(0, 0, -28.6, 5.2, 0.45, 2.8);

  // Section 1 Landing rooftop (z = -35 to -57)
  addBuilding(0, 0, -46, 16, 22, palette.facadeBlueBand);
  addFloorGrate(0, 0, -41, 3.4, 2.2);
  addHvacUnit(-5.8, 0, -44, 2.4, 1.5, 2.4);

  // Spawn & Checkpoint 0
  checkpoints.addCheckpoint(
    {
      index: 0,
      name: 'START',
      sectionName: '01 // ROOFTOP WARMUP',
      spawnPos: new THREE.Vector3(0, 0.05, -1.5),
      spawnYaw: 0,
      triggerMin: new THREE.Vector3(-8, -1, -4),
      triggerMax: new THREE.Vector3(8, 4, 2),
      beaconPos: new THREE.Vector3(0, 0, -1.5),
    },
    group
  );

  // Tutorial hint zones
  collision.addHintZone({
    minX: -8, minY: -1, minZ: -11, maxX: 8, maxY: 5, maxZ: 3,
    text: 'SHIFT TO SPRINT — FOLLOW THE RED ROUTE MARKERS',
    sectionIndex: 1,
    sectionName: '01 // ROOFTOP WARMUP',
  });
  collision.addHintZone({
    minX: -8, minY: -1, minZ: -19, maxX: 8, maxY: 5, maxZ: -11,
    text: 'PRESS E TO VAULT OVER RED BARRIERS',
    sectionIndex: 1,
    sectionName: '01 // ROOFTOP WARMUP',
  });
  collision.addHintZone({
    minX: -8, minY: -1, minZ: -26.5, maxX: 8, maxY: 5, maxZ: -19,
    text: 'HOLD CTRL OR C WHILE RUNNING TO SLIDE UNDER DUCTS',
    sectionIndex: 1,
    sectionName: '01 // ROOFTOP WARMUP',
  });
  collision.addHintZone({
    minX: -8, minY: -1, minZ: -35, maxX: 8, maxY: 5, maxZ: -26.5,
    text: 'SPRINT + SPACE TO LEAP ACROSS ROOFTOPS',
    sectionIndex: 1,
    sectionName: '01 // ROOFTOP WARMUP',
  });

  // Checkpoint 1 (Start of Section 2)
  checkpoints.addCheckpoint(
    {
      index: 1,
      name: 'CHECKPOINT 01',
      sectionName: '02 // SKYLINE GAPS',
      spawnPos: new THREE.Vector3(0, 0.05, -49),
      spawnYaw: 0,
      triggerMin: new THREE.Vector3(-8, -1, -55),
      triggerMax: new THREE.Vector3(8, 5, -46),
      beaconPos: new THREE.Vector3(0, 0, -49),
    },
    group
  );

  // ============================================================================
  // SECTION 2: SKYLINE GAPS (z = -57 to -130.5)
  // ============================================================================
  // Takeoff deck extending to z = -66
  addBuilding(0, 0, -61.5, 14, 9, palette.facadeLight);
  addLaunchRamp(0, 0, -64.3, 4.8, 0.72, 3.4);

  // Gap 1: 6.5m (z = -66 to -72.5) -> Rooftop 2B (y = +0.5)
  addBuilding(0, 0.5, -80.5, 14, 16, palette.facadeGlass);
  addHvacUnit(-5.0, 0.5, -79, 2.2, 1.5, 2.6);
  addWindFlag(6.2, 0.5, -87);

  // Narrow skybridge (w = 4.4m, z = -88.5 to -101.5, y = 0.5)
  const bridge = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.65, 13),
    palette.rooftopWhite
  );
  bridge.position.set(0, 0.5 - 0.325, -95);
  bridge.castShadow = true;
  bridge.receiveShadow = true;
  group.add(bridge);
  collision.addBox(0, 0.5 - 0.325, -95, 4.4, 0.65, 13, 'solid', 'concrete');
  addRailingZ(-2.1, 0.5, -89, -101);
  // Red takeoff strip at end of bridge
  addLaunchRamp(0, 0.5, -100.1, 4.0, 0.45, 2.8);

  // Gap 2: 7.0m (z = -101.5 to -108.5) with drop to y = -0.5 -> Rooftop 2C
  addBuilding(2, -0.5, -116, 15, 15, palette.facadeOrangeBand);
  addFloorGrate(2, -0.5, -113, 3.2, 2.4);
  addLaunchRamp(2, -0.5, -122.0, 4.8, 0.6, 3.0);

  // Gap 3: 6.5m (z = -123.5 to -130) -> Section 3 Rooftop
  collision.addHintZone({
    minX: -8, minY: -3, minZ: -129, maxX: 12, maxY: 6, maxZ: -55,
    text: 'MAINTAIN SPRINT MOMENTUM ACROSS THE ROOFTOP GAPS',
    sectionIndex: 2,
    sectionName: '02 // SKYLINE GAPS',
  });

  // ============================================================================
  // SECTION 3: DUCT RUN — SLIDING CHALLENGE (z = -130 to -194, x = 2, y = -0.5)
  // ============================================================================
  addBuilding(2, -0.5, -162, 16, 64, palette.facadeLight);
  addFloorGrate(2, -0.5, -141, 4.2, 2.6);
  addHvacUnit(-4.0, -0.5, -138, 2.4, 2.0, 3.0);
  addHvacUnit(8.2, -0.5, -154, 2.4, 2.0, 3.2);
  addWindFlag(-5.2, -0.5, -191);
  addWindFlag(9.2, -0.5, -191);

  checkpoints.addCheckpoint(
    {
      index: 2,
      name: 'CHECKPOINT 02',
      sectionName: '03 // DUCT RUN',
      spawnPos: new THREE.Vector3(2, -0.45, -135),
      spawnYaw: 0,
      triggerMin: new THREE.Vector3(-6, -2, -140),
      triggerMax: new THREE.Vector3(10, 4, -131),
      beaconPos: new THREE.Vector3(2, -0.5, -135),
    },
    group
  );

  // Chained slide ducts + mid vault barrier for athletic rhythm
  addSlideDuct(2, -0.5, -148, 11.0, 4.0, 1.28);
  addVaultBarrier(2, -0.5, -159.5, 6.4);
  addSlideDuct(2, -0.5, -170, 11.0, 4.8, 1.28);
  addSlideDuct(2, -0.5, -182, 11.0, 4.2, 1.28);
  addLaunchRamp(2, -0.5, -192.2, 5.2, 0.65, 3.4);

  collision.addHintZone({
    minX: -6, minY: -2, minZ: -194, maxX: 10, maxY: 5, maxZ: -140,
    text: 'CHAIN SLIDES (CTRL / C) AND VAULTS (E) TO KEEP SPEED',
    sectionIndex: 3,
    sectionName: '03 // DUCT RUN',
  });

  // Gap: 5.5m (z = -194 to -199.5) -> Section 4 Entry Rooftop
  addBuilding(2, -0.5, -207, 15, 15, palette.facadeBlueBand);

  checkpoints.addCheckpoint(
    {
      index: 3,
      name: 'CHECKPOINT 03',
      sectionName: '04 // VERTICAL TRAVERSE',
      spawnPos: new THREE.Vector3(2, -0.45, -204),
      spawnYaw: 0,
      triggerMin: new THREE.Vector3(-6, -2, -210),
      triggerMax: new THREE.Vector3(10, 4, -200),
      beaconPos: new THREE.Vector3(2, -0.5, -204),
    },
    group
  );

  // ============================================================================
  // SECTION 4: VERTICAL TRAVERSE — WALL RUNS (z = -214.5 to -272)
  // ============================================================================
  // Right-side wall run across 13.0m gap (z = -214.5 to -227.5)
  addWallRunPanel(6.2, -1.2, -221, 0.7, 5.6, 15.5);

  // Mid landing rooftop (z = -227.5 to -241.5)
  addBuilding(2, -0.5, -234.5, 11, 14, palette.facadeLight);
  addFloorGrate(2, -0.5, -234.5, 3.0, 3.0);

  // Left-side wall run across 13.0m gap (z = -241.5 to -254.5)
  addWallRunPanel(-2.2, -1.2, -248, 0.7, 5.6, 15.5);

  // Landing rooftop (z = -254.5 to -272)
  addBuilding(2, -0.5, -263.25, 16, 17.5, palette.facadeGlass);
  addWindFlag(9.2, -0.5, -257);

  collision.addHintZone({
    minX: -6, minY: -3, minZ: -256, maxX: 10, maxY: 6, maxZ: -208,
    text: 'SPRINT & JUMP ALONGSIDE THE RED WALL TO WALL-RUN — SPACE TO WALL-JUMP',
    sectionIndex: 4,
    sectionName: '04 // VERTICAL TRAVERSE',
  });

  checkpoints.addCheckpoint(
    {
      index: 4,
      name: 'CHECKPOINT 04',
      sectionName: '05 // APEX GAUNTLET',
      spawnPos: new THREE.Vector3(2, -0.45, -263),
      spawnYaw: 0,
      triggerMin: new THREE.Vector3(-6, -2, -269),
      triggerMax: new THREE.Vector3(10, 4, -257),
      beaconPos: new THREE.Vector3(2, -0.5, -263),
    },
    group
  );

  // ============================================================================
  // SECTION 5: APEX GAUNTLET — COMBO + ZIPLINE (z = -272 to -374)
  // ============================================================================
  // Gauntlet deck (z = -272 to -290)
  addBuilding(2, -0.5, -281, 15, 18, palette.facadeLight);
  addVaultBarrier(2, -0.5, -276.5, 6.2);
  addSlideDuct(2, -0.5, -284.5, 10.6, 3.6, 1.28);

  // Right wall-run over 12.5m gap (z = -290 to -302.5)
  addWallRunPanel(6.2, -1.2, -296.25, 0.7, 5.6, 15.0);

  // Zipline launch rooftop (z = -302.5 to -322)
  addBuilding(2, -0.5, -312.25, 15, 19.5, palette.facadeOrangeBand);
  addFloorGrate(2, -0.5, -314.5, 3.2, 2.6);
  addLatticeTower(-1.2, -0.5, -318.8, 6.8);
  addLaunchRamp(2, -0.5, -319.6, 4.4, 0.85, 4.2);
  addWindFlag(8.6, -0.5, -320);

  // Crimson zipline cable across 34m skyline canyon!
  const zipStart = new THREE.Vector3(2, 2.75, -320.2);
  const zipEnd = new THREE.Vector3(2, -4.6, -356.2);
  collision.addZipline(zipStart, zipEnd, 17.5);

  // Visual cable cylinder connecting lattice tower anchor down to landing pylon
  const anchorTop = new THREE.Vector3(-0.6, 5.6, -318.8);
  const cableDir = new THREE.Vector3().subVectors(zipEnd, zipStart);
  const cableLen = cableDir.length();
  const cableMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, cableLen, 8),
    palette.redPipe
  );
  cableMesh.position.lerpVectors(zipStart, zipEnd, 0.5);
  cableMesh.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    cableDir.clone().normalize()
  );
  group.add(cableMesh);

  // Short anchor strut from lattice tower to zipStart
  const strutDir = new THREE.Vector3().subVectors(zipStart, anchorTop);
  const anchorStrut = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, strutDir.length(), 8),
    palette.redPipe
  );
  anchorStrut.position.lerpVectors(anchorTop, zipStart, 0.5);
  anchorStrut.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    strutDir.clone().normalize()
  );
  group.add(anchorStrut);

  // Receiving pylon on Section 6 rooftop
  const recvPylon = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.18, 3.2, 10),
    palette.redAccent
  );
  recvPylon.position.set(2, -7.5 + 1.6, -356.6);
  recvPylon.castShadow = true;
  group.add(recvPylon);

  collision.addHintZone({
    minX: -6, minY: -2, minZ: -324, maxX: 10, maxY: 6, maxZ: -306,
    text: 'RUN THE RED RAMP AND JUMP OR PRESS E TO GRAB THE CABLE',
    sectionIndex: 5,
    sectionName: '05 // APEX GAUNTLET',
  });

  // ============================================================================
  // SECTION 6: FINAL SPRINT (z = -352 to -452, y = -7.5 -> -6.0)
  // ============================================================================
  addBuilding(2, -7.5, -363, 18, 22, palette.facadeLight);
  addFloorGrate(2, -7.5, -360, 4.0, 2.4);
  addLaunchRamp(2, -7.5, -372.2, 5.4, 0.72, 3.4);

  checkpoints.addCheckpoint(
    {
      index: 5,
      name: 'CHECKPOINT 05',
      sectionName: '06 // FINAL SPRINT',
      spawnPos: new THREE.Vector3(2, -7.45, -364),
      spawnYaw: 0,
      triggerMin: new THREE.Vector3(-7, -9, -369),
      triggerMax: new THREE.Vector3(11, -2, -354),
      beaconPos: new THREE.Vector3(2, -7.5, -364),
    },
    group
  );

  // Gap: 6.5m (z = -374 to -380.5) -> Rooftop 6A (y = -7.0)
  addBuilding(2, -7.0, -387.75, 14, 14.5, palette.facadeBlueBand);
  addVaultBarrier(2, -7.0, -388.5, 6.4);

  // Gap: 6.5m (z = -395 to -401.5) -> Rooftop 6B (y = -6.5)
  addBuilding(2, -6.5, -408.75, 14, 14.5, palette.facadeLight);
  addSlideDuct(2, -6.5, -408, 10.6, 3.6, 1.28);
  addLaunchRamp(2, -6.5, -414.3, 5.2, 0.75, 3.4);

  // Gap: 7.0m (z = -416 to -423) -> Final Plaza Rooftop (y = -6.0)
  addBuilding(2, -6.0, -437.5, 18, 29, palette.facadeGlass);
  addWindFlag(-6.2, -6.0, -427);
  addWindFlag(10.2, -6.0, -427);
  addWindFlag(-6.2, -6.0, -445);
  addWindFlag(10.2, -6.0, -445);

  collision.addHintZone({
    minX: -8, minY: -9, minZ: -450, maxX: 12, maxY: 2, maxZ: -366,
    text: 'FINAL SPRINT — CROSS THE RED FINISH BEACON',
    sectionIndex: 6,
    sectionName: '06 // FINAL SPRINT',
  });

  // Finish Line Zone at (2, -6.0, -442)
  checkpoints.setFinishZone(
    {
      min: new THREE.Vector3(-2.5, -7.0, -445.5),
      max: new THREE.Vector3(6.5, 1.0, -439.0),
      beaconPos: new THREE.Vector3(2, -6.0, -442.0),
    },
    group
  );

  // Fall respawn threshold comfortably below lowest rooftop (-7.5)
  checkpoints.fallY = -28;

  // Clearance corridor so background skyline never intersects the playable course
  const clearanceZones: CityClearanceBox[] = [
    { minX: -16, maxX: 20, minZ: -468, maxZ: 18 },
  ];

  return {
    group,
    collision,
    checkpoints,
    clearanceZones,
    animatedFlags,
    totalSections: 6,
  };
}
