import {
  BoxGeometry,
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CollisionWorld, SURF } from './CollisionWorld';
import { buildLevel, type LevelData, type PartDef } from './levelData';
import { boxWithWorldUVs, type GameMaterials } from './Materials';
import { PALETTE } from './Palette';

type MatKey = 'roof' | 'facade' | 'glass' | 'red' | 'redDark' | 'metal' | 'dark' | 'decal' | 'white';

/** Texture tile size in metres for each material. */
const TILE: Record<MatKey, number> = {
  roof: 6,
  facade: 24,
  glass: 30,
  red: 4,
  redDark: 4,
  metal: 1.2,
  dark: 2,
  decal: 4,
  white: 6,
};

function materialFor(part: PartDef): MatKey {
  switch (part.kind) {
    case 'building':
    case 'wall':
      return 'facade';
    case 'glass':
      return 'glass';
    case 'slab':
      return part.color === PALETTE.grey ? 'metal' : 'roof';
    case 'crate':
    case 'duct':
    case 'gate':
    case 'pipe':
      return 'red';
    case 'ductLeg':
      return 'redDark';
    case 'door':
      return part.color === PALETTE.white ? 'white' : 'red';
    case 'antenna':
      return part.color === PALETTE.grey ? 'metal' : 'red';
    case 'ac':
    case 'vent':
      return 'metal';
    case 'railing':
      return 'white';
    case 'skylight':
      return 'dark';
    case 'decal':
      return 'decal';
    default:
      return 'white';
  }
}

/**
 * Builds the playable level: one merged mesh per material (so the whole course
 * is about ten draw calls) plus the collision boxes that drive the physics.
 */
export class Level {
  readonly group = new Group();
  readonly world = new CollisionWorld();
  readonly data: LevelData;
  readonly checkpointMarkers: Mesh[] = [];
  finishMarker!: Mesh;

  private geometries: BufferGeometry[] = [];

  constructor(private readonly materials: GameMaterials) {
    this.data = buildLevel();
    this.buildCollision();
    this.buildMeshes();
    this.buildTriggerMarkers();
  }

  private buildCollision(): void {
    for (const p of this.data.parts) {
      if (!(p.flags & SURF.SOLID)) continue;
      this.world.addSpec({
        cx: (p.minX + p.maxX) / 2,
        cz: (p.minZ + p.maxZ) / 2,
        bottom: p.bottom,
        top: p.top,
        sx: p.maxX - p.minX,
        sz: p.maxZ - p.minZ,
        flags: p.flags,
      });
    }
    this.world.build();
  }

  private buildMeshes(): void {
    const buckets = new Map<MatKey, BufferGeometry[]>();
    const push = (key: MatKey, geo: BufferGeometry): void => {
      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
      }
      list.push(geo);
    };

    const box = (
      key: MatKey,
      minX: number,
      maxX: number,
      minZ: number,
      maxZ: number,
      bottom: number,
      top: number,
    ): void => {
      const w = Math.max(maxX - minX, 0.02);
      const h = Math.max(top - bottom, 0.02);
      const d = Math.max(maxZ - minZ, 0.02);
      const geo = boxWithWorldUVs(w, h, d, TILE[key]);
      geo.translate((minX + maxX) / 2, bottom + h / 2, (minZ + maxZ) / 2);
      push(key, geo);
    };

    for (const p of this.data.parts) {
      if (p.kind === 'building') {
        // Buildings get a clean concrete cap and a glazed facade below it,
        // which is what gives the rooftops their bright, graphic silhouette.
        const capBottom = Math.max(p.bottom, p.top - 0.55);
        box('roof', p.minX, p.maxX, p.minZ, p.maxZ, capBottom, p.top);
        if (capBottom > p.bottom) {
          box('facade', p.minX + 0.08, p.maxX - 0.08, p.minZ + 0.08, p.maxZ - 0.08, p.bottom, capBottom);
        }
        continue;
      }
      if (p.kind === 'wall') {
        const capBottom = Math.max(p.bottom, p.top - 0.6);
        box('roof', p.minX, p.maxX, p.minZ, p.maxZ, capBottom, p.top);
        box('facade', p.minX, p.maxX, p.minZ, p.maxZ, p.bottom, capBottom);
        continue;
      }
      box(materialFor(p), p.minX, p.maxX, p.minZ, p.maxZ, p.bottom, p.top);
    }

    for (const [key, geos] of buckets) {
      const merged = mergeGeometries(geos, false);
      if (!merged) continue;
      for (const g of geos) g.dispose();
      merged.computeBoundingSphere();
      this.geometries.push(merged);
      const mesh = new Mesh(merged, this.materials[key]);
      mesh.castShadow = key !== 'decal';
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
  }

  /** Translucent red curtains that make checkpoints and the finish readable. */
  private buildTriggerMarkers(): void {
    const mkMaterial = (opacity: number): MeshBasicMaterial =>
      new MeshBasicMaterial({
        color: PALETTE.red,
        transparent: true,
        opacity,
        side: DoubleSide,
        depthWrite: false,
        fog: true,
      });

    for (const cp of this.data.checkpoints) {
      const width = cp.maxZ - cp.minZ;
      const geo = new BoxGeometry(0.12, 2.4, width);
      const mesh = new Mesh(geo, mkMaterial(0.26));
      mesh.position.set((cp.minX + cp.maxX) / 2, cp.y + 1.2, (cp.minZ + cp.maxZ) / 2);
      mesh.renderOrder = 2;
      this.geometries.push(geo);
      this.group.add(mesh);
      this.checkpointMarkers.push(mesh);
    }

    const f = this.data.finish;
    const geo = new BoxGeometry(0.16, 4.6, f.maxZ - f.minZ);
    this.finishMarker = new Mesh(geo, mkMaterial(0.34));
    this.finishMarker.position.set((f.minX + f.maxX) / 2, f.y + 2.3, (f.minZ + f.maxZ) / 2);
    this.finishMarker.renderOrder = 2;
    this.geometries.push(geo);
    this.group.add(this.finishMarker);
  }

  /** Dims a checkpoint curtain once it has been collected. */
  setCheckpointActivated(index: number, activated: boolean): void {
    const mesh = this.checkpointMarkers[index];
    if (!mesh) return;
    const mat = mesh.material as MeshBasicMaterial;
    mat.opacity = activated ? 0.07 : 0.26;
  }

  resetMarkers(): void {
    for (let i = 0; i < this.checkpointMarkers.length; i++) this.setCheckpointActivated(i, false);
  }

  get spawnPoint(): Vector3 {
    return new Vector3(this.data.spawn.x, this.data.spawn.y, this.data.spawn.z);
  }

  dispose(): void {
    for (const g of this.geometries) g.dispose();
    this.geometries.length = 0;
    for (const m of this.checkpointMarkers) (m.material as MeshBasicMaterial).dispose();
    (this.finishMarker.material as MeshBasicMaterial).dispose();
    this.group.clear();
  }
}
