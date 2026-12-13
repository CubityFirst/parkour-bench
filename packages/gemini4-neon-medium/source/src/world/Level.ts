import * as THREE from 'three';
import { CheckpointManager } from './Checkpoints';
import { CollisionWorld } from './CollisionWorld';
import { MaterialPalette } from './Materials';

export interface LevelBuildResult {
  group: THREE.Group;
  spawnPosition: THREE.Vector3;
  spawnYaw: number;
  dispose: () => void;
}

/**
 * Builds the complete 6-section Mirror's Edge-inspired rooftop parkour level.
 * Every gap, slide duct, vault barrier, and wall-run panel is calibrated to PlayerPhysics constants.
 */
export function buildLevel(
  world: CollisionWorld,
  checkpoints: CheckpointManager,
  mats: MaterialPalette
): LevelBuildResult {
  const group = new THREE.Group();
  const geometries: THREE.BufferGeometry[] = [];
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  geometries.push(unitBox);

  const addMesh = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(unitBox, mat);
    mesh.position.set(cx, cy, cz);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);
    return mesh;
  };

  const addSolidBox = (
    cx: number,
    cy: number,
    cz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
    options?: {
      wallRunnable?: boolean;
      vaultable?: boolean;
      mantleable?: boolean;
      castShadow?: boolean;
      receiveShadow?: boolean;
    }
  ): THREE.Mesh => {
    world.addBox(cx, cy, cz, sx, sy, sz, options);
    return addMesh(
      cx,
      cy,
      cz,
      sx,
      sy,
      sz,
      mat,
      options?.castShadow ?? true,
      options?.receiveShadow ?? true
    );
  };

  /**
   * Builds a full white architectural building topped with a crisp rooftop slab,
   * dark perimeter trim, optional side parapets, and glass-banded tower shaft below.
   */
  const addRooftopBuilding = (
    cx: number,
    topY: number,
    zStart: number,
    zEnd: number,
    width: number,
    opts?: {
      leftParapet?: boolean;
      rightParapet?: boolean;
      backParapet?: boolean;
      redLaunchEdge?: boolean;
      redLandingEdge?: boolean;
      grateOffsets?: Array<{ x: number; z: number }>;
    }
  ): void => {
    const length = Math.abs(zStart - zEnd);
    const cz = (zStart + zEnd) * 0.5;
    const slabThickness = 1.6;
    const shaftHeight = 76;

    // Collidable rooftop slab
    addSolidBox(
      cx,
      topY - slabThickness * 0.5,
      cz,
      width,
      slabThickness,
      length,
      mats.whiteConcrete,
      { mantleable: true, castShadow: true, receiveShadow: true }
    );

    // Building shaft below the roof (visual + solid if player falls against side)
    addMesh(
      cx,
      topY - slabThickness - shaftHeight * 0.5,
      cz,
      width - 0.3,
      shaftHeight,
      length - 0.3,
      mats.glassBlue,
      false,
      true
    );

    // Dark coping strip around top perimeter
    addMesh(cx, topY - 0.14, zStart - 0.15, width + 0.15, 0.28, 0.3, mats.darkTrim, false, true);
    addMesh(cx, topY - 0.14, zEnd + 0.15, width + 0.15, 0.28, 0.3, mats.darkTrim, false, true);
    addMesh(cx - width * 0.5 + 0.15, topY - 0.14, cz, 0.3, 0.28, length, mats.darkTrim, false, true);
    addMesh(cx + width * 0.5 - 0.15, topY - 0.14, cz, 0.3, 0.28, length, mats.darkTrim, false, true);

    // Low side parapets (keep open if wall-run or jump edge)
    if (opts?.leftParapet) {
      addSolidBox(cx - width * 0.5 + 0.3, topY + 0.45, cz, 0.55, 0.9, length - 1.0, mats.lightConcrete, {
        mantleable: false,
      });
    }
    if (opts?.rightParapet) {
      addSolidBox(cx + width * 0.5 - 0.3, topY + 0.45, cz, 0.55, 0.9, length - 1.0, mats.lightConcrete, {
        mantleable: false,
      });
    }
    if (opts?.backParapet) {
      addSolidBox(cx, topY + 0.55, zStart - 0.3, width, 1.1, 0.6, mats.lightConcrete, {
        mantleable: false,
      });
    }

    // Runner Vision red launch strip at the far (-Z) edge
    if (opts?.redLaunchEdge) {
      addMesh(cx, topY + 0.03, zEnd + 1.4, Math.min(5.2, width * 0.45), 0.06, 2.6, mats.runnerRedEmissive, false, true);
      // Small red launch wedge visual (like ref-2-rooftop)
      const ramp = new THREE.Mesh(unitBox, mats.runnerRed);
      ramp.position.set(cx, topY + 0.12, zEnd + 1.1);
      ramp.scale.set(Math.min(3.6, width * 0.35), 0.12, 2.2);
      ramp.rotation.x = 0.09;
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      group.add(ramp);
    }

    // Subtle red edge stripe on landing edge
    if (opts?.redLandingEdge) {
      addMesh(cx, topY + 0.025, zStart - 0.65, Math.min(6.0, width * 0.5), 0.05, 0.9, mats.runnerRed, false, true);
    }

    // Decorative dark rooftop grates (like ref-2-rooftop)
    if (opts?.grateOffsets) {
      for (const g of opts.grateOffsets) {
        addMesh(cx + g.x, topY + 0.03, g.z, 2.6, 0.06, 2.6, mats.grate, false, true);
      }
    }
  };

  /**
   * Builds a red Runner-Vision vault obstacle (press E to vault).
   */
  const addVaultBarrier = (cx: number, floorY: number, cz: number, width = 5.4): void => {
    const h = 1.05;
    const d = 0.85;
    // White base + vivid red top bar
    addSolidBox(cx, floorY + h * 0.5, cz, width, h, d, mats.runnerRed, {
      vaultable: true,
      mantleable: true,
    });
    // White side endcaps for crisp Mirror's Edge contrast
    addMesh(cx - width * 0.5 - 0.18, floorY + h * 0.5, cz, 0.36, h + 0.06, d + 0.12, mats.whiteConcrete);
    addMesh(cx + width * 0.5 + 0.18, floorY + h * 0.5, cz, 0.36, h + 0.06, d + 0.12, mats.whiteConcrete);
  };

  /**
   * Builds a low ventilation duct bridge that requires sliding underneath (clearance 1.25m).
   */
  const addSlideDuct = (
    cx: number,
    floorY: number,
    cz: number,
    spanWidth: number,
    depth: number,
    accentRed = true
  ): void => {
    const clearance = 1.26;
    const ductHeight = 1.35;
    // Overhead low beam collider
    addSolidBox(
      cx,
      floorY + clearance + ductHeight * 0.5,
      cz,
      spanWidth,
      ductHeight,
      depth,
      accentRed ? mats.runnerRed : mats.ventMetal,
      { mantleable: false }
    );
    // Support pillars on left and right edges (outside the slide lane)
    const pillarW = 1.1;
    addSolidBox(
      cx - spanWidth * 0.5 + pillarW * 0.5,
      floorY + (clearance + ductHeight) * 0.5,
      cz,
      pillarW,
      clearance + ductHeight,
      depth,
      mats.whiteConcrete,
      { mantleable: false }
    );
    addSolidBox(
      cx + spanWidth * 0.5 - pillarW * 0.5,
      floorY + (clearance + ductHeight) * 0.5,
      cz,
      pillarW,
      clearance + ductHeight,
      depth,
      mats.whiteConcrete,
      { mantleable: false }
    );
    // Rooftop white cowling on top
    addMesh(cx, floorY + clearance + ductHeight + 0.2, cz, spanWidth + 0.2, 0.4, depth + 0.2, mats.whiteConcrete);
  };

  /**
   * Builds a tall wall-run panel with Runner Vision red stripe beside a rooftop gap.
   */
  const addWallRunPanel = (
    x: number,
    floorY: number,
    zStart: number,
    zEnd: number,
    side: 'left' | 'right'
  ): void => {
    const length = Math.abs(zStart - zEnd);
    const cz = (zStart + zEnd) * 0.5;
    const wallHeight = 7.0;
    const thickness = 1.4;
    const dirSign = side === 'right' ? 1 : -1;

    // Collidable wall-run surface
    addSolidBox(
      x + dirSign * (thickness * 0.5),
      floorY + wallHeight * 0.5 - 0.5,
      cz,
      thickness,
      wallHeight,
      length,
      mats.whiteConcrete,
      { wallRunnable: true, mantleable: false }
    );

    // Vivid red runner-vision band facing the player
    addMesh(
      x - dirSign * 0.04,
      floorY + 2.2,
      cz,
      0.08,
      2.6,
      length - 0.6,
      mats.cautionStripe,
      false,
      true
    );

    // Tall architectural backing tower behind the wall so it looks grounded in the skyline
    addMesh(
      x + dirSign * 6.5,
      floorY - 22,
      cz,
      11.5,
      62,
      length + 4,
      mats.glassDark,
      false,
      true
    );
  };

  /**
   * Decorative rooftop AC unit / mechanical box on the flanks (adds Mirror's Edge realism without blocking the route).
   */
  const addMechanicalUnit = (x: number, floorY: number, z: number, sx = 2.4, sy = 1.6, sz = 3.2): void => {
    addSolidBox(x, floorY + sy * 0.5, z, sx, sy, sz, mats.ventMetal, { mantleable: true });
    addMesh(x, floorY + sy + 0.08, z, sx * 0.8, 0.16, sz * 0.8, mats.darkTrim, false, true);
  };

  /**
   * Red truss mast & cable accent (inspired directly by reference images 1 and 2).
   */
  const addRedTrussTower = (x: number, floorY: number, z: number, height = 8.5): void => {
    const legOff = 0.65;
    for (const dx of [-legOff, legOff]) {
      for (const dz of [-legOff, legOff]) {
        addMesh(x + dx, floorY + height * 0.5, z + dz, 0.16, height, 0.16, mats.runnerRed);
      }
    }
    for (let y = 1.8; y < height; y += 2.0) {
      addMesh(x, floorY + y, z - legOff, legOff * 2, 0.12, 0.12, mats.runnerRed);
      addMesh(x, floorY + y, z + legOff, legOff * 2, 0.12, 0.12, mats.runnerRed);
      addMesh(x - legOff, floorY + y, z, 0.12, 0.12, legOff * 2, mats.runnerRed);
      addMesh(x + legOff, floorY + y, z, 0.12, 0.12, legOff * 2, mats.runnerRed);
    }
    // Base plate + red electrical cabinet
    addMesh(x, floorY + 0.1, z, 2.0, 0.2, 2.0, mats.runnerRed);
    addMesh(x, floorY + 1.4, z + legOff + 0.25, 1.0, 1.3, 0.45, mats.runnerRed);
  };

  /**
   * Checkpoint visual arch (clean white pillars + subtle red top bar).
   */
  const addCheckpointGate = (cx: number, floorY: number, cz: number, width = 7.0): void => {
    const h = 4.2;
    addMesh(cx - width * 0.5, floorY + h * 0.5, cz, 0.35, h, 0.35, mats.darkTrim);
    addMesh(cx + width * 0.5, floorY + h * 0.5, cz, 0.35, h, 0.35, mats.darkTrim);
    addMesh(cx, floorY + h, cz, width + 0.5, 0.24, 0.4, mats.runnerRedEmissive);
  };

  // =========================================================================
  // SECTION 1 — MOVEMENT TUTORIAL (Z: +6 to -81, Y = 40)
  // =========================================================================
  const spawnPosition = new THREE.Vector3(0, 40.05, 2.0);
  const spawnYaw = 0; // Facing -Z

  addRooftopBuilding(0, 40, 6, -42, 18, {
    leftParapet: true,
    rightParapet: true,
    backParapet: true,
    redLaunchEdge: true,
    grateOffsets: [
      { x: 0, z: -4 },
      { x: -4.5, z: -21 },
      { x: 4.5, z: -36 },
    ],
  });

  // Iconic red start door behind player
  addMesh(0, 41.6, 5.1, 2.4, 3.2, 0.35, mats.runnerRed);
  addMesh(0, 43.3, 5.1, 3.0, 0.35, 0.5, mats.darkTrim);
  addRedTrussTower(-6.5, 40, -38, 9.0);
  addMechanicalUnit(6.5, 40, -8, 2.6, 1.8, 4.0);
  addMechanicalUnit(-6.6, 40, -21, 2.4, 1.6, 3.6);

  // Tutorial Vault Obstacle
  addVaultBarrier(0, 40, -14, 5.6);

  // Tutorial Slide Duct
  addSlideDuct(0, 40, -28, 10.0, 3.2, true);

  // Rooftop 1B after short 5.0m tutorial jump (Z: -47 to -81)
  addRooftopBuilding(0, 40, -47, -81, 16, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
    grateOffsets: [{ x: 0, z: -60 }, { x: 0, z: -76 }],
  });
  addMechanicalUnit(-5.8, 40, -64, 2.2, 1.6, 3.8);
  addMechanicalUnit(5.8, 40, -68, 2.2, 1.8, 3.2);
  addCheckpointGate(0, 40, -53, 8.0);

  checkpoints.addCheckpoint({
    index: 0,
    name: 'START',
    sectionLabel: 'SECTION 1 / 6 — MOVEMENT TUTORIAL',
    spawnPosition: spawnPosition.clone(),
    spawnYaw,
    triggerCenter: new THREE.Vector3(0, 42, 2),
    triggerHalfExtents: new THREE.Vector3(8, 4, 4),
  });

  checkpoints.addHintZone({
    center: new THREE.Vector3(0, 42, -4),
    halfExtents: new THREE.Vector3(8, 4, 8),
    text: 'WASD to Move  •  Hold SHIFT to Sprint  •  Press E to Vault the red barrier',
  });
  checkpoints.addHintZone({
    center: new THREE.Vector3(0, 42, -22),
    halfExtents: new THREE.Vector3(8, 4, 5.5),
    text: 'Hold CTRL or C while running to SLIDE underneath the red duct',
  });
  checkpoints.addHintZone({
    center: new THREE.Vector3(0, 42, -37),
    halfExtents: new THREE.Vector3(8, 4, 5),
    text: 'Sprint and press SPACE at the red edge to leap across the gap',
  });

  // =========================================================================
  // SECTION 2 — ROOFTOP JUMPS (Z: -81 to -181.2)
  // =========================================================================
  checkpoints.addCheckpoint({
    index: 1,
    name: 'ROOFTOP JUMPS',
    sectionLabel: 'SECTION 2 / 6 — ROOFTOP JUMPS',
    spawnPosition: new THREE.Vector3(0, 40.05, -53),
    spawnYaw: 0,
    triggerCenter: new THREE.Vector3(0, 42, -53),
    triggerHalfExtents: new THREE.Vector3(8, 4, 3),
  });

  // Gap 1: 6.5m (-81 to -87.5) -> Rooftop 2A (Y = 39.5)
  addRooftopBuilding(0, 39.5, -87.5, -109.5, 14, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    grateOffsets: [{ x: 0, z: -98 }],
  });
  addRedTrussTower(5.0, 39.5, -93, 7.5);

  // Narrow connecting skybridge (Z: -109.5 to -126, width 3.6m)
  addSolidBox(1.2, 39.1, -117.75, 3.8, 0.8, 17.0, mats.whiteConcrete, { mantleable: true });
  // Red bridge side rails (visual)
  addMesh(-0.65, 39.95, -117.75, 0.14, 0.9, 16.5, mats.runnerRed);
  addMesh(3.05, 39.95, -117.75, 0.14, 0.9, 16.5, mats.runnerRed);

  // Rooftop 2B (Z: -126 to -144, shifted right X = +2.5, Y = 39.5)
  addRooftopBuilding(2.5, 39.5, -126, -144, 14, {
    leftParapet: true,
    rightParapet: true,
    redLaunchEdge: true,
    grateOffsets: [{ x: 0, z: -135 }],
  });
  addMechanicalUnit(7.2, 39.5, -133, 2.2, 1.7, 4.0);

  // Gap 2: 7.0m (-144 to -151) -> Rooftop 2C (Y = 39.0, X = +2.5)
  addRooftopBuilding(2.5, 39.0, -151, -175, 16, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
    grateOffsets: [{ x: 0, z: -162 }],
  });
  // Mid-roof vaultable AC block to keep flow exciting
  addVaultBarrier(2.5, 39.0, -163, 4.8);

  // =========================================================================
  // SECTION 3 — SLIDING CHALLENGE (Z: -181.2 to -245.2, Y = 39.0)
  // =========================================================================
  // Gap 3: 6.2m (-175 to -181.2) onto Section 3 rooftop
  addRooftopBuilding(0, 39.0, -181.2, -245.2, 18, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
    grateOffsets: [
      { x: 0, z: -190 },
      { x: 0, z: -206 },
      { x: 0, z: -227 },
    ],
  });
  addCheckpointGate(0, 39.0, -186, 8.5);
  checkpoints.addCheckpoint({
    index: 2,
    name: 'SLIDING CHALLENGE',
    sectionLabel: 'SECTION 3 / 6 — SLIDING CHALLENGE',
    spawnPosition: new THREE.Vector3(0, 39.05, -186),
    spawnYaw: 0,
    triggerCenter: new THREE.Vector3(0, 41, -186),
    triggerHalfExtents: new THREE.Vector3(9, 4, 3),
  });
  checkpoints.addHintZone({
    center: new THREE.Vector3(0, 41, -191),
    halfExtents: new THREE.Vector3(8, 4, 5),
    text: 'Chain sprints and slides under the ventilation ducts — jump out of slides to keep speed!',
  });

  // Three low ventilation structures + a vault in between
  addSlideDuct(0, 39.0, -198, 14.0, 3.6, true);
  addSlideDuct(0, 39.0, -213, 14.0, 4.4, true);
  addVaultBarrier(0, 39.0, -222, 6.2);
  addSlideDuct(0, 39.0, -233.5, 14.0, 4.8, true);

  // =========================================================================
  // SECTION 4 — WALL RUN (Z: -251.2 to -342.7, Y = 39.0)
  // =========================================================================
  // Gap 6.0m (-245.2 to -251.2) -> Rooftop 4A
  addRooftopBuilding(0, 39.0, -251.2, -271.2, 16, {
    leftParapet: true,
    rightParapet: false,
    redLandingEdge: true,
    redLaunchEdge: true,
  });
  addCheckpointGate(0, 39.0, -255, 8.0);
  checkpoints.addCheckpoint({
    index: 3,
    name: 'WALL RUN',
    sectionLabel: 'SECTION 4 / 6 — WALL RUN',
    spawnPosition: new THREE.Vector3(0, 39.05, -255),
    spawnYaw: 0,
    triggerCenter: new THREE.Vector3(0, 41, -255),
    triggerHalfExtents: new THREE.Vector3(8, 4, 3),
  });
  checkpoints.addHintZone({
    center: new THREE.Vector3(0, 41, -264),
    halfExtents: new THREE.Vector3(8, 4, 6),
    text: 'WALL RUN: Sprint and jump toward the red wall on your RIGHT, then press SPACE to wall-jump!',
  });

  // 13.5m Abyss (-271.2 to -284.7) with RIGHT-SIDE wall-run wall
  addWallRunPanel(5.2, 39.0, -268.5, -287.5, 'right');

  // Rooftop 4B (Z: -284.7 to -304.7)
  addRooftopBuilding(0, 39.0, -284.7, -304.7, 16, {
    leftParapet: false,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
    grateOffsets: [{ x: 0, z: -294 }],
  });
  checkpoints.addHintZone({
    center: new THREE.Vector3(0, 41, -298),
    halfExtents: new THREE.Vector3(8, 4, 5),
    text: 'Now wall-run along the red wall on your LEFT!',
  });

  // 13.8m Abyss (-304.7 to -318.5) with LEFT-SIDE wall-run wall
  addWallRunPanel(-5.2, 39.0, -302.0, -321.5, 'left');

  // Rooftop 4C (Z: -318.5 to -342.5)
  addRooftopBuilding(0, 39.0, -318.5, -342.5, 16, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
    grateOffsets: [{ x: 0, z: -331 }],
  });
  addRedTrussTower(-5.8, 39.0, -329, 8.5);

  // =========================================================================
  // SECTION 5 — PARKOUR COMBINATION (Z: -349 to -421.5)
  // =========================================================================
  addCheckpointGate(0, 39.0, -323, 8.0);
  checkpoints.addCheckpoint({
    index: 4,
    name: 'PARKOUR COMBINATION',
    sectionLabel: 'SECTION 5 / 6 — PARKOUR COMBINATION',
    spawnPosition: new THREE.Vector3(0, 39.05, -323),
    spawnYaw: 0,
    triggerCenter: new THREE.Vector3(0, 41, -323),
    triggerHalfExtents: new THREE.Vector3(8, 4, 3),
  });

  // Gap 6.5m (-342.5 to -349.0) -> Rooftop 5A (Y = 38.5)
  addRooftopBuilding(0, 38.5, -349.0, -375.0, 16, {
    leftParapet: true,
    rightParapet: false,
    redLandingEdge: true,
    redLaunchEdge: true,
  });
  // Combo: Vault -> Slide -> Wall-Run!
  addVaultBarrier(0, 38.5, -357, 5.8);
  addSlideDuct(0, 38.5, -366.5, 12.5, 3.6, true);

  // Right-side Wall-Run across 13.5m gap (-375.0 to -388.5)
  addWallRunPanel(5.2, 38.5, -372.5, -391.0, 'right');

  // Rooftop 5B (Z: -388.5 to -414.5, Y = 38.0)
  addRooftopBuilding(0, 38.0, -388.5, -414.5, 16, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
    grateOffsets: [{ x: 0, z: -407 }],
  });
  addVaultBarrier(0, 38.0, -397, 5.4);
  addMechanicalUnit(-6.0, 38.0, -404, 2.4, 1.8, 3.8);
  addMechanicalUnit(6.0, 38.0, -404, 2.4, 1.8, 3.8);

  // =========================================================================
  // SECTION 6 — FINAL SPRINT & FINISH LINE (Z: -421.3 to -537)
  // =========================================================================
  // Gap 6.8m (-414.5 to -421.3) -> Section 6 Start Rooftop (Y = 37.5)
  addRooftopBuilding(0, 37.5, -421.3, -443.3, 18, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
    grateOffsets: [{ x: 0, z: -434 }],
  });
  addCheckpointGate(0, 37.5, -426, 8.5);
  checkpoints.addCheckpoint({
    index: 5,
    name: 'FINAL SPRINT',
    sectionLabel: 'SECTION 6 / 6 — FINAL SPRINT',
    spawnPosition: new THREE.Vector3(0, 37.55, -426),
    spawnYaw: 0,
    triggerCenter: new THREE.Vector3(0, 39.5, -426),
    triggerHalfExtents: new THREE.Vector3(9, 4, 3),
  });
  checkpoints.addHintZone({
    center: new THREE.Vector3(0, 39.5, -432),
    halfExtents: new THREE.Vector3(8, 4, 5),
    text: 'FINAL SPRINT — Push your momentum all the way to the red finish gate!',
  });

  // Gap 6.8m (-443.3 to -450.1) -> Rooftop 6A (Y = 37.0)
  addRooftopBuilding(0, 37.0, -450.1, -468.1, 14, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
  });
  addVaultBarrier(0, 37.0, -459, 5.2);

  // Gap 7.0m (-468.1 to -475.1) -> Rooftop 6B (Y = 36.5)
  addRooftopBuilding(0, 36.5, -475.1, -493.1, 14, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    redLaunchEdge: true,
  });
  addSlideDuct(0, 36.5, -484, 11.5, 3.6, true);

  // Gap 7.2m (-493.1 to -500.3) -> Finish Plaza Rooftop (Y = 36.0)
  addRooftopBuilding(0, 36.0, -500.3, -537.0, 22, {
    leftParapet: true,
    rightParapet: true,
    redLandingEdge: true,
    grateOffsets: [
      { x: 0, z: -508 },
      { x: -6, z: -524 },
      { x: 6, z: -524 },
    ],
  });
  // Back wall on finish plaza so player doesn't overshoot off the world
  addSolidBox(0, 37.0, -536.5, 22, 2.0, 0.8, mats.whiteConcrete, { mantleable: false });

  // Grand Red Finish Gantry + Glowing Finish Plane + Twin Red Truss Towers
  addRedTrussTower(-8.2, 36.0, -523, 12.0);
  addRedTrussTower(8.2, 36.0, -523, 12.0);
  addMesh(0, 42.6, -523, 17.6, 1.2, 1.0, mats.runnerRedEmissive);
  addMesh(0, 36.04, -523, 16.0, 0.08, 2.6, mats.cautionStripe, false, true);

  // Translucent red laser curtain at finish line
  const curtainGeo = new THREE.PlaneGeometry(15.2, 6.2);
  geometries.push(curtainGeo);
  const curtain = new THREE.Mesh(curtainGeo, mats.finishGlow);
  curtain.position.set(0, 39.2, -523);
  group.add(curtain);

  checkpoints.setFinishZone({
    center: new THREE.Vector3(0, 39.5, -523.5),
    halfExtents: new THREE.Vector3(9.5, 4.5, 3.0),
  });
  checkpoints.fallRespawnY = 14.0;

  return {
    group,
    spawnPosition,
    spawnYaw,
    dispose() {
      for (const g of geometries) g.dispose();
    },
  };
}
