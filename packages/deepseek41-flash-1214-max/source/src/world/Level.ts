import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  OctahedronGeometry,
  PlaneGeometry,
  Scene,
  SphereGeometry,
  TorusGeometry,
} from 'three';
import type { CollisionWorld } from './CollisionWorld';
import {
  BARRIERS,
  CHECKPOINTS,
  DUCTS,
  FINISH_LINE_Z,
  HINT_ZONES,
  ROOFS,
  ROOF_BY_ID,
  SECTION_BY_NUMBER,
  WALL_RUN_WALLS,
  type BarrierDef,
  type DuctDef,
  type RoofDef,
  type WallRunDef,
} from './LevelData';
import {
  createChevronTexture,
  createFinishBannerTexture,
  createFinishLineTexture,
  createFloorDecalTexture,
  createSectionSignTexture,
  type MaterialLibrary,
} from './Materials';

interface SignDef {
  id: string;
  roof: string;
  x: number;
  z: number;
  width: number;
  code: string;
  title: string;
  subtitle: string;
}

/**
 * Builds the authored rooftop parkour level: hero buildings, obstacles,
 * Runner Vision markings, signage and the finish arch.
 */
export class Level {
  readonly group = new Group();

  private finishDiamond: Mesh | null = null;
  private finishDiamondMat: MeshStandardMaterial | null = null;
  private finishDiamondBaseY = 56.4 + 8.6;
  private finishBeams: MeshBasicMaterial[] = [];

  private readonly decalMeshes: Mesh[] = [];
  private chevronMat: MeshBasicMaterial | null = null;

