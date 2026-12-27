import * as THREE from 'three';
import { CheckpointManager } from './Checkpoints';
import { AddBoxOptions, CollisionWorld } from './CollisionWorld';
import { WorldMaterials } from './Materials';

export interface ContextualHintZone {
  min: THREE.Vector3;
  max: THREE.Vector3;
  text: string;
}

export interface FinishZone {
  min: THREE.Vector3;
  max: THREE.Vector3;
  beaconPos: THREE.Vector3;
}

export class Level {
  public readonly group = new THREE.Group();
  public readonly world = new CollisionWorld();
  public readonly checkpoints: CheckpointManager;
  public readonly hintZones: ContextualHintZone[] = [];
  public readonly finishZone: FinishZone;

  private materials: WorldMaterials;
  private geometries: THREE.BufferGeometry[] = [];
  private animatedFans: THREE.Object3D[] = [];
  private finishBeaconRing: THREE.Mesh | null = null;
  private levelFlags: Array<{ mesh: THREE.Mesh; baseRotY: number; phase: number }> = [];

  constructor(materials: WorldMaterials) {
    this.materials = materials;
    this.checkpoints = new CheckpointManager(materials);
    this.finishZone = {
      min: new THREE.Vector3(4.5, 18.0, -634.0),
      max: new THREE.Vector3(23.5, 26.5, -616.5),
      beaconPos: new THREE.Vector3(14.0, 22.0, -618.0),
    };
    this.buildCourse();
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.geometries.push(g);
    return g;
  }

  private addMeshBox(
    cx: number,
    cy: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true,
  ): THREE.Mesh {
    const geo = this.trackGeo(new THREE.BoxGeometry(w, h, d));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(cx, cy, cz);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    this.group.add(mesh);
    return mesh;
  }

  /**
   * Creates a playable building rooftop deck with architectural building shaft underneath,
   * subtle perimeter parapet curbs (omitting jump edges where specified), and collision.
   */
  private addRooftop(
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    topY: number,
    options: {
      leftCurb?: boolean;
      rightCurb?: boolean;
      backCurb?: boolean;
      frontCurb?: boolean;
      shaftStyle?: 'office' | 'glass' | 'white';
      deckSurface?: 'concrete' | 'metal';
    } = {},
  ): void {
    const w = maxX - minX;
    const d = maxZ - minZ;
    const cx = (minX + maxX) * 0.5;
    const cz = (minZ + maxZ) * 0.5;

    // Top concrete slab (1.2m thick)
    const slabH = 1.2;
    this.addMeshBox(
      cx,
      topY - slabH * 0.5,
      cz,
      w,
      slabH,
      d,
      options.deckSurface === 'metal' ? this.materials.hvacMetal : this.materials.whiteConcrete,
      true,
      true,
    );

    // Building facade descending deep into the city canyon
    const shaftBottom = -40;
    const shaftH = Math.max(10, topY - slabH - shaftBottom);
    const shaftMat =
      options.shaftStyle === 'glass'
        ? this.materials.blueGlass
        : options.shaftStyle === 'white'
          ? this.materials.whiteWall
          : this.materials.skylineOffice;

    this.addMeshBox(
      cx,
      shaftBottom + shaftH * 0.5,
      cz,
      w - 0.3,
      shaftH,
      d - 0.3,
      shaftMat,
      false,
      true,
    );

    // Solid collider for the building & rooftop top
    this.world.addBox(minX, shaftBottom, minZ, maxX, topY, maxZ, {
      surface: options.deckSurface ?? 'concrete',
      mantleable: true,
    });

    // Subtle crisp low parapet curbs (0.24m tall so they frame the deck cleanly without snagging)
    const curbH = 0.24;
    const curbW = 0.32;
    if (options.leftCurb) {
      this.addMeshBox(minX + curbW * 0.5, topY + curbH * 0.5, cz, curbW, curbH, d, this.materials.grayConcrete);
    }
    if (options.rightCurb) {
      this.addMeshBox(maxX - curbW * 0.5, topY + curbH * 0.5, cz, curbW, curbH, d, this.materials.grayConcrete);
    }
    if (options.backCurb) {
      this.addMeshBox(cx, topY + curbH * 0.5, maxZ - curbW * 0.5, w, curbH, curbW, this.materials.grayConcrete);
    }
    if (options.frontCurb) {
      this.addMeshBox(cx, topY + curbH * 0.5, minZ + curbW * 0.5, w, curbH, curbW, this.materials.grayConcrete);
    }
  }

  /**
   * Solid box with both visual mesh and collider.
   */
  private addSolidBlock(
    minX: number,
    minY: number,
    minZ: number,
    maxX: number,
    maxY: number,
    maxZ: number,
    mat: THREE.Material,
    colliderOpts: AddBoxOptions = {},
  ): THREE.Mesh {
    const w = maxX - minX;
    const h = maxY - minY;
    const d = maxZ - minZ;
    const mesh = this.addMeshBox(
      (minX + maxX) * 0.5,
      (minY + maxY) * 0.5,
      (minZ + maxZ) * 0.5,
      w,
      h,
      d,
      mat,
      true,
      true,
    );
    this.world.addBox(minX, minY, minZ, maxX, maxY, maxZ, colliderOpts);
    return mesh;
  }

