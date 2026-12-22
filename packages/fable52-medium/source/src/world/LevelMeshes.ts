import * as THREE from 'three';
import type { LevelData, Piece } from './Level.ts';
import type { LevelMaterials } from './Materials.ts';

type Face = 'px' | 'nx' | 'py' | 'ny' | 'pz' | 'nz';

/** Accumulates box faces into one geometry per material, with UVs measured in metres. */
class BoxBatch {
  private positions: number[] = [];
  private normals: number[] = [];
  private uvs: number[] = [];
  private indices: number[] = [];

  /** vOrigin: world height that maps to v = 0 on the side faces. */
  addFaces(p: { minX: number; maxX: number; minY: number; maxY: number; minZ: number; maxZ: number }, faces: Face[], vOrigin = 0): void {
    const { minX: x0, maxX: x1, minY: y0, maxY: y1, minZ: z0, maxZ: z1 } = p;
    for (const f of faces) {
      switch (f) {
        case 'px': this.quad([x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1], [1, 0, 0], [-z1, y0 - vOrigin, -z0, y0 - vOrigin, -z0, y1 - vOrigin, -z1, y1 - vOrigin]); break;
        case 'nx': this.quad([x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0], [-1, 0, 0], [z0, y0 - vOrigin, z1, y0 - vOrigin, z1, y1 - vOrigin, z0, y1 - vOrigin]); break;
        case 'pz': this.quad([x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1], [0, 0, 1], [x0, y0 - vOrigin, x1, y0 - vOrigin, x1, y1 - vOrigin, x0, y1 - vOrigin]); break;
        case 'nz': this.quad([x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0], [0, 0, -1], [-x1, y0 - vOrigin, -x0, y0 - vOrigin, -x0, y1 - vOrigin, -x1, y1 - vOrigin]); break;
        case 'py': this.quad([x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0], [0, 1, 0], [x0, -z1, x1, -z1, x1, -z0, x0, -z0]); break;
        case 'ny': this.quad([x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1], [0, -1, 0], [x0, z0, x1, z0, x1, z1, x0, z1]); break;
      }
    }
  }

  private quad(pos: number[], normal: number[], uv: number[]): void {
    const base = this.positions.length / 3;
    this.positions.push(...pos);
    for (let i = 0; i < 4; i++) this.normals.push(normal[0], normal[1], normal[2]);
    this.uvs.push(...uv);
    this.indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  build(material: THREE.Material): THREE.Mesh | null {
    if (this.indices.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

const SIDES: Face[] = ['px', 'nx', 'pz', 'nz'];
const ALL: Face[] = ['px', 'nx', 'pz', 'nz', 'py', 'ny'];

/** A railing drawn as bars and posts (its collision is a single thin box). */
function addRail(batch: BoxBatch, p: Piece): void {
  const alongX = p.maxX - p.minX > p.maxZ - p.minZ;
  const t = 0.07;
  const midY = (p.minY + p.maxY) / 2;
  const cx = (p.minX + p.maxX) / 2;
  const cz = (p.minZ + p.maxZ) / 2;
  const bar = (y0: number, y1: number): void => {
    batch.addFaces(
      alongX
        ? { minX: p.minX, maxX: p.maxX, minY: y0, maxY: y1, minZ: cz - t / 2, maxZ: cz + t / 2 }
        : { minX: cx - t / 2, maxX: cx + t / 2, minY: y0, maxY: y1, minZ: p.minZ, maxZ: p.maxZ },
      ALL,
    );
  };
  bar(p.maxY - t, p.maxY);
  bar(midY - t / 2, midY + t / 2);
  const length = alongX ? p.maxX - p.minX : p.maxZ - p.minZ;
  const posts = Math.max(2, Math.round(length / 1.5) + 1);
  for (let i = 0; i < posts; i++) {
    const s = (alongX ? p.minX : p.minZ) + (length - t) * (i / (posts - 1)) + t / 2;
    batch.addFaces(
      alongX
        ? { minX: s - t / 2, maxX: s + t / 2, minY: p.minY, maxY: p.maxY - t, minZ: cz - t / 2, maxZ: cz + t / 2 }
        : { minX: cx - t / 2, maxX: cx + t / 2, minY: p.minY, maxY: p.maxY - t, minZ: s - t / 2, maxZ: s + t / 2 },
      SIDES,
    );
  }
}

/** Builds the visible level: one merged mesh per material, so the whole course is ~8 draw calls. */
export function buildLevelMeshes(level: LevelData, mats: LevelMaterials): THREE.Group {
  const batches = {
    roof: new BoxBatch(), facade: new BoxBatch(), glass: new BoxBatch(), white: new BoxBatch(),
    grey: new BoxBatch(), dark: new BoxBatch(), red: new BoxBatch(), rail: new BoxBatch(),
  };
  for (const p of level.pieces) {
    switch (p.kind) {
      case 'building':
        batches.roof.addFaces(p, ['py']);
        batches.facade.addFaces(p, SIDES, p.maxY);
        break;
      case 'tower':
        batches.glass.addFaces(p, SIDES, p.maxY);
        batches.grey.addFaces(p, ['py']);
        break;
      case 'rail':
        addRail(batches.rail, p);
        break;
      default:
        batches[p.kind].addFaces(p, ALL);
    }
  }
  const group = new THREE.Group();
  for (const key of Object.keys(batches) as (keyof typeof batches)[]) {
    const mesh = batches[key].build(mats[key]);
    if (mesh) group.add(mesh);
  }

  // Translucent red banner inside the finish arch.
  const f = level.finish;
  const banner = new THREE.Mesh(
    new THREE.PlaneGeometry(f.maxX - f.minX, 4.2),
    new THREE.MeshBasicMaterial({ color: 0xff2030, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }),
  );
  banner.position.set((f.minX + f.maxX) / 2, f.y + 2.1, f.z);
  group.add(banner);
  return group;
}

export function disposeGroup(group: THREE.Object3D): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) mesh.geometry.dispose();
  });
}
