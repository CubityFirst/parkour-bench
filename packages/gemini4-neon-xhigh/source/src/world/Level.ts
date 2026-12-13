import * as THREE from 'three';
import { CheckpointManager } from './Checkpoints';
import { ClearanceZone } from './CityGenerator';
import { CardinalDir, CollisionWorld } from './CollisionWorld';
import { WorldMaterialLibrary } from './Materials';

export interface LevelBuildResult {
  group: THREE.Group;
  clearanceZones: ClearanceZone[];
  update: (elapsedTime: number) => void;
  dispose: () => void;
}

interface RooftopOptions {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  openSides?: CardinalDir[]; // edges without parapet coping lips (e.g. jump/join edges)
  facadeMat?: THREE.Material;
  skylights?: Array<{ x: number; z: number; w?: number; d?: number }>;
}

/**
 * Constructs the complete six-section Mirror's Edge-inspired rooftop parkour course:
 *   Section 1 — Movement Tutorial (Sprint, Vault, Slide, Starter Jump)
 *   Section 2 — Rooftop Jumps (Springboard Ramp, Skybridge, Chasms)
 *   Section 3 — Sliding Challenge (Low Ducts, Vault-Slide Rhythm, Landing Slide)
 *   Section 4 — Wall Run (Left-Side & Right-Side Unjumpable Chasms)
 *   Section 5 — Parkour Combination (Sprint, Vault, Slide, Ramp/Mantle, Wall-Run)
 *   Section 6 — Final Sprint & Zipline Finale (Red Lattice Tower, Zipline, Final Leaps, Finish Arch)
 */
