import * as THREE from 'three';
import { CollisionWorld, type Vec3 } from './CollisionWorld';
import { CheckpointSystem } from './Checkpoints';
import { createScaledConcreteMaterial, type MaterialLibrary } from './Materials';

export interface AnimatedFlag {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  phase: number;
  speed: number;
}

export interface LevelBuildResult {
  group: THREE.Group;
  collision: CollisionWorld;
  checkpoints: CheckpointSystem;
  spawnPos: Vec3;
  spawnYaw: number;
  finishPos: Vec3;
  flags: AnimatedFlag[];
  finishBeacon: THREE.Mesh;
  heroZiplineView: { pos: Vec3; target: Vec3 };
  menuOrbitCenter: Vec3;
  dispose: () => void;
}

const ABYSS_BOTTOM_Y = -60;

interface RoofOptions {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  parapetSides?: Array<'left' | 'right' | 'front' | 'back'>;
  redEdgeSides?: Array<'left' | 'right' | 'front' | 'back'>;
  facadeMat?: THREE.Material;
  ledgeable?: boolean;
}

/**
 * Pure geometry + collision builder for the complete 6-section Mirror's Edge rooftop course.
 * Every gap, height, wall-run span, duct clearance, vault barrier, and zipline is mathematically
 * matched to PlayerPhysics constants for reliable, exhilarating completion (~65-100s run).
 */
