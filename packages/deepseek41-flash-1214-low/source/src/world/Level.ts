import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CheckpointDef, Hint, SectionDef } from '../game/GameState';
import { CHECKPOINT_DEFS } from './Checkpoints';
import { CollisionWorld } from './CollisionWorld';
import {
  createChevronPadTexture,
  createFacadeTexture,
  createRoofTexture,
  createSignMaterial,
  createWallRunTexture,
  makeCanvasTexture,
  type FacadeStyle,
  type SharedMaterials,
} from './Materials';

interface RoofBounds {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y: number;
}

export const ROOFS = {
  start: { x0: -7.2, x1: 7.2, z0: -17, z1: 5, y: 30 },
  p2a: { x0: -5.6, x1: 5.6, z0: -34, z1: -20.5, y: 29.6 },
  p2b: { x0: 1, x1: 11, z0: -48, z1: -38.6, y: 29.0 },
  p2c: { x0: -5, x1: 5, z0: -64, z1: -52.6, y: 29.8 },
  p2d: { x0: -5.6, x1: 5.6, z0: -79, z1: -68.6, y: 29.2 },
  bridge: { x0: -4.6, x1: -1.6, z0: -83.0, z1: -78.3, y: 29.0 },
  slide: { x0: -6.2, x1: 6.2, z0: -118, z1: -82.5, y: 28.6 },
  wallRunStart: { x0: -5.2, x1: 5.8, z0: -137, z1: -122.2, y: 29.4 },
  wallRunLanding: { x0: -4, x1: 8, z0: -171, z1: -152.5, y: 27.9 },
  comboStart: { x0: -5.6, x1: 5.5, z0: -189, z1: -174.4, y: 27.3 },
  comboLanding: { x0: -2, x1: 8, z0: -216, z1: -198.5, y: 26.9 },
  finalA: { x0: -4.5, x1: 4.5, z0: -235, z1: -220.6, y: 26.5 },
  finalB: { x0: 0, x1: 9, z0: -251, z1: -240.2, y: 26.0 },
  finalC: { x0: -4, x1: 5, z0: -269, z1: -256, y: 26.5 },
  finish: { x0: -6.2, x1: 6.2, z0: -294, z1: -274.2, y: 25.8 },
} satisfies Record<string, RoofBounds>;

export interface SlideDuctSpec {
  id: string;
  xMin: number;
  xMax: number;
  z: number;
  depth: number;
  roofY: number;
  /** Index of the roof the duct sits on, used only for matching hints. */
  roof: keyof typeof ROOFS;
}

export const SLIDE_DUCTS: SlideDuctSpec[] = [
  { id: 'duct-tutorial', xMin: -2.4, xMax: 2.4, z: -8.5, depth: 1.8, roofY: 30, roof: 'start' },
  { id: 'duct-a', xMin: -3.6, xMax: 1.6, z: -91.0, depth: 1.8, roofY: 28.6, roof: 'slide' },
  { id: 'duct-b', xMin: -1.4, xMax: 3.8, z: -100.2, depth: 1.8, roofY: 28.6, roof: 'slide' },
  { id: 'duct-c', xMin: -2.8, xMax: 2.4, z: -109.4, depth: 1.8, roofY: 28.6, roof: 'slide' },
  { id: 'duct-combo', xMin: -1.8, xMax: 4.2, z: -208.0, depth: 1.8, roofY: 26.9, roof: 'comboLanding' },
];

export const VAULT_BARRIERS = [
  { id: 'vault-tutorial', x: 0, z: -2.0, roofY: 30, width: 2.9, depth: 0.58, height: 0.94 },
  { id: 'vault-combo', x: 0, z: -180.8, roofY: 27.3, width: 3.2, depth: 0.58, height: 0.94 },
];

export const FINISH_Z = -284.0;
export const FINISH_BOUNDS = { minX: -6.2, maxX: 6.2, minY: 25.4, maxY: 29.7, z: FINISH_Z };

export const KILL_Y = 14.5;

export const SECTIONS: SectionDef[] = [
  { index: 1, label: '01 · MOVEMENT TUTORIAL', shortName: 'MOVEMENT TUTORIAL', minZ: -18.75, maxZ: 12 },
  { index: 2, label: '02 · ROOFTOP JUMPS', shortName: 'ROOFTOP JUMPS', minZ: -80.75, maxZ: -18.75 },
  { index: 3, label: '03 · SLIDE DISTRICT', shortName: 'SLIDE DISTRICT', minZ: -120.1, maxZ: -80.75 },
  { index: 4, label: '04 · WALL RUN', shortName: 'WALL RUN', minZ: -172.7, maxZ: -120.1 },
  { index: 5, label: '05 · PARKOUR COMBO', shortName: 'PARKOUR COMBO', minZ: -218.3, maxZ: -172.7 },
  { index: 6, label: '06 · FINAL SPRINT', shortName: 'FINAL SPRINT', minZ: -400, maxZ: -218.3 },
];

const TUTORIAL_DUCT = SLIDE_DUCTS[0];
const DUCT_A = SLIDE_DUCTS[1];
const DUCT_B = SLIDE_DUCTS[2];
const DUCT_C = SLIDE_DUCTS[3];
const DUCT_D = SLIDE_DUCTS[4];

interface RoofOptions {
  railLeft?: boolean;
  railRight?: boolean;
  railBack?: boolean;
  railFront?: boolean;
  style?: FacadeStyle;
  seed?: number;
  seedXZ?: [number, number];
}

/**
 * The complete hand-built playable course: sixteen connected rooftop spaces,
 * six sections, six checkpoints and one finish gantry. Every walkable surface
 * registers its collision box here at the same time as its visual mesh.
 */
export class Level {
  readonly group = new THREE.Group();
  readonly world = new CollisionWorld();
  readonly checkpoints: CheckpointDef[] = CHECKPOINT_DEFS;
  readonly sections = SECTIONS;
  readonly finish = FINISH_BOUNDS;

  private readonly baseRoofTexture: THREE.CanvasTexture;
  private readonly chevronMaterial: THREE.MeshBasicMaterial;
  private readonly checkerMaterial: THREE.MeshBasicMaterial;
  private readonly flagMaterial: THREE.MeshBasicMaterial;
  private readonly wallLeftTexture: THREE.CanvasTexture;
  private readonly wallRightTexture: THREE.CanvasTexture;

  private readonly signMaterials: THREE.Material[] = [];

  constructor(
    scene: THREE.Scene,
    private readonly mats: SharedMaterials,
  ) {
    this.group.name = 'PlayableLevel';
    scene.add(this.group);

    this.baseRoofTexture = createRoofTexture();
    this.chevronMaterial = new THREE.MeshBasicMaterial({
      map: createChevronPadTexture(),
      toneMapped: false,
    });
    this.checkerMaterial = new THREE.MeshBasicMaterial({
      map: makeCanvasTexture(256, 64, (ctx, w, h) => {
        const size = 32;
        for (let y = 0; y < h / size; y++) {
          for (let x = 0; x < w / size; x++) {
            ctx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#10161d';
            ctx.fillRect(x * size, y * size, size, size);
          }
        }
        ctx.fillStyle = '#e51f2d';
        ctx.fillRect(0, 0, w, 5);
        ctx.fillRect(0, h - 5, w, 5);
      }),
      toneMapped: false,
    });
    this.flagMaterial = createSignMaterial({
      text: 'FLOW',
      subtext: 'SECTOR 07',
      bg: '#e51f2d',
      fg: '#ffffff',
      width: 320,
      height: 180,
      accent: 'rgba(0,0,0,0.2)',
    });
    this.wallLeftTexture = createWallRunTexture(1);
    this.wallRightTexture = createWallRunTexture(-1);

    this.buildStartRoof();
    this.buildRooftopJumps();
    this.buildBridge();
    this.buildSlideDistrict();
    this.buildWallRunSection();
    this.buildComboSection();
    this.buildFinalSprint();
    this.buildCheckpointGates();
    this.buildFinish();
    this.mergeStaticGeometry();
  }

