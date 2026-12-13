import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import { WorldMaterials } from './Materials';
import { CheckpointSystem } from './Checkpoints';

export interface KeepOutZone {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export class Level {
  public readonly group = new THREE.Group();
  public readonly keepOutZones: KeepOutZone[] = [];
  public readonly killY = 18;
  private readonly animatedBeacons: THREE.Mesh[] = [];
  private readonly disposables: THREE.BufferGeometry[] = [];
  private readonly extraMaterials: THREE.Material[] = [];

  public build(
    collision: CollisionWorld,
    checkpoints: CheckpointSystem,
    materials: WorldMaterials
  ): THREE.Group {
    collision.clear();
    this.keepOutZones.length = 0;

    // =========================================================================
    // SECTION 1 — MOVEMENT TUTORIAL ("LAUNCH DECK")
    // =========================================================================
    checkpoints.startPos.set(0, 48.02, 2);
    checkpoints.startYaw = 0; // Facing -Z

    // Rooftop 1A: Wide sunlit starting deck
    this.addRooftop(collision, materials, -8, 8, -30, 8, 48, {
      trimNorth: false,
      facade: 'ribbon',
    });
    // Rooftop stair access penthouse behind player with iconic red exit door
    this.addPenthouse(collision, materials, -3.4, 3.4, 4.5, 7.8, 48, 3.4, 'south');
    this.addSkylightGrate(materials, -4.5, 48, -6, 2.8, 3.6);
    this.addSkylightGrate(materials, 4.5, 48, -11, 2.8, 3.6);
    this.addHVAC(collision, materials, -6.4, 48, -22, 2.2, 1.35, 3.2);
    this.addHVAC(collision, materials, 6.4, 48, -23, 2.2, 1.35, 2.8);

    // Tutorial Obstacle 1: Red Vault Barrier
    this.addVaultBarrier(collision, materials, -4.8, 4.8, -17.4, -16.6, 48, 1.02);
    this.addSideRail(collision, materials, -8, -4.8, -17.1, -16.9, 48, 1.15);
    this.addSideRail(collision, materials, 4.8, 8, -17.1, -16.9, 48, 1.15);

    // Red launch strip for first short gap (5m)
    this.addLaunchRamp(collision, materials, -3.2, 3.2, -30, -27.2, 'z', 48.32, 48, true);

    // Tutorial Rooftop 1B
    this.addRooftop(collision, materials, -8, 8, -66, -35, 48, {
      trimSouth: false,
      trimNorth: false,
      facade: 'ribbonOrange',
    });
    this.addSkylightGrate(materials, 0, 48, -41, 3.6, 2.6);

    // Tutorial Obstacle 3: Low Red Ventilation Duct (slide underneath)
    this.addSlideDuct(collision, materials, -8, 8, -54, -49, 48, 1.22, 1.85);

    // Ramp up to Checkpoint 1 Plaza (48 -> 50)
    this.addRampBlock(collision, materials, -5.5, 5.5, -70, -66, 'z', 50, 48, false);
    this.addSideRail(collision, materials, -5.7, -5.5, -70, -66, 48, 3.2);
    this.addSideRail(collision, materials, 5.5, 5.7, -70, -66, 48, 3.2);

    // Rooftop 1C — Checkpoint 1 Plaza
    this.addRooftop(collision, materials, -9, 9, -84, -70, 50, {
      trimSouth: false,
      trimNorth: false,
      facade: 'ribbon',
    });
    this.addCheckpoint(
      checkpoints,
      materials,
      0,
      50,
      -76,
      0,
      0,
      'SKYLINE GAPS',
      '02 // SKYLINE GAPS',
      9,
      4
    );

    // Tutorial Hint Zones
    checkpoints.addHintZone(
      new THREE.Vector3(-8, 46, -12),
      new THREE.Vector3(8, 54, 6),
      'WASD to Move · Hold SHIFT to Sprint'
    );
    checkpoints.addHintZone(
      new THREE.Vector3(-8, 46, -21),
      new THREE.Vector3(8, 54, -12),
      'Press E near the RED BARRIER to Vault while keeping speed'
    );
    checkpoints.addHintZone(
      new THREE.Vector3(-8, 46, -34),
      new THREE.Vector3(8, 54, -22),
      'Hold SHIFT + Press SPACE to Sprint Jump across the gap'
    );
    checkpoints.addHintZone(
      new THREE.Vector3(-8, 46, -57),
      new THREE.Vector3(8, 54, -43),
      'Hold CTRL or C while Sprinting to Slide under the red duct'
    );

    // =========================================================================
    // SECTION 2 — ROOFTOP JUMPS ("SKYLINE GAPS")
    // =========================================================================
    // Narrow Skybridge 2A
    this.addBridge(collision, materials, -2.6, 2.6, -96, -84, 50);

    // Launch Deck 2A (Inspired directly by ref-2-rooftop.png: skylight + red lattice mast + red launch ramp!)
    this.addRooftop(collision, materials, -8, 8, -104, -96, 50, {
      trimNorth: false,
      trimSouth: false,
      facade: 'ribbonBlue',
    });
    this.addSkylightGrate(materials, 0, 50, -98.2, 3.2, 2.2);
    this.addRedLatticeMast(collision, materials, -4.6, 50, -101.2, 10.5);
    this.addLaunchRamp(collision, materials, -2.4, 2.4, -104, -100.4, 'z', 50.55, 50, true);

    // Gap 2.1: 7.0m (Z: -104 -> -111), drop 50 -> 49
    this.addRooftop(collision, materials, -8, 8, -133, -111, 49, {
      trimNorth: false,
      trimSouth: false,
      facade: 'ribbon',
    });
    this.addHVAC(collision, materials, -6.2, 49, -116, 2.4, 1.5, 3.2);
    this.addHVAC(collision, materials, 6.2, 49, -127, 2.4, 1.5, 3.4);
    this.addVaultBarrier(collision, materials, -4.6, 4.6, -122.4, -121.6, 49, 1.02);
    this.addRedEdgeStrip(materials, -3.5, 3.5, -133, -131.2, 49);

    // Gap 2.2: 7.5m (Z: -133 -> -140.5), drop 49 -> 47.5
    this.addRooftop(collision, materials, -8, 10, -162, -140.5, 47.5, {
      trimSouth: false,
      trimEast: false,
      facade: 'ribbonOrange',
    });
    this.addSkylightGrate(materials, -2, 47.5, -150, 3.4, 3.4);
    // Corner turn signboard at far north edge directing player RIGHT (+X)
    this.addTurnGuideWall(collision, materials, -6, 8, -162, -161.2, 47.5, 4.2);
    this.addLaunchRamp(collision, materials, 7.2, 10, -156.5, -149.5, 'x', 47.5, 48.0, true);

    // Gap 2.3: 6.8m heading +X (X: 10 -> 16.8), drop 47.5 -> 47
    this.addRooftop(collision, materials, 16.8, 36, -162, -144, 47, {
      trimWest: false,
      trimEast: false,
      facade: 'ribbon',
    });
    this.addCheckpoint(
      checkpoints,
      materials,
      28,
      47,
      -153,
      -Math.PI / 2,
      1,
      'VENT CORRIDOR',
      '03 // VENT CORRIDOR',
      4,
      9
    );

    // =========================================================================
    // SECTION 3 — SLIDING CHALLENGE ("VENT CORRIDOR") — Heading +X
    // =========================================================================
    this.addRooftop(collision, materials, 36, 72, -161, -145, 47, {
      trimWest: false,
      trimEast: false,
      facade: 'ribbonBlue',
    });
    // Low Red Vent 3.1
    this.addSlideDuctX(collision, materials, 46, 51, -161, -145, 47, 1.22, 1.8);
    // Red Vault Pipe 3.2
    this.addVaultBarrier(collision, materials, 61, 61.85, -158, -148, 47, 1.02);

    // Downhill Sloped Deck (X: 72 -> 88, dropping smoothly 47 -> 44)
    this.addRampBlock(collision, materials, 72, 88, -161, -145, 'x', 47, 44, false);
    // Stepped overhead red ducts hugging the downhill slope cleanly (generous slide clearance, blocks standing)
    this.addSlideDuctX(collision, materials, 76.5, 80, -161, -145, 46.15, 1.25, 1.5);
    this.addSlideDuctX(collision, materials, 80, 84, -161, -145, 45.55, 1.25, 1.5);

    // Slide-Jump Launch Deck 3B
    this.addRooftop(collision, materials, 88, 97, -161, -145, 44, {
      trimWest: false,
      trimEast: false,
      facade: 'ribbon',
    });
    this.addSlideDuctX(collision, materials, 91, 94.2, -161, -145, 44, 1.24, 1.5);
    this.addRedEdgeStrip(materials, 95.2, 97, -157, -149, 44);

    // Gap 3.1: 6.5m (X: 97 -> 103.5), drop 44 -> 43
    this.addRooftop(collision, materials, 103.5, 140, -163, -143, 43, {
      trimWest: false,
      trimNorth: false,
      facade: 'ribbonOrange',
    });
    // Twin slide ducts
    this.addSlideDuctX(collision, materials, 111, 115, -161, -145, 43, 1.22, 1.7);
    this.addSlideDuctX(collision, materials, 121, 125, -161, -145, 43, 1.22, 1.7);
    // East turn wall directing LEFT (-Z)
    this.addTurnGuideWall(collision, materials, 139.2, 140, -160, -146, 43, 4.2);

    this.addCheckpoint(
      checkpoints,
      materials,
      132,
      43,
      -155,
      0,
      2,
      'GLASS CANYON',
      '04 // GLASS CANYON',
      8,
      5
    );

    // =========================================================================
    // SECTION 4 — WALL RUN ("GLASS CANYON") — Heading -Z along X = 132
    // =========================================================================
    this.addRooftop(collision, materials, 124, 140, -184, -163, 43, {
      trimSouth: false,
      trimNorth: false,
      facade: 'glass',
    });
    // Red runner line hugging left wall approach
    this.addRedEdgeStrip(materials, 124.5, 126.5, -184, -172, 43);

    checkpoints.addHintZone(
      new THREE.Vector3(123, 41, -186),
      new THREE.Vector3(141, 50, -166),
      'Sprint & Jump alongside the RED-STRIPED WALL to Wall Run (SPACE to Wall-Jump)'
    );

    // Wall-Run Gap 4.1: 13.0m (Z: -184 -> -197) — Left-side runnable wall
    this.addWallRunStructure(collision, materials, 121.6, 124.2, -200, -181, 41.5, 51.5, 1, 0);

    // Landing Rooftop 4B
    this.addRooftop(collision, materials, 124, 140, -222, -197, 42.5, {
      trimSouth: false,
      trimNorth: false,
      facade: 'ribbon',
    });
    this.addSkylightGrate(materials, 132, 42.5, -208, 3.6, 4.2);
    // Red runner line shifts to right side for next wall run
    this.addRedEdgeStrip(materials, 137.5, 139.5, -222, -210, 42.5);

    // Wall-Run Gap 4.2: 13.5m (Z: -222 -> -235.5) — Right-side runnable wall
    this.addWallRunStructure(collision, materials, 139.8, 142.4, -239, -219, 41, 51, -1, 0);

    // Landing Rooftop 4C
    this.addRooftop(collision, materials, 124, 140, -257, -235.5, 42, {
      trimSouth: false,
      trimNorth: false,
      facade: 'ribbonBlue',
    });
    this.addRedEdgeStrip(materials, 124.5, 126.5, -257, -245, 42);

    // Wall-Run Gap 4.3: 12.0m (Z: -257 -> -269) — Left-side runnable wall
    this.addWallRunStructure(collision, materials, 121.6, 124.2, -272, -254, 40.5, 50.5, 1, 0);

    // Checkpoint 4 Plaza (Turn LEFT -> -X)
    this.addRooftop(collision, materials, 120, 142, -290, -269, 42, {
      trimSouth: false,
      trimWest: false,
      facade: 'ribbon',
    });
    this.addTurnGuideWall(collision, materials, 124, 139, -290, -289.2, 42, 4.2);
    this.addCheckpoint(
      checkpoints,
      materials,
      130,
      42,
      -280,
      Math.PI / 2,
      3,
      'RUNNER GAUNTLET',
      '05 // RUNNER GAUNTLET',
      5,
      9
    );

    // =========================================================================
    // SECTION 5 — PARKOUR COMBINATION ("RUNNER GAUNTLET") — Heading -X
    // =========================================================================
    // Rooftop 5A: Sprint -> Vault -> Launch Ramp Jump
    this.addRooftop(collision, materials, 101, 120, -288, -272, 42, {
      trimEast: false,
      trimWest: false,
      facade: 'ribbonOrange',
    });
    this.addVaultBarrier(collision, materials, 109.5, 110.35, -285, -275, 42, 1.02);
    this.addLaunchRamp(collision, materials, 101, 103.6, -284, -276, 'x', 42.48, 42, true);

    // Gap 5.1: 7.0m (X: 101 -> 94)
    // Rooftop 5B: Slide -> Vault -> Wall Run setup
    this.addRooftop(collision, materials, 71, 94, -288, -272, 42, {
      trimEast: false,
      trimWest: false,
      facade: 'ribbon',
    });
    this.addSlideDuctX(collision, materials, 83, 87, -288, -272, 42, 1.22, 1.75);
    this.addVaultBarrier(collision, materials, 76, 76.85, -285, -275, 42, 1.02);
    this.addRedEdgeStrip(materials, 71, 75, -287.5, -285.5, 42);

    // Wall-Run Gap 5.2: 13.0m (X: 71 -> 58) — Right-side wall (at Z = -288, normal +Z)
    this.addWallRunStructure(collision, materials, 55, 74, -290.4, -287.8, 40.5, 50.5, 0, 1);

    // Rooftop 5C: Slide -> Stepped Climbable Ledges -> Jump
    this.addRooftop(collision, materials, 34, 58, -288, -272, 42, {
      trimEast: false,
      trimWest: false,
      facade: 'ribbonBlue',
    });
    this.addSlideDuctX(collision, materials, 47, 51, -288, -272, 42, 1.22, 1.75);

    // Stepped Climbable Ledges (showcase quick jumps / ledge recovery mantling)
    this.addClimbBlock(collision, materials, 39, 42.6, -286, -274, 42, 43.3);
    this.addClimbBlock(collision, materials, 34, 39, -286, -274, 42, 44.6);
    this.addLaunchRamp(collision, materials, 34, 36.6, -283.5, -276.5, 'x', 45.05, 44.6, true);

    checkpoints.addHintZone(
      new THREE.Vector3(33, 41, -288),
      new THREE.Vector3(46, 49, -272),
      'Jump toward ledges to automatically Mantle onto higher platforms'
    );

    // Gap 5.3: 7.2m (X: 34 -> 26.8) onto elevated Skybridge 5D
    this.addBridgeX(collision, materials, 10, 26.8, -283, -277, 44.5);

    // Checkpoint 5 Plaza (Turn RIGHT -> -Z toward Apex Finish!)
    this.addRooftop(collision, materials, -10, 10, -290, -270, 44.5, {
      trimEast: false,
      trimNorth: false,
      facade: 'ribbon',
    });
    this.addTurnGuideWall(collision, materials, -10, -9.2, -286, -274, 44.5, 4.2);
    this.addCheckpoint(
      checkpoints,
      materials,
      0,
      44.5,
      -280,
      0,
      4,
      'APEX RUN',
      '06 // APEX RUN',
      9,
      5
    );

    // =========================================================================
    // SECTION 6 — FINAL SPRINT ("APEX RUN") — Heading -Z to Finish!
    // =========================================================================
    this.addRooftop(collision, materials, -8, 8, -310, -290, 44.5, {
      trimSouth: false,
      trimNorth: false,
      facade: 'ribbonOrange',
    });
    this.addVaultBarrier(collision, materials, -5, 5, -299.4, -298.55, 44.5, 1.02);
    this.addRedLatticeMast(collision, materials, -5.2, 44.5, -307.2, 11);
    this.addLaunchRamp(collision, materials, -2.8, 2.8, -310, -306.4, 'z', 45.2, 44.5, true);

    // Gap 6.1: Dramatic 9.5m downhill jump (Z: -310 -> -319.5, 44.5 -> 42.5)
    this.addRooftop(collision, materials, -8, 8, -342, -319.5, 42.5, {
      trimSouth: false,
      trimNorth: false,
      facade: 'ribbon',
    });
    this.addSlideDuct(collision, materials, -8, 8, -333, -329, 42.5, 1.22, 1.8);
    this.addRedEdgeStrip(materials, 5.5, 7.5, -342, -334, 42.5);

    // Wall-Run Gap 6.2: 13.5m (Z: -342 -> -355.5) — Right-side wall
    this.addWallRunStructure(collision, materials, 7.8, 10.4, -358.5, -339, 41, 51, -1, 0);

    // Deck 6C: Final Springboard Launch Deck
    this.addRooftop(collision, materials, -8, 8, -376, -355.5, 42.5, {
      trimSouth: false,
      trimNorth: false,
      facade: 'glass',
    });
    this.addSkylightGrate(materials, 0, 42.5, -365, 3.6, 3.6);
    this.addRedLatticeMast(collision, materials, 5.2, 42.5, -373, 12);
    this.addLaunchRamp(collision, materials, -3, 3, -376, -372, 'z', 43.35, 42.5, true);

    // Gap 6.3: Final 8.5m Hero Jump (Z: -376 -> -384.5)
    // APEX FINISH ROOFTOP
    this.addRooftop(collision, materials, -12, 12, -418, -384.5, 43, {
      trimSouth: false,
      facade: 'white',
    });
    this.addFinishMonument(collision, materials, 0, 43, -402);

    checkpoints.finishMin.set(-12, 41, -418);
    checkpoints.finishMax.set(12, 55, -400);

    return this.group;
  }