  // Batched into InstancedMeshes at the end of construction to keep draw calls low.
  private readonly roofStrips: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
  private readonly ductRibs: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }> = [];
  private readonly railingPosts: Array<{ x: number; y: number; z: number }> = [];
  private readonly drainPipes: Array<{ x: number; y: number; z: number }> = [];
  private readonly drainCollars: Array<{ x: number; y: number; z: number }> = [];
  private readonly drainBrackets: Array<{ x: number; y: number; z: number }> = [];
  private readonly chevrons: Array<{ x: number; y: number; z: number; w: number }> = [];

  constructor(
    scene: Scene,
    private readonly world: CollisionWorld,
    private readonly mats: MaterialLibrary,
  ) {
    this.group.name = 'playable-level';
    scene.add(this.group);

    this.buildRoofs();
    this.buildDucts();
    this.buildBarriers();
    this.buildWallRunWalls();
    this.buildRailings();
    this.buildRooftopDetails();
    this.buildSigns();
    this.buildFloorMarkings();
    this.buildFinishArch();
    this.buildInstancedDetails();
  }

  // ---------------------------------------------------------------------------
  // Buildings & roof surfaces
  // ---------------------------------------------------------------------------

  private buildRoofs(): void {
    for (const roof of ROOFS) {
      const w = roof.x1 - roof.x0;
      const d = roof.z1 - roof.z0;
      const cx = (roof.x0 + roof.x1) / 2;
      const cz = (roof.z0 + roof.z1) / 2;
      const bodyH = roof.top - 0.35;

      // Single-material body + white fascia slab + textured roof plane = 3 draw calls per building
      // instead of a 6-material box (keeps the scene light on integrated GPUs).
      const facade = this.mats.createFacadeMaterial('white', Math.max(w, d), bodyH);
      const body = new Mesh(new BoxGeometry(w, bodyH, d), facade);
      body.position.set(cx, bodyH / 2, cz);
      body.castShadow = true;
      body.receiveShadow = true;
      this.group.add(body);

      const slab = new Mesh(new BoxGeometry(w + 0.26, 0.35, d + 0.26), this.mats.whiteTrimMat);
      slab.position.set(cx, roof.top - 0.175, cz);
      slab.castShadow = true;
      slab.receiveShadow = true;
      this.group.add(slab);

      const roofMat = this.mats.createRoofMaterial(w + 0.26, d + 0.26);
      const roofTop = new Mesh(new PlaneGeometry(w + 0.26, d + 0.26), roofMat);
      roofTop.rotation.x = -Math.PI / 2;
      roofTop.position.set(cx, roof.top + 0.003, cz);
      roofTop.receiveShadow = true;
      this.group.add(roofTop);

      this.world.addBox({
        id: `roof-${roof.id}`,
        kind: 'roof',
        minX: roof.x0,
        maxX: roof.x1,
        minY: 0,
        maxY: roof.top,
        minZ: roof.z0,
        maxZ: roof.z1,
      });

      // Red edge strips: subtle Runner Vision cue at every jump edge (batched later).
      const stripWidth = Math.max(1.2, w - 0.7);
      for (const z of [roof.z0 + 0.17, roof.z1 - 0.17]) {
        this.roofStrips.push({ x: cx, y: roof.top + 0.018, z, sx: stripWidth, sy: 0.022, sz: 0.2 });
      }
    }
  }

  // ---------------------------------------------------------------------------
  // Overhead ducts (slide)
  // ---------------------------------------------------------------------------

  private buildDucts(): void {
    for (const d of DUCTS) {
      this.addDuct(d);
    }
  }

  private addDuct(d: DuctDef): void {
    const z0 = d.zCenter - d.depth / 2;
    const z1 = d.zCenter + d.depth / 2;
    const w = d.x1 - d.x0;
    const cx = (d.x0 + d.x1) / 2;
    const bottom = d.roofTop + d.clearance;
    const h = d.thickness;
    const top = bottom + h;
    const cy = bottom + h / 2;

    this.world.addBox({
      id: d.id,
      kind: 'duct',
      minX: d.x0,
      maxX: d.x1,
      minY: bottom,
      maxY: top,
      minZ: z0,
      maxZ: z1,
    });

    // Main red duct body + brighter underside plate for the slide view
    const body = new Mesh(new BoxGeometry(w, h, d.depth), this.mats.redPanelMat);
    body.position.set(cx, cy, d.zCenter);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const underside = new Mesh(new PlaneGeometry(w - 0.04, d.depth - 0.04), this.mats.ductBottomMat);
    underside.rotation.x = Math.PI / 2;
    underside.position.set(cx, bottom - 0.004, d.zCenter);
    this.group.add(underside);

    // Underside ribs give a sense of speed while sliding beneath the duct (batched later)
    for (const offset of [-0.34, 0, 0.34]) {
      this.ductRibs.push({
        x: cx,
        y: bottom - 0.024,
        z: d.zCenter + offset * d.depth,
        sx: w - 0.12,
        sy: 0.045,
        sz: 0.13,
      });
    }

    // Flanges around both openings
    for (const z of [z0 - 0.07, z1 + 0.07]) {
      const flange = new Mesh(new BoxGeometry(w + 0.18, h + 0.12, 0.14), this.mats.redDarkMat);
      flange.position.set(cx, cy, z);
      flange.castShadow = true;
      this.group.add(flange);
    }
    for (const x of [d.x0 - 0.07, d.x1 + 0.07]) {
      const side = new Mesh(new BoxGeometry(0.14, h + 0.12, d.depth + 0.14), this.mats.redDarkMat);
      side.position.set(x, cy, d.zCenter);
      side.castShadow = true;
      this.group.add(side);
    }

    // Printed clearance panel facing the approaching player
    const labelMat = this.mats.createDuctFrontMaterial(d.label);
    const label = new Mesh(new PlaneGeometry(Math.max(0.5, w - 0.34), h - 0.14), labelMat);
    label.position.set(cx, cy, z1 + 0.145);
    this.group.add(label);

    // Top pipe + clamps
    const pipe = new Mesh(new CylinderGeometry(0.13, 0.13, w * 0.86, 10), this.mats.redMat);
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(cx, top + 0.24, d.zCenter);
    pipe.castShadow = true;
    this.group.add(pipe);
    for (const offset of [-0.28, 0.28]) {
      const clamp = new Mesh(new BoxGeometry(0.16, 0.34, 0.36), this.mats.darkSteelMat);
      clamp.position.set(cx + offset * w, top + 0.11, d.zCenter);
      this.group.add(clamp);
    }

    // Visual support legs just outside the duct footprint (wide enough to slide through)
    for (const x of [d.x0 - 0.14, d.x1 + 0.14]) {
      const legH = top + 0.1 - d.roofTop;
      const leg = new Mesh(new BoxGeometry(0.13, legH, 0.15), this.mats.redDarkMat);
      leg.position.set(x, d.roofTop + legH / 2, d.zCenter);
      leg.castShadow = true;
      this.group.add(leg);
      const foot = new Mesh(new BoxGeometry(0.34, 0.08, 0.34), this.mats.inkMat);
      foot.position.set(x, d.roofTop + 0.04, d.zCenter);
      this.group.add(foot);
    }
  }

  // ---------------------------------------------------------------------------
  // Vault barriers
  // ---------------------------------------------------------------------------

  private buildBarriers(): void {
    for (const b of BARRIERS) {
      this.addBarrier(b);
    }
  }

  private addBarrier(b: BarrierDef): void {
    const w = b.x1 - b.x0;
    const d = b.z1 - b.z0;
    const h = b.height;
    const cx = (b.x0 + b.x1) / 2;
    const cz = (b.z0 + b.z1) / 2;

    this.world.addBox({
      id: b.id,
      kind: 'obstacle',
      minX: b.x0,
      maxX: b.x1,
      minY: b.roofTop,
      maxY: b.roofTop + h,
      minZ: b.z0,
      maxZ: b.z1,
      vaultable: true,
    });

    const body = new Mesh(new BoxGeometry(w, h, d), this.mats.redPanelMat);
    body.position.set(cx, b.roofTop + h / 2, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const cap = new Mesh(new BoxGeometry(w + 0.08, 0.055, d + 0.1), this.mats.redDarkMat);
    cap.position.set(cx, b.roofTop + h - 0.02, cz);
    cap.castShadow = true;
    this.group.add(cap);

    for (const x of [b.x0 + 0.22, b.x1 - 0.22]) {
      const foot = new Mesh(new BoxGeometry(0.3, 0.1, d + 0.24), this.mats.darkSteelMat);
      foot.position.set(x, b.roofTop + 0.05, cz);
      this.group.add(foot);
    }

    const tex = createFloorDecalTexture(`${b.label} [E]`, {
      color: '#ffffff',
      chevrons: false,
      anisotropy: this.mats.anisotropy,
    });
    const face = new Mesh(
      new PlaneGeometry(w * 0.66, (w * 0.66 * 320) / 1024),
      this.mats.createUnlitDecalMaterial(tex),
    );
    face.position.set(cx, b.roofTop + h * 0.55, b.z1 + 0.011);
    this.group.add(face);
  }

  // ---------------------------------------------------------------------------
  // Wall-run walls
  // ---------------------------------------------------------------------------

  private buildWallRunWalls(): void {
    for (const def of WALL_RUN_WALLS) {
      this.addWallRunWall(def);
    }
  }

  private addWallRunWall(def: WallRunDef): void {
    const w = def.x1 - def.x0;
    const h = def.y1 - def.y0;
    const len = def.z1 - def.z0;
    const cx = (def.x0 + def.x1) / 2;
    const cy = (def.y0 + def.y1) / 2;
    const cz = (def.z0 + def.z1) / 2;
    const isRightRun = def.runSide === 'right';

    this.world.addBox({
      id: def.id,
      kind: 'wallrun',
      minX: def.x0,
      maxX: def.x1,
      minY: def.y0,
      maxY: def.y1,
      minZ: def.z0,
      maxZ: def.z1,
      wallRun: true,
    });

    const body = new Mesh(new BoxGeometry(w, h, len), this.mats.redDarkMat);
    body.position.set(cx, cy, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    // Graphic wall face with directional chevrons
    const faceMat = this.mats.createWallRunMaterial(!isRightRun, len, h);
    const face = new Mesh(new PlaneGeometry(len, h), faceMat);
    if (isRightRun) {
      face.rotation.y = -Math.PI / 2;
      face.position.set(def.x0 - 0.012, cy, cz);
    } else {
      face.rotation.y = Math.PI / 2;
      face.position.set(def.x1 + 0.012, cy, cz);
    }
    this.group.add(face);

    // Red steel scaffold on the outer face
    const outerX = isRightRun ? def.x1 + 0.15 : def.x0 - 0.15;
    for (const frac of [0.06, 0.5, 0.94]) {
      const beam = new Mesh(new BoxGeometry(0.26, 0.26, len + 0.24), this.mats.redDarkMat);
      beam.position.set(outerX, def.y0 + h * frac, cz);
      beam.castShadow = true;
      this.group.add(beam);
    }
    for (const z of [def.z0 + 0.25, cz, def.z1 - 0.25]) {
      const strut = new Mesh(new BoxGeometry(0.22, h, 0.26), this.mats.redDarkMat);
      strut.position.set(outerX, cy, z);
      strut.castShadow = true;
      this.group.add(strut);
    }

    // Dark cap + entry base strips
    const cap = new Mesh(new BoxGeometry(w + 0.25, 0.22, len + 0.2), this.mats.inkMat);
    cap.position.set(cx, def.y1 + 0.11, cz);
    this.group.add(cap);

    for (const z of [def.z0 - 0.05, def.z1 + 0.05]) {
      const end = new Mesh(new BoxGeometry(w + 0.16, h + 0.1, 0.14), this.mats.redPanelMat);
      end.position.set(cx, cy, z);
      end.castShadow = true;
      this.group.add(end);
    }
  }

  // ---------------------------------------------------------------------------
  // Rooftop railings (solid but placed off the main running lines)
  // ---------------------------------------------------------------------------

  private buildRailings(): void {
    const start = ROOF_BY_ID.start;
    this.addRailing(start, 'left', -11.5, 12.5);

    const s2c = ROOF_BY_ID.s2c;
    this.addRailing(s2c, 'left', -56.2, -48.1);

    const s2d = ROOF_BY_ID.s2d;
    this.addRailing(s2d, 'left', -70.9, -63.0);

    const s4b = ROOF_BY_ID.s4b;
    this.addRailing(s4b, 'left', -142.9, -133.8);

    const finish = ROOF_BY_ID.finish;
    this.addRailing(finish, 'left', -269.2, -255.7);
    this.addRailing(finish, 'right', -269.2, -255.7);
  }

  private addRailing(roof: RoofDef, edge: 'left' | 'right', zStart: number, zEnd: number): void {
    const isLeft = edge === 'left';
    const railX = isLeft ? roof.x0 + 0.14 : roof.x1 - 0.14;
    const midZ = (zStart + zEnd) / 2;
    const len = zEnd - zStart;

    this.world.addBox({
      id: `rail-${roof.id}-${edge}`,
      kind: 'railing',
      minX: isLeft ? roof.x0 - 0.05 : roof.x1 - 0.2,
      maxX: isLeft ? roof.x0 + 0.2 : roof.x1 + 0.05,
      minY: roof.top,
      maxY: roof.top + 1.05,
      minZ: zStart,
      maxZ: zEnd,
    });

    const topRail = new Mesh(new BoxGeometry(0.085, 0.075, len), this.mats.steelMat);
    topRail.position.set(railX, roof.top + 1.05, midZ);
    topRail.castShadow = true;
    this.group.add(topRail);

    const bottomRail = new Mesh(new BoxGeometry(0.055, 0.055, len), this.mats.steelMat);
    bottomRail.position.set(railX, roof.top + 0.16, midZ);
    this.group.add(bottomRail);

    const glass = new Mesh(new BoxGeometry(0.03, 0.8, Math.max(0.2, len - 0.1)), this.mats.glassFrostedMat);
    glass.position.set(railX, roof.top + 0.6, midZ);
    this.group.add(glass);

    const postCount = Math.max(2, Math.round(len / 2.7) + 1);
    for (let i = 0; i < postCount; i++) {
      const z = zStart + (len * i) / (postCount - 1);
      this.railingPosts.push({ x: railX, y: roof.top + 0.535, z });
    }
  }

  // ---------------------------------------------------------------------------
  // Rooftop props: bulkheads, AC units, skylight, drain pipes
  // ---------------------------------------------------------------------------

  private buildRooftopDetails(): void {
    this.addBulkhead('start', 6.15, 11.65, 3.0, 3.2, 2.9);
    this.addBulkhead('finish', 8.05, -267.4, 2.8, 3.0, 2.7);

    this.addACUnit('s1-ac', 60.0, -5.65, 10.5, 2.0, 1.7, 1.1);
    this.addACUnit('s2a-ac', 59.2, 4.5, -26.3, 2.0, 1.6, 1.1);
    this.addACUnit('s2b-ac', 59.6, 8.2, -40.3, 2.0, 1.8, 1.15);
    this.addACUnit('s2c-ac', 60.0, -4.35, -55.0, 2.1, 1.8, 1.1);
    this.addACUnit('s2d-ac', 59.4, 7.65, -69.1, 1.8, 1.5, 1.0);
    this.addACUnit('s4b-ac', 58.6, -5.3, -131.4, 1.8, 1.6, 1.0);
    this.addACUnit('s5c-ac', 58.6, 4.2, -182.25, 1.8, 1.4, 0.95);
    this.addACUnit('finish-ac', 56.4, -2.8, -266.6, 1.8, 1.6, 1.0);

    this.addSkylight(ROOF_BY_ID.start, 3.2, 6.2, -10.6, -6.0, 0.5);

    // Red drainpipes on far building corners
    const pipeCorners: Array<{ roof: string; sx: -1 | 1; sz: -1 | 1 }> = [
      { roof: 'start', sx: -1, sz: -1 },
      { roof: 'start', sx: 1, sz: 1 },
      { roof: 's2a', sx: 1, sz: -1 },
      { roof: 's2b', sx: 1, sz: -1 },
      { roof: 's2c', sx: -1, sz: -1 },
      { roof: 's2d', sx: 1, sz: -1 },
      { roof: 's3', sx: -1, sz: -1 },
      { roof: 's3', sx: 1, sz: 1 },
      { roof: 's4b', sx: -1, sz: -1 },
      { roof: 's5c', sx: 1, sz: -1 },
      { roof: 'finish', sx: 1, sz: -1 },
    ];
    for (const p of pipeCorners) {
      const roof = ROOF_BY_ID[p.roof];
      const x = p.sx < 0 ? roof.x0 - 0.17 : roof.x1 + 0.17;
      const z = p.sz < 0 ? roof.z0 - 0.17 : roof.z1 + 0.17;
      this.addDrainPipe(x, z, roof.top);
    }
  }

  private addBulkhead(roofId: string, cx: number, cz: number, w: number, d: number, h: number): void {
    const roof = ROOF_BY_ID[roofId];
    const top = roof.top;
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;

    this.world.addBox({
      id: `bulkhead-${roofId}`,
      kind: 'prop',
      minX: x0,
      maxX: x1,
      minY: top,
      maxY: top + h,
      minZ: z0,
      maxZ: z1,
    });

    const body = new Mesh(new BoxGeometry(w, h - 0.2, d), this.mats.grayWhiteMat);
    body.position.set(cx, top + (h - 0.2) / 2, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const band = new Mesh(new BoxGeometry(w + 0.12, 0.24, d + 0.12), this.mats.redMat);
    band.position.set(cx, top + h - 0.2, cz);
    band.castShadow = true;
    this.group.add(band);

    const cap = new Mesh(new BoxGeometry(w + 0.24, 0.16, d + 0.24), this.mats.whiteTrimMat);
    cap.position.set(cx, top + h + 0.04, cz);
    cap.castShadow = true;
    this.group.add(cap);

    // Red rooftop access door on the +Z face
    const frame = new Mesh(new BoxGeometry(1.36, 2.26, 0.1), this.mats.inkMat);
    frame.position.set(cx, top + 1.13, z1 + 0.03);
    this.group.add(frame);

    const door = new Mesh(new BoxGeometry(1.14, 2.04, 0.08), this.mats.redMat);
    door.position.set(cx, top + 1.1, z1 + 0.075);
    door.castShadow = true;
    this.group.add(door);

    const slit = new Mesh(new BoxGeometry(0.68, 0.14, 0.025), this.mats.whiteTrimMat);
    slit.position.set(cx, top + 1.62, z1 + 0.12);
    this.group.add(slit);

    const handle = new Mesh(new BoxGeometry(0.06, 0.24, 0.08), this.mats.steelMat);
    handle.position.set(cx + 0.38, top + 1.04, z1 + 0.13);
    this.group.add(handle);

    const signPlate = new Mesh(new BoxGeometry(1.05, 0.2, 0.035), this.mats.whiteTrimMat);
    signPlate.position.set(cx, top + h - 0.33, z1 + 0.07);
    this.group.add(signPlate);

    const roofBox = new Mesh(new BoxGeometry(w * 0.4, 0.45, d * 0.42), this.mats.acBodyMat);
    roofBox.position.set(cx - w * 0.18, top + h + 0.32, cz - d * 0.08);
    roofBox.castShadow = true;
    this.group.add(roofBox);

    // Corner pipe
    const pipe = new Mesh(new CylinderGeometry(0.1, 0.1, h, 8), this.mats.redMat);
    pipe.position.set(x0 - 0.12, top + h / 2, z1 - 0.35);
    this.group.add(pipe);
  }

  private addACUnit(id: string, roofTop: number, cx: number, cz: number, w: number, d: number, h: number): void {
    const x0 = cx - w / 2;
    const x1 = cx + w / 2;
    const z0 = cz - d / 2;
    const z1 = cz + d / 2;

    this.world.addBox({
      id: `ac-${id}`,
      kind: 'prop',
      minX: x0,
      maxX: x1,
      minY: roofTop,
      maxY: roofTop + h,
      minZ: z0,
      maxZ: z1,
      vaultable: h >= 0.45 && h <= 1.25,
    });

    const body = new Mesh(new BoxGeometry(w, h, d), this.mats.acBodyMat);
    body.position.set(cx, roofTop + h / 2, cz);
    body.castShadow = true;
    body.receiveShadow = true;
    this.group.add(body);

    const topGrille = new Mesh(new PlaneGeometry(w * 0.92, d * 0.92), this.mats.acGrilleMat);
    topGrille.rotation.x = -Math.PI / 2;
    topGrille.position.set(cx, roofTop + h + 0.006, cz);
    this.group.add(topGrille);

    const frontGrille = new Mesh(new PlaneGeometry(w * 0.78, h * 0.64), this.mats.acGrilleMat);
    frontGrille.position.set(cx, roofTop + h * 0.52, z1 + 0.008);
    this.group.add(frontGrille);

    const stripe = new Mesh(new BoxGeometry(w + 0.03, 0.075, d + 0.03), this.mats.redMat);
    stripe.position.set(cx, roofTop + h - 0.07, cz);
    this.group.add(stripe);

    const fanCap = new Mesh(new CylinderGeometry(w * 0.2, w * 0.2, 0.045, 18), this.mats.darkSteelMat);
    fanCap.position.set(cx - w * 0.12, roofTop + h + 0.025, cz);
    this.group.add(fanCap);

    const fanRing = new Mesh(new TorusGeometry(w * 0.22, 0.035, 6, 24), this.mats.inkMat);
    fanRing.rotation.x = -Math.PI / 2;
    fanRing.position.set(cx - w * 0.12, roofTop + h + 0.045, cz);
    this.group.add(fanRing);

    const skid = new Mesh(new BoxGeometry(w * 0.86, 0.1, d * 0.88), this.mats.darkSteelMat);
    skid.position.set(cx, roofTop + 0.05, cz);
    this.group.add(skid);

    // Short red pipe elbow on the top corner
    const stub = new Mesh(new CylinderGeometry(0.08, 0.08, h * 0.78, 8), this.mats.redMat);
    stub.position.set(x1 + 0.1, roofTop + h * 0.5, cz - d * 0.2);
    this.group.add(stub);
  }

  private addSkylight(roof: RoofDef, x0: number, x1: number, z0: number, z1: number, h: number): void {
    const top = roof.top;
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) / 2;
    const cz = (z0 + z1) / 2;

    this.world.addBox({
      id: 'skylight-start',
      kind: 'prop',
      minX: x0,
      maxX: x1,
      minY: top,
      maxY: top + h,
      minZ: z0,
      maxZ: z1,
      vaultable: true,
    });

    // White curb frame + frosted glass sheet
    const curb = new Mesh(new BoxGeometry(w, h, d), this.mats.whiteTrimMat);
    curb.position.set(cx, top + h / 2, cz);
    curb.castShadow = true;
    curb.receiveShadow = true;
    this.group.add(curb);

    const glass = new Mesh(new PlaneGeometry(w - 0.2, d - 0.2), this.mats.glassFrostedMat);
    glass.rotation.x = -Math.PI / 2;
    glass.position.set(cx, top + h + 0.004, cz);
    this.group.add(glass);

    // Red frame bars across the glass
    for (const x of [x0, cx, x1]) {
      const bar = new Mesh(new BoxGeometry(0.11, 0.06, d + 0.12), this.mats.redMat);
      bar.position.set(x, top + h + 0.03, cz);
      bar.castShadow = true;
      this.group.add(bar);
    }
    for (const z of [z0, (z0 + z1) / 2, z1]) {
      const bar = new Mesh(new BoxGeometry(w + 0.12, 0.06, 0.11), this.mats.redMat);
      bar.position.set(cx, top + h + 0.03, z);
      bar.castShadow = true;
      this.group.add(bar);
    }
  }

  private addDrainPipe(x: number, z: number, roofTop: number): void {
    const len = 11;
    this.drainPipes.push({ x, y: roofTop - len / 2 + 0.4, z });
    this.drainCollars.push({ x, y: roofTop + 0.25, z });
    for (const dy of [-1.4, -5.8, -9.8]) {
      this.drainBrackets.push({ x, y: roofTop + dy, z });
    }
  }

  // ---------------------------------------------------------------------------
  // Section signboards
  // ---------------------------------------------------------------------------

  private buildSigns(): void {
    const signs: SignDef[] = [
      { id: 'start', roof: 'start', x: -5.9, z: 4.9, width: 3.4, code: '01', title: 'FIRST STEPS', subtitle: 'SPRINT · SLIDE · VAULT · JUMP' },
      { id: 's2', roof: 's2a', x: -4.35, z: -18.2, width: 3.0, code: '02', title: 'SKYLINE JUMPS', subtitle: 'TRUST YOUR MOMENTUM' },
      { id: 's3', roof: 's3', x: -5.2, z: -75.1, width: 3.2, code: '03', title: 'LOW PROFILE', subtitle: 'STAY LOW · STAY FAST' },
      { id: 's4', roof: 's4a', x: -5.15, z: -108.8, width: 3.0, code: '04', title: 'VERTICAL', subtitle: 'RUN THE RED WALL' },
      { id: 's5', roof: 's5a', x: -3.45, z: -147.8, width: 3.0, code: '05', title: 'FLOW STATE', subtitle: 'VAULT · WALL · SLIDE' },
      { id: 's6', roof: 'f1', x: 4.05, z: -213.7, width: 1.9, code: '06', title: 'FINAL SPRINT', subtitle: 'CHASE THE RED ARCH' },
    ];

    for (const s of signs) {
      const roof = ROOF_BY_ID[s.roof];
      const W = s.width;
      const faceH = W * 0.375;
      const H = faceH + 0.85;
      const depth = 0.18;
      const top = roof.top;

      const board = new Mesh(new BoxGeometry(W, H, depth), this.mats.inkMat);
      board.position.set(s.x, top + H / 2, s.z);
      board.castShadow = true;
      board.receiveShadow = true;
      this.group.add(board);

      const plinth = new Mesh(new BoxGeometry(W + 0.1, 0.17, depth + 0.12), this.mats.redMat);
      plinth.position.set(s.x, top + 0.085, s.z);
      plinth.castShadow = true;
      this.group.add(plinth);

      const topCap = new Mesh(new BoxGeometry(W + 0.06, 0.07, depth + 0.06), this.mats.whiteTrimMat);
      topCap.position.set(s.x, top + H + 0.03, s.z);
      this.group.add(topCap);

      const tex = createSectionSignTexture(s.code, s.title, s.subtitle, this.mats.anisotropy);
      const face = new Mesh(new PlaneGeometry(W - 0.04, faceH), this.mats.createSignMaterial(tex));
      face.position.set(s.x, top + H - 0.14 - faceH / 2, s.z + depth / 2 + 0.006);
      this.group.add(face);

      this.world.addBox({
        id: `sign-${s.id}`,
        kind: 'prop',
        minX: s.x - W / 2,
        maxX: s.x + W / 2,
        minY: top,
        maxY: top + H + 0.07,
        minZ: s.z - depth / 2 - 0.03,
        maxZ: s.z + depth / 2 + 0.03,
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Floor markings and guidance chevrons
  // ---------------------------------------------------------------------------

  private buildFloorMarkings(): void {
    this.chevronMat = this.mats.createUnlitDecalMaterial(createChevronTexture('#e1252c', this.mats.anisotropy));

    // --- Text decals ---
    const label = (
      text: string,
      roofId: string,
      x: number,
      z: number,
      width: number,
      sub?: string,
      color = '#df2028',
      chevrons = true,
    ) => {
      const roof = ROOF_BY_ID[roofId];
      const tex = createFloorDecalTexture(text, {
        color,
        sub,
        chevrons,
        anisotropy: this.mats.anisotropy,
      });
      const mesh = new Mesh(
        new PlaneGeometry(width, (width * 320) / 1024),
        this.mats.createUnlitDecalMaterial(tex),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(x, roof.top + 0.022, z);
      mesh.renderOrder = 1;
      this.group.add(mesh);
      this.decalMeshes.push(mesh);
    };

    label('SPRINT', 'start', 0, 6.35, 2.5, 'SHIFT + W');
    label('SLIDE', 'start', 0, 4.55, 1.65, 'C / CTRL');
    label('VAULT', 'start', 0, -1.55, 2.0, 'PRESS E');
    label('JUMP', 'start', 0, -8.3, 2.2, 'HOLD SPACE');
    label('SLIDE', 's3', 2.0, -77.1, 2.3, 'C / CTRL');
    label('WALL RUN', 's4a', 0.9, -108.9, 2.6, 'JUMP + HOLD W');
    label('VAULT', 's5a', 0, -149.4, 2.2, 'PRESS E');
    label('WALL RUN', 's5b', -1.6, -165.1, 2.5, 'LEFT WALL + JUMP');
    label('SLIDE', 's5c', -0.8, -186.9, 2.1, 'C / CTRL');
    label('FINAL SPRINT', 'f1', 1.0, -209.9, 3.6, 'HOLD SHIFT · JUMP THE RED EDGES');
    label('FINISH', 'finish', 3.0, -260.0, 3.0, 'SPRINT THROUGH THE ARCH');

    // --- Chevron trails (collected and batched into one InstancedMesh) ---
    const chevron = (roofId: string, x: number, z: number, width = 1.05) => {
      const roof = ROOF_BY_ID[roofId];
      this.chevrons.push({ x, y: roof.top + 0.024, z, w: width });
    };

    // Jump take-off lanes
    chevron('start', 0, -12.2, 1.15);
    chevron('s2a', 0.9, -26.8, 1.15);
    chevron('s2b', 2.4, -40.6, 1.15);
    chevron('s2c', 1.3, -55.0, 1.15);
    chevron('s2d', 2.3, -69.6, 1.15);
    chevron('s3', 2.0, -102.4, 1.1);
    chevron('s4b', 0.9, -141.7, 1.15);
    chevron('s5a', 0.3, -157.3, 1.1);
    chevron('s5c', -0.8, -199.3, 1.1);
    chevron('f1', 1.0, -214.4, 1.15);
    chevron('f2', -1.0, -231.3, 1.15);
    chevron('f3', 1.0, -248.8, 1.15);

    // Wall-run approach lanes
    chevron('s4a', 1.55, -110.7, 0.95);
    chevron('s4a', 1.55, -112.4, 0.95);
    chevron('s4a', 1.55, -114.1, 0.95);
    chevron('s5b', -3.45, -166.2, 0.9);
    chevron('s5b', -3.45, -167.7, 0.9);
    chevron('s5b', -3.45, -169.1, 0.9);
    chevron('s5b', -1.7, -167.0, 0.85);

    // Slide marker arrows between the ducts on section 3
    chevron('s3', 2.2, -84.6, 0.95);
    chevron('s3', 2.2, -91.3, 0.95);
    chevron('s3', 2.2, -98.4, 0.95);
    chevron('s5c', -1.5, -193.8, 0.95);
    chevron('s5c', -1.0, -183.0, 0.9);
  }

  // ---------------------------------------------------------------------------
  // Finish arch
  // ---------------------------------------------------------------------------

  private buildFinishArch(): void {
    const roof = ROOF_BY_ID.finish;
    const top = roof.top;
    const cx = 3.0;
    const z = FINISH_LINE_Z;
    const span = 3.8;
    const postH = 3.9;
    const beamH = 2.1;
    const beamY = top + postH + beamH / 2;

    // Posts
    for (const side of [-1, 1]) {
      const px = cx + side * span;
      this.world.addBox({
        id: `finish-post-${side < 0 ? 'l' : 'r'}`,
        kind: 'prop',
        minX: px - 0.27,
        maxX: px + 0.27,
        minY: top,
        maxY: top + postH,
        minZ: z - 0.27,
        maxZ: z + 0.27,
      });
      const post = new Mesh(new BoxGeometry(0.52, postH, 0.52), this.mats.redPanelMat);
      post.position.set(px, top + postH / 2, z);
      post.castShadow = true;
      post.receiveShadow = true;
      this.group.add(post);

      const foot = new Mesh(new BoxGeometry(0.86, 0.24, 0.86), this.mats.inkMat);
      foot.position.set(px, top + 0.12, z);
      foot.castShadow = true;
      this.group.add(foot);

      const groove = new Mesh(new BoxGeometry(0.13, postH * 0.78, 0.03), this.mats.whiteTrimMat);
      groove.position.set(px, top + postH * 0.5, z + 0.27);
      this.group.add(groove);

      const grooveBack = groove.clone();
      grooveBack.position.z = z - 0.27;
      grooveBack.rotation.y = Math.PI;
      this.group.add(grooveBack);

      const lamp = new Mesh(new SphereGeometry(0.16, 12, 10), this.mats.redLampMat);
      lamp.position.set(px, top + postH + beamH + 0.26, z);
      this.group.add(lamp);

      // Soft red light column above each post, readable from far up the roof chain
      const beamMat = new MeshBasicMaterial({
        color: 0xff3340,
        transparent: true,
        opacity: 0.075,
        blending: AdditiveBlending,
        depthWrite: false,
        side: DoubleSide,
        toneMapped: false,
        fog: false,
      });
      this.finishBeams.push(beamMat);
      const beam = new Mesh(new CylinderGeometry(0.4, 0.55, 8, 16, 1, true), beamMat);
      beam.position.set(px, top + postH + beamH + 4.3, z);
      beam.renderOrder = 2;
      this.group.add(beam);
    }

    // Overhead beam
    const beam = new Mesh(new BoxGeometry(span * 2 + 0.92, beamH, 0.56), this.mats.redMat);
    beam.position.set(cx, beamY, z);
    beam.castShadow = true;
    beam.receiveShadow = true;
    this.group.add(beam);

    const beamCapTop = new Mesh(new BoxGeometry(span * 2 + 1.02, 0.1, 0.66), this.mats.whiteTrimMat);
    beamCapTop.position.set(cx, beamY + beamH / 2 + 0.05, z);
    this.group.add(beamCapTop);
    const beamCapBottom = new Mesh(new BoxGeometry(span * 2 + 1.02, 0.1, 0.66), this.mats.inkMat);
    beamCapBottom.position.set(cx, beamY - beamH / 2 - 0.05, z);
    this.group.add(beamCapBottom);

    // FINISH banner on the +Z side
    const bannerTex = createFinishBannerTexture(this.mats.anisotropy);
    const banner = new Mesh(new PlaneGeometry(6.95, 2.03), this.mats.createSignMaterial(bannerTex));
    banner.position.set(cx, beamY, z + 0.288);
    this.group.add(banner);

    // Floor finish line
    const lineTex = createFinishLineTexture(this.mats.anisotropy);
    const line = new Mesh(new PlaneGeometry(7.1, 1.12), this.mats.createUnlitDecalMaterial(lineTex));
    line.rotation.x = -Math.PI / 2;
    line.position.set(cx, top + 0.026, z);
    line.renderOrder = 2;
    this.group.add(line);

    // Floating finish diamond marker
    this.finishDiamondBaseY = top + postH + beamH + 2.2;
    this.finishDiamondMat = new MeshStandardMaterial({
      color: 0xff3038,
      emissive: 0xff2230,
      emissiveIntensity: 0.9,
      roughness: 0.3,
      metalness: 0.15,
    });
    this.finishDiamond = new Mesh(new OctahedronGeometry(0.58, 0), this.finishDiamondMat);
    this.finishDiamond.position.set(cx, this.finishDiamondBaseY, z);
    this.group.add(this.finishDiamond);
  }

  // ---------------------------------------------------------------------------
  // Batched repeated details (one draw call per family instead of hundreds)
  // ---------------------------------------------------------------------------

  private buildInstancedDetails(): void {
    const dummy = new Object3D();

    const addInstances = (
      geometry: BoxGeometry | CylinderGeometry | PlaneGeometry,
      material: MeshStandardMaterial | MeshBasicMaterial,
      items: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number }>,
      castShadow: boolean,
      receiveShadow: boolean,
    ): void => {
      if (items.length === 0) return;
      const mesh = new InstancedMesh(geometry, material, items.length);
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        dummy.position.set(it.x, it.y, it.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(it.sx, it.sy, it.sz);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    };

    const unitBox = new BoxGeometry(1, 1, 1);
    const unitCylinder = new CylinderGeometry(1, 1, 1, 10);

    addInstances(unitBox, this.mats.redMat, this.roofStrips, false, true);
    addInstances(unitBox, this.mats.redDarkMat, this.ductRibs, false, false);

    addInstances(
      unitBox,
      this.mats.steelMat,
      this.railingPosts.map((p) => ({ ...p, sx: 0.08, sy: 1.07, sz: 0.08 })),
      true,
      false,
    );
    addInstances(
      unitCylinder,
      this.mats.redMat,
      this.drainPipes.map((p) => ({ ...p, sx: 0.11, sy: 11, sz: 0.11 })),
      false,
      false,
    );
    addInstances(
      unitCylinder,
      this.mats.redDarkMat,
      this.drainCollars.map((p) => ({ ...p, sx: 0.17, sy: 0.24, sz: 0.17 })),
      false,
      false,
    );
    addInstances(
      unitBox,
      this.mats.inkMat,
      this.drainBrackets.map((p) => ({ ...p, sx: 0.34, sy: 0.09, sz: 0.34 })),
      false,
      false,
    );

    // Guidance chevrons (transparent floor decals) share one material + one instanced mesh.
    if (this.chevronMat && this.chevrons.length > 0) {
      const mesh = new InstancedMesh(new PlaneGeometry(1, 2), this.chevronMat, this.chevrons.length);
      for (let i = 0; i < this.chevrons.length; i++) {
        const c = this.chevrons[i];
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(-Math.PI / 2, 0, 0);
        dummy.scale.set(c.w, c.w, 1);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.renderOrder = 1;
      mesh.computeBoundingSphere();
      this.group.add(mesh);
    }
  }

  // ---------------------------------------------------------------------------
  // Queries & animation
  // ---------------------------------------------------------------------------

  /** Returns the contextual control hint for the player's current location, if any. */
  getHint(x: number, z: number): string | null {
    for (let i = HINT_ZONES.length - 1; i >= 0; i--) {
      const h = HINT_ZONES[i];
      if (x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1) return h.text;
    }
    return null;
  }

  /** Returns the level section for the roof under the player, or null while airborne over a gap. */
  getSectionAt(x: number, y: number, z: number): number | null {
    for (const roof of ROOFS) {
      if (
        x >= roof.x0 - 0.25 &&
        x <= roof.x1 + 0.25 &&
        z >= roof.z0 - 0.25 &&
        z <= roof.z1 + 0.25 &&
        y >= roof.top - 1.0 &&
        y <= roof.top + 1.5
      ) {
        return roof.section;
      }
    }
    return null;
  }

  isFinishTriggered(x: number, y: number, z: number): boolean {
    const roof = ROOF_BY_ID.finish;
    return (
      z <= FINISH_LINE_Z &&
      z >= roof.z0 - 0.5 &&
      x >= roof.x0 - 0.2 &&
      x <= roof.x1 + 0.2 &&
      y >= roof.top - 1.2 &&
      y <= roof.top + 4.5
    );
  }

  update(time: number, dt: number): void {
    if (this.finishDiamond && this.finishDiamondMat) {
      this.finishDiamond.rotation.y += dt * 0.9;
      this.finishDiamond.position.y = this.finishDiamondBaseY + Math.sin(time * 1.6) * 0.16;
      this.finishDiamondMat.emissiveIntensity = 0.8 + Math.sin(time * 2.4) * 0.2;
    }
    for (let i = 0; i < this.finishBeams.length; i++) {
      this.finishBeams[i].opacity = 0.065 + Math.sin(time * 1.8 + i * 1.7) * 0.02;
    }
  }
}

/** Lightweight summary used by the HUD objective pill. */
export function getSectionMeta(sectionNumber: number) {
  return SECTION_BY_NUMBER[sectionNumber] ?? SECTION_BY_NUMBER[1];
}

/** All checkpoint definitions, re-exported for convenience in UI/debug layers. */
export const LEVEL_CHECKPOINTS = CHECKPOINTS;
