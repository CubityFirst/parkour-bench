import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CollisionWorld } from './CollisionWorld';
import { buildLevelData, LevelData, MatKey, V3 } from './LevelData';
import { createMaterials, MaterialSet } from './Materials';

/**
 * Level - turns the declarative LevelData into renderable meshes and a
 * CollisionWorld. All static boxes that share a material are merged into one
 * mesh, so the whole route renders in about a dozen draw calls.
 */
export class Level {
  readonly data: LevelData;
  readonly world = new CollisionWorld();
  readonly root = new THREE.Group();
  readonly materials: MaterialSet;
  private readonly geometries: THREE.BufferGeometry[] = [];
  private readonly extraDispose: Array<{ dispose(): void }> = [];

  constructor(maxAnisotropy: number) {
    this.data = buildLevelData();
    this.materials = createMaterials(maxAnisotropy);
    this.root.name = 'level';
    this.buildColliders();
    this.buildMeshes();
    this.buildFinishSign();
  }

  private buildColliders(): void {
    for (const s of this.data.solids) {
      if (s.collide) this.world.add(s.lo, s.hi, { runnable: s.runnable, tag: s.tag });
    }
  }

  private buildMeshes(): void {
    const groups = new Map<MatKey, THREE.BufferGeometry[]>();
    const push = (key: MatKey, g: THREE.BufferGeometry) => {
      let list = groups.get(key);
      if (!list) { list = []; groups.set(key, list); }
      list.push(g);
    };

    for (const s of this.data.solids) {
      if (!s.visual) continue;
      push(s.mat, boxGeometry(s.lo, s.hi, this.materials.tiles[s.mat]));
    }
    for (const c of this.data.cyls) {
      const g = new THREE.CylinderGeometry(c.r, c.r, c.len, 14, 1);
      if (c.axis === 'z') g.rotateX(Math.PI / 2);
      else if (c.axis === 'x') g.rotateZ(Math.PI / 2);
      g.translate(c.x, c.y, c.z);
      push(c.mat, g);
    }

    for (const [key, list] of groups) {
      const merged = mergeGeometries(list, false);
      list.forEach(g => g.dispose());
      if (!merged) continue;
      this.geometries.push(merged);
      const mesh = new THREE.Mesh(merged, this.materials.mats[key]);
      mesh.name = `level-${key}`;
      mesh.castShadow = key !== 'mark';
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.root.add(mesh);
    }
  }

  /** "FINISH" lettering on both faces of the finish beam. */
  private buildFinishSign(): void {
    const f = this.data.finish;
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 128;
    const g = c.getContext('2d')!;
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = '#ffffff';
    g.font = '800 92px "Segoe UI", Helvetica, Arial, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const text = 'F I N I S H';
    g.fillText(text, c.width / 2, c.height / 2 + 4);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false });
    const geo = new THREE.PlaneGeometry(9, 1.125);
    const y = f.top + 5.8;
    const front = new THREE.Mesh(geo, mat);
    front.position.set((f.x0 + f.x1) / 2, y, f.z + 0.47);
    const back = new THREE.Mesh(geo, mat);
    back.position.set((f.x0 + f.x1) / 2, y, f.z - 0.47);
    back.rotation.y = Math.PI;
    this.root.add(front, back);
    this.extraDispose.push(tex, mat, geo);
  }

  dispose(): void {
    this.geometries.forEach(g => g.dispose());
    this.extraDispose.forEach(d => d.dispose());
    this.materials.dispose();
  }
}

/**
 * A box whose UVs come from world-space coordinates, so textures stay
 * continuous across neighbouring boxes and window rows line up at every height.
 */
export function boxGeometry(lo: V3, hi: V3, tile: [number, number]): THREE.BufferGeometry {
  const w = hi[0] - lo[0], h = hi[1] - lo[1], d = hi[2] - lo[2];
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const nor = g.attributes.normal as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const [tu, tv] = tile;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const nx = Math.abs(nor.getX(i)), ny = Math.abs(nor.getY(i));
    if (nx > 0.5) uv.setXY(i, z / tu, y / tv);
    else if (ny > 0.5) uv.setXY(i, x / tu, z / tu);
    else uv.setXY(i, x / tu, y / tv);
  }
  return g;
}
