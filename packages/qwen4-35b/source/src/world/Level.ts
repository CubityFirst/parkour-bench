import * as THREE from 'three';
import { CollisionWorld } from './CollisionWorld';
import {
  makeRoofTexture,
  makeConcreteTexture,
  makeSignTexture,
  makeChevronTexture,
} from './ProceduralTextures';

/** A contextual hint zone triggered by the player's X position. */
export interface HintZone {
  minX: number;
  maxX: number;
  text: string;
}

export interface CheckpointDef {
  position: THREE.Vector3;
  yaw: number;
}

export interface LevelBuildResult {
  group: THREE.Group;
  spawn: CheckpointDef;
  checkpoints: CheckpointDef[];
  hints: HintZone[];
  /** AABB the player must cross to finish the level. */
  finishZone: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    minZ: number;
    maxZ: number;
  };
  killY: number;
}

interface BuildingOpts {
  parapet?: Array<'n' | 's' | 'e' | 'w'>;
}

const SPAWN_YAW = -Math.PI / 2; // facing +X

/**
 * Builds the complete rooftop parkour level:
 *
 *  Section 1  Movement tutorial (start roof, vault unit, first gap)
 *  Section 2  Rooftop jumps across three buildings
 *  Section 3  Slide challenge under full-width vent barriers
 *  Section 4  The wall-run gap along a tall red slab
 *  Section 5  Combination: bridge vault, jumps, pipe slide
 *  Section 6  Final sprint to the red finish gate
 *
 * All geometry is procedural; red elements mark the intended route.
 */
