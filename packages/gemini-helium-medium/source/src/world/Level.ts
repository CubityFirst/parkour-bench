import * as THREE from 'three';
import { CollisionWorld, CheckpointData } from './CollisionWorld';
import {
  createMetalGrateTexture,
  createRooftopConcreteTexture,
  createWallRunTexture,
} from './ProceduralTextures';

export interface LevelBuildResult {
  group: THREE.Group;
  world: CollisionWorld;
  animatedFlags: THREE.Mesh[];
  beaconRing: THREE.Mesh | null;
  dispose: () => void;
}

export const COURSE_START = { x: 0, y: 0.05, z: -1.5, yaw: 0 };
export const COURSE_FINISH_Z = -426;

export function buildParkourLevel(): LevelBuildResult {
  const group = new THREE.Group();
  const world = new CollisionWorld();
  const animatedFlags: THREE.Mesh[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  // Shared procedural textures & materials
  const concreteTex = createRooftopConcreteTexture();
  const grateTex = createMetalGrateTexture();
  const wallRunTex = createWallRunTexture();

  const whiteRoofMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0xffffff,
    roughness: 0.86,
    metalness: 0.02,
  });
  const whiteWallMat = new THREE.MeshStandardMaterial({
    color: 0xeff2f6,
    roughness: 0.78,
    metalness: 0.04,
  });
  const buildingSideMat = new THREE.MeshStandardMaterial({
    color: 0xd4dde7,
    roughness: 0.72,
    metalness: 0.08,
  });
  const parapetMat = new THREE.MeshStandardMaterial({
    color: 0xc2ccd8,
    roughness: 0.7,
    metalness: 0.14,
  });
  const runnerRedMat = new THREE.MeshStandardMaterial({
    color: 0xe6241e,
    roughness: 0.42,
    metalness: 0.08,
    emissive: 0x3b0402,
    emissiveIntensity: 0.22,
  });
  const wallRunMat = new THREE.MeshStandardMaterial({
    map: wallRunTex,
    roughness: 0.48,
    metalness: 0.06,
    emissive: 0x300402,
    emissiveIntensity: 0.18,
  });
  const hvacMat = new THREE.MeshStandardMaterial({
    color: 0xd6dce4,
    roughness: 0.62,
    metalness: 0.28,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: 0x2c343e,
    roughness: 0.55,
    metalness: 0.55,
  });
  const grateMat = new THREE.MeshStandardMaterial({
    map: grateTex,
    roughness: 0.5,
    metalness: 0.45,
  });
  const flagOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xff621e,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  disposables.push(
    concreteTex,
    grateTex,
    wallRunTex,
    whiteRoofMat,
    whiteWallMat,
    buildingSideMat,
    parapetMat,
    runnerRedMat,
    wallRunMat,
    hvacMat,
    darkMetalMat,
    grateMat,
    flagOrangeMat
  );

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  /** Creates a solid rooftop building block with white concrete deck & crisp coping lip. */
  const addRooftop = (
    x: number,
    z: number,
    width: number,
    depth: number,
    topY: number,
    bodyHeight = 70
  ) => {
    const geo = trackGeo(new THREE.BoxGeometry(width, bodyHeight, depth));
    const mats = [
      buildingSideMat,
      buildingSideMat,
      whiteRoofMat,
      buildingSideMat,
      buildingSideMat,
      buildingSideMat,
    ];
    // Clone texture tiling via UV scale on top face
    const uvAttr = geo.attributes.uv;
    if (uvAttr) {
      // BoxGeometry top face is vertices 8..11
      for (let i = 8; i < 12; i++) {
        uvAttr.setXY(i, uvAttr.getX(i) * (width / 8), uvAttr.getY(i) * (depth / 8));
      }
      uvAttr.needsUpdate = true;
    }

    const mesh = new THREE.Mesh(geo, mats);
    mesh.position.set(x, topY - bodyHeight * 0.5, z);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    group.add(mesh);

    // Subtle sleek coping band around top edge (visual only, flush with deck)
    const rimGeo = trackGeo(new THREE.BoxGeometry(width + 0.36, 0.38, depth + 0.36));
    const rim = new THREE.Mesh(rimGeo, parapetMat);
    rim.position.set(x, topY - 0.22, z);
    rim.receiveShadow = true;
    group.add(rim);

    world.addBox({
      minX: x - width * 0.5,
      maxX: x + width * 0.5,
      minY: topY - bodyHeight,
      maxY: topY,
      minZ: z - depth * 0.5,
      maxZ: z + depth * 0.5,
      kind: 'solid',
    });
  };

  /** Vibrant red strip painted near takeoff/landing edges (Runner Vision). */
  const addEdgeStrip = (x: number, y: number, z: number, width: number, depth = 0.85) => {
    const geo = trackGeo(new THREE.BoxGeometry(width, 0.05, depth));
    const mesh = new THREE.Mesh(geo, runnerRedMat);
    mesh.position.set(x, y + 0.025, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  };

  /** Vaultable red box / obstacle (solid + tagged 'vault'). */
  const addVaultBox = (
    x: number,
    floorY: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    redAccent = true
  ) => {
    const geo = trackGeo(new THREE.BoxGeometry(width, height, depth));
    const mesh = new THREE.Mesh(geo, redAccent ? runnerRedMat : hvacMat);
    mesh.position.set(x, floorY + height * 0.5, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    if (redAccent) {
      const baseGeo = trackGeo(new THREE.BoxGeometry(width + 0.14, 0.12, depth + 0.14));
      const base = new THREE.Mesh(baseGeo, darkMetalMat);
      base.position.set(x, floorY + 0.06, z);
      group.add(base);
    }

    world.addBox({
      minX: x - width * 0.5,
      maxX: x + width * 0.5,
      minY: floorY,
      maxY: floorY + height,
      minZ: z - depth * 0.5,
      maxZ: z + depth * 0.5,
      kind: 'vault',
    });
  };

  /** Overhead low red duct/pipe structure to slide underneath (clearance ~1.20m). */
  const addSlideDuct = (
    x: number,
    floorY: number,
    z: number,
    width: number,
    depth: number,
    clearance = 1.22,
    beamHeight = 1.15
  ) => {
    const beamY = floorY + clearance + beamHeight * 0.5;
    const beamGeo = trackGeo(new THREE.BoxGeometry(width, beamHeight, depth));
    const beam = new THREE.Mesh(beamGeo, runnerRedMat);
    beam.position.set(x, beamY, z);
    beam.castShadow = true;
    beam.receiveShadow = true;
    group.add(beam);

    // Metallic top cap on duct
    const capGeo = trackGeo(new THREE.BoxGeometry(width + 0.12, 0.14, depth + 0.12));
    const cap = new THREE.Mesh(capGeo, hvacMat);
    cap.position.set(x, floorY + clearance + beamHeight + 0.07, z);
    group.add(cap);

    // Side support legs (outside slide lane)
    const legW = 0.45;
    const legH = clearance + beamHeight;
    const legGeo = trackGeo(new THREE.BoxGeometry(legW, legH, depth * 0.65));
    for (const dir of [-1, 1]) {
      const legX = x + dir * (width * 0.5 - legW * 0.5);
      const leg = new THREE.Mesh(legGeo, darkMetalMat);
      leg.position.set(legX, floorY + legH * 0.5, z);
      leg.castShadow = true;
      group.add(leg);
    }

    // Subtle floor guide strip
    addEdgeStrip(x, floorY, z, width - 1.2, depth + 0.9);

    world.addBox({
      minX: x - width * 0.5,
      maxX: x + width * 0.5,
      minY: floorY + clearance,
      maxY: floorY + clearance + beamHeight,
      minZ: z - depth * 0.5,
      maxZ: z + depth * 0.5,
      kind: 'duct',
    });
  };

  /** Red inclined launch ramp rising forward along -Z (inspired by ref-2-rooftop.png). */
  const addLaunchRamp = (
    x: number,
    floorY: number,
    zStart: number,
    zEnd: number,
    width: number,
    rise: number,
    boostSpeed = 14.2
  ) => {
    const length = Math.abs(zStart - zEnd);
    const minZ = Math.min(zStart, zEnd);
    const maxZ = Math.max(zStart, zEnd);
    const angle = Math.atan2(rise, length);
    const slopeLen = Math.hypot(length, rise);

    // Visual sloped deck
    const deckGeo = trackGeo(new THREE.BoxGeometry(width, 0.22, slopeLen));
    const deck = new THREE.Mesh(deckGeo, runnerRedMat);
    deck.position.set(x, floorY + rise * 0.5 - 0.06, (minZ + maxZ) * 0.5);
    deck.rotation.x = angle;
    deck.castShadow = true;
    deck.receiveShadow = true;
    group.add(deck);

    // Under-ramp wedge support
    const supportGeo = trackGeo(new THREE.BoxGeometry(width - 0.3, rise * 0.85, length * 0.35));
    const support = new THREE.Mesh(supportGeo, darkMetalMat);
    support.position.set(x, floorY + rise * 0.42, minZ + length * 0.2);
    group.add(support);

    world.addRamp({
      minX: x - width * 0.5,
      maxX: x + width * 0.5,
      minZ,
      maxZ,
      yStart: floorY,
      yEnd: floorY + rise,
      boostSpeed,
    });
  };

  /** Runnable vertical wall panel with crisp red forward chevrons. */
  const addWallRunPanel = (
    faceX: number,
    minY: number,
    maxY: number,
    zStart: number,
    zEnd: number,
    normalX: number
  ) => {
    const minZ = Math.min(zStart, zEnd);
    const maxZ = Math.max(zStart, zEnd);
    const len = maxZ - minZ;
    const height = maxY - minY;
    const thick = 0.65;
    const centerX = faceX - normalX * (thick * 0.5);

    const geo = trackGeo(new THREE.BoxGeometry(thick, height, len));
    const uvAttr = geo.attributes.uv;
    if (uvAttr) {
      for (let i = 0; i < uvAttr.count; i++) {
        uvAttr.setX(i, uvAttr.getX(i) * (len / 4));
      }
      uvAttr.needsUpdate = true;
    }
    const mesh = new THREE.Mesh(geo, wallRunMat);
    mesh.position.set(centerX, minY + height * 0.5, (minZ + maxZ) * 0.5);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    // Top/bottom steel framing rails
    const railGeo = trackGeo(new THREE.BoxGeometry(thick + 0.14, 0.22, len + 0.2));
    const topRail = new THREE.Mesh(railGeo, darkMetalMat);
    topRail.position.set(centerX, maxY + 0.11, (minZ + maxZ) * 0.5);
    group.add(topRail);

    world.addBox({
      minX: centerX - thick * 0.5,
      maxX: centerX + thick * 0.5,
      minY,
      maxY,
      minZ,
      maxZ,
      kind: 'wallrun',
      normalX,
      normalZ: 0,
    });
  };

  /** Red lattice tower + electrical box (iconic element from ref-2-rooftop.png). */
  const addRedLatticeTower = (x: number, floorY: number, z: number, height = 10.5) => {
    const g = new THREE.Group();
    g.position.set(x, floorY, z);

    const basePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.18, 2.3)), runnerRedMat);
    basePlate.position.y = 0.09;
    basePlate.castShadow = true;
    g.add(basePlate);

    const postGeo = trackGeo(new THREE.BoxGeometry(0.18, height, 0.18));
    for (const px of [-0.72, 0.72]) {
      for (const pz of [-0.72, 0.72]) {
        const post = new THREE.Mesh(postGeo, runnerRedMat);
        post.position.set(px, height * 0.5, pz);
        post.castShadow = true;
        g.add(post);
      }
    }

    const ringGeo = trackGeo(new THREE.BoxGeometry(1.62, 0.12, 1.62));
    for (let y = 2.0; y < height; y += 2.2) {
      const bar1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.62, 0.12, 0.12)), runnerRedMat);
      bar1.position.set(0, y, -0.72);
      const bar2 = bar1.clone();
      bar2.position.set(0, y, 0.72);
      const bar3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.12, 1.62)), runnerRedMat);
      bar3.position.set(-0.72, y, 0);
      const bar4 = bar3.clone();
      bar4.position.set(0.72, y, 0);
      g.add(bar1, bar2, bar3, bar4);
    }
    const cap = new THREE.Mesh(ringGeo, runnerRedMat);
    cap.position.y = height;
    g.add(cap);

    // Side electrical box
    const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 1.3, 0.55)), runnerRedMat);
    box.position.set(0, 1.7, 0.85);
    box.castShadow = true;
    g.add(box);

    group.add(g);
  };

  /** Decorative orange rooftop flag waving softly in the breeze. */
  const addFlag = (x: number, floorY: number, z: number) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 3.2, 6)), darkMetalMat);
    pole.position.set(x, floorY + 1.6, z);
    group.add(pole);

    const flagGeo = trackGeo(new THREE.PlaneGeometry(1.25, 0.72, 3, 1));
    flagGeo.translate(0.625, 0, 0);
    const flag = new THREE.Mesh(flagGeo, flagOrangeMat);
    flag.position.set(x, floorY + 2.8, z);
    group.add(flag);
    animatedFlags.push(flag);
  };

  /** Decorative HVAC unit on rooftop sides (adds scale & realism). */
  const addHVAC = (x: number, floorY: number, z: number, w = 2.2, h = 1.4, d = 2.2) => {
    const unit = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), hvacMat);
    unit.position.set(x, floorY + h * 0.5, z);
    unit.castShadow = true;
    unit.receiveShadow = true;
    group.add(unit);

    const fan = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(Math.min(w, d) * 0.3, Math.min(w, d) * 0.3, 0.1, 12)), darkMetalMat);
    fan.position.set(x, floorY + h + 0.05, z);
    group.add(fan);

    world.addBox({
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minY: floorY,
      maxY: floorY + h,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
      kind: 'solid',
    });
  };

  /** Minimal overhead checkpoint arch marker. */
  const addCheckpointArch = (cp: CheckpointData, width = 9.5) => {
    const x = cp.spawnX;
    const y = cp.spawnY;
    const z = cp.spawnZ;
    const poleGeo = trackGeo(new THREE.BoxGeometry(0.18, 4.4, 0.18));
    for (const dir of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, whiteWallMat);
      pole.position.set(x + dir * (width * 0.5), y + 2.2, z);
      group.add(pole);
    }
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.2, 0.22, 0.22)), runnerRedMat);
    bar.position.set(x, y + 4.4, z);
    group.add(bar);
    world.checkpoints.push(cp);
  };

  /** Diagonal red cable accent spanning between two 3D points (like ref-2-rooftop.png). */
  const addCable = (a: THREE.Vector3, b: THREE.Vector3) => {
    const dir = new THREE.Vector3().subVectors(b, a);
    const len = dir.length();
    const geo = trackGeo(new THREE.CylinderGeometry(0.055, 0.055, len, 6));
    const mesh = new THREE.Mesh(geo, runnerRedMat);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    group.add(mesh);
  };

  // =========================================================================
  // SECTION 1: LAUNCH & MOVEMENT TUTORIAL (z = 4 to -46)
  // =========================================================================
  addRooftop(0, -9, 18, 26, 0);

  // Metal rooftop hatch grate right ahead of spawn (ref-2 nod)
  const hatch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.08, 3.0)), grateMat);
  hatch.position.set(-0.2, 0.04, -5.2);
  hatch.receiveShadow = true;
  group.add(hatch);

  // Iconic red lattice tower + soaring diagonal red cable
  addRedLatticeTower(-3.1, 0, -14.5, 10.5);
  addCable(new THREE.Vector3(-2.3, 8.6, -14.5), new THREE.Vector3(1.2, 1.4, -30.5));
  addFlag(7.4, 0, -20.5);
  addFlag(-7.4, 0, -20.5);

  // Vault tutorial box
  addVaultBox(0.5, 0, -10.8, 3.2, 1.05, 0.9, true);
  // Side HVAC clutter
  addHVAC(-6.8, 0, -7, 2.2, 1.3, 2.8);
  addHVAC(6.9, 0, -12, 2.4, 1.5, 2.2);

  // Launch ramp across short 5.5m gap
  addLaunchRamp(0.0, 0, -16.8, -21.8, 3.4, 1.15, 13.8);
  addEdgeStrip(0, 0, -21.6, 17.2, 0.7);

  // Rooftop 1B (Slide intro)
  addRooftop(0, -37, 15, 19, 0.4);
  addEdgeStrip(0, 0.4, -27.9, 14.2, 0.65);
  addSlideDuct(0, 0.4, -36.5, 8.8, 2.0, 1.22, 1.15);
  addEdgeStrip(0, 0.4, -46.1, 14.2, 0.7);

  world.hints.push(
    { id: 'h-vault', minX: -7, maxX: 7, minY: -1, maxY: 4, minZ: -11, maxZ: -1, hint: 'HOLD SHIFT TO SPRINT  ·  PRESS E NEAR RED BOX TO VAULT' },
    { id: 'h-jump', minX: -7, maxX: 7, minY: -1, maxY: 4, minZ: -21, maxZ: -12, hint: 'RUN UP THE RED RAMP & PRESS SPACE TO JUMP' },
    { id: 'h-slide', minX: -7, maxX: 7, minY: -1, maxY: 4, minZ: -36, maxZ: -28, hint: 'PRESS C OR CTRL WHILE SPRINTING TO SLIDE UNDER' }
  );

  // =========================================================================
  // SECTION 2: ROOFTOP JUMPS (z = -46 to -126)
  // =========================================================================
  addRooftop(0, -60.5, 14, 15, 1.0); // Gap 6.5m from -46.5 to -53
  addEdgeStrip(0, 1.0, -53.4, 13.2, 0.65);
  addEdgeStrip(0, 1.0, -67.6, 13.2, 0.75);
  addHVAC(-5.2, 1.0, -60, 2.0, 1.4, 2.4);
  addHVAC(5.2, 1.0, -62, 2.0, 1.2, 2.0);
  addFlag(6.2, 1.0, -66.8);

  addCheckpointArch({
    id: 1,
    name: '02 // ROOFTOP JUMPS',
    spawnX: 0,
    spawnY: 1.05,
    spawnZ: -55.5,
    yaw: 0,
    trigger: { id: 'cp-2', minX: -7, maxX: 7, minY: 0, maxY: 6, minZ: -59, maxZ: -52.5 },
  });

  // Gap 8.0m -> slight right offset rooftop 2B
  addRooftop(2.0, -83.5, 14, 15, 0.6);
  addEdgeStrip(2.0, 0.6, -76.4, 13.2, 0.65);
  addVaultBox(2.0, 0.6, -84.0, 3.0, 1.05, 0.85, true);

  // Narrow skybridge between buildings
  addRooftop(0.0, -97.5, 3.6, 13, 0.6, 2.2);
  addEdgeStrip(0, 0.6, -103.6, 3.4, 0.8);

  // Gap 7.2m -> Rooftop 2C
  addRooftop(0, -118.6, 16, 14.8, 1.2);
  addEdgeStrip(0, 1.2, -111.6, 15.2, 0.65);
  addEdgeStrip(0, 1.2, -125.6, 15.2, 0.7);
  addFlag(-6.8, 1.2, -112.6);

  // =========================================================================
  // SECTION 3: SLIDING CHALLENGE (z = -126 to -196)
  // =========================================================================
  addRooftop(0, -155.5, 14, 48, 1.2);
  addCheckpointArch({
    id: 2,
    name: '03 // SLIDE RUNWAY',
    spawnX: 0,
    spawnY: 1.25,
    spawnZ: -134.5,
    yaw: 0,
    trigger: { id: 'cp-3', minX: -7, maxX: 7, minY: 0, maxY: 6, minZ: -137, maxZ: -131 },
  });

  addSlideDuct(0, 1.2, -142.5, 10.2, 2.2, 1.2, 1.25);
  addSlideDuct(0, 1.2, -154.0, 10.2, 2.8, 1.2, 1.25);
  addSlideDuct(0, 1.2, -166.5, 10.2, 3.0, 1.18, 1.3);
  addHVAC(-5.5, 1.2, -148.0, 2.0, 1.6, 2.2);
  addHVAC(5.5, 1.2, -160.5, 2.0, 1.6, 2.2);
  addLaunchRamp(0, 1.2, -173.8, -179.0, 3.6, 1.0, 14.0);
  addEdgeStrip(0, 1.2, -179.1, 13.2, 0.7);

  // Post-slide landing roof (gap 7.0m -> -186.5)
  addRooftop(0, -193.5, 15, 14, 1.2);
  addEdgeStrip(0, 1.2, -186.9, 14.2, 0.65);

  // =========================================================================
  // SECTION 4: WALL RUN (z = -196 to -278)
  // =========================================================================
  addRooftop(0, -203.0, 14, 12, 1.2); // Ends at -209
  addEdgeStrip(0, 1.2, -208.6, 13.2, 0.75);

  addCheckpointArch({
    id: 3,
    name: '04 // WALL RUN',
    spawnX: 0,
    spawnY: 1.25,
    spawnZ: -201.0,
    yaw: 0,
    trigger: { id: 'cp-4', minX: -7, maxX: 7, minY: 0, maxY: 6, minZ: -204, maxZ: -198 },
  });

  world.hints.push(
    { id: 'h-wallrun', minX: -7, maxX: 7, minY: 0, maxY: 5, minZ: -210, maxZ: -200, hint: 'JUMP BESIDE THE RED WALL & HOLD W TO WALL-RUN  ·  SPACE TO WALL-JUMP' }
  );

  // Gap 4A: 17m gap bridged by RIGHT wall-run panel
  addWallRunPanel(3.4, -0.5, 5.4, -207.5, -227.5, -1);
  addFlag(4.8, 1.0, -226.5);

  // Mid landing pad (-226 to -242)
  addRooftop(0, -234.0, 11, 16, 1.0);
  addEdgeStrip(0, 1.0, -226.4, 10.4, 0.7);
  addEdgeStrip(0, 1.0, -241.6, 10.4, 0.7);

  // Gap 4B: 18m gap bridged by LEFT wall-run panel
  addWallRunPanel(-3.4, -0.5, 5.4, -240.5, -261.5, 1);
  addFlag(-4.8, 0.8, -260.0);

  // Wide landing rooftop (-260 to -278)
  addRooftop(0, -269.0, 16, 18, 0.8);
  addEdgeStrip(0, 0.8, -260.4, 15.2, 0.7);

  // =========================================================================
  // SECTION 5: PARKOUR COMBINATION (z = -278 to -358)
  // =========================================================================
  addRooftop(0, -290.5, 14, 25, 0.8); // Ends at -303
  addCheckpointArch({
    id: 4,
    name: '05 // FLOW COMBO',
    spawnX: 0,
    spawnY: 0.85,
    spawnZ: -281.5,
    yaw: 0,
    trigger: { id: 'cp-5', minX: -7, maxX: 7, minY: 0, maxY: 6, minZ: -284, maxZ: -278 },
  });

  // Vault -> Slide -> Launch Ramp
  addVaultBox(0, 0.8, -288.0, 3.4, 1.05, 0.85, true);
  addSlideDuct(0, 0.8, -295.5, 9.6, 2.0, 1.22, 1.15);
  addLaunchRamp(0, 0.8, -298.8, -303.0, 3.6, 1.0, 14.4);
  addEdgeStrip(0, 0.8, -302.6, 13.2, 0.7);

  // Gap 8.2m -> Rooftop 5B (-311.2 to -325.2)
  addRooftop(0, -318.2, 12, 14, 1.4);
  addEdgeStrip(0, 1.4, -311.6, 11.2, 0.7);
  addVaultBox(0, 1.4, -319.5, 3.0, 1.0, 0.8, true);

  // Gap 15.5m -> RIGHT wall-run panel (-324 to -342)
  addWallRunPanel(3.8, 0.0, 5.6, -323.5, -342.5, -1);

  // Rooftop 5C (-340.7 to -358.7)
  addRooftop(0, -349.7, 15, 18, 1.4);
  addEdgeStrip(0, 1.4, -341.1, 14.2, 0.7);
  addHVAC(-5.8, 1.4, -350.0, 2.0, 1.5, 2.6);
  addHVAC(5.8, 1.4, -352.0, 2.0, 1.5, 2.6);

  // =========================================================================
  // SECTION 6: FINAL SPRINT & FINISH (z = -358 to -438)
  // =========================================================================
  addCheckpointArch({
    id: 5,
    name: '06 // FINAL SPRINT',
    spawnX: 0,
    spawnY: 1.45,
    spawnZ: -361.0,
    yaw: 0,
    trigger: { id: 'cp-6', minX: -7, maxX: 7, minY: 0, maxY: 6, minZ: -364, maxZ: -358 },
  });
  addRooftop(0, -363.0, 14, 10, 1.4); // Ends -368
  addEdgeStrip(0, 1.4, -367.6, 13.2, 0.75);

  // Fast deck 6A (-375.5 to -389.5)
  addRooftop(0, -382.5, 13, 14, 1.8);
  addEdgeStrip(0, 1.8, -375.9, 12.2, 0.7);
  addLaunchRamp(0, 1.8, -384.4, -389.5, 3.8, 1.15, 14.8);

  // Fast deck 6B (-399 to -413) with slide gate
  addRooftop(0, -406.0, 13, 14, 2.0);
  addEdgeStrip(0, 2.0, -399.4, 12.2, 0.7);
  addSlideDuct(0, 2.0, -405.5, 9.8, 2.0, 1.24, 1.1);
  addEdgeStrip(0, 2.0, -412.6, 12.2, 0.8);

  // FINISH ROOFTOP (-420 to -444)
  addRooftop(0, -432.0, 20, 24, 2.0);
  addEdgeStrip(0, 2.0, -420.5, 19.2, 0.85);
  addRedLatticeTower(-7.0, 2.0, -430.0, 14.0);
  addRedLatticeTower(7.0, 2.0, -430.0, 14.0);
  addFlag(-8.5, 2.0, -422.5);
  addFlag(8.5, 2.0, -422.5);

  // Monumental red finish arch
  const archPostGeo = trackGeo(new THREE.BoxGeometry(0.9, 7.6, 0.9));
  const leftPost = new THREE.Mesh(archPostGeo, runnerRedMat);
  leftPost.position.set(-4.8, 2.0 + 3.8, COURSE_FINISH_Z);
  leftPost.castShadow = true;
  const rightPost = new THREE.Mesh(archPostGeo, runnerRedMat);
  rightPost.position.set(4.8, 2.0 + 3.8, COURSE_FINISH_Z);
  rightPost.castShadow = true;
  const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11.0, 1.1, 1.0)), runnerRedMat);
  topBar.position.set(0, 2.0 + 7.6, COURSE_FINISH_Z);
  topBar.castShadow = true;
  group.add(leftPost, rightPost, topBar);

  // Glowing rotating ring beacon inside finish gate
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff2b22, side: THREE.DoubleSide });
  disposables.push(beaconMat);
  const beaconRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(2.6, 0.14, 10, 32)), beaconMat);
  beaconRing.position.set(0, 4.9, COURSE_FINISH_Z);
  group.add(beaconRing);

  // Finish trigger volume
  world.finishTrigger = {
    id: 'finish',
    minX: -5.5,
    maxX: 5.5,
    minY: 1.0,
    maxY: 8.5,
    minZ: COURSE_FINISH_Z - 2.0,
    maxZ: COURSE_FINISH_Z + 2.0,
  };

  return {
    group,
    world,
    animatedFlags,
    beaconRing,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
