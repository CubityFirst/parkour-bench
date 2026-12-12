/**
 * Level - turns the pure LevelData into Three.js meshes: batched solids and paint, instanced AC
 * units, cables, flags, checkpoint gates and the finish beacon.
 */
import * as THREE from 'three';
import { GeometryBatch } from './GeometryBatch';
import type { LevelData, MatKey, V3 } from './LevelLayout';

export class Level {
  readonly group = new THREE.Group();
  private disposables: { dispose(): void }[] = [];

  constructor(readonly data: LevelData, private mats: Record<MatKey, THREE.Material>) {
    this.buildSolids();
    this.buildAcUnits();
    this.buildProps();
  }

  private track<T extends { dispose(): void }>(o: T): T { this.disposables.push(o); return o; }

  private buildSolids(): void {
    const solids = new GeometryBatch();
    for (const b of this.data.solids) solids.addBox(b.min, b.max, b.top, b.side);
    for (const m of solids.build(this.mats, true, true)) { this.group.add(m); this.track(m.geometry); }

    const paint = new GeometryBatch();
    for (const b of this.data.decor) paint.addBox(b.min, b.max, b.top, b.side);
    this.addGates(paint);
    this.addFlags(paint);
    for (const m of paint.build(this.mats, true, true)) { this.group.add(m); this.track(m.geometry); }
  }

  /** Red + white arches over each checkpoint and the finish line. */
  private addGates(batch: GeometryBatch): void {
    for (const cp of this.data.checkpoints) {
      const y = cp.y, z = cp.z;
      const xl = cp.min[0] + 0.7, xr = cp.max[0] - 0.7;
      const h = 3.4;
      batch.addBox([xl - 0.12, y, z - 0.12], [xl + 0.12, y + h, z + 0.12], 'red', 'red');
      batch.addBox([xr - 0.12, y, z - 0.12], [xr + 0.12, y + h, z + 0.12], 'red', 'red');
      batch.addBox([xl, y + h - 0.2, z - 0.1], [xr, y + h, z + 0.1], 'trim', 'trim');
      batch.addBox([xl + 1.2, y + h - 0.2, z - 0.11], [xl + 3.0, y + h, z + 0.11], 'red', 'red');
      // red floor line
      batch.addBox([cp.min[0] + 0.35, y, z - 0.3], [cp.max[0] - 0.35, y + 0.03, z + 0.3], 'red', 'red');
    }
  }

  private addFlags(batch: GeometryBatch): void {
    for (const p of this.data.flags) {
      const [x, y, z] = p as V3;
      batch.addBox([x - 0.04, y, z - 0.04], [x + 0.04, y + 3.2, z + 0.04], 'trim', 'trim');
      batch.addBox([x - 0.01, y + 2.3, z - 0.05], [x + 0.01, y + 3.1, z + 0.75], 'red', 'red');
    }
  }

  private buildAcUnits(): void {
    const n = this.data.acUnits.length;
    if (!n) return;
    const geo = this.track(new THREE.BoxGeometry(1, 1, 1));
    const bodyMat = this.track(new THREE.MeshStandardMaterial({ color: 0xe6eaee, roughness: 0.65, metalness: 0.15 }));
    const body = new THREE.InstancedMesh(geo, bodyMat, n);
    const fanGeo = this.track(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 20));
    const fanMat = this.track(new THREE.MeshStandardMaterial({ color: 0x30363e, roughness: 0.6, metalness: 0.4 }));
    const fans = new THREE.InstancedMesh(fanGeo, fanMat, n);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    this.data.acUnits.forEach((u, i) => {
      m.compose(new THREE.Vector3(u.x, u.y + u.h / 2, u.z), q, new THREE.Vector3(u.w, u.h, u.d));
      body.setMatrixAt(i, m);
      const r = Math.min(u.w, u.d) * 0.78;
      m.compose(new THREE.Vector3(u.x, u.y + u.h + 0.02, u.z), q, new THREE.Vector3(r, 1, r));
      fans.setMatrixAt(i, m);
    });
    for (const im of [body, fans]) { im.castShadow = true; im.receiveShadow = true; this.group.add(im); this.track(im); }
  }

  private buildProps(): void {
    // zipline-style red cable leaving the start roof
    const red = this.track(new THREE.MeshStandardMaterial({ color: 0xd9221b, roughness: 0.5 }));
    for (const c of this.data.cables) {
      const a = new THREE.Vector3(...c.from), b = new THREE.Vector3(...c.to);
      const len = a.distanceTo(b);
      const geo = this.track(new THREE.CylinderGeometry(0.035, 0.035, len, 6));
      const mesh = new THREE.Mesh(geo, red);
      mesh.position.copy(a).add(b).multiplyScalar(0.5);
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      this.group.add(mesh);
    }
    // glowing finish beam, visible from far away
    const beamMat = this.track(new THREE.MeshBasicMaterial({
      color: 0xff2a1f, transparent: true, opacity: 0.28, depthWrite: false, fog: false,
    }));
    const beamGeo = this.track(new THREE.BoxGeometry(1.2, 90, 1.2));
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(this.data.beacon.x, this.data.beacon.y + 45, this.data.beacon.z);
    beam.renderOrder = 5;
    this.group.add(beam);
  }

  dispose(): void {
    for (const d of this.disposables) d.dispose();
    this.group.removeFromParent();
  }
}
