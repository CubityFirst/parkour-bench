/**
 * Background city.
 *
 * Hundreds of buildings surrounding (but never intersecting) the playable
 * route, drawn with three InstancedMeshes so the whole skyline costs about as
 * much as three draw calls. None of it is collidable — it exists purely to
 * sell the height and scale of the rooftops you are running across.
 */

import * as THREE from 'three';
import { getMaterial } from './Materials';
import { makeRng } from '../core/Util';

export interface CityBounds {
  x0: number; x1: number;
  z0: number; z1: number;
}

const BOX = new THREE.BoxGeometry(1, 1, 1);

export class CityGenerator {
  readonly group = new THREE.Group();

  constructor(playArea: CityBounds) {
    this.group.name = 'city';
    const rng = makeRng(90210);

    const towers: THREE.Matrix4[] = [];
    const glass: THREE.Matrix4[] = [];
    const caps: THREE.Matrix4[] = [];

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    const GRID = 30;
    const X0 = playArea.x0 - 560;
    const X1 = playArea.x1 + 560;
    const Z0 = playArea.z0 - 620;
    const Z1 = playArea.z1 + 620;

    for (let gx = X0; gx < X1; gx += GRID) {
      for (let gz = Z0; gz < Z1; gz += GRID) {
        // keep a clear margin around everything the player can touch
        const insideX = gx > playArea.x0 - 34 && gx < playArea.x1 + 34;
        const insideZ = gz > playArea.z0 - 34 && gz < playArea.z1 + 34;
        if (insideX && insideZ) continue;
        if (rng() < 0.2) continue;

        const w = 12 + rng() * 15;
        const d = 12 + rng() * 15;
        const x = gx + (GRID - w) * rng();
        const z = gz + (GRID - d) * rng();

        // distance from the route decides how tall things are allowed to be:
        // low blocks hug the level, big towers mass up on the horizon
        const dx = Math.max(playArea.x0 - x, 0, x - playArea.x1);
        const dz = Math.max(playArea.z0 - z, 0, z - playArea.z1);
        const dist = Math.hypot(dx, dz);
        const near = dist < 140;
        let top: number;
        const roll = rng();
        if (near) {
          top = 6 + rng() * 26;
        } else if (roll < 0.76) {
          top = 10 + rng() * 60;
        } else if (roll < 0.95) {
          top = 50 + rng() * 80;
        } else {
          top = 110 + rng() * 110;
        }

        const bottom = -140;
        const h = top - bottom;
        pos.set(x + w / 2, bottom + h / 2, z + d / 2);
        scl.set(w, h, d);
        m.compose(pos, q, scl);

        const isGlass = rng() < 0.3 && top > 40;
        (isGlass ? glass : towers).push(m.clone());

        // bright roof cap — the white roofscape of the reference shots
        pos.set(x + w / 2, top + 0.4, z + d / 2);
        scl.set(w + 0.6, 0.8, d + 0.6);
        m.compose(pos, q, scl);
        caps.push(m.clone());

        // the odd rooftop box so the skyline is not perfectly flat
        if (rng() < 0.35) {
          const bw = 3 + rng() * 6;
          pos.set(x + w * (0.25 + rng() * 0.5), top + 1.4, z + d * (0.25 + rng() * 0.5));
          scl.set(bw, 2 + rng() * 3, bw * (0.6 + rng() * 0.8));
          m.compose(pos, q, scl);
          caps.push(m.clone());
        }
      }
    }

    this.group.add(this.instance(towers, getMaterial('facade', 2, 6)));
    this.group.add(this.instance(glass, getMaterial('glass', 3, 8)));
    this.group.add(this.instance(caps, getMaterial('white', 2, 2)));

    // Hazy ground far below so you never see sky through the streets.
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(4000, 4000),
      new THREE.MeshBasicMaterial({ color: 0xb9ccdb, fog: true }),
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set((playArea.x0 + playArea.x1) / 2, -138, (playArea.z0 + playArea.z1) / 2);
    this.group.add(ground);
  }

  private instance(mats: THREE.Matrix4[], material: THREE.Material): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(BOX, material, Math.max(1, mats.length));
    for (let i = 0; i < mats.length; i++) mesh.setMatrixAt(i, mats[i]);
    mesh.count = mats.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.frustumCulled = false;
    return mesh;
  }
}