export function buildParkourLevel(
  collision: CollisionWorld,
  checkpoints: CheckpointManager,
  materials: WorldMaterialLibrary
): LevelBuildResult {
  const group = new THREE.Group();
  const clearanceZones: ClearanceZone[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const animatedBeacons: THREE.Mesh[] = [];

  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  /**
   * Creates a box mesh with world-scaled UV coordinates on its top face so concrete
   * tile seams stay crisp and consistent across rooftops of any size.
   */
  const createTiledBoxGeometry = (w: number, h: number, d: number, tileSize = 6.0): THREE.BoxGeometry => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv;
    const norm = geo.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(norm.getX(i));
      const ny = Math.abs(norm.getY(i));
      const u = uv.getX(i);
      const v = uv.getY(i);
      if (ny > 0.5) {
        uv.setXY(i, (u * w) / tileSize, (v * d) / tileSize);
      } else if (nx > 0.5) {
        uv.setXY(i, (u * d) / tileSize, (v * h) / tileSize);
      } else {
        uv.setXY(i, (u * w) / tileSize, (v * h) / tileSize);
      }
    }
    uv.needsUpdate = true;
    return track(geo);
  };

  const addVisualBox = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
    tiled = false
  ): THREE.Mesh => {
    const geo = tiled ? createTiledBoxGeometry(sx, sy, sz) : track(new THREE.BoxGeometry(sx, sy, sz));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);
    return mesh;
  };

  const addSolidBox = (
    id: string,
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    tags: Parameters<CollisionWorld['addBoxFromCenter']>[7] = {},
    castShadow = true,
    receiveShadow = true,
    tiled = false
  ): THREE.Mesh => {
    collision.addBoxFromCenter(id, cx, cy, cz, sx, sy, sz, tags);
    return addVisualBox(cx, cy, cz, sx, sy, sz, mat, castShadow, receiveShadow, tiled);
  };

  const registerClearance = (minX: number, maxX: number, minZ: number, maxZ: number, pad = 9.0): void => {
    clearanceZones.push({
      minX: minX - pad,
      maxX: maxX + pad,
      minZ: minZ - pad,
      maxZ: maxZ + pad,
    });
  };

  /**
   * Builds a full sunlit rooftop atop a tall downtown skyscraper with dark parapet coping
   * edges and optional dark-grid skylight grates (ref-2-rooftop.png).
   */
  const addRooftop = (opts: RooftopOptions): void => {
    const { id, minX, maxX, minZ, maxZ, topY, openSides = [], facadeMat, skylights = [] } = opts;
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    registerClearance(minX, maxX, minZ, maxZ, 9.5);

    // 1. Playable crisp white roof slab collider + mesh
    const slabH = 1.6;
    collision.addBox({
      id: `${id}_slab`,
      minX,
      maxX,
      minY: topY - slabH,
      maxY: topY,
      minZ,
      maxZ,
      tags: { solid: true, ledge: true },
    });
    addVisualBox(cx, topY - slabH * 0.5, cz, w, slabH, d, materials.rooftopWhite, false, true, true);

    // 2. Skyscraper tower shaft extending down to street level (-10)
    const shaftH = topY - slabH + 10;
    if (shaftH > 2) {
      addVisualBox(
        cx,
        topY - slabH - shaftH * 0.5,
        cz,
        w - 0.35,
        shaftH,
        d - 0.35,
        facadeMat ?? materials.facadeWhiteBanded,
        false,
        true,
        false
      );
    }

    // 3. Dark-slate architectural parapet coping trim along non-open rooftop edges (ref-2-rooftop.png)
    const lipH = 0.24;
    const lipW = 0.42;
    const openSet = new Set(openSides);

    if (!openSet.has('-x')) {
      addVisualBox(minX + lipW * 0.5, topY + lipH * 0.5, cz, lipW, lipH, d, materials.parapetDark, true, true);
    }
    if (!openSet.has('+x')) {
      addVisualBox(maxX - lipW * 0.5, topY + lipH * 0.5, cz, lipW, lipH, d, materials.parapetDark, true, true);
    }
    if (!openSet.has('-z')) {
      addVisualBox(cx, topY + lipH * 0.5, minZ + lipW * 0.5, w, lipH, lipW, materials.parapetDark, true, true);
    }
    if (!openSet.has('+z')) {
      addVisualBox(cx, topY + lipH * 0.5, maxZ - lipW * 0.5, w, lipH, lipW, materials.parapetDark, true, true);
    }

    // 4. Flush rooftop skylight grates (ref-2-rooftop.png)
    for (const sk of skylights) {
      const sw = sk.w ?? 3.0;
      const sd = sk.d ?? 3.4;
      addVisualBox(sk.x, topY + 0.035, sk.z, sw, 0.07, sd, materials.skylightGrate, false, true);
    }
  };

  /**
   * Builds a Runner Vision red floor takeoff strip near a jump edge.
   */
  const addRedTakeoffStrip = (cx: number, topY: number, cz: number, sx: number, sz: number): void => {
    addVisualBox(cx, topY + 0.025, cz, sx, 0.05, sz, materials.runnerRed, false, true);
  };

  /**
   * Builds a Runner Vision red sloped springboard ramp matching ref-2-rooftop.png!
   */
  const addRedRamp = (
    id: string,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    topY: number,
    direction: CardinalDir,
    launchBoostY = 2.0,
    launchBoostForward = 1.15,
    mat: THREE.Material = materials.runnerRed
  ): void => {
    collision.addRamp({
      id,
      minX,
      maxX,
      minZ,
      maxZ,
      baseY,
      topY,
      direction,
      launchBoostY,
      launchBoostForward,
    });

    const w = maxX - minX;
    const d = maxZ - minZ;
    const h = topY - baseY;

    // Build exact right-triangular wedge along local -Z uphill, then orient to direction
    const shape = new THREE.Shape();
    const len = direction === '-z' || direction === '+z' ? d : w;
    const span = direction === '-z' || direction === '+z' ? w : d;
    shape.moveTo(0, 0);
    shape.lineTo(len, 0);
    shape.lineTo(len, h);
    shape.closePath();

    const geo = track(
      new THREE.ExtrudeGeometry(shape, {
        depth: span,
        bevelEnabled: false,
      })
    );
    // Center geometry around origin before rotating
    geo.translate(-len * 0.5, 0, -span * 0.5);

    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((minX + maxX) * 0.5, baseY, (minZ + maxZ) * 0.5);
    switch (direction) {
      case '+x':
        mesh.rotation.y = 0;
        break;
      case '-x':
        mesh.rotation.y = Math.PI;
        break;
      case '-z':
        mesh.rotation.y = Math.PI * 0.5;
        break;
      case '+z':
        mesh.rotation.y = -Math.PI * 0.5;
        break;
    }
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  /**
   * Builds a Runner Vision red vaultable ventilation obstacle / jump rail.
   */
  const addVaultObstacle = (
    id: string,
    cx: number,
    floorY: number,
    cz: number,
    width: number,
    depth: number,
    height = 0.96,
    axis: 'x' | 'z' = 'z' // axis of travel crossing the obstacle
  ): void => {
    const sx = axis === 'z' ? width : depth;
    const sz = axis === 'z' ? depth : width;

    // Main red vault bar + solid collider
    collision.addBoxFromCenter(id, cx, floorY + height * 0.5, cz, sx, height, sz, {
      solid: true,
      vaultable: true,
      noMantle: true,
    });

    // Crisp visual design: metallic legs + thick bright red top vent casing
    const barH = height * 0.58;
    const legH = height - barH;
    addVisualBox(cx, floorY + legH + barH * 0.5, cz, sx, barH, sz, materials.runnerRed, true, true);

    const legSpan = Math.max(0.8, width * 0.36);
    if (axis === 'z') {
      addVisualBox(cx - legSpan, floorY + legH * 0.5, cz, 0.28, legH, sz * 0.72, materials.darkSteel);
      addVisualBox(cx + legSpan, floorY + legH * 0.5, cz, 0.28, legH, sz * 0.72, materials.darkSteel);
    } else {
      addVisualBox(cx, floorY + legH * 0.5, cz - legSpan, sx * 0.72, legH, 0.28, materials.darkSteel);
      addVisualBox(cx, floorY + legH * 0.5, cz + legSpan, sx * 0.72, legH, 0.28, materials.darkSteel);
    }
  };

  /**
   * Builds a low overhead red ventilation duct / gantry designed for sliding underneath.
   * Clearance = 1.24m (impossible to walk under upright, effortless to slide beneath).
   */
  const addSlideGate = (
    id: string,
    cx: number,
    floorY: number,
    cz: number,
    laneWidth: number,
    depth: number,
    axis: 'x' | 'z' = 'z',
    clearance = 1.24,
    beamHeight = 1.35
  ): void => {
    const sx = axis === 'z' ? laneWidth : depth;
    const sz = axis === 'z' ? depth : laneWidth;
    const beamCenterY = floorY + clearance + beamHeight * 0.5;

    // Overhead solid blocker
    collision.addBoxFromCenter(`${id}_beam`, cx, beamCenterY, cz, sx, beamHeight, sz, {
      solid: true,
      slideRoof: true,
      noMantle: true,
    });

    // Visual layered duct: bright red lower warning beam + galvanized white-silver upper duct
    const redLipH = 0.42;
    const upperH = beamHeight - redLipH;
    addVisualBox(cx, floorY + clearance + redLipH * 0.5, cz, sx, redLipH, sz, materials.runnerRed, true, true);
    addVisualBox(
      cx,
      floorY + clearance + redLipH + upperH * 0.5,
      cz,
      sx + 0.12,
      upperH,
      sz + 0.08,
      materials.ductGray,
      true,
      true
    );

    // Side structural support pillars (solid so players slide through the clear central opening)
    const pillarH = clearance + beamHeight + 0.2;
    const pillarW = 0.65;
    const halfSpan = laneWidth * 0.5 + pillarW * 0.5;
    if (axis === 'z') {
      addSolidBox(
        `${id}_pL`,
        cx - halfSpan,
        floorY + pillarH * 0.5,
        cz,
        pillarW,
        pillarH,
        depth,
        materials.rooftopConcreteWall,
        { noMantle: true }
      );
      addSolidBox(
        `${id}_pR`,
        cx + halfSpan,
        floorY + pillarH * 0.5,
        cz,
        pillarW,
        pillarH,
        depth,
        materials.rooftopConcreteWall,
        { noMantle: true }
      );
    } else {
      addSolidBox(
        `${id}_pL`,
        cx,
        floorY + pillarH * 0.5,
        cz - halfSpan,
        depth,
        pillarH,
        pillarW,
        materials.rooftopConcreteWall,
        { noMantle: true }
      );
      addSolidBox(
        `${id}_pR`,
        cx,
        floorY + pillarH * 0.5,
        cz + halfSpan,
        depth,
        pillarH,
        pillarW,
        materials.rooftopConcreteWall,
        { noMantle: true }
      );
    }
  };

  /**
   * Builds a clean vertical Wall-Run billboard wall with horizontal Runner Vision red chevron stripe
   * oriented along the player's direction of travel.
   */
  const addWallRunWall = (
    id: string,
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    face: CardinalDir,
    flipChevrons = false
  ): void => {
    const sx = maxX - minX;
    const sy = maxY - minY;
    const sz = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    registerClearance(minX, maxX, minZ, maxZ, 7.0);

    collision.addBox({
      id,
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      tags: { solid: true, wallRun: true, wallRunFace: face, noMantle: true },
    });

    const geo = track(new THREE.BoxGeometry(sx, sy, sz));
    // Repeat horizontal chevron strip cleanly along length of wall
    const wallLength = face === '+z' || face === '-z' ? sx : sz;
    const repeats = Math.max(2, Math.round(wallLength / 4.5));
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, flipChevrons ? (1 - u) * repeats : u * repeats, v);
    }
    uv.needsUpdate = true;

    const mesh = new THREE.Mesh(geo, materials.wallRunSurface);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Top dark coping bar & lower steel support brackets for architectural realism
    addVisualBox(cx, maxY + 0.14, cz, sx + 0.16, 0.28, sz + 0.16, materials.parapetDark, true, true);
    // Support column extending down into the city so the wall feels genuinely anchored!
    const supportH = minY + 10;
    if (supportH > 4) {
      addVisualBox(
        cx,
        minY - supportH * 0.5,
        cz,
        Math.max(1.2, sx * 0.78),
        supportH,
        Math.max(1.2, sz * 0.78),
        materials.facadeGrayBanded,
        false,
        true
      );
    }
  };

  /**
   * Builds a clean Runner Vision red rooftop doorway/checkpoint frame and registers the checkpoint.
   */
  const addCheckpointArch = (
    id: string,
    index: number,
    section: number,
    title: string,
    x: number,
    floorY: number,
    z: number,
    spawnYaw: number,
    axis: 'x' | 'z',
    span = 6.2
  ): void => {
    const pillarH = 4.2;
    const pillarW = 0.45;
    const half = span * 0.5;

    if (axis === 'z') {
      addVisualBox(x - half, floorY + pillarH * 0.5, z, pillarW, pillarH, 0.55, materials.runnerRed);
      addVisualBox(x + half, floorY + pillarH * 0.5, z, pillarW, pillarH, 0.55, materials.runnerRed);
      addVisualBox(x, floorY + pillarH + 0.22, z, span + pillarW, 0.48, 0.65, materials.runnerRed);
    } else {
      addVisualBox(x, floorY + pillarH * 0.5, z - half, 0.55, pillarH, pillarW, materials.runnerRed);
      addVisualBox(x, floorY + pillarH * 0.5, z + half, 0.55, pillarH, pillarW, materials.runnerRed);
      addVisualBox(x, floorY + pillarH + 0.22, z, 0.65, 0.48, span + pillarW, materials.runnerRed);
    }

    // Glowing indicator strip inside arch header (switches color once reached!)
    const stripMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff2828,
        emissive: 0xff1e1e,
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    const stripGeo = track(
      axis === 'z'
        ? new THREE.BoxGeometry(span - 0.5, 0.18, 0.72)
        : new THREE.BoxGeometry(0.72, 0.18, span - 0.5)
    );
    const indicatorMesh = new THREE.Mesh(stripGeo, stripMat);
    indicatorMesh.position.set(x, floorY + pillarH - 0.1, z);
    group.add(indicatorMesh);

    const halfTrigX = axis === 'z' ? span + 2.5 : 3.2;
    const halfTrigZ = axis === 'z' ? 3.2 : span + 2.5;
    const triggerBox = new THREE.Box3(
      new THREE.Vector3(x - halfTrigX, floorY - 1.0, z - halfTrigZ),
      new THREE.Vector3(x + halfTrigX, floorY + 5.0, z + halfTrigZ)
    );

    checkpoints.addCheckpoint({
      id,
      index,
      section,
      title,
      spawnPos: new THREE.Vector3(x, floorY + 0.05, z),
      spawnYaw,
      triggerBox,
      indicatorMesh,
    });
  };

  /**
   * Decorative white HVAC boxes, roof mechanical units & guard rails along rooftop perimeters.
   */
  const addHvacUnit = (
    id: string,
    cx: number,
    floorY: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    solid = true
  ): void => {
    if (solid) {
      addSolidBox(id, cx, floorY + h * 0.5, cz, w, h, d, materials.hvacMetal, { noMantle: h > 2.2 });
    } else {
      addVisualBox(cx, floorY + h * 0.5, cz, w, h, d, materials.hvacMetal);
    }
    // Dark fan grille cap on top
    addVisualBox(cx, floorY + h + 0.04, cz, w * 0.72, 0.08, d * 0.72, materials.parapetDark, false, true);
  };

  /**
   * Builds a red directional floor chevron arrow pointing along +X or -Z.
   */
  const addFloorChevron = (
    cx: number,
    floorY: number,
    cz: number,
    dir: CardinalDir,
    mat: THREE.Material = materials.runnerRed
  ): void => {
    const g = new THREE.Group();
    g.position.set(cx, floorY + 0.03, cz);
    const armGeo = track(new THREE.BoxGeometry(1.7, 0.04, 0.36));
    const leftArm = new THREE.Mesh(armGeo, mat);
    leftArm.position.set(-0.46, 0, 0.32);
    leftArm.rotation.y = Math.PI * 0.25;
    const rightArm = new THREE.Mesh(armGeo, mat);
    rightArm.position.set(0.46, 0, 0.32);
    rightArm.rotation.y = -Math.PI * 0.25;
    g.add(leftArm, rightArm);

    switch (dir) {
      case '-z':
        g.rotation.y = 0;
        break;
      case '+z':
        g.rotation.y = Math.PI;
        break;
      case '+x':
        g.rotation.y = -Math.PI * 0.5;
        break;
      case '-x':
        g.rotation.y = Math.PI * 0.5;
        break;
    }
    group.add(g);
  };

  // =========================================================================
  // SECTION 1 — MOVEMENT TUTORIAL (X = 0, Z = +8 -> -82, Y = 45.0)
  // =========================================================================
  addRooftop({
    id: 'r1a',
    minX: -11,
    maxX: 11,
    minZ: -42,
    maxZ: 8,
    topY: 45.0,
    openSides: ['-z'],
    skylights: [
      { x: -5.8, z: -4, w: 3.2, d: 3.8 },
      { x: 5.8, z: -20, w: 3.2, d: 3.8 },
      { x: 0, z: -36.5, w: 3.2, d: 3.4 },
    ],
  });

  // Starting spawn checkpoint (index 0)
  checkpoints.addCheckpoint({
    id: 'cp_start',
    index: 0,
    section: 1,
    title: 'SECTION 1 · START',
    spawnPos: new THREE.Vector3(0, 45.05, 2.0),
    spawnYaw: 0,
    triggerBox: new THREE.Box3(new THREE.Vector3(-4, 44, 0), new THREE.Vector3(4, 49, 4)),
  });

  // Architectural elevator penthouse behind player spawn
  addSolidBox('r1a_penthouse', 0, 47.4, 6.2, 12.0, 4.8, 3.2, materials.rooftopConcreteWall, { noMantle: true });
  addVisualBox(0, 46.5, 4.55, 2.2, 3.0, 0.16, materials.runnerRed, false, true); // iconic red rooftop access door!
  addHvacUnit('r1a_ac1', -8.2, 45.0, -8, 2.6, 1.5, 3.2);
  addHvacUnit('r1a_ac2', 8.2, 45.0, -10, 2.4, 1.8, 2.8);
  addHvacUnit('r1a_ac3', -8.2, 45.0, -34, 2.5, 1.6, 2.6);

  // Tutorial Obstacle 1: Red Vault Vent Block
  addVaultObstacle('sec1_vault1', 0, 45.0, -14.0, 6.4, 0.85, 0.96, 'z');
  // Subtle flanking concrete planters guiding the eye cleanly through center
  addSolidBox('sec1_vflankL', -7.2, 45.75, -14.0, 6.5, 1.5, 1.0, materials.rooftopConcreteWall, { noMantle: true });
  addSolidBox('sec1_vflankR', 7.2, 45.75, -14.0, 6.5, 1.5, 1.0, materials.rooftopConcreteWall, { noMantle: true });

  // Tutorial Obstacle 2: Low Red Overhead Slide Duct
  addSlideGate('sec1_slide1', 0, 45.0, -27.0, 7.6, 2.6, 'z', 1.24, 1.4);
  addSolidBox('sec1_sflankL', -7.8, 46.4, -27.0, 5.4, 2.8, 2.6, materials.hvacMetal, { noMantle: true });
  addSolidBox('sec1_sflankR', 7.8, 46.4, -27.0, 5.4, 2.8, 2.6, materials.hvacMetal, { noMantle: true });

  // Starter jump edge marker
  addRedTakeoffStrip(0, 45.0, -41.2, 8.5, 1.1);
  addFloorChevron(0, 45.0, -39.2, '-z');

  // Tutorial contextual hints
  checkpoints.addHintZone({
    id: 'hint_move',
    bounds: new THREE.Box3(new THREE.Vector3(-11, 44, -9), new THREE.Vector3(11, 50, 5)),
    key: 'WASD + SHIFT',
    label: 'Sprint forward to build parkour momentum',
  });
  checkpoints.addHintZone({
    id: 'hint_vault',
    bounds: new THREE.Box3(new THREE.Vector3(-8, 44, -17), new THREE.Vector3(8, 50, -9.5)),
    key: 'E',
    label: 'Vault smoothly over the red duct',
    accent: true,
  });
  checkpoints.addHintZone({
    id: 'hint_slide',
    bounds: new THREE.Box3(new THREE.Vector3(-8, 44, -31), new THREE.Vector3(8, 50, -20)),
    key: 'CTRL / C',
    label: 'Sprint and slide under the red vent',
    accent: true,
  });
  checkpoints.addHintZone({
    id: 'hint_jump1',
    bounds: new THREE.Box3(new THREE.Vector3(-9, 44, -44), new THREE.Vector3(9, 50, -33)),
    key: 'SPACE',
    label: 'Sprint-jump across the rooftop gap',
    accent: true,
  });

  // Gap 1-1: 4.5m (-42 -> -46.5)
  registerClearance(-11, 11, -46.5, -42, 9.5);

  // Rooftop 1B
  addRooftop({
    id: 'r1b',
    minX: -10,
    maxX: 10,
    minZ: -82,
    maxZ: -46.5,
    topY: 45.0,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeGrayBanded,
    skylights: [{ x: 5.5, z: -53, w: 3.0, d: 3.2 }],
  });

  // Raised architectural step platform in mid-runway (jump or vault!)
  addSolidBox('r1b_step', 0, 45.45, -61, 6.2, 0.9, 5.5, materials.rooftopConcreteWall, { vaultable: true });
  addVisualBox(0, 45.92, -58.4, 6.2, 0.06, 0.4, materials.runnerRed, false, true);
  addHvacUnit('r1b_ac1', -7.4, 45.0, -64, 2.5, 2.0, 4.0);
  addHvacUnit('r1b_ac2', 7.4, 45.0, -68, 2.5, 1.7, 3.6);

  // Checkpoint 1 -> Entering Section 2
  addCheckpointArch('cp1', 1, 2, 'SECTION 2 · ROOFTOP JUMPS', 0, 45.0, -76.5, 0, 'z');
  addRedTakeoffStrip(0, 45.0, -81.2, 8.0, 1.1);

  // =========================================================================
  // SECTION 2 — ROOFTOP JUMPS (X = 0, Z = -82 -> -190, Y = 45.0 -> 43.5)
  // =========================================================================
  // Gap 2-1: 5.8m (-82 -> -87.8)
  registerClearance(-10, 10, -87.8, -82, 9.5);

  addRooftop({
    id: 'r2a',
    minX: -9,
    maxX: 9,
    minZ: -112,
    maxZ: -87.8,
    topY: 45.0,
    openSides: ['+z', '-z'],
    skylights: [{ x: 0, z: -104, w: 3.2, d: 3.2 }],
  });
  addHvacUnit('r2a_acL', -6.8, 45.0, -98, 2.4, 1.9, 4.2);
  addHvacUnit('r2a_acR', 6.8, 45.0, -96, 2.4, 1.6, 3.8);

  // Iconic Red Sloped Springboard Ramp (ref-2-rooftop.png!)
  addRedRamp('ramp_2a', -2.5, 2.5, -112.0, -108.4, 45.0, 45.78, '-z', 2.2, 1.25);

  checkpoints.addHintZone({
    id: 'hint_ramp',
    bounds: new THREE.Box3(new THREE.Vector3(-8, 44, -113), new THREE.Vector3(8, 50, -101)),
    key: 'SHIFT + SPACE',
    label: 'Launch off the red springboard ramp',
    accent: true,
  });

  // Gap 2-2: 8.2m drop (-112 -> -120.2, Y = 45.0 -> 43.5)
  registerClearance(-9, 9, -120.2, -112, 9.5);

  addRooftop({
    id: 'r2b',
    minX: -9,
    maxX: 9,
    minZ: -144,
    maxZ: -120.2,
    topY: 43.5,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeOrangeAccent,
    skylights: [
      { x: -5.2, z: -133, w: 2.8, d: 3.4 },
      { x: 5.2, z: -133, w: 2.8, d: 3.4 },
    ],
  });
  addFloorChevron(0, 43.5, -141, '-z');

  // Narrow Architectural Skybridge spanning between skyscrapers (Z: -144 -> -160)
  registerClearance(-6, 6, -160, -144, 8.5);
  collision.addBox({
    id: 'skybridge_2',
    minX: -2.4,
    maxX: 2.4,
    minY: 42.9,
    maxY: 43.5,
    minZ: -160,
    maxZ: -144,
    tags: { solid: true, ledge: true },
  });
  addVisualBox(0, 43.2, -152, 4.8, 0.6, 16.0, materials.rooftopWhite, true, true, true);
  // Crisp red side steel truss beams & safety rails framing the skybridge
  addVisualBox(-2.5, 43.5, -152, 0.22, 0.72, 16.0, materials.runnerRed, true, true);
  addVisualBox(2.5, 43.5, -152, 0.22, 0.72, 16.0, materials.runnerRed, true, true);
  addVisualBox(-2.5, 44.35, -152, 0.12, 0.12, 16.0, materials.darkSteel);
  addVisualBox(2.5, 44.35, -152, 0.12, 0.12, 16.0, materials.darkSteel);
  for (let bz = -145; bz >= -159; bz -= 3.5) {
    addVisualBox(-2.5, 43.95, bz, 0.12, 0.85, 0.12, materials.darkSteel);
    addVisualBox(2.5, 43.95, bz, 0.12, 0.85, 0.12, materials.darkSteel);
  }
  addRedTakeoffStrip(0, 43.5, -159.3, 4.4, 0.9);

  // Gap 2-3: 6.0m (-160 -> -166)
  registerClearance(-9, 9, -166, -160, 9.5);

  // Rooftop 2C — Corner Hub turning RIGHT (+X) into Section 3!
  addRooftop({
    id: 'r2c',
    minX: -10,
    maxX: 14,
    minZ: -190,
    maxZ: -166,
    topY: 43.5,
    openSides: ['+z', '+x'],
    facadeMat: materials.facadeWhiteBanded,
    skylights: [{ x: -5.5, z: -183, w: 3.0, d: 3.0 }],
  });

  // Mid-hub vault obstacle
  addVaultObstacle('sec2_vault', 0, 43.5, -173.5, 6.2, 0.8, 0.94, 'z');

  // Sleek blue-glass penthouse wall at the far edge (-Z) clearly redirecting flow RIGHT (+X)!
  addSolidBox('r2c_turnwall', 0, 47.0, -189.2, 22.0, 7.0, 1.6, materials.glassReflective, { noMantle: true });
  addVisualBox(1.5, 45.2, -188.3, 9.0, 0.6, 0.12, materials.runnerRed, false, true);
  addFloorChevron(1.5, 43.5, -180, '+x');
  addFloorChevron(6.5, 43.5, -180, '+x');

  // Checkpoint 2 -> Entering Section 3 (facing +X => yaw = -PI/2)
  addCheckpointArch('cp2', 2, 3, 'SECTION 3 · SLIDING CHALLENGE', 11.5, 43.5, -180, -Math.PI * 0.5, 'x');

  // =========================================================================
  // SECTION 3 — SLIDING CHALLENGE (+X, Z = -180, X = 14 -> 118, Y = 43.5 -> 42.5)
  // =========================================================================
  addRooftop({
    id: 'r3a',
    minX: 14,
    maxX: 70,
    minZ: -190,
    maxZ: -170,
    topY: 43.5,
    openSides: ['-x', '+x'],
    facadeMat: materials.facadeGrayBanded,
    skylights: [
      { x: 20, z: -186, w: 2.8, d: 2.8 },
      { x: 43, z: -174, w: 2.8, d: 2.8 },
    ],
  });

  // Slide Gate 3-1
  addSlideGate('sec3_slide1', 26.5, 43.5, -180, 9.0, 3.2, 'x', 1.24, 1.45);
  addSolidBox('sec3_s1_sideL', 26.5, 45.2, -187.5, 3.2, 3.4, 4.6, materials.hvacMetal, { noMantle: true });
  addSolidBox('sec3_s1_sideR', 26.5, 45.2, -172.5, 3.2, 3.4, 4.6, materials.hvacMetal, { noMantle: true });

  // Vault Hurdle 3-1 (Slide -> Rise -> Vault flow!)
  addVaultObstacle('sec3_vault1', 38.5, 43.5, -180, 8.2, 0.8, 0.94, 'x');

  // Double Slide Tunnel (2 closely spaced low ducts -> one sleek continuous slide!)
  addSlideGate('sec3_slide2a', 50.5, 43.5, -180, 9.0, 3.4, 'x', 1.24, 1.45);
  addSlideGate('sec3_slide2b', 57.5, 43.5, -180, 9.0, 3.2, 'x', 1.24, 1.45);
  addSolidBox('sec3_s2_sideL', 54.0, 45.2, -187.5, 10.6, 3.4, 4.6, materials.hvacMetal, { noMantle: true });
  addSolidBox('sec3_s2_sideR', 54.0, 45.2, -172.5, 10.6, 3.4, 4.6, materials.hvacMetal, { noMantle: true });

  addRedTakeoffStrip(69.2, 43.5, -180, 1.1, 8.6);
  addFloorChevron(66.5, 43.5, -180, '+x');

  checkpoints.addHintZone({
    id: 'hint_slide_chain',
    bounds: new THREE.Box3(new THREE.Vector3(16, 42, -188), new THREE.Vector3(62, 48, -172)),
    key: 'CTRL / C',
    label: 'Hold slide to glide straight through low vents',
    accent: true,
  });

  // Gap 3-1: 6.0m drop (X: 70 -> 76, Y = 43.5 -> 42.5)
  registerClearance(70, 76, -190, -170, 9.5);

  addRooftop({
    id: 'r3b',
    minX: 76,
    maxX: 118,
    minZ: -190,
    maxZ: -170,
    topY: 42.5,
    openSides: ['-x', '+x'],
    facadeMat: materials.facadeWhiteBanded,
    skylights: [{ x: 103, z: -174, w: 3.0, d: 3.0 }],
  });

  // Landing Slide Gantry (land from jump straight into a slide!)
  addSlideGate('sec3_slide3', 90.0, 42.5, -180, 9.4, 4.0, 'x', 1.24, 1.5);
  addSolidBox('sec3_s3_sideL', 90.0, 44.2, -187.6, 4.0, 3.4, 4.6, materials.rooftopConcreteWall, { noMantle: true });
  addSolidBox('sec3_s3_sideR', 90.0, 44.2, -172.4, 4.0, 3.4, 4.6, materials.rooftopConcreteWall, { noMantle: true });

  // Checkpoint 3 -> Entering Section 4 (Wall Run!)
  addCheckpointArch('cp3', 3, 4, 'SECTION 4 · WALL RUN', 109.5, 42.5, -180, -Math.PI * 0.5, 'x');

  // Red floor guide strip hugging cleanly beside the Left Wall-Run surface at Z = -186.2
  addVisualBox(115.2, 42.53, -185.3, 5.6, 0.05, 1.1, materials.runnerRed, false, true);
  addFloorChevron(114.2, 42.5, -185.3, '+x');

  // =========================================================================
  // SECTION 4 — WALL RUN (+X, Z = -180, X = 118 -> 210, Y = 42.5 -> 41.5)
  // =========================================================================
  // Chasm 4-1: 13.5m gap (X: 118 -> 131.5) — cannot cross with normal jump; requires left wall-run!
  registerClearance(118, 131.5, -190, -170, 9.5);

  addWallRunWall(
    'wallrun_4_left',
    115.5,
    134.0,
    40.5,
    49.0,
    -187.6,
    -186.2,
    '+z',
    false
  );

  checkpoints.addHintZone({
    id: 'hint_wallrun1',
    bounds: new THREE.Box3(new THREE.Vector3(109, 41, -189), new THREE.Vector3(132, 49, -172)),
    key: 'JUMP AT WALL',
    label: 'Sprint & jump beside the red wall to WALL RUN · SPACE to wall-jump',
    accent: true,
  });

  // Mid-island Rooftop 4A
  addRooftop({
    id: 'r4a',
    minX: 131.5,
    maxX: 162,
    minZ: -190,
    maxZ: -170,
    topY: 42.0,
    openSides: ['-x', '+x'],
    facadeMat: materials.facadeOrangeAccent,
    skylights: [{ x: 138, z: -175, w: 3.0, d: 3.2 }],
  });

  // Mid-island red vault vent + floor guide hugging cleanly beside the RIGHT wall-run surface
  addVaultObstacle('sec4_vault', 147.0, 42.0, -180, 7.6, 0.85, 0.92, 'x');
  addVisualBox(159.2, 42.03, -174.7, 5.6, 0.05, 1.1, materials.runnerRed, false, true);
  addFloorChevron(158.2, 42.0, -174.7, '+x');

  // Chasm 4-2: 14.0m gap (X: 162 -> 176) — requires RIGHT-side wall run!
  registerClearance(162, 176, -190, -170, 9.5);

  addWallRunWall(
    'wallrun_4_right',
    159.5,
    178.5,
    40.0,
    48.5,
    -173.8,
    -172.4,
    '-z',
    true
  );

  // Rooftop 4B — Corner Hub turning LEFT back toward -Z!
  addRooftop({
    id: 'r4b',
    minX: 176,
    maxX: 210,
    minZ: -192,
    maxZ: -170,
    topY: 41.5,
    openSides: ['-x', '-z'],
    facadeMat: materials.facadeWhiteBanded,
    skylights: [{ x: 185, z: -185, w: 3.2, d: 3.2 }],
  });

  // Reflective blue-glass office tower wall framing the crisp left turn toward -Z
  addSolidBox('r4b_turnwall', 209.2, 45.2, -181, 1.6, 7.4, 21.0, materials.glassReflective, { noMantle: true });
  addVisualBox(208.3, 43.2, -181, 0.12, 0.65, 9.0, materials.runnerRed, false, true);
  addFloorChevron(198, 41.5, -181, '-z');
  addFloorChevron(198, 41.5, -185.5, '-z');

  // Checkpoint 4 -> Entering Section 5 (facing -Z => yaw = 0)
  addCheckpointArch('cp4', 4, 5, 'SECTION 5 · PARKOUR COMBINATION', 198, 41.5, -189.5, 0, 'z');

  // =========================================================================
  // SECTION 5 — PARKOUR COMBINATION (-Z, X = 198, Z = -192 -> -327, Y = 41.5 -> 45.5)
  // =========================================================================
  addRooftop({
    id: 'r5a',
    minX: 188,
    maxX: 208,
    minZ: -234,
    maxZ: -192,
    topY: 41.5,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeGrayBanded,
    skylights: [{ x: 192, z: -212, w: 2.8, d: 3.0 }],
  });

  // Combo: Vault -> Slide -> Sprint Jump!
  addVaultObstacle('sec5_vault1', 198, 41.5, -205.5, 7.5, 0.85, 0.96, 'z');
  addSlideGate('sec5_slide1', 198, 41.5, -219.5, 8.6, 3.2, 'z', 1.24, 1.45);
  addSolidBox('sec5_s1_L', 190.7, 43.1, -219.5, 4.6, 3.2, 3.2, materials.hvacMetal, { noMantle: true });
  addSolidBox('sec5_s1_R', 205.3, 43.1, -219.5, 4.6, 3.2, 3.2, materials.hvacMetal, { noMantle: true });
  addRedTakeoffStrip(198, 41.5, -233.2, 8.4, 1.1);

  // Gap 5-1: 6.4m (-234 -> -240.4)
  registerClearance(188, 208, -240.4, -234, 9.5);

  // Rooftop 5B — Two-tier deck (Mantle OR red ramp rise up +1.7m!)
  addRooftop({
    id: 'r5b_low',
    minX: 188,
    maxX: 208,
    minZ: -254,
    maxZ: -240.4,
    topY: 41.5,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeWhiteBanded,
  });
  addRooftop({
    id: 'r5b_high',
    minX: 188,
    maxX: 208,
    minZ: -270,
    maxZ: -254,
    topY: 43.2,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeWhiteBanded,
    skylights: [{ x: 193, z: -262, w: 3.0, d: 3.0 }],
  });
  // Clean sloped red ramp climbing onto the upper tier (left/right sides can also be mantled!)
  addRedRamp('ramp_5b_up', 195.2, 200.8, -254.0, -249.2, 41.5, 43.2, '-z', 0.4, 0.2, materials.runnerRed);
  // Guide strip hugging cleanly beside the right wall-run wall at X = 204.2
  addVisualBox(203.3, 43.23, -267.4, 1.1, 0.05, 5.6, materials.runnerRed, false, true);
  addFloorChevron(203.3, 43.2, -266.2, '-z');

  // Chasm 5-1: 13.5m gap (Z: -270 -> -283.5) with RIGHT-side Wall-Run Wall!
  registerClearance(188, 208, -283.5, -270, 9.5);

  addWallRunWall(
    'wallrun_5_right',
    204.2,
    205.6,
    41.2,
    49.8,
    -286.0,
    -267.5,
    '-x',
    true
  );

  // Rooftop 5C — Final Vault + Slide + Rise to Iconic Zipline Launch Deck!
  addRooftop({
    id: 'r5c',
    minX: 188,
    maxX: 208,
    minZ: -318,
    maxZ: -283.5,
    topY: 43.0,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeOrangeAccent,
    skylights: [{ x: 192.5, z: -299, w: 2.8, d: 3.0 }],
  });

  addVaultObstacle('sec5_vault2', 198, 43.0, -294.0, 7.6, 0.85, 0.95, 'z');
  addSlideGate('sec5_slide2', 198, 43.0, -305.5, 8.8, 3.2, 'z', 1.24, 1.45);
  addSolidBox('sec5_s2_L', 190.6, 44.6, -305.5, 4.6, 3.2, 3.2, materials.rooftopConcreteWall, { noMantle: true });
  addSolidBox('sec5_s2_R', 205.4, 44.6, -305.5, 4.6, 3.2, 3.2, materials.rooftopConcreteWall, { noMantle: true });

  // Elevated Zipline Launch Deck (Y = 45.5, directly evoking ref-2-rooftop.png!)
  addRooftop({
    id: 'r5c_zipdeck',
    minX: 188,
    maxX: 208,
    minZ: -327,
    maxZ: -318,
    topY: 45.5,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeWhiteBanded,
    skylights: [
      // Dark metallic square-grid skylight grate centered right behind the red ramp (ref-2-rooftop.png!)
      { x: 198, z: -320.4, w: 2.8, d: 3.1 },
    ],
  });
  // Wide white architectural staircase/ramp rising smoothly from 43.0 to 45.5
  addRedRamp('ramp_5c_stairs', 193.5, 202.5, -318.0, -311.5, 43.0, 45.5, '-z', 0.25, 0.15, materials.rooftopWhite);
  // Subtle red side trim along the stairs
  addVisualBox(193.35, 44.3, -314.8, 0.25, 0.35, 6.5, materials.runnerRed);
  addVisualBox(202.65, 44.3, -314.8, 0.25, 0.35, 6.5, materials.runnerRed);

  // Checkpoint 5 -> Final Sprint & Zipline!
  addCheckpointArch('cp5', 5, 6, 'SECTION 6 · FINAL SPRINT', 198, 45.5, -319.0, 0, 'z');

  // =========================================================================
  // SECTION 6 — FINAL SPRINT & ZIPLINE FINALE (-Z, X = 198, Z = -327 -> -488)
  // =========================================================================
  // Signature Red Steel Lattice Zipline Tower + Louvered Box + Red Springboard Ramp (ref-2-rooftop.png!)
  const towerX = 195.0;
  const towerZ = -325.3;
  const towerBaseY = 45.5;
  // Tower base plate
  addVisualBox(towerX, towerBaseY + 0.08, towerZ, 1.9, 0.16, 1.9, materials.runnerRed);
  // 4 vertical red lattice legs
  const legOffsets = [
    [-0.52, -0.52],
    [0.52, -0.52],
    [-0.52, 0.52],
    [0.52, 0.52],
  ];
  for (const [ox, oz] of legOffsets) {
    addVisualBox(towerX + ox, towerBaseY + 3.4, towerZ + oz, 0.16, 6.8, 0.16, materials.runnerRed);
  }
  // Horizontal lattice cross-bars
  for (const h of [1.8, 3.4, 5.0, 6.4]) {
    addVisualBox(towerX, towerBaseY + h, towerZ - 0.52, 1.12, 0.12, 0.12, materials.runnerRed);
    addVisualBox(towerX, towerBaseY + h, towerZ + 0.52, 1.12, 0.12, 0.12, materials.runnerRed);
    addVisualBox(towerX - 0.52, towerBaseY + h, towerZ, 0.12, 0.12, 1.12, materials.runnerRed);
    addVisualBox(towerX + 0.52, towerBaseY + h, towerZ, 0.12, 0.12, 1.12, materials.runnerRed);
  }
  // Louvered red electrical box mounted on front of tower (just like ref-2-rooftop.png!)
  addVisualBox(towerX - 0.16, towerBaseY + 1.48, towerZ + 0.62, 0.94, 1.18, 0.34, materials.runnerRed);
  for (let ly = 0; ly < 5; ly++) {
    addVisualBox(
      towerX - 0.16,
      towerBaseY + 1.12 + ly * 0.17,
      towerZ + 0.80,
      0.66,
      0.045,
      0.04,
      materials.parapetDark,
      false,
      false
    );
  }
  // Overhead horizontal crossbar + diagonal support strut holding the cable centered at X = 198
  addVisualBox(196.7, towerBaseY + 3.1, towerZ, 3.8, 0.18, 0.18, materials.runnerRed);
  // Invisible solid collider matching the lattice tower footprint so open lattice frame renders cleanly!
  collision.addBoxFromCenter('zip_tower_col', towerX, towerBaseY + 2.5, towerZ, 1.35, 5.0, 1.35, {
    solid: true,
    noMantle: true,
  });

  // Bright Red Springboard Ramp directly into the Zipline!
  addRedRamp('ramp_zipline', 196.1, 199.9, -327.0, -323.0, 45.5, 46.3, '-z', 2.2, 1.1);

  // Zipline cable soaring 57m across the skyscraper abyss to Rooftop 6A!
  const zipStart = new THREE.Vector3(198.0, 48.55, -325.2);
  const zipEnd = new THREE.Vector3(198.0, 39.25, -381.0);
  collision.addZipline({
    id: 'zipline_finale',
    start: zipStart,
    end: zipEnd,
    speed: 18.0,
    hangOffset: 1.05,
  });

  // Visual taut red-steel zipline cable cylinder
  const zipVec = new THREE.Vector3().subVectors(zipEnd, zipStart);
  const zipLen = zipVec.length();
  const cableGeo = track(new THREE.CylinderGeometry(0.065, 0.065, zipLen, 8));
  const cableMesh = new THREE.Mesh(cableGeo, materials.runnerRed);
  cableMesh.position.copy(zipStart).addScaledVector(zipVec, 0.5);
  cableMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), zipVec.clone().normalize());
  group.add(cableMesh);

  // Clear canyon corridor underneath the zipline (with lower buildings below for breathtaking ref-1 view!)
  registerClearance(186, 210, -377, -327, 9.5);
  // Place scenic lower white/orange office rooftops ~18m below the zipline so looking down feels just like ref-1-zipline.png!
  addVisualBox(198, 12, -352, 22, 28, 32, materials.facadeOrangeAccent, false, true);
  addVisualBox(198, 26.4, -352, 22.4, 0.8, 32.4, materials.rooftopWhite, false, true, true);
  addVisualBox(194, 28.0, -349, 4.5, 2.4, 5.0, materials.hvacMetal, false, true);
  addVisualBox(202, 27.6, -356, 3.8, 1.8, 4.2, materials.hvacMetal, false, true);

  checkpoints.addHintZone({
    id: 'hint_zipline',
    bounds: new THREE.Box3(new THREE.Vector3(190, 44, -328), new THREE.Vector3(206, 51, -317)),
    key: 'JUMP / E',
    label: 'Sprint off the red ramp to ride the ZIPLINE',
    accent: true,
  });

  // Rooftop 6A — Zipline Landing Rooftop
  addRooftop({
    id: 'r6a',
    minX: 186,
    maxX: 210,
    minZ: -412,
    maxZ: -377,
    topY: 36.5,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeWhiteBanded,
    skylights: [{ x: 193, z: -389, w: 3.0, d: 3.2 }],
  });
  // Zipline receiving anchor pylon on left side of landing deck
  addVisualBox(195.2, 38.2, -381.0, 0.35, 3.4, 0.35, materials.runnerRed);
  addVisualBox(196.7, 39.25, -381.0, 3.2, 0.2, 0.2, materials.runnerRed);

  addVaultObstacle('sec6_vault1', 198, 36.5, -396.5, 7.6, 0.85, 0.94, 'z');
  addRedRamp('ramp_6a', 195.4, 200.6, -412.0, -408.4, 36.5, 37.24, '-z', 2.05, 1.25);

  // Gap 6-1: 7.5m (-412 -> -419.5, Y = 36.5 -> 36.0)
  registerClearance(188, 208, -419.5, -412, 9.5);

  // Rooftop 6B — Penultimate Dash
  addRooftop({
    id: 'r6b',
    minX: 188,
    maxX: 208,
    minZ: -446,
    maxZ: -419.5,
    topY: 36.0,
    openSides: ['+z', '-z'],
    facadeMat: materials.facadeGrayBanded,
    skylights: [{ x: 203, z: -425, w: 2.8, d: 2.8 }],
  });

  addSlideGate('sec6_slide1', 198, 36.0, -432.0, 9.0, 2.8, 'z', 1.24, 1.4);
  addRedRamp('ramp_6b', 195.4, 200.6, -446.0, -442.4, 36.0, 36.76, '-z', 2.2, 1.3);

  // Gap 6-2: 8.0m Grand Finale Leap (-446 -> -454, Y = 36.0 -> 35.5)
  registerClearance(186, 210, -454, -446, 9.5);

  // Rooftop 6C — Finish Plaza & Helipad Beacon!
  addRooftop({
    id: 'r6c_finish',
    minX: 184,
    maxX: 212,
    minZ: -488,
    maxZ: -454,
    topY: 35.5,
    openSides: ['+z'],
    facadeMat: materials.facadeWhiteBanded,
  });

  // Dramatic red floor finish runway & crisp white chevrons
  addVisualBox(198, 35.53, -464, 5.4, 0.05, 16.0, materials.runnerRed, false, true);
  addFloorChevron(198, 35.55, -459, '-z', materials.rooftopConcreteWall);
  addFloorChevron(198, 35.55, -464, '-z', materials.rooftopConcreteWall);
  addFloorChevron(198, 35.55, -468.5, '-z', materials.rooftopConcreteWall);

  // Towering iconic Red Finish Arch + "FINISH" banner + glowing sky beacon
  const finishZ = -471.5;
  addVisualBox(192.2, 39.8, finishZ, 0.9, 8.6, 1.1, materials.runnerRed);
  addVisualBox(203.8, 39.8, finishZ, 0.9, 8.6, 1.1, materials.runnerRed);
  addVisualBox(198.0, 44.3, finishZ, 12.8, 1.8, 1.15, materials.runnerRed);

  // Crisp "FINISH" front & back banner panels
  const bannerGeo = track(new THREE.PlaneGeometry(10.6, 1.45));
  const bannerFront = new THREE.Mesh(bannerGeo, materials.finishBanner);
  bannerFront.position.set(198.0, 44.3, finishZ + 0.6);
  group.add(bannerFront);

  // Glowing vertical red finish sky beam visible all the way back from Section 5 & the Zipline!
  const beaconGeo = track(new THREE.CylinderGeometry(0.45, 0.45, 55, 12, 1, true));
  const beaconMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xff2626,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
  beaconMesh.position.set(198.0, 62.0, finishZ);
  group.add(beaconMesh);
  animatedBeacons.push(beaconMesh);

  // Clean white architectural ring on Finish Plaza behind the arch
  const ringGeo = track(new THREE.RingGeometry(5.6, 6.4, 32));
  const ringMesh = new THREE.Mesh(ringGeo, materials.runnerRed);
  ringMesh.rotation.x = -Math.PI * 0.5;
  ringMesh.position.set(198, 35.54, -479.5);
  group.add(ringMesh);

  // Finish trigger volume crossing the Finish Arch
  checkpoints.setFinishTrigger({
    bounds: new THREE.Box3(
      new THREE.Vector3(186, 34.5, -487),
      new THREE.Vector3(210, 44.5, finishZ + 0.8)
    ),
    beaconMesh,
  });

  // Fall threshold cleanly below lowest rooftop (35.5m)
  checkpoints.fallThresholdY = 18.0;

  return {
    group,
    clearanceZones,
    update: (elapsedTime: number) => {
      for (let i = 0; i < animatedBeacons.length; i++) {
        const b = animatedBeacons[i];
        const pulse = 1.0 + Math.sin(elapsedTime * 3.2) * 0.14;
        b.scale.set(pulse, 1, pulse);
      }
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
      disposables.length = 0;
    },
  };
}
