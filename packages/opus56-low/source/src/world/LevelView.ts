import {
  BufferGeometry, CanvasTexture, CircleGeometry, CylinderGeometry, DoubleSide, Group, InstancedMesh, type Material, Matrix4, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, MultiplyBlending, Object3D, PlaneGeometry, Quaternion, Vector3,
} from 'three';
import type { Box, Ramp } from './CollisionWorld';
import type { Finish, LevelData } from './Level';
import { generateCity } from './CityGenerator';
import { MeshBatch } from './MeshBatch';
import { createMaterials, TILE } from './Materials';
import { chevronTexture, finishTexture, SIGN_ROWS, signTexture } from './Textures';

const UP = new Vector3(0, 1, 0);

/** Builds all world meshes from level data: one merged mesh per material, plus small animated extras. */
export class LevelView {
  readonly group = new Group();
  private readonly flags: { mesh: Mesh; base: Float32Array; phase: number }[] = [];
  private readonly blades: InstancedMesh;
  private readonly dummy = new Object3D();

  constructor(private readonly level: LevelData) {
    const materials = createMaterials();
    const city = new Group();
    generateCity(level, materials, city);
    this.group.add(city);

    const batches = new Map<Finish, MeshBatch>();
    const batch = (f: Finish) => {
      let b = batches.get(f);
      if (!b) batches.set(f, (b = new MeshBatch(TILE[f])));
      return b;
    };
    for (const s of level.solids) batch(s.finish).box(s);
    for (const s of level.trims) batch(s.finish).box(s);
    for (const r of level.ramps) this.addRamp(batch('red'), batch('dark'), r);

    const tube = new CylinderGeometry(1, 1, 1, 8, 1);
    const rod = (f: Finish, a: Vector3, b: Vector3, radius: number) => {
      const dir = b.clone().sub(a);
      const m = new Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new Quaternion().setFromUnitVectors(UP, dir.clone().normalize()), new Vector3(radius, dir.length(), radius));
      batch(f).geometry(tube, m);
    };
    for (const p of level.poles) rod(p.finish, p.a, p.b, p.radius);
    for (const c of level.cables) rod('red', new Vector3(c.ax, c.ay, c.az), new Vector3(c.bx, c.by, c.bz), 0.045);

    for (const [finish, b] of batches) {
      const mesh = new Mesh(b.build(), materials[finish]);
      mesh.castShadow = finish !== 'bands' && finish !== 'punched' && finish !== 'curtain' && finish !== 'fins';
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    tube.dispose();

    this.group.add(this.contactShadows(), this.signs(materials), ...this.decals());
    this.blades = this.fans(materials);
    this.group.add(this.blades);
    this.addFlags();
  }

  update(time: number, eye: Vector3): void {
    for (const f of this.flags) {
      if (f.mesh.position.distanceToSquared(eye) > 110 * 110) continue;
      const p = f.mesh.geometry.getAttribute('position');
      for (let i = 0; i < p.count; i++) {
        const x = f.base[i * 3];
        p.setZ(i, Math.sin(x * 5 - time * 9 + f.phase) * 0.16 * x);
        p.setY(i, f.base[i * 3 + 1] - x * x * 0.12 + Math.sin(x * 3 - time * 6 + f.phase) * 0.05 * x);
      }
      p.needsUpdate = true;
    }
    this.level.fans.forEach((f, i) => {
      this.dummy.position.set(f.x, f.y + 0.035, f.z);
      this.dummy.rotation.y = time * 7 + i;
      this.dummy.scale.setScalar(f.radius);
      this.dummy.updateMatrix();
      this.blades.setMatrixAt(i, this.dummy.matrix);
    });
    this.blades.instanceMatrix.needsUpdate = true;
  }

