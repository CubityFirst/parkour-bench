/** Turns level data into scene objects. Static geometry is merged per material. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Box } from './CollisionWorld';
import type { Decor, LevelData } from './Level';
import { billboardTexture, type Materials } from './materials';

type Key = keyof Materials;

class Batcher {
  private groups = new Map<Key, THREE.BufferGeometry[]>();

  add(key: Key, geo: THREE.BufferGeometry): void {
    const list = this.groups.get(key) ?? [];
    list.push(geo.index ? geo.toNonIndexed() : geo);
    if (geo.index) geo.dispose();
    this.groups.set(key, list);
  }

  /** Box between two corners with UVs in world units (one texture tile per 2.5 m). */
  box(key: Key, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): void {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0;
    const geo = new THREE.BoxGeometry(w, h, d);
    const uv = geo.attributes.uv as THREE.BufferAttribute;
    const sizes = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let face = 0; face < 6; face++) {
      for (let i = 0; i < 4; i++) {
        const n = face * 4 + i;
        uv.setXY(n, (uv.getX(n) * sizes[face][0]) / 2.5, (uv.getY(n) * sizes[face][1]) / 2.5);
      }
    }
    geo.translate(x0 + w / 2, y0 + h / 2, z0 + d / 2);
    this.add(key, geo);
  }

  cylinder(key: Key, a: THREE.Vector3, b: THREE.Vector3, r: number, segments = 8): void {
    const dir = b.clone().sub(a);
    const geo = new THREE.CylinderGeometry(r, r, dir.length(), segments);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
    const mid = a.clone().add(b).multiplyScalar(0.5);
    geo.translate(mid.x, mid.y, mid.z);
    this.add(key, geo);
  }

  build(materials: Materials, parent: THREE.Object3D): void {
    for (const [key, list] of this.groups) {
      const geo = mergeGeometries(list);
      list.forEach((g) => g.dispose());
      const mesh = new THREE.Mesh(geo, materials[key]);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
    }
    this.groups.clear();
  }
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export class LevelMesh {
  readonly group = new THREE.Group();
  private flags: THREE.Mesh[] = [];
  private beacon!: THREE.Mesh;

  constructor(level: LevelData, materials: Materials) {
    const batch = new Batcher();
    for (const b of level.world.boxes) this.solid(batch, b);
    for (const d of level.decor) this.prop(batch, d, materials);
    for (const zip of level.zips) {
      const a = v(zip.a.x, zip.a.y, zip.a.z), b = v(zip.b.x, zip.b.y, zip.b.z);
      batch.cylinder('dark', a, b, 0.055);
      batch.cylinder('red', a, a.clone().lerp(b, 0.05), 0.085);
    }
    batch.build(materials, this.group);

    const f = level.finish;
    this.beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(1.2, 1.2, 60, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xff2a30, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false }),
    );
    this.beacon.position.set((f.minX + f.maxX) / 2, f.y + 35, f.minZ + 2);
    this.group.add(this.beacon);
  }

  private solid(batch: Batcher, b: Box): void {
    if (b.style === 'hidden') return;
    if (b.style === 'building') {
      batch.box('building', b.minX, b.minY, b.minZ, b.maxX, b.maxY - 0.5, b.maxZ);
      return;
    }
    const key: Key = b.style === 'glass' ? 'tower' : b.style;
    batch.box(key, b.minX, b.minY, b.minZ, b.maxX, b.maxY, b.maxZ);
    // Cap the housings so they read as built objects rather than blocks.
    if (b.style === 'vent') {
      batch.box('white', b.minX - 0.05, b.maxY, b.minZ - 0.08, b.maxX + 0.05, b.maxY + 0.12, b.maxZ + 0.08);
      const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
      const r = Math.min(b.maxX - b.minX, b.maxZ - b.minZ) * 0.3;
      batch.cylinder('dark', v(cx, b.maxY + 0.1, cz), v(cx, b.maxY + 0.25, cz), Math.max(0.2, r), 16);
    }
    if (b.style === 'wallrun') {
      batch.box('white', b.minX - 0.1, b.maxY, b.minZ - 0.1, b.maxX + 0.1, b.maxY + 0.3, b.maxZ + 0.1);
      batch.box('metal', b.minX + 0.2, 0, b.minZ + 0.2, b.maxX - 0.2, b.minY, b.maxZ - 0.2);
    }
  }

  private prop(batch: Batcher, d: Decor, materials: Materials): void {
    switch (d.type) {
      case 'roof': {
        const { minX: x0, maxX: x1, minZ: z0, maxZ: z1, top } = d;
        batch.box('roof', x0, top - 0.5, z0, x1, top, z1);
        // Cornice hanging just outside the walkable edge.
        const e = 0.3;
        batch.box('white', x0 - e, top - 0.55, z0 - e, x1 + e, top - 0.12, z0);
        batch.box('white', x0 - e, top - 0.55, z1, x1 + e, top - 0.12, z1 + e);
        batch.box('white', x0 - e, top - 0.55, z0, x0, top - 0.12, z1);
        batch.box('white', x1, top - 0.55, z0, x1 + e, top - 0.12, z1);
        // Raised-looking trim just inside the edge.
        const trim = (ax: number, az: number, bx: number, bz: number) =>
          batch.box('concrete', ax, top - 0.02, az, bx, top + 0.008, bz);
        trim(x0, z0, x1, z0 + 0.28);
        trim(x0, z1 - 0.28, x1, z1);
        trim(x0, z0 + 0.28, x0 + 0.28, z1 - 0.28);
        trim(x1 - 0.28, z0 + 0.28, x1, z1 - 0.28);
        // Flush drainage grates off the running line.
        for (let z = z0 + 6, side = 1; z < z1 - 6; z += 13, side = -side) {
          const cx = (x0 + x1) / 2 + side * Math.min(4.2, (x1 - x0) / 2 - 2);
          batch.box('dark', cx - 1.1, top - 0.02, z, cx + 1.1, top + 0.012, z + 2);
          for (let i = 0; i < 6; i++) batch.box('metal', cx - 1, top, z + 0.15 + i * 0.32, cx + 1, top + 0.025, z + 0.27 + i * 0.32);
        }
        // Service gear hung off the facades, clear of the running surface.
        for (let z = z0 + 4; z < z1 - 3; z += 9) {
          batch.box('vent', x0 - 1.1, top - 3.2, z, x0 - 0.02, top - 2.2, z + 1.8);
          batch.box('vent', x1 + 0.02, top - 5.4, z + 3, x1 + 1.1, top - 4.4, z + 4.8);
        }
        batch.cylinder('red', v(x0 - 0.45, top - 14, z0 + 1.5), v(x0 - 0.45, top - 0.6, z0 + 1.5), 0.28);
        break;
      }
      case 'rail': {
        const alongX = d.maxX - d.minX > d.maxZ - d.minZ;
        const len = alongX ? d.maxX - d.minX : d.maxZ - d.minZ;
        const x = (d.minX + d.maxX) / 2, z = (d.minZ + d.maxZ) / 2;
        const n = Math.ceil(len / 2.2);
        const at = (t: number, y: number) => alongX ? v(d.minX + len * t, y, z) : v(x, y, d.minZ + len * t);
        for (let i = 0; i <= n; i++) batch.cylinder('metal', at(i / n, d.y), at(i / n, d.y + 1), 0.045, 6);
        for (const h of [0.55, 1]) batch.cylinder('white', at(0, d.y + h), at(1, d.y + h), 0.05, 6);
        break;
      }
      case 'strip':
        batch.box('red', d.x - d.w / 2, d.y - 0.03, d.z - d.d / 2, d.x + d.w / 2, d.y + 0.005, d.z + d.d / 2);
        break;
      case 'arrow': {
        for (let i = 0; i < 3; i++) {
          const shape = new THREE.Shape();
          const o = i * 0.8;
          shape.moveTo(-0.8, o); shape.lineTo(0, o + 0.6); shape.lineTo(0.8, o);
          shape.lineTo(0.8, o + 0.3); shape.lineTo(0, o + 0.9); shape.lineTo(-0.8, o + 0.3);
          const geo = new THREE.ShapeGeometry(shape);
          geo.rotateX(-Math.PI / 2);
          geo.rotateY(d.yaw);
          geo.translate(d.x, d.y, d.z);
          batch.add('red', geo);
        }
        break;
      }
      case 'mast': {
        const { x, y, z, height } = d;
        const s = 0.6;
        const corners = [[-s, -s], [s, -s], [s, s], [-s, s]];
        for (const [cx, cz] of corners) batch.cylinder('red', v(x + cx, y, z + cz), v(x + cx, y + height, z + cz), 0.09);
        for (let h = 2.4; h <= height; h += 2.4) {
          corners.forEach(([cx, cz], i) => {
            const [nx, nz] = corners[(i + 1) % 4];
            batch.cylinder('red', v(x + cx, y + h, z + cz), v(x + nx, y + h, z + nz), 0.05, 5);
            batch.cylinder('red', v(x + cx, y + h - 2.4, z + cz), v(x + nx, y + h, z + nz), 0.035, 5);
          });
        }
        batch.box('red', x - 1, y, z - 1, x + 1, y + 0.12, z + 1);
        batch.box('red', x - 0.75, y + 1.2, z + 0.55, x + 0.75, y + 2.8, z + 0.85);
        for (let i = 0; i < 7; i++) batch.box('dark', x - 0.4, y + 1.5 + i * 0.16, z + 0.85, x + 0.4, y + 1.56 + i * 0.16, z + 0.87);
        batch.cylinder('red', v(x, y + height, z), v(x + Math.sign(x || 1) * 6, y, z - 4), 0.05, 5);
        break;
      }
      case 'flag': {
        batch.cylinder('metal', v(d.x, d.y, d.z), v(d.x, d.y + 3.4, d.z), 0.05);
        const geo = new THREE.PlaneGeometry(1.3, 0.75, 8, 1);
        geo.translate(0.65, 0, 0);
        const p = geo.attributes.position;
        for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 5) * 0.12 * p.getX(i));
        geo.computeVertexNormals();
        const flag = new THREE.Mesh(geo, materials.flag);
        flag.position.set(d.x, d.y + 3, d.z);
        this.flags.push(flag);
        this.group.add(flag);
        break;
      }
      case 'billboard': {
        const sign = new THREE.Mesh(
          new THREE.PlaneGeometry(d.w, d.h),
          new THREE.MeshBasicMaterial({ map: billboardTexture(d.art) }),
        );
        sign.position.set(d.x, d.y, d.z);
        sign.rotation.y = d.yaw;
        sign.translateZ(0.18);
        const back = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.3, d.h + 0.3, 0.3), materials.metal);
        back.position.set(d.x, d.y, d.z);
        back.rotation.y = d.yaw;
        this.group.add(sign, back);
        const right = v(Math.cos(d.yaw), 0, -Math.sin(d.yaw)).multiplyScalar(d.w * 0.35);
        for (const s of [-1, 1]) {
          batch.cylinder('metal', v(d.x + right.x * s, 28, d.z + right.z * s), v(d.x + right.x * s, d.y - d.h / 2, d.z + right.z * s), 0.15);
        }
        break;
      }
      case 'pipe':
        batch.cylinder(d.red ? 'red' : 'metal', v(...d.from), v(...d.to), d.r, 12);
        break;
      case 'ramp': {
        const geo = new THREE.BufferGeometry();
        const hw = d.w / 2, hd = d.d / 2, h = d.rise;
        // Wedge rising towards -Z.
        const a = [-hw, 0, hd], b = [hw, 0, hd], c = [hw, h, -hd], e = [-hw, h, -hd], f = [-hw, 0, -hd], g = [hw, 0, -hd];
        const tris = [a, b, c, a, c, e, f, e, c, f, c, g, a, e, f, b, g, c];
        geo.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(), 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(tris.length * 2).fill(0), 2));
        geo.computeVertexNormals();
        geo.translate(d.x, d.y + 0.01, d.z);
        batch.add('red', geo);
        break;
      }
      case 'gate': {
        batch.box('red', d.x - d.w / 2 - 0.5, d.y + 4.6, d.z - 0.35, d.x + d.w / 2 + 0.5, d.y + 6, d.z + 0.35);
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.3), new THREE.MeshBasicMaterial({ map: billboardTexture(3) }));
        sign.position.set(d.x, d.y + 5.3, d.z + 0.37);
        this.group.add(sign);
        break;
      }
      case 'door': {
        batch.box('red', d.x - 0.75, d.y, d.z - 0.04, d.x + 0.75, d.y + 2.6, d.z + 0.04);
        batch.box('dark', d.x + 0.4, d.y + 1.15, d.z - 0.08, d.x + 0.55, d.y + 1.25, d.z + 0.08);
        break;
      }
    }
  }

  update(time: number): void {
    this.flags.forEach((f, i) => {
      f.rotation.y = Math.sin(time * 2.1 + i) * 0.35 - 0.3;
      f.scale.z = 1 + Math.sin(time * 7 + i * 2) * 0.5;
    });
    (this.beacon.material as THREE.MeshBasicMaterial).opacity = 0.16 + Math.sin(time * 3) * 0.06;
  }
}