export function buildLevel(world: CollisionWorld): LevelBuildResult {
  const group = new THREE.Group();
  group.name = 'level';

  // ------------------------------------------------------------ materials
  const matRed = new THREE.MeshLambertMaterial({
    color: 0xd6281e,
    emissive: 0x380905,
  });
  const matRedDark = new THREE.MeshLambertMaterial({ color: 0xb31f17 });
  const matGray = new THREE.MeshLambertMaterial({ color: 0xb9bec4 });
  const matDark = new THREE.MeshLambertMaterial({ color: 0x666d73 });
  const matParapet = new THREE.MeshLambertMaterial({ color: 0xe6eaee });
  const matWhite = new THREE.MeshLambertMaterial({ color: 0xf1f3f5 });
  const matOrange = new THREE.MeshLambertMaterial({
    color: 0xf28c28,
    side: THREE.DoubleSide,
  });
  const chevronTex = makeChevronTexture();
  const matChevron = new THREE.MeshLambertMaterial({ map: chevronTex });

  const boxGeo = new THREE.BoxGeometry(1, 1, 1);

  /**
   * Core helper: an axis-aligned box defined by its horizontal center,
   * top height and size. Adds a mesh and (optionally) a collider.
   */
  function solid(
    cx: number,
    topY: number,
    cz: number,
    w: number,
    h: number,
    d: number,
    material: THREE.Material | THREE.Material[],
    opts: {
      collider?: boolean;
      wallRunnable?: boolean;
      vaultable?: boolean;
      castShadow?: boolean;
      receiveShadow?: boolean;
      tag?: string;
    } = {}
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(boxGeo, material);
    mesh.scale.set(w, h, d);
    mesh.position.set(cx, topY - h / 2, cz);
    mesh.castShadow = opts.castShadow ?? true;
    mesh.receiveShadow = opts.receiveShadow ?? true;
    group.add(mesh);
    if (opts.collider !== false) {
      world.add(
        cx - w / 2,
        topY - h,
        cz - d / 2,
        cx + w / 2,
        topY,
        cz + d / 2,
        {
          wallRunnable: opts.wallRunnable ?? false,
          vaultable: opts.vaultable ?? false,
          tag: opts.tag,
        }
      );
    }
    return mesh;
  }

  /** Flat decal plane lying on a rooftop. */
  function decal(
    cx: number,
    y: number,
    cz: number,
    w: number,
    d: number,
    material: THREE.Material
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.set(cx, y, cz);
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  // ----------------------------------------------------------- buildings
  /**
   * A rooftop building: solid box from 34 m below its roof up to `topY`,
   * white roof surface, concrete sides, optional parapets.
   */
  function building(
    cx: number,
    cz: number,
    w: number,
    d: number,
    topY: number,
    opts: BuildingOpts = {}
  ): void {
    const h = 34;
    const sideTex = makeConcreteTexture(Math.max(2, Math.round(w / 9)), 4);
    const matSide = new THREE.MeshLambertMaterial({ map: sideTex });
    const roofTex = makeRoofTexture(Math.max(1, Math.round(w / 4)), Math.max(1, Math.round(d / 4)));
    const matRoof = new THREE.MeshLambertMaterial({ map: roofTex });

    // material order for BoxGeometry: +x, -x, +y (top), -y, +z, -z
    const mats = [matSide, matSide, matRoof, matSide, matSide, matSide];
    solid(cx, topY, cz, w, h, d, mats, {
      wallRunnable: true,
      tag: 'building',
    });

    // parapets
    const pH = 0.5;
    const pT = 0.35;
    if (opts.parapet) {
      for (const side of opts.parapet) {
        if (side === 'n' || side === 's') {
          const z = side === 'n' ? cz + d / 2 - pT / 2 : cz - d / 2 + pT / 2;
          solid(cx, topY + pH, z, w - pT * 2, pH, pT, matParapet, {});
        } else {
          const x = side === 'e' ? cx + w / 2 - pT / 2 : cx - w / 2 + pT / 2;
          solid(x, topY + pH, cz, pT, pH, d - pT * 2, matParapet, {});
        }
      }
    }
  }

  // ---------------------------------------------------------------- props

  /** Grey air-conditioning unit with a fan — a classic vault obstacle. */
  function acUnit(x: number, z: number, roofY: number, w = 1.4, d = 1.0, h = 0.85): void {
    solid(x, roofY + h, z, w, h, d, matGray, { vaultable: true, tag: 'vault' });
    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, 0.06, 20),
      matDark
    );
    fan.position.set(x, roofY + h + 0.03, z);
    fan.castShadow = true;
    group.add(fan);
    // red stripe on the side (runner vision accent)
    solid(x, roofY + h * 0.72, z + d / 2 + 0.011, w * 0.9, 0.12, 0.02, matRed, {
      collider: false,
    });
  }

  /** Red ventilation duct — vaultable. */
  function redDuct(x: number, z: number, roofY: number, w = 1.3, d = 1.3, h = 1.05): void {
    solid(x, roofY + h, z, w, h, d, matRed, { vaultable: true, tag: 'vault' });
    solid(x, roofY + h + 0.06, z, w + 0.08, 0.12, d + 0.08, matRedDark, {
      collider: false,
    });
  }

  /** Red ventilation stack (cylinder) — taller, manual vault only. */
  function redStack(x: number, z: number, roofY: number): void {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 1.6, 14), matRed);
    mesh.position.set(x, roofY + 0.8, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.14, 14), matRedDark);
    cap.position.set(x, roofY + 1.66, z);
    cap.castShadow = true;
    group.add(cap);
    world.add(x - 0.55, roofY, z - 0.55, x + 0.55, roofY + 1.72, z + 0.55, {
      vaultable: true,
    });
  }

  /** Small orange flag on a pole (decorative, echoes the reference art). */
  function flag(x: number, z: number, baseY: number, h = 2.3): void {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, h, 8), matWhite);
    pole.position.set(x, baseY + h / 2, z);
    pole.castShadow = true;
    group.add(pole);
    const cloth = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.6), matOrange);
    cloth.position.set(x + 0.5, baseY + h - 0.4, z);
    group.add(cloth);
  }

  /** Red flat stripe marking a jump edge. */
  function edgeStripe(x: number, z: number, roofY: number): void {
    decal(x, roofY + 0.025, z, 0.28, 1.9, matRed);
  }

  /** Red chevron decal pointing +X (landing / direction cue). */
  function landingChevron(x: number, z: number, roofY: number): void {
    decal(x, roofY + 0.025, z, 1.5, 0.75, matChevron);
  }

  /** Red standing sign with white text, facing -X (toward oncoming runners). */
  function sign(x: number, z: number, roofY: number, lines: string[], w = 2.4): void {
    const h = 0.95;
    const panelY = roofY + 1.75;
    // posts
    solid(x, roofY + 1.35, z - w / 2 + 0.12, 0.09, 1.35, 0.09, matDark, { collider: false });
    solid(x, roofY + 1.35, z + w / 2 - 0.12, 0.09, 1.35, 0.09, matDark, { collider: false });
    // frame
    solid(x, panelY + h / 2, z, 0.07, h + 0.12, w + 0.12, matRedDark, { collider: false });
    // faces (front and back so the sign reads from both sides)
    const tex = makeSignTexture(lines);
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    front.rotation.y = -Math.PI / 2;
    front.position.set(x - 0.045, panelY, z);
    group.add(front);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    back.rotation.y = Math.PI / 2;
    back.position.set(x + 0.045, panelY, z);
    group.add(back);
  }

  // =====================================================================
  //  SECTION 1 — Movement tutorial
  // =====================================================================
  // Start roof A (x -18..18, z -13..13, top 30)
  building(0, 0, 36, 26, 30, { parapet: ['w', 'n', 's'] });
  acUnit(2, 0, 30); // first vault obstacle, right on the route line
  redDuct(-5, 5.5, 30, 1.2, 1.2, 1.1); // optional second vault target
  redStack(-8, -8, 30);
  flag(-16.5, 11.5, 30);
  sign(15.2, 4.6, 30, ['JUMP →']);
  edgeStripe(17.3, 0, 30);
  // start pad decal
  decal(-10, 30.03, 0, 2.2, 2.2, matRed);
  decal(-10, 30.045, 0, 1.7, 1.7, matWhite);

  // =====================================================================
  //  SECTION 2 — Rooftop jumps
  // =====================================================================
  // Gap A→B: 18 → 23.75 (5.75 m), same height
  building(30.75, 0, 14, 18, 30);
  edgeStripe(24.7, 0, 30);
  landingChevron(27, 0, 30);
  acUnit(34.5, -5.5, 30, 1.2, 0.9, 0.8);

  // Gap B→C: 38 → 44.5 (6.5 m), C is 1 m lower
  building(50.5, 0, 13, 16, 29);
  edgeStripe(37.3, 0, 30);
  edgeStripe(44.7, 0, 29);
  landingChevron(47, 0, 29);

  // Gap C→D: 57 → 62.5 (5.5 m), D is 1.5 m lower — checkpoint 1 lands here
  building(69.5, -2, 13, 20, 27.5, { parapet: ['s'] });
  edgeStripe(56.3, 0, 29);
  edgeStripe(62.7, -2, 27.5);
  redStack(72.5, 4.5, 27.5);

  // =====================================================================
  //  SECTION 3 — Slide challenge
  // =====================================================================
  // Gap D→E: 76 → 79 (3 m hop)
  // E: long slide roof (x 79..112, z -10..6, top 27.5)
  building(95.5, -2, 33, 16, 27.5, { parapet: ['n', 's'] });
  edgeStripe(75.3, -2, 27.5);
  edgeStripe(79.7, -2, 27.5);
  flag(80.5, 5, 27.5);
  sign(80.8, 3.4, 27.5, ['SLIDE →']);

  /**
   * Full-width slide barrier: two side pillars plus a beam whose underside
   * sits 1.15 m above the roof — too low to walk, perfect for a slide.
   */
  function slideBarrier(x: number, roofY: number, zMin: number, zMax: number): void {
    const w = zMax - zMin;
    const cz = (zMin + zMax) / 2;
    // pillars
    solid(x, roofY + 2.6, zMin + 0.25, 0.45, 2.6, 0.5, matGray, {});
    solid(x, roofY + 2.6, zMax - 0.25, 0.45, 2.6, 0.5, matGray, {});
    // hanging beam with red underside — the slide target
    solid(x, roofY + 2.6, cz, 0.55, 2.6 - 1.15, w - 0.6, matWhite, {});
    solid(x, roofY + 1.15 + 0.09, cz, 0.6, 0.18, w - 0.6, matRed, { collider: false });
    // approach stripe
    decal(x - 1.6, roofY + 0.025, cz, 1.1, 2.2, matRed);
  }
  slideBarrier(85, 27.5, -10, 6);
  slideBarrier(92, 27.5, -10, 6);
  slideBarrier(99, 27.5, -10, 6);
  acUnit(106, 3.5, 27.5, 1.2, 0.9, 0.8);

  // Gap E→F: 112 → 117 (5 m)
  edgeStripe(111.3, -2, 27.5);

  // =====================================================================
  //  SECTION 4 — Wall run
  // =====================================================================
  // F: staging roof (x 117..126, z -10..6, top 27) — checkpoint 2.
  // No parapet on the north edge: that side is the launch lane.
  building(121.5, -2, 9, 16, 27);
  edgeStripe(117.7, -2, 27.5);
  sign(122.4, 2.6, 27, ['WALL RUN', 'SPACE to leap']);
  // floor stripes marking the launch lane along the wall side
  edgeStripe(125.2, -6.4, 27);
  edgeStripe(125.2, -8.4, 27);

  /**
   * The tall red slab running along the north side of the 14 m gap.
   * It starts exactly at F's east edge (so its west face never blocks the
   * run-up on the roof) and ends inside G's corner (so the wall-run exit
   * always drops onto the landing roof). Its south face (z = -9.4) is the
   * wall-run surface: sprint off the edge, steer into the face, run.
   */
  (function wallRunSlab() {
    const x0 = 126;
    const x1 = 140.3;
    const zFace = -9.4;
    const zBack = -13.8;
    const topY = 34.5;
    const bottomY = 2;
    const w = x1 - x0;
    const d = zFace - zBack;
    const cz = (zFace + zBack) / 2;
    const h = topY - bottomY;

    const sideTex = makeConcreteTexture(3, 4);
    const matSide = new THREE.MeshLambertMaterial({ map: sideTex });
    const mats = [matSide, matSide, matSide, matSide, matRed, matSide]; // +z face is red
    solid((x0 + x1) / 2, topY, cz, w, h, d, mats, { wallRunnable: true, tag: 'wallrun' });

    // white coping on top
    solid((x0 + x1) / 2, topY + 0.18, cz, w + 0.2, 0.18, d + 0.2, matParapet, {
      collider: false,
    });
    // chevrons on the run face, pointing +X
    for (const cx of [128.5, 132, 135.5]) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.85), matChevron);
      m.position.set(cx, 30.2, zFace + 0.02);
      group.add(m);
    }
    // big arrow near the end of the wall pointing at the landing roof
    const endArrow = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), matChevron);
    endArrow.position.set(138.5, 29, zFace + 0.02);
    group.add(endArrow);
  })();

  // G: landing roof after the wall run (x 140..156, z -10..6, top 27.5)
  // (27.75 so the bridge deck at 28 is a smooth 0.25 m step-up)
  building(148, -2, 16, 16, 27.75, { parapet: ['n', 's'] });
  landingChevron(143, -7.5, 27.75);
  redDuct(149.5, 2.5, 27.75);
  acUnit(145.5, 4, 27.75, 1.2, 0.9, 0.8);
  flag(154.5, -8.5, 27.75);

  // =====================================================================
  //  SECTION 5 — Parkour combination
  // =====================================================================
  // Narrow bridge from G (top 28) with railings and a vault duct
  (function bridge() {
    const topY = 28;
    // slab (overlaps G by 2 m for a clean connection)
    solid(160.25, topY, -2, 12.5, 0.5, 2.6, matWhite, { tag: 'bridge' });
    // railings
    solid(161, topY + 1.1, -3.24, 10, 1.1, 0.12, matParapet, {});
    solid(161, topY + 1.1, -0.76, 10, 1.1, 0.12, matParapet, {});
    // red vault duct blocking the middle of the bridge
    solid(159.5, topY + 1.05, -2, 0.7, 1.05, 2.6, matRed, { vaultable: true, tag: 'vault' });
    decal(157.6, topY + 0.025, -2, 1.0, 1.6, matRed);
  })();
  edgeStripe(166.2, -2, 28);

  // Gap bridge→H: 166.5 → 170 (3.5 m), H is 0.5 m higher
  // H: small rest roof (x 170..178, z -6..2, top 28.5)
  building(174, -2, 8, 8, 28.5);
  redDuct(176.2, 0.6, 28.5, 1.0, 1.0, 0.95);
  edgeStripe(170.7, -2, 28.5);
  edgeStripe(177.3, -2, 28.5);

  // Gap H→I: 178 → 182 (4 m), I is 0.5 m higher
  // I: pipe-slide roof (x 182..194, z -9..5, top 29) — checkpoint 3
  building(188, -2, 12, 14, 29, { parapet: ['n', 's'] });
  edgeStripe(182.7, -2, 29);
  landingChevron(184.8, -2, 29);

  /** Pipe gantry: full-width beam 1.2 m above the roof — slide under it. */
  (function pipeGantry() {
    const roofY = 29;
    const x = 186.6;
    solid(x, roofY + 2.4, -8.6, 0.4, 2.4, 0.4, matGray, {});
    solid(x, roofY + 2.4, 4.6, 0.4, 2.4, 0.4, matGray, {});
    solid(x, roofY + 2.4, -2, 0.6, 1.2, 13.6, matWhite, {}); // beam: 1.2 m clearance
    // red pipes embedded in the beam underside (visual, above slide height)
    for (const px of [-0.16, 0.16]) {
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 13.4, 10),
        matRed
      );
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(x + px, roofY + 1.3, -2);
      pipe.castShadow = true;
      group.add(pipe);
    }
    decal(x - 1.7, roofY + 0.025, -2, 1.1, 2.2, matRed);
  })();

  // Gap I→J: 194 → 197 (3 m), J is 0.5 m higher
  // J: small hop roof (x 197..204, z -6..2, top 29.5)
  building(200.5, -2, 7, 8, 29.5);
  edgeStripe(194.7, -2, 29);
  edgeStripe(197.7, -2, 29.5);
  landingChevron(199, -2, 29.5);

  // =====================================================================
  //  SECTION 6 — Final sprint
  // =====================================================================
  // Gap J→K: 204 → 208 (4 m), K is 0.5 m higher
  // K: finish roof (x 208..223, z -9..5, top 30)
  building(215.5, -2, 15, 14, 30);
  edgeStripe(204.7, -2, 29.5);
  edgeStripe(208.7, -2, 30);

  // red runner stripe leading to the gate
  decal(210.9, 30.03, -2, 4.6, 2.0, matRed);

  // finish gate
  (function finishGate() {
    const x = 213;
    const roofY = 30;
    solid(x, roofY + 3.8, -5.4, 0.5, 3.8, 0.5, matRed, {});
    solid(x, roofY + 3.8, 1.4, 0.5, 3.8, 0.5, matRed, {});
    solid(x, roofY + 3.8, -2, 0.45, 0.7, 7.3, matRedDark, {});
    // FINISH banner facing the runner (-X)
    const tex = makeSignTexture(['FINISH']);
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.05), mat);
    banner.rotation.y = -Math.PI / 2;
    banner.position.set(x - 0.26, roofY + 2.9, -2);
    group.add(banner);
  })();
  flag(221.5, 3.6, 30);
  flag(221.5, -7.6, 30);
  landingChevron(210, -2, 30);

  // =====================================================================
  //  Data: spawn, checkpoints, hints, finish trigger
  // =====================================================================
  const spawn: CheckpointDef = {
    position: new THREE.Vector3(-10, 30, 0),
    yaw: SPAWN_YAW,
  };

  const checkpoints: CheckpointDef[] = [
    { position: new THREE.Vector3(65, 27.5, -2), yaw: SPAWN_YAW }, // after section 2
    { position: new THREE.Vector3(118.5, 27, -2), yaw: SPAWN_YAW }, // before wall run
    { position: new THREE.Vector3(184.4, 29, -2), yaw: SPAWN_YAW }, // section 6 start
  ];

  const hints: HintZone[] = [
    { minX: -20, maxX: -7, text: 'W A S D move · SHIFT sprint · SPACE jump' },
    { minX: -1, maxX: 5.5, text: 'Vault the unit — press E or just sprint into it' },
    { minX: 12, maxX: 19, text: 'Sprint and JUMP the gap — red marks the edge' },
    { minX: 40, maxX: 46, text: 'Keep your momentum between rooftops' },
    { minX: 76, maxX: 84, text: 'Hold CTRL / C to SLIDE under the vents' },
    { minX: 112, maxX: 122, text: 'Wall-run along the red wall — SPACE to leap off' },
    { minX: 153, maxX: 158.5, text: 'Vault the duct on the bridge' },
    { minX: 181, maxX: 186, text: 'SLIDE under the pipes' },
    { minX: 195, maxX: 207, text: 'Final sprint — hit the red gate!' },
  ];

  const finishZone = {
    minX: 212.3,
    maxX: 213.9,
    minY: 29.5,
    maxY: 34.5,
    minZ: -6.5,
    maxZ: 2.5,
  };

  return { group, spawn, checkpoints, hints, finishZone, killY: 12 };
}