  private addRamp(red: MeshBatch, dark: MeshBatch, r: Ramp): void {
    // Only the shapes the course uses: a wedge along z or x, high end given by `sign`.
    const at = (k: number, c: number, y: number) => {
      const along = r.axis === 'x' ? (r.sign > 0 ? r.minX + k * (r.maxX - r.minX) : r.maxX - k * (r.maxX - r.minX)) : r.sign > 0 ? r.minZ + k * (r.maxZ - r.minZ) : r.maxZ - k * (r.maxZ - r.minZ);
      const across = r.axis === 'x' ? r.minZ + c * (r.maxZ - r.minZ) : r.minX + c * (r.maxX - r.minX);
      return r.axis === 'x' ? new Vector3(along, y, across) : new Vector3(across, y, along);
    };
    const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const face = (b: MeshBatch, p: Vector3[], toward: Vector3) => {
      const n = p[1].clone().sub(p[0]).cross(p[2].clone().sub(p[0])).normalize();
      if (n.dot(toward) < 0) {
        p.reverse();
        n.negate();
      }
      b.quad(p, n, uv);
    };
    const mid = at(0.5, 0.5, r.minY);
    face(red, [at(0, 0, r.minY + 0.01), at(0, 1, r.minY + 0.01), at(1, 1, r.maxY), at(1, 0, r.maxY)], UP);
    face(dark, [at(1, 0, r.minY), at(1, 1, r.minY), at(1, 1, r.maxY), at(1, 0, r.maxY)], at(1, 0.5, r.minY).sub(mid));
    for (const c of [0, 1]) face(dark, [at(0, c, r.minY), at(1, c, r.minY), at(1, c, r.maxY), at(0, c, r.minY)], at(0.5, c, r.minY).sub(mid));
  }

  /** Soft darkening where objects meet the roof: cheap stand-in for ambient occlusion. */
  private contactShadows(): Mesh {
    const b = new MeshBatch();
    const uv: [number, number][] = [[0, 0], [1, 0], [1, 1], [0, 1]];
    const add = (box: Box, y: number) => {
      const r = Math.min(1.1, 0.35 + (box.maxY - box.minY) * 0.35);
      const h = y + 0.012;
      const inner = 0.62;
      const v = (x: number, z: number) => new Vector3(x, h, z);
      const { minX: a, maxX: c, minZ: d, maxZ: e } = box;
      b.quad([v(a, e + r), v(c, e + r), v(c, e), v(a, e)], UP, uv, [1, 1, inner, inner]);
      b.quad([v(c, d - r), v(a, d - r), v(a, d), v(c, d)], UP, uv, [1, 1, inner, inner]);
      b.quad([v(c + r, e), v(c + r, d), v(c, d), v(c, e)], UP, uv, [1, 1, inner, inner]);
      b.quad([v(a - r, d), v(a - r, e), v(a, e), v(a, d)], UP, uv, [1, 1, inner, inner]);
      for (const [x, z, sx, sz] of [[c, e, 1, 1], [a, e, -1, 1], [c, d, 1, -1], [a, d, -1, -1]]) {
        // Quarter fan so corners fade round instead of leaving notches.
        for (let i = 0; i < 4; i++) {
          const t0 = (i / 4) * (Math.PI / 2), t1 = ((i + 1) / 4) * (Math.PI / 2);
          const p0 = v(x + Math.cos(t0) * r * sx, z + Math.sin(t0) * r * sz), p1 = v(x + Math.cos(t1) * r * sx, z + Math.sin(t1) * r * sz);
          const tri = sx * sz > 0 ? [v(x, z), p1, p0, v(x, z)] : [v(x, z), p0, p1, v(x, z)];
          b.quad(tri, UP, uv, [inner, 1, 1, inner]);
        }
      }
    };
    for (const c of this.level.contacts) add(c.box, c.y);
    const mesh = new Mesh(b.build(), new MeshBasicMaterial({
      vertexColors: true, blending: MultiplyBlending, premultipliedAlpha: true, transparent: true, depthWrite: false, toneMapped: false, fog: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    }));
    mesh.renderOrder = 1;
    return mesh;
  }