  public update(elapsedTime: number): void {
    const pulse = 0.65 + 0.35 * Math.sin(elapsedTime * 4.5);
    for (let i = 0; i < this.animatedBeacons.length; i++) {
      const m = this.animatedBeacons[i];
      const mat = m.material as THREE.MeshStandardMaterial;
      mat.emissiveIntensity = 0.55 + pulse * 0.65;
    }
  }

  public dispose(): void {
    for (const g of this.disposables) g.dispose();
    for (const m of this.extraMaterials) m.dispose();
  }

  // ===========================================================================
  // GEOMETRY & COLLIDER BUILDERS
  // ===========================================================================

  private addRooftop(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    topY: number,
    opts?: {
      trimNorth?: boolean;
      trimSouth?: boolean;
      trimEast?: boolean;
      trimWest?: boolean;
      facade?: 'ribbon' | 'ribbonOrange' | 'ribbonBlue' | 'glass' | 'white';
    }
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    // Collision volume (thick enough to guarantee zero tunneling)
    collision.addBox({
      minX,
      maxX,
      minY: topY - 4.5,
      maxY: topY,
      minZ,
      maxZ,
      isClimbable: true,
    });

    // Keep background city generator clear of playable roof
    this.keepOutZones.push({
      minX: minX - 8,
      maxX: maxX + 8,
      minZ: minZ - 8,
      maxZ: maxZ + 8,
    });

    // Clean sunlit white concrete top slab
    const slabH = 0.8;
    const slabGeo = new THREE.BoxGeometry(w, slabH, d);
    this.disposables.push(slabGeo);
    const slab = new THREE.Mesh(slabGeo, materials.rooftopDeck);
    slab.position.set(cx, topY - slabH * 0.5, cz);
    slab.receiveShadow = true;
    slab.castShadow = true;
    this.group.add(slab);

    // Deep building trunk extending down into the city canyon
    const baseY = -45;
    const bodyH = topY - slabH - baseY;
    const bodyGeo = new THREE.BoxGeometry(w - 0.3, bodyH, d - 0.3);
    this.disposables.push(bodyGeo);
    let facadeMat = materials.ribbonFacade;
    if (opts?.facade === 'ribbonOrange') facadeMat = materials.ribbonFacadeOrange;
    else if (opts?.facade === 'ribbonBlue') facadeMat = materials.ribbonFacadeBlue;
    else if (opts?.facade === 'glass') facadeMat = materials.glassTower;
    else if (opts?.facade === 'white') facadeMat = materials.whiteConcrete;

    const body = new THREE.Mesh(bodyGeo, facadeMat);
    body.position.set(cx, baseY + bodyH * 0.5, cz);
    body.receiveShadow = true;
    this.group.add(body);

    // Sleek dark metallic parapet coping trim flush around edges (matching ref-2-rooftop.png)
    const trimH = 0.16;
    const trimT = 0.28;
    const trimY = topY - 0.04;
    const addTrim = (tx: number, tz: number, tw: number, td: number): void => {
      const geo = new THREE.BoxGeometry(tw, trimH, td);
      this.disposables.push(geo);
      const mesh = new THREE.Mesh(geo, materials.darkTrim);
      mesh.position.set(tx, trimY, tz);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    if (opts?.trimNorth !== false) addTrim(cx, minZ + trimT * 0.5, w, trimT);
    if (opts?.trimSouth !== false) addTrim(cx, maxZ - trimT * 0.5, w, trimT);
    if (opts?.trimWest !== false) addTrim(minX + trimT * 0.5, cz, trimT, d);
    if (opts?.trimEast !== false) addTrim(maxX - trimT * 0.5, cz, trimT, d);
  }

  private addBridge(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    topY: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({ minX, maxX, minY: topY - 0.8, maxY: topY, minZ, maxZ, isClimbable: true });
    this.keepOutZones.push({ minX: minX - 8, maxX: maxX + 8, minZ: minZ - 4, maxZ: maxZ + 4 });

    const deckGeo = new THREE.BoxGeometry(w, 0.55, d);
    this.disposables.push(deckGeo);
    const deck = new THREE.Mesh(deckGeo, materials.steelBridge);
    deck.position.set(cx, topY - 0.275, cz);
    deck.receiveShadow = true;
    deck.castShadow = true;
    this.group.add(deck);

    // Sleek red top handrails (non-blocking visuals on outer lip)
    const railGeo = new THREE.BoxGeometry(0.1, 0.08, d);
    const postGeo = new THREE.BoxGeometry(0.1, 1.0, 0.1);
    this.disposables.push(railGeo, postGeo);

    for (const rx of [minX + 0.08, maxX - 0.08]) {
      const rail = new THREE.Mesh(railGeo, materials.runnerRed);
      rail.position.set(rx, topY + 1.0, cz);
      rail.castShadow = true;
      this.group.add(rail);

      for (let z = minZ + 0.5; z <= maxZ - 0.4; z += 3.0) {
        const post = new THREE.Mesh(postGeo, materials.darkTrim);
        post.position.set(rx, topY + 0.5, z);
        this.group.add(post);
      }
    }
  }

  private addBridgeX(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    topY: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({ minX, maxX, minY: topY - 0.8, maxY: topY, minZ, maxZ, isClimbable: true });
    this.keepOutZones.push({ minX: minX - 4, maxX: maxX + 4, minZ: minZ - 8, maxZ: maxZ + 8 });

    const deckGeo = new THREE.BoxGeometry(w, 0.55, d);
    this.disposables.push(deckGeo);
    const deck = new THREE.Mesh(deckGeo, materials.steelBridge);
    deck.position.set(cx, topY - 0.275, cz);
    deck.receiveShadow = true;
    deck.castShadow = true;
    this.group.add(deck);

    const railGeo = new THREE.BoxGeometry(w, 0.08, 0.1);
    const postGeo = new THREE.BoxGeometry(0.1, 1.0, 0.1);
    this.disposables.push(railGeo, postGeo);

    for (const rz of [minZ + 0.08, maxZ - 0.08]) {
      const rail = new THREE.Mesh(railGeo, materials.runnerRed);
      rail.position.set(cx, topY + 1.0, rz);
      rail.castShadow = true;
      this.group.add(rail);

      for (let x = minX + 0.5; x <= maxX - 0.4; x += 3.0) {
        const post = new THREE.Mesh(postGeo, materials.darkTrim);
        post.position.set(x, topY + 0.5, rz);
        this.group.add(post);
      }
    }
  }

  private addVaultBarrier(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    height: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({
      minX,
      maxX,
      minY: baseY,
      maxY: baseY + height,
      minZ,
      maxZ,
      isVaultable: true,
      isClimbable: false,
    });

    // Bright crimson Runner Vision top rail/pipe block
    const topBarH = height * 0.52;
    const topGeo = new THREE.BoxGeometry(w, topBarH, d);
    this.disposables.push(topGeo);
    const topMesh = new THREE.Mesh(topGeo, materials.runnerRed);
    topMesh.position.set(cx, baseY + height - topBarH * 0.5, cz);
    topMesh.castShadow = true;
    topMesh.receiveShadow = true;
    this.group.add(topMesh);

    // White industrial frame base
    const baseH = height - topBarH;
    const baseGeo = new THREE.BoxGeometry(w * 0.96, baseH, d * 0.85);
    this.disposables.push(baseGeo);
    const baseMesh = new THREE.Mesh(baseGeo, materials.lightGrayConcrete);
    baseMesh.position.set(cx, baseY + baseH * 0.5, cz);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    this.group.add(baseMesh);
  }

  private addSideRail(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    height: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    collision.addBox({
      minX,
      maxX,
      minY: baseY,
      maxY: baseY + height,
      minZ,
      maxZ,
      isClimbable: false,
    });
    const geo = new THREE.BoxGeometry(w, height, d);
    this.disposables.push(geo);
    const mesh = new THREE.Mesh(geo, materials.lightGrayConcrete);
    mesh.position.set((minX + maxX) * 0.5, baseY + height * 0.5, (minZ + maxZ) * 0.5);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  /**
   * Low overhead red-trimmed ventilation duct spanning across X (player runs along Z).
   */
  private addSlideDuct(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    clearance: number,
    ductH: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    // Overhead solid duct collider
    collision.addBox({
      minX,
      maxX,
      minY: baseY + clearance,
      maxY: baseY + clearance + ductH,
      minZ,
      maxZ,
      isClimbable: false,
    });

    // Outer legs blocking edge bypass
    const legW = 1.4;
    collision.addBox({
      minX,
      maxX: minX + legW,
      minY: baseY,
      maxY: baseY + clearance,
      minZ,
      maxZ,
      isClimbable: false,
    });
    collision.addBox({
      minX: maxX - legW,
      maxX,
      minY: baseY,
      maxY: baseY + clearance,
      minZ,
      maxZ,
      isClimbable: false,
    });

    // Main bright red duct body
    const ductGeo = new THREE.BoxGeometry(w, ductH * 0.65, d);
    const capGeo = new THREE.BoxGeometry(w + 0.1, ductH * 0.35, d + 0.1);
    const legGeo = new THREE.BoxGeometry(legW, clearance, d * 0.9);
    this.disposables.push(ductGeo, capGeo, legGeo);

    const duct = new THREE.Mesh(ductGeo, materials.runnerRed);
    duct.position.set(cx, baseY + clearance + ductH * 0.325, cz);
    duct.castShadow = true;
    duct.receiveShadow = true;
    this.group.add(duct);

    const cap = new THREE.Mesh(capGeo, materials.whiteConcrete);
    cap.position.set(cx, baseY + clearance + ductH * 0.825, cz);
    cap.castShadow = true;
    cap.receiveShadow = true;
    this.group.add(cap);

    const legL = new THREE.Mesh(legGeo, materials.darkTrim);
    legL.position.set(minX + legW * 0.5, baseY + clearance * 0.5, cz);
    legL.castShadow = true;
    this.group.add(legL);

    const legR = new THREE.Mesh(legGeo, materials.darkTrim);
    legR.position.set(maxX - legW * 0.5, baseY + clearance * 0.5, cz);
    legR.castShadow = true;
    this.group.add(legR);
  }

  /**
   * Low overhead red-trimmed ventilation duct spanning across Z (player runs along X).
   */
  private addSlideDuctX(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    clearance: number,
    ductH: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({
      minX,
      maxX,
      minY: baseY + clearance,
      maxY: baseY + clearance + ductH,
      minZ,
      maxZ,
      isClimbable: false,
    });

    const legD = 1.4;
    collision.addBox({
      minX,
      maxX,
      minY: baseY,
      maxY: baseY + clearance,
      minZ,
      maxZ: minZ + legD,
      isClimbable: false,
    });
    collision.addBox({
      minX,
      maxX,
      minY: baseY,
      maxY: baseY + clearance,
      minZ: maxZ - legD,
      maxZ,
      isClimbable: false,
    });

    const ductGeo = new THREE.BoxGeometry(w, ductH * 0.65, d);
    const capGeo = new THREE.BoxGeometry(w + 0.1, ductH * 0.35, d + 0.1);
    const legGeo = new THREE.BoxGeometry(w * 0.9, clearance, legD);
    this.disposables.push(ductGeo, capGeo, legGeo);

    const duct = new THREE.Mesh(ductGeo, materials.runnerRed);
    duct.position.set(cx, baseY + clearance + ductH * 0.325, cz);
    duct.castShadow = true;
    duct.receiveShadow = true;
    this.group.add(duct);

    const cap = new THREE.Mesh(capGeo, materials.whiteConcrete);
    cap.position.set(cx, baseY + clearance + ductH * 0.825, cz);
    cap.castShadow = true;
    cap.receiveShadow = true;
    this.group.add(cap);

    const legN = new THREE.Mesh(legGeo, materials.darkTrim);
    legN.position.set(cx, baseY + clearance * 0.5, minZ + legD * 0.5);
    legN.castShadow = true;
    this.group.add(legN);

    const legS = new THREE.Mesh(legGeo, materials.darkTrim);
    legS.position.set(cx, baseY + clearance * 0.5, maxZ - legD * 0.5);
    legS.castShadow = true;
    this.group.add(legS);
  }

  /**
   * Builds a solid visual wedge matching a RampCollider mathematically.
   */
  private createRampMesh(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    axis: 'x' | 'z',
    yAtMin: number,
    yAtMax: number,
    bottomY: number,
    material: THREE.Material
  ): THREE.Mesh {
    const x0 = minX;
    const x1 = maxX;
    const z0 = minZ;
    const z1 = maxZ;

    const y00 = axis === 'x' ? yAtMin : yAtMin;
    const y10 = axis === 'x' ? yAtMax : yAtMin;
    const y01 = axis === 'x' ? yAtMin : yAtMax;
    const y11 = axis === 'x' ? yAtMax : yAtMax;

    // 8 corners: 4 top, 4 bottom
    const positions = new Float32Array([
      // Top quad (CCW looking down +Y)
      x0, y00, z0,
      x0, y01, z1,
      x1, y11, z1,
      x0, y00, z0,
      x1, y11, z1,
      x1, y10, z0,

      // North face (z0)
      x0, bottomY, z0,
      x0, y00, z0,
      x1, y10, z0,
      x0, bottomY, z0,
      x1, y10, z0,
      x1, bottomY, z0,

      // South face (z1)
      x1, bottomY, z1,
      x1, y11, z1,
      x0, y01, z1,
      x1, bottomY, z1,
      x0, y01, z1,
      x0, bottomY, z1,

      // West face (x0)
      x0, bottomY, z1,
      x0, y01, z1,
      x0, y00, z0,
      x0, bottomY, z1,
      x0, y00, z0,
      x0, bottomY, z0,

      // East face (x1)
      x1, bottomY, z0,
      x1, y10, z0,
      x1, y11, z1,
      x1, bottomY, z0,
      x1, y11, z1,
      x1, bottomY, z1,
    ]);

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.computeVertexNormals();
    this.disposables.push(geo);

    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private addLaunchRamp(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    axis: 'x' | 'z',
    yAtMin: number,
    yAtMax: number,
    isLaunchPad: boolean
  ): void {
    const lowY = Math.min(yAtMin, yAtMax);
    collision.addRamp({
      minX,
      maxX,
      minZ,
      maxZ,
      axis,
      yAtMin,
      yAtMax,
      thickness: 1.0,
      isLaunchPad,
    });
    const mesh = this.createRampMesh(minX, maxX, minZ, maxZ, axis, yAtMin, yAtMax, lowY - 0.08, materials.runnerRed);
    this.group.add(mesh);
  }

  private addRampBlock(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    axis: 'x' | 'z',
    yAtMin: number,
    yAtMax: number,
    isLaunchPad: boolean
  ): void {
    const lowY = Math.min(yAtMin, yAtMax);
    collision.addRamp({
      minX,
      maxX,
      minZ,
      maxZ,
      axis,
      yAtMin,
      yAtMax,
      thickness: 2.5,
      isLaunchPad,
    });
    this.keepOutZones.push({ minX: minX - 6, maxX: maxX + 6, minZ: minZ - 6, maxZ: maxZ + 6 });
    const mesh = this.createRampMesh(minX, maxX, minZ, maxZ, axis, yAtMin, yAtMax, lowY - 2.2, materials.whiteConcrete);
    this.group.add(mesh);
  }

  private addWallRunStructure(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    bottomY: number,
    topY: number,
    normalX: number,
    normalZ: number
  ): void {
    const w = maxX - minX;
    const h = topY - bottomY;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cy = (bottomY + topY) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({
      minX,
      maxX,
      minY: bottomY,
      maxY: topY,
      minZ,
      maxZ,
      isWallRun: true,
      wallNormalX: normalX,
      wallNormalZ: normalZ,
      isClimbable: false,
    });

    this.keepOutZones.push({ minX: minX - 6, maxX: maxX + 6, minZ: minZ - 6, maxZ: maxZ + 6 });

    // Runnable red-striped concrete wall panel
    const wallGeo = new THREE.BoxGeometry(w, h, d);
    this.disposables.push(wallGeo);
    const wallMesh = new THREE.Mesh(wallGeo, materials.wallRunSurface);
    wallMesh.position.set(cx, cy, cz);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    this.group.add(wallMesh);

    // Tall backing glass skyscraper so the wall-run panel feels anchored to city architecture
    const towerDepth = 10;
    const towerMinX = normalX > 0 ? minX - towerDepth : normalX < 0 ? maxX : minX;
    const towerMaxX = normalX > 0 ? minX : normalX < 0 ? maxX + towerDepth : maxX;
    const towerMinZ = normalZ > 0 ? minZ - towerDepth : normalZ < 0 ? maxZ : minZ;
    const towerMaxZ = normalZ > 0 ? minZ : normalZ < 0 ? maxZ + towerDepth : maxZ;

    const tw = Math.max(2, towerMaxX - towerMinX);
    const td = Math.max(2, towerMaxZ - towerMinZ);
    const baseY = -45;
    const towerTopY = topY + 24;
    const th = towerTopY - baseY;

    const towerGeo = new THREE.BoxGeometry(tw, th, td);
    this.disposables.push(towerGeo);
    const tower = new THREE.Mesh(towerGeo, materials.glassTower);
    tower.position.set((towerMinX + towerMaxX) * 0.5, baseY + th * 0.5, (towerMinZ + towerMaxZ) * 0.5);
    tower.receiveShadow = true;
    this.group.add(tower);
  }

  private addClimbBlock(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    topY: number
  ): void {
    const w = maxX - minX;
    const h = topY - baseY;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({ minX, maxX, minY: baseY, maxY: topY, minZ, maxZ, isClimbable: true });

    const bodyGeo = new THREE.BoxGeometry(w, h, d);
    const lipGeo = new THREE.BoxGeometry(w + 0.08, 0.16, d + 0.08);
    this.disposables.push(bodyGeo, lipGeo);

    const body = new THREE.Mesh(bodyGeo, materials.whiteConcrete);
    body.position.set(cx, baseY + h * 0.5, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const lip = new THREE.Mesh(lipGeo, materials.runnerRed);
    lip.position.set(cx, topY - 0.08, cz);
    lip.castShadow = true;
    this.group.add(lip);
  }

  private addRedEdgeStrip(
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    topY: number
  ): void {
    const geo = new THREE.BoxGeometry(maxX - minX, 0.04, maxZ - minZ);
    this.disposables.push(geo);
    const mesh = new THREE.Mesh(geo, materials.runnerRed);
    mesh.position.set((minX + maxX) * 0.5, topY + 0.02, (minZ + maxZ) * 0.5);
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  private addSkylightGrate(
    materials: WorldMaterials,
    x: number,
    topY: number,
    z: number,
    w: number,
    d: number
  ): void {
    const frameGeo = new THREE.BoxGeometry(w + 0.24, 0.07, d + 0.24);
    const grateGeo = new THREE.BoxGeometry(w, 0.09, d);
    this.disposables.push(frameGeo, grateGeo);

    const frame = new THREE.Mesh(frameGeo, materials.darkTrim);
    frame.position.set(x, topY + 0.035, z);
    frame.receiveShadow = true;
    this.group.add(frame);

    const grate = new THREE.Mesh(grateGeo, materials.skylightGrate);
    grate.position.set(x, topY + 0.045, z);
    grate.receiveShadow = true;
    this.group.add(grate);
  }

  private addHVAC(
    collision: CollisionWorld,
    materials: WorldMaterials,
    x: number,
    baseY: number,
    z: number,
    w: number,
    h: number,
    d: number
  ): void {
    collision.addBox({
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minY: baseY,
      maxY: baseY + h,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      isClimbable: true,
    });

    const bodyGeo = new THREE.BoxGeometry(w, h, d);
    const ventGeo = new THREE.BoxGeometry(w * 0.72, 0.14, d * 0.72);
    this.disposables.push(bodyGeo, ventGeo);

    const body = new THREE.Mesh(bodyGeo, materials.lightGrayConcrete);
    body.position.set(x, baseY + h * 0.5, z);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const vent = new THREE.Mesh(ventGeo, materials.darkTrim);
    vent.position.set(x, baseY + h + 0.07, z);
    this.group.add(vent);
  }

  private addPenthouse(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    height: number,
    doorFace: 'north' | 'south'
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({ minX, maxX, minY: baseY, maxY: baseY + height, minZ, maxZ, isClimbable: false });

    const geo = new THREE.BoxGeometry(w, height, d);
    const doorGeo = new THREE.BoxGeometry(1.35, 2.35, 0.12);
    this.disposables.push(geo, doorGeo);

    const box = new THREE.Mesh(geo, materials.whiteConcrete);
    box.position.set(cx, baseY + height * 0.5, cz);
    box.castShadow = true;
    box.receiveShadow = true;
    this.group.add(box);

    // Signature Mirror's Edge red rooftop access door
    const door = new THREE.Mesh(doorGeo, materials.runnerRed);
    const doorZ = doorFace === 'south' ? minZ - 0.04 : maxZ + 0.04;
    door.position.set(cx, baseY + 1.18, doorZ);
    this.group.add(door);
  }

  private addTurnGuideWall(
    collision: CollisionWorld,
    materials: WorldMaterials,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    baseY: number,
    height: number
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    collision.addBox({ minX, maxX, minY: baseY, maxY: baseY + height, minZ, maxZ, isClimbable: false });

    const wallGeo = new THREE.BoxGeometry(w, height, d);
    const stripeGeo = new THREE.BoxGeometry(w + 0.06, 0.75, d + 0.06);
    this.disposables.push(wallGeo, stripeGeo);

    const wall = new THREE.Mesh(wallGeo, materials.whiteConcrete);
    wall.position.set(cx, baseY + height * 0.5, cz);
    wall.castShadow = true;
    wall.receiveShadow = true;
    this.group.add(wall);

    const stripe = new THREE.Mesh(stripeGeo, materials.runnerRed);
    stripe.position.set(cx, baseY + height * 0.52, cz);
    this.group.add(stripe);
  }

  /**
   * Iconic red lattice antenna mast with control cabinet (inspired by ref-2-rooftop.png).
   */
  private addRedLatticeMast(
    collision: CollisionWorld,
    materials: WorldMaterials,
    x: number,
    baseY: number,
    z: number,
    height: number
  ): void {
    collision.addBox({
      minX: x - 0.85,
      maxX: x + 0.85,
      minY: baseY,
      maxY: baseY + height,
      minZ: z - 0.85,
      maxZ: z + 0.85,
      isClimbable: false,
    });

    const baseGeo = new THREE.BoxGeometry(1.9, 0.14, 1.9);
    const legGeo = new THREE.BoxGeometry(0.14, height, 0.14);
    const braceGeo = new THREE.BoxGeometry(1.3, 0.12, 1.3);
    const cabinetGeo = new THREE.BoxGeometry(0.95, 1.25, 0.55);
    this.disposables.push(baseGeo, legGeo, braceGeo, cabinetGeo);

    const plate = new THREE.Mesh(baseGeo, materials.runnerRed);
    plate.position.set(x, baseY + 0.07, z);
    plate.castShadow = true;
    plate.receiveShadow = true;
    this.group.add(plate);

    const off = 0.58;
    for (const dx of [-off, off]) {
      for (const dz of [-off, off]) {
        const leg = new THREE.Mesh(legGeo, materials.runnerRed);
        leg.position.set(x + dx, baseY + height * 0.5, z + dz);
        leg.castShadow = true;
        this.group.add(leg);
      }
    }

    for (let y = 2.0; y < height; y += 2.2) {
      const brace = new THREE.Mesh(braceGeo, materials.runnerRed);
      brace.position.set(x, baseY + y, z);
      this.group.add(brace);
    }

    const cab = new THREE.Mesh(cabinetGeo, materials.runnerRed);
    cab.position.set(x, baseY + 1.45, z + 0.45);
    cab.castShadow = true;
    this.group.add(cab);
  }

  private addCheckpoint(
    checkpoints: CheckpointSystem,
    materials: WorldMaterials,
    x: number,
    y: number,
    z: number,
    spawnYaw: number,
    index: number,
    name: string,
    sectionLabel: string,
    halfW: number,
    halfD: number
  ): void {
    const cpGroup = new THREE.Group();
    cpGroup.position.set(x, y, z);
    cpGroup.rotation.y = spawnYaw;

    const pillarGeo = new THREE.BoxGeometry(0.28, 3.8, 0.28);
    const beamGeo = new THREE.BoxGeometry(5.8, 0.22, 0.34);
    const padGeo = new THREE.BoxGeometry(5.6, 0.04, 1.4);
    this.disposables.push(pillarGeo, beamGeo, padGeo);

    const pL = new THREE.Mesh(pillarGeo, materials.darkTrim);
    pL.position.set(-2.8, 1.9, 0);
    pL.castShadow = true;
    cpGroup.add(pL);

    const pR = new THREE.Mesh(pillarGeo, materials.darkTrim);
    pR.position.set(2.8, 1.9, 0);
    pR.castShadow = true;
    cpGroup.add(pR);

    const beaconMat = materials.checkpointBeacon.clone();
    this.extraMaterials.push(beaconMat);
    const beam = new THREE.Mesh(beamGeo, beaconMat);
    beam.position.set(0, 3.85, 0);
    cpGroup.add(beam);
    this.animatedBeacons.push(beam);

    const pad = new THREE.Mesh(padGeo, materials.lightGrayConcrete);
    pad.position.set(0, 0.02, 0);
    pad.receiveShadow = true;
    cpGroup.add(pad);

    this.group.add(cpGroup);

    checkpoints.addCheckpoint({
      index,
      name,
      sectionLabel,
      spawnPos: new THREE.Vector3(x, y + 0.05, z),
      spawnYaw,
      triggerMin: new THREE.Vector3(x - halfW, y - 1, z - halfD),
      triggerMax: new THREE.Vector3(x + halfW, y + 6, z + halfD),
      beaconMesh: beam,
    });
  }

  private addFinishMonument(
    collision: CollisionWorld,
    materials: WorldMaterials,
    x: number,
    y: number,
    z: number
  ): void {
    // Striped finish line strip on floor
    const stripGeo = new THREE.BoxGeometry(14, 0.05, 3.2);
    this.disposables.push(stripGeo);
    const strip = new THREE.Mesh(stripGeo, materials.finishStripe);
    strip.position.set(x, y + 0.025, z);
    strip.receiveShadow = true;
    this.group.add(strip);

    // Towering Crimson Finish Archway (visible from Sections 5 & 6!)
    const pillarGeo = new THREE.BoxGeometry(1.1, 11.5, 1.4);
    const headerGeo = new THREE.BoxGeometry(15.2, 1.8, 1.6);
    const glowBarGeo = new THREE.BoxGeometry(13.0, 0.45, 1.75);
    this.disposables.push(pillarGeo, headerGeo, glowBarGeo);

    for (const dx of [-6.8, 6.8]) {
      const p = new THREE.Mesh(pillarGeo, materials.runnerRed);
      p.position.set(x + dx, y + 5.75, z);
      p.castShadow = true;
      this.group.add(p);

      collision.addBox({
        minX: x + dx - 0.55,
        maxX: x + dx + 0.55,
        minY: y,
        maxY: y + 11.5,
        minZ: z - 0.7,
        maxZ: z + 0.7,
        isClimbable: false,
      });
    }

    const header = new THREE.Mesh(headerGeo, materials.runnerRed);
    header.position.set(x, y + 11.2, z);
    header.castShadow = true;
    this.group.add(header);

    const glowMat = materials.runnerRedEmissive.clone();
    this.extraMaterials.push(glowMat);
    const glow = new THREE.Mesh(glowBarGeo, glowMat);
    glow.position.set(x, y + 10.1, z);
    this.group.add(glow);
    this.animatedBeacons.push(glow);

    // Helipad ring landmark behind finish line
    const ringGeo = new THREE.RingGeometry(4.2, 5.2, 36);
    this.disposables.push(ringGeo);
    const ring = new THREE.Mesh(ringGeo, materials.runnerRed);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, y + 0.04, z - 8.5);
    this.group.add(ring);
  }
}