export function buildLevel(mats: MaterialLibrary): LevelBuildResult {
  const group = new THREE.Group();
  const collision = new CollisionWorld();
  const checkpoints = new CheckpointSystem();
  group.add(checkpoints.group);

  const concreteCache = new Map<string, THREE.MeshStandardMaterial>();
  const geometries: THREE.BufferGeometry[] = [];
  const extraMaterials: THREE.Material[] = [];
  const flags: AnimatedFlag[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    extraMaterials.push(m);
    return m;
  };

  // --- Shared Prop Geometries ---
  const flagGeoShared = trackGeo(new THREE.PlaneGeometry(1.35, 0.72, 6, 2));
  flagGeoShared.translate(0.675, 0, 0);
  const poleGeoShared = trackGeo(new THREE.CylinderGeometry(0.035, 0.045, 3.3, 8));
  const arrowGeoShared = trackGeo(new THREE.PlaneGeometry(1.9, 1.9));
  arrowGeoShared.rotateX(-Math.PI / 2);

  const addBoxVisual = (
    minX: number,
    maxX: number,
    minY: number,
    maxY: number,
    minZ: number,
    maxZ: number,
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ) => {
    const sx = maxX - minX;
    const sy = maxY - minY;
    const sz = maxZ - minZ;
    const geo = trackGeo(new THREE.BoxGeometry(sx, sy, sz));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set((minX + maxX) * 0.5, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    group.add(mesh);
    return mesh;
  };

  const addRooftop = (opts: RoofOptions) => {
    const {
      id,
      minX,
      maxX,
      minZ,
      maxZ,
      topY,
      parapetSides = [],
      redEdgeSides = [],
      facadeMat = mats.ribbonWhite,
      ledgeable = true,
    } = opts;
    const sx = maxX - minX;
    const sz = maxZ - minZ;

    // Thick top deck collider & crisp concrete slab visual
    collision.addBox({
      id: `${id}-deck`,
      minX,
      maxX,
      minY: topY - 4.0,
      maxY: topY,
      minZ,
      maxZ,
      surface: 'concrete',
      ledgeable,
    });

    const roofMat = createScaledConcreteMaterial(mats.concreteRoof, sx, sz, concreteCache);
    addBoxVisual(minX, maxX, topY - 0.85, topY, minZ, maxZ, roofMat, true, true);

    // Subtle crisp concrete edge coping seam right under top surface
    addBoxVisual(
      minX - 0.12,
      maxX + 0.12,
      topY - 1.15,
      topY - 0.85,
      minZ - 0.12,
      maxZ + 0.12,
      mats.parapetTrim,
      false,
      true
    );

    // Skyscraper shaft descending deeply into the city canyon haze
    addBoxVisual(
      minX + 0.15,
      maxX - 0.15,
      ABYSS_BOTTOM_Y,
      topY - 1.15,
      minZ + 0.15,
      maxZ - 0.15,
      facadeMat,
      false,
      true
    );

    // Low concrete parapet coping rims (visual framing + clean subtle physical edge)
    const pThick = 0.36;
    const pHeight = 0.42;
    for (const side of parapetSides) {
      if (side === 'left') {
        addBoxVisual(minX, minX + pThick, topY, topY + pHeight, minZ, maxZ, mats.parapetTrim);
        collision.addBox({
          id: `${id}-par-l`,
          minX,
          maxX: minX + pThick,
          minY: topY,
          maxY: topY + pHeight,
          minZ,
          maxZ,
          surface: 'concrete',
          vaultable: false,
          ledgeable: false,
        });
      } else if (side === 'right') {
        addBoxVisual(maxX - pThick, maxX, topY, topY + pHeight, minZ, maxZ, mats.parapetTrim);
        collision.addBox({
          id: `${id}-par-r`,
          minX: maxX - pThick,
          maxX,
          minY: topY,
          maxY: topY + pHeight,
          minZ,
          maxZ,
          surface: 'concrete',
          vaultable: false,
          ledgeable: false,
        });
      } else if (side === 'front') {
        addBoxVisual(minX, maxX, topY, topY + pHeight, minZ, minZ + pThick, mats.parapetTrim);
      } else if (side === 'back') {
        addBoxVisual(minX, maxX, topY, topY + pHeight, maxZ - pThick, maxZ, mats.parapetTrim);
      }
    }

    // Vibrant Runner Vision red edge strips on jump edges!
    const stripW = 0.72;
    for (const side of redEdgeSides) {
      if (side === 'front') {
        addBoxVisual(
          minX + 0.3,
          maxX - 0.3,
          topY - 0.14,
          topY + 0.025,
          minZ,
          minZ + stripW,
          mats.runnerRed,
          false,
          true
        );
      } else if (side === 'back') {
        addBoxVisual(
          minX + 0.3,
          maxX - 0.3,
          topY - 0.14,
          topY + 0.025,
          maxZ - stripW,
          maxZ,
          mats.runnerRed,
          false,
          true
        );
      } else if (side === 'left') {
        addBoxVisual(
          minX,
          minX + stripW,
          topY - 0.14,
          topY + 0.025,
          minZ + 0.3,
          maxZ - 0.3,
          mats.runnerRed,
          false,
          true
        );
      } else if (side === 'right') {
        addBoxVisual(
          maxX - stripW,
          maxX,
          topY - 0.14,
          topY + 0.025,
          minZ + 0.3,
          maxZ - 0.3,
          mats.runnerRed,
          false,
          true
        );
      }
    }
  };

  const addFloorGrate = (x: number, z: number, widthX: number, depthZ: number, topY: number) => {
    const geo = trackGeo(new THREE.BoxGeometry(widthX, 0.04, depthZ));
    const mat = mats.darkGrate.clone();
    if (mat.map) {
      const m = mat.map.clone();
      m.repeat.set(Math.max(1, widthX / 2.2), Math.max(1, depthZ / 2.2));
      m.needsUpdate = true;
      mat.map = m;
    }
    if (mat.bumpMap) {
      const b = mat.bumpMap.clone();
      b.repeat.set(Math.max(1, widthX / 2.2), Math.max(1, depthZ / 2.2));
      b.needsUpdate = true;
      mat.bumpMap = b;
    }
    trackMat(mat);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, topY + 0.006, z);
    mesh.receiveShadow = true;
    group.add(mesh);

    // Subtle crisp metallic curb border around grate
    addBoxVisual(
      x - widthX * 0.5 - 0.06,
      x + widthX * 0.5 + 0.06,
      topY - 0.02,
      topY + 0.028,
      z - depthZ * 0.5 - 0.06,
      z - depthZ * 0.5,
      mats.steelDark,
      false,
      true
    );
    addBoxVisual(
      x - widthX * 0.5 - 0.06,
      x + widthX * 0.5 + 0.06,
      topY - 0.02,
      topY + 0.028,
      z + depthZ * 0.5,
      z + depthZ * 0.5 + 0.06,
      mats.steelDark,
      false,
      true
    );
  };

  const addArrowDecal = (x: number, y: number, z: number, yaw = 0) => {
    const mesh = new THREE.Mesh(arrowGeoShared, mats.chevronArrow);
    mesh.position.set(x, y + 0.022, z);
    mesh.rotation.y = yaw;
    group.add(mesh);
  };

  const addVaultObstacle = (
    id: string,
    centerX: number,
    centerZ: number,
    widthX: number,
    depthZ: number,
    floorY: number,
    height = 1.05
  ) => {
    const minX = centerX - widthX * 0.5;
    const maxX = centerX + widthX * 0.5;
    const minZ = centerZ - depthZ * 0.5;
    const maxZ = centerZ + depthZ * 0.5;

    collision.addBox({
      id,
      minX,
      maxX,
      minY: floorY,
      maxY: floorY + height,
      minZ,
      maxZ,
      surface: 'red',
      vaultable: true,
      ledgeable: false,
    });

    // Architectural white steel frame body + bold glossy red runner vault top rail
    addBoxVisual(
      minX + 0.08,
      maxX - 0.08,
      floorY,
      floorY + height - 0.22,
      minZ + 0.14,
      maxZ - 0.14,
      mats.steelLight,
      true,
      true
    );
    addBoxVisual(
      minX,
      maxX,
      floorY + height - 0.22,
      floorY + height,
      minZ,
      maxZ,
      mats.runnerRedGloss,
      true,
      true
    );
    // Clean dark base footpads
    addBoxVisual(minX + 0.06, minX + 0.28, floorY, floorY + 0.08, minZ, maxZ, mats.steelDark);
    addBoxVisual(maxX - 0.28, maxX - 0.06, floorY, floorY + 0.08, minZ, maxZ, mats.steelDark);
  };

  const addVentDuct = (
    id: string,
    minX: number,
    maxX: number,
    minZ: number,
    maxZ: number,
    floorY: number,
    clearance = 1.24,
    ductHeight = 1.55
  ) => {
    const bottomY = floorY + clearance;
    const topY = bottomY + ductHeight;
    collision.addBox({
      id,
      minX,
      maxX,
      minY: bottomY,
      maxY: topY,
      minZ,
      maxZ,
      surface: 'red',
      vaultable: false,
      ledgeable: false,
      blocksHeadroom: true,
    });

    addBoxVisual(minX, maxX, bottomY, topY, minZ, maxZ, mats.redDuct, true, true);

    // Side structural white concrete/steel piers anchoring the duct cleanly to the roof
    const pierW = 0.65;
    addBoxVisual(minX - pierW, minX, floorY, topY + 0.25, minZ, maxZ, mats.steelLight, true, true);
    addBoxVisual(maxX, maxX + pierW, floorY, topY + 0.25, minZ, maxZ, mats.steelLight, true, true);
    collision.addBox({
      id: `${id}-pier-l`,
      minX: minX - pierW,
      maxX: minX,
      minY: floorY,
      maxY: topY + 0.25,
      minZ,
      maxZ,
      surface: 'concrete',
      ledgeable: false,
    });
    collision.addBox({
      id: `${id}-pier-r`,
      minX: maxX,
      maxX: maxX + pierW,
      minY: floorY,
      maxY: topY + 0.25,
      minZ,
      maxZ,
      surface: 'concrete',
      ledgeable: false,
    });
    // Roof pipe details on top of vent
    addBoxVisual(
      minX + 0.4,
      maxX - 0.4,
      topY,
      topY + 0.14,
      (minZ + maxZ) * 0.5 - 0.25,
      (minZ + maxZ) * 0.5 + 0.25,
      mats.parapetTrim,
      true,
      true
    );
  };

  /**
   * Builds a high-visibility Runner Vision curved red launch ramp (inspired by ref-2-rooftop.png!).
   */
  const addLaunchRamp = (
    id: string,
    centerX: number,
    widthX: number,
    minZ: number,
    maxZ: number,
    floorY: number,
    riseY = 1.05
  ) => {
    const minX = centerX - widthX * 0.5;
    const maxX = centerX + widthX * 0.5;
    collision.addRamp({
      id,
      minX,
      maxX,
      minZ,
      maxZ,
      yAtMaxZ: floorY,
      yAtMinZ: floorY + riseY,
      thickness: 0.25,
      surface: 'red',
      isLaunchRamp: true,
      launchVy: 11.4,
      launchMinSpeed: 13.6,
    });

    // Build smooth subtly curved visual ramp wedge using ExtrudeGeometry
    const len = maxZ - minZ;
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    const segs = 12;
    for (let i = 1; i <= segs; i++) {
      const t = i / segs;
      const x = t * len;
      const y = Math.pow(t, 1.32) * riseY; // graceful ski-jump sweep just like ref-2!
      shape.lineTo(x, y);
    }
    shape.lineTo(len, 0);
    shape.closePath();

    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: widthX,
        bevelEnabled: false,
      })
    );
    // Rotate so extrusion depth spans X, shape X goes from +maxZ toward -minZ!
    geo.translate(0, 0, -widthX * 0.5);
    geo.rotateY(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mats.runnerRedGloss);
    mesh.position.set(centerX, floorY, maxZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Subtle dark rubber grip strips on the approach edge
    addBoxVisual(minX, maxX, floorY, floorY + 0.02, maxZ - 0.12, maxZ + 0.28, mats.runnerRedDark);
  };

  /**
   * Builds a red wall-run billboard structure with forward white chevrons guaranteed pointing -Z.
   */
  const addWallRunPanel = (
    id: string,
    side: 'left' | 'right',
    faceX: number,
    minZ: number,
    maxZ: number,
    minY: number,
    maxY: number
  ) => {
    const thickness = 1.6;
    const minX = side === 'left' ? faceX - thickness : faceX;
    const maxX = side === 'left' ? faceX : faceX + thickness;
    const normalX = side === 'left' ? 1 : -1;

    collision.addBox({
      id: `${id}-solid`,
      minX,
      maxX,
      minY,
      maxY,
      minZ,
      maxZ,
      surface: 'concrete',
      vaultable: false,
      ledgeable: false,
    });

    collision.addWallRunPanel({
      id,
      normalX,
      normalZ: 0,
      planeCoord: faceX,
      minY: minY + 0.2,
      maxY: maxY - 0.2,
      minZ,
      maxZ,
      minX,
      maxX,
      forwardX: 0,
      forwardZ: -1,
    });

    // Architectural white concrete backing wall
    addBoxVisual(minX, maxX, minY, maxY, minZ, maxZ, mats.concreteWall, true, true);
    // Deep structural skyscraper column below the wall panel so it doesn't float in mid-air
    addBoxVisual(
      minX - 0.1,
      maxX + 0.1,
      ABYSS_BOTTOM_Y,
      minY,
      minZ + 1.0,
      maxZ - 1.0,
      mats.glassTowerDark,
      false,
      true
    );

    // High-contrast runner red chevron face oriented along -Z forward travel!
    const lenZ = maxZ - minZ;
    const hY = maxY - minY - 0.6;
    const panelGeo = trackGeo(new THREE.PlaneGeometry(lenZ, hY));
    const repeats = Math.max(1, Math.round(lenZ / 6));
    const panelMat = mats.runnerWallChevron.clone();
    if (panelMat.map) {
      const m = panelMat.map.clone();
      m.repeat.set(repeats, 1);
      m.needsUpdate = true;
      panelMat.map = m;
    }
    trackMat(panelMat);

    const faceMesh = new THREE.Mesh(panelGeo, panelMat);
    faceMesh.position.set(faceX + normalX * 0.03, (minY + maxY) * 0.5, (minZ + maxZ) * 0.5);
    // For right wall (normalX=-1): rotateY(-PI/2) puts plane +X pointing toward -Z!
    // For left wall (normalX=+1): rotateY(+PI/2) puts plane +X pointing toward +Z, so flip X scale!
    if (side === 'right') {
      faceMesh.rotation.y = -Math.PI / 2;
    } else {
      faceMesh.rotation.y = Math.PI / 2;
      faceMesh.scale.x = -1;
      panelMat.side = THREE.DoubleSide;
    }
    faceMesh.receiveShadow = true;
    group.add(faceMesh);

    // Crisp red top cap bar
    addBoxVisual(minX - 0.08, maxX + 0.08, maxY, maxY + 0.28, minZ, maxZ, mats.runnerRed);
  };

  /**
   * Builds a classic red steel 4-leg truss pylon with cross-bracing & mounted electrical box
   * matching ref-2-rooftop.png!
   */
  const addRedTrussPylon = (x: number, floorY: number, z: number, height: number, withElecBox: boolean) => {
    const half = 0.58;
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, height, 8));
    // Solid base plate
    addBoxVisual(x - 0.85, x + 0.85, floorY, floorY + 0.14, z - 0.85, z + 0.85, mats.runnerRedDark);
    const offsets: Array<[number, number]> = [
      [-half, -half],
      [half, -half],
      [-half, half],
      [half, half],
    ];
    for (const [ox, oz] of offsets) {
      const leg = new THREE.Mesh(legGeo, mats.runnerRed);
      leg.position.set(x + ox, floorY + height * 0.5, z + oz);
      leg.castShadow = true;
      group.add(leg);
    }
    // Horizontal collar rings
    for (let y = 1.9; y < height; y += 1.9) {
      addBoxVisual(x - half - 0.04, x + half + 0.04, floorY + y, floorY + y + 0.12, z - half - 0.04, z - half + 0.08, mats.runnerRed);
      addBoxVisual(x - half - 0.04, x + half + 0.04, floorY + y, floorY + y + 0.12, z + half - 0.08, z + half + 0.04, mats.runnerRed);
      addBoxVisual(x - half - 0.04, x - half + 0.08, floorY + y, floorY + y + 0.12, z - half, z + half, mats.runnerRed);
      addBoxVisual(x + half - 0.08, x + half + 0.04, floorY + y, floorY + y + 0.12, z - half, z + half, mats.runnerRed);
    }
    if (withElecBox) {
      addBoxVisual(x - 0.65, x + 0.65, floorY + 1.0, floorY + 2.35, z - 0.52, z + 0.66, mats.runnerRed);
      addBoxVisual(x - 0.52, x + 0.52, floorY + 1.25, floorY + 2.05, z + 0.66, z + 0.72, mats.runnerRedDark);
      // Horizontal gusset shelf above electrical box
      addBoxVisual(x - half, x + half, floorY + 2.5, floorY + 2.62, z - half, z + half, mats.runnerRedDark);
    }
  };

  /**
   * Builds a sweeping red/metallic zipline assembly + anchor pylons + collider.
   */
  const addZiplineAssembly = (
    id: string,
    x: number,
    startFloorY: number,
    startZ: number,
    endFloorY: number,
    endZ: number
  ) => {
    const start: Vec3 = { x, y: startFloorY + 4.25, z: startZ };
    const end: Vec3 = { x, y: endFloorY + 3.45, z: endZ };
    collision.addZipline(id, start, end, 2.75, 14.5, 23.0);

    // Tall signature red truss pylon to the left of the ramp (matching ref-2-rooftop.png!)
    addRedTrussPylon(x - 2.35, startFloorY, startZ + 1.4, 7.6, true);
    // Overhead cantilever arm holding the cable right above the ramp center
    addBoxVisual(x - 2.4, x + 0.15, start.y, start.y + 0.24, startZ - 0.18, startZ + 0.18, mats.runnerRed);
    // Solid collider only for the pylon footprint so players never clip through it
    collision.addBox({
      id: `${id}-pylon-s`,
      minX: x - 3.1,
      maxX: x - 1.6,
      minY: startFloorY,
      maxY: startFloorY + 7.6,
      minZ: startZ + 0.65,
      maxZ: startZ + 2.15,
      surface: 'red',
      ledgeable: false,
    });

    // Receiving red truss pylon at landing roof (offset slightly left so player lands free!)
    addRedTrussPylon(x - 2.35, endFloorY, endZ, 6.0, false);
    addBoxVisual(x - 2.4, x + 0.15, end.y, end.y + 0.24, endZ - 0.18, endZ + 0.18, mats.runnerRed);

    // Catenary-curved red zipline cable (matching physics sag curve!)
    const pts: THREE.Vector3[] = [];
    const segs = 24;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const sag = Math.sin(t * Math.PI) * 0.48;
      pts.push(
        new THREE.Vector3(
          start.x + (end.x - start.x) * t,
          start.y + (end.y - start.y) * t - sag,
          start.z + (end.z - start.z) * t
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cableGeo = trackGeo(new THREE.TubeGeometry(curve, 32, 0.048, 8, false));
    const cableMesh = new THREE.Mesh(cableGeo, mats.runnerRedGloss);
    cableMesh.castShadow = true;
    group.add(cableMesh);
  };

  const addRooftopFlag = (x: number, floorY: number, z: number, color: 'orange' | 'red', yaw = -0.35) => {
    const pole = new THREE.Mesh(poleGeoShared, mats.steelDark);
    pole.position.set(x, floorY + 1.65, z);
    pole.castShadow = true;
    group.add(pole);

    const fg = flagGeoShared.clone();
    geometries.push(fg);
    const mesh = new THREE.Mesh(fg, color === 'orange' ? mats.flagOrange : mats.flagRed);
    mesh.position.set(x, floorY + 2.85, z);
    mesh.rotation.y = yaw;
    mesh.castShadow = true;
    group.add(mesh);

    const basePositions = new Float32Array((fg.attributes.position as THREE.BufferAttribute).array);
    flags.push({ mesh, basePositions, phase: x * 0.37 + z * 0.19, speed: 3.6 + ((Math.abs(x + z) % 5) * 0.25) });
  };

  const addHVAC = (x: number, floorY: number, z: number, sx = 2.0, sy = 1.15, sz = 1.6) => {
    addBoxVisual(x - sx * 0.5, x + sx * 0.5, floorY, floorY + sy, z - sz * 0.5, z + sz * 0.5, mats.hvacUnit);
    collision.addBox({
      id: `hvac-${x}-${z}`,
      minX: x - sx * 0.5,
      maxX: x + sx * 0.5,
      minY: floorY,
      maxY: floorY + sy,
      minZ: z - sz * 0.5,
      maxZ: z + sz * 0.5,
      surface: 'metal',
      ledgeable: false,
    });
  };

  const addGlassRailing = (minX: number, maxX: number, floorY: number, minZ: number, maxZ: number, axis: 'z' | 'x') => {
    const railH = 1.08;
    if (axis === 'z') {
      const cx = (minX + maxX) * 0.5;
      addBoxVisual(cx - 0.03, cx + 0.03, floorY + 0.08, floorY + railH - 0.04, minZ, maxZ, mats.glassRail, false, false);
      addBoxVisual(cx - 0.055, cx + 0.055, floorY + railH - 0.06, floorY + railH, minZ, maxZ, mats.steelLight);
      for (let z = minZ; z <= maxZ + 0.01; z += 3.5) {
        addBoxVisual(cx - 0.05, cx + 0.05, floorY, floorY + railH, z - 0.05, z + 0.05, mats.steelLight);
      }
    } else {
      const cz = (minZ + maxZ) * 0.5;
      addBoxVisual(minX, maxX, floorY + 0.08, floorY + railH - 0.04, cz - 0.03, cz + 0.03, mats.glassRail, false, false);
      addBoxVisual(minX, maxX, floorY + railH - 0.06, floorY + railH, cz - 0.055, cz + 0.055, mats.steelLight);
      for (let x = minX; x <= maxX + 0.01; x += 3.5) {
        addBoxVisual(x - 0.05, x + 0.05, floorY, floorY + railH, cz - 0.05, cz + 0.05, mats.steelLight);
      }
    }
  };

  const addStairPenthouse = (minX: number, maxX: number, minZ: number, maxZ: number, floorY: number, height = 3.4) => {
    addBoxVisual(minX, maxX, floorY, floorY + height, minZ, maxZ, mats.concreteWall, true, true);
    addBoxVisual(minX - 0.14, maxX + 0.14, floorY + height, floorY + height + 0.25, minZ - 0.14, maxZ + 0.14, mats.parapetTrim);
    // Iconic vibrant red rooftop exit door!
    const doorX = (minX + maxX) * 0.5;
    addBoxVisual(doorX - 0.65, doorX + 0.65, floorY, floorY + 2.25, minZ - 0.06, minZ + 0.04, mats.runnerRed);
    collision.addBox({
      id: `pent-${minX}-${minZ}`,
      minX,
      maxX,
      minY: floorY,
      maxY: floorY + height,
      minZ,
      maxZ,
      surface: 'concrete',
      ledgeable: false,
    });
  };

  const addRedPipe = (x: number, y: number, minZ: number, maxZ: number) => {
    const len = maxZ - minZ;
    const geo = trackGeo(new THREE.CylinderGeometry(0.16, 0.16, len, 12));
    geo.rotateX(Math.PI / 2);
    const mesh = new THREE.Mesh(geo, mats.runnerRed);
    mesh.position.set(x, y, (minZ + maxZ) * 0.5);
    mesh.castShadow = true;
    group.add(mesh);
  };

  const addSolarArray = (minX: number, maxX: number, floorY: number, minZ: number, maxZ: number) => {
    const geo = trackGeo(new THREE.BoxGeometry(maxX - minX, 0.1, maxZ - minZ));
    const mesh = new THREE.Mesh(geo, mats.solarPanel);
    mesh.position.set((minX + maxX) * 0.5, floorY + 0.45, (minZ + maxZ) * 0.5);
    mesh.rotation.x = 0.24;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    addBoxVisual(minX + 0.3, minX + 0.5, floorY, floorY + 0.42, (minZ + maxZ) * 0.5 - 0.1, (minZ + maxZ) * 0.5 + 0.1, mats.steelDark);
    addBoxVisual(maxX - 0.5, maxX - 0.3, floorY, floorY + 0.42, (minZ + maxZ) * 0.5 - 0.1, (minZ + maxZ) * 0.5 + 0.1, mats.steelDark);
  };

  // =====================================================================
  // SECTION 1 — MOVEMENT TUTORIAL (Z: +8 -> -62.5)
  // =====================================================================
  const spawnPos: Vec3 = { x: 0, y: 40.0, z: -1.5 };
  const spawnYaw = 0;

  addRooftop({
    id: 'r1a',
    minX: -9,
    maxX: 9,
    minZ: -30,
    maxZ: 8,
    topY: 40.0,
    parapetSides: ['left', 'right', 'back'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonWhite,
  });
  // Rooftop opening stairwell behind player with red door
  addStairPenthouse(-3.0, 3.0, 2.2, 6.8, 40.0, 3.6);
  addGlassRailing(-8.6, -8.5, 40.0, -29.2, 7.2, 'z');
  addGlassRailing(8.5, 8.6, 40.0, -29.2, 7.2, 'z');
  addFloorGrate(0, -6.5, 3.2, 2.4, 40.0);
  addHVAC(-6.3, 40.0, -8.0, 2.2, 1.25, 2.0);
  addHVAC(6.4, 40.0, -18.5, 2.1, 1.2, 2.4);
  addSolarArray(-7.8, -4.6, 40.0, -24.5, -20.5);
  addRedPipe(-8.2, 40.32, -29.0, -2.0);
  addRooftopFlag(-8.4, 40.0, -28.8, 'red', -0.25);
  addRooftopFlag(8.4, 40.0, -28.8, 'orange', -0.2);

  // Tutorial Vault Obstacle
  addVaultObstacle('s1-vault', 0, -14.5, 5.2, 1.05, 40.0, 1.06);
  addArrowDecal(0, 40.0, -10.5);
  addArrowDecal(0, 40.0, -26.5);

  checkpoints.addCheckpoint(0, 'START', '1 · Movement Tutorial', spawnPos, spawnYaw, mats);

  // Hint triggers
  collision.addTrigger({
    id: 'hint-sprint',
    kind: 'hint',
    minX: -9, maxX: 9, minY: 39, maxY: 45, minZ: -9.5, maxZ: -1.0,
    label: '[SHIFT] SPRINT   ·   [WASD] MOVE',
    section: '1 · Movement Tutorial',
  });
  collision.addTrigger({
    id: 'hint-vault',
    kind: 'hint',
    minX: -9, maxX: 9, minY: 39, maxY: 45, minZ: -16.0, maxZ: -10.0,
    label: '[E] VAULT OBSTACLE',
    section: '1 · Movement Tutorial',
  });
  collision.addTrigger({
    id: 'hint-jump1',
    kind: 'hint',
    minX: -9, maxX: 9, minY: 39, maxY: 45, minZ: -31.0, maxZ: -24.0,
    label: '[SPACE] JUMP THE GAP',
    section: '1 · Movement Tutorial',
  });

  // Short 4.5m gap (-30 -> -34.5) onto Roof 1B
  addRooftop({
    id: 'r1b',
    minX: -8,
    maxX: 8,
    minZ: -62.5,
    maxZ: -34.5,
    topY: 40.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.glassTowerCyan,
  });
  addFloorGrate(0, -38.5, 2.8, 2.2, 40.5);
  addVentDuct('s1-duct', -3.6, 3.6, -51.5, -47.5, 40.5, 1.24, 1.65);
  addArrowDecal(0, 40.5, -44.2);
  addArrowDecal(0, 40.5, -59.5);
  addRooftopFlag(-7.3, 40.5, -61.8, 'orange', -0.3);
  addRooftopFlag(7.3, 40.5, -61.8, 'red', -0.25);

  collision.addTrigger({
    id: 'hint-slide',
    kind: 'hint',
    minX: -8, maxX: 8, minY: 40, maxY: 45, minZ: -47.5, maxZ: -41.0,
    label: '[CTRL / C] SLIDE UNDER',
    section: '1 · Movement Tutorial',
  });

  // =====================================================================
  // SECTION 2 — ROOFTOP JUMPS (Z: -67.5 -> -168)
  // =====================================================================
  // 5.0m gap (-62.5 -> -67.5)
  addRooftop({
    id: 'r2a',
    minX: -7,
    maxX: 7,
    minZ: -86,
    maxZ: -67.5,
    topY: 40.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonWhite,
  });
  addHVAC(-5.2, 40.5, -77.5, 2.0, 1.2, 2.2);
  addArrowDecal(0, 40.5, -83.2);
  addRooftopFlag(6.4, 40.5, -85.2, 'red', -0.35);

  const cp1Pos: Vec3 = { x: 0, y: 40.5, z: -70.5 };
  checkpoints.addCheckpoint(1, 'ROOFTOP JUMPS', '2 · Rooftop Jumps', cp1Pos, 0, mats);
  collision.addTrigger({
    id: 'cp-1', kind: 'checkpoint', checkpointIndex: 1,
    minX: -7, maxX: 7, minY: 39.5, maxY: 46, minZ: -74, maxZ: -67.5,
    label: 'CHECKPOINT 1', section: '2 · Rooftop Jumps', spawnPos: cp1Pos, spawnYaw: 0,
  });

  // 6.0m flat gap (-86 -> -92)
  addRooftop({
    id: 'r2b',
    minX: -5,
    maxX: 9,
    minZ: -110,
    maxZ: -92,
    topY: 40.0,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonOrange,
  });
  addFloorGrate(2, -95.5, 3.0, 2.2, 40.0);
  addRedPipe(-4.3, 40.32, -108.5, -93.0);
  addArrowDecal(3.5, 40.0, -107.0, -0.18);
  addRooftopFlag(-4.4, 40.0, -109.2, 'orange', -0.3);
  addRooftopFlag(8.4, 40.0, -109.2, 'red', -0.3);

  // 7.0m sprint jump with -1.0m drop (-110 -> -117) onto sleek bridge rooftop!
  addRooftop({
    id: 'r2c',
    minX: 2.5,
    maxX: 11.5,
    minZ: -135,
    maxZ: -117,
    topY: 39.0,
    parapetSides: [],
    redEdgeSides: ['front'],
    facadeMat: mats.glassTowerDark,
  });
  addGlassRailing(2.6, 2.7, 39.0, -134.5, -117.5, 'z');
  addGlassRailing(11.3, 11.4, 39.0, -134.5, -117.5, 'z');
  addArrowDecal(7, 39.0, -124.0);
  // Signature Red Launch Ramp at end of Roof 2C -> big soaring leap!
  addLaunchRamp('s2-ramp', 7.0, 3.8, -135.0, -130.6, 39.0, 1.05);
  collision.addTrigger({
    id: 'hint-ramp', kind: 'hint',
    minX: 2.5, maxX: 11.5, minY: 38.5, maxY: 44, minZ: -135, maxZ: -126,
    label: 'SPRINT LAUNCH RAMP', section: '2 · Rooftop Jumps',
  });

  // Big 9.5m boosted leap (-135 -> -144.5) even climbing +1.5m to Y = 40.5!
  addRooftop({
    id: 'r2d',
    minX: 0,
    maxX: 16,
    minZ: -168,
    maxZ: -144.5,
    topY: 40.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: [],
    facadeMat: mats.ribbonWhite,
  });
  addFloorGrate(7.0, -150.0, 3.6, 2.8, 40.5);
  addSolarArray(1.5, 4.5, 40.5, -163, -156);
  addHVAC(13.6, 40.5, -158, 2.4, 1.35, 3.0);
  addRooftopFlag(0.8, 40.5, -145.4, 'orange', -0.25);
  addRooftopFlag(15.2, 40.5, -145.4, 'red', -0.35);

  const cp2Pos: Vec3 = { x: 8, y: 40.5, z: -147.8 };
  checkpoints.addCheckpoint(2, 'SLIDING RUN', '3 · Sliding Challenge', cp2Pos, 0, mats);
  collision.addTrigger({
    id: 'cp-2', kind: 'checkpoint', checkpointIndex: 2,
    minX: 0, maxX: 16, minY: 39.5, maxY: 46, minZ: -152, maxZ: -144.5,
    label: 'CHECKPOINT 2', section: '3 · Sliding Challenge', spawnPos: cp2Pos, spawnYaw: 0,
  });

  // Narrow metallic grated skybridge seamlessly connecting Section 2 -> Section 3
  collision.addBox({
    id: 'bridge-2-3', minX: 4.5, maxX: 11.5, minY: 39.8, maxY: 40.5, minZ: -176, maxZ: -168, surface: 'metal', ledgeable: true,
  });
  addBoxVisual(4.5, 11.5, 39.85, 40.5, -176, -168, mats.darkGrate, true, true);
  addBoxVisual(4.35, 4.5, 39.8, 40.6, -176, -168, mats.runnerRed);
  addBoxVisual(11.5, 11.65, 39.8, 40.6, -176, -168, mats.runnerRed);
  addGlassRailing(4.55, 4.65, 40.5, -176, -168, 'z');
  addGlassRailing(11.35, 11.45, 40.5, -176, -168, 'z');

  // =====================================================================
  // SECTION 3 — SLIDING CHALLENGE (Z: -176 -> -234)
  // =====================================================================
  addRooftop({
    id: 'r3',
    minX: 0,
    maxX: 16,
    minZ: -234,
    maxZ: -176,
    topY: 40.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonBlue,
  });
  addRedPipe(0.85, 40.82, -233, -177);
  addRedPipe(15.15, 40.82, -233, -177);

  // Slide duct 1
  addVentDuct('s3-duct-1', 2.4, 13.6, -191, -187, 40.5, 1.24, 1.6);
  addArrowDecal(8, 40.5, -183.5);
  // Vault right out of the slide momentum!
  addVaultObstacle('s3-vault', 8.0, -201.0, 9.0, 1.05, 40.5, 1.05);
  addArrowDecal(8, 40.5, -197.0);
  // Long dramatic twin ventilation tunnel
  addVentDuct('s3-duct-2a', 2.0, 14.0, -214.0, -211.0, 40.5, 1.22, 1.7);
  addVentDuct('s3-duct-2b', 2.0, 14.0, -219.0, -216.0, 40.5, 1.22, 1.7);
  // Quick final slide under duct 3 before jumping off
  addVentDuct('s3-duct-3', 3.0, 13.0, -227.5, -224.5, 40.5, 1.25, 1.55);
  addArrowDecal(8, 40.5, -231.5);
  addRooftopFlag(0.8, 40.5, -233.2, 'red', -0.25);
  addRooftopFlag(15.2, 40.5, -233.2, 'orange', -0.3);

  // =====================================================================
  // SECTION 4 — WALL RUNS & SIGNATURE ZIPLINE VISTA (Z: -239 -> -396)
  // =====================================================================
  // 5.0m jump from -234 -> -239
  addRooftop({
    id: 'r4a',
    minX: 1,
    maxX: 15,
    minZ: -254,
    maxZ: -239,
    topY: 40.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonWhite,
  });
  addFloorGrate(8.0, -245.5, 3.0, 2.2, 40.5);
  addArrowDecal(10.0, 40.5, -251.0, -0.35);

  const cp3Pos: Vec3 = { x: 8, y: 40.5, z: -241.5 };
  checkpoints.addCheckpoint(3, 'WALL RUN', '4 · Wall Run', cp3Pos, 0, mats);
  collision.addTrigger({
    id: 'cp-3', kind: 'checkpoint', checkpointIndex: 3,
    minX: 1, maxX: 15, minY: 39.5, maxY: 46, minZ: -246, maxZ: -239,
    label: 'CHECKPOINT 3', section: '4 · Wall Run', spawnPos: cp3Pos, spawnYaw: 0,
  });
  collision.addTrigger({
    id: 'hint-wr1', kind: 'hint',
    minX: 1, maxX: 15, minY: 39.5, maxY: 46, minZ: -254, maxZ: -246.5,
    label: 'JUMP ALONG THE RED WALL TO WALL RUN', section: '4 · Wall Run',
  });

  // 16.0m unjumpable gap (-254 -> -270) bridged by RIGHT-hand wall run!
  addWallRunPanel('wr-4-1', 'right', 11.4, -271.5, -253.0, 38.0, 47.6);

  addRooftop({
    id: 'r4b',
    minX: 1,
    maxX: 15,
    minZ: -288,
    maxZ: -270,
    topY: 39.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.glassTowerCyan,
  });
  addArrowDecal(4.4, 39.5, -285.0, 0.3);
  addRooftopFlag(1.8, 39.5, -287.2, 'orange', -0.2);

  collision.addTrigger({
    id: 'hint-wr2', kind: 'hint',
    minX: 1, maxX: 15, minY: 38.5, maxY: 45, minZ: -288, maxZ: -278,
    label: 'WALL RUN LEFT -> [SPACE] JUMP TO RIGHT WALL', section: '4 · Wall Run',
  });

  // 28.0m dramatic chasm (-288 -> -316): Left wall -> jump right -> Right wall!
  addWallRunPanel('wr-4-2l', 'left', 3.2, -302.5, -287.2, 37.0, 47.2);
  addWallRunPanel('wr-4-2r', 'right', 8.4, -317.8, -298.8, 36.2, 47.0);

  // HERO ZIPLINE LAUNCH ROOFTOP (Direct visual homage to ref-2-rooftop.png!)
  addRooftop({
    id: 'r4c',
    minX: -2,
    maxX: 14,
    minZ: -338,
    maxZ: -316,
    topY: 38.5,
    parapetSides: ['left', 'right', 'front'],
    redEdgeSides: [],
    facadeMat: mats.ribbonWhite,
  });
  // Dark metallic foreground grate straight ahead on approach (exact composition of ref-2!)
  addFloorGrate(6.4, -329.2, 3.0, 3.6, 38.5);
  // Subtle red pipe edge cue
  addRedPipe(-1.1, 38.82, -337.0, -317.5);
  addRooftopFlag(-1.3, 38.5, -337.2, 'orange', -0.35);
  addRooftopFlag(13.2, 38.5, -337.2, 'orange', -0.28);

  // Red launch ramp flush toward parapet edge + red steel truss pylon + sweeping zipline!
  addLaunchRamp('s4-zip-ramp', 6.4, 2.7, -337.4, -332.0, 38.5, 1.0);
  addZiplineAssembly('zip-hero', 6.4, 38.5, -335.8, 30.5, -395.5);

  const cp4Pos: Vec3 = { x: 6.4, y: 38.5, z: -320.2 };
  checkpoints.addCheckpoint(4, 'SKYLINE ZIPLINE', '4 · Zipline Vista', cp4Pos, 0, mats);
  collision.addTrigger({
    id: 'cp-4', kind: 'checkpoint', checkpointIndex: 4,
    minX: -2, maxX: 14, minY: 37.5, maxY: 44, minZ: -324, maxZ: -316,
    label: 'CHECKPOINT 4', section: '4 · Zipline Vista', spawnPos: cp4Pos, spawnYaw: 0,
  });
  collision.addTrigger({
    id: 'hint-zip', kind: 'hint',
    minX: -2, maxX: 14, minY: 37.5, maxY: 44, minZ: -338, maxZ: -324.5,
    label: 'SPRINT THE RED RAMP TO GRAB THE ZIPLINE', section: '4 · Zipline Vista',
  });

  // =====================================================================
  // SECTION 5 — PARKOUR COMBINATION (Z: -392 -> -478)
  // =====================================================================
  addRooftop({
    id: 'r5a',
    minX: -2,
    maxX: 14,
    minZ: -420.5,
    maxZ: -392,
    topY: 30.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonOrange,
  });
  addFloorGrate(6.4, -398.5, 3.8, 3.0, 30.5);
  addVaultObstacle('s5-vault-1', 6.4, -409.5, 6.4, 1.0, 30.5, 1.06);
  addVentDuct('s5-duct-1', 1.8, 11.2, -417.5, -414.2, 30.5, 1.24, 1.55);
  addRooftopFlag(-1.2, 30.5, -419.6, 'orange', -0.2);
  addRooftopFlag(13.2, 30.5, -419.6, 'red', -0.28);

  const cp5Pos: Vec3 = { x: 6.4, y: 30.5, z: -395.5 };
  checkpoints.addCheckpoint(5, 'COMBINATION RUN', '5 · Parkour Combination', cp5Pos, 0, mats);
  collision.addTrigger({
    id: 'cp-5', kind: 'checkpoint', checkpointIndex: 5,
    minX: -2, maxX: 14, minY: 29.5, maxY: 37, minZ: -402, maxZ: -392,
    label: 'CHECKPOINT 5', section: '5 · Parkour Combination', spawnPos: cp5Pos, spawnYaw: 0,
  });

  // 5.5m jump (-420.5 -> -426.0) to narrow combo tower 5B
  addRooftop({
    id: 'r5b',
    minX: 2,
    maxX: 10,
    minZ: -444.5,
    maxZ: -426.0,
    topY: 30.5,
    parapetSides: [],
    redEdgeSides: ['front'],
    facadeMat: mats.glassTowerDark,
  });
  addGlassRailing(9.85, 9.95, 30.5, -443.7, -426.7, 'z');
  addVaultObstacle('s5-vault-2', 5.4, -433.0, 6.8, 0.95, 30.5, 1.05);
  addLaunchRamp('s5-ramp', 3.45, 2.5, -444.5, -440.5, 30.5, 0.85);
  addArrowDecal(3.45, 30.5, -438.2, 0.15);

  // 17.0m gap (-444.5 -> -461.5) crossed by LEFT wall run aligned right alongside s5-ramp!
  addWallRunPanel('wr-5-l', 'left', 2.45, -462.6, -443.5, 28.5, 39.2);

  addRooftop({
    id: 'r5c',
    minX: 0,
    maxX: 14,
    minZ: -482.5,
    maxZ: -461.5,
    topY: 30.0,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonWhite,
  });
  // Elevated climbable ledge section (+1.5m step up -> natural mantle recovery!)
  collision.addBox({
    id: 'r5c-ledge',
    minX: 0.4, maxX: 13.6, minY: 30.0, maxY: 31.5, minZ: -482.5, maxZ: -470.0,
    surface: 'concrete', ledgeable: true,
  });
  addBoxVisual(0.4, 13.6, 30.0, 31.5, -482.5, -470.0, createScaledConcreteMaterial(mats.concreteRoof, 13, 12, concreteCache));
  // Bold red ledge-grab pipe strip along the climbing lip!
  addBoxVisual(0.4, 13.6, 31.32, 31.52, -470.15, -469.75, mats.runnerRedGloss);
  addVentDuct('s5-duct-2', 2.4, 11.6, -479.0, -476.0, 31.5, 1.25, 1.55);
  addArrowDecal(6.4, 30.0, -467.0);
  collision.addTrigger({
    id: 'hint-mantle', kind: 'hint',
    minX: 0, maxX: 14, minY: 29.5, maxY: 35, minZ: -470.5, maxZ: -463.5,
    label: '[SPACE] JUMP & MANTLE THE RED LEDGE', section: '5 · Parkour Combination',
  });

  // =====================================================================
  // SECTION 6 — FINAL SPRINT & FINISH PLAZA (Z: -487.5 -> -588.5)
  // =====================================================================
  // 5.0m jump (-482.5 -> -487.5)
  addRooftop({
    id: 'r6a',
    minX: -2,
    maxX: 14,
    minZ: -506.5,
    maxZ: -487.5,
    topY: 31.5,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonBlue,
  });
  addFloorGrate(6.0, -497.0, 3.2, 3.0, 31.5);
  addRooftopFlag(-1.2, 31.5, -505.7, 'red', -0.25);
  addRooftopFlag(13.2, 31.5, -505.7, 'orange', -0.22);

  const cp6Pos: Vec3 = { x: 6.0, y: 31.5, z: -490.5 };
  checkpoints.addCheckpoint(6, 'FINAL SPRINT', '6 · Final Sprint', cp6Pos, 0, mats);
  collision.addTrigger({
    id: 'cp-6', kind: 'checkpoint', checkpointIndex: 6,
    minX: -2, maxX: 14, minY: 30.5, maxY: 37, minZ: -494.5, maxZ: -487.5,
    label: 'FINAL CHECKPOINT', section: '6 · Final Sprint', spawnPos: cp6Pos, spawnYaw: 0,
  });

  // 7.0m sprint jump (-506.5 -> -513.5, -0.5m drop)
  addRooftop({
    id: 'r6b',
    minX: 0,
    maxX: 12,
    minZ: -527.5,
    maxZ: -513.5,
    topY: 31.0,
    parapetSides: ['left', 'right'],
    redEdgeSides: ['front'],
    facadeMat: mats.ribbonWhite,
  });
  addVaultObstacle('s6-vault', 6.0, -520.5, 6.2, 1.0, 31.0, 1.05);
  addArrowDecal(6.0, 31.0, -524.7);

  // 7.5m sprint jump (-527.5 -> -535.0, -0.5m drop)
  addRooftop({
    id: 'r6c',
    minX: 2,
    maxX: 10,
    minZ: -550.5,
    maxZ: -535.0,
    topY: 30.5,
    parapetSides: [],
    redEdgeSides: ['front'],
    facadeMat: mats.glassTowerCyan,
  });
  addGlassRailing(2.1, 2.2, 30.5, -549.7, -535.7, 'z');
  addGlassRailing(9.8, 9.9, 30.5, -549.7, -535.7, 'z');
  addLaunchRamp('s6-ramp', 6.0, 3.6, -550.5, -546.0, 30.5, 1.05);
  addRooftopFlag(2.5, 30.5, -550.0, 'red', -0.25);
  addRooftopFlag(9.5, 30.5, -550.0, 'red', -0.25);

  // EPIC 9.5m final launch (-550.5 -> -560.0) onto Finish Plaza!
  addRooftop({
    id: 'r6-finish',
    minX: -6,
    maxX: 18,
    minZ: -588.5,
    maxZ: -560.0,
    topY: 31.0,
    parapetSides: ['left', 'right', 'front'],
    redEdgeSides: [],
    facadeMat: mats.ribbonWhite,
  });
  addFloorGrate(6.0, -566.0, 4.4, 2.8, 31.0);
  addStairPenthouse(-4.2, -0.6, -586.0, -582.0, 31.0, 3.8);
  addStairPenthouse(12.6, 16.2, -586.0, -582.0, 31.0, 3.8);
  addRooftopFlag(-4.8, 31.0, -561.5, 'red', -0.3);
  addRooftopFlag(16.8, 31.0, -561.5, 'red', -0.25);
  addRooftopFlag(-4.8, 31.0, -578.5, 'orange', -0.2);
  addRooftopFlag(16.8, 31.0, -578.5, 'orange', -0.35);

  // Iconic Red Finish Monument Arch + glowing vertical sky beacon visible across Section 5/6!
  const finishPos: Vec3 = { x: 6.0, y: 31.0, z: -575.5 };
  addBoxVisual(finishPos.x - 4.4, finishPos.x - 3.6, 31.0, 39.2, finishPos.z - 0.5, finishPos.z + 0.5, mats.runnerRed);
  addBoxVisual(finishPos.x + 3.6, finishPos.x + 4.4, 31.0, 39.2, finishPos.z - 0.5, finishPos.z + 0.5, mats.runnerRed);
  addBoxVisual(finishPos.x - 4.8, finishPos.x + 4.8, 38.6, 39.6, finishPos.z - 0.65, finishPos.z + 0.65, mats.runnerRedGloss);
  // Crisp helipad / finish ring on floor
  const outerRingGeo = trackGeo(new THREE.RingGeometry(2.8, 3.6, 48));
  outerRingGeo.rotateX(-Math.PI / 2);
  const outerRing = new THREE.Mesh(outerRingGeo, mats.redFinishGlow);
  outerRing.position.set(finishPos.x, 31.03, finishPos.z);
  group.add(outerRing);

  const innerPadGeo = trackGeo(new THREE.CircleGeometry(2.2, 48));
  innerPadGeo.rotateX(-Math.PI / 2);
  const innerPad = new THREE.Mesh(innerPadGeo, mats.steelLight);
  innerPad.position.set(finishPos.x, 31.02, finishPos.z);
  group.add(innerPad);

  // Towering radio mast on arch top for skyline readability
  addRedTrussPylon(finishPos.x, 39.6, finishPos.z, 18.0, false);

  // Translucent upward light column beacon
  const beaconGeo = trackGeo(new THREE.CylinderGeometry(1.1, 2.5, 90, 24, 1, true));
  const beaconMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0xff3b2c,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const finishBeacon = new THREE.Mesh(beaconGeo, beaconMat);
  finishBeacon.position.set(finishPos.x, 31.0 + 45.0, finishPos.z);
  group.add(finishBeacon);

  collision.addTrigger({
    id: 'finish-line',
    kind: 'finish',
    minX: finishPos.x - 4.8,
    maxX: finishPos.x + 4.8,
    minY: 30.0,
    maxY: 40.5,
    minZ: finishPos.z - 4.5,
    maxZ: finishPos.z + 2.5,
    label: 'FINISH',
    section: '6 · Final Sprint',
  });

  // Update fall threshold cleanly below lowest roof (30.0 -> respawn below 10.0)
  return {
    group,
    collision,
    checkpoints,
    spawnPos,
    spawnYaw,
    finishPos,
    flags,
    finishBeacon,
    heroZiplineView: {
      pos: { x: 6.4, y: 40.15, z: -326.8 },
      target: { x: 6.4, y: 36.2, z: -395.5 },
    },
    menuOrbitCenter: { x: 6.0, y: 40.0, z: -332.0 },
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      extraMaterials.forEach((m) => m.dispose());
      concreteCache.forEach((m) => {
        m.map?.dispose();
        m.bumpMap?.dispose();
        m.roughnessMap?.dispose();
        m.dispose();
      });
      checkpoints.dispose();
    },
  };
}