  private signs(materials: Record<Finish, Material>): Group {
    const g = new Group();
    const face = new MeshBatch(), frame = new MeshBatch();
    const plane = new PlaneGeometry(1, 1);
    const block = new CylinderGeometry(0.7072, 0.7072, 1, 4, 1).rotateY(Math.PI / 4);
    for (const s of this.level.signs) {
      const uv = plane.getAttribute('uv');
      const base = 1 - (s.art + 1) / SIGN_ROWS;
      [[0, 1], [1, 1], [0, 0], [1, 0]].forEach(([u, v], i) => uv.setXY(i, u, base + v / SIGN_ROWS));
      const q = new Quaternion().setFromAxisAngle(UP, s.ry);
      const n = new Vector3(0, 0, 1).applyQuaternion(q);
      const c = new Vector3(s.x, s.y, s.z);
      face.geometry(plane, new Matrix4().compose(c.clone().addScaledVector(n, 0.16), q, new Vector3(s.w, s.h, 1)));
      frame.geometry(block, new Matrix4().compose(c, q, new Vector3(s.w + 0.3, s.h + 0.3, 0.3)));
      for (const k of [-0.3, 0.3]) {
        const foot = new Vector3(s.w * k, -s.h / 2 - 1.2, -0.1).applyQuaternion(q).add(c);
        frame.geometry(block, new Matrix4().compose(foot, q, new Vector3(0.22, 2.6, 0.22)));
      }
    }
    const faces = new Mesh(face.build(), new MeshStandardMaterial({ map: signTexture(), roughness: 0.55 }));
    faces.receiveShadow = true;
    const frames = new Mesh(frame.build(), materials.grey);
    frames.castShadow = true;
    g.add(faces, frames);
    return g;
  }

  private decals(): Mesh[] {
    const floor = new MeshBatch(), gate = new MeshBatch();
    const plane = new PlaneGeometry(1, 1);
    const flat = plane.clone().rotateX(-Math.PI / 2);
    for (const d of this.level.decals) {
      const q = new Quaternion().setFromAxisAngle(UP, d.ry);
      const upright = d.art === 'finish';
      (upright ? gate : floor).geometry(upright ? plane : flat, new Matrix4().compose(new Vector3(d.x, d.y, d.z), q, upright ? new Vector3(d.w, d.d, 1) : new Vector3(d.w, 1, d.d)));
    }
    return [[floor, chevronTexture()], [gate, finishTexture()]].map(([b, map]) => {
      const mesh = new Mesh((b as MeshBatch).build(), new MeshStandardMaterial({
        map: map as CanvasTexture, transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      mesh.receiveShadow = true;
      mesh.renderOrder = 2;
      return mesh;
    });
  }

  private fans(materials: Record<Finish, Material>): InstancedMesh {
    const wells = new MeshBatch();
    const disc = new CircleGeometry(1, 20).rotateX(-Math.PI / 2);
    for (const f of this.level.fans) wells.geometry(disc, new Matrix4().compose(new Vector3(f.x, f.y + 0.015, f.z), new Quaternion(), new Vector3(f.radius * 1.1, 1, f.radius * 1.1)));
    this.group.add(new Mesh(wells.build(), materials.dark));
    const blades = new MeshBatch();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = (r: number, o: number, y: number) => new Vector3(Math.cos(a + o) * r, y, Math.sin(a + o) * r);
      blades.quad([p(0.14, 0.3, 0.03), p(0.95, 0.5, 0.06), p(0.95, 0, 0), p(0.14, -0.3, 0)], UP, [[0, 0], [1, 0], [1, 1], [0, 1]]);
    }
    const material = (materials.metal as MeshStandardMaterial).clone();
    material.side = DoubleSide;
    const mesh = new InstancedMesh(blades.build(), material, this.level.fans.length);
    mesh.frustumCulled = false;
    return mesh;
  }

  private addFlags(): void {
    const material = new MeshStandardMaterial({ color: '#f5711c', roughness: 0.8, side: DoubleSide });
    this.level.flags.forEach((f, i) => {
      const g: BufferGeometry = new PlaneGeometry(1.5, 0.85, 8, 2).translate(0.75, 0, 0);
      const mesh = new Mesh(g, material);
      mesh.position.set(f.x, f.y, f.z);
      mesh.scale.setScalar(f.size);
      mesh.rotation.y = -0.5 + (i % 3) * 0.12;
      this.group.add(mesh);
      this.flags.push({ mesh, base: Float32Array.from(g.getAttribute('position').array), phase: i * 1.7 });
    });
  }
}
