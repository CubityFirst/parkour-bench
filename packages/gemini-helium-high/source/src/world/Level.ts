import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { MaterialLibrary } from './Materials';

export interface LevelBuildResult {
  world: CollisionWorld;
  group: THREE.Group;
  startSpawn: THREE.Vector3;
  startYaw: number;
  finishSpinners: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Builds the complete 6-section Mirror's Edge-inspired rooftop parkour course.
 * Every jump gap, vent clearance, vault height, wall-run panel, and zipline cable
 * is calibrated directly to PlayerPhysics constants.
 *
 * Total forward path: z = 0 to z = -714 (~714m), target completion 60–120s.
 */
export function buildLevel(mats: MaterialLibrary): LevelBuildResult {
  const world = new CollisionWorld();
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const finishSpinners: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  /** Add a rooftop building block whose top walkable surface is at `topY` */
  const addRooftop = (
    id: string,
    cx: number,
    topY: number,
    zFront: number, // larger Z (closer to start)
    zBack: number,  // smaller Z (further forward)
    width: number,
    options?: {
      depth?: number;
      parapets?: { front?: boolean; back?: boolean; left?: boolean; right?: boolean };
      redFrontEdge?: boolean;
      redBackEdge?: boolean;
      officeBody?: boolean;
    },
  ) => {
    const length = zFront - zBack;
    const cz = (zFront + zBack) * 0.5;
    const depth = options?.depth ?? 52;

    // Collision solid spans from bottom up to topY
    world.addBoxMinMax(
      id,
      cx - width * 0.5,
      topY - depth,
      zBack,
      cx + width * 0.5,
      topY,
      zFront,
    );

    // Top white concrete slab (0.9m thick)
    const slabGeo = trackGeo(new THREE.BoxGeometry(width, 0.9, length));
    // Scale UVs roughly to world meters so concrete tiles feel consistent
    const uvAttr = slabGeo.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uvAttr.count; i++) {
      const u = uvAttr.getX(i);
      const v = uvAttr.getY(i);
      uvAttr.setXY(i, u * (width / 6), v * (length / 6));
    }
    const slab = new THREE.Mesh(slabGeo, mats.rooftopWhite);
    slab.position.set(cx, topY - 0.45, cz);
    slab.receiveShadow = true;
    slab.castShadow = true;
    group.add(slab);

    // Building facade body below slab
    const bodyH = depth - 0.9;
    const bodyGeo = trackGeo(new THREE.BoxGeometry(width - 0.4, bodyH, length - 0.4));
    const body = new THREE.Mesh(
      bodyGeo,
      options?.officeBody === false ? mats.buildingConcrete : mats.officeNeutral,
    );
    body.position.set(cx, topY - 0.9 - bodyH * 0.5, cz);
    body.receiveShadow = true;
    group.add(body);

    // Dark crisp coping trim around edges (matching ref-2-rooftop.png)
    const copingGeoX = trackGeo(new THREE.BoxGeometry(width + 0.3, 0.22, 0.35));
    const copingGeoZ = trackGeo(new THREE.BoxGeometry(0.35, 0.22, length + 0.3));

    const frontCoping = new THREE.Mesh(copingGeoX, options?.redFrontEdge ? mats.runnerRed : mats.parapetDark);
    frontCoping.position.set(cx, topY + 0.04, zFront - 0.12);
    frontCoping.receiveShadow = true;
    group.add(frontCoping);

    const backCoping = new THREE.Mesh(copingGeoX, options?.redBackEdge ? mats.runnerRed : mats.parapetDark);
    backCoping.position.set(cx, topY + 0.04, zBack + 0.12);
    backCoping.receiveShadow = true;
    group.add(backCoping);

    const leftCoping = new THREE.Mesh(copingGeoZ, mats.parapetDark);
    leftCoping.position.set(cx - width * 0.5 + 0.12, topY + 0.04, cz);
    leftCoping.receiveShadow = true;
    group.add(leftCoping);

    const rightCoping = new THREE.Mesh(copingGeoZ, mats.parapetDark);
    rightCoping.position.set(cx + width * 0.5 - 0.12, topY + 0.04, cz);
    rightCoping.receiveShadow = true;
    group.add(rightCoping);

    // Optional architectural low side parapets (purely framing / railing style)
    if (options?.parapets?.left) {
      const pGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.95, length));
      const p = new THREE.Mesh(pGeo, mats.rooftopTrim);
      p.position.set(cx - width * 0.5 + 0.22, topY + 0.475, cz);
      p.castShadow = true;
      p.receiveShadow = true;
      group.add(p);
      world.addBox(id + '_pL', cx - width * 0.5 + 0.22, topY + 0.475, cz, 0.45, 0.95, length, { noMantle: true });
    }
    if (options?.parapets?.right) {
      const pGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.95, length));
      const p = new THREE.Mesh(pGeo, mats.rooftopTrim);
      p.position.set(cx + width * 0.5 - 0.22, topY + 0.475, cz);
      p.castShadow = true;
      p.receiveShadow = true;
      group.add(p);
      world.addBox(id + '_pR', cx + width * 0.5 - 0.22, topY + 0.475, cz, 0.45, 0.95, length, { noMantle: true });
    }
  };

  /** Add thin bridge/catwalk deck with crisp steel side railings */
  const addBridge = (
    id: string,
    cx: number,
    topY: number,
    zFront: number,
    zBack: number,
    width: number,
    redTrim = true,
  ) => {
    const length = zFront - zBack;
    const cz = (zFront + zBack) * 0.5;
    world.addBoxMinMax(id, cx - width * 0.5, topY - 0.55, zBack, cx + width * 0.5, topY, zFront);

    const deckGeo = trackGeo(new THREE.BoxGeometry(width, 0.55, length));
    const deck = new THREE.Mesh(deckGeo, mats.rooftopWhite);
    deck.position.set(cx, topY - 0.275, cz);
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Underside steel I-beam girders
    const beamGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.4, length));
    for (const s of [-1, 1]) {
      const beam = new THREE.Mesh(beamGeo, redTrim ? mats.runnerRed : mats.metalDark);
      beam.position.set(cx + s * (width * 0.5 - 0.16), topY - 0.36, cz);
      group.add(beam);

      // Clean thin tubular handrails
      const railGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.08, length));
      const topRail = new THREE.Mesh(railGeo, mats.railing);
      topRail.position.set(cx + s * (width * 0.5 - 0.08), topY + 0.95, cz);
      group.add(topRail);

      const postGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.95, 0.08));
      for (let pz = zBack + 0.4; pz <= zFront - 0.2; pz += 3.2) {
        const post = new THREE.Mesh(postGeo, mats.railing);
        post.position.set(cx + s * (width * 0.5 - 0.08), topY + 0.475, pz);
        group.add(post);
      }
    }
  };

  /** Add flat dark industrial skylight/grate embedded on a rooftop (ref-2-rooftop.png signature detail!) */
  const addSkylightGrate = (cx: number, topY: number, cz: number, w: number, l: number) => {
    const gGeo = trackGeo(new THREE.BoxGeometry(w, 0.08, l));
    const grate = new THREE.Mesh(gGeo, mats.grate);
    grate.position.set(cx, topY + 0.04, cz);
    grate.receiveShadow = true;
    group.add(grate);
  };

  /** Add vibrant red directional chevron strip painted on rooftop */
  const addChevronStrip = (cx: number, topY: number, cz: number, w: number, l: number) => {
    const sGeo = trackGeo(new THREE.PlaneGeometry(w, l));
    sGeo.rotateX(-Math.PI * 0.5);
    const strip = new THREE.Mesh(sGeo, mats.chevronStrip);
    strip.position.set(cx, topY + 0.025, cz);
    strip.receiveShadow = true;
    group.add(strip);
  };

  /** Add a vaultable low red obstacle (AC duct bar / pipe rack) */
  const addVaultBarrier = (
    id: string,
    cx: number,
    floorY: number,
    cz: number,
    width = 4.8,
    height = 1.05,
    depth = 0.78,
  ) => {
    world.addBox(id, cx, floorY + height * 0.5, cz, width, height, depth, { vaultable: true });

    const bodyGeo = trackGeo(new THREE.BoxGeometry(width, height - 0.14, depth));
    const body = new THREE.Mesh(bodyGeo, mats.rooftopTrim);
    body.position.set(cx, floorY + (height - 0.14) * 0.5, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Bright red top cap so Runner Vision screams "VAULT ME"
    const capGeo = trackGeo(new THREE.BoxGeometry(width + 0.12, 0.18, depth + 0.12));
    const cap = new THREE.Mesh(capGeo, mats.runnerRed);
    cap.position.set(cx, floorY + height - 0.07, cz);
    cap.castShadow = true;
    group.add(cap);

    // Two side support feet
    const footGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.25, depth + 0.25));
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(footGeo, mats.metalDark);
      foot.position.set(cx + s * (width * 0.5 - 0.25), floorY + 0.125, cz);
      group.add(foot);
    }
  };

  /** Add a low overhead red ventilation duct that requires sliding underneath (1.35m clearance) */
  const addSlideDuct = (
    id: string,
    cx: number,
    floorY: number,
    cz: number,
    width: number,
    depth: number,
    clearance = 1.32,
  ) => {
    const ductH = 1.45;
    // Solid collision box blocks standing (1.80m) players while letting sliding (0.85m) players pass cleanly!
    world.addBox(id, cx, floorY + clearance + ductH * 0.5, cz, width, ductH, depth, { noMantle: true });

    const ductGeo = trackGeo(new THREE.BoxGeometry(width, ductH, depth));
    const duct = new THREE.Mesh(ductGeo, mats.runnerRed);
    duct.position.set(cx, floorY + clearance + ductH * 0.5, cz);
    duct.castShadow = true;
    duct.receiveShadow = true;
    group.add(duct);

    // Crisp metallic flange ribs along the duct
    const ribGeo = trackGeo(new THREE.BoxGeometry(width + 0.18, ductH + 0.14, 0.18));
    const ribCount = Math.max(2, Math.round(depth / 2.2));
    for (let i = 0; i <= ribCount; i++) {
      const rz = cz - depth * 0.5 + (depth / ribCount) * i;
      const rib = new THREE.Mesh(ribGeo, mats.metalLight);
      rib.position.set(cx, floorY + clearance + ductH * 0.5, rz);
      group.add(rib);
    }

    // Side steel support legs sitting OUTSIDE the slide lane
    const legGeo = trackGeo(new THREE.BoxGeometry(0.45, clearance + ductH, 0.45));
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const leg = new THREE.Mesh(legGeo, mats.metalDark);
        leg.position.set(cx + sx * (width * 0.5 + 0.1), floorY + (clearance + ductH) * 0.5, cz + sz * (depth * 0.5 - 0.35));
        leg.castShadow = true;
        group.add(leg);
        world.addBox(
          `${id}_leg_${sx}_${sz}`,
          cx + sx * (width * 0.5 + 0.1),
          floorY + (clearance + ductH) * 0.5,
          cz + sz * (depth * 0.5 - 0.35),
          0.45,
          clearance + ductH,
          0.45,
          { noMantle: true },
        );
      }
    }

    // Subtle white stripe along bottom lip for instant depth readability
    const stripeGeo = trackGeo(new THREE.BoxGeometry(width + 0.08, 0.12, 0.14));
    const frontStripe = new THREE.Mesh(stripeGeo, mats.rooftopWhite);
    frontStripe.position.set(cx, floorY + clearance + 0.06, cz + depth * 0.5 + 0.02);
    group.add(frontStripe);
  };

  /** Add decorative rooftop HVAC unit (solid obstacle off center line) */
  const addHvacProp = (id: string, cx: number, floorY: number, cz: number, w = 2.6, h = 1.6, d = 2.2) => {
    world.addBox(id, cx, floorY + h * 0.5, cz, w, h, d);
    const geo = trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mats.metalLight);
    mesh.position.set(cx, floorY + h * 0.5, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const louverGeo = trackGeo(new THREE.BoxGeometry(w * 0.65, h * 0.55, 0.08));
    const louver = new THREE.Mesh(louverGeo, mats.metalDark);
    louver.position.set(cx, floorY + h * 0.52, cz + d * 0.5 + 0.03);
    group.add(louver);
  };

  /** Add sloped ramp connecting (zStart, yStart) to (zEnd, yEnd) along Z */
  const addRamp = (
    id: string,
    cx: number,
    width: number,
    zStart: number,
    yStart: number,
    zEnd: number,
    yEnd: number,
    isRed = false,
  ) => {
    world.addRamp({
      id,
      minX: cx - width * 0.5,
      maxX: cx + width * 0.5,
      zStart,
      zEnd,
      yStart,
      yEnd,
      thickness: 0.4,
    });

    const dz = zEnd - zStart;
    const dy = yEnd - yStart;
    const len = Math.hypot(dz, dy);
    const pitch = Math.atan2(dy, -dz); // positive pitch tilts up toward -Z

    const geo = trackGeo(new THREE.BoxGeometry(width, 0.28, len));
    const mesh = new THREE.Mesh(geo, isRed ? mats.runnerRed : mats.rooftopWhite);
    mesh.position.set(cx, (yStart + yEnd) * 0.5 - 0.14, (zStart + zEnd) * 0.5);
    mesh.rotation.x = pitch;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  /** Add vertical red wall-run billboard panel */
  const addWallRunPanel = (
    id: string,
    side: 'right' | 'left',
    faceX: number, // world X of runnable inner surface facing player
    centerY: number,
    zFront: number,
    zBack: number,
    height = 5.4,
  ) => {
    const length = zFront - zBack;
    const cz = (zFront + zBack) * 0.5;
    const thickness = 0.7;
    const cx = side === 'right' ? faceX + thickness * 0.5 : faceX - thickness * 0.5;
    const wallNormal = new THREE.Vector3(side === 'right' ? -1 : 1, 0, 0);

    world.addBox(id, cx, centerY, cz, thickness, height, length, {
      isWallRun: true,
      wallNormal,
      noMantle: true,
    });

    const panelGeo = trackGeo(new THREE.BoxGeometry(thickness, height, length));
    const panelMat = side === 'right' ? mats.wallRunRight : mats.wallRunLeft;
    const mesh = new THREE.Mesh(panelGeo, [
      side === 'left' ? panelMat : mats.runnerRed,  // +X face
      side === 'right' ? panelMat : mats.runnerRed, // -X face
      mats.rooftopWhite,                            // +Y
      mats.metalDark,                               // -Y
      mats.runnerRed,                               // +Z
      mats.runnerRed,                               // -Z
    ]);
    mesh.position.set(cx, centerY, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Structural truss struts anchored into side frame
    const strutGeo = trackGeo(new THREE.BoxGeometry(0.45, height + 2.4, 0.45));
    for (const sz of [zFront - 1.2, cz, zBack + 1.2]) {
      const strut = new THREE.Mesh(strutGeo, mats.metalDark);
      strut.position.set(cx + (side === 'right' ? 0.5 : -0.5), centerY - 1.0, sz);
      group.add(strut);
    }
  };

  /**
   * Build the signature Mirror's Edge-style RED LATTICE ZIPLINE TOWER + electrical box +
   * curved red launch ramp + diagonal red cable (directly inspired by ref-2-rooftop.png & ref-1-zipline.png!)
   */
  const addZiplineSetup = (
    id: string,
    x: number,
    launchFloorY: number,
    launchEdgeZ: number,
    landFloorY: number,
    landZ: number,
  ) => {
    const startCable = new THREE.Vector3(x, launchFloorY + 3.55, launchEdgeZ - 0.2);
    const endCable = new THREE.Vector3(x, landFloorY + 3.1, landZ + 1.8);

    world.addZipline({
      id,
      start: startCable,
      end: endCable,
      launchSpeed: 13.5,
      maxSpeed: 22.0,
      captureRadius: 3.1,
      exitForwardBoost: new THREE.Vector3(0, 3.2, -13.5),
    });

    // Build curved red launch ramp leading straight to the edge (like ref-2-rooftop.png)
    addRamp(id + '_ramp', x, 3.2, launchEdgeZ + 6.4, launchFloorY, launchEdgeZ + 0.1, launchFloorY + 1.35, true);

    // Dark industrial floor grate skylight directly before the red ramp (ref-2-rooftop.png!)
    addSkylightGrate(x, launchFloorY, launchEdgeZ + 9.4, 2.8, 3.8);

    // Red lattice truss launch tower right beside the red ramp (left side, just like ref-2!)
    const towerX = x - 2.35;
    const towerZ = launchEdgeZ + 1.4;
    const towerH = 6.2;

    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.16, 1.9)), mats.runnerRed);
    basePlate.position.set(towerX, launchFloorY + 0.08, towerZ);
    basePlate.castShadow = true;
    basePlate.receiveShadow = true;
    group.add(basePlate);

    const legGeo = trackGeo(new THREE.BoxGeometry(0.18, towerH, 0.18));
    for (const sx of [-0.62, 0.62]) {
      for (const sz of [-0.62, 0.62]) {
        const leg = new THREE.Mesh(legGeo, mats.runnerRed);
        leg.position.set(towerX + sx, launchFloorY + towerH * 0.5, towerZ + sz);
        leg.castShadow = true;
        group.add(leg);
      }
    }

    // Horizontal cross-braces
    const braceGeoX = trackGeo(new THREE.BoxGeometry(1.35, 0.14, 0.14));
    const braceGeoZ = trackGeo(new THREE.BoxGeometry(0.14, 0.14, 1.35));
    for (let y = 1.6; y <= towerH - 0.5; y += 1.6) {
      for (const s of [-0.62, 0.62]) {
        const bx = new THREE.Mesh(braceGeoX, mats.runnerRed);
        bx.position.set(towerX, launchFloorY + y, towerZ + s);
        group.add(bx);
        const bz = new THREE.Mesh(braceGeoZ, mats.runnerRed);
        bz.position.set(towerX + s, launchFloorY + y, towerZ);
        group.add(bz);
      }
    }

    // Red electrical cabinet box mounted on the tower (signature detail from ref-2-rooftop.png!)
    const cab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 1.35, 0.55)), mats.runnerRed);
    cab.position.set(towerX, launchFloorY + 2.05, towerZ + 0.72);
    cab.castShadow = true;
    group.add(cab);

    // Crossbar arm holding the cable centered over the launch ramp
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.8, 0.2, 0.2)), mats.runnerRed);
    arm.position.set(x - 1.15, startCable.y + 0.18, launchEdgeZ - 0.2);
    group.add(arm);

    // Receiver pylon on landing rooftop
    const landPylon = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 4.4, 0.42)), mats.runnerRed);
    landPylon.position.set(x - 1.8, landFloorY + 2.2, landZ + 1.8);
    landPylon.castShadow = true;
    group.add(landPylon);

    const landArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.18, 0.18)), mats.runnerRed);
    landArm.position.set(x - 0.85, endCable.y + 0.15, landZ + 1.8);
    group.add(landArm);

    // Crisp visible diagonal red cable stretching across the skyline!
    const cableDir = new THREE.Vector3().subVectors(endCable, startCable);
    const cableLen = cableDir.length();
    const cableGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.065, cableLen, 8));
    cableGeo.rotateX(Math.PI * 0.5);
    const cable = new THREE.Mesh(cableGeo, mats.ziplineCable);
    cable.position.copy(startCable).addScaledVector(cableDir, 0.5);
    cable.lookAt(endCable);
    cable.castShadow = true;
    group.add(cable);

    // Hint zone right on the ramp approach
    world.addHintZone(
      id + '_hint',
      new THREE.Vector3(x - 5.5, launchFloorY - 1, launchEdgeZ - 1),
      new THREE.Vector3(x + 5.5, launchFloorY + 5, launchEdgeZ + 12),
      'SPRINT RAMP & [E] / JUMP TO ZIPLINE',
    );
  };

  // =========================================================================
  // SECTION 1 — MOVEMENT TUTORIAL (z: 6 to -106, y: 40)
  // =========================================================================
  addRooftop('s1_start', 0, 40, 8, -34, 22, {
    parapets: { left: true, right: true },
    redBackEdge: true,
  });

  // Iconic Mirror's Edge red rooftop stairwell door behind the player spawn
  const startDoorHouse = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.5, 4.2, 4.5)), mats.rooftopWhite);
  startDoorHouse.position.set(0, 42.1, 6.2);
  startDoorHouse.castShadow = true;
  group.add(startDoorHouse);
  const startDoor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.1, 2.8, 0.2)), mats.runnerRed);
  startDoor.position.set(0, 41.4, 3.85);
  group.add(startDoor);
  world.addBox('s1_doorhouse', 0, 42.1, 6.2, 6.5, 4.2, 4.5, { noMantle: true });

  addChevronStrip(0, 40, -6, 2.4, 10);
  addSkylightGrate(-5.5, 40, -10, 3.6, 5.2);
  addSkylightGrate(5.5, 40, -24, 3.6, 5.2);
  addHvacProp('s1_hvac_l', -7.2, 40, -20, 2.8, 1.8, 2.4);
  addHvacProp('s1_hvac_r', 7.2, 40, -12, 2.8, 1.8, 2.4);

  // Tutorial Vault obstacle
  addVaultBarrier('s1_vault', 0, 40, -17, 6.4, 1.05, 0.8);
  world.addHintZone(
    'hint_start',
    new THREE.Vector3(-8, 39, -11),
    new THREE.Vector3(8, 44, 4),
    'HOLD [SHIFT] TO SPRINT  ·  [WASD] MOVE',
  );
  world.addHintZone(
    'hint_vault',
    new THREE.Vector3(-7, 39, -20),
    new THREE.Vector3(7, 44, -12),
    'PRESS [E] TO VAULT  ·  OR [SPACE] TO JUMP',
  );
  world.addHintZone(
    'hint_jump1',
    new THREE.Vector3(-8, 39, -35),
    new THREE.Vector3(8, 44, -27),
    'SPRINT + [SPACE] TO JUMP THE GAP',
  );

  // First short gap: 5.5m (z: -34 to -39.5)
  addRooftop('s1_roof2', 0, 40, -39.5, -68, 18, {
    redFrontEdge: true,
    redBackEdge: true,
  });
  addChevronStrip(0, 40, -44.5, 2.2, 6);
  addSlideDuct('s1_duct', 0, 40, -54, 7.6, 4.6, 1.32);
  addSkylightGrate(0, 40, -61.5, 3.2, 4.0);
  world.addHintZone(
    'hint_slide',
    new THREE.Vector3(-7, 39, -56),
    new THREE.Vector3(7, 44, -46),
    'HOLD [CTRL] OR [C] TO SLIDE UNDERNEATH',
  );

  // Step-up gap: 5.0m (z: -68 to -73), +0.5m elevation
  addRooftop('s1_roof3', 0, 40.5, -73, -92, 16, {
    redFrontEdge: true,
  });
  addHvacProp('s1_hvac3', 5.2, 40.5, -82, 2.6, 1.7, 2.4);

  // Crisp steel catwalk bridge leading to Checkpoint 1
  addBridge('s1_bridge', 0, 40.5, -92, -106, 3.8, true);

  // =========================================================================
  // SECTION 2 — ROOFTOP JUMPS + FIRST SIGNATURE ZIPLINE (z: -106 to -252)
  // =========================================================================
  addRooftop('s2_a', 0, 40.5, -106, -124, 18, { redBackEdge: true });
  world.addCheckpoint({
    index: 1,
    name: '02 // ROOFTOP JUMPS',
    position: new THREE.Vector3(0, 40.5, -111),
    yaw: 0,
    triggerMin: new THREE.Vector3(-7, 39.5, -114),
    triggerMax: new THREE.Vector3(7, 44.5, -107),
  });
  addVaultBarrier('s2_vault_a', 0, 40.5, -118, 5.6, 1.0, 0.78);

  // Gap 1: 5.8m, slight right shift
  addRooftop('s2_b', 2.8, 41.2, -129.8, -149, 15, { redFrontEdge: true, redBackEdge: true });
  addSkylightGrate(2.8, 41.2, -138, 3.6, 4.4);
  addHvacProp('s2_hvac_b', 7.2, 41.2, -142, 2.4, 1.6, 2.4);

  // Gap 2: 6.2m, shift back left
  addRooftop('s2_c', -2.4, 41.8, -155.2, -176, 15.5, { redFrontEdge: true, redBackEdge: true });
  addVaultBarrier('s2_vault_c', -2.4, 41.8, -166, 6.0, 1.05, 0.8);
  addChevronStrip(-2.4, 41.8, -171.5, 2.2, 6);

  // Gap 3: 6.6m, exhilarating drop -0.6m back to center deck
  addRooftop('s2_d', 0, 41.2, -182.6, -204, 18, { redFrontEdge: true, redBackEdge: true });
  addSkylightGrate(-5.6, 41.2, -193, 3.4, 4.8);
  addSkylightGrate(5.6, 41.2, -193, 3.4, 4.8);

  // SIGNATURE ZIPLINE 1 (matches ref-2-rooftop.png & ref-1-zipline.png!)
  addZiplineSetup('zip_1', 0, 41.2, -204, 36.0, -248);

  // =========================================================================
  // SECTION 3 — SLIDING CHALLENGE (z: -246 to -356, y: 36.0 → 35.0)
  // =========================================================================
  addRooftop('s3_a', 0, 36.0, -244, -278, 19, { redFrontEdge: true, redBackEdge: true });
  world.addCheckpoint({
    index: 2,
    name: '03 // SLIDING CHALLENGE',
    position: new THREE.Vector3(0, 36.0, -254),
    yaw: 0,
    triggerMin: new THREE.Vector3(-8.5, 35.0, -260),
    triggerMax: new THREE.Vector3(8.5, 42.0, -246),
  });
  addSlideDuct('s3_duct1', 0, 36.0, -266, 8.2, 4.8, 1.32);

  // Vault into downward speed boost ramp straight into Duct 2
  addRooftop('s3_b', 0, 35.0, -283.5, -310, 18, { redFrontEdge: true, redBackEdge: true });
  addChevronStrip(0, 35.0, -286.5, 2.2, 5.0);
  addSlideDuct('s3_duct2', 0, 35.0, -295, 8.6, 5.6, 1.30);
  addSkylightGrate(-5.8, 35.0, -295, 2.4, 6.0);
  addSkylightGrate(5.8, 35.0, -295, 2.4, 6.0);
  addVaultBarrier('s3_vault_mid', 0, 35.0, -304, 6.4, 1.0, 0.78);

  // Gap 5.5m → third high-speed slide alley
  addRooftop('s3_c', 0, 35.0, -315.5, -338, 16, { redFrontEdge: true, redBackEdge: true });
  addSlideDuct('s3_duct3', 0, 35.0, -325, 8.0, 5.8, 1.30);
  addSkylightGrate(0, 35.0, -333, 3.0, 4.2);

  // Gap 5.5m → Checkpoint 3 terrace
  addRooftop('s3_end', 0, 35.0, -343.5, -366, 18, { redFrontEdge: true });

  // =========================================================================
  // SECTION 4 — WALL RUN (z: -366 to -476, y: 35.0 → 34.5)
  // =========================================================================
  world.addCheckpoint({
    index: 3,
    name: '04 // WALL RUN',
    position: new THREE.Vector3(0, 35.0, -349),
    yaw: 0,
    triggerMin: new THREE.Vector3(-8, 34.0, -354),
    triggerMax: new THREE.Vector3(8, 39.5, -344),
  });
  world.addHintZone(
    'hint_wall_r',
    new THREE.Vector3(-5, 34, -372),
    new THREE.Vector3(8, 40, -356),
    'JUMP ALONG THE RED WALL TO WALL-RUN',
  );
  addChevronStrip(2.8, 35.0, -361, 1.8, 7.0);

  // Right-side wall run across 14.5m canyon (z: -366 to -380.5)
  addWallRunPanel('s4_wall1', 'right', 3.4, 37.8, -365.5, -383.5, 5.4);
  addRooftop('s4_mid1', 0, 35.0, -380.5, -402, 16, { redFrontEdge: true });
  addHvacProp('s4_hvac1', -5.4, 35.0, -391, 2.5, 1.7, 2.5);

  // Left-side wall run across 14.5m canyon (z: -402 to -416.5)
  addChevronStrip(-2.8, 35.0, -397, 1.8, 7.0);
  world.addHintZone(
    'hint_wall_l',
    new THREE.Vector3(-8, 34, -407),
    new THREE.Vector3(5, 40, -394),
    'LEFT WALL-RUN  ·  [SPACE] TO JUMP OFF',
  );
  addWallRunPanel('s4_wall2', 'left', -3.4, 37.8, -401.5, -419.5, 5.4);
  addRooftop('s4_mid2', 0, 35.0, -416.5, -432, 14, { redFrontEdge: true });

  // Double Wall-Run Transfer across 20m chasm! (Right wall -> Left wall)
  addChevronStrip(2.5, 35.0, -427.5, 1.6, 6.0);
  addWallRunPanel('s4_wall3_r', 'right', 3.0, 37.8, -431.5, -445.0, 5.4);
  addWallRunPanel('s4_wall3_l', 'left', -3.0, 38.0, -441.5, -455.0, 5.4);

  world.addHintZone(
    'hint_wall_combo',
    new THREE.Vector3(-6, 34, -446),
    new THREE.Vector3(6, 41, -430),
    'PRESS [SPACE] TO TRANSFER WALL-TO-WALL',
  );

  // Generous landing plaza for Checkpoint 4
  addRooftop('s4_end', 0, 34.5, -452.5, -486, 18, { redFrontEdge: true });

  // =========================================================================
  // SECTION 5 — PARKOUR COMBINATION (z: -486 to -598, y: 34.5 → 38.0 → 36.5)
  // =========================================================================
  world.addCheckpoint({
    index: 4,
    name: '05 // PARKOUR COMBINATION',
    position: new THREE.Vector3(0, 34.5, -462),
    yaw: 0,
    triggerMin: new THREE.Vector3(-8, 33.5, -467),
    triggerMax: new THREE.Vector3(8, 39.5, -454),
  });
  addSkylightGrate(0, 34.5, -470, 3.6, 4.4);
  addVaultBarrier('s5_vault1', 0, 34.5, -481, 6.2, 1.05, 0.8);

  // Jump 5.8m → Slide deck → Right wall-run
  addRooftop('s5_a', 0, 35.0, -491.8, -514, 16, { redFrontEdge: true, redBackEdge: true });
  addSlideDuct('s5_duct1', 0, 35.0, -502, 8.0, 4.8, 1.32);
  addChevronStrip(2.8, 35.0, -510.5, 1.6, 5.0);

  // Right wall run across 13.5m gap
  addWallRunPanel('s5_wall1', 'right', 3.4, 38.0, -513.5, -530.5, 5.4);
  addRooftop('s5_b', 0, 35.5, -527.5, -552, 16, { redFrontEdge: true });

  // Elevated concrete ramp up to high balcony deck
  addRamp('s5_ramp', 0, 5.6, -535, 35.5, -546, 38.0, true);
  addRooftop('s5_high', 0, 38.0, -546, -558, 12, { redBackEdge: true });
  addVaultBarrier('s5_vault2', 0, 38.0, -553, 5.6, 1.0, 0.78);

  // Left wall-run across 14m drop gap into Checkpoint 5 terrace
  addWallRunPanel('s5_wall2', 'left', -3.4, 40.0, -557.5, -575.0, 5.6);
  addRooftop('s5_end', 0, 36.5, -572.0, -602, 18, { redFrontEdge: true, redBackEdge: true });

  // =========================================================================
  // SECTION 6 — FINAL SPRINT, SKYLINE ZIPLINE & FINISH LINE (z: -602 to -736)
  // =========================================================================
  world.addCheckpoint({
    index: 5,
    name: '06 // FINAL SPRINT',
    position: new THREE.Vector3(0, 36.5, -581),
    yaw: 0,
    triggerMin: new THREE.Vector3(-8, 35.5, -586),
    triggerMax: new THREE.Vector3(8, 42.0, -573),
  });

  // FINALE ZIPLINE 2 (46m downhill glass-skyscraper canyon!)
  addZiplineSetup('zip_2', 0, 36.5, -602, 30.0, -648);

  // Landing boulevard rooftop
  addRooftop('s6_a', 0, 30.0, -644, -672, 20, { redFrontEdge: true, redBackEdge: true });
  addChevronStrip(0, 30.0, -658, 2.6, 14);
  addSkylightGrate(-6.0, 30.0, -660, 3.2, 5.0);
  addSkylightGrate(6.0, 30.0, -660, 3.2, 5.0);

  // Final sprint combo: jump → slide → vault → heroic finish leap!
  addRooftop('s6_b', 0, 30.0, -677.8, -694, 15, { redFrontEdge: true, redBackEdge: true });
  addSlideDuct('s6_duct', 0, 30.0, -684, 7.8, 4.2, 1.32);
  addVaultBarrier('s6_vault', 0, 30.0, -691.2, 6.2, 1.0, 0.78);

  // Grand Finish Plaza
  addRooftop('s6_finish_plaza', 0, 30.0, -700, -736, 26, {
    redFrontEdge: true,
    parapets: { left: true, right: true },
  });
  addChevronStrip(0, 30.0, -706, 3.2, 8.0);

  // Towering iconic red FINISH portal archway
  const finishZ = -714;
  const finishY = 30.0;
  const pillarGeo = trackGeo(new THREE.BoxGeometry(1.4, 9.5, 1.4));
  const leftPillar = new THREE.Mesh(pillarGeo, mats.runnerRed);
  leftPillar.position.set(-5.8, finishY + 4.75, finishZ);
  leftPillar.castShadow = true;
  group.add(leftPillar);

  const rightPillar = new THREE.Mesh(pillarGeo, mats.runnerRed);
  rightPillar.position.set(5.8, finishY + 4.75, finishZ);
  rightPillar.castShadow = true;
  group.add(rightPillar);

  const crossbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 2.2, 1.6)), mats.runnerRed);
  crossbar.position.set(0, finishY + 9.2, finishZ);
  crossbar.castShadow = true;
  group.add(crossbar);

  const bannerGeo = trackGeo(new THREE.PlaneGeometry(11.6, 2.1));
  const banner = new THREE.Mesh(bannerGeo, mats.finishBanner);
  banner.position.set(0, finishY + 9.2, finishZ + 0.85);
  group.add(banner);

  // Crisp red floor finish tape line
  const tape = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.8, 0.08, 1.2)), mats.runnerRedGlow);
  tape.position.set(0, finishY + 0.04, finishZ);
  group.add(tape);

  // Rotating floating diamond beacon above finish arch for unmistakable long-range sightline
  const beaconGeo = trackGeo(new THREE.OctahedronGeometry(1.1, 0));
  const beacon = new THREE.Mesh(beaconGeo, mats.runnerRedGlow);
  beacon.position.set(0, finishY + 13.0, finishZ);
  group.add(beacon);
  finishSpinners.push(beacon);

  // Tall glowing glass/red finish pylon rings
  const ringGeo = trackGeo(new THREE.TorusGeometry(2.1, 0.12, 8, 28));
  const ring = new THREE.Mesh(ringGeo, mats.checkpointActive);
  ring.position.set(0, finishY + 13.0, finishZ);
  group.add(ring);
  finishSpinners.push(ring);

  // Finish trigger volume
  world.finishZone = {
    min: new THREE.Vector3(-6.2, finishY - 1.0, finishZ - 2.2),
    max: new THREE.Vector3(6.2, finishY + 8.5, finishZ + 1.5),
  };

  return {
    world,
    group,
    startSpawn: new THREE.Vector3(0, 40.0, 0),
    startYaw: 0,
    finishSpinners,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