  /**
   * Signal-red vaultable obstacle with crisp top accent trim.
   */
  private addVaultObstacle(
    cx: number,
    floorY: number,
    cz: number,
    width: number,
    height = 1.04,
    depth = 1.05,
  ): void {
    this.addSolidBlock(
      cx - width * 0.5,
      floorY,
      cz - depth * 0.5,
      cx + width * 0.5,
      floorY + height,
      cz + depth * 0.5,
      this.materials.signalRed,
      { surface: 'metal', vaultable: true, mantleable: false },
    );
    // Crisp dark base plinth & subtle metallic top cap stripe
    this.addMeshBox(cx, floorY + 0.08, cz, width + 0.08, 0.16, depth + 0.08, this.materials.darkTrim, false, true);
    this.addMeshBox(cx, floorY + height + 0.015, cz, width - 0.12, 0.03, depth - 0.12, this.materials.signalRedEmissive, false, false);
  }

  /**
   * Low overhead red ventilation duct with solid flanking support walls so the slide lane is clear.
   */
  private addSlideDuct(
    centerX: number,
    floorY: number,
    centerZ: number,
    laneWidth: number,
    depth: number,
    clearance = 1.25,
    flankOuterMinX?: number,
    flankOuterMaxX?: number,
  ): void {
    const halfLane = laneWidth * 0.5;
    const ductH = 1.65;
    const ductMinY = floorY + clearance;
    const ductMaxY = ductMinY + ductH;

    // Main overhead red duct beam
    this.addSolidBlock(
      centerX - halfLane - 0.6,
      ductMinY,
      centerZ - depth * 0.5,
      centerX + halfLane + 0.6,
      ductMaxY,
      centerZ + depth * 0.5,
      this.materials.signalRed,
      { surface: 'metal', vaultable: false, mantleable: false },
    );

    // Metallic vent ribbing on top of duct
    this.addMeshBox(
      centerX,
      ductMaxY + 0.15,
      centerZ,
      laneWidth + 0.8,
      0.3,
      depth - 0.3,
      this.materials.hvacMetal,
    );

    // Support pillars / flanking mechanical walls so players route underneath
    const leftMinX = flankOuterMinX ?? centerX - halfLane - 1.4;
    const rightMaxX = flankOuterMaxX ?? centerX + halfLane + 1.4;
    const wallTop = ductMaxY + 0.6;

    this.addSolidBlock(
      leftMinX,
      floorY,
      centerZ - depth * 0.5,
      centerX - halfLane,
      wallTop,
      centerZ + depth * 0.5,
      this.materials.whiteWall,
      { surface: 'concrete', vaultable: false, mantleable: false },
    );
    this.addSolidBlock(
      centerX + halfLane,
      floorY,
      centerZ - depth * 0.5,
      rightMaxX,
      wallTop,
      centerZ + depth * 0.5,
      this.materials.whiteWall,
      { surface: 'concrete', vaultable: false, mantleable: false },
    );

    // Red floor guide strip leading straight through the slide tunnel
    this.addMeshBox(
      centerX,
      floorY + 0.015,
      centerZ,
      1.6,
      0.03,
      depth + 5.0,
      this.materials.signalRed,
      false,
      true,
    );
  }