  /**
   * Collapses hundreds of small static boxes, rails, pipes and signs that share
   * a material into one draw call per material. The course is intentionally
   * built from simple primitives; batching them keeps the scene light without
   * changing a single pixel of the visuals or collision data.
   */
  private mergeStaticGeometry(): void {
    interface Bucket {
      material: THREE.Material;
      castShadow: boolean;
      receiveShadow: boolean;
      renderOrder: number;
      geometries: THREE.BufferGeometry[];
      originals: THREE.Mesh[];
    }
    const buckets = new Map<string, Bucket>();

    for (const child of this.group.children) {
      if (!(child instanceof THREE.Mesh)) continue;
      if (Array.isArray(child.material)) continue; // textured roof slabs keep their per-face materials
      const material = child.material;
      const original = child;
      original.updateMatrix();
      const transformed = original.geometry.clone();
      transformed.applyMatrix4(original.matrix);
      const key = `${material.uuid}|${original.castShadow ? 1 : 0}|${original.receiveShadow ? 1 : 0}|${original.renderOrder}`;
      let bucket = buckets.get(key);
      if (!bucket) {
        bucket = {
          material,
          castShadow: original.castShadow,
          receiveShadow: original.receiveShadow,
          renderOrder: original.renderOrder,
          geometries: [],
          originals: [],
        };
        buckets.set(key, bucket);
      }
      bucket.geometries.push(transformed);
      bucket.originals.push(original);
    }

    for (const bucket of buckets.values()) {
      if (bucket.originals.length < 2) {
        // A lone mesh stays untouched; discard the temporary transformed clone.
        for (const g of bucket.geometries) g.dispose();
        continue;
      }
      const merged = mergeGeometries(bucket.geometries, false);
      if (!merged) {
        for (const g of bucket.geometries) g.dispose();
        continue;
      }
      for (const g of bucket.geometries) g.dispose();
      for (const mesh of bucket.originals) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
      const batched = new THREE.Mesh(merged, bucket.material);
      batched.name = 'MergedStatic';
      batched.castShadow = bucket.castShadow;
      batched.receiveShadow = bucket.receiveShadow;
      batched.renderOrder = bucket.renderOrder;
      this.group.add(batched);
    }
  }

  // ===========================================================================
  // Queries used by gameplay / HUD
  // ===========================================================================

  getSection(z: number): SectionDef {
    for (const s of this.sections) {
      if (z <= s.maxZ && z > s.minZ) return s;
    }
    return this.sections[this.sections.length - 1];
  }

  /**
   * Positional contextual coaching. Dynamic coaching (wall jumping, optional
   * AC vaults) is layered on top by Game.
   */
  getHint(x: number, _y: number, z: number): Hint | null {
    // ----- Section 1: tutorial ------------------------------------------------
    if (z > 0.6) return { keys: 'W A S D', text: 'MOVE  ·  HOLD SHIFT TO SPRINT' };
    if (z > -4.4) return { keys: 'E', text: 'VAULT THE RED BARRIER' };
    if (z > -9.6 && x > TUTORIAL_DUCT.xMin - 1.0 && x < TUTORIAL_DUCT.xMax + 1.0) {
      return { keys: 'CTRL / C', text: 'SLIDE UNDER THE LOW DUCT' };
    }
    if (z > -13.0) return null;
    if (z > -17.05) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };

