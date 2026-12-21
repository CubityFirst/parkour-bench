import { BufferAttribute, BufferGeometry, Color, type Matrix4, Vector3 } from 'three';
import type { Box } from './CollisionWorld';

const FACES: { n: [number, number, number]; c: [number, number, number][] }[] = [
  { n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
  { n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
  { n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

/**
 * Collects static geometry that shares a material into one buffer, i.e. one draw call.
 * UVs are in world metres divided by `tile`, so textures keep their scale on any box.
 */
export class MeshBatch {
  private readonly pos: number[] = [];
  private readonly nor: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];

  constructor(private readonly tile = 4) {}

  get empty(): boolean {
    return this.idx.length === 0;
  }

  box(b: Box, tint?: Color, uOffset = 0): void {
    for (const { n, c } of FACES) {
      const at = this.pos.length / 3;
      for (const [i, j, k] of c) {
        const x = i ? b.maxX : b.minX, y = j ? b.maxY : b.minY, z = k ? b.maxZ : b.minZ;
        this.pos.push(x, y, z);
        this.nor.push(...n);
        const [u, v] = n[1] ? [x, -z] : n[0] ? [-z * n[0], y] : [x * n[2], y];
        this.uv.push(u / this.tile + uOffset, v / this.tile);
        this.col.push(tint?.r ?? 1, tint?.g ?? 1, tint?.b ?? 1);
      }
      this.idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
    }
  }

  quad(points: Vector3[], normal: Vector3, uvs: [number, number][], shade: number[] = [1, 1, 1, 1]): void {
    const at = this.pos.length / 3;
    points.forEach((p, i) => {
      this.pos.push(p.x, p.y, p.z);
      this.nor.push(normal.x, normal.y, normal.z);
      this.uv.push(...uvs[i]);
      this.col.push(shade[i], shade[i], shade[i]);
    });
    this.idx.push(at, at + 1, at + 2, at, at + 2, at + 3);
  }

  geometry(g: BufferGeometry, m: Matrix4): void {
    const at = this.pos.length / 3;
    const p = g.getAttribute('position'), n = g.getAttribute('normal'), t = g.getAttribute('uv');
    const v = new Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
      v.fromBufferAttribute(n, i).transformDirection(m);
      this.nor.push(v.x, v.y, v.z);
      this.uv.push(t.getX(i), t.getY(i));
      this.col.push(1, 1, 1);
    }
    const index = g.getIndex()!;
    for (let i = 0; i < index.count; i++) this.idx.push(at + index.getX(i));
  }

  build(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(this.pos), 3));
    g.setAttribute('normal', new BufferAttribute(new Float32Array(this.nor), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2));
    g.setAttribute('color', new BufferAttribute(new Float32Array(this.col), 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}