  /**
   * Sloped signal-red launch ramp (directly inspired by ref-2-rooftop.png).
   */
  private addLaunchRamp(
    cx: number,
    floorY: number,
    frontZ: number, // high edge (toward -Z)
    width: number,
    length: number,
    riseHeight: number,
    launchBoost = 1.4,
  ): void {
    const minX = cx - width * 0.5;
    const maxX = cx + width * 0.5;
    const minZ = frontZ;
    const maxZ = frontZ + length;

    this.world.addRamp(minX, maxX, minZ, maxZ, floorY, floorY + riseHeight, '-z', launchBoost, 'metal');

    // Wedge geometry matching exact ramp slope
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(length, 0);
    shape.lineTo(length, riseHeight);
    shape.closePath();

    const extrude = this.trackGeo(
      new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false }),
    );
    // Align: shape +x -> world -z, shape +y -> world +y, extrude +z -> world +x
    extrude.rotateY(Math.PI * 0.5);
    const mesh = new THREE.Mesh(extrude, this.materials.signalRed);
    mesh.position.set(minX, floorY, maxZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  /**
   * Wall-run architectural panel with crisp white/red motion stripes.
   */
  private addWallRunPanel(
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    normalX: number,
    normalZ: number,
  ): void {
    this.addSolidBlock(minX, minY, minZ, maxX, maxY, maxZ, this.materials.wallRunPanel, {
      surface: 'concrete',
      wallRun: true,
      wallRunNormal: { x: normalX, z: normalZ },
      mantleable: false,
    });

    // Architectural glass tower frame behind the wall-run panel
    const backOffsetX = -normalX * 3.8;
    const cx = (minX + maxX) * 0.5 + backOffsetX;
    const cz = (minZ + maxZ) * 0.5;
    const w = Math.abs(normalX) > 0.5 ? 6.8 : maxX - minX;
    const d = Math.abs(normalX) > 0.5 ? maxZ - minZ + 2.0 : 6.8;
    const h = maxY + 46;
    this.addMeshBox(cx, maxY - h * 0.5 + 8, cz, w, h, d, this.materials.blueGlass, false, true);
  }

  /**
   * Dark metallic roof grate / skylight flush on rooftop deck (inspired by ref-2-rooftop.png).
   */
  private addRoofGrate(cx: number, floorY: number, cz: number, w: number, d: number): void {
    this.addMeshBox(cx, floorY + 0.03, cz, w + 0.24, 0.06, d + 0.24, this.materials.darkTrim, false, true);
    this.addMeshBox(cx, floorY + 0.05, cz, w, 0.04, d, this.materials.roofGrate, false, true);
  }

  /**
   * Red visual edge strip near rooftop jump lips.
   */
  private addEdgeMarker(cx: number, floorY: number, cz: number, width: number, depth = 1.1): void {
    this.addMeshBox(cx, floorY + 0.018, cz, width, 0.036, depth, this.materials.signalRed, false, true);
  }

  /**
   * Decorative HVAC unit with spinning fan rotor (non-blocking if placed on deck edges).
   */
  private addHVACProp(cx: number, floorY: number, cz: number, w = 2.0, h = 1.35, d = 2.0, collide = true): void {
    if (collide) {
      this.addSolidBlock(
        cx - w * 0.5,
        floorY,
        cz - d * 0.5,
        cx + w * 0.5,
        floorY + h,
        cz + d * 0.5,
        this.materials.hvacMetal,
        { surface: 'metal', vaultable: false, mantleable: false },
      );
    } else {
      this.addMeshBox(cx, floorY + h * 0.5, cz, w, h, d, this.materials.hvacMetal);
    }

    // Fan grille housing on top
    const ringGeo = this.trackGeo(new THREE.CylinderGeometry(w * 0.34, w * 0.36, 0.14, 16));
    const ring = new THREE.Mesh(ringGeo, this.materials.darkTrim);
    ring.position.set(cx, floorY + h + 0.07, cz);
    this.group.add(ring);

    const rotor = new THREE.Group();
    rotor.position.set(cx, floorY + h + 0.12, cz);
    const bladeGeo = this.trackGeo(new THREE.BoxGeometry(w * 0.58, 0.04, 0.14));
    const b1 = new THREE.Mesh(bladeGeo, this.materials.grayConcrete);
    const b2 = new THREE.Mesh(bladeGeo, this.materials.grayConcrete);
    b2.rotation.y = Math.PI * 0.5;
    rotor.add(b1, b2);
    this.group.add(rotor);
    this.animatedFans.push(rotor);
  }

  /**
   * Architectural steel safety railing along rooftop sides.
   */
  private addRailing(x1: number, z1: number, x2: number, z2: number, floorY: number): void {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;

    const railGroup = new THREE.Group();
    railGroup.position.set(midX, floorY, midZ);
    railGroup.rotation.y = angle;

    const topGeo = this.trackGeo(new THREE.BoxGeometry(0.07, 0.07, len));
    const topRail = new THREE.Mesh(topGeo, this.materials.darkTrim);
    topRail.position.y = 1.05;
    railGroup.add(topRail);

    const midRail = new THREE.Mesh(topGeo, this.materials.darkTrim);
    midRail.position.y = 0.55;
    railGroup.add(midRail);

    const postCount = Math.max(2, Math.floor(len / 3.2) + 1);
    const postGeo = this.trackGeo(new THREE.BoxGeometry(0.07, 1.05, 0.07));
    for (let i = 0; i < postCount; i++) {
      const t = i / (postCount - 1) - 0.5;
      const p = new THREE.Mesh(postGeo, this.materials.darkTrim);
      p.position.set(0, 0.525, t * len);
      railGroup.add(p);
    }

    this.group.add(railGroup);
  }

  /**
   * Waving rooftop pennant flag.
   */
  private addFlag(x: number, floorY: number, z: number, red = false): void {
    const poleGeo = this.trackGeo(new THREE.CylinderGeometry(0.045, 0.055, 3.6, 8));
    const pole = new THREE.Mesh(poleGeo, this.materials.darkTrim);
    pole.position.set(x, floorY + 1.8, z);
    pole.castShadow = true;
    this.group.add(pole);

    const flagGeo = this.trackGeo(new THREE.PlaneGeometry(1.7, 0.95, 4, 1));
    flagGeo.translate(0.85, 0, 0);
    const mesh = new THREE.Mesh(flagGeo, red ? this.materials.flagRed : this.materials.flagOrange);
    mesh.position.set(x, floorY + 3.1, z);
    mesh.rotation.y = 0.35;
    this.group.add(mesh);
    this.levelFlags.push({ mesh, baseRotY: 0.35, phase: x * 0.7 + z * 0.2 });
  }

  /**
   * Builds the iconic red steel lattice zipline tower, junction box, and descending cable
   * directly inspired by ref-1-zipline.png & ref-2-rooftop.png.
   */
  private addZiplineAssembly(start: THREE.Vector3, end: THREE.Vector3, launchFloorY: number, landFloorY: number): void {
    this.world.addZipline(start, end, 2.25);

    // Red steel lattice tower beside start anchor (left side of launch ramp)
    const tx = start.x - 2.35;
    const tz = start.z + 1.2;
    const towerH = 5.8;
    const postGeo = this.trackGeo(new THREE.CylinderGeometry(0.08, 0.08, towerH, 8));
    const offsets = [
      [-0.48, -0.48],
      [0.48, -0.48],
      [-0.48, 0.48],
      [0.48, 0.48],
    ];
    for (const [ox, oz] of offsets) {
      const p = new THREE.Mesh(postGeo, this.materials.signalRed);
      p.position.set(tx + ox, launchFloorY + towerH * 0.5, tz + oz);
      p.castShadow = true;
      this.group.add(p);
    }
    // Baseplate & cross-braces
    this.addMeshBox(tx, launchFloorY + 0.06, tz, 1.5, 0.12, 1.5, this.materials.signalRed);
    for (let y = 1.4; y <= 4.8; y += 1.6) {
      this.addMeshBox(tx, launchFloorY + y, tz, 1.08, 0.1, 1.08, this.materials.signalRed);
    }
    // Electrical junction box mounted on tower leg (signature detail from ref-2-rooftop.png!)
    this.addMeshBox(tx + 0.56, launchFloorY + 1.45, tz + 0.18, 0.36, 0.92, 0.68, this.materials.signalRed);
    // Cantilever arm holding the cable anchor above the ramp center
    this.addMeshBox(tx + 1.2, start.y + 0.15, start.z, 2.5, 0.18, 0.22, this.materials.signalRed);
    this.addMeshBox(start.x, start.y, start.z, 0.28, 0.28, 0.45, this.materials.darkTrim);

    // Destination anchor pylon on landing rooftop
    const endPylonH = end.y - landFloorY + 1.2;
    this.addMeshBox(end.x + 2.2, landFloorY + endPylonH * 0.5, end.z, 0.45, endPylonH, 0.45, this.materials.signalRed);
    this.addMeshBox(end.x + 1.1, end.y + 0.1, end.z, 2.4, 0.18, 0.22, this.materials.signalRed);

    // Taut cable cylinder from start to end
    const cableVec = new THREE.Vector3().subVectors(end, start);
    const cableLen = cableVec.length();
    const cableGeo = this.trackGeo(new THREE.CylinderGeometry(0.045, 0.045, cableLen, 8));
    const cable = new THREE.Mesh(cableGeo, this.materials.cableDark);
    cable.position.copy(start).addScaledVector(cableVec, 0.5);
    cable.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cableVec.clone().normalize());
    this.group.add(cable);

    // Red guide pylon top line parallel near start so player spots the cable instantly
    const guideStart = start.clone().add(new THREE.Vector3(0, 0.18, 0));
    const guideEnd = start.clone().lerp(end, 0.28).add(new THREE.Vector3(0, 0.18, 0));
    const gVec = new THREE.Vector3().subVectors(guideEnd, guideStart);
    const gGeo = this.trackGeo(new THREE.CylinderGeometry(0.032, 0.032, gVec.length(), 6));
    const gMesh = new THREE.Mesh(gGeo, this.materials.signalRedEmissive);
    gMesh.position.copy(guideStart).addScaledVector(gVec, 0.5);
    gMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), gVec.clone().normalize());
    this.group.add(gMesh);
  }

  private buildCourse(): void {
    // =========================================================================
    // SECTION 1: ROOFTOP WARMUP (Movement Tutorial)  z: +14 -> -74
    // =========================================================================
    this.addRooftop(-10, 10, -26, 14, 40.0, {
      leftCurb: true,
      rightCurb: true,
      backCurb: true,
      shaftStyle: 'office',
    });

    // Architectural stairwell penthouse behind start spawn with signature red door
    this.addSolidBlock(-4.8, 40.0, 11.4, 4.8, 44.2, 14.0, this.materials.whiteWall, { mantleable: false });
    this.addMeshBox(0, 41.35, 11.34, 1.8, 2.7, 0.14, this.materials.signalRed);
    this.addMeshBox(0, 42.9, 11.3, 4.2, 0.35, 0.4, this.materials.darkTrim);

    // Side railings & architectural skylight grate
    this.addRailing(-9.6, 11, -9.6, -24, 40.0);
    this.addRailing(9.6, 11, 9.6, -24, 40.0);
    this.addRoofGrate(0, 40.0, 1.5, 3.0, 3.0);
    this.addHVACProp(-7.2, 40.0, 4.0, 2.2, 1.4, 2.4);
    this.addHVACProp(7.2, 40.0, -2.0, 2.0, 1.3, 2.0);
    this.addFlag(-9.2, 40.0, -24.5, false);
    this.addFlag(9.2, 40.0, -24.5, false);

    // Vault Obstacle 1-1
    this.addVaultObstacle(0, 40.0, -8.5, 5.2, 1.02, 1.05);
    // Flanking white concrete bollards framing the vault
    this.addSolidBlock(-10, 40.0, -9.05, -2.6, 42.4, -7.95, this.materials.whiteWall, { mantleable: false });
    this.addSolidBlock(2.6, 40.0, -9.05, 10, 42.4, -7.95, this.materials.whiteWall, { mantleable: false });

    // Tutorial launch strip & slight ramp before Gap 1-1 (4.2m)
    this.addLaunchRamp(0, 40.0, -26.0, 4.0, 2.4, 0.28, 0.9);
    this.addEdgeMarker(0, 40.0, -25.4, 14.0, 0.55);

    this.hintZones.push({
      min: new THREE.Vector3(-10, 39, -3),
      max: new THREE.Vector3(10, 45, 13),
      text: '[WASD] Move  ·  [SHIFT] Sprint',
    });
    this.hintZones.push({
      min: new THREE.Vector3(-10, 39, -15),
      max: new THREE.Vector3(10, 45, -3),
      text: 'Press [E] to Vault over red barriers (or [SPACE] to Jump)',
    });
    this.hintZones.push({
      min: new THREE.Vector3(-10, 39, -28),
      max: new THREE.Vector3(10, 45, -18),
      text: 'Sprint + [SPACE] to leap across the rooftop gap',
    });

    // Rooftop 1B (after 4.2m gap)
    this.addRooftop(-9.5, 9.5, -74.0, -30.2, 39.5, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'white',
    });
    this.addRoofGrate(-5.5, 39.5, -35.5, 2.4, 2.8);
    this.addHVACProp(6.8, 39.5, -36.0, 2.2, 1.5, 2.2);

    // Tutorial Slide Overhead Duct 1-2
    this.addSlideDuct(0, 39.5, -46.0, 5.6, 3.0, 1.26, -9.5, 9.5);
    this.hintZones.push({
      min: new THREE.Vector3(-9.5, 38.5, -45),
      max: new THREE.Vector3(9.5, 44.5, -32),
      text: 'Hold [SHIFT] to Sprint, then press [CTRL / C] to Slide under the red duct',
    });

    // Second vault block on Rooftop 1B
    this.addVaultObstacle(0, 39.5, -60.5, 5.0, 1.02, 1.05);
    this.addEdgeMarker(0, 39.5, -73.4, 12.0, 0.55);
    this.addLaunchRamp(0, 39.5, -74.0, 3.6, 2.6, 0.45, 1.2);

    // Checkpoint 1 -> Section 2
    this.checkpoints.addCheckpoint(
      {
        id: 1,
        position: new THREE.Vector3(0, 39.5, -68.5),
        yaw: 0,
        triggerMin: new THREE.Vector3(-9.5, 38.5, -71.0),
        triggerMax: new THREE.Vector3(9.5, 45.0, -66.0),
        fallFloorY: 25.0,
        section: {
          index: 1,
          code: 'SECTION 02',
          name: 'SKYLINE GAPS',
          hint: 'Keep sprinting across gaps — red ramps give extra lift',
        },
      },
      this.group,
    );

    // =========================================================================
    // SECTION 2: SKYLINE GAPS (Rooftop Jumps & Skybridge)  z: -80 -> -180
    // =========================================================================
    // Gap 2-1: 6.0m (z: -74 -> -80, y: 39.5 -> 39.0)
    this.addRooftop(-8.5, 8.5, -102.0, -80.0, 39.0, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'glass',
    });
    this.addRoofGrate(4.2, 39.0, -88.0, 2.6, 3.2);
    this.addHVACProp(-5.6, 39.0, -89.5, 2.4, 1.6, 3.0);
    this.addFlag(-7.8, 39.0, -100.5, true);
    this.addLaunchRamp(0, 39.0, -102.0, 4.2, 2.8, 0.55, 1.55);

    // Gap 2-2: 6.4m (z: -102 -> -108.4, y: 39.0 -> 39.6)
    this.addRooftop(-8.0, 8.0, -129.0, -108.4, 39.6, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'office',
    });
    // Flanking glass office penthouse walls funneling cleanly onto the skybridge
    this.addSolidBlock(-8.0, 39.6, -129.0, -2.5, 43.4, -122.0, this.materials.blueGlass, { mantleable: false });
    this.addSolidBlock(2.5, 39.6, -129.0, 8.0, 43.4, -122.0, this.materials.blueGlass, { mantleable: false });
    this.addMeshBox(0, 39.62, -125.0, 2.4, 0.04, 8.0, this.materials.signalRed, false, true);

    // Narrow Steel Skybridge (z: -129 -> -151, width 4.2m)
    this.addSolidBlock(-2.1, 38.7, -151.0, 2.1, 39.6, -129.0, this.materials.hvacMetal, {
      surface: 'metal',
      mantleable: true,
    });
    // Red steel truss side girders along skybridge
    this.addMeshBox(-2.22, 40.15, -140.0, 0.22, 1.1, 22.0, this.materials.signalRed);
    this.addMeshBox(2.22, 40.15, -140.0, 0.22, 1.1, 22.0, this.materials.signalRed);
    // Mid-bridge vault crate
    this.addVaultObstacle(0, 39.6, -140.0, 3.8, 1.0, 1.0);
    this.addEdgeMarker(0, 39.6, -150.4, 4.0, 0.9);

    // Gap 2-3: 7.0m (z: -151 -> -158, drop y: 39.6 -> 38.2)
    this.addRooftop(-9.5, 9.5, -180.0, -158.0, 38.2, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'white',
    });
    this.addRoofGrate(0, 38.2, -172.0, 3.2, 2.6);
    this.addFlag(8.8, 38.2, -160.0, false);

    // Checkpoint 2 -> Section 3
    this.checkpoints.addCheckpoint(
      {
        id: 2,
        position: new THREE.Vector3(0, 38.2, -164.5),
        yaw: 0,
        triggerMin: new THREE.Vector3(-9.5, 37.2, -167.5),
        triggerMax: new THREE.Vector3(9.5, 44.0, -161.5),
        fallFloorY: 24.0,
        section: {
          index: 2,
          code: 'SECTION 03',
          name: 'DUCTWORK GAUNTLET',
          hint: 'Chain sprint slides [CTRL / C] and vaults [E] to preserve momentum',
        },
      },
      this.group,
    );

    // =========================================================================
    // SECTION 3: DUCTWORK GAUNTLET (Sliding Challenge)  z: -180 -> -264
    // =========================================================================
    this.addRooftop(-9.5, 9.5, -264.0, -180.0, 37.8, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'office',
    });

    // Continuous architectural side mechanical housings creating a crisp sunlit corridor
    this.addSolidBlock(-9.5, 37.8, -252.0, -4.6, 41.4, -186.0, this.materials.whiteWall, { mantleable: false });
    this.addSolidBlock(4.6, 37.8, -252.0, 9.5, 41.4, -186.0, this.materials.whiteWall, { mantleable: false });
    this.addHVACProp(-7.0, 41.4, -198.0, 2.2, 1.3, 2.2, false);
    this.addHVACProp(7.0, 41.4, -214.0, 2.2, 1.3, 2.2, false);
    this.addHVACProp(-7.0, 41.4, -234.0, 2.2, 1.3, 2.2, false);

    // 4 rhythmic ductwork challenges: Slide -> Vault -> Long Slide -> Slide
    this.addSlideDuct(0, 37.8, -193.0, 5.2, 3.0, 1.25, -9.5, 9.5);
    this.addVaultObstacle(0, 37.8, -209.5, 5.2, 1.04, 1.05);
    this.addSlideDuct(0, 37.8, -225.0, 5.2, 4.4, 1.24, -9.5, 9.5);
    this.addSlideDuct(0, 37.8, -243.5, 5.2, 3.0, 1.25, -9.5, 9.5);

    this.hintZones.push({
      min: new THREE.Vector3(-6, 37, -232),
      max: new THREE.Vector3(6, 43, -215),
      text: 'Hold [CTRL / C] through the double duct — jump out after clearing',
    });

    // Checkpoint 3 -> Section 4 (Wall Run)
    this.checkpoints.addCheckpoint(
      {
        id: 3,
        position: new THREE.Vector3(0, 37.8, -255.5),
        yaw: 0,
        triggerMin: new THREE.Vector3(-9.5, 36.8, -258.5),
        triggerMax: new THREE.Vector3(9.5, 44.0, -252.5),
        fallFloorY: 22.0,
        section: {
          index: 3,
          code: 'SECTION 04',
          name: 'GLASS CANYON',
          hint: 'Sprint and jump alongside red-striped walls to Wall-Run across wide chasms',
        },
      },
      this.group,
    );

    // Right-aligned approach guide strip for Wall Run 4-1
    this.addMeshBox(2.0, 37.82, -261.2, 2.0, 0.04, 5.2, this.materials.signalRed, false, true);
    this.addEdgeMarker(1.5, 37.8, -263.5, 5.0, 0.7);

    // =========================================================================
    // SECTION 4: GLASS CANYON (Wall Runs)  z: -264 -> -374
    // =========================================================================
    this.hintZones.push({
      min: new THREE.Vector3(-6, 36, -267),
      max: new THREE.Vector3(6, 43, -256),
      text: 'Sprint along the RIGHT edge and jump onto the striped wall to Wall-Run ([SPACE] to wall-jump)',
    });

    // Gap 4-1: 13.2m (z: -264 -> -277.2, y: 37.8 -> 37.2) with Right Wall-Run Panel
    this.addWallRunPanel(3.4, 4.4, 36.0, 43.2, -279.5, -261.0, -1, 0);

    // Rooftop 4A
    this.addRooftop(-7.5, 7.5, -300.0, -277.2, 37.2, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'glass',
    });
    this.addRoofGrate(0, 37.2, -288.5, 2.8, 2.8);
    // Left-aligned approach guide strip for Wall Run 4-2
    this.addMeshBox(-2.0, 37.22, -297.2, 2.0, 0.04, 5.2, this.materials.signalRed, false, true);

    this.hintZones.push({
      min: new THREE.Vector3(-7, 36, -302),
      max: new THREE.Vector3(7, 43, -291),
      text: 'Wall-Run the LEFT canyon wall across the gap',
    });

    // Gap 4-2: 13.6m (z: -300 -> -313.6, y: 37.2 -> 36.6) with Left Wall-Run Panel
    this.addWallRunPanel(-4.4, -3.4, 35.4, 42.6, -316.0, -297.5, 1, 0);

    // Rooftop 4B
    this.addRooftop(-7.5, 7.5, -332.0, -313.6, 36.6, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'white',
    });
    this.addMeshBox(2.0, 36.62, -329.2, 2.0, 0.04, 5.2, this.materials.signalRed, false, true);

    this.hintZones.push({
      min: new THREE.Vector3(-7, 35, -334),
      max: new THREE.Vector3(7, 42, -323),
      text: 'Wall-Run RIGHT, then press [SPACE] to wall-jump to the LEFT wall (or mid-beam)',
    });

    // Gap 4-3: 19.0m chained Right -> Left Wall Run with mid safety sky-beam
    this.addWallRunPanel(3.4, 4.4, 34.8, 42.2, -344.8, -330.0, -1, 0);
    // Mid-gap sky-beam safety island
    this.addSolidBlock(-1.7, 35.2, -344.2, 1.7, 36.2, -339.2, this.materials.whiteConcrete, {
      surface: 'concrete',
      mantleable: true,
    });
    this.addEdgeMarker(0, 36.2, -341.7, 3.2, 1.2);
    this.addWallRunPanel(-4.4, -3.4, 34.4, 41.8, -353.5, -339.2, 1, 0);

    // Rooftop 4C (end of Section 4, start of Section 5)
    this.addRooftop(-9.5, 9.5, -374.0, -351.0, 35.8, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'office',
    });
    this.addFlag(-8.6, 35.8, -353.0, true);
    this.addFlag(8.6, 35.8, -353.0, true);

    // Checkpoint 4 -> Section 5 (Skyline Combo + Zipline)
    this.checkpoints.addCheckpoint(
      {
        id: 4,
        position: new THREE.Vector3(0, 35.8, -357.5),
        yaw: 0,
        triggerMin: new THREE.Vector3(-9.5, 34.8, -360.5),
        triggerMax: new THREE.Vector3(9.5, 42.0, -354.5),
        fallFloorY: 10.0,
        section: {
          index: 4,
          code: 'SECTION 05',
          name: 'SKYLINE COMBO',
          hint: 'Combine vault, jump, slide, ledge mantle, zipline, and wall-run',
        },
      },
      this.group,
    );

    // =========================================================================
    // SECTION 5: SKYLINE COMBO & ZIPLINE  z: -365 -> -512
    // =========================================================================
    // Vault on Rooftop 4C before Gap 5-1
    this.addVaultObstacle(0, 35.8, -366.5, 5.2, 1.04, 1.05);
    this.addEdgeMarker(0, 35.8, -373.4, 10.0, 0.7);

    // Gap 5-1: 5.8m (z: -374 -> -379.8, y: 35.8 -> 35.5)
    this.addRooftop(-8.5, 8.5, -418.0, -379.8, 35.5, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'office',
    });

    // Slide Duct 5-2
    this.addSlideDuct(0, 35.5, -390.5, 5.2, 3.0, 1.25, -8.5, 8.5);

    // Elevated Zipline Launch Terrace (1.6m tall climbable ledge at z = -403.0)
    this.addSolidBlock(-7.5, 35.5, -418.0, 7.5, 37.1, -403.0, this.materials.whiteConcrete, {
      surface: 'concrete',
      mantleable: true,
    });
    // Crisp red climbable ledge strip along the lip so players instantly spot the mantle
    this.addMeshBox(0, 37.02, -402.94, 6.2, 0.22, 0.16, this.materials.signalRed);
    this.addMeshBox(0, 37.12, -403.5, 6.2, 0.04, 0.9, this.materials.signalRed, false, true);

    this.hintZones.push({
      min: new THREE.Vector3(-7, 34.5, -403),
      max: new THREE.Vector3(7, 41, -394),
      text: 'Jump toward the red ledge lip to Mantle onto the zipline deck',
    });

    // Signature Zipline Deck Details (directly inspired by ref-2-rooftop.png!)
    this.addRoofGrate(0, 37.1, -408.5, 2.8, 2.8);
    this.addLaunchRamp(0, 37.1, -418.0, 3.2, 4.4, 0.56, 1.0);
    this.addFlag(-6.8, 37.1, -416.5, false);
    this.addFlag(6.8, 37.1, -416.5, false);

    // Zipline spanning 59m across the deep skyline canyon (x: 0 -> 14, y: 39.2 -> 27.1, z: -416.2 -> -474.0)
    this.addZiplineAssembly(
      new THREE.Vector3(0, 39.2, -416.2),
      new THREE.Vector3(14.0, 27.1, -474.0),
      37.1,
      25.0,
    );

    this.hintZones.push({
      min: new THREE.Vector3(-6, 36.5, -419),
      max: new THREE.Vector3(6, 43, -406),
      text: 'Run onto the red launch ramp (or press [E]) to ride the Zipline across the canyon',
    });

    // Rooftop 5B (Zipline Landing Pad, centered x = 14)
    this.addRooftop(5.5, 22.5, -496.0, -468.5, 25.0, {
      leftCurb: true,
      rightCurb: true,
      backCurb: true,
      shaftStyle: 'glass',
    });
    // Red target landing strip on Rooftop 5B
    this.addMeshBox(14.0, 25.02, -476.0, 4.2, 0.04, 10.0, this.materials.signalRed, false, true);
    this.addRoofGrate(9.2, 25.0, -484.0, 2.6, 2.8);
    this.addFlag(6.4, 25.0, -471.0, false);
    this.addFlag(21.6, 25.0, -471.0, false);

    // Right-side approach guide into Combo Wall Run 5-4
    this.addMeshBox(16.0, 25.02, -493.2, 2.0, 0.04, 5.2, this.materials.signalRed, false, true);

    // Gap 5-2: 12.6m (z: -496 -> -508.6, y: 25.0 -> 24.5) with Right Wall-Run Panel
    this.addWallRunPanel(18.0, 19.0, 23.4, 30.6, -511.0, -493.5, -1, 0);

    // Rooftop 6A (start of Final Sprint)
    this.addRooftop(6.0, 22.0, -536.0, -508.6, 24.5, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'white',
    });

    // Checkpoint 5 -> Section 6 (Final Sprint)
    this.checkpoints.addCheckpoint(
      {
        id: 5,
        position: new THREE.Vector3(14.0, 24.5, -514.0),
        yaw: 0,
        triggerMin: new THREE.Vector3(6.0, 23.5, -517.0),
        triggerMax: new THREE.Vector3(22.0, 31.0, -511.0),
        fallFloorY: 6.0,
        section: {
          index: 5,
          code: 'SECTION 06',
          name: 'FINAL SPRINT',
          hint: 'Full speed to the signal-red finish beacon!',
        },
      },
      this.group,
    );

    // =========================================================================
    // SECTION 6: FINAL SPRINT  x ≈ 14, z: -514 -> -634
    // =========================================================================
    this.addVaultObstacle(14.0, 24.5, -524.0, 5.6, 1.04, 1.05);
    this.addLaunchRamp(14.0, 24.5, -536.0, 4.2, 2.8, 0.55, 1.5);

    // Gap 6-1: 7.0m (z: -536 -> -543, drop y: 24.5 -> 23.0)
    this.addRooftop(7.0, 21.0, -566.0, -543.0, 23.0, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'office',
    });
    this.addSlideDuct(14.0, 23.0, -554.0, 5.4, 3.0, 1.25, 7.0, 21.0);
    this.addEdgeMarker(14.0, 23.0, -565.3, 10.0, 0.8);

    // Gap 6-2: 7.4m (z: -566 -> -573.4, drop y: 23.0 -> 21.5)
    this.addRooftop(7.5, 20.5, -592.0, -573.4, 21.5, {
      leftCurb: true,
      rightCurb: true,
      shaftStyle: 'glass',
    });
    this.addVaultObstacle(14.0, 21.5, -582.0, 5.2, 1.02, 1.05);
    this.addLaunchRamp(14.0, 21.5, -592.0, 4.8, 3.4, 0.72, 1.75);

    // Gap 6-3 (Final Leap): 8.0m (z: -592 -> -600, drop y: 21.5 -> 19.5)
    this.addRooftop(4.0, 24.0, -634.0, -600.0, 19.5, {
      leftCurb: true,
      rightCurb: true,
      frontCurb: true,
      shaftStyle: 'white',
    });

    // Finish Runway Chevron Pad
    const chevronGeo = this.trackGeo(new THREE.PlaneGeometry(7.2, 18.0));
    const chevronMesh = new THREE.Mesh(chevronGeo, this.materials.finishChevron);
    chevronMesh.rotation.x = -Math.PI * 0.5;
    chevronMesh.position.set(14.0, 19.53, -612.0);
    chevronMesh.receiveShadow = true;
    this.group.add(chevronMesh);

    // Towering Signal-Red Finish Archway & Spinning Beacon
    this.addMeshBox(8.6, 23.5, -618.0, 0.75, 8.0, 0.75, this.materials.signalRed);
    this.addMeshBox(19.4, 23.5, -618.0, 0.75, 8.0, 0.75, this.materials.signalRed);
    this.addMeshBox(14.0, 27.6, -618.0, 11.8, 0.9, 0.9, this.materials.signalRedEmissive);
    this.addMeshBox(14.0, 19.56, -618.0, 10.6, 0.12, 0.9, this.materials.signalRedEmissive);

    // Rotating finish beacon ring above archway
    const ringGeo = this.trackGeo(new THREE.TorusGeometry(1.45, 0.14, 12, 32));
    this.finishBeaconRing = new THREE.Mesh(ringGeo, this.materials.signalRedEmissive);
    this.finishBeaconRing.position.set(14.0, 30.2, -618.0);
    this.group.add(this.finishBeaconRing);

    // Finish pad flags & architectural glass backdrop
    this.addFlag(5.5, 19.5, -603.0, true);
    this.addFlag(22.5, 19.5, -603.0, true);
    this.addFlag(5.5, 19.5, -622.0, true);
    this.addFlag(22.5, 19.5, -622.0, true);
    this.addSolidBlock(4.0, 19.5, -634.0, 24.0, 25.0, -631.5, this.materials.blueGlass, { mantleable: false });
  }

  public getContextualHint(playerPos: THREE.Vector3): string | null {
    for (let i = 0; i < this.hintZones.length; i++) {
      const z = this.hintZones[i];
      if (
        playerPos.x >= z.min.x &&
        playerPos.x <= z.max.x &&
        playerPos.y >= z.min.y &&
        playerPos.y <= z.max.y &&
        playerPos.z >= z.min.z &&
        playerPos.z <= z.max.z
      ) {
        return z.text;
      }
    }
    return null;
  }

  public isInFinishZone(playerPos: THREE.Vector3): boolean {
    const f = this.finishZone;
    return (
      playerPos.x >= f.min.x &&
      playerPos.x <= f.max.x &&
      playerPos.y >= f.min.y &&
      playerPos.y <= f.max.y &&
      playerPos.z >= f.min.z &&
      playerPos.z <= f.max.z
    );
  }

  public update(dt: number, elapsedTime: number): void {
    for (let i = 0; i < this.animatedFans.length; i++) {
      this.animatedFans[i].rotation.y += dt * 4.5;
    }
    if (this.finishBeaconRing) {
      this.finishBeaconRing.rotation.y = elapsedTime * 1.4;
    }
    for (let i = 0; i < this.levelFlags.length; i++) {
      const f = this.levelFlags[i];
      f.mesh.rotation.y = f.baseRotY + Math.sin(elapsedTime * 4.2 + f.phase) * 0.25;
    }
  }

  public dispose(): void {
    this.checkpoints.dispose();
    for (const g of this.geometries) g.dispose();
  }
}