    // ----- Section 2: rooftop jumps -------------------------------------------
    if (z > -20.5) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };
    if (z > -34.0) {
      if (z < -31.2) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER RIGHT' };
      return { keys: 'SHIFT', text: 'SPRINT TO THE NEXT ROOFTOP' };
    }
    if (z > -38.6) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER RIGHT' };
    if (z > -48.0) {
      if (z < -45.2) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER LEFT' };
      return { keys: 'SHIFT', text: 'KEEP SPRINTING' };
    }
    if (z > -52.6) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER LEFT' };
    if (z > -64.0) {
      if (z < -61.3) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };
      return { keys: 'SHIFT', text: 'KEEP SPRINTING' };
    }
    if (z > -68.6) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };
    if (z > -72.0) return null;
    if (z > -79.0) {
      if (z < -75.2) return { keys: 'SHIFT', text: 'CROSS THE BRIDGE ON THE LEFT' };
      return null;
    }

    // ----- Bridge --------------------------------------------------------------
    if (z > -82.5) return { keys: 'SHIFT', text: 'CROSS THE NARROW BRIDGE' };

    // ----- Section 3: slide district ------------------------------------------
    if (z > -118.0) {
      for (const duct of [DUCT_A, DUCT_B, DUCT_C]) {
        const front = duct.z + duct.depth * 0.5;
        const back = duct.z - duct.depth * 0.5;
        if (z <= front + 4.2 && z > front) {
          if (x > duct.xMin - 0.9 && x < duct.xMax + 0.9) {
            return { keys: 'CTRL / C', text: 'SLIDE UNDER THE RED DUCT' };
          }
          return { keys: 'SHIFT', text: 'LINE UP WITH THE RED FLOOR CHEVRONS' };
        }
        if (z <= front && z > back) {
          return { keys: 'CTRL / C', text: 'STAY LOW — HOLD YOUR LINE' };
        }
      }
      if (z < -116.4) return { keys: 'SPACE', text: 'SPRINT & JUMP TO THE WALL-RUN ROOF' };
      return z < -83.2 ? { keys: 'SHIFT', text: 'FOLLOW THE RED CHEVRONS' } : null;
    }
    if (z > -122.2) return { keys: 'SPACE', text: 'JUMP TO THE WALL-RUN ROOF' };

    // ----- Section 4: wall run -------------------------------------------------
    if (z > -137.0) {
      if (x < 2.6) return { keys: 'SHIFT', text: 'HUG THE RIGHT LANE · A RED WALL AWAITS' };
      if (z > -130.6) return { keys: 'SHIFT', text: 'SPRINT ALONG THE RED WALL' };
      return { keys: 'SPACE', text: 'JUMP ONTO THE RED WALL & KEEP SPRINTING' };
    }
    if (z > -152.5) return { keys: 'SPACE', text: 'STAY ON THE RED WALL' };
    if (z > -171.0) {
      if (z < -167.2) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };
      return null;
    }
    if (z > -174.4) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };

    // ----- Section 5: combo ----------------------------------------------------
    if (z > -189.0) {
      const barrier = VAULT_BARRIERS[1];
      const barrierFront = barrier.z + barrier.depth * 0.5;
      if (z > barrierFront - 0.1 && z < barrierFront + 3.4) return { keys: 'E', text: 'VAULT THE RED BARRIER' };
      if (z > barrier.z - 2.0) return { keys: 'SHIFT', text: 'VEER LEFT TOWARD THE RED WALL' };
      return { keys: 'SPACE', text: 'JUMP ONTO THE LEFT RED WALL & SPRINT' };
    }
    if (z > -198.5) return { keys: 'SPACE', text: 'RUN THE LEFT RED WALL' };
    if (z > -216.0) {
      const front = DUCT_D.z + DUCT_D.depth * 0.5;
      const back = DUCT_D.z - DUCT_D.depth * 0.5;
      if (z <= front + 4.4 && z > front) {
        if (x > DUCT_D.xMin - 0.9 && x < DUCT_D.xMax + 0.9) {
          return { keys: 'CTRL / C', text: 'SLIDE UNDER THE RED DUCT' };
        }
        return { keys: 'SHIFT', text: 'LINE UP WITH THE RED FLOOR CHEVRONS' };
      }
      if (z <= front && z > back) return { keys: 'CTRL / C', text: 'STAY LOW — HOLD YOUR LINE' };
      if (z < -213.6) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };
      return null;
    }
    if (z > -220.6) return { keys: 'SPACE', text: 'SPRINT & JUMP THE GAP' };

    // ----- Section 6: final sprint ---------------------------------------------
    if (z > -235.0) {
      if (z < -232.1) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER RIGHT' };
      return { keys: 'SHIFT', text: 'FINAL SPRINT — KEEP YOUR SPEED' };
    }
    if (z > -240.2) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER RIGHT' };
    if (z > -251.0) {
      if (z < -248.2) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER LEFT' };
      return { keys: 'SHIFT', text: 'KEEP SPRINTING' };
    }
    if (z > -256.0) return { keys: 'SPACE', text: 'JUMP THE GAP · VEER LEFT' };
    if (z > -269.0) {
      if (z < -266.0) return { keys: 'SPACE', text: 'FINAL JUMP · SPRINT' };
      return { keys: 'SHIFT', text: 'KEEP SPRINTING' };
    }
    if (z > -274.2) return { keys: 'SPACE', text: 'FINAL JUMP · SPRINT' };
    if (z > FINISH_Z) return { keys: 'SHIFT', text: 'SPRINT TO THE FINISH' };
    return null;
  }

  // ===========================================================================
  // Generic builders
  // ===========================================================================

  private addMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    options: { cast?: boolean; receive?: boolean; rotY?: number; rotX?: number; rotZ?: number } = {},
  ): THREE.Mesh {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(options.rotX ?? 0, options.rotY ?? 0, options.rotZ ?? 0);
    mesh.castShadow = options.cast ?? true;
    mesh.receiveShadow = options.receive ?? true;
    this.group.add(mesh);
    return mesh;
  }

  private addBox(
    w: number,
    h: number,
    d: number,
    material: THREE.Material | THREE.Material[],
    x: number,
    y: number,
    z: number,
    options: { cast?: boolean; receive?: boolean; rotY?: number; rotZ?: number } = {},
  ): THREE.Mesh {
    return this.addMesh(new THREE.BoxGeometry(w, h, d), material, x, y, z, options);
  }

  private addSignPlane(
    material: THREE.MeshBasicMaterial,
    width: number,
    height: number,
    x: number,
    y: number,
    z: number,
    rotY = 0,
  ): THREE.Mesh {
    this.signMaterials.push(material);
    return this.addMesh(new THREE.PlaneGeometry(width, height), material, x, y, z, {
      cast: false,
      receive: false,
      rotY,
    });
  }

  private addChevronPad(x: number, z: number, width: number, depth: number, roofY: number): void {
    this.addMesh(new THREE.PlaneGeometry(width, depth), this.chevronMaterial, x, roofY + 0.03, z, {
      cast: false,
      receive: false,
      rotX: -Math.PI / 2,
    });
  }

  private addRouteLine(x0: number, z0: number, x1: number, z1: number, roofY: number, width = 0.13): void {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const length = Math.hypot(dx, dz);
    if (length < 0.05) return;
    const angle = Math.atan2(dx, dz);
    const line = this.addBox(width, 0.02, length, this.mats.redGlow, (x0 + x1) * 0.5, roofY + 0.024, (z0 + z1) * 0.5, {
      cast: false,
      receive: false,
      rotY: angle,
    });
    line.renderOrder = 1;
  }

  private addRoof(id: string, bounds: RoofBounds, options: RoofOptions = {}): RoofBounds {
    const { x0, x1, z0, z1, y } = bounds;
    const width = x1 - x0;
    const depth = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const style = options.style ?? 'offices';
    const bodyHeight = y - 0.12;

    // Facade-clad building body.
    const facadeTex = createFacadeTexture(style, options.seed ?? 7);
    facadeTex.repeat.set(Math.max(1, Math.round(width / 8)), Math.max(1, Math.round(bodyHeight / 8)));
    const facadeMat = new THREE.MeshStandardMaterial({
      map: facadeTex,
      roughness: style === 'glass' ? 0.28 : 0.76,
      metalness: style === 'glass' ? 0.35 : 0.04,
      envMapIntensity: style === 'glass' ? 1.2 : 0.45,
    });
    this.addBox(width, bodyHeight, depth, facadeMat, cx, bodyHeight * 0.5, cz, { cast: true, receive: true });

    // Bright roof deck with a subtle concrete texture.
    const roofMap = this.baseRoofTexture.clone();
    roofMap.repeat.set(width / 4, depth / 4);
    roofMap.needsUpdate = true;
    const roofMat = new THREE.MeshStandardMaterial({
      map: roofMap,
      color: 0xf7f9fb,
      roughness: 0.82,
      metalness: 0.02,
    });
    const edgeMat = this.mats.white;
    const slabMats = [edgeMat, edgeMat, roofMat, edgeMat, edgeMat, edgeMat];
    this.addBox(width, 0.15, depth, slabMats, cx, y - 0.075, cz, { cast: false, receive: true });

    // A slim overhanging fascia adds crisp architectural linework.
    const fascia = 0.13;
    this.addBox(width + 0.1, fascia, 0.12, this.mats.offWhite, cx, y - 0.1, z1 + 0.02, { cast: false });
    this.addBox(width + 0.1, fascia, 0.12, this.mats.offWhite, cx, y - 0.1, z0 - 0.02, { cast: false });
    this.addBox(0.12, fascia, depth, this.mats.offWhite, x0 - 0.02, y - 0.1, cz, { cast: false });
    this.addBox(0.12, fascia, depth, this.mats.offWhite, x1 + 0.02, y - 0.1, cz, { cast: false });

    // Collision: one tall solid box per rooftop.
    this.world.addBox(x0, y - 32, z0, x1, y, z1, { kind: 'platform', label: id });

    const railZMin = z0 + 0.18;
    const railZMax = z1 - 0.18;
    if (options.railLeft) this.addRailAlongZ(x0, railZMin, railZMax, y);
    if (options.railRight) this.addRailAlongZ(x1, railZMin, railZMax, y);
    if (options.railBack) this.addRailAlongX(z1, x0 + 0.1, x1 - 0.1, y);
    if (options.railFront) this.addRailAlongX(z0, x0 + 0.1, x1 - 0.1, y);

    return bounds;
  }

  /** Glass-and-steel guard rail running along Z at a fixed X. */
  private addRailAlongZ(x: number, zMin: number, zMax: number, roofY: number): void {
    const length = zMax - zMin;
    const cz = (zMin + zMax) * 0.5;
    const railH = 1.05;
    const glass = this.mats.glassPane;
    this.addBox(0.032, 0.78, length - 0.14, glass, x, roofY + 0.55, cz, { cast: false, receive: false });
    this.addBox(0.085, 0.085, length, this.mats.dark, x, roofY + railH, cz, { cast: true });
    this.addBox(0.055, 0.05, length, this.mats.metalLight, x, roofY + 0.16, cz, { cast: false });
    const posts = Math.max(2, Math.ceil(length / 2.6));
    for (let i = 0; i <= posts; i++) {
      const pz = zMin + (length * i) / posts;
      this.addBox(0.08, railH + 0.02, 0.08, this.mats.dark, x, roofY + (railH + 0.02) * 0.5, pz, { cast: true });
    }
    this.world.addBox(x - 0.07, roofY, zMin, x + 0.07, roofY + railH + 0.02, zMax, {
      kind: 'railing',
      label: 'railing',
      mantle: false,
    });
  }

  /** Glass-and-steel guard rail running along X at a fixed Z. */
  private addRailAlongX(z: number, xMin: number, xMax: number, roofY: number): void {
    const length = xMax - xMin;
    const cx = (xMin + xMax) * 0.5;
    const railH = 1.05;
    this.addBox(length - 0.14, 0.78, 0.032, this.mats.glassPane, cx, roofY + 0.55, z, { cast: false, receive: false });
    this.addBox(length, 0.085, 0.085, this.mats.dark, cx, roofY + railH, z, { cast: true });
    this.addBox(length, 0.05, 0.055, this.mats.metalLight, cx, roofY + 0.16, z, { cast: false });
    const posts = Math.max(2, Math.ceil(length / 2.6));
    for (let i = 0; i <= posts; i++) {
      const px = xMin + (length * i) / posts;
      this.addBox(0.08, railH + 0.02, 0.08, this.mats.dark, px, roofY + (railH + 0.02) * 0.5, z, { cast: true });
    }
    this.world.addBox(xMin, roofY, z - 0.07, xMax, roofY + railH + 0.02, z + 0.07, {
      kind: 'railing',
      label: 'railing',
      mantle: false,
    });
  }

  /** Flush, walk-over glass skylight (no collision, purely architectural). */
  private addSkylight(x0: number, x1: number, z0: number, z1: number, roofY: number): void {
    const w = x1 - x0;
    const d = z1 - z0;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    this.addBox(w - 0.16, 0.04, d - 0.16, this.mats.glass, cx, roofY + 0.055, cz, { cast: false, receive: false });
    const frameH = 0.095;
    const bar = 0.1;
    this.addBox(w, frameH, bar, this.mats.dark, cx, roofY + 0.048, z0, { cast: false });
    this.addBox(w, frameH, bar, this.mats.dark, cx, roofY + 0.048, z1, { cast: false });
    this.addBox(bar, frameH, d, this.mats.dark, x0, roofY + 0.048, cz, { cast: false });
    this.addBox(bar, frameH, d, this.mats.dark, x1, roofY + 0.048, cz, { cast: false });
    const cols = Math.max(1, Math.floor(w / 1.7));
    for (let i = 1; i < cols; i++) {
      this.addBox(0.07, frameH, d, this.mats.dark, x0 + (w * i) / cols, roofY + 0.048, cz, { cast: false });
    }
    if (d > 2.6) {
      const rows = Math.floor(d / 2.2);
      for (let i = 1; i < rows; i++) {
        this.addBox(w, frameH, 0.06, this.mats.dark, cx, roofY + 0.048, z0 + (d * i) / rows, { cast: false });
      }
    }
  }

  private addFlagPole(x: number, z: number, roofY: number, extendDir: 1 | -1): void {
    const poleH = 4.6;
    this.addMesh(new THREE.CylinderGeometry(0.045, 0.06, poleH, 8), this.mats.dark, x, roofY + poleH * 0.5, z, {
      cast: true,
    });
    this.addBox(0.28, 0.1, 0.28, this.mats.dark, x, roofY + 0.05, z, { cast: false });
    const flagW = 1.45;
    const flagH = 0.82;
    const flag = this.addSignPlane(
      this.flagMaterial as THREE.MeshBasicMaterial,
      flagW,
      flagH,
      x + extendDir * (flagW * 0.5 + 0.05),
      roofY + poleH - 0.55,
      z,
      0,
    );
    flag.castShadow = false;
    this.addBox(flagW + 0.06, 0.05, 0.05, this.mats.dark, x + extendDir * (flagW * 0.5 + 0.05), roofY + poleH - 0.11, z, {
      cast: false,
    });
  }

  /** Overhead red ventilation duct with crawl clearance underneath for slides. */
  private addSlideDuct(spec: SlideDuctSpec): void {
    const { id, xMin, xMax, z, depth, roofY } = spec;
    const width = xMax - xMin;
    const cx = (xMin + xMax) * 0.5;
    const clearance = 1.08;
    const top = 2.2;
    const zMin = z - depth * 0.5;
    const zMax = z + depth * 0.5;

    // Collision: overhead housing + two chunky side supports.
    this.world.addBox(xMin, roofY + clearance, zMin, xMax, roofY + top, zMax, {
      kind: 'obstacle',
      label: id,
      mantle: false,
    });
    this.world.addBox(xMin - 0.3, roofY, zMin, xMin, roofY + top, zMax, {
      kind: 'obstacle',
      label: `${id}-support`,
      mantle: false,
    });
    this.world.addBox(xMax, roofY, zMin, xMax + 0.3, roofY + top, zMax, {
      kind: 'obstacle',
      label: `${id}-support`,
      mantle: false,
    });

    // Main white housing.
    const housingH = 0.98;
    const housingY = roofY + clearance + housingH * 0.5;
    this.addBox(width, housingH, depth, this.mats.white, cx, housingY, z, { cast: true, receive: true });
    // Red top cap with a crisp dark seam.
    this.addBox(width + 0.14, 0.14, depth + 0.14, this.mats.red, cx, roofY + top - 0.07, z, { cast: true });
    this.addBox(width + 0.16, 0.06, depth + 0.16, this.mats.dark, cx, roofY + top - 0.16, z, { cast: false });
    // Dark underside grille.
    this.addBox(width - 0.3, 0.05, depth - 0.25, this.mats.black, cx, roofY + clearance + 0.025, z, { cast: false });
    // Side supports.
    for (const side of [-1, 1]) {
      const sx = side < 0 ? xMin - 0.15 : xMax + 0.15;
      this.addBox(0.3, top, depth + 0.1, this.mats.whiteWarm, sx, roofY + top * 0.5, z, { cast: true });
      this.addBox(0.32, 0.16, depth + 0.14, this.mats.red, sx, roofY + 0.08, z, { cast: true });
      this.addBox(0.32, 0.14, depth + 0.14, this.mats.dark, sx, roofY + top - 0.07, z, { cast: true });
      // Louvres on the approach face of each support.
      for (let i = 0; i < 4; i++) {
        this.addBox(0.2, 0.04, 0.03, this.mats.dark, sx, roofY + 0.55 + i * 0.3, zMax + 0.065, { cast: false });
      }
    }

    // Twin exhaust fans on the red cap.
    const fanGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.08, 20);
    const fanOffset = Math.min(width * 0.28, 1.7);
    for (const side of [-1, 1]) {
      this.addMesh(fanGeo, this.mats.dark, cx + side * fanOffset, roofY + top + 0.035, z, { cast: false });
      this.addBox(0.46, 0.035, 0.06, this.mats.metalLight, cx + side * fanOffset, roofY + top + 0.08, z, { cast: false });
      this.addBox(0.06, 0.035, 0.46, this.mats.metalLight, cx + side * fanOffset, roofY + top + 0.08, z, { cast: false });
    }

    // "SLIDE" wayfinding plate bolted to the approach face.
    const signW = Math.min(3.5, width - 0.9);
    const signH = signW * 0.3;
    const sign = createSignMaterial({
      text: 'SLIDE',
      subtext: 'LOW CLEARANCE',
      bg: '#e51f2d',
      fg: '#ffffff',
      width: 512,
      height: 160,
      accent: 'rgba(0,0,0,0.2)',
    });
    this.addSignPlane(sign, signW, signH, cx, roofY + clearance + 0.58, zMax + 0.012, 0);

    // Painted floor chevrons leading into the opening.
    this.addChevronPad(cx, zMax + 1.65, Math.min(2.2, width * 0.5), 1.65, roofY);

    // Hazard stripes along the lower front edge.
    this.addBox(width, 0.07, 0.06, this.mats.dark, cx, roofY + clearance + 0.085, zMax + 0.01, { cast: false });
  }

  private addVaultBarrier(spec: (typeof VAULT_BARRIERS)[number]): void {
    const { id, x, z, roofY, width, depth, height } = spec;
    this.world.addBox(x - width * 0.5, roofY, z - depth * 0.5, x + width * 0.5, roofY + height, z + depth * 0.5, {
      kind: 'vault',
      label: id,
      vaultable: true,
      mantle: false,
    });

    this.addBox(width, height - 0.08, depth, this.mats.red, x, roofY + (height - 0.08) * 0.5, z, { cast: true });
    this.addBox(width + 0.08, 0.08, depth + 0.08, this.mats.redDeep, x, roofY + height - 0.04, z, { cast: true });
    this.addBox(width + 0.04, 0.1, depth + 0.04, this.mats.dark, x, roofY + 0.05, z, { cast: false });
    // White edge caps on the short sides.
    for (const side of [-1, 1]) {
      this.addBox(0.06, height - 0.12, depth + 0.02, this.mats.white, x + side * (width * 0.5 + 0.02), roofY + height * 0.5, z, {
        cast: false,
      });
    }
    // Vault plate on the approach face.
    const plateMat = createSignMaterial({
      text: 'VAULT',
      subtext: 'PRESS E',
      bg: '#b9141f',
      fg: '#ffffff',
      width: 512,
      height: 180,
      accent: 'rgba(255,255,255,0.16)',
    });
    const plateW = Math.min(1.9, width - 0.7);
    const plateH = plateW * 0.42;
    this.addSignPlane(plateMat, plateW, plateH, x, roofY + height * 0.55, z + depth * 0.5 + 0.012, 0);
    this.addSignPlane(plateMat, plateW, plateH, x, roofY + height * 0.55, z - depth * 0.5 - 0.012, Math.PI);
    // Dark slip-resistant grip strips across the top.
    for (let i = 0; i < 4; i++) {
      this.addBox(width - 0.25, 0.012, 0.045, this.mats.black, x, roofY + height + 0.004, z - depth * 0.3 + i * depth * 0.2, {
        cast: false,
      });
    }
  }

  private addACUnit(
    id: string,
    x: number,
    z: number,
    roofY: number,
    options: { w?: number; d?: number; h?: number } = {},
  ): void {
    const w = options.w ?? 1.7;
    const d = options.d ?? 1.2;
    const h = options.h ?? 0.94;
    this.world.addBox(x - w * 0.5, roofY, z - d * 0.5, x + w * 0.5, roofY + h, z + d * 0.5, {
      kind: 'vault',
      label: id,
      vaultable: true,
    });

    this.addBox(w + 0.1, 0.08, d + 0.1, this.mats.dark, x, roofY + 0.04, z, { cast: true });
    this.addBox(w, h - 0.08, d, this.mats.whiteWarm, x, roofY + 0.08 + (h - 0.08) * 0.5, z, { cast: true });
    // Red cap panel = optional Runner Vision vault route.
    this.addBox(w * 0.72, 0.065, d * 0.82, this.mats.red, x - w * 0.11, roofY + h + 0.02, z, { cast: true });
    this.addBox(w * 0.16, h - 0.44, 0.05, this.mats.red, x + w * 0.36, roofY + 0.25 + (h - 0.44) * 0.5, z + d * 0.5 + 0.012, {
      cast: false,
    });
    // Louvres on the front face (-Z and +Z both).
    for (let i = 0; i < 4; i++) {
      const ly = roofY + 0.28 + i * 0.105;
      this.addBox(w * 0.52, 0.045, 0.03, this.mats.dark, x - w * 0.12, ly, z + d * 0.5 + 0.012, { cast: false });
      this.addBox(w * 0.52, 0.045, 0.03, this.mats.dark, x - w * 0.12, ly, z - d * 0.5 - 0.012, { cast: false });
    }
    // Top fan assembly on the right side of the cap.
    const fanX = x + w * 0.22;
    const fanZ = z;
    const fanR = Math.min(w, d) * 0.22;
    this.addMesh(new THREE.CylinderGeometry(fanR, fanR, 0.08, 20), this.mats.dark, fanX, roofY + h + 0.085, fanZ, {
      cast: false,
    });
    this.addBox(fanR * 1.9, 0.035, 0.055, this.mats.metalLight, fanX, roofY + h + 0.135, fanZ, { cast: false });
    this.addBox(0.055, 0.035, fanR * 1.9, this.mats.metalLight, fanX, roofY + h + 0.135, fanZ, { cast: false });
    this.addMesh(new THREE.CylinderGeometry(fanR * 0.28, fanR * 0.28, 0.06, 12), this.mats.metal, fanX, roofY + h + 0.15, fanZ, {
      cast: false,
    });
  }

  private addWallRunWall(options: {
    id: string;
    x0: number;
    x1: number;
    z0: number;
    z1: number;
    yMin: number;
    yMax: number;
    visualMinY: number;
    panelBottom: number;
    panelTop: number;
    /** Which X face is the red running surface. */
    innerFace: 'left' | 'right';
    signMaterial: THREE.MeshBasicMaterial;
    signZ: number;
    signWidth: number;
    signHeight: number;
  }): void {
    const { id, x0, x1, z0, z1, yMin, yMax, visualMinY, panelBottom, panelTop, innerFace } = options;
    const cx = (x0 + x1) * 0.5;
    const cz = (z0 + z1) * 0.5;
    const width = x1 - x0;
    const length = z1 - z0;
    const visualH = yMax - visualMinY;

    this.world.addBox(x0, yMin, z0, x1, yMax, z1, {
      kind: 'wallrun',
      label: id,
      wallRun: true,
      mantle: false,
    });

    // Tall structural blade.
    this.addBox(width, visualH, length, this.mats.whiteWarm, cx, visualMinY + visualH * 0.5, cz, { cast: true });
    // Dark crown and base trims.
    this.addBox(width + 0.18, 0.28, length + 0.18, this.mats.dark, cx, yMax - 0.14, cz, { cast: true });
    this.addBox(width + 0.1, 0.5, length + 0.1, this.mats.dark, cx, visualMinY + 0.25, cz, { cast: false });
    // White structural ribs along the back face for visual depth.
    const ribs = Math.max(3, Math.floor(length / 5.5));
    for (let i = 0; i <= ribs; i++) {
      const rz = z0 + 0.25 + ((length - 0.5) * i) / ribs;
      const rx = innerFace === 'right' ? x1 + 0.08 : x0 - 0.08;
      this.addBox(0.2, visualH - 0.8, 0.38, this.mats.lightGrey, rx, visualMinY + visualH * 0.5, rz, { cast: true });
    }

    // Red running surface. A wall on the runner's right shows its -X face
    // (plane rotated -90° so forward is texture -U); a left wall shows +X.
    const wallOnRight = innerFace === 'right';
    const texture = wallOnRight ? this.wallRightTexture.clone() : this.wallLeftTexture.clone();
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(Math.max(1, length / 7), 1);
    texture.needsUpdate = true;
    const panelMat = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.46,
      metalness: 0.18,
      emissive: new THREE.Color(0x2c0508),
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
    });
    const panelH = panelTop - panelBottom;
    const panelY = (panelTop + panelBottom) * 0.5;
    const panelRotY = wallOnRight ? -Math.PI / 2 : Math.PI / 2;
    const panelX = wallOnRight ? x0 - 0.018 : x1 + 0.018;
    this.addMesh(new THREE.PlaneGeometry(length - 0.1, panelH), panelMat, panelX, panelY, cz, {
      cast: false,
      receive: false,
      rotY: panelRotY,
    });
    // Thin dark panel border strips top & bottom.
    this.addBox(width + 0.04, 0.1, length, this.mats.dark, cx, panelTop + 0.05, cz, { cast: false });
    this.addBox(width + 0.04, 0.1, length, this.mats.dark, cx, panelBottom - 0.05, cz, { cast: false });

    // Instruction plate near the start of the wall.
    const signX = wallOnRight ? x0 - 0.035 : x1 + 0.035;
    this.addSignPlane(options.signMaterial, options.signWidth, options.signHeight, signX, panelTop - 1.55, options.signZ, panelRotY);
  }

  // ===========================================================================
  // Section 1 — Movement tutorial
  // ===========================================================================

  private buildStartRoof(): void {
    const r = ROOFS.start;
    this.addRoof('start', r, {
      railLeft: true,
      railRight: true,
      railBack: true,
      style: 'offices',
      seed: 101,
    });

    // Start line paint behind the spawn point.
    this.addBox(3.6, 0.02, 0.16, this.mats.dark, 0, r.y + 0.026, 3.35, { cast: false, receive: false });
    this.addBox(3.6, 0.02, 0.06, this.mats.redGlow, 0, r.y + 0.03, 3.35, { cast: false, receive: false });

    // Rooftop access stairwell with a red door on the left.
    const houseX = -5.4;
    const houseZ = -2.7;
    const houseW = 2.2;
    const houseD = 2.6;
    const houseH = 2.85;
    this.world.addBox(houseX - houseW * 0.5, r.y, houseZ - houseD * 0.5, houseX + houseW * 0.5, r.y + houseH, houseZ + houseD * 0.5, {
      kind: 'obstacle',
      label: 'stairwell',
      mantle: true,
    });
    this.addBox(houseW, houseH, houseD, this.mats.whiteWarm, houseX, r.y + houseH * 0.5, houseZ, { cast: true });
    this.addBox(houseW + 0.24, 0.16, houseD + 0.24, this.mats.offWhite, houseX, r.y + houseH + 0.08, houseZ, { cast: true });
    this.addBox(houseW - 0.5, 0.08, houseD - 0.5, this.mats.lightGrey, houseX, r.y + houseH + 0.2, houseZ, { cast: false });
    // Red door on the +Z face.
    this.addBox(1.06, 2.2, 0.07, this.mats.dark, houseX, r.y + 1.1, houseZ + houseD * 0.5 + 0.04, { cast: true });
    this.addBox(0.92, 2.06, 0.06, this.mats.red, houseX, r.y + 1.04, houseZ + houseD * 0.5 + 0.07, { cast: true });
    this.addBox(0.06, 0.24, 0.07, this.mats.metalLight, houseX + 0.31, r.y + 1.04, houseZ + houseD * 0.5 + 0.11, { cast: false });
    const doorPlate = createSignMaterial({
      text: 'ROOF ACCESS',
      bg: '#111a24',
      fg: '#ffffff',
      width: 512,
      height: 120,
      accent: '#e51f2d',
    });
    this.addSignPlane(doorPlate, 1.7, 0.42, houseX, r.y + 2.5, houseZ + houseD * 0.5 + 0.045, 0);

    // Glass skylight on the right near the start.
    this.addSkylight(3.7, 6.5, -1.6, 2.2, r.y);

    // AC units off the racing line.
    this.addACUnit('ac-start-r', 5.55, -5.3, r.y, { w: 1.7, d: 1.2, h: 0.94 });
    this.addACUnit('ac-start-l', -5.55, -11.3, r.y, { w: 1.7, d: 1.2, h: 0.94 });

    // Guide chevrons to vault barrier then to the slide duct.
    this.addChevronPad(0, -0.35, 2.1, 1.65, r.y);
    this.addVaultBarrier(VAULT_BARRIERS[0]);
    this.addRouteLine(-0.55, -3.0, -0.55, -5.2, r.y);
    this.addRouteLine(0.55, -3.0, 0.55, -5.2, r.y);
    this.addSlideDuct(TUTORIAL_DUCT);

    // Launch pad before the first gap.
    this.addChevronPad(0, -15.95, 3.9, 2.15, r.y);
    this.addFlagPole(-7.15, -16.5, r.y, 1);
    this.addFlagPole(7.15, -16.5, r.y, -1);
  }

  // ===========================================================================
  // Section 2 — Rooftop jumps
  // ===========================================================================

  private buildRooftopJumps(): void {
    // --- Roof 2A -------------------------------------------------------------
    const a = ROOFS.p2a;
    this.addRoof('p2a', a, { railLeft: true, railRight: true, style: 'offices', seed: 111 });
    this.addSkylight(2.5, 4.8, -29.2, -23.2, a.y);
    this.addACUnit('ac-p2a', -4.25, -30.3, a.y);
    this.addChevronPad(3.2, -32.75, 3.3, 2.2, a.y);
    this.addEdgeSign(4.25, a.y, -33.05, 2.55, 0.8, 'JUMP', 'VEER RIGHT', '#111a24', '#ffffff', 5.45);
    this.addFlagPole(-5.55, -33.45, a.y, 1);
    this.addFlagPole(5.55, -33.45, a.y, -1);

    // --- Roof 2B -------------------------------------------------------------
    const b = ROOFS.p2b;
    this.addRoof('p2b', b, { railLeft: true, railRight: true, style: 'glass', seed: 112 });
    this.addACUnit('ac-p2b', 8.75, -43.4, b.y);
    this.addSkylight(5.1, 8.3, -46.2, -41.2, b.y);
    this.addChevronPad(2.6, -46.95, 3.5, 2.2, b.y);
    this.addEdgeSign(2.0, b.y, -47.2, 2.5, 0.8, 'JUMP', 'VEER LEFT', '#111a24', '#ffffff', 1.15);
    this.addFlagPole(1.05, -47.45, b.y, 1);
    this.addFlagPole(10.95, -47.45, b.y, -1);

    // --- Roof 2C -------------------------------------------------------------
    const c = ROOFS.p2c;
    this.addRoof('p2c', c, { railLeft: true, railRight: true, style: 'concrete', seed: 113 });
    this.addACUnit('ac-p2c', -3.85, -58.0, c.y);
    this.addSkylight(2.5, 4.35, -61.0, -55.2, c.y);
    this.addChevronPad(0, -62.8, 3.9, 2.2, c.y);
    this.addEdgeSign(3.65, c.y, -63.1, 2.5, 0.8, 'SPRINT', 'JUMP THE GAP', '#111a24', '#ffffff', 4.85);
    this.addFlagPole(-4.95, -63.4, c.y, 1);
    this.addFlagPole(4.95, -63.4, c.y, -1);

    // --- Roof 2D (checkpoint + bridge approach) ------------------------------
    const d = ROOFS.p2d;
    this.addRoof('p2d', d, { railLeft: true, railRight: true, style: 'offices', seed: 114 });
    this.addACUnit('ac-p2d', 4.25, -75.7, d.y, { w: 1.6, d: 1.15, h: 0.92 });
    this.addSkylight(1.4, 4.4, -70.8, -69.2, d.y);
    // Painted chevrons curve left toward the narrow bridge.
    this.addChevronPad(-3.1, -76.55, 2.3, 1.8, d.y);
    this.addRouteLine(-0.8, -75.1, -2.2, -75.9, d.y);
    this.addEdgeSign(-4.35, d.y, -77.5, 2.5, 0.8, 'BRIDGE', 'LEFT', '#e51f2d', '#ffffff', -5.5);
    this.addFlagPole(-5.55, -78.4, d.y, 1);
    this.addFlagPole(5.55, -78.4, d.y, -1);
  }

  /** Freestanding wayfinding sign near a roof edge; its slim post sits at the rail line. */
  private addEdgeSign(
    x: number,
    roofY: number,
    z: number,
    width: number,
    height: number,
    title: string,
    subtext: string,
    bg: string,
    fg: string,
    postX: number,
  ): void {
    const material = createSignMaterial({
      text: title,
      subtext,
      bg,
      fg,
      width: 560,
      height: 170,
      accent: bg.startsWith('#e5') || bg.startsWith('#e7') ? 'rgba(0,0,0,0.22)' : 'rgba(229,31,45,0.92)',
    });
    // Mounted high enough that even a full sprint-jump camera (eye ≈ 3.08 m
    // above the deck) passes cleanly underneath the plate and its post arm.
    const postH = 3.62;
    const signY = roofY + postH;
    this.addBox(width + 0.08, height + 0.08, 0.07, this.mats.dark, x, signY, z - 0.045, { cast: true });
    this.addSignPlane(material, width, height, x, signY, z, 0);
    this.addMesh(new THREE.CylinderGeometry(0.045, 0.055, postH, 8), this.mats.dark, postX, roofY + postH * 0.5, z - 0.09, {
      cast: true,
    });
    // Bracket arm from the post to the sign.
    const armCenter = (postX + x) * 0.5;
    this.addBox(Math.abs(postX - x) + 0.1, 0.06, 0.06, this.mats.dark, armCenter, signY - height * 0.25, z - 0.09, {
      cast: false,
    });
  }

  // ===========================================================================
  // Narrow bridge between 2D and the slide district
  // ===========================================================================

  private buildBridge(): void {
    const b = ROOFS.bridge;
    const cx = (b.x0 + b.x1) * 0.5;
    const cz = (b.z0 + b.z1) * 0.5;
    const width = b.x1 - b.x0;
    const depth = b.z1 - b.z0;

    // Deck.
    this.addBox(width, 0.16, depth, this.mats.white, cx, b.y - 0.08, cz, { cast: true, receive: true });
    this.world.addBox(b.x0, b.y - 0.6, b.z0, b.x1, b.y, b.z1, { kind: 'bridge', label: 'narrow-bridge' });

    // Red side walls (visual + collision) keep the runner on the bridge.
    const wallH = 1.05;
    const wallT = 0.12;
    for (const side of [-1, 1]) {
      const wx = side < 0 ? b.x0 - wallT * 0.5 : b.x1 + wallT * 0.5;
      this.addBox(wallT, wallH, depth + 0.1, this.mats.red, wx, b.y + wallH * 0.5 - 0.04, cz, { cast: true });
      this.addBox(wallT + 0.06, 0.1, depth + 0.16, this.mats.dark, wx, b.y + wallH - 0.02, cz, { cast: true });
      this.addBox(wallT + 0.05, 0.09, depth + 0.12, this.mats.redDeep, wx, b.y + 0.04, cz, { cast: false });
      this.world.addBox(
        wx - wallT * 0.5,
        b.y,
        b.z0 - 0.05,
        wx + wallT * 0.5,
        b.y + wallH,
        b.z1 + 0.05,
        { kind: 'railing', label: 'bridge-wall', mantle: false },
      );
      // Diagonal white chevrons along the outer face are suggested by small white ribs.
      for (let i = 0; i < 4; i++) {
        const rz = b.z0 + 0.6 + (i * (depth - 1.2)) / 3;
        this.addBox(wallT + 0.03, 0.34, 0.16, this.mats.white, wx, b.y + 0.55, rz, { cast: false, rotY: 0.5 * side });
      }
    }

    // Structure underneath: cross beams and suspension rods.
    for (const rz of [b.z0 + 0.8, cz, b.z1 - 0.8]) {
      this.addBox(width + 2.6, 0.32, 0.38, this.mats.dark, cx, b.y - 0.34, rz, { cast: true });
    }
    this.addBox(0.25, 0.3, depth + 0.2, this.mats.dark, b.x0 - 1.3, b.y - 0.34, cz, { cast: true });
    this.addBox(0.25, 0.3, depth + 0.2, this.mats.dark, b.x1 + 1.3, b.y - 0.34, cz, { cast: true });

    // Painted chevrons down the deck.
    this.addChevronPad(cx, cz, 1.7, 3.4, b.y);
  }

  // ===========================================================================
  // Section 3 — Slide district
  // ===========================================================================

  private buildSlideDistrict(): void {
    const r = ROOFS.slide;
    this.addRoof('slide', r, { railLeft: true, railRight: true, style: 'offices', seed: 121 });

    // Landing guidance from the bridge (x = -3.1) toward duct A (center -1.0).
    this.addRouteLine(-3.1, -84.3, -3.1, -85.6, r.y);
    this.addRouteLine(-3.1, -85.6, -1.6, -86.4, r.y);
    this.addChevronPad(-1.0, (DUCT_A.z + DUCT_A.depth * 0.5 + 1.65), 2.2, 1.65, r.y);
    this.addSlideDuct(DUCT_A);

    // Duct A exit → duct B.
    this.addRouteLine(-1.0, -92.6, 0.2, -94.4, r.y);
    this.addRouteLine(0.2, -94.4, 1.2, -96.5, r.y);
    this.addSlideDuct(DUCT_B);

    // Duct B exit → duct C.
    this.addRouteLine(1.2, -101.8, 0.4, -103.6, r.y);
    this.addRouteLine(0.4, -103.6, -0.2, -105.8, r.y);
    this.addSlideDuct(DUCT_C);

    // Launch to the wall-run roof.
    this.addRouteLine(-0.2, -111.0, 0, -114.4, r.y);
    this.addChevronPad(0.2, -116.75, 3.9, 2.1, r.y);

    // Off-route architecture.
    this.addACUnit('ac-slide-1', -5.2, -86.4, r.y, { w: 1.6, d: 1.15, h: 0.92 });
    this.addACUnit('ac-slide-2', 5.2, -104.6, r.y, { w: 1.6, d: 1.15, h: 0.92 });
    this.addSkylight(4.35, 5.75, -96.6, -93.1, r.y);
    this.addSkylight(-5.65, -4.3, -115.2, -112.9, r.y);
    this.addFlagPole(-6.15, -117.35, r.y, 1);
    this.addFlagPole(6.15, -117.35, r.y, -1);
  }

  // ===========================================================================
  // Section 4 — Wall run
  // ===========================================================================

  private buildWallRunSection(): void {
    const a = ROOFS.wallRunStart;
    this.addRoof('wallRunStart', a, { railLeft: true, style: 'glass', seed: 131 });

    // Right wall-run blade (surface faces -X / left).
    const rightWallSign = createSignMaterial({
      text: 'RUN THE WALL',
      subtext: 'SPACE · WALL JUMP',
      bg: '#101a24',
      fg: '#ffffff',
      width: 640,
      height: 170,
      accent: '#e51f2d',
    });
    this.addWallRunWall({
      id: 'wall-run-right',
      x0: 5.5,
      x1: 6.3,
      z0: -160.0,
      z1: -123.5,
      yMin: 14,
      yMax: 35.6,
      visualMinY: 13.2,
      panelBottom: 27.3,
      panelTop: 34.1,
      innerFace: 'right',
      signMaterial: rightWallSign,
      signZ: -130.2,
      signWidth: 3.9,
      signHeight: 1.06,
    });

    // Floor guidance toward the right-hand wall lane.
    this.addRouteLine(0.3, -123.1, 3.0, -125.2, a.y);
    this.addRouteLine(3.0, -125.2, 4.65, -127.0, a.y);
    this.addRouteLine(4.98, -127.6, 4.98, -131.0, a.y);
    this.addChevronPad(4.95, -133.6, 1.55, 3.3, a.y);
    this.addSkylight(-4.35, -1.15, -132.8, -127.0, a.y);
    this.addACUnit('ac-wall-a', -3.75, -124.9, a.y, { w: 1.55, d: 1.12, h: 0.9 });
    this.addFlagPole(-5.15, -136.35, a.y, 1);

    // --- Landing roof ---------------------------------------------------------
    const b = ROOFS.wallRunLanding;
    this.addRoof('wallRunLanding', b, { railLeft: true, railRight: true, style: 'offices', seed: 132 });
    this.addChevronPad(2.1, -169.65, 3.5, 2.2, b.y);
    this.addEdgeSign(5.85, b.y, -170.0, 2.7, 0.84, 'JUMP', 'SET UP THE COMBO', '#111a24', '#ffffff', 7.92);
    this.addACUnit('ac-wall-b', 5.85, -166.1, b.y, { w: 1.65, d: 1.15, h: 0.92 });
    this.addSkylight(-3.15, -0.55, -166.3, -163.9, b.y);
    this.addFlagPole(-3.95, -170.4, b.y, 1);
    this.addFlagPole(7.95, -170.4, b.y, -1);

    // Painted guide from gate toward the launch pad.
    this.addRouteLine(2.7, -164.4, 2.1, -168.3, b.y);
  }

  // ===========================================================================
  // Section 5 — Parkour combination
  // ===========================================================================

  private buildComboSection(): void {
    const a = ROOFS.comboStart;
    this.addRoof('comboStart', a, { railLeft: true, railRight: true, style: 'concrete', seed: 141 });

    this.addChevronPad(0, -178.3, 2.15, 1.65, a.y);
    this.addVaultBarrier(VAULT_BARRIERS[1]);

    // After the vault, guide left to the wall-run lane.
    this.addRouteLine(-0.5, -182.4, -1.4, -184.3, a.y);
    this.addRouteLine(-1.4, -184.3, -1.905, -185.8, a.y);
    this.addRouteLine(-1.905, -185.8, -1.905, -188.85, a.y);
    this.addChevronPad(-1.35, -187.7, 1.75, 2.1, a.y);

    this.addACUnit('ac-combo-a', 4.25, -177.0, a.y, { w: 1.65, d: 1.15, h: 0.92 });
    this.addSkylight(1.9, 4.6, -183.3, -182.0, a.y);
    this.addFlagPole(5.45, -188.4, a.y, -1);

    // Left wall-run blade (surface faces +X / right).
    const leftWallSign = createSignMaterial({
      text: 'RUN THE LEFT WALL',
      subtext: 'SPACE · JUMP ONTO IT',
      bg: '#101a24',
      fg: '#ffffff',
      width: 640,
      height: 170,
      accent: '#e51f2d',
    });
    this.addWallRunWall({
      id: 'wall-run-left',
      x0: -3.1,
      x1: -2.3,
      z0: -213.0,
      z1: -186.5,
      yMin: 14,
      yMax: 34.2,
      visualMinY: 13.4,
      panelBottom: 24.2,
      panelTop: 32.6,
      innerFace: 'left',
      signMaterial: leftWallSign,
      signZ: -189.4,
      signWidth: 3.7,
      signHeight: 1.05,
    });

    // --- Landing roof ---------------------------------------------------------
    const b = ROOFS.comboLanding;
    this.addRoof('comboLanding', b, { railRight: true, style: 'glass', seed: 142 });
    // Short left rail only after the wall blade ends, so it never pinches the landing lane.
    this.addRailAlongZ(b.x0, -215.82, -213.4, b.y);
    this.addSlideDuct(DUCT_D);
    this.addChevronPad(2.2, -214.25, 3.6, 1.95, b.y);
    this.addEdgeSign(5.45, b.y, -215.0, 2.55, 0.82, 'JUMP', 'FINAL SPRINT', '#111a24', '#ffffff', 7.92);
    this.addACUnit('ac-combo-b', 6.8, -201.8, b.y, { w: 1.6, d: 1.15, h: 0.92 });
    this.addSkylight(5.55, 7.45, -210.6, -208.2, b.y);
    this.addFlagPole(7.95, -215.4, b.y, -1);
  }

  // ===========================================================================
  // Section 6 — Final sprint
  // ===========================================================================

  private buildFinalSprint(): void {
    // --- 6A ------------------------------------------------------------------
    const a = ROOFS.finalA;
    this.addRoof('finalA', a, { railLeft: true, railRight: true, style: 'offices', seed: 151 });
    this.addChevronPad(2.5, -233.2, 3.3, 2.2, a.y);
    this.addEdgeSign(3.45, a.y, -234.25, 2.5, 0.8, 'JUMP', 'VEER RIGHT', '#111a24', '#ffffff', 4.42);
    this.addACUnit('ac-final-a', -3.15, -228.3, a.y, { w: 1.6, d: 1.15, h: 0.92 });
    this.addSkylight(2.65, 3.95, -228.4, -224.3, a.y);
    this.addFlagPole(-4.45, -234.5, a.y, 1);

    // --- 6B ------------------------------------------------------------------
    const b = ROOFS.finalB;
    this.addRoof('finalB', b, { railLeft: true, railRight: true, style: 'glass', seed: 152 });
    this.addChevronPad(2.5, -249.25, 3.15, 2.2, b.y);
    this.addEdgeSign(2.05, b.y, -250.3, 2.4, 0.8, 'JUMP', 'VEER LEFT', '#111a24', '#ffffff', 1.05);
    this.addACUnit('ac-final-b', 7.05, -247.2, b.y, { w: 1.6, d: 1.15, h: 0.92 });
    this.addSkylight(5.35, 7.5, -243.4, -241.1, b.y);
    this.addFlagPole(8.95, -250.55, b.y, -1);

    // --- 6C ------------------------------------------------------------------
    const c = ROOFS.finalC;
    this.addRoof('finalC', c, { railLeft: true, railRight: true, style: 'offices', seed: 153 });
    this.addChevronPad(0.45, -267.2, 3.3, 2.15, c.y);
    this.addEdgeSign(3.65, c.y, -268.2, 2.55, 0.82, 'FINAL JUMP', 'SPRINT FOR THE LINE', '#e51f2d', '#ffffff', 4.92);
    this.addACUnit('ac-final-c', -2.95, -261.4, c.y, { w: 1.6, d: 1.15, h: 0.92 });
    this.addSkylight(-0.95, 2.4, -263.4, -261.9, c.y);
    this.addFlagPole(-3.95, -268.55, c.y, 1);
    this.addFlagPole(4.95, -268.55, c.y, -1);

    // --- Finish roof ---------------------------------------------------------
    const f = ROOFS.finish;
    this.addRoof('finish', f, { railLeft: true, railRight: true, railFront: true, style: 'offices', seed: 154 });
    this.addChevronPad(0, -276.85, 3.4, 2.1, f.y);
    this.addChevronPad(0, -280.25, 3.4, 2.1, f.y);
    this.addRouteLine(0, -278.0, 0, -279.1, f.y);
    this.addRouteLine(0, -281.4, 0, -282.7, f.y);

    // Run-off architecture beyond the finish gantry.
    this.addSkylight(-1.65, 1.65, -292.6, -287.4, f.y);
    this.addACUnit('ac-finish-l', -4.75, -289.6, f.y, { w: 1.7, d: 1.2, h: 0.94 });
    this.addACUnit('ac-finish-r', 4.75, -289.6, f.y, { w: 1.7, d: 1.2, h: 0.94 });
    this.addFlagPole(-6.15, -293.55, f.y, 1);
    this.addFlagPole(6.15, -293.55, f.y, -1);
  }

  // ===========================================================================
  // Checkpoint gates & finish gantry
  // ===========================================================================

  private buildCheckpointGates(): void {
    const spans: Record<number, { xMin: number; xMax: number; roofY: number }> = {
      1: { xMin: ROOFS.start.x0, xMax: ROOFS.start.x1, roofY: ROOFS.start.y },
      2: { xMin: ROOFS.p2d.x0, xMax: ROOFS.p2d.x1, roofY: ROOFS.p2d.y },
      3: { xMin: ROOFS.slide.x0, xMax: ROOFS.slide.x1, roofY: ROOFS.slide.y },
      4: { xMin: -3.8, xMax: 7.8, roofY: ROOFS.wallRunLanding.y },
      5: { xMin: -1.7, xMax: 7.8, roofY: ROOFS.comboLanding.y },
    };
    const gateZ: Record<number, number> = { 1: -13.4, 2: -73.0, 3: -112.8, 4: -161.4, 5: -211.2 };

    for (const def of this.checkpoints) {
      if (def.index === 0) continue;
      const span = spans[def.index];
      const z = gateZ[def.index];
      if (!span || z === undefined) continue;
      const { xMin, xMax, roofY } = span;
      const width = xMax - xMin;
      const cx = (xMin + xMax) * 0.5;
      // 4.9 m posts leave the hanging plate fully above the jump-camera arc.
      const gateH = 4.9;

      // Posts: flush with existing rails on 1-3; explicit slim colliders when inset on 4-5.
      for (const px of [xMin, xMax]) {
        this.addBox(0.22, gateH, 0.22, this.mats.white, px, roofY + gateH * 0.5, z, { cast: true });
        this.addBox(0.09, gateH - 0.4, 0.24, this.mats.red, px, roofY + gateH * 0.5, z, { cast: false });
        this.addBox(0.3, 0.18, 0.3, this.mats.dark, px, roofY + 0.09, z, { cast: true });
        this.addBox(0.26, 0.14, 0.26, this.mats.redDeep, px, roofY + gateH + 0.07, z, { cast: true });
        if (def.index >= 4) {
          this.world.addBox(px - 0.11, roofY, z - 0.11, px + 0.11, roofY + gateH, z + 0.11, {
            kind: 'obstacle',
            label: `gate-${def.index}-post`,
            mantle: false,
          });
        }
      }
      // Cross beam + accent strips.
      this.addBox(width + 0.3, 0.24, 0.28, this.mats.red, cx, roofY + gateH, z, { cast: true });
      this.addBox(width + 0.1, 0.06, 0.32, this.mats.white, cx, roofY + gateH - 0.14, z, { cast: false });
      this.addBox(width + 0.1, 0.06, 0.32, this.mats.dark, cx, roofY + gateH + 0.14, z, { cast: false });
      // Overhead side braces.
      const brace = 0.85;
      this.addBox(0.12, 0.12, brace, this.mats.dark, xMin + brace * 0.38, roofY + gateH - brace * 0.38, z, {
        cast: false,
        rotZ: -Math.PI / 4,
      });
      this.addBox(0.12, 0.12, brace, this.mats.dark, xMax - brace * 0.38, roofY + gateH - brace * 0.38, z, {
        cast: false,
        rotZ: Math.PI / 4,
      });

      // Hanging checkpoint plate.
      const plateMat = createSignMaterial({
        text: `CHECKPOINT ${String(def.index).padStart(2, '0')}`,
        subtext: def.section.toUpperCase(),
        bg: '#111a24',
        fg: '#ffffff',
        width: 640,
        height: 170,
        accent: '#e51f2d',
      });
      const plateW = Math.min(3.6, width * 0.48);
      const plateH = plateW * (170 / 640);
      // Plate hangs directly beneath the beam; its lower edge sits ~3.8 m above
      // the deck, safely clear of a sprint-jumping camera.
      const plateY = roofY + gateH - 0.14 - plateH * 0.5;
      this.addBox(plateW + 0.1, plateH + 0.1, 0.07, this.mats.dark, cx, plateY, z - 0.045, { cast: true });
      this.addSignPlane(plateMat, plateW, plateH, cx, plateY, z, 0);
      // Painted red threshold strip under the gate (flush, no collision).
      this.addBox(width - 0.45, 0.022, 0.34, this.mats.redGlow, cx, roofY + 0.025, z, { cast: false, receive: false });
      this.addBox(width - 0.45, 0.022, 0.08, this.mats.white, cx, roofY + 0.028, z, { cast: false, receive: false });
    }
  }

  private buildFinish(): void {
    const f = ROOFS.finish;
    const z = FINISH_Z;
    const roofY = f.y;
    const halfSpan = 4.7;
    // Tall gantry: the 2 m FINISH plate hangs with its lower edge 3.3 m above
    // the deck, so crossing the line mid-jump never clips through the sign.
    const gateH = 6.0;
    const cx = 0;

    // Red gantry truss.
    for (const px of [-halfSpan, halfSpan]) {
      // Layered vertical pylon with white inner stripe.
      this.addBox(0.46, gateH, 0.46, this.mats.red, px, roofY + gateH * 0.5, z, { cast: true });
      this.addBox(0.14, gateH - 0.5, 0.48, this.mats.white, px, roofY + gateH * 0.5, z, { cast: false });
      this.addBox(0.62, 0.3, 0.62, this.mats.dark, px, roofY + 0.15, z, { cast: true });
      this.addBox(0.56, 0.26, 0.56, this.mats.dark, px, roofY + gateH + 0.1, z, { cast: true });
      this.world.addBox(px - 0.25, roofY, z - 0.25, px + 0.25, roofY + gateH, z + 0.25, {
        kind: 'obstacle',
        label: 'finish-post',
        mantle: false,
      });
    }
    this.addBox(halfSpan * 2 + 1.1, 0.72, 0.58, this.mats.red, cx, roofY + gateH + 0.05, z, { cast: true });
    this.addBox(halfSpan * 2 + 0.8, 0.18, 0.64, this.mats.white, cx, roofY + gateH - 0.34, z, { cast: false });
    this.addBox(halfSpan * 2 + 0.8, 0.18, 0.64, this.mats.dark, cx, roofY + gateH + 0.44, z, { cast: false });
    // Truss diagonals.
    const panels = 6;
    for (let i = 0; i < panels; i++) {
      const x = -halfSpan + ((i + 0.5) * (halfSpan * 2)) / panels;
      const sign = i % 2 === 0 ? 1 : -1;
      this.addBox(0.11, 0.11, 0.42, this.mats.white, x, roofY + gateH + 0.05, z, {
        cast: false,
        rotZ: sign * (Math.PI / 3.2),
      });
    }

    // Hanging FINISH plate.
    const finishMat = createSignMaterial({
      text: 'FINISH',
      subtext: 'ROOFTOP FLOW · SECTOR 07',
      bg: '#e51f2d',
      fg: '#ffffff',
      width: 820,
      height: 210,
      fontSize: 128,
      accent: 'rgba(0,0,0,0.22)',
    });
    const plateW = 7.9;
    const plateH = 2.0;
    const plateY = roofY + gateH - 0.55 - plateH * 0.5 - 0.15;
    this.addBox(plateW + 0.16, plateH + 0.16, 0.1, this.mats.dark, cx, plateY, z - 0.06, { cast: true });
    this.addSignPlane(finishMat, plateW, plateH, cx, plateY, z, 0);
    // Back-side plate so late finishers see branding from behind too.
    const backMat = createSignMaterial({
      text: 'ROOFTOP FLOW',
      subtext: 'RUN COMPLETE',
      bg: '#111a24',
      fg: '#ffffff',
      width: 600,
      height: 170,
      accent: '#e51f2d',
    });
    // Mounted on the far (-Z) face of the dark backing plate so it is only
    // visible to runners who have already crossed the line and look back.
    this.addSignPlane(backMat, 4.8, 1.36, cx, plateY, z - 0.135, Math.PI);
    for (const hx of [-2.6, 2.6]) {
      this.addBox(0.05, 0.65, 0.05, this.mats.dark, cx + hx, roofY + gateH - 0.45, z, { cast: false });
    }

    // Checkered line across the deck + red flanking strips.
    this.addMesh(new THREE.PlaneGeometry(9.0, 1.05), this.checkerMaterial, cx, roofY + 0.032, z, {
      cast: false,
      receive: false,
      rotX: -Math.PI / 2,
    });
    this.addBox(9.3, 0.022, 0.09, this.mats.redGlow, cx, roofY + 0.028, z + 0.6, { cast: false, receive: false });
    this.addBox(9.3, 0.022, 0.09, this.mats.redGlow, cx, roofY + 0.028, z - 0.6, { cast: false, receive: false });

    // Finishing flags flank the gantry from the roof-edge rail line.
    for (const sx of [-1, 1]) {
      const poleX = sx * 6.15;
      const poleH = 6.6;
      this.addMesh(new THREE.CylinderGeometry(0.04, 0.055, poleH, 8), this.mats.dark, poleX, roofY + poleH * 0.5, z, {
        cast: true,
      });
      const flag = this.addSignPlane(this.flagMaterial as THREE.MeshBasicMaterial, 1.5, 0.85, poleX - sx * 0.8, roofY + poleH - 0.62, z, 0);
      flag.castShadow = false;
    }

  }

  dispose(): void {
    this.group.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      const material = mesh.material;
      if (Array.isArray(material)) {
        for (const m of material) m.dispose();
      } else if (material) {
        material.dispose();
      }
    });
    this.baseRoofTexture.dispose();
    this.chevronMaterial.dispose();
    this.checkerMaterial.dispose();
    this.flagMaterial.dispose();
    this.wallLeftTexture.dispose();
    this.wallRightTexture.dispose();
    for (const m of this.signMaterials) m.dispose();
  }
}
