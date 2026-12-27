import * as THREE from 'three';
import { CheckpointManager } from './Checkpoints';
import { CollisionWorld, RampAxis, SurfaceType } from './CollisionWorld';
import { MaterialPalette } from './Materials';

export interface AnimatedFlag {
  mesh: THREE.Mesh;
  baseRotY: number;
  phase: number;
}

export interface LevelBuildResult {
  group: THREE.Group;
  collision: CollisionWorld;
  checkpoints: CheckpointManager;
  spawnPosition: THREE.Vector3;
  spawnYaw: number;
  finishBeacon: THREE.Object3D;
  animatedFlags: AnimatedFlag[];
  corridorBounds: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  dispose: () => void;
}

export function buildLevel(materials: MaterialPalette): LevelBuildResult {
  const group = new THREE.Group();
  const collision = new CollisionWorld();
  const spawnPosition = new THREE.Vector3(0, 40.02, 20);
  const spawnYaw = 0;
  const checkpoints = new CheckpointManager(spawnPosition, spawnYaw, materials);
  const animatedFlags: AnimatedFlag[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const corridorBounds: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };

  // Shared basic geometries for lightweight rendering
  const unitBox = trackGeo(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = trackGeo(new THREE.CylinderGeometry(1, 1, 1, 12));

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = castShadow;
    m.receiveShadow = receiveShadow;
    group.add(m);
    return m;
  };

  /**
   * Creates a tiled-UV box geometry so rooftop concrete slabs maintain crisp uniform scale.
   */
  const createTiledBox = (
    sx: number,
    sy: number,
    sz: number,
    tileMeters = 5.5
  ): THREE.BoxGeometry => {
    const geo = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
    const uv = geo.attributes.uv;
    // Faces order in BoxGeometry: +X, -X, +Y, -Y, +Z, -Z (4 verts each)
    const scales: Array<[number, number]> = [
      [sz / tileMeters, sy / tileMeters],
      [sz / tileMeters, sy / tileMeters],
      [sx / tileMeters, sz / tileMeters],
      [sx / tileMeters, sz / tileMeters],
      [sx / tileMeters, sy / tileMeters],
      [sx / tileMeters, sy / tileMeters],
    ];
    for (let face = 0; face < 6; face++) {
      const [su, sv] = scales[face];
      for (let v = 0; v < 4; v++) {
        const idx = face * 4 + v;
        uv.setXY(idx, uv.getX(idx) * su, uv.getY(idx) * sv);
      }
    }
    uv.needsUpdate = true;
    return geo;
  };

  /**
   * Builds a complete sunlit architectural building with white rooftop slab,
   * dark perimeter parapet coping, subtle facade ribbon windows below, and exclusion zone.
   */
  const addBuilding = (
    cx: number,
    topY: number,
    cz: number,
    width: number,
    length: number,
    options: {
      parapetLeft?: boolean;
      parapetRight?: boolean;
      parapetFront?: boolean;
      parapetBack?: boolean;
      facadeMat?: THREE.Material;
      deckMat?: THREE.Material;
      accentStripColor?: THREE.Material;
    } = {}
  ) => {
    const slabThickness = 1.4;
    const bodyHeight = topY + 42;
    const deckGeo = createTiledBox(width, slabThickness, length, 6.0);
    const deckMesh = new THREE.Mesh(deckGeo, options.deckMat ?? materials.rooftopConcrete);
    deckMesh.position.set(cx, topY - slabThickness * 0.5, cz);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    group.add(deckMesh);

    // Register main solid rooftop deck collider
    collision.addBox(cx, topY - slabThickness * 0.5, cz, width, slabThickness, length, {
      surface: 'concrete',
      mantleable: true,
    });

    // Building facade body extending down into city canyon
    const bodyW = width - 0.5;
    const bodyL = length - 0.5;
    const bodyGeo = createTiledBox(bodyW, bodyHeight, bodyL, 14.0);
    const bodyMesh = new THREE.Mesh(bodyGeo, options.facadeMat ?? materials.officeFacadeLight);
    bodyMesh.position.set(cx, topY - slabThickness - bodyHeight * 0.5, cz);
    bodyMesh.castShadow = false;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Optional architectural color band below roofline (inspired by modern city blocks)
    if (options.accentStripColor) {
      addMesh(
        unitBox,
        options.accentStripColor,
        cx,
        topY - slabThickness - 1.2,
        cz,
        width + 0.08,
        1.6,
        length + 0.08,
        false,
        true
      );
    }

    // Perimeter dark coping trim along non-open rooftop edges (low 0.24m lip — step-up friendly!)
    const copingH = 0.24;
    const copingW = 0.34;
    if (options.parapetLeft ?? true) {
      addMesh(
        unitBox,
        materials.parapetDark,
        cx - width * 0.5 + copingW * 0.5,
        topY + copingH * 0.5,
        cz,
        copingW,
        copingH,
        length,
        true,
        true
      );
    }
    if (options.parapetRight ?? true) {
      addMesh(
        unitBox,
        materials.parapetDark,
        cx + width * 0.5 - copingW * 0.5,
        topY + copingH * 0.5,
        cz,
        copingW,
        copingH,
        length,
        true,
        true
      );
    }
    if (options.parapetBack) {
      addMesh(
        unitBox,
        materials.parapetDark,
        cx,
        topY + copingH * 0.5,
        cz + length * 0.5 - copingW * 0.5,
        width,
        copingH,
        copingW,
        true,
        true
      );
    }
    if (options.parapetFront) {
      addMesh(
        unitBox,
        materials.parapetDark,
        cx,
        topY + copingH * 0.5,
        cz - length * 0.5 + copingW * 0.5,
        width,
        copingH,
        copingW,
        true,
        true
      );
    }

    // Keep background skyline buildings outside a generous margin around the playable building
    corridorBounds.push({
      minX: cx - width * 0.5 - 10,
      maxX: cx + width * 0.5 + 10,
      minZ: cz - length * 0.5 - 10,
      maxZ: cz + length * 0.5 + 10,
    });
  };

  /**
   * Adds a recessed dark steel floor skylight grate (distinct architectural detail on white roofs).
   */
  const addSkylightGrate = (cx: number, topY: number, cz: number, sx: number, sz: number) => {
    // Dark steel frame
    addMesh(unitBox, materials.darkSteel, cx, topY + 0.03, cz, sx + 0.22, 0.06, sz + 0.22, false, true);
    // Frosted skylight grate surface
    const geo = createTiledBox(sx, 0.05, sz, 2.2);
    const mesh = new THREE.Mesh(geo, materials.steelGrate);
    mesh.position.set(cx, topY + 0.045, cz);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  /**
   * Adds a bold Signal Red takeoff edge marker at jump lips.
   */
  const addRedEdgeGuide = (cx: number, topY: number, cz: number, width: number, depth = 1.2) => {
    addMesh(unitBox, materials.signalRed, cx, topY + 0.035, cz, width, 0.07, depth, false, true);
    // Thin crisp white stripe inside for high readability
    addMesh(
      unitBox,
      materials.rooftopConcrete,
      cx,
      topY + 0.045,
      cz + depth * 0.24,
      width - 0.5,
      0.06,
      0.16,
      false,
      true
    );
  };

  /**
   * Adds a stylized Signal Red Vault obstacle (low duct/rail barrier with clean steel supports).
   */
  const addVaultObstacle = (
    cx: number,
    floorY: number,
    cz: number,
    width: number,
    height = 0.94,
    depth = 0.82
  ) => {
    // Main crimson horizontal beam/duct
    const beamH = 0.44;
    const beamY = floorY + height - beamH * 0.5;
    addMesh(unitBox, materials.signalRed, cx, beamY, cz, width, beamH, depth, true, true);
    // Crisp dark steel legs
    const legH = height - beamH;
    addMesh(
      unitBox,
      materials.darkSteel,
      cx - width * 0.42,
      floorY + legH * 0.5,
      cz,
      0.24,
      legH,
      depth * 0.72,
      true,
      true
    );
    addMesh(
      unitBox,
      materials.darkSteel,
      cx + width * 0.42,
      floorY + legH * 0.5,
      cz,
      0.24,
      legH,
      depth * 0.72,
      true,
      true
    );
    // Subtle metallic trim cap on top
    addMesh(
      unitBox,
      materials.brushedMetal,
      cx,
      floorY + height - 0.03,
      cz,
      width + 0.04,
      0.06,
      depth + 0.04,
      true,
      true
    );

    collision.addBox(cx, floorY + height * 0.5, cz, width, height, depth, {
      surface: 'red',
      vaultable: true,
      mantleable: true,
      tag: 'vault',
    });
  };

  /**
   * Adds an overhead Signal Red low ventilation duct gantry requiring a slide underneath.
   */
  const addSlideDuct = (
    cx: number,
    floorY: number,
    cz: number,
    width: number,
    clearance = 1.32,
    depth = 2.5,
    ductHeight = 1.25
  ) => {
    const beamCenterY = floorY + clearance + ductHeight * 0.5;
    // Vibrant red horizontal ventilation duct box
    addMesh(unitBox, materials.signalRed, cx, beamCenterY, cz, width, ductHeight, depth, true, true);
    // Metallic louver face strips along front & back
    addMesh(
      unitBox,
      materials.brushedMetal,
      cx,
      beamCenterY,
      cz + depth * 0.5 + 0.03,
      width - 0.6,
      ductHeight * 0.32,
      0.06,
      false,
      true
    );
    addMesh(
      unitBox,
      materials.brushedMetal,
      cx,
      beamCenterY,
      cz - depth * 0.5 - 0.03,
      width - 0.6,
      ductHeight * 0.32,
      0.06,
      false,
      true
    );

    // Solid overhead collision volume (player MUST slide/crouch with height 0.86m < clearance)
    collision.addBox(cx, beamCenterY, cz, width, ductHeight, depth, {
      surface: 'red',
      vaultable: false,
      mantleable: false,
      tag: 'slide-duct',
    });

    // Side structural stanchions framing the slide portal
    const totalH = clearance + ductHeight;
    const postW = 0.65;
    const leftX = cx - width * 0.5 - postW * 0.5;
    const rightX = cx + width * 0.5 + postW * 0.5;
    addMesh(unitBox, materials.wallConcrete, leftX, floorY + totalH * 0.5, cz, postW, totalH, depth * 0.85, true, true);
    addMesh(unitBox, materials.wallConcrete, rightX, floorY + totalH * 0.5, cz, postW, totalH, depth * 0.85, true, true);

    collision.addBox(leftX, floorY + totalH * 0.5, cz, postW, totalH, depth * 0.85, {
      surface: 'concrete',
      mantleable: false,
    });
    collision.addBox(rightX, floorY + totalH * 0.5, cz, postW, totalH, depth * 0.85, {
      surface: 'concrete',
      mantleable: false,
    });
  };

  /**
   * Builds a sloped architectural or Signal Red launch ramp (wedge mesh + RampCollider).
   */
  const addRamp = (
    cx: number,
    baseY: number,
    topY: number,
    cz: number,
    width: number,
    length: number,
    axis: RampAxis,
    options: {
      isLaunchRamp?: boolean;
      launchBoostY?: number;
      launchMinSpeed?: number;
      material?: THREE.Material;
      surface?: SurfaceType;
    } = {}
  ) => {
    const h = topY - baseY;
    // Build a custom clean right-triangular prism wedge geometry
    const hw = width * 0.5;
    const hl = length * 0.5;
    const shape = new THREE.Shape();
    shape.moveTo(-hl, 0);
    shape.lineTo(hl, 0);
    shape.lineTo(hl, h);
    shape.closePath();

    const extrudeGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: width,
        bevelEnabled: false,
      })
    );
    // Center along extrusion width, orient so +hl points in `axis` direction
    extrudeGeo.translate(0, 0, -hw);

    // By default in ExtrudeGeometry: X goes -hl -> +hl (rising), Y goes 0 -> h, Z goes -hw -> +hw
    let rotY = 0;
    if (axis === '-z') rotY = Math.PI * 0.5;
    else if (axis === '+z') rotY = -Math.PI * 0.5;
    else if (axis === '+x') rotY = 0;
    else if (axis === '-x') rotY = Math.PI;

    const mat =
      options.material ?? (options.isLaunchRamp ? materials.signalRed : materials.rooftopConcrete);
    const wedge = new THREE.Mesh(extrudeGeo, mat);
    wedge.position.set(cx, baseY, cz);
    wedge.rotation.y = rotY;
    wedge.castShadow = true;
    wedge.receiveShadow = true;
    group.add(wedge);

    // Add high-contrast top chevron plate on launch ramps
    if (options.isLaunchRamp) {
      const slopeLen = Math.hypot(length, h);
      const slopeAngle = Math.atan2(h, length);
      const plateGeo = trackGeo(new THREE.PlaneGeometry(width - 0.08, slopeLen));
      const plate = new THREE.Mesh(plateGeo, materials.signalRedRamp);
      plate.position.set(cx, baseY + h * 0.5 + 0.025, cz);
      plate.rotation.order = 'YXZ';
      if (axis === '-z') {
        plate.rotation.set(-Math.PI * 0.5 + slopeAngle, 0, 0);
      } else if (axis === '+z') {
        plate.rotation.set(-Math.PI * 0.5 - slopeAngle, Math.PI, 0);
      }
      plate.receiveShadow = true;
      group.add(plate);
    }

    const minX = axis === '+x' || axis === '-x' ? cx - hl : cx - hw;
    const maxX = axis === '+x' || axis === '-x' ? cx + hl : cx + hw;
    const minZ = axis === '+x' || axis === '-x' ? cz - hw : cz - hl;
    const maxZ = axis === '+x' || axis === '-x' ? cz + hw : cz + hl;

    collision.addRamp(minX, maxX, minZ, maxZ, baseY, topY, axis, {
      surface: options.surface ?? (options.isLaunchRamp ? 'red' : 'concrete'),
      isLaunchRamp: options.isLaunchRamp ?? false,
      launchBoostY: options.launchBoostY ?? 10.6,
      launchMinSpeed: options.launchMinSpeed ?? 12.6,
    });
  };

  /**
   * Adds a tall wall-runnable billboard/architectural wall panel accented with a vivid Signal Red speed stripe.
   */
  const addWallRunPanel = (
    cx: number,
    bottomY: number,
    cz: number,
    thickness: number,
    height: number,
    length: number
  ) => {
    const cy = bottomY + height * 0.5;
    const geo = createTiledBox(thickness, height, length, 8.5);
    const mesh = new THREE.Mesh(geo, materials.signalRedWallPanel);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Top & bottom architectural dark steel framing beams
    addMesh(
      unitBox,
      materials.parapetDark,
      cx,
      bottomY + height + 0.14,
      cz,
      thickness + 0.16,
      0.28,
      length + 0.16,
      true,
      true
    );
    addMesh(
      unitBox,
      materials.darkSteel,
      cx,
      bottomY - 0.2,
      cz,
      thickness + 0.2,
      0.4,
      length + 0.2,
      false,
      true
    );

    // Structural support columns going down into the canyon
    const colH = 38;
    for (const zOff of [-length * 0.35, length * 0.35]) {
      addMesh(
        unitBox,
        materials.wallConcrete,
        cx,
        bottomY - colH * 0.5,
        cz + zOff,
        thickness * 1.1,
        colH,
        1.1,
        false,
        true
      );
    }

    collision.addBox(cx, cy, cz, thickness, height, length, {
      surface: 'red',
      wallRunnable: true,
      vaultable: false,
      mantleable: false,
      tag: 'wallrun',
    });
  };

  /**
   * Adds an architectural rooftop HVAC / mechanical unit for rich rooftop detail & natural framing.
   */
  const addHvacUnit = (
    cx: number,
    floorY: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    accentRed = false
  ) => {
    addMesh(
      unitBox,
      accentRed ? materials.signalRed : materials.brushedMetal,
      cx,
      floorY + sy * 0.5,
      cz,
      sx,
      sy,
      sz,
      true,
      true
    );
    // Louver side panels
    addMesh(
      unitBox,
      materials.ventLouver,
      cx,
      floorY + sy * 0.52,
      cz,
      sx + 0.04,
      sy * 0.62,
      sz * 0.72,
      false,
      true
    );
    // Top fan ring
    addMesh(
      unitCyl,
      materials.darkSteel,
      cx,
      floorY + sy + 0.08,
      cz,
      Math.min(sx, sz) * 0.28,
      0.16,
      Math.min(sx, sz) * 0.28,
      true,
      true
    );

    collision.addBox(cx, floorY + sy * 0.5, cz, sx, sy, sz, {
      surface: 'metal',
      vaultable: sy <= 1.35 && Math.min(sx, sz) <= 2.0,
      mantleable: sy <= 2.2,
    });
  };

  /**
   * Adds a sleek rooftop stairwell penthouse with glass walls and optional Signal Red access door.
   */
  const addPenthouse = (
    cx: number,
    floorY: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    redDoorSide: '-z' | '+z' | 'none' = 'none'
  ) => {
    addMesh(unitBox, materials.wallConcrete, cx, floorY + sy * 0.5, cz, sx, sy, sz, true, true);
    // Dark crown lip
    addMesh(unitBox, materials.parapetDark, cx, floorY + sy + 0.14, cz, sx + 0.22, 0.28, sz + 0.22, true, true);
    // Glass strip window
    addMesh(unitBox, materials.glassPenthouse, cx, floorY + sy * 0.66, cz, sx + 0.06, sy * 0.3, sz * 0.72, false, true);

    if (redDoorSide !== 'none') {
      const dz = redDoorSide === '-z' ? -sz * 0.5 - 0.04 : sz * 0.5 + 0.04;
      addMesh(unitBox, materials.signalRed, cx, floorY + 1.15, cz + dz, 1.35, 2.3, 0.1, false, true);
      addMesh(unitBox, materials.darkSteel, cx, floorY + 2.38, cz + dz, 1.6, 0.14, 0.22, false, true);
    }

    collision.addBox(cx, floorY + sy * 0.5, cz, sx, sy, sz, {
      surface: 'concrete',
      mantleable: false,
    });
  };

  /**
   * Adds a fluttering orange or crimson rooftop flag on a sleek white mast (signature atmospheric detail).
   */
  const addRooftopFlag = (x: number, floorY: number, z: number, color: 'orange' | 'red', phase = 0) => {
    const poleH = 4.6;
    addMesh(unitCyl, materials.brushedMetal, x, floorY + poleH * 0.5, z, 0.045, poleH, 0.045, true, false);
    const flagGeo = trackGeo(new THREE.PlaneGeometry(1.5, 0.85, 4, 1));
    flagGeo.translate(0.75, 0, 0);
    const flagMesh = new THREE.Mesh(
      flagGeo,
      color === 'orange' ? materials.flagOrange : materials.flagRed
    );
    flagMesh.position.set(x, floorY + poleH - 0.55, z);
    flagMesh.rotation.y = 0.45;
    flagMesh.castShadow = true;
    group.add(flagMesh);
    animatedFlags.push({ mesh: flagMesh, baseRotY: 0.45, phase });
  };

  /**
   * Adds a sleek architectural checkpoint portal archway + registers trigger volume.
   */
  const addCheckpointGate = (
    index: number,
    name: string,
    cx: number,
    floorY: number,
    cz: number,
    spanWidth = 6.2
  ) => {
    const gateH = 4.2;
    const pillarW = 0.34;
    // Left & right white architectural uprights
    addMesh(
      unitBox,
      materials.wallConcrete,
      cx - spanWidth * 0.5,
      floorY + gateH * 0.5,
      cz,
      pillarW,
      gateH,
      0.42,
      true,
      true
    );
    addMesh(
      unitBox,
      materials.wallConcrete,
      cx + spanWidth * 0.5,
      floorY + gateH * 0.5,
      cz,
      pillarW,
      gateH,
      0.42,
      true,
      true
    );
    // Overhead crossbeam
    addMesh(
      unitBox,
      materials.wallConcrete,
      cx,
      floorY + gateH,
      cz,
      spanWidth + pillarW,
      0.34,
      0.44,
      true,
      true
    );

    // Luminous indicator strips (transition from red to emerald green once passed)
    const lightMeshes: THREE.Mesh[] = [
      addMesh(
        unitBox,
        materials.checkpointLight,
        cx - spanWidth * 0.5 + pillarW * 0.52,
        floorY + gateH * 0.5,
        cz,
        0.08,
        gateH - 0.4,
        0.24,
        false,
        false
      ),
      addMesh(
        unitBox,
        materials.checkpointLight,
        cx + spanWidth * 0.5 - pillarW * 0.52,
        floorY + gateH * 0.5,
        cz,
        0.08,
        gateH - 0.4,
        0.24,
        false,
        false
      ),
      addMesh(
        unitBox,
        materials.checkpointLight,
        cx,
        floorY + 0.03,
        cz,
        spanWidth - 0.3,
        0.06,
        0.28,
        false,
        true
      ),
    ];

    checkpoints.addCheckpoint({
      index,
      name,
      spawn: new THREE.Vector3(cx, floorY + 0.05, cz + 1.2),
      yaw: 0,
      triggerMin: new THREE.Vector3(cx - spanWidth * 0.85, floorY - 1.5, cz - 3.5),
      triggerMax: new THREE.Vector3(cx + spanWidth * 0.85, floorY + 5.5, cz + 3.5),
      respawnFloorY: floorY - 16,
      lightMeshes,
    });
  };

  // =========================================================================
  // SECTION 1: ROOFTOP DEPARTURE & MOVEMENT BASICS (Z: +26 to -65.5, Y = 40)
  // =========================================================================
  addBuilding(0, 40.0, 0, 16, 52, {
    parapetBack: true,
    accentStripColor: materials.accentCobalt,
  });

  // Architectural stairwell penthouse behind spawn with Signal Red roof access door
  addPenthouse(0, 40.0, 24.0, 7.6, 4.2, 3.8, '-z');
  // Side HVAC clusters naturally funneling player gaze along the center sightline
  addHvacUnit(-6.0, 40.0, 13.0, 2.6, 1.8, 3.6);
  addHvacUnit(6.0, 40.0, 11.5, 2.6, 2.0, 4.2);
  addSkylightGrate(0, 40.0, 14.5, 4.2, 3.2);
  addRooftopFlag(-7.2, 40.0, -2.0, 'orange', 0.2);
  addRooftopFlag(7.2, 40.0, -18.0, 'orange', 1.4);

  // Obstacle 1A-1: Red Vault Rail flanked by taller mechanical housings
  addVaultObstacle(0, 40.0, 4.0, 7.4, 0.92, 0.82);
  addHvacUnit(-5.8, 40.0, 4.0, 3.6, 2.4, 2.4);
  addHvacUnit(5.8, 40.0, 4.0, 3.6, 2.4, 2.4);

  // Obstacle 1A-2: Red Overhead Ventilation Duct (Slide Tutorial)
  addSlideDuct(0, 40.0, -11.0, 8.6, 1.32, 2.5, 1.25);
  addSkylightGrate(0, 40.0, -19.5, 4.8, 3.0);

  // Takeoff edge indicator for Gap 1 (5.5m)
  addRedEdgeGuide(0, 40.0, -25.1, 8.5, 1.4);

  // Building 1B (Z: -31.5 to -65.5, 34m long, Y = 40.0)
  addBuilding(0, 40.0, -48.5, 14, 34, {
    facadeMat: materials.officeFacadeMid,
    accentStripColor: materials.accentAmber,
  });
  addSkylightGrate(0, 40.0, -40.5, 4.4, 3.4);
  addHvacUnit(-5.2, 40.0, -47.0, 2.4, 1.7, 4.0);
  addHvacUnit(5.2, 40.0, -44.0, 2.4, 1.7, 3.8);
  addRooftopFlag(6.4, 40.0, -52.0, 'orange', 2.1);

  // Checkpoint 1
  addCheckpointGate(1, 'SKYLINE GAPS', 0, 40.0, -58.0, 6.4);
  addRedEdgeGuide(0, 40.0, -64.6, 7.5, 1.3);

  // Contextual hints for Section 1
  checkpoints.addHintZone({
    id: 'sec1-start',
    text: 'SHIFT Sprint  •  E Vault over red barrier',
    min: new THREE.Vector3(-8, 39, 5),
    max: new THREE.Vector3(8, 45, 23),
  });
  checkpoints.addHintZone({
    id: 'sec1-slide',
    text: 'CTRL or C while sprinting to Slide under ducts',
    min: new THREE.Vector3(-8, 39, -14),
    max: new THREE.Vector3(8, 45, 2),
  });
  checkpoints.addHintZone({
    id: 'sec1-jump',
    text: 'SHIFT + SPACE Sprint-Jump across rooftops',
    min: new THREE.Vector3(-8, 39, -31),
    max: new THREE.Vector3(8, 45, -16),
  });

  // =========================================================================
  // SECTION 2: SKYLINE GAPS / ROOFTOP JUMPS (Z: -72.5 to -188.5, Y: 39.5 -> 36)
  // =========================================================================
  // Gap 2A: 7.0m (-65.5 to -72.5)
  addBuilding(0, 39.5, -84.5, 12, 24, {
    facadeMat: materials.officeFacadeLight,
  });
  addVaultObstacle(0, 39.5, -84.0, 6.2, 0.94, 0.8);
  addHvacUnit(-4.6, 39.5, -84.0, 2.2, 2.0, 2.4);
  addHvacUnit(4.6, 39.5, -84.0, 2.2, 2.0, 2.4);
  addRedEdgeGuide(1.0, 39.5, -95.6, 6.8, 1.3);

  // Gap 2B: 7.5m (-96.5 to -104.0), stepping right to X=+2 and down to Y=38.0
  addBuilding(2, 38.0, -115.0, 12, 22, {
    facadeMat: materials.officeFacadeMid,
    accentStripColor: materials.accentCobalt,
  });
  addPenthouse(-2.6, 38.0, -114.0, 3.0, 3.2, 6.0, 'none');
  addSkylightGrate(2.5, 38.0, -115.0, 3.6, 4.0);
  addRooftopFlag(7.4, 38.0, -121.0, 'orange', 0.8);

  // Narrow Architectural Skybridge spanning Z: -126 to -142 (16m long, 4.0m wide)
  const bridgeLen = 16.0;
  const bridgeW = 4.0;
  const bridgeZ = -134.0;
  addMesh(unitBox, materials.brushedMetal, 2, 37.65, bridgeZ, bridgeW, 0.7, bridgeLen, true, true);
  collision.addBox(2, 37.65, bridgeZ, bridgeW, 0.7, bridgeLen, {
    surface: 'metal',
    mantleable: true,
  });
  // Sleek side steel railings along skybridge
  for (const side of [-1, 1]) {
    const rx = 2 + side * (bridgeW * 0.5 - 0.08);
    addMesh(unitBox, materials.darkSteel, rx, 38.92, bridgeZ, 0.1, 0.08, bridgeLen, true, false);
    addMesh(unitBox, materials.signalRed, rx, 38.52, bridgeZ, 0.08, 0.08, bridgeLen, false, false);
    for (let pz = -127; pz >= -141; pz -= 3.5) {
      addMesh(unitBox, materials.darkSteel, rx, 38.48, pz, 0.1, 0.96, 0.1, true, false);
    }
    collision.addBox(rx, 38.48, bridgeZ, 0.18, 0.96, bridgeLen, {
      surface: 'metal',
      mantleable: false,
    });
  }

  // Launch Pad Building (Z: -142 to -152, Y = 38.0) with Signal Red Springboard Ramp!
  addBuilding(2, 38.0, -147.0, 10, 10, {
    parapetLeft: true,
    parapetRight: true,
    facadeMat: materials.officeFacadeLight,
  });
  addSkylightGrate(2, 38.0, -144.2, 3.6, 2.6);
  addRamp(2, 38.0, 39.18, -149.25, 3.8, 5.5, '-z', {
    isLaunchRamp: true,
    launchBoostY: 10.6,
    launchMinSpeed: 12.6,
  });

  // Gap 2C (Springboard Chasm): 10.5m (-152.0 to -162.5), drop Y=38.0 -> 36.0
  // Building 2C (Z: -162.5 to -188.5, 26m, Y = 36.0)
  addBuilding(2, 36.0, -175.5, 14, 26, {
    facadeMat: materials.officeFacadeLight,
    accentStripColor: materials.accentAmber,
  });
  addSkylightGrate(2, 36.0, -170.5, 4.6, 3.4);
  addRooftopFlag(-4.4, 36.0, -168.0, 'orange', 3.1);

  // Checkpoint 2
  addCheckpointGate(2, 'VENTILATION DECK', 2, 36.0, -181.0, 6.4);

  checkpoints.addHintZone({
    id: 'sec2-ramp',
    text: 'Hit the red launch ramp at sprint speed and jump at the lip',
    min: new THREE.Vector3(-4, 37, -153),
    max: new THREE.Vector3(8, 43, -137),
  });

  // =========================================================================
  // SECTION 3: MECHANICAL DECK / SLIDING CHALLENGE (Z: -188.5 to -295, Y = 36)
  // =========================================================================
  // Building 3A seamlessly connected to 2C (Z: -188.5 to -248.5, 60m long, Y = 36.0)
  addBuilding(2, 36.0, -218.5, 16, 60, {
    deckMat: materials.rooftopConcreteAlt,
    facadeMat: materials.officeFacadeMid,
  });

  // Flanking mechanical chillers giving the rooftop authentic industrial density
  addHvacUnit(-4.6, 36.0, -196.0, 2.6, 2.1, 4.2);
  addHvacUnit(8.4, 36.0, -198.0, 2.6, 2.2, 4.6);
  addHvacUnit(-4.6, 36.0, -210.0, 2.6, 2.0, 4.0);
  addHvacUnit(8.4, 36.0, -214.0, 2.6, 2.2, 4.4);
  addHvacUnit(-4.6, 36.0, -234.0, 2.6, 2.2, 4.6);
  addHvacUnit(8.4, 36.0, -235.0, 2.6, 2.1, 4.2);
  addSkylightGrate(2, 36.0, -209.5, 3.8, 3.0);
  addSkylightGrate(2, 36.0, -223.5, 3.8, 2.8);

  // Sequence of low red ventilation ducts & mid-course vault pipe
  addSlideDuct(2, 36.0, -201.5, 8.8, 1.32, 2.6, 1.3);
  addSlideDuct(2, 36.0, -216.5, 8.8, 1.3, 2.8, 1.3);
  addVaultObstacle(2, 36.0, -229.0, 7.6, 0.92, 0.85);
  addSlideDuct(2, 36.0, -240.5, 8.8, 1.3, 2.5, 1.3);
  addRedEdgeGuide(2, 36.0, -247.6, 8.0, 1.3);

  // Gap 3: 6.5m (-248.5 to -255.0)
  // Building 3B (Z: -255.0 to -295.0, 40m long, Y = 36.0)
  addBuilding(2, 36.0, -275.0, 14, 40, {
    facadeMat: materials.officeFacadeLight,
    accentStripColor: materials.accentCobalt,
  });
  addSlideDuct(2, 36.0, -267.0, 8.4, 1.32, 2.5, 1.25);
  addHvacUnit(-3.8, 36.0, -276.0, 2.2, 1.8, 3.4);
  addHvacUnit(7.8, 36.0, -277.0, 2.2, 1.8, 3.4);
  addRooftopFlag(-4.4, 36.0, -283.0, 'orange', 1.9);

  // Checkpoint 3 (placed early on Building 3B for generous 13.5m Wall-Run setup runway)
  addCheckpointGate(3, 'CANYON WALL RUN', 2, 36.0, -281.5, 6.4);

  // Right-side red guide strip directing player cleanly onto Wall Run Panel 1
  addRedEdgeGuide(4.0, 36.0, -293.6, 3.6, 2.2);

  checkpoints.addHintZone({
    id: 'sec3-chain',
    text: 'Chain Slide (CTRL/C)  •  Vault (E)  •  Slide to preserve momentum',
    min: new THREE.Vector3(-6, 35, -232),
    max: new THREE.Vector3(10, 41, -187),
  });

  // =========================================================================
  // SECTION 4: CANYON WALL RUN (Z: -295 to -416, Y: 36.0 -> 36.5)
  // =========================================================================
  // Gap 4A: 14.0m (-295.0 to -309.0) — crossed via RIGHT Wall Run Panel!
  // Panel inner face at X = +5.2 (center X = +5.8, thickness = 1.2), spanning Z = -293..-311.5
  addWallRunPanel(5.8, 35.2, -302.25, 1.2, 6.8, 18.5);

  checkpoints.addHintZone({
    id: 'sec4-wallrun1',
    text: 'Sprint & jump along the right red wall to Wall Run  •  SPACE kicks off',
    min: new THREE.Vector3(-6, 35, -308),
    max: new THREE.Vector3(10, 43, -278),
  });

  // Building 4A (Z: -309.0 to -335.0, 26m, Y = 36.0)
  addBuilding(1.5, 36.0, -322.0, 13, 26, {
    facadeMat: materials.officeFacadeMid,
    accentStripColor: materials.accentAmber,
  });
  addVaultObstacle(1.5, 36.0, -321.5, 6.8, 0.92, 0.8);
  addHvacUnit(6.6, 36.0, -321.5, 2.4, 2.1, 2.8);
  addSkylightGrate(1.5, 36.0, -314.5, 3.8, 2.8);
  // Left-side red guide strip for Wall Run Panel 2
  addRedEdgeGuide(-1.0, 36.0, -333.6, 3.6, 2.2);

  // Gap 4B: 14.0m (-335.0 to -349.0) — crossed via LEFT Wall Run Panel!
  // Panel inner face at X = -2.2 (center X = -2.8, thickness = 1.2), spanning Z = -333..-351.5
  addWallRunPanel(-2.8, 35.2, -342.25, 1.2, 6.8, 18.5);

  checkpoints.addHintZone({
    id: 'sec4-wallrun2',
    text: 'Switch sides: jump onto the left red wall and kick off across the gap',
    min: new THREE.Vector3(-7, 35, -348),
    max: new THREE.Vector3(9, 43, -327),
  });

  // Building 4B (Z: -349.0 to -375.0, 26m, Y = 36.0)
  addBuilding(2.0, 36.0, -362.0, 14, 26, {
    facadeMat: materials.officeFacadeLight,
  });
  addSkylightGrate(2.0, 36.0, -361.0, 4.4, 3.4);
  addRooftopFlag(-4.4, 36.0, -356.0, 'orange', 2.6);
  addRedEdgeGuide(4.2, 36.0, -373.6, 3.6, 2.2);

  // Gap 4C: 13.0m (-375.0 to -388.0) — RIGHT Wall Run onto elevated Building 4C (Y = 36.5)
  addWallRunPanel(6.0, 35.5, -381.5, 1.2, 7.0, 17.0);

  // Building 4C (Z: -388.0 to -416.0, 28m, Y = 36.5)
  addBuilding(1.5, 36.5, -402.0, 15, 28, {
    facadeMat: materials.officeFacadeMid,
    accentStripColor: materials.accentCobalt,
  });
  addSkylightGrate(1.5, 36.5, -396.0, 4.8, 3.2);

  // Checkpoint 4
  addCheckpointGate(4, 'SKYLINE COMBO', 1.5, 36.5, -408.0, 6.6);

  // =========================================================================
  // SECTION 5: PARKOUR COMBINATION & ZIPLINE (Z: -416 to -586, Y: 36.5 -> 41 -> 28)
  // =========================================================================
  // Building 5A seamlessly continuing from 4C (Z: -416 to -464, 48m long, Y = 36.5)
  addBuilding(1.5, 36.5, -440.0, 15, 48, {
    deckMat: materials.rooftopConcrete,
    facadeMat: materials.officeFacadeLight,
  });
  // Fast combo sequence: Vault -> Slide -> Elevated Terrace Ramp/Mantle -> Right Wall Run!
  addVaultObstacle(1.5, 36.5, -425.0, 7.4, 0.94, 0.85);
  addHvacUnit(-4.6, 36.5, -425.0, 2.4, 2.2, 2.8);
  addHvacUnit(7.6, 36.5, -425.0, 2.4, 2.2, 2.8);

  addSlideDuct(1.5, 36.5, -437.5, 8.6, 1.3, 2.5, 1.3);

  // Stepped upper concrete terrace on the north end of 5A (Y = 37.8, +1.3m rise)
  const terraceGeo = createTiledBox(15, 1.3, 14, 5.5);
  const terraceMesh = new THREE.Mesh(terraceGeo, materials.rooftopConcreteAlt);
  terraceMesh.position.set(1.5, 36.5 + 0.65, -457.0);
  terraceMesh.castShadow = true;
  terraceMesh.receiveShadow = true;
  group.add(terraceMesh);
  collision.addBox(1.5, 36.5 + 0.65, -457.0, 15, 1.3, 14, {
    surface: 'concrete',
    mantleable: true,
  });
  // Smooth center red ramp onto the upper terrace (players can either run up ramp OR leap & mantle edge!)
  addRamp(1.5, 36.5, 37.8, -448.0, 4.2, 4.0, '-z', {
    isLaunchRamp: false,
    material: materials.signalRed,
    surface: 'red',
  });
  addRedEdgeGuide(4.2, 37.8, -462.6, 3.6, 2.2);

  // Gap 5A: 12.5m (-464.0 to -476.5), Y = 37.8 -> 38.5 via Right Wall Run
  addWallRunPanel(6.0, 37.2, -470.25, 1.2, 7.0, 16.5);

  // Building 5B: Zipline Tower Rooftop (Z: -476.5 to -522.0, 45.5m, Y = 38.5 -> 41.0)
  addBuilding(1.5, 38.5, -499.25, 15, 45.5, {
    facadeMat: materials.officeFacadeMid,
    accentStripColor: materials.accentAmber,
  });
  addSkylightGrate(1.5, 38.5, -484.5, 4.2, 3.2);

  // Architectural incline ramp rising smoothly from Y=38.5 -> Y=41.0 onto Zipline Launch Deck
  addRamp(1.5, 38.5, 41.0, -497.5, 7.4, 11.0, '-z', {
    isLaunchRamp: false,
    material: materials.rooftopConcrete,
    surface: 'concrete',
  });
  // Sleek red side trim rails on the incline
  for (const sx of [-2.4, 5.4]) {
    addMesh(unitBox, materials.signalRed, sx, 40.3, -497.5, 0.22, 1.4, 11.0, true, true);
  }

  // Upper Zipline Launch Deck (Z: -503 to -522, Y = 41.0)
  const zipDeckGeo = createTiledBox(15, 2.5, 19, 5.5);
  const zipDeckMesh = new THREE.Mesh(zipDeckGeo, materials.rooftopConcrete);
  zipDeckMesh.position.set(1.5, 39.75, -512.5);
  zipDeckMesh.castShadow = true;
  zipDeckMesh.receiveShadow = true;
  group.add(zipDeckMesh);
  collision.addBox(1.5, 39.75, -512.5, 15, 2.5, 19, {
    surface: 'concrete',
    mantleable: true,
  });

  // Iconic rooftop details inspired by reference 2: dark floor skylight grate + red lattice tower + red ramp!
  addSkylightGrate(1.5, 41.0, -510.5, 3.8, 3.6);
  addRooftopFlag(-5.2, 41.0, -517.0, 'orange', 0.5);
  addRooftopFlag(8.0, 41.0, -516.0, 'orange', 2.4);

  // Signal Red Launch Ramp aligned under the zipline cable
  addRamp(1.5, 41.0, 42.15, -519.25, 3.8, 5.5, '-z', {
    isLaunchRamp: true,
    launchBoostY: 7.4,
    launchMinSpeed: 11.6,
  });

  // Signal Red Zipline Lattice Anchor Tower (left side of ramp, cantilevering cable right over center X=1.5)
  const towerX = -1.6;
  const towerZ = -518.4;
  // Base plate
  addMesh(unitBox, materials.signalRed, towerX, 41.08, towerZ, 1.9, 0.16, 1.9, true, true);
  // 4 tubular vertical steel posts
  for (const ox of [-0.55, 0.55]) {
    for (const oz of [-0.55, 0.55]) {
      addMesh(unitCyl, materials.signalRed, towerX + ox, 44.2, towerZ + oz, 0.085, 6.2, 0.085, true, true);
    }
  }
  // Horizontal lattice braces
  for (const by of [42.6, 44.4, 46.0]) {
    addMesh(unitBox, materials.signalRed, towerX, by, towerZ - 0.55, 1.18, 0.1, 0.1, true, true);
    addMesh(unitBox, materials.signalRed, towerX, by, towerZ + 0.55, 1.18, 0.1, 0.1, true, true);
    addMesh(unitBox, materials.signalRed, towerX - 0.55, by, towerZ, 0.1, 0.1, 1.18, true, true);
    addMesh(unitBox, materials.signalRed, towerX + 0.55, by, towerZ, 0.1, 0.1, 1.18, true, true);
  }
  // Electrical box mounted on tower front
  addMesh(unitBox, materials.signalRed, towerX, 42.3, towerZ + 0.72, 0.88, 1.15, 0.34, true, true);
  // Overhead cantilever arm stretching to X = +1.5 to hold the zipline cable directly above the launch ramp
  addMesh(unitBox, materials.signalRed, 0.0, 45.6, towerZ, 3.6, 0.22, 0.24, true, true);
  addMesh(unitBox, materials.darkSteel, 1.5, 45.35, towerZ, 0.32, 0.45, 0.38, true, true);
  collision.addBox(towerX, 44.0, towerZ, 1.4, 6.0, 1.4, {
    surface: 'red',
    mantleable: false,
  });

  // Zipline Cable stretching 54m diagonally down across the skyline chasm to Building 6A!
  const zipStart = new THREE.Vector3(1.5, 45.2, -518.4);
  const zipEnd = new THREE.Vector3(1.5, 31.35, -572.4);
  const zipVec = new THREE.Vector3().subVectors(zipEnd, zipStart);
  const zipLen = zipVec.length();
  const zipMid = new THREE.Vector3().addVectors(zipStart, zipEnd).multiplyScalar(0.5);

  const cableGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, zipLen, 8));
  const cableMesh = new THREE.Mesh(cableGeo, materials.ziplineCable);
  cableMesh.position.copy(zipMid);
  cableMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), zipVec.clone().normalize());
  cableMesh.castShadow = true;
  group.add(cableMesh);

  // Slim Signal Red guide cable just above main steel cable for long-range readability
  const guideGeo = trackGeo(new THREE.CylinderGeometry(0.015, 0.015, zipLen, 8));
  const wireMesh = new THREE.Mesh(guideGeo, materials.signalRedGlow);
  wireMesh.position.copy(zipMid).add(new THREE.Vector3(0, 0.05, 0));
  wireMesh.quaternion.copy(cableMesh.quaternion);
  group.add(wireMesh);

  collision.addZipline('skyline-zipline', zipStart, zipEnd, 20.5, 2.45);

  // Corridor clearance along zipline chasm
  corridorBounds.push({
    minX: -12,
    maxX: 15,
    minZ: -575,
    maxZ: -518,
  });

  checkpoints.addHintZone({
    id: 'sec5-zipline',
    text: 'Jump off the red ramp to grab the Zipline  •  SPACE dismounts early',
    min: new THREE.Vector3(-6, 39, -523),
    max: new THREE.Vector3(9, 47, -502),
  });

  // =========================================================================
  // SECTION 6: FINAL SPRINT TO THE SPIRE (Z: -562 to -735, Y: 28 -> 29)
  // =========================================================================
  // Building 6A: Generous Zipline Catch Deck (Z: -562 to -602, 40m, Y = 28.0)
  addBuilding(1.5, 28.0, -582.0, 17, 40, {
    facadeMat: materials.officeFacadeLight,
    accentStripColor: materials.accentCobalt,
  });

  // Receiving red anchor gantry for the zipline cable on the right side (keeps landing lane totally clear!)
  addMesh(unitBox, materials.signalRed, 4.8, 29.8, -572.4, 0.36, 3.6, 0.36, true, true);
  addMesh(unitBox, materials.signalRed, 3.1, 31.45, -572.4, 3.7, 0.22, 0.24, true, true);
  addMesh(unitBox, materials.darkSteel, 1.5, 31.35, -572.4, 0.3, 0.32, 0.32, true, true);
  collision.addBox(4.8, 29.8, -572.4, 0.5, 3.6, 0.5, { surface: 'red', mantleable: false });

  // Checkpoint 5
  addCheckpointGate(5, 'FINAL SPRINT', 1.5, 28.0, -584.0, 6.8);

  // Fast vault obstacle right before final sprint jumps
  addVaultObstacle(1.5, 28.0, -593.5, 7.6, 0.92, 0.8);
  addRedEdgeGuide(1.5, 28.0, -601.1, 8.2, 1.3);

  // Gap 6A: 7.5m (-602.0 to -609.5)
  // Building 6B: Slide-to-Ramp Deck (Z: -609.5 to -641.5, 32m, Y = 28.0)
  addBuilding(1.5, 28.0, -625.5, 14, 32, {
    facadeMat: materials.officeFacadeMid,
    accentStripColor: materials.accentAmber,
  });
  addSlideDuct(1.5, 28.0, -622.5, 8.6, 1.32, 2.4, 1.25);
  addSkylightGrate(1.5, 28.0, -631.0, 3.8, 3.0);
  // Signal Red Finale Launch Ramp!
  addRamp(1.5, 28.0, 29.2, -638.75, 4.0, 5.5, '-z', {
    isLaunchRamp: true,
    launchBoostY: 10.8,
    launchMinSpeed: 12.8,
  });

  // Gap 6B: 10.5m (-641.5 to -652.0), landing Y = 28.5
  // Building 6C: Final Wall-Run Approach (Z: -652.0 to -678.0, 26m, Y = 28.5)
  addBuilding(1.5, 28.5, -665.0, 14, 26, {
    facadeMat: materials.officeFacadeLight,
  });
  addSkylightGrate(1.5, 28.5, -664.0, 4.4, 3.4);
  addRooftopFlag(7.8, 28.5, -660.0, 'red', 1.2);
  addRedEdgeGuide(-1.2, 28.5, -676.6, 3.6, 2.2);

  // Gap 6C: 12.5m (-678.0 to -690.5) via LEFT Wall Run Panel into the Finish Plaza!
  addWallRunPanel(-3.0, 27.8, -684.25, 1.2, 7.2, 16.5);

  // Building 6D: FINISH HELIPAD PLAZA (Z: -690.5 to -734.5, 44m, width 21m, Y = 29.0)
  addBuilding(1.5, 29.0, -712.5, 21, 44, {
    parapetFront: true,
    facadeMat: materials.officeFacadeLight,
    accentStripColor: materials.signalRed,
  });

  // Crisp Helipad Decal Deck
  const helipadGeo = trackGeo(new THREE.PlaneGeometry(14.5, 14.5));
  const helipadMesh = new THREE.Mesh(helipadGeo, materials.helipadDeck);
  helipadMesh.rotation.x = -Math.PI * 0.5;
  helipadMesh.position.set(1.5, 29.03, -717.5);
  helipadMesh.receiveShadow = true;
  group.add(helipadMesh);

  // Red finish threshold stripes
  addMesh(unitBox, materials.signalRed, 1.5, 29.04, -706.5, 13.5, 0.08, 1.2, false, true);

  // Towering Iconic Crimson Finish Gate & Spire Beacon (visible across the skyline!)
  const finishBeacon = new THREE.Group();
  finishBeacon.position.set(1.5, 29.0, -706.5);
  group.add(finishBeacon);

  const addBeaconPart = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = true;
    m.receiveShadow = true;
    finishBeacon.add(m);
    return m;
  };

  // Twin monumental architectural white-and-red finish towers
  for (const side of [-1, 1]) {
    const px = side * 6.4;
    addBeaconPart(unitBox, materials.wallConcrete, px, 6.5, 0, 1.2, 13.0, 1.4);
    addBeaconPart(unitBox, materials.signalRed, px - side * 0.52, 6.5, 0, 0.22, 12.2, 0.9);
    // Tall crimson spire antenna visible from far across the course
    addBeaconPart(unitCyl, materials.signalRedGlow, px, 19.5, 0, 0.14, 14.0, 0.14);
  }
  // Bold red overhead gantry bridge (proud of pillars by 0.08m front & back — zero z-fighting)
  addBeaconPart(unitBox, materials.signalRed, 0, 9.2, 0, 14.3, 1.15, 1.56);
  addBeaconPart(unitBox, materials.signalRedGlow, 0, 8.5, 0, 11.4, 0.22, 0.35);

  // Ceremonial crimson flags flanking the finish plaza
  addRooftopFlag(-8.2, 29.0, -699.0, 'red', 0.3);
  addRooftopFlag(11.2, 29.0, -699.0, 'red', 1.7);
  addRooftopFlag(-8.2, 29.0, -726.0, 'red', 2.9);
  addRooftopFlag(11.2, 29.0, -726.0, 'red', 0.9);

  // Finish Trigger Zone (spans entire finish gate & helipad)
  checkpoints.setFinishZone({
    triggerMin: new THREE.Vector3(-9.0, 28.0, -733.0),
    triggerMax: new THREE.Vector3(12.0, 42.0, -705.5),
  });

  checkpoints.addHintZone({
    id: 'sec6-finish',
    text: 'Final sprint — cross the crimson Finish Gate ahead!',
    min: new THREE.Vector3(-7, 27, -705),
    max: new THREE.Vector3(10, 36, -650),
  });

  return {
    group,
    collision,
    checkpoints,
    spawnPosition,
    spawnYaw,
    finishBeacon,
    animatedFlags,
    corridorBounds,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
    },
  };
}